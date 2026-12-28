# Reviews and ratings: who may write one, one per member (writing again edits it), the average, names, deleting.
# Run:  .\run-checks.ps1 -Test reviews-check
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
$my="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"; $env:MYSQL_PWD=$env:DB_PASSWORD
function Db($sql){ (& $my -uroot -N -e "USE venuehub_apitest; $sql") }
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; $j=$null; if($r.Content){$j=$r.Content|ConvertFrom-Json}; @{s=[int]$r.StatusCode;j=$j} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }

$guest=Token "guest@venuehub.com"; $adm=Token "mohit.bali@venuehub.com"; $sachin=Token "sachin.suryawanshi@venuehub.com"
$f=@((Call GET "/facilities" $null $guest).j)
$hall=$f | Where-Object { $_.name -eq "Community Hall" }; $court=$f | Where-Object { $_.name -eq "Badminton Court 1" }

# ---- reading
Say ((Call GET "/facilities/$($hall.id)/reviews").s -eq 401) "reading reviews needs a login"
$r=Call GET "/facilities/$($hall.id)/reviews" $null $guest
Say ($r.s -eq 200 -and $r.j.count -eq 2 -and $r.j.average -eq 4.5) "the hall has 2 sample reviews averaging 4.5" "got count=$($r.j.count) avg=$($r.j.average)"
Say ($r.j.canReview -eq $false -and $r.j.mine -eq $null) "a guest with no booking cannot review and has no review of their own"
Say (@($r.j.items | Where-Object { $_.memberName -eq "Sachin S." }).Count -eq 1) "reviewers are shown as first name and last initial (Sachin S.)"
Say (-not (($r.j | ConvertTo-Json -Depth 5) -match "@venuehub.com")) "no email address appears in the reviews"
Say ((Call GET "/facilities/9999/reviews" $null $guest).s -eq 404) "reviews of an unknown facility -> 404"
$ra=Call GET "/facilities/ratings" $null $guest
$hr=@($ra.j | Where-Object { $_.facilityId -eq $hall.id })[0]
Say ($ra.s -eq 200 -and $hr.count -eq 2 -and $hr.average -eq 4.5) "the ratings list has the hall at 4.5 from 2 reviews"

# ---- the right to review: a CONFIRMED booking that has ENDED
$put=Call PUT "/facilities/$($court.id)/reviews" @{rating=5;comment="Nice"} $guest
Say ($put.s -eq 403) "writing without a finished booking -> 403: $($put.j.message)"
$day=([TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time")).Date.AddDays(2).ToString("yyyy-MM-dd")
$slot=@((Call GET "/facilities/$($court.id)/availability?date=$day" $null $guest).j)[0]
$bk=Call POST "/reservations" @{slotId=$slot.id} $guest
Say ($bk.s -eq 201) "the guest books a slot at the court"
Say ((Call PUT "/facilities/$($court.id)/reviews" @{rating=5} $guest).s -eq 403) "an upcoming booking is not enough -> 403"
Db "UPDATE reservations SET start_at=DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 HOUR), end_at=DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 HOUR) WHERE id=$($bk.j.id);" | Out-Null
$ok=Call GET "/facilities/$($court.id)/reviews" $null $guest
Say ($ok.j.canReview -eq $true) "after the booking has ended the guest CAN review"

# ---- writing, editing, validating
$base=$ok.j.count
$w=Call PUT "/facilities/$($court.id)/reviews" @{rating=5;comment="  Lovely court  "} $guest
Say ($w.s -eq 200 -and $w.j.rating -eq 5 -and $w.j.comment -eq "Lovely court" -and $w.j.mine -eq $true -and $w.j.memberName -eq "Demo G.") "writing a review works (comment trimmed, shown as Demo G.)" "$($w.s)"
$l=Call GET "/facilities/$($court.id)/reviews" $null $guest
Say ($l.j.count -eq $base+1 -and $l.j.mine.rating -eq 5) "the count went up by one and 'mine' is set"
$e=Call PUT "/facilities/$($court.id)/reviews" @{rating=3} $guest
$l2=Call GET "/facilities/$($court.id)/reviews" $null $guest
Say ($e.s -eq 200 -and $l2.j.count -eq $base+1 -and $l2.j.mine.rating -eq 3 -and $l2.j.mine.comment -eq $null) "writing again EDITS (same count, new rating, comment cleared)"
Say ((Call PUT "/facilities/$($court.id)/reviews" @{rating=0} $guest).s -eq 400) "0 stars -> 400"
Say ((Call PUT "/facilities/$($court.id)/reviews" @{rating=6} $guest).s -eq 400) "6 stars -> 400"
Say ((Call PUT "/facilities/$($court.id)/reviews" @{rating=4;comment=("x"*501)} $guest).s -eq 400) "a 501-character comment -> 400"
$avg=(Call GET "/facilities/$($court.id)/reviews" $null $sachin).j

$gr=@($avg.items | Where-Object { $_.memberName -eq "Demo G." })[0]
Say ($gr -ne $null -and $gr.mine -eq $false) "another member sees the guest's review as not theirs (and their own as theirs)"

# ---- a member can always edit or delete a review they already have (Sai's sample reviews, with only future bookings)
$sai=Token "sai.vivek@venuehub.com"
$sr=Call GET "/facilities/$($hall.id)/reviews" $null $sai
Say ($sr.j.mine -ne $null -and $sr.j.canReview -eq $true) "Sai (sample review, no finished booking) is offered 'edit your review'"
$se=Call PUT "/facilities/$($hall.id)/reviews" @{rating=2;comment="Changed my mind"} $sai
Say ($se.s -eq 200 -and $se.j.rating -eq 2 -and $se.j.mine -eq $true) "Sai can edit the review he already has"
$other=(Call GET "/facilities/$($hall.id)/reviews" $null $sachin).j
Say (@($other.items | Where-Object { $_.memberName -eq "Sai V." })[0].comment -eq "Changed my mind" -and @($other.items | Where-Object { $_.mine -eq $true }).Count -eq 1) "another member sees Sai's edit and can only call their own review theirs"
Say ((Call PUT "/facilities/$($court.id)/reviews" @{rating=5} $sai).s -eq 200) "Sai edits his court review too (he has one there)"
Say ((Call PUT "/facilities/$($($f | Where-Object { $_.name -eq 'Meeting Room A' }).id)/reviews" @{rating=3} $sai).s -eq 200) "and the room"

# ---- roles
Say ((Call PUT "/facilities/$($court.id)/reviews" @{rating=5} $adm).s -eq 403) "an administrator cannot write a review -> 403"
Say ((Call GET "/facilities/$($court.id)/reviews" $null $adm).j.canReview -eq $false) "an administrator is never offered 'write a review'"
Say ((Call PUT "/facilities/$($court.id)/reviews" @{rating=5}).s -eq 401) "writing needs a login"

# ---- deleting
Say ((Call DELETE "/facilities/$($court.id)/reviews" $null $guest).s -eq 204) "the guest deletes their review -> 204"
Say ((Call GET "/facilities/$($court.id)/reviews" $null $guest).j.count -eq $base) "the count is back to what it was"
Say ((Call DELETE "/facilities/$($court.id)/reviews" $null $guest).s -eq 404) "deleting again -> 404"
"`nreviews-check: $script:pass passed, $script:fail failed"

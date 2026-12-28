# Booking purposes: what a booking is for, and the longest booking for each purpose.
# Run:  .\run-checks.ps1 -Test purpose-check
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }
function Slots($fid,$day,$tok){ @((Call GET "/facilities/$fid/availability?date=$day" $null $tok).j) }
function Named($list,$name){ @($list | Where-Object { $_.name -eq $name })[0] }

$a=Token "sachin.suryawanshi@venuehub.com"; $v=Token "vinod@venuehub.com"; $adm=Token "mohit.bali@venuehub.com"
$f=@((Call GET "/facilities" $null $a).j)
$court=$f | Where-Object { $_.type -eq "COURT" }; $room=$f | Where-Object { $_.type -eq "ROOM" }; $hall=$f | Where-Object { $_.type -eq "HALL" }
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time")
$d1=$ist.Date.AddDays(3).ToString("yyyy-MM-dd"); $d2=$ist.Date.AddDays(4).ToString("yyyy-MM-dd"); $d3=$ist.Date.AddDays(5).ToString("yyyy-MM-dd")

# ---- the list a member chooses from
$hp=Call GET "/facilities/$($hall.id)/purposes" $null $a
Say ($hp.s -eq 200 -and (Named $hp.j "Wedding or large event").maxHours -eq 8 -and (Named $hp.j "Class").maxHours -eq 2) "the hall offers a wedding (8 hours) and a class (2 hours)"
Say (-not (Named $hp.j "Casual game") -and -not (Named $hp.j "Team meeting")) "the hall's list has no court or room purposes"
$cp=Call GET "/facilities/$($court.id)/purposes" $null $a
Say ((Named $cp.j "Coaching or practice").maxHours -eq 2 -and -not (Named $cp.j "Wedding or large event")) "the court offers practice but not a wedding"
Say ((Call GET "/facilities/9999/purposes" $null $a).s -eq 404) "purposes of an unknown facility -> 404"
Say ((Call GET "/facilities/$($hall.id)/purposes").s -eq 401) "the list needs a login"

# ---- booking with a purpose
$hs=Slots $hall.id $d1 $a
$wed=Named $hp.j "Wedding or large event"; $class=Named $hp.j "Class"
$w=Call POST "/reservations" @{slotId=$hs[0].id;hours=8;purposeId=$wed.id;attendees=40} $a
Say ($w.s -eq 201 -and $w.j.hours -eq 8 -and $w.j.purpose -eq "Wedding or large event") "an 8-hour wedding at the hall is accepted and shows its purpose"
$hs2=Slots $hall.id $d2 $a
$tooLong=Call POST "/reservations" @{slotId=$hs2[0].id;hours=3;purposeId=$class.id} $a
Say ($tooLong.s -eq 400 -and $tooLong.j.fieldErrors.hours -like "*Class*") "3 hours for a class (max 2) -> 400: $($tooLong.j.fieldErrors.hours)"
Say ((Call POST "/reservations" @{slotId=$hs2[0].id;hours=2;purposeId=$class.id} $a).s -eq 201) "2 hours for a class -> 201"
$rs=Slots $room.id $d1 $v
$quick=Named ((Call GET "/facilities/$($room.id)/purposes" $null $v).j) "Quick meeting"
$q=Call POST "/reservations" @{slotId=$rs[0].id;hours=2;purposeId=$quick.id} $v
Say ($q.s -eq 400 -and $q.j.fieldErrors.hours -like "*one hour*") "2 hours for a quick meeting (max 1) -> 400: $($q.j.fieldErrors.hours)"
$none=Call POST "/reservations" @{slotId=$hs[0].id;hours=2} $v
Say ($none.s -eq 409) "(the wedding already holds those hours: 409)"
$hs3=Slots $hall.id $d3 $v
$free=Call POST "/reservations" @{slotId=$hs3[0].id;hours=4} $v
Say ($free.s -eq 201 -and $free.j.purpose -eq $null) "no purpose: the facility's own limit applies (4 hours accepted, purpose empty)"

# ---- a purpose must exist, be on, and belong at the facility
$wrong=Call POST "/reservations" @{slotId=(Slots $court.id $d1 $a)[0].id;purposeId=$wed.id} $a
Say ($wrong.s -eq 400 -and $wrong.j.fieldErrors.purposeId) "a wedding at the court -> 400 on purposeId"
Say ((Call POST "/reservations" @{slotId=(Slots $court.id $d1 $a)[0].id;purposeId=9999} $a).s -eq 400) "an unknown purpose -> 400"

# ---- what My bookings and the admin list show
$mine=@((Call GET "/reservations/me" $null $a).j | Where-Object { $_.id -eq $w.j.id })[0]
Say ($mine.purpose -eq "Wedding or large event") "My bookings carries the purpose"
$al=(Call GET "/admin/reservations?size=50" $null $adm).j.items | Where-Object { $_.id -eq $w.j.id }
Say ($al.purpose -eq "Wedding or large event" -and $al.memberName) "the admin list carries the purpose and the member"

# ---- administrators manage purposes
Say ((Call POST "/admin/purposes" @{name="Yoga session";facilityType="HALL";maxHours=3} $a).s -eq 403) "a member cannot create a purpose -> 403"
$np=Call POST "/admin/purposes" @{name="Yoga session";facilityType="HALL";maxHours=3} $adm
Say ($np.s -eq 201 -and $np.j.maxHours -eq 3 -and $np.j.active) "an administrator creates a purpose"
$dup=Call POST "/admin/purposes" @{name="yoga SESSION";facilityType="HALL";maxHours=2} $adm
Say ($dup.s -eq 409 -and $dup.j.fieldErrors.name) "the same name again (any case) -> 409 on name"
Say ((Call POST "/admin/purposes" @{name="Bad";facilityType="HALL";maxHours=0} $adm).s -eq 400) "0 hours -> 400"
Say ((Named (Call GET "/facilities/$($hall.id)/purposes" $null $a).j "Yoga session") -ne $null) "the new purpose appears for members"
$off=Call PUT "/admin/purposes/$($np.j.id)" @{name="Yoga session";facilityType="HALL";maxHours=3;active=$false} $adm
Say ($off.s -eq 200 -and -not $off.j.active) "an administrator switches it off"
Say ((Named (Call GET "/facilities/$($hall.id)/purposes" $null $a).j "Yoga session") -eq $null) "a switched-off purpose is no longer offered"
Say ((Call POST "/reservations" @{slotId=(Slots $hall.id $d3 $a)[6].id;purposeId=$np.j.id} $a).s -eq 400) "and cannot be booked -> 400"
Say (@((Call GET "/admin/purposes" $null $adm).j | Where-Object { $_.name -eq "Yoga session" }).Count -eq 1) "the administrator's list still shows it"

# ---- a purpose can only SHORTEN the facility's limit, never lengthen it
$cur=@((Call GET "/admin/facilities" $null $adm).j) | Where-Object { $_.id -eq $hall.id }
$body=@{name=$cur.name;type=$cur.type;description=$cur.description;location=$cur.location;capacity=$cur.capacity;rules=$cur.rules;openingTime=$cur.openingTime;closingTime=$cur.closingTime;maxHours=5;active=$true}
Call PUT "/admin/facilities/$($hall.id)" $body $adm | Out-Null
$w5=Named (Call GET "/facilities/$($hall.id)/purposes" $null $a).j "Wedding or large event"
Say ($w5.maxHours -eq 5) "with the hall limited to 5 hours, a wedding offers 5 (not its own 8)"
$over=Call POST "/reservations" @{slotId=(Slots $hall.id $d2 $a)[4].id;hours=6;purposeId=$wed.id} $a
Say ($over.s -eq 400) "6 hours for a wedding at a 5-hour hall -> 400"
"---- purposes: $script:pass passed, $script:fail failed"

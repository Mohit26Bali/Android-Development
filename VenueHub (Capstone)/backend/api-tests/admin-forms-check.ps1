# The administrator's facility and purpose forms: the exact body shapes the app builds are accepted by the server.
# Run:  .\run-checks.ps1 -Test admin-forms-check
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($null -ne $body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }
$adm=Token "mohit.bali@venuehub.com"; $m=Token "sachin.suryawanshi@venuehub.com"

# ---- facility: the body the app sends for "Add a facility" (price typed in rupees, sent as paise; active is included)
$new=[ordered]@{name="Squash Court";type="COURT";description="Glass-backed court.";location="Sports Complex, First Floor";capacity=4;maxHours=2;pricePerHourPaise=45050;rules="Clean shoes only.";openingTime="07:00";closingTime="21:00";active=$true}
$c=Call POST "/admin/facilities" $new $adm
Say ($c.s -eq 201 -and $c.j.pricePerHourPaise -eq 45050 -and $c.j.maxHours -eq 2 -and $c.j.active) "add a facility with the app's body: 201, price 45050 paise, active"
$fid=$c.j.id
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time"); $d=$ist.Date.AddDays(2).ToString("yyyy-MM-dd")
$av=@((Call GET "/facilities/$fid/availability?date=$d" $null $m).j)
Say ($av.Count -eq 14) "its slots exist at once: 14 one-hour slots between 07:00 and 21:00 (got $($av.Count))"
Say (@((Call GET "/facilities" $null $m).j | Where-Object { $_.id -eq $fid }).Count -eq 1) "members see it in the list"

# ---- changing it (the app sends the whole form every time)
$edit=[ordered]@{} + $new; $edit.pricePerHourPaise=60000; $edit.maxHours=3; $edit.name="Squash Court 1"
$u=Call PUT "/admin/facilities/$fid" $edit $adm
Say ($u.s -eq 200 -and $u.j.pricePerHourPaise -eq 60000 -and $u.j.maxHours -eq 3 -and $u.j.name -eq "Squash Court 1") "change price, longest booking and name: 200"
$r1=Call POST "/reservations" @{slotId=$av[0].id;hours=3} $m
Say ($r1.s -eq 201 -and $r1.j.amountPaise -eq 180000) "a new booking uses the new price (3 hours x 60000 = 180000)"
$edit.pricePerHourPaise=10000
Call PUT "/admin/facilities/$fid" $edit $adm | Out-Null
Say ((@((Call GET "/reservations/me" $null $m).j | Where-Object { $_.id -eq $r1.j.id })[0]).amountPaise -eq 180000) "changing the price again does not change the booking already made"

# ---- the field errors the form shows under each box
$bad=[ordered]@{} + $edit; $bad.name=""; $bad.pricePerHourPaise=-5; $bad.maxHours=13; $bad.capacity=0
$e=Call PUT "/admin/facilities/$fid" $bad $adm
Say ($e.s -eq 400 -and $e.j.fieldErrors.name -and $e.j.fieldErrors.pricePerHourPaise -and $e.j.fieldErrors.maxHours -and $e.j.fieldErrors.capacity) "several wrong fields -> 400 with an error for each (name, price, longest booking, capacity)"

# ---- switching off
$off=[ordered]@{} + $edit; $off.active=$false
$o=Call PUT "/admin/facilities/$fid" $off $adm
Say ($o.s -eq 409 -and $o.j.message -like "*upcoming bookings*") "switching off with a booking still to come -> 409: $($o.j.message)"
Call PATCH "/reservations/$($r1.j.id)/cancel" $null $m | Out-Null
$o2=Call PUT "/admin/facilities/$fid" $off $adm
Say ($o2.s -eq 200 -and -not $o2.j.active) "after cancelling it, switching off works"
Say (@((Call GET "/facilities" $null $m).j | Where-Object { $_.id -eq $fid }).Count -eq 0) "members no longer see it"
Say (@((Call GET "/admin/facilities" $null $adm).j | Where-Object { $_.id -eq $fid -and -not $_.active }).Count -eq 1) "the administrator still lists it, switched off"
$on=[ordered]@{} + $edit; $on.active=$true
Say ((Call PUT "/admin/facilities/$fid" $on $adm).j.active -eq $true) "and can switch it back on"

# ---- purposes: the body the app sends (facilityType null = any facility)
$any=Call POST "/admin/purposes" ([ordered]@{name="Open day";facilityType=$null;maxHours=4;active=$true}) $adm
Say ($any.s -eq 201 -and $any.j.facilityType -eq $null -and $any.j.maxHours -eq 4) "add a purpose offered for any facility (facilityType null): 201"
$hall=@((Call GET "/facilities" $null $m).j | Where-Object { $_.type -eq "HALL" })[0]; $court=@((Call GET "/facilities" $null $m).j | Where-Object { $_.type -eq "COURT" })[0]
Say ((@((Call GET "/facilities/$($hall.id)/purposes" $null $m).j | Where-Object { $_.name -eq "Open day" }).Count -eq 1) -and (@((Call GET "/facilities/$($court.id)/purposes" $null $m).j | Where-Object { $_.name -eq "Open day" }).Count -eq 1)) "an any-facility purpose is offered at the hall and the court"
$pe=Call PUT "/admin/purposes/$($any.j.id)" ([ordered]@{name="Open day";facilityType="HALL";maxHours=3;active=$true}) $adm
Say ($pe.s -eq 200 -and $pe.j.facilityType -eq "HALL" -and $pe.j.maxHours -eq 3) "narrow it to halls, 3 hours"
Say ((@((Call GET "/facilities/$($court.id)/purposes" $null $m).j | Where-Object { $_.name -eq "Open day" }).Count -eq 0)) "now the court no longer offers it"
$dup=Call POST "/admin/purposes" ([ordered]@{name="open DAY";facilityType=$null;maxHours=2;active=$true}) $adm
Say ($dup.s -eq 409 -and $dup.j.fieldErrors.name) "a name already taken -> 409 under the name box"
$bp=Call POST "/admin/purposes" ([ordered]@{name="";facilityType=$null;maxHours=0;active=$true}) $adm
Say ($bp.s -eq 400 -and $bp.j.fieldErrors.name -and $bp.j.fieldErrors.maxHours) "blank name and 0 hours -> 400 with an error for each"
"---- admin forms: $script:pass passed, $script:fail failed"

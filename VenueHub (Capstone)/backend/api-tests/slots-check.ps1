# The administrator's view of a facility's slots, making slots by hand, and the automatic top-up.
# Run:  .\run-checks.ps1 -Test slots-check -TopUpSeconds 3
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
$my="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($null -ne $body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }
function Db($sql){ (& $my -uroot -N -e "USE venuehub_apitest; $sql") }
function Day($fid,$d,$tok){ @((Call GET "/admin/facilities/$fid/slots?date=$d" $null $tok).j) }
function State($slots,$id){ @($slots | Where-Object { $_.id -eq $id })[0].state }

$adm=Token "mohit.bali@venuehub.com"; $m=Token "sachin.suryawanshi@venuehub.com"
$daysAhead=[int](Call GET "/settings" $null $m).j.slotDaysAhead; $total=3*$daysAhead   # the studio below has 3 slots a day
$court=@((Call GET "/facilities" $null $m).j | Where-Object { $_.type -eq "COURT" })[0]
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time")
$d2=$ist.Date.AddDays(2).ToString("yyyy-MM-dd"); $dToday=$ist.Date.ToString("yyyy-MM-dd")

# ---- the day view
Say ((Call GET "/admin/facilities/$($court.id)/slots?date=$d2" $null $m).s -eq 403) "a member cannot use the administrator's slot view -> 403"
Say ((Call GET "/admin/facilities/9999/slots?date=$d2" $null $adm).s -eq 404) "unknown facility -> 404"
Say ((Call GET "/admin/facilities/$($court.id)/slots" $null $adm).s -eq 400) "missing date -> 400"
$day=Day $court.id $d2 $adm
Say ($day.Count -eq 16 -and @($day | Where-Object { $_.state -eq "FREE" }).Count -eq 16) "the court on $d2 has 16 slots, all FREE"
Say (@(Day $court.id $dToday $adm | Where-Object { $_.state -notin "FREE","PAST" }).Count -eq 0) "today's slots are FREE or PAST (the hours already gone)"

# ---- booked, blocked, closed
$bk=Call POST "/reservations" @{slotId=$day[4].id;hours=2} $m
$day=Day $court.id $d2 $adm
Say ((State $day $day[4].id) -eq "BOOKED" -and (State $day $day[5].id) -eq "BOOKED" -and (State $day $day[3].id) -eq "FREE" -and (State $day $day[6].id) -eq "FREE") "a 2-hour booking shows BOOKED on both hours, the neighbours stay FREE"
$held=@($day | Where-Object { $_.state -eq "BOOKED" })[0]
Say ($held.memberName -eq "Sachin Suryawanshi" -and $held.reservationId -eq $bk.j.id -and $held.reservationStatus -eq "CONFIRMED") "a booked hour names the member, the booking and its status"
$blk=Call POST "/admin/facility-blocks" @{facilityId=$court.id;startAt=$day[8].startAt;endAt=$day[8].endAt;reason="Floor polishing"} $adm
$day=Day $court.id $d2 $adm
$bs=@($day | Where-Object { $_.id -eq $day[8].id })[0]
Say ($blk.s -eq 201 -and $bs.state -eq "BLOCKED" -and $bs.blockReason -eq "Floor polishing") "a blocked hour shows BLOCKED with the reason"
Call PATCH "/reservations/$($bk.j.id)/cancel" $null $m | Out-Null
Say ((State (Day $court.id $d2 $adm) $day[4].id) -eq "FREE") "cancelling the booking makes the hours FREE again"
$cur=@((Call GET "/admin/facilities" $null $adm).j | Where-Object { $_.id -eq $court.id })[0]
$body=[ordered]@{name=$cur.name;type=$cur.type;description=$cur.description;location=$cur.location;capacity=$cur.capacity;rules=$cur.rules;openingTime="08:00";closingTime=$cur.closingTime;maxHours=$cur.maxHours;pricePerHourPaise=$cur.pricePerHourPaise;active=$true}
Call PUT "/admin/facilities/$($court.id)" $body $adm | Out-Null
$day=Day $court.id $d2 $adm
Say ((State $day $day[0].id) -eq "CLOSED" -and (State $day $day[1].id) -eq "CLOSED" -and (State $day $day[2].id) -eq "FREE") "after opening later (08:00), the 06:00 and 07:00 slots are CLOSED, 08:00 is FREE"

# ---- making slots by hand
$nf=[ordered]@{name="Studio";type="ROOM";description="Small studio.";location="Annex";capacity=6;maxHours=2;pricePerHourPaise=0;rules="Be kind.";openingTime="07:00";closingTime="10:00";active=$true}
$f=Call POST "/admin/facilities" $nf $adm; $fid=$f.j.id
Say ((Db "SELECT COUNT(*) FROM facility_slots WHERE facility_id=$fid") -eq "$total") "a new facility gets 3 slots a day for $daysAhead days = $total"
$dA=$ist.Date.AddDays(5); $dB=$ist.Date.AddDays(6); $dC=$ist.Date.AddDays(7)
function UtcRange($d){ $s=[TimeZoneInfo]::ConvertTimeToUtc($d,[TimeZoneInfo]::FindSystemTimeZoneById("India Standard Time")); @($s.ToString("yyyy-MM-dd HH:mm:ss"),$s.AddDays(1).ToString("yyyy-MM-dd HH:mm:ss")) }
foreach($d in @($dA,$dB,$dC)){ $r=UtcRange $d; Db "DELETE FROM facility_slots WHERE facility_id=$fid AND start_at >= '$($r[0])' AND start_at < '$($r[1])';" | Out-Null }
Say ((Db "SELECT COUNT(*) FROM facility_slots WHERE facility_id=$fid") -eq "$($total-9)") "(three days of slots removed to test with: $($total-9) left)"
Say ((Day $fid $dA.ToString("yyyy-MM-dd") $adm).Count -eq 0) "an empty day shows no slots"
$mk=Call POST "/admin/slots" @{facilityId=$fid;date=$dA.ToString("yyyy-MM-dd")} $adm
Say ($mk.s -eq 201 -and $mk.j.created -eq 3) "make slots for one day (no 'days' given): 3 created"
Say ((Call POST "/admin/slots" @{facilityId=$fid;date=$dA.ToString("yyyy-MM-dd")} $adm).j.created -eq 0) "doing it again makes none (safe to repeat)"
$mk3=Call POST "/admin/slots" @{facilityId=$fid;date=$dA.ToString("yyyy-MM-dd");days=3} $adm
Say ($mk3.s -eq 201 -and $mk3.j.created -eq 6) "make 3 days starting there: only the 2 missing days are made = 6 slots"
Say ((Call POST "/admin/slots" @{facilityId=$fid;date=$dA.ToString("yyyy-MM-dd");days=0} $adm).s -eq 400 -and (Call POST "/admin/slots" @{facilityId=$fid;date=$dA.ToString("yyyy-MM-dd");days=121} $adm).s -eq 400) "0 days or 121 days -> 400"
Say ((Call POST "/admin/slots" @{facilityId=$fid;date="2020-01-01"} $adm).s -eq 400) "a date in the past -> 400"
Say ((Call POST "/admin/slots" @{facilityId=9999;date=$dA.ToString("yyyy-MM-dd")} $adm).s -eq 404) "unknown facility -> 404"
Say ((Call POST "/admin/slots" @{facilityId=$fid;date=$dA.ToString("yyyy-MM-dd")} $m).s -eq 403) "a member cannot make slots -> 403"

# ---- the automatic top-up (the backend runs it every 3 seconds in this test)
Db "DELETE FROM facility_slots WHERE facility_id=$fid AND start_at > DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 DAY);" | Out-Null
$before=Db "SELECT COUNT(*) FROM facility_slots WHERE facility_id=$fid"
Start-Sleep -Seconds 15
Say ([int]$before -lt $total -and (Db "SELECT COUNT(*) FROM facility_slots WHERE facility_id=$fid") -eq "$total") "the top-up job restores missing days by itself (count $before -> $total), with nobody asking"
$nfOff=[ordered]@{} + $nf; $nfOff.active=$false
$offRes=Call PUT "/admin/facilities/$fid" $nfOff $adm
Say ($offRes.s -eq 200 -and -not $offRes.j.active) "(the studio is switched off)"
Db "DELETE FROM facility_slots WHERE facility_id=$fid AND start_at > DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 DAY);" | Out-Null
$off=Db "SELECT COUNT(*) FROM facility_slots WHERE facility_id=$fid"
Start-Sleep -Seconds 15
Say ((Db "SELECT COUNT(*) FROM facility_slots WHERE facility_id=$fid") -eq $off) "a switched-off facility is not topped up"
"---- slots: $script:pass passed, $script:fail failed"

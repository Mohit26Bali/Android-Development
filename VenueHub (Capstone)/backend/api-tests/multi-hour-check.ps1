# Multi-hour bookings: one booking = one reservation row that holds several back-to-back slots.
# Run:  .\run-checks.ps1 -Test multi-hour-check      (a fresh throwaway database, so every allowance starts clean)
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }
function Slots($fid,$day,$tok){ @((Call GET "/facilities/$fid/availability?date=$day" $null $tok).j) }
function Has($slots,$id){ @($slots | Where-Object { $_.id -eq $id }).Count -gt 0 }

$a=Token "sachin.suryawanshi@venuehub.com"; $v=Token "vinod@venuehub.com"; $adm=Token "mohit.bali@venuehub.com"
$reg=Call POST "/auth/register" @{name="Multi Hour";email="multi.hour@venuehub.com";password="Zebra!Quartz58"}; $m3=$reg.j.token
$f=@((Call GET "/facilities" $null $a).j)
$court=$f | Where-Object { $_.type -eq "COURT" }; $room=$f | Where-Object { $_.type -eq "ROOM" }; $hall=$f | Where-Object { $_.type -eq "HALL" }
Say ($court.maxHours -eq 2 -and $room.maxHours -eq 4 -and $hall.maxHours -eq 8) "each facility has its own longest booking (court 2, room 4, hall 8)"

$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time")
$d1=$ist.Date.AddDays(3).ToString("yyyy-MM-dd"); $d2=$ist.Date.AddDays(4).ToString("yyyy-MM-dd"); $d3=$ist.Date.AddDays(5).ToString("yyyy-MM-dd")
$s=Slots $court.id $d1 $a
Say ($s.Count -ge 14) "the court has slots on $d1 ($($s.Count))"

# ---- a two-hour booking
$r=Call POST "/reservations" @{slotId=$s[4].id;hours=2;attendees=2} $a
Say ($r.s -eq 201 -and $r.j.hours -eq 2 -and $r.j.status -eq "CONFIRMED") "a 2-hour booking is accepted as ONE booking (status $($r.s), hours $($r.j.hours))"
Say ((([datetime]$r.j.endAt) - ([datetime]$r.j.startAt)).TotalMinutes -eq 120) "the booking runs for 120 minutes"
$after=Slots $court.id $d1 $a
Say (-not (Has $after $s[4].id) -and -not (Has $after $s[5].id) -and (Has $after $s[3].id) -and (Has $after $s[6].id)) "both held hours leave the free list, the neighbours stay"
$mine=@((Call GET "/reservations/me" $null $a).j)
Say (@($mine | Where-Object { $_.id -eq $r.j.id }).Count -eq 1) "My bookings lists it once, not twice"

# ---- limits on length and fit
$tooLong=Call POST "/reservations" @{slotId=$s[8].id;hours=3} $a
Say ($tooLong.s -eq 400 -and $tooLong.j.fieldErrors.hours) "3 hours at a 2-hour facility -> 400 on the hours field: $($tooLong.j.fieldErrors.hours)"
Say ((Call POST "/reservations" @{slotId=$s[8].id;hours=0} $a).s -eq 400) "0 hours -> 400"
$last=$s[$s.Count-1]
$nofit=Call POST "/reservations" @{slotId=$last.id;hours=2} $a
Say ($nofit.s -eq 409 -and $nofit.j.message -like "*do not fit*") "2 hours from the last slot of the day -> 409: $($nofit.j.message)"

# ---- overlap with someone else's hours
Say ((Call POST "/reservations" @{slotId=$s[5].id} $v).s -eq 409) "another member cannot book the 2nd hour of it"
Say ((Call POST "/reservations" @{slotId=$s[3].id;hours=2} $v).s -eq 409) "a 2-hour booking that runs into it -> 409"
$adj=Call POST "/reservations" @{slotId=$s[3].id} $v
Say ($adj.s -eq 201) "the hour right before it is free to book (back to back is fine)"

# ---- moving keeps the length, may overlap its own old hours, and frees the old ones
$mv=Call PATCH "/reservations/$($r.j.id)/reschedule" @{newSlotId=$s[5].id} $a
Say ($mv.s -eq 200 -and $mv.j.hours -eq 2 -and $mv.j.startAt -eq $s[5].startAt) "moving a 2-hour booking one hour later (overlapping its own old hours) works (status $($mv.s))"
$af=Slots $court.id $d1 $a
Say ((Has $af $s[4].id) -and -not (Has $af $s[5].id) -and -not (Has $af $s[6].id)) "the first old hour is free again, the new two are held"
$bad=Call PATCH "/reservations/$($r.j.id)/reschedule" @{newSlotId=$s[2].id} $a
$still=@((Call GET "/reservations/me" $null $a).j) | Where-Object { $_.id -eq $r.j.id }
Say ($bad.s -eq 409 -and $still.startAt -eq $s[5].startAt) "moving onto someone else's hour -> 409 and the booking stays where it was"

# ---- cancelling frees every hour
$c=Call PATCH "/reservations/$($r.j.id)/cancel" $null $a
$af=Slots $court.id $d1 $a
Say ($c.s -eq 200 -and (Has $af $s[5].id) -and (Has $af $s[6].id)) "cancelling frees both hours"
Say ((Call POST "/reservations" @{slotId=$s[6].id} $v).s -eq 201) "and one of them can be booked by someone else straight away"

# ---- a block over the second hour of a booking is refused
$bk=Call POST "/reservations" @{slotId=$s[9].id;hours=2} $a
$blk=Call POST "/admin/facility-blocks" @{facilityId=$court.id;startAt=$s[10].startAt;endAt=$s[10].endAt;reason="Floor polishing"} $adm
Say ($bk.s -eq 201 -and $blk.s -eq 409) "blocking the 2nd hour of a booking -> 409 (status $($blk.s))"
$ac=Call PATCH "/admin/reservations/$($bk.j.id)/cancel" $null $adm
$af=Slots $court.id $d1 $a
Say ($ac.s -eq 200 -and (Has $af $s[9].id) -and (Has $af $s[10].id)) "an administrator's cancel frees every hour too"

# ---- race: two members, overlapping 2-hour runs, at the same moment
$jobs=@(@($a,$s[12].id),@($v,$s[13].id)) | ForEach-Object { Start-Job -ScriptBlock { param($tok,$sid)
   try { $r=Invoke-WebRequest -Method POST -Uri "http://localhost:8098/api/v1/reservations" -Headers @{Authorization="Bearer $tok"} -ContentType "application/json" -Body (@{slotId=$sid;hours=2}|ConvertTo-Json) -UseBasicParsing; [int]$r.StatusCode }
   catch { [int]$_.Exception.Response.StatusCode } } -ArgumentList $_[0],$_[1] }
$codes=$jobs | Wait-Job | Receive-Job; $jobs | Remove-Job
Say ((@($codes|Where-Object{$_ -eq 201}).Count -eq 1) -and (@($codes|Where-Object{$_ -eq 409}).Count -eq 1)) "race: two overlapping 2-hour bookings at once -> exactly one wins" "codes=$codes"

# ---- an 8-hour hall booking counts as ONE booking
$hs=Slots $hall.id $d2 $m3
$u0=@((Call GET "/reservations/usage" $null $m3).j | Where-Object { $_.period -eq "MONTH" })[0]
$big=Call POST "/reservations" @{slotId=$hs[0].id;hours=8;attendees=30} $m3
Say ($big.s -eq 201 -and $big.j.hours -eq 8) "an 8-hour booking at the hall is accepted (status $($big.s))"
$u1=@((Call GET "/reservations/usage" $null $m3).j | Where-Object { $_.period -eq "MONTH" })[0]
$same=([datetime]$d2).Month -eq $ist.Month -and ([datetime]$d2).Year -eq $ist.Year
if($same){ Say (($u1.used - $u0.used) -eq 1) "it counts as ONE booking against the monthly limit (used $($u0.used) -> $($u1.used))" } else { "SKIP monthly usage count: $d2 is in another month than today (limits-check proves a 2-hour booking counts as one)" }
Say ((Call POST "/reservations" @{slotId=$hs[0].id;hours=9} $m3).s -eq 400) "9 hours at an 8-hour facility -> 400"

# ---- the room allows 4
$rs=Slots $room.id $d3 $m3
Say ((Call POST "/reservations" @{slotId=$rs[0].id;hours=4} $m3).s -eq 201) "4 hours at the meeting room -> 201"

# ---- an administrator can change the longest booking
$cur=@((Call GET "/admin/facilities" $null $adm).j) | Where-Object { $_.id -eq $court.id }
$body=@{name=$cur.name;type=$cur.type;description=$cur.description;location=$cur.location;capacity=$cur.capacity;rules=$cur.rules;openingTime=$cur.openingTime;closingTime=$cur.closingTime;maxHours=3;active=$true}
$up=Call PUT "/admin/facilities/$($court.id)" $body $adm
Say ($up.s -eq 200 -and $up.j.maxHours -eq 3) "an administrator raises the court's longest booking to 3 hours"
$body.maxHours=13
$big2=Call PUT "/admin/facilities/$($court.id)" $body $adm
Say ($big2.s -eq 400 -and $big2.j.fieldErrors.maxHours) "13 hours as the longest booking -> 400"
# ---- choosing a new time for MY OWN booking: its own hours are offered as free
$cs=Slots $court.id $d3 $v
$own=Call POST "/reservations" @{slotId=$cs[6].id;hours=2} $v
$plain=Slots $court.id $d3 $v
$mineList=@((Call GET "/facilities/$($court.id)/availability?date=$d3&forReservation=$($own.j.id)" $null $v).j)
Say ((-not (Has $plain $cs[6].id)) -and (Has $mineList $cs[6].id) -and (Has $mineList $cs[7].id)) "availability for my own booking offers its own two hours as free (they are not offered without it)"
$otherList=@((Call GET "/facilities/$($court.id)/availability?date=$d3&forReservation=$($own.j.id)" $null $m3).j)
Say (-not (Has $otherList $cs[6].id) -and -not (Has $otherList $cs[7].id)) "someone else asking with my booking's id learns nothing: those hours stay hidden"
$mv2=Call PATCH "/reservations/$($own.j.id)/reschedule" @{newSlotId=$cs[7].id} $v
Say ($mv2.s -eq 200 -and $mv2.j.startAt -eq $cs[7].startAt -and $mv2.j.hours -eq 2) "and moving it one hour later (over its own old hour) works"
Say ((Call GET "/facilities/$($court.id)/availability?date=$d3&forReservation=999999" $null $v).s -eq 200) "an unknown booking id in the request is simply ignored (200)"
# ---- "Change booking" > Details: the body the app's Save button sends (both fields, every time)
$ed=Call POST "/reservations" @{slotId=$cs[12].id;attendees=2;note="Birthday game"} $v
$e1=Call PATCH "/reservations/$($ed.j.id)" @{attendees=3;note="Birthday game, bring cake"} $v
Say ($e1.s -eq 200 -and $e1.j.attendees -eq 3 -and $e1.j.note -eq "Birthday game, bring cake") "Save details with a new headcount and note: 200"
$e2=Call PATCH "/reservations/$($ed.j.id)" @{attendees=3;note=""} $v
Say ($e2.s -eq 200 -and $e2.j.note -eq $null) "an empty note clears the note"
$e3=Call PATCH "/reservations/$($ed.j.id)" @{attendees=9;note=""} $v
Say ($e3.s -eq 400 -and $e3.j.fieldErrors.attendees) "more people than the court holds -> 400 under the headcount: $($e3.j.fieldErrors.attendees)"
Say ((Call PATCH "/reservations/$($ed.j.id)" @{attendees=2;note="x"} $m3).s -eq 404) "someone else's booking looks like it does not exist (404)"
"---- multi-hour: $script:pass passed, $script:fail failed"

# Booking-limit check. Run it through run-checks.ps1 with a small limit, for example:
#   .\run-checks.ps1 -Test limits-check -LimitMonth 2        (or -LimitWeek 2, or -LimitYear 2)
# It finds the smallest switched-on limit from GET /reservations/usage, books up to it, proves the next booking is
# refused with 409, that cancelling frees the allowance, that moving a booking does not count against itself, and
# that another member is not affected.
$b="http://localhost:8098/api/v1"; $script:fail=0
function Say($ok,$text){ if($ok){"PASS $text"}else{$script:fail++;"FAIL $text"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($email){ (Call POST "/auth/login" @{email=$email;password="Demo@1234"}).j.token }

$t=Token "vinod@venuehub.com"; $other=Token "sachin.suryawanshi@venuehub.com"
$usage=@((Call GET "/reservations/usage" $null $t).j | Sort-Object limit)
$tight=$usage[0]; $limit=[int]$tight.limit
"smallest limit: $($tight.period) = $limit ($($tight.label))"
Say ($limit -ge 1 -and $limit -le 4) "the limit is small enough to test (1 to 4, under the upcoming-bookings cap of 5)"

# Two days ahead (venue time), so the cancellation cutoff is never in the way.
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time")
$day=$ist.Date.AddDays(2).ToString("yyyy-MM-dd")
$fid=@((Call GET "/facilities" $null $t).j)[0].id
$slots=@((Call GET "/facilities/$fid/availability?date=$day" $null $t).j)
Say ($slots.Count -ge ($limit+5)) "enough free slots on $day ($($slots.Count))"

$booked=@()
# The FIRST booking is 2 hours long. It must count as ONE booking, so exactly $limit bookings fit in total.
for($i=0;$i -lt $limit;$i++){
  $start= if($i -eq 0){0}else{$i+1}; $hrs= if($i -eq 0){2}else{1}
  $r=Call POST "/reservations" @{slotId=$slots[$start].id;hours=$hrs} $t
  Say ($r.s -eq 201) "booking $($i+1) of $limit is accepted$(if($hrs -eq 2){' (a 2-hour booking, counted as one)'})"; $booked+=$r.j.id }
$over=Call POST "/reservations" @{slotId=$slots[$limit+1].id} $t
Say ($over.s -eq 409 -and $over.j.message -like "*limit of $limit*") "booking $($limit+1) is refused with 409: $($over.j.message)"

# The usage count rises only when the booked day is inside the period being counted.
$today=$ist.Date; $target=$ist.Date.AddDays(2)
$same = switch($tight.period){
  "WEEK"  { $mon={param($d) $d.AddDays(-(([int]$d.DayOfWeek+6)%7))}; (& $mon $today) -eq (& $mon $target) }
  "MONTH" { $today.Month -eq $target.Month -and $today.Year -eq $target.Year }
  "YEAR"  { $today.Year -eq $target.Year } }
$after=@((Call GET "/reservations/usage" $null $t).j | Where-Object { $_.period -eq $tight.period })[0]
if($same){ Say ($after.used -eq $limit) "usage shows $limit of $limit used" } else { "SKIP usage count: $day falls in another $($tight.period.ToLower()) than today" }

# Cancelling frees the allowance.
$c=Call PATCH "/reservations/$($booked[0])/cancel" $null $t
$again=Call POST "/reservations" @{slotId=$slots[$limit+1].id} $t
Say ($c.s -eq 200 -and $again.s -eq 201) "after cancelling one, the next booking is accepted"

# Moving a booking is not blocked by the booking itself (the member is exactly at the limit).
$move=Call PATCH "/reservations/$($booked[1 % $booked.Count])/reschedule" @{newSlotId=$slots[$limit+2].id} $t
if($limit -ge 2){ Say ($move.s -eq 200) "moving a booking at the limit is allowed (status $($move.s))" }
else { "SKIP move check: a limit of 1 means the only other booking is the one cancelled" }

# Limits are per member.
$o=Call POST "/reservations" @{slotId=$slots[$limit+3].id} $other
Say ($o.s -eq 201) "another member is not affected by this member's bookings (status $($o.s))"
"---- limits-check failures: $script:fail"

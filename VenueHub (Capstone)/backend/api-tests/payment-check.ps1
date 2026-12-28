# Payments (demo provider): a priced booking holds its slots while the member pays, then is confirmed, released or refunded.
# Run:  .\run-checks.ps1 -Test payment-check -Payments true -HoldSeconds 8 -ExpiryCheck 2
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
$my="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }
function Slots($fid,$day,$tok){ @((Call GET "/facilities/$fid/availability?date=$day" $null $tok).j) }
function Has($slots,$id){ @($slots | Where-Object { $_.id -eq $id }).Count -gt 0 }
function Db($sql){ (& $my -uroot -N -e "USE venuehub_apitest; $sql") }
function Mine($tok,$id){ @((Call GET "/reservations/me" $null $tok).j | Where-Object { $_.id -eq $id })[0] }
function Notices($tok){ @((Call GET "/notifications" $null $tok).j) }

$a=Token "sachin.suryawanshi@venuehub.com"; $v=Token "vinod@venuehub.com"; $adm=Token "mohit.bali@venuehub.com"
$st=(Call GET "/settings" $null $a).j
Say ($st.paymentsEnabled -and $st.paymentProvider -eq "demo" -and $st.paymentHoldSeconds -eq 8) "settings: payments on, demo provider, 8-second hold"
$f=@((Call GET "/facilities" $null $a).j)
$court=$f | Where-Object { $_.type -eq "COURT" }; $room=$f | Where-Object { $_.type -eq "ROOM" }; $hall=$f | Where-Object { $_.type -eq "HALL" }
Say ($court.pricePerHourPaise -eq 30000 -and $room.pricePerHourPaise -eq 50000 -and $hall.pricePerHourPaise -eq 150000) "facilities carry a price per hour in paise (court 300, room 500, hall 1500 rupees)"
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time")
$d1=$ist.Date.AddDays(3).ToString("yyyy-MM-dd"); $d2=$ist.Date.AddDays(4).ToString("yyyy-MM-dd"); $d3=$ist.Date.AddDays(5).ToString("yyyy-MM-dd")

# ---- a priced booking is held, not confirmed
$s=Slots $court.id $d1 $a
$r=Call POST "/reservations" @{slotId=$s[2].id;hours=2} $a
Say ($r.s -eq 201 -and $r.j.status -eq "PENDING_PAYMENT" -and $r.j.amountPaise -eq 60000 -and $r.j.hours -eq 2 -and $r.j.payBy) "a 2-hour booking at Rs 300 an hour is PENDING_PAYMENT for 60000 paise, with a pay-by time"
$rid=$r.j.id
$free=Slots $court.id $d1 $v
Say (-not (Has $free $s[2].id) -and -not (Has $free $s[3].id)) "the held hours are already gone from the free list"
Say ((Call POST "/reservations" @{slotId=$s[3].id} $v).s -eq 409) "someone else cannot book a held hour"
$mv=Call PATCH "/reservations/$rid/reschedule" @{newSlotId=$s[5].id} $a
Say ($mv.s -eq 409 -and $mv.j.message -like "*Pay for this booking first*") "an unpaid booking cannot be moved: $($mv.j.message)"
Say ((Call PATCH "/reservations/$rid" @{attendees=2} $a).s -eq 409) "nor edited"

# ---- opening the payment
$p1=Call POST "/reservations/$rid/pay" $null $a
Say ($p1.s -eq 200 -and $p1.j.provider -eq "demo" -and $p1.j.amountPaise -eq 60000 -and $p1.j.status -eq "CREATED" -and $p1.j.orderId -like "demo_order_*" -and $p1.j.payUrl -eq $null) "pay opens a demo order for 60000 paise (status CREATED, no hosted page)"
$p2=Call POST "/reservations/$rid/pay" $null $a
Say ($p2.j.orderId -eq $p1.j.orderId) "asking again reuses the same order"
Say ((Call POST "/reservations/$rid/pay" $null $v).s -eq 404) "someone else cannot pay for it (looks like it does not exist)"
Say ((Call POST "/reservations/$rid/pay" $null $adm).s -eq 403) "an administrator cannot start a member's payment -> 403"

# ---- paying confirms it
$pd=Call POST "/reservations/$rid/demo-pay" $null $a
Say ($pd.s -eq 200 -and $pd.j.status -eq "CONFIRMED" -and $pd.j.payBy -eq $null -and $pd.j.amountPaise -eq 60000) "demo-pay confirms the booking"
Say ((Db "SELECT status FROM payments WHERE reservation_id=$rid") -eq "PAID") "the payment row is PAID"
Say ((Call POST "/reservations/$rid/demo-pay" $null $a).s -eq 409 -and (Call POST "/reservations/$rid/pay" $null $a).s -eq 409) "paying twice -> 409 (already paid)"
$n=Notices $a | Where-Object { $_.body -like "*Payment of Rs 600 received*" }
Say (@($n).Count -ge 1) "the member is told: booking confirmed, payment of Rs 600 received"
$ok=Call PATCH "/reservations/$rid" @{attendees=2} $a
Say ($ok.s -eq 200) "a paid booking can be edited"

# ---- cancelling a paid booking refunds it
$c=Call PATCH "/reservations/$rid/cancel" $null $a
Say ($c.s -eq 200 -and $c.j.status -eq "CANCELLED") "cancelling a paid booking before the cutoff works"
Say ((Db "SELECT status FROM payments WHERE reservation_id=$rid") -eq "REFUNDED") "its payment is REFUNDED in full"
Say (@(Notices $a | Where-Object { $_.body -like "*Rs 600 will be refunded*" }).Count -ge 1) "the member is told the refund is on its way"
Say (Has (Slots $court.id $d1 $v) $s[2].id) "the hours are free again"

# ---- an unpaid booking is released when the hold runs out
$rs=Slots $room.id $d1 $v
$u=Call POST "/reservations" @{slotId=$rs[0].id} $v
Say ($u.s -eq 201 -and $u.j.status -eq "PENDING_PAYMENT" -and $u.j.amountPaise -eq 50000) "a 1-hour room booking is held for 50000 paise"
Start-Sleep -Seconds 12
$after=Mine $v $u.j.id
Say ($after.status -eq "EXPIRED") "after the hold runs out the booking is EXPIRED (status $($after.status))"
Say (Has (Slots $room.id $d1 $a) $rs[0].id) "its slot is free for everyone again"
Say ((Call POST "/reservations/$($u.j.id)/pay" $null $v).s -eq 409 -and (Call POST "/reservations/$($u.j.id)/demo-pay" $null $v).s -eq 409) "an expired booking cannot be paid"
Say (@(Notices $v | Where-Object { $_.title -eq "Booking released" }).Count -ge 1) "the member is told it was released"
Say ((Call PATCH "/reservations/$($u.j.id)/cancel" $null $v).j.status -eq "EXPIRED") "cancelling an expired booking changes nothing"

# ---- giving up an unpaid booking: allowed any time, nothing to refund
$g=Call POST "/reservations" @{slotId=$rs[2].id} $v
$gc=Call PATCH "/reservations/$($g.j.id)/cancel" $null $v
Say ($gc.s -eq 200 -and $gc.j.status -eq "CANCELLED") "an unpaid booking can be given up straight away"
Say ((Call POST "/reservations/$($g.j.id)/demo-pay" $null $v).s -eq 409) "and can no longer be paid"
Say (Has (Slots $room.id $d1 $a) $rs[2].id) "its slot is free again"

# ---- unpaid holds count against the limits (nobody can hoard slots by not paying)
$hs=Slots $hall.id $d2 $v
$ids=@(); for($i=0;$i -lt 5;$i++){ $x=Call POST "/reservations" @{slotId=$hs[$i*2].id} $v; $ids+=$x.j.id; if($x.s -ne 201){ "  (booking $($i+1) status $($x.s): $($x.j.message))" } }
$sixth=Call POST "/reservations" @{slotId=$hs[10].id} $v
Say ($sixth.s -eq 409 -and $sixth.j.message -like "*5 upcoming*") "5 unpaid holds fill the upcoming-bookings cap: the 6th -> 409"
foreach($i in $ids){ Call PATCH "/reservations/$i/cancel" $null $v | Out-Null }

# ---- the venue cancels a paid booking: always a full refund
$h=Slots $hall.id $d3 $a
$pb=Call POST "/reservations" @{slotId=$h[0].id;hours=3} $a
Say ($pb.s -eq 201 -and $pb.j.amountPaise -eq 450000) "3 hours at the hall costs 450000 paise (Rs 4,500)"
Call POST "/reservations/$($pb.j.id)/demo-pay" $null $a | Out-Null
$ac=Call PATCH "/admin/reservations/$($pb.j.id)/cancel" $null $adm
Say ($ac.s -eq 200 -and $ac.j.status -eq "CANCELLED" -and (Db "SELECT status FROM payments WHERE reservation_id=$($pb.j.id)") -eq "REFUNDED") "an administrator's cancel refunds in full"
Say (@(Notices $a | Where-Object { $_.body -like "*cancelled by the administrator*Rs 4,500 will be refunded*" }).Count -ge 1) "and the member is told"

# ---- paying and cancelling at the same moment never leaves money and booking disagreeing
$rc=Slots $court.id $d3 $a
$race=Call POST "/reservations" @{slotId=$rc[4].id} $a; $raceId=$race.j.id
Call POST "/reservations/$raceId/pay" $null $a | Out-Null
$jobs=@("demo-pay","cancel") | ForEach-Object { Start-Job -ScriptBlock { param($tok,$id,$what)
   $u= if($what -eq "cancel"){"http://localhost:8098/api/v1/reservations/$id/cancel"}else{"http://localhost:8098/api/v1/reservations/$id/demo-pay"}
   $m= if($what -eq "cancel"){"PATCH"}else{"POST"}
   try { (Invoke-WebRequest -Method $m -Uri $u -Headers @{Authorization="Bearer $tok"} -UseBasicParsing).StatusCode } catch { [int]$_.Exception.Response.StatusCode } } -ArgumentList $a,$raceId,$_ }
$jobs | Wait-Job | Out-Null; $jobs | Remove-Job
$final=Mine $a $raceId; $payStatus=Db "SELECT status FROM payments WHERE reservation_id=$raceId"
$consistent = ($final.status -eq "CONFIRMED" -and $payStatus -eq "PAID") -or ($final.status -eq "CANCELLED" -and ($payStatus -eq "REFUNDED" -or $payStatus -eq "CREATED"))
Say $consistent "pay vs cancel at once: booking $($final.status), payment $payStatus (consistent)"

# ---- the hosted-page and verify endpoints with the demo provider
$pg=0; try { Invoke-WebRequest -Uri "http://localhost:8098/pay/demo_order_x" -UseBasicParsing | Out-Null; $pg=200 } catch { $pg=[int]$_.Exception.Response.StatusCode }
Say ($pg -eq 404) "the hosted payment page does not exist for the demo provider (404, public: no login needed)"
Say ((Call POST "/payments/verify" @{orderId="demo_order_x";paymentId="p";signature="s"}).s -eq 404) "verify with an unknown order -> 404 (public, no login needed)"
Say ((Call POST "/payments/verify" @{orderId="demo_order_x"}).s -eq 400) "verify with missing fields -> 400"
$po=Call POST "/reservations/$raceId/pay" $null $a
if($final.status -eq "CONFIRMED"){ Say ($po.s -eq 409) "(already paid)" }
Say ((Call POST "/payments/verify" @{orderId="x";paymentId="p";signature="s"} $null).s -in 400,404) "a made-up payment report is refused"

# ---- price rules
$cur=@((Call GET "/admin/facilities" $null $adm).j) | Where-Object { $_.id -eq $court.id }
$body=@{name=$cur.name;type=$cur.type;description=$cur.description;location=$cur.location;capacity=$cur.capacity;rules=$cur.rules;openingTime=$cur.openingTime;closingTime=$cur.closingTime;maxHours=$cur.maxHours;pricePerHourPaise=-1;active=$true}
Say ((Call PUT "/admin/facilities/$($court.id)" $body $adm).s -eq 400) "a negative price -> 400"
$body.pricePerHourPaise=0
Say ((Call PUT "/admin/facilities/$($court.id)" $body $adm).j.pricePerHourPaise -eq 0) "an administrator makes the court free"
$fr=Call POST "/reservations" @{slotId=$rc[8].id} $a
Say ($fr.s -eq 201 -and $fr.j.status -eq "CONFIRMED" -and $fr.j.amountPaise -eq 0 -and $fr.j.payBy -eq $null) "a free facility confirms at once, nothing to pay"
$body.pricePerHourPaise=40000
Call PUT "/admin/facilities/$($court.id)" $body $adm | Out-Null
$old=Mine $a $fr.j.id
Say ($old.amountPaise -eq 0) "changing the price does not change a booking already made"
"---- payments: $script:pass passed, $script:fail failed"

# Razorpay-specific logic, with MADE-UP keys (run-checks.ps1 -Razorpay sets them). No real account and no real money are involved:
# creating an order and refunding call Razorpay's real server, which rejects the made-up keys, and the checks prove the app
# copes. The signature check and the hosted page are exercised for real by writing a payment row directly and signing it
# here with the same made-up secret, exactly as Razorpay's checkout would.
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
$my="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
$secret="fake_secret_used_only_in_tests"; $keyId="rzp_test_fakekey0000001"
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }
function Slots($fid,$day,$tok){ @((Call GET "/facilities/$fid/availability?date=$day" $null $tok).j) }
function Db($sql){ (& $my -uroot -N -e "USE venuehub_apitest; $sql") }
function Mine($tok,$id){ @((Call GET "/reservations/me" $null $tok).j | Where-Object { $_.id -eq $id })[0] }
function Sign($order,$pay){ $h=New-Object System.Security.Cryptography.HMACSHA256; $h.Key=[Text.Encoding]::UTF8.GetBytes($secret); ([BitConverter]::ToString($h.ComputeHash([Text.Encoding]::UTF8.GetBytes("$order|$pay"))) -replace "-","").ToLower() }
function Page($path){ try { $r=Invoke-WebRequest -Uri "http://localhost:8098$path" -UseBasicParsing; @{s=[int]$r.StatusCode;t=$r.Content} } catch { @{s=[int]$_.Exception.Response.StatusCode;t=""} } }

$a=Token "sachin.suryawanshi@venuehub.com"
$st=(Call GET "/settings" $null $a).j
Say ($st.paymentProvider -eq "razorpay") "settings: the provider is razorpay"
$room=@((Call GET "/facilities" $null $a).j) | Where-Object { $_.type -eq "ROOM" }
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time")
$d=$ist.Date.AddDays(3).ToString("yyyy-MM-dd")
$s=Slots $room.id $d $a

# ---- starting a payment when the provider cannot be reached or refuses us
$r1=Call POST "/reservations" @{slotId=$s[0].id} $a
$pay=Call POST "/reservations/$($r1.j.id)/pay" $null $a
Say ($pay.s -eq 502 -and $pay.j.message -like "*payment service*") "the provider refusing us -> 502 with a plain message, nothing leaks: $($pay.j.message)"
Say ((Db "SELECT COUNT(*) FROM payments WHERE reservation_id=$($r1.j.id)") -eq "0") "and no half-made payment row is left behind"
Say ((Mine $a $r1.j.id).status -eq "PENDING_PAYMENT") "the booking stays held, so the member can try again"
Say ((Call POST "/reservations/$($r1.j.id)/demo-pay" $null $a).s -eq 404) "the demo shortcut does not exist while a real provider is on (404): nobody can skip paying"

# ---- the hosted page and the signature, with a payment row written directly (as Razorpay's order would have made it)
$order="order_TestAbc123"
Db "INSERT INTO payments (reservation_id, provider, provider_order_id, amount_paise, status, created_at) VALUES ($($r1.j.id),'razorpay','$order',50000,'CREATED',NOW(6));" | Out-Null
$pg=Page "/pay/$order"
Say ($pg.s -eq 200 -and $pg.t -like "*checkout.razorpay.com*" -and $pg.t -like "*$keyId*" -and $pg.t -like "*50000*" -and $pg.t -like "*$order*") "the hosted page opens Razorpay's checkout for this order and amount (public, no login)"
Say ($pg.t -notlike "*$secret*") "and the secret is nowhere in the page"
Say ((Page "/pay/not-a-real-order").s -eq 404 -and (Page "/pay/bad%22quote").s -eq 404) "unknown or odd order ids -> 404"
$bad=Call POST "/payments/verify" @{orderId=$order;paymentId="pay_Test0001";signature=("0"*64)}
Say ($bad.s -eq 400) "a wrong signature is refused (400)"
Say ((Mine $a $r1.j.id).status -eq "PENDING_PAYMENT" -and (Db "SELECT status FROM payments WHERE provider_order_id='$order'") -eq "CREATED") "and nothing changes"
$bad2=Call POST "/payments/verify" @{orderId=$order;paymentId="pay_Other9999";signature=(Sign $order "pay_Test0001")}
Say ($bad2.s -eq 400) "a signature made for a different payment id is refused"
$good=Call POST "/payments/verify" @{orderId=$order;paymentId="pay_Test0001";signature=(Sign $order "pay_Test0001")}
Say ($good.s -eq 200) "the correct signature is accepted"
Say ((Mine $a $r1.j.id).status -eq "CONFIRMED" -and (Db "SELECT status FROM payments WHERE provider_order_id='$order'") -eq "PAID" -and (Db "SELECT provider_payment_id FROM payments WHERE provider_order_id='$order'") -eq "pay_Test0001") "the booking is CONFIRMED and the payment is PAID with its payment id"
Say ((Call POST "/payments/verify" @{orderId=$order;paymentId="pay_Test0001";signature=(Sign $order "pay_Test0001")}).s -eq 200 -and (Mine $a $r1.j.id).status -eq "CONFIRMED") "reporting it again changes nothing"
Say ((Page "/pay/$order").t -like "*already been paid*") "the page now says it is already paid"

# ---- cancelling a paid booking when the provider refuses the refund: the cancel is undone
$c=Call PATCH "/reservations/$($r1.j.id)/cancel" $null $a
Say ($c.s -eq 502) "refund refused by the provider -> the cancel fails with 502"
Say ((Mine $a $r1.j.id).status -eq "CONFIRMED" -and (Db "SELECT status FROM payments WHERE provider_order_id='$order'") -eq "PAID") "and the booking stays CONFIRMED with its payment PAID (nothing half-done)"
Say ((Call POST "/reservations" @{slotId=$s[0].id} (Token "vinod@venuehub.com")).s -eq 409) "its slot is still held"

# ---- a payment that arrives after the booking was given up is recorded, not lost
$r2=Call POST "/reservations" @{slotId=$s[3].id} $a
$order2="order_TestLate456"
Db "INSERT INTO payments (reservation_id, provider, provider_order_id, amount_paise, status, created_at) VALUES ($($r2.j.id),'razorpay','$order2',50000,'CREATED',NOW(6));" | Out-Null
Call PATCH "/reservations/$($r2.j.id)/cancel" $null $a | Out-Null
$late=Call POST "/payments/verify" @{orderId=$order2;paymentId="pay_Late0002";signature=(Sign $order2 "pay_Late0002")}
Say ($late.s -eq 200) "a verified payment for a cancelled booking is accepted (200), not lost to an error"
Say ((Mine $a $r2.j.id).status -eq "CANCELLED") "the booking stays cancelled (it is NOT revived)"
Say ((Db "SELECT status FROM payments WHERE provider_order_id='$order2'") -in "PAID","REFUNDED") "the payment is on record: PAID (refund refused, flagged for a manual refund) or REFUNDED"
"---- razorpay logic: $script:pass passed, $script:fail failed"

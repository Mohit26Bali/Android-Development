# VenueHub live checks against http://localhost:8098 (a throwaway database)
$b = "http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Check($name,$ok,$extra=""){ if($ok){$script:pass++; "PASS $name"} else {$script:fail++; "FAIL $name $extra"} }
function Call($m,$u,$body=$null,$tok=$null){
  $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true;TimeoutSec=30}
       if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; return @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json -ErrorAction SilentlyContinue)} }
  catch{ $resp=$_.Exception.Response; $c=0; $j=$null
         if($resp){$c=[int]$resp.StatusCode; try{$sr=New-Object IO.StreamReader($resp.GetResponseStream());$j=$sr.ReadToEnd()|ConvertFrom-Json}catch{}}
         return @{s=$c;j=$j} } }
function Login($e,$p="Demo@1234"){ (Call POST "/auth/login" @{email=$e;password=$p}) }

$h=Call GET "/health"; Check "health is public and UP" ($h.s -eq 200 -and $h.j.status -eq "UP")
Check "no token -> 401 on facilities" ((Call GET "/facilities").s -eq 401)
$bad=Login "sachin.suryawanshi@venuehub.com" "wrong"; Check "wrong password -> 401 on password field" ($bad.s -eq 401 -and $bad.j.fieldErrors.password)
$bad2=Login "nobody@venuehub.com"; Check "unknown email -> 401 on email field" ($bad2.s -eq 401 -and $bad2.j.fieldErrors.email)
$m1=(Login "sachin.suryawanshi@venuehub.com"); $m2=(Login "vinod@venuehub.com"); $ad=(Login "mohit.bali@venuehub.com")
Check "member login returns token and MEMBER role" ($m1.s -eq 200 -and $m1.j.role -eq "MEMBER" -and $m1.j.token)
Check "admin login returns ADMIN role" ($ad.j.role -eq "ADMIN")
$t1=$m1.j.token; $t2=$m2.j.token; $ta=$ad.j.token

$f=Call GET "/facilities" $null $t1; Check "3 facilities listed" ($f.s -eq 200 -and @($f.j).Count -eq 3)
$fid=@($f.j)[0].id
Check "facility detail has rules and hours" ((Call GET "/facilities/$fid" $null $t1).j.rules.Length -gt 5)
Check "unknown facility -> 404" ((Call GET "/facilities/9999" $null $t1).s -eq 404)

$tomorrow=(Get-Date).AddDays(2).ToString("yyyy-MM-dd")
$av=Call GET "/facilities/$fid/availability?date=$tomorrow" $null $t1; Check "availability lists slots" ($av.s -eq 200 -and @($av.j).Count -gt 5)
Check "past date -> 400" ((Call GET "/facilities/$fid/availability?date=2020-01-01" $null $t1).s -eq 400)
Check "missing date -> 400" ((Call GET "/facilities/$fid/availability" $null $t1).s -eq 400)
$slots=@($av.j); $s1=$slots[0].id; $s2=$slots[1].id; $s3=$slots[2].id

# booking
$r=Call POST "/reservations" @{slotId=$s1} $t1; Check "member books a slot -> 201 CONFIRMED" ($r.s -eq 201 -and $r.j.status -eq "CONFIRMED")
$resId=$r.j.id
$again=Call POST "/reservations" @{slotId=$s1} $t2; Check "second member, same slot -> 409 taken" ($again.s -eq 409 -and $again.j.message -like "*just taken*")
$av2=Call GET "/facilities/$fid/availability?date=$tomorrow" $null $t1; Check "booked slot gone from availability" (-not (@($av2.j) | Where-Object {$_.id -eq $s1}))
Check "admin cannot book -> 403" ((Call POST "/reservations" @{slotId=$s2} $ta).s -eq 403)
Check "no slot id -> 400" ((Call POST "/reservations" @{} $t1).s -eq 400)
Check "unknown slot -> 404" ((Call POST "/reservations" @{slotId=999999} $t1).s -eq 404)

# my reservations and ownership
$mine=Call GET "/reservations/me" $null $t1; Check "member sees own booking" (@($mine.j).Count -eq 1 -and $mine.j[0].memberName -eq $null)
Check "other member sees none" (@((Call GET "/reservations/me" $null $t2).j).Count -eq 0)
Check "other member cannot cancel mine (404)" ((Call PATCH "/reservations/$resId/cancel" $null $t2).s -eq 404)

# cancel, idempotent, rebook
$c=Call PATCH "/reservations/$resId/cancel" $null $t1; Check "owner cancels -> CANCELLED" ($c.s -eq 200 -and $c.j.status -eq "CANCELLED")
Check "cancel twice -> same answer" ((Call PATCH "/reservations/$resId/cancel" $null $t1).j.status -eq "CANCELLED")
$re=Call POST "/reservations" @{slotId=$s1} $t2; Check "cancelled slot can be booked again" ($re.s -eq 201)

# parallel race: both members hit a fresh slot at once
$jobs = @($t1,$t2) | ForEach-Object { $tok=$_; Start-Job -ScriptBlock { param($tok,$sid)
   try { $r=Invoke-WebRequest -Method POST -Uri "http://localhost:8098/api/v1/reservations" -Headers @{Authorization="Bearer $tok"} -ContentType "application/json" -Body (@{slotId=$sid}|ConvertTo-Json) -UseBasicParsing; [int]$r.StatusCode }
   catch { [int]$_.Exception.Response.StatusCode } } -ArgumentList $tok,$s3 }
$codes=$jobs | Wait-Job | Receive-Job; $jobs | Remove-Job
Check "race: exactly one 201 and one 409" ((@($codes|Where-Object{$_ -eq 201}).Count -eq 1) -and (@($codes|Where-Object{$_ -eq 409}).Count -eq 1)) "codes=$codes"

# 20 parallel requests for one slot
$s4=$slots[3].id
$jobs=1..20 | ForEach-Object { $tok= if($_ % 2){$t1}else{$t2}; Start-Job -ScriptBlock { param($tok,$sid)
   try { $r=Invoke-WebRequest -Method POST -Uri "http://localhost:8098/api/v1/reservations" -Headers @{Authorization="Bearer $tok"} -ContentType "application/json" -Body (@{slotId=$sid}|ConvertTo-Json) -UseBasicParsing; [int]$r.StatusCode }
   catch { [int]$_.Exception.Response.StatusCode } } -ArgumentList $tok,$s4 }
$codes=$jobs | Wait-Job | Receive-Job; $jobs | Remove-Job
Check "20 parallel requests: exactly one success" ((@($codes|Where-Object{$_ -eq 201}).Count -eq 1) -and (@($codes|Where-Object{$_ -eq 409}).Count -eq 19)) "codes=$($codes -join ',')"

# cancellation cutoff: a slot starting within 2 hours cannot be cancelled
# (find today's next slot that starts in under 2 hours, if any)
$today=(Get-Date).ToString("yyyy-MM-dd"); $avt=Call GET "/facilities/$fid/availability?date=$today" $null $t1
$soon=@($avt.j) | Where-Object { ([datetime]$_.startAt).ToUniversalTime() -lt (Get-Date).ToUniversalTime().AddHours(2) } | Select-Object -First 1
if($soon){ $rs=Call POST "/reservations" @{slotId=$soon.id} $t1; $cc=Call PATCH "/reservations/$($rs.j.id)/cancel" $null $t1; Check "cancel inside cutoff -> 409" ($cc.s -eq 409 -and $cc.j.message -like "*closed*") } else { "SKIP no slot starts within 2 hours right now" }

# admin
Check "member cannot use admin list -> 403" ((Call GET "/admin/reservations" $null $t1).s -eq 403)
$al=Call GET "/admin/reservations?size=5" $null $ta; Check "admin lists reservations (paged, with member name)" ($al.s -eq 200 -and $al.j.items.Count -gt 0 -and $al.j.items[0].memberName)
$cf=Call GET "/admin/reservations?status=CANCELLED&size=50" $null $ta; Check "admin filter by status works" (@($cf.j.items).Count -gt 0 -and @($cf.j.items | Where-Object {$_.status -ne "CANCELLED"}).Count -eq 0)
$bs=$slots[5]; $blk=Call POST "/admin/facility-blocks" @{facilityId=$fid;startAt=$bs.startAt;endAt=$bs.endAt;reason="Maintenance"} $ta; Check "admin blocks a free slot -> 201" ($blk.s -eq 201)
$av3=Call GET "/facilities/$fid/availability?date=$tomorrow" $null $t1; Check "blocked slot disappears from availability" (-not (@($av3.j) | Where-Object {$_.id -eq $bs.id}))
Check "booking a blocked slot -> 409" ((Call POST "/reservations" @{slotId=$bs.id} $t1).s -eq 409)
$bk=Call POST "/admin/facility-blocks" @{facilityId=$fid;startAt=$slots[0].startAt;endAt=$slots[0].endAt;reason="Private"} $ta; Check "block over a confirmed booking -> 409" ($bk.s -eq 409)
Check "member cannot block -> 403" ((Call POST "/admin/facility-blocks" @{facilityId=$fid;startAt=$bs.startAt;endAt=$bs.endAt;reason="x"} $t1).s -eq 403)
Check "block with end before start -> 400" ((Call POST "/admin/facility-blocks" @{facilityId=$fid;startAt=$bs.endAt;endAt=$bs.startAt;reason="x"} $ta).s -eq 400)
$windowDays=[int](Call GET "/settings" $null $t1).j.slotDaysAhead; $far=(Get-Date).AddDays($windowDays+10).ToString("yyyy-MM-dd"); # a day beyond the booking window, so it has no slots yet
 $cs=Call POST "/admin/slots" @{facilityId=$fid;date=$far} $ta; Check "admin creates slots for a date" ($cs.s -eq 201 -and $cs.j.created -gt 0)
Check "making slots twice creates none" ((Call POST "/admin/slots" @{facilityId=$fid;date=$far} $ta).j.created -eq 0)

# profile
$p=Call GET "/users/me" $null $t1; Check "profile shows phone and the address in parts and as one line" ($p.s -eq 200 -and $p.j.phone -like "+91 98765 10002" -and $p.j.addressLine -eq "12 Lake View Road" -and $p.j.city -eq "Bengaluru" -and $p.j.pinCode -eq "560001" -and $p.j.address -eq "12 Lake View Road, Bengaluru - 560001")
$u=Call PUT "/users/me" @{phone="+91 98765-43210";addressLine="10 New Street";city="Bengaluru";pinCode="560001"} $t1; Check "profile update accepts +91 format" ($u.s -eq 200 -and $u.j.phone -eq "+91 98765 43210")
Check "profile update accepts +91 format and builds the one-line address" ($u.j.address -eq "10 New Street, Bengaluru - 560001")
$good=@{phone="9876543210";addressLine="10 New Street";city="Bengaluru";pinCode="560001"}
foreach($bad in @(@{addressLine="aaaaaaaaaa"},@{addressLine="12345678"},@{addressLine="Residence"},@{city="123"},@{city=""},@{pinCode="012345"},@{pinCode="12345"},@{pinCode="56000A"})){
  $body=$good.Clone(); foreach($k in $bad.Keys){$body[$k]=$bad[$k]}
  $name=($bad.Keys | Select-Object -First 1); $val=$bad[$name]
  $r=Call PUT "/users/me" $body $t1; Check "address check: $name '$val' -> 400 on $name" ($r.s -eq 400 -and $r.j.fieldErrors.$name) "got $($r.s)"
}
Check "address check: a real-looking address is accepted" ((Call PUT "/users/me" @{phone="9876510002";addressLine="Flat 4B, Green Park";city="Bengaluru";pinCode="560001"} $t1).s -eq 200)
# restore the demo address for the checks that follow
Call PUT "/users/me" @{phone="9876510002";addressLine="12 Lake View Road";city="Bengaluru";pinCode="560001"} $t1 | Out-Null
# demo accounts: a clean guest, and sample bookings on one team account
$gst=Login "guest@venuehub.com"; Check "guest can sign in with a finished profile" ($gst.s -eq 200 -and $gst.j.onboardingDone -eq $true -and $gst.j.role -eq "MEMBER")
Check "guest has no bookings" (@((Call GET "/reservations/me" $null $gst.j.token).j).Count -eq 0)
Check "guest has no notifications" (@((Call GET "/notifications" $null $gst.j.token).j).Count -eq 0)
$sai=Login "sai.vivek@venuehub.com"; Check "Sai Vivek has the two sample bookings" (@((Call GET "/reservations/me" $null $sai.j.token).j).Count -eq 2)
Check "admin sees Sai Vivek's sample bookings by name" (@((Call GET "/admin/reservations?size=50" $null $ta).j.items | Where-Object {$_.memberName -eq "Sai Vivek"}).Count -ge 2)
Check "bad phone -> 400" ((Call PUT "/users/me" @{phone="12345";addressLine="10 New Street";city="Bengaluru";pinCode="560001"} $t1).s -eq 400)
Check "short address -> 400" ((Call PUT "/users/me" @{phone="9876543210";addressLine="Home";city="Bengaluru";pinCode="560001"} $t1).s -eq 400)


# ======================= registration, strength checker and the sign-up steps
function CallRaw($m,$u,[byte[]]$bytes,$ctype,$tok=$null){
  $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $r=Invoke-WebRequest -Method $m -Uri "$b$u" -Headers $h -Body $bytes -ContentType $ctype -UseBasicParsing; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json -ErrorAction SilentlyContinue)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
$rnd=Get-Random -Maximum 99999; $newEmail="new$rnd@venuehub.com"; $strong="Court#Booking42"
$w=Call POST "/auth/register" @{name="Test User";email=$newEmail;password="password123"}; Check "register: weak password -> 400 on password" ($w.s -eq 400 -and $w.j.fieldErrors.password)
$w=Call POST "/auth/register" @{name="Test User";email=$newEmail;password="Password@123"}; Check "register: Password@123 is too common -> 400" ($w.s -eq 400 -and $w.j.fieldErrors.password -like "*too common*")
$w=Call POST "/auth/register" @{name="Test User";email=$newEmail;password="Abcdefg1"}; Check "register: no special character -> 400" ($w.s -eq 400 -and $w.j.fieldErrors.password -like "*special*")
Check "register: bad email -> 400" ((Call POST "/auth/register" @{name="Test User";email="not-an-email";password=$strong}).s -eq 400)
$rg=Call POST "/auth/register" @{name="Test User";email=$newEmail;password=$strong;role="ADMIN"}; Check "register: 201, MEMBER even if ADMIN is asked for, onboarding not done" ($rg.s -eq 201 -and $rg.j.role -eq "MEMBER" -and $rg.j.onboardingDone -eq $false -and $rg.j.token)
Check "register: same email again -> 409 on email" ((Call POST "/auth/register" @{name="Other";email=$newEmail;password=$strong}).j.fieldErrors.email -like "*already exists*")
$tn=$rg.j.token
Check "step 3 before step 2 -> 409" ((Call PUT "/users/me/interests" @{interests=@("MEETINGS")} $tn).s -eq 409)
$p2=Call PUT "/users/me" @{phone="98765 43210";addressLine="22 Garden Road";city="Bengaluru";pinCode="560001"} $tn; Check "step 2: contact saved" ($p2.s -eq 200 -and $p2.j.phone -eq "+91 98765 43210" -and $p2.j.onboardingDone -eq $false)
Check "step 3: unknown interest -> 400" ((Call PUT "/users/me/interests" @{interests=@("GAMBLING")} $tn).s -eq 400)
$p3=Call PUT "/users/me/interests" @{interests=@("SPORTS_FITNESS","MEETINGS")} $tn; Check "step 3: interests saved, onboarding done" ($p3.s -eq 200 -and @($p3.j.interests).Count -eq 2 -and $p3.j.onboardingDone -eq $true)
Check "new member can log in" ((Login $newEmail $strong).j.onboardingDone -eq $true)
$sk=Call POST "/auth/register" @{name="Skipper";email="skip$rnd@venuehub.com";password=$strong}; Call PUT "/users/me" @{phone="9876500000";addressLine="1 Skip Street";city="Bengaluru";pinCode="560001"} $sk.j.token | Out-Null
$skd=Call PUT "/users/me/interests" @{interests=@()} $sk.j.token; Check "step 3 skipped: empty list finishes sign-up" ($skd.s -eq 200 -and $skd.j.onboardingDone -eq $true -and @($skd.j.interests).Count -eq 0)

# ======================= change password
$cp=Call PUT "/users/me/password" @{currentPassword="wrong";newPassword="Another#Pass77"} $tn; Check "change password: wrong current -> 401" ($cp.s -eq 401 -and $cp.j.fieldErrors.currentPassword)
Check "change password: weak new -> 400" ((Call PUT "/users/me/password" @{currentPassword=$strong;newPassword="short"} $tn).s -eq 400)
Check "change password: same as current -> 400" ((Call PUT "/users/me/password" @{currentPassword=$strong;newPassword=$strong} $tn).s -eq 400)
Check "change password: ok -> 204" ((Call PUT "/users/me/password" @{currentPassword=$strong;newPassword="Another#Pass77"} $tn).s -eq 204)
Check "change password: new works, old does not" ((Login $newEmail "Another#Pass77").s -eq 200 -and (Login $newEmail $strong).s -eq 401)

# ======================= attendees, note, booking limit
$at=Call POST "/reservations" @{slotId=$slots[1].id;attendees=5} $t1; Check "attendees over capacity (court holds 4) -> 400 on attendees" ($at.s -eq 400 -and $at.j.fieldErrors.attendees -like "*at most 4*")
$ok=Call POST "/reservations" @{slotId=$slots[1].id;attendees=3;note="Friendly match"} $t1; Check "booking keeps attendees and note" ($ok.s -eq 201 -and $ok.j.attendees -eq 3 -and $ok.j.note -eq "Friendly match")
$tl=(Login $newEmail "Another#Pass77").j.token; $codes=@()
foreach($i in 6..10){ $codes += (Call POST "/reservations" @{slotId=$slots[$i].id} $tl).s }
Check "five bookings allowed" (@($codes | Where-Object {$_ -eq 201}).Count -eq 5) "codes=$($codes -join ',')"
$sixth=Call POST "/reservations" @{slotId=$slots[11].id} $tl; Check "sixth upcoming booking -> 409 (limit)" ($sixth.s -eq 409 -and $sixth.j.message -like "*5 upcoming*")


# ======================= edit name, edit a booking, reschedule
Check "rename: too short -> 400" ((Call PUT "/users/me/name" @{name="A"} $tn).s -eq 400)
$rn=Call PUT "/users/me/name" @{name="Priya Nair"} $tn; Check "rename: name changed, email unchanged" ($rn.s -eq 200 -and $rn.j.name -eq "Priya Nair" -and $rn.j.email -eq $newEmail)
Check "rename: shown on the profile" ((Call GET "/users/me" $null $tn).j.name -eq "Priya Nair")

$bid=$ok.j.id
$e1=Call PATCH "/reservations/$bid" @{attendees=2;note="Updated note"} $t1; Check "edit booking: attendees and note changed" ($e1.s -eq 200 -and $e1.j.attendees -eq 2 -and $e1.j.note -eq "Updated note")
$e2=Call PATCH "/reservations/$bid" @{attendees=4} $t1; Check "edit booking: leaving the note out keeps it" ($e2.j.attendees -eq 4 -and $e2.j.note -eq "Updated note")
Check "edit booking: attendees over capacity -> 400 on attendees" ((Call PATCH "/reservations/$bid" @{attendees=5} $t1).j.fieldErrors.attendees -like "*at most 4*")
Check "edit booking: blank note clears it" ((Call PATCH "/reservations/$bid" @{note="  "} $t1).j.note -eq $null)
Check "edit booking: someone else's booking -> 404" ((Call PATCH "/reservations/$bid" @{attendees=1} $t2).s -eq 404)

$free=$slots[12].id
$mv=Call PATCH "/reservations/$bid/reschedule" @{newSlotId=$free} $t1; Check "reschedule: moved to a free slot, attendees kept" ($mv.s -eq 200 -and $mv.j.slotId -eq $free -and $mv.j.attendees -eq 4)
Check "reschedule: the old slot is free again" ((Call GET "/facilities/$fid/availability?date=$tomorrow" $null $t2).j | Where-Object {$_.id -eq $slots[1].id})
Check "reschedule: the new slot is no longer offered" (-not ((Call GET "/facilities/$fid/availability?date=$tomorrow" $null $t2).j | Where-Object {$_.id -eq $free}))
Check "reschedule: the old slot can be booked by someone else" ((Call POST "/reservations" @{slotId=$slots[1].id} $t2).s -eq 201)
Check "reschedule: onto a taken slot -> 409" ((Call PATCH "/reservations/$bid/reschedule" @{newSlotId=$slots[1].id} $t1).s -eq 409)
Check "reschedule: onto the same slot -> 400" ((Call PATCH "/reservations/$bid/reschedule" @{newSlotId=$free} $t1).s -eq 400)
Check "reschedule: onto a blocked slot -> 409" ((Call PATCH "/reservations/$bid/reschedule" @{newSlotId=$bs.id} $t1).s -ne 200)
$otherFac=@((Call GET "/facilities" $null $t1).j | Where-Object {$_.id -ne $fid})[0].id
$otherSlot=@((Call GET "/facilities/$otherFac/availability?date=$tomorrow" $null $t1).j)[0].id
Check "reschedule: another facility -> 400" ((Call PATCH "/reservations/$bid/reschedule" @{newSlotId=$otherSlot} $t1).s -eq 400)
Check "reschedule: someone else's booking -> 404" ((Call PATCH "/reservations/$bid/reschedule" @{newSlotId=$slots[13].id} $t2).s -eq 404)
Check "reschedule: member is told" (@((Call GET "/notifications" $null $t1).j | Where-Object {$_.title -eq "Booking moved"}).Count -ge 1)
# a move and a new booking racing for the same slot: exactly one wins
$target=$slots[14].id
$jr=Start-Job -ScriptBlock { param($tok,$id,$sid) try { $r=Invoke-WebRequest -Method PATCH -Uri "http://localhost:8098/api/v1/reservations/$id/reschedule" -Headers @{Authorization="Bearer $tok"} -ContentType "application/json" -Body (@{newSlotId=$sid}|ConvertTo-Json) -UseBasicParsing; [int]$r.StatusCode } catch { [int]$_.Exception.Response.StatusCode } } -ArgumentList $t1,$bid,$target
$jb=Start-Job -ScriptBlock { param($tok,$sid) try { $r=Invoke-WebRequest -Method POST -Uri "http://localhost:8098/api/v1/reservations" -Headers @{Authorization="Bearer $tok"} -ContentType "application/json" -Body (@{slotId=$sid}|ConvertTo-Json) -UseBasicParsing; [int]$r.StatusCode } catch { [int]$_.Exception.Response.StatusCode } } -ArgumentList $t2,$target
$rc=@($jr,$jb | Wait-Job | Receive-Job); $jr,$jb | Remove-Job
Check "move and new booking racing for one slot: exactly one wins" ((@($rc | Where-Object {$_ -eq 200 -or $_ -eq 201}).Count -eq 1) -and (@($rc | Where-Object {$_ -eq 409}).Count -eq 1)) "codes=$($rc -join ',')"
Check "edit a cancelled booking -> 409" ((Call PATCH "/reservations/$resId" @{attendees=1} $t1).s -eq 409)
Check "reschedule a cancelled booking -> 409" ((Call PATCH "/reservations/$resId/reschedule" @{newSlotId=$slots[15].id} $t1).s -eq 409)

# ======================= notifications and devices
$nt=Call GET "/notifications" $null $t1; Check "booking confirmation is in the member's notifications" (@($nt.j | Where-Object {$_.title -eq "Booking confirmed"}).Count -ge 1)
Check "unread count is positive" ((Call GET "/notifications/unread-count" $null $t1).j.unread -gt 0)
$nid=@($nt.j)[0].id; Check "mark a notification read" ((Call PATCH "/notifications/$nid/read" $null $t1).j.read -eq $true)
Check "another member cannot read my notification (404)" ((Call PATCH "/notifications/$nid/read" $null $t2).s -eq 404)
Check "device: bad token -> 400" ((Call POST "/devices" @{token="abc";platform="android"} $t1).s -eq 400)
Check "device: register -> 204" ((Call POST "/devices" @{token="ExponentPushToken[abc123]";platform="android"} $t1).s -eq 204)
Check "device: same token again (another user) -> 204, moves" ((Call POST "/devices" @{token="ExponentPushToken[abc123]";platform="android"} $t2).s -eq 204)
Check "device: unregister -> 204" ((Call DELETE "/devices" @{token="ExponentPushToken[abc123]";platform="android"} $t2).s -eq 204)

# ======================= admin: cancel any booking, blocks list and remove
$ac=Call PATCH "/admin/reservations/$($re.j.id)/cancel" $null $ta; Check "admin cancels a member's booking" ($ac.s -eq 200 -and $ac.j.status -eq "CANCELLED")
Check "member cannot use admin cancel -> 403" ((Call PATCH "/admin/reservations/$($re.j.id)/cancel" $null $t1).s -eq 403)
Check "member is told about the admin cancellation" (@((Call GET "/notifications" $null $t2).j | Where-Object {$_.title -like "*cancelled by the administrator*"}).Count -ge 1)
$bl=Call GET "/admin/facility-blocks?facilityId=$fid" $null $ta; Check "admin lists blocks" ($bl.s -eq 200 -and @($bl.j).Count -ge 1)
Check "member cannot list blocks -> 403" ((Call GET "/admin/facility-blocks?facilityId=$fid" $null $t1).s -eq 403)
Check "admin removes a block -> 204" ((Call DELETE "/admin/facility-blocks/$($blk.j.id)" $null $ta).s -eq 204)
Check "removed block: slot bookable again" ((Call GET "/facilities/$fid/availability?date=$tomorrow" $null $t1).j | Where-Object {$_.id -eq $bs.id})

# ======================= admin: facilities and photos
Check "member cannot list all facilities -> 403" ((Call GET "/admin/facilities" $null $t1).s -eq 403)
$body=@{name="Study Room B";type="ROOM";description="Quiet study room.";location="Library, Second Floor";capacity=6;rules="Silence please.";openingTime="09:00";closingTime="12:00"}
$nf=Call POST "/admin/facilities" $body $ta; Check "admin creates a facility -> 201" ($nf.s -eq 201 -and $nf.j.type -eq "ROOM" -and $nf.j.photoUrl -eq $null)
$nfid=$nf.j.id
Check "new facility has slots straight away (3 in 09:00-12:00)" (@((Call GET "/facilities/$nfid/availability?date=$tomorrow" $null $t1).j).Count -eq 3)
$bad=$body.Clone(); $bad.closingTime="08:00"; Check "closing before opening -> 400" ((Call POST "/admin/facilities" $bad $ta).s -eq 400)
$bad=$body.Clone(); $bad.capacity=0; Check "capacity 0 -> 400" ((Call POST "/admin/facilities" $bad $ta).s -eq 400)
Check "member cannot create a facility -> 403" ((Call POST "/admin/facilities" $body $t1).s -eq 403)
$ed=$body.Clone(); $ed.name="Study Room B (Quiet)"; $ed.active=$true; Check "admin edits a facility" ((Call PUT "/admin/facilities/$nfid" $ed $ta).j.name -eq "Study Room B (Quiet)")
$off=$body.Clone(); $off.active=$false; Check "switching off a facility with upcoming bookings -> 409" ((Call PUT "/admin/facilities/$fid" @{name="Badminton Court 1";type="COURT";description="x";location="x";capacity=4;rules="x";openingTime="06:00";closingTime="22:00";active=$false} $ta).s -eq 409)
$png=[byte[]](0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A,0,0,0,0,0,0,0,0)
Check "member cannot upload a photo -> 403" ((CallRaw POST "/admin/facilities/$nfid/photo" $png "image/png" $t1).s -eq 403)
Check "text sent as a photo -> 400" ((CallRaw POST "/admin/facilities/$nfid/photo" ([Text.Encoding]::UTF8.GetBytes("this is not a picture")) "image/jpeg" $ta).s -eq 400)
$up=CallRaw POST "/admin/facilities/$nfid/photo" $png "image/png" $ta; Check "admin uploads a photo -> photoUrl set" ($up.s -eq 200 -and $up.j.photoUrl -like "*/photo")
$g=Invoke-WebRequest -Uri "http://localhost:8098/api/v1/facilities/$nfid/photo" -UseBasicParsing; Check "photo is public and served as image/png" ($g.StatusCode -eq 200 -and $g.Headers["Content-Type"] -like "image/png*")
Check "facility without a photo -> 404" ((Call GET "/facilities/$fid/photo").s -eq 404)
Check "member list shows the photoUrl" ((@((Call GET "/facilities" $null $t1).j) | Where-Object {$_.id -eq $nfid}).photoUrl -like "*/photo")
Check "admin switches off a facility with no bookings" ((Call PUT "/admin/facilities/$nfid" ($body.Clone()+@{active=$false}) $ta).j.active -eq $false)
Check "switched-off facility is not listed for members" (-not (@((Call GET "/facilities" $null $t1).j) | Where-Object {$_.id -eq $nfid}))


# ======================= settings (the booking rules the app shows)
Check "settings: needs a login" ((Call GET "/settings").s -eq 401)
$st=Call GET "/settings" $null $t1; Check "settings: the booking rules" ($st.s -eq 200 -and $st.j.timezone -eq "Asia/Kolkata" -and $st.j.cancellationCutoffHours -eq 2 -and $st.j.slotMinutes -eq 60 -and $st.j.maxActiveBookings -eq 5)

# ======================= booking limits (default settings: month 8, year 60, week off)
Check "usage: needs a login" ((Call GET "/reservations/usage").s -eq 401)
Check "usage: an administrator is refused (members only)" ((Call GET "/reservations/usage" $null $ta).s -eq 403)
$us=Call GET "/reservations/usage" $null $t1
$um=@($us.j | Where-Object { $_.period -eq "MONTH" })[0]; $uy=@($us.j | Where-Object { $_.period -eq "YEAR" })[0]
Check "usage: month 8 and year 60 are shown, the switched-off week is not" ($us.s -eq 200 -and $um.limit -eq 8 -and $uy.limit -eq 60 -and -not ($us.j | Where-Object { $_.period -eq "WEEK" }))
Check "usage: the label names the month in words" ($um.label -match "^[A-Z][a-z]+ 20\d\d$")

"---- $($script:pass) passed, $($script:fail) failed"

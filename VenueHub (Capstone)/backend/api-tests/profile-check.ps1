# Profile editing: the exact requests the Edit profile and Change password screens send.
# Run:  .\run-checks.ps1 -Test profile-check
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($null -ne $body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json -ErrorAction SilentlyContinue)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
$pw="Zebra!Quartz58"; $pw2="Mango#Harbor77"
$reg=Call POST "/auth/register" @{name="Profile Tester";email="profile.tester@venuehub.com";password=$pw}; $t=$reg.j.token
Say ($reg.s -eq 201 -or $reg.s -eq 200) "a fresh member signs up"

# ---- name
$n=Call PUT "/users/me/name" @{name="  Asha Rao  "} $t
Say ($n.s -eq 200 -and $n.j.name -eq "Asha Rao") "change the name (the server trims it)"
Say ((Call PUT "/users/me/name" @{name="A"} $t).s -eq 400 -and (Call PUT "/users/me/name" @{name="   "} $t).s -eq 400) "a 1-letter or blank name -> 400"
Say ((Call GET "/users/me" $null $t).j.name -eq "Asha Rao") "the new name is what the server returns next time"

# ---- contact (the body the app sends)
$c=Call PUT "/users/me" @{phone="9876543210";addressLine="12 Lake View Road";city="Bengaluru";pinCode="560001"} $t
Say ($c.s -eq 200 -and $c.j.city -eq "Bengaluru" -and $c.j.pinCode -eq "560001" -and $c.j.phone -like "*98765*") "save phone and address: 200 (phone shown as $($c.j.phone))"
$bad=Call PUT "/users/me" @{phone="12345";addressLine="12 Lake View Road";city="Bengaluru";pinCode="0123"} $t
Say ($bad.s -eq 400 -and $bad.j.fieldErrors.phone -and $bad.j.fieldErrors.pinCode) "a short phone and a bad PIN -> 400 with an error under each box"
$junk=Call PUT "/users/me" @{phone="9876543210";addressLine="asdfgh";city="Bengaluru";pinCode="560001"} $t
Say ($junk.s -eq 400 -and $junk.j.fieldErrors.addressLine) "a junk address is refused in its own step (the app's own check catches all three at once before sending)"
Say ((Call GET "/users/me" $null $t).j.city -eq "Bengaluru") "a refused save changes nothing"

# ---- interests
$i=Call PUT "/users/me/interests" @{interests=@("MEETINGS","SPORTS_FITNESS")} $t
Say ($i.s -eq 200 -and @($i.j.interests).Count -eq 2) "choose two interests"
Say ((Call PUT "/users/me/interests" @{interests=@()} $t).j.interests.Count -eq 0) "choosing none is fine"

# ---- password
$w=Call PUT "/users/me/password" @{currentPassword="Not-my-password1!";newPassword=$pw2} $t
Say ($w.s -eq 401 -and $w.j.fieldErrors.currentPassword) "a WRONG current password -> 401 with an error on currentPassword (the app must not sign the member out for this)"
Say ((Call GET "/users/me" $null $t).s -eq 200) "and the member's login still works"
$same=Call PUT "/users/me/password" @{currentPassword=$pw;newPassword=$pw} $t
Say ($same.s -eq 400 -and $same.j.fieldErrors.newPassword -like "*different*") "the same password again -> 400 on newPassword"
$weak=Call PUT "/users/me/password" @{currentPassword=$pw;newPassword="password"} $t
Say ($weak.s -eq 400 -and $weak.j.fieldErrors.newPassword) "a weak new password -> 400 on newPassword"
$ok=Call PUT "/users/me/password" @{currentPassword=$pw;newPassword=$pw2} $t
Say ($ok.s -eq 204 -or $ok.s -eq 200) "the right current password and a strong new one: changed ($($ok.s))"
Say ((Call POST "/auth/login" @{email="profile.tester@venuehub.com";password=$pw}).s -eq 401) "the old password no longer signs in"
Say ((Call POST "/auth/login" @{email="profile.tester@venuehub.com";password=$pw2}).s -eq 200) "the new one does"
Say ((Call PUT "/users/me/password" @{currentPassword=$pw2;newPassword=$pw2} $null).s -eq 401) "no login at all -> 401"
"---- profile: $script:pass passed, $script:fail failed"

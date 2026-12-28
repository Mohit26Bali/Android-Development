# With no model key configured the assistant says so plainly, and the rest of the app is unaffected.
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
$t=(Call POST "/auth/login" @{email="sachin.suryawanshi@venuehub.com";password="Demo@1234"}).j.token
$r=Call POST "/chat" @{message="hello"} $t
Say ($r.s -eq 503 -and $r.j.message -like "*not set up yet*") "no key configured -> 503 'not set up yet'"
Say ((Call GET "/facilities" $null $t).s -eq 200) "the rest of the app still works"
"`nchat-nokey-check: $script:pass passed, $script:fail failed"

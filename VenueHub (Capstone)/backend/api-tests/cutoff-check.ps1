# Cancellation cutoff check: the server runs with a 100-hour cutoff, so any near booking cannot be cancelled.
$b="http://localhost:8098/api/v1"
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json)} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
$t=(Call POST "/auth/login" @{email="member@venuehub.com";password="Demo@1234"}).j.token
$fid=@((Call GET "/facilities" $null $t).j)[0].id
$d=(Get-Date).AddDays(1).ToString("yyyy-MM-dd"); $s=@((Call GET "/facilities/$fid/availability?date=$d" $null $t).j)[0]
$r=Call POST "/reservations" @{slotId=$s.id} $t
"booked: $($r.s); cancelBy is in the past: " + (([datetime]$r.j.cancelBy).ToUniversalTime() -lt (Get-Date).ToUniversalTime())
$c=Call PATCH "/reservations/$($r.j.id)/cancel" $null $t
if($c.s -eq 409 -and $c.j.message -like "*closed*"){ "PASS cancel inside cutoff -> 409: " + $c.j.message } else { "FAIL status=$($c.s)" }

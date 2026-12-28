# A scripted stand-in for Groq's chat API, used only by chat-check. Listens on http://localhost:8099/.
# It answers like a model that follows a script: it asks for one tool depending on the question, then repeats the tool's
# result back as its answer, so the test can see exactly what the backend gave it. Every request is logged for the test to read.
param([string]$Log)
$l=New-Object System.Net.HttpListener; $l.Prefixes.Add("http://localhost:8099/"); $l.Start()
function Reply($ctx,$code,$obj){ $b=[Text.Encoding]::UTF8.GetBytes(($obj|ConvertTo-Json -Depth 20 -Compress)); $ctx.Response.StatusCode=$code; $ctx.Response.ContentType="application/json"; $ctx.Response.OutputStream.Write($b,0,$b.Length); $ctx.Response.Close() }
function Msg($content,$calls=$null){ $m=@{role="assistant";content=$content}; if($calls){$m.tool_calls=$calls}; @{choices=@(@{message=$m})} }
function Call($name,$parameters){ ,@(@{id="call_1";type="function";function=@{name=$name;arguments=($parameters|ConvertTo-Json -Compress)}}) }
$script:flaky=0
while($l.IsListening){
  $ctx=$l.GetContext(); $body=(New-Object IO.StreamReader($ctx.Request.InputStream)).ReadToEnd(); $r=$body|ConvertFrom-Json
  $msgs=@($r.messages); $last=$msgs[-1]
  $tools=@($r.tools | ForEach-Object { $_.function.name }) -join ","
  Add-Content -Path $Log -Value (@{system=$msgs[0].content;roles=(@($msgs|ForEach-Object{$_.role}) -join ",");tools=$tools;key=$ctx.Request.Headers["Authorization"]}|ConvertTo-Json -Compress)
  if($last.role -eq "tool"){ $t=[string]$last.content; if($t.Length -gt 3000){$t=$t.Substring(0,3000)}; Reply $ctx 200 (Msg ("FAKE-ANSWER: "+$t)); continue }
  $q=([string]$last.content).ToLower()
  if($q -like "*hopeless*"){ Reply $ctx 400 @{error=@{code="tool_use_failed";message="x"}}; continue }
  if($q -like "*flaky*"){ if($script:flaky -eq 0){ $script:flaky=1; Reply $ctx 400 @{error=@{code="tool_use_failed";message="x"}} } else { Reply $ctx 200 (Msg "FAKE-PLAIN-FLAKY") }; continue }
  if($q -like "*rated best*"){ Reply $ctx 200 (Msg "" (Call "search_facilities" @{sort="rating";limit=3})); continue }
  if($q -like "*markdown*"){ Reply $ctx 200 (Msg ("**Bold** text with `code` on 2"+[char]0x202F+"Jan 2027`n* a bullet")); continue }
  if($q -like "*boom*"){ Reply $ctx 500 @{error="x"}; continue }
  if($q -like "*quota*"){ Reply $ctx 429 @{error="x"}; continue }
  if($q -match "booking (\d+)"){ Reply $ctx 200 (Msg "" (Call "get_booking_details" @{booking_id=[int]$Matches[1]})); continue }
  if($q -like "*next booking*"){ Reply $ctx 200 (Msg "" (Call "get_my_bookings" @{when="upcoming";limit=1})); continue }
  if($q -like "*reviews*"){ Reply $ctx 200 (Msg "" (Call "get_facility_reviews" @{facility="Community Hall"})); continue }
  if($q -match "free.*(\d{4}-\d{2}-\d{2})"){ Reply $ctx 200 (Msg "" (Call "get_free_slots" @{facility="Meeting Room A";date=$Matches[1]})); continue }
  if($q -like "*rules*"){ Reply $ctx 200 (Msg "" (Call "get_policies" @{})); continue }
  if($q -like "*cheap*"){ Reply $ctx 200 (Msg "" (Call "search_facilities" @{max_price_per_hour=400})); continue }
  if($q -like "*bogus tool*"){ Reply $ctx 200 (Msg "" (Call "delete_everything" @{})); continue }
  Reply $ctx 200 (Msg "FAKE-PLAIN")
}

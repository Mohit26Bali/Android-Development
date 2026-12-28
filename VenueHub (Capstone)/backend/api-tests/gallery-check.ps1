# Facility gallery: extra pictures after the main photo (add, list order, public pictures, limit of 8, delete, roles).
# Run:  .\run-checks.ps1 -Test gallery-check
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; $j=$null; if($r.Content){$j=$r.Content|ConvertFrom-Json}; @{s=[int]$r.StatusCode;j=$j} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Raw($u,[byte[]]$bytes,$type,$tok){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $r=Invoke-WebRequest -Method POST -Uri "$b$u" -Headers $h -Body $bytes -ContentType $type -UseBasicParsing; $j=$null; if($r.Content){$j=$r.Content|ConvertFrom-Json}; @{s=[int]$r.StatusCode;j=$j} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }

$png=[Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==")
$adm=Token "mohit.bali@venuehub.com"; $mem=Token "sachin.suryawanshi@venuehub.com"
$f=@((Call GET "/facilities" $null $mem).j); $room=$f | Where-Object { $_.name -eq "Meeting Room A" }; $hall=$f | Where-Object { $_.name -eq "Community Hall" }

Say ((Call GET "/facilities/$($room.id)/gallery").s -eq 401) "the gallery list needs a login"
$empty=Call GET "/facilities/$($room.id)/gallery" $null $mem
Say ($empty.s -eq 200 -and @($empty.j).Count -eq 0) "a facility with no photos has an empty gallery"
Say ((Call GET "/facilities/9999/gallery" $null $mem).s -eq 404) "gallery of an unknown facility -> 404"

# ---- adding
Say ((Raw "/admin/facilities/$($room.id)/gallery" $png "image/png" $mem).s -eq 403) "a member cannot add a picture -> 403"
$a1=Raw "/admin/facilities/$($room.id)/gallery" $png "image/png" $adm
Say ($a1.s -eq 200 -and $a1.j.id -and $a1.j.cover -eq $false -and $a1.j.url -like "*/gallery/*") "the administrator adds a picture" "$($a1.s)"
$bad=Raw "/admin/facilities/$($room.id)/gallery" ([Text.Encoding]::ASCII.GetBytes("this is not a picture")) "image/png" $adm
Say ($bad.s -eq 400) "a file that is not a picture (labelled png) -> 400: $($bad.j.message)"
Say ((Raw "/admin/facilities/$($room.id)/gallery" ([byte[]]@()) "image/png" $adm).s -eq 400) "an empty upload -> 400"
Say ((Raw "/admin/facilities/9999/gallery" $png "image/png" $adm).s -eq 404) "adding to an unknown facility -> 404"

# ---- the public picture
$pic=Invoke-WebRequest -Uri "http://localhost:8098$($a1.j.url)" -UseBasicParsing
Say ($pic.StatusCode -eq 200 -and $pic.Headers["Content-Type"] -like "image/png*" -and $pic.RawContentLength -gt 20) "the picture is served WITHOUT a login as image/png"
$wrong=try{ (Invoke-WebRequest -Uri "http://localhost:8098/api/v1/facilities/$($hall.id)/gallery/$($a1.j.id)" -UseBasicParsing).StatusCode }catch{ [int]$_.Exception.Response.StatusCode }
Say ($wrong -eq 404) "the same picture asked for under ANOTHER facility -> 404"

# ---- order: main photo first, then extras
Raw "/admin/facilities/$($room.id)/photo" $png "image/png" $adm | Out-Null
$l=@((Call GET "/facilities/$($room.id)/gallery" $null $mem).j)
Say ($l.Count -eq 2 -and $l[0].cover -eq $true -and $l[0].id -eq $null -and $l[1].cover -eq $false) "the list is the main photo first, then the extra one"

# ---- the limit of 8
$ids=@($a1.j.id)
for($i=0;$i -lt 7;$i++){ $x=Raw "/admin/facilities/$($room.id)/gallery" $png "image/png" $adm; if($x.s -eq 200){$ids+=$x.j.id} }
Say ($ids.Count -eq 8) "eight extra pictures are accepted"
$nine=Raw "/admin/facilities/$($room.id)/gallery" $png "image/png" $adm
Say ($nine.s -eq 409 -and $nine.j.message -like "*8*") "the ninth -> 409: $($nine.j.message)"

# ---- deleting
$del=Call DELETE "/admin/facilities/$($room.id)/gallery/$($ids[0])" $null $adm
Say ($del.s -eq 204) "the administrator deletes one -> 204"
Say ((Call DELETE "/admin/facilities/$($room.id)/gallery/$($ids[0])" $null $adm).s -eq 404) "deleting it again -> 404"
Say ((Call DELETE "/admin/facilities/$($hall.id)/gallery/$($ids[1])" $null $adm).s -eq 404) "deleting a picture through another facility -> 404"
Say ((Call DELETE "/admin/facilities/$($room.id)/gallery/$($ids[1])" $null $mem).s -eq 403) "a member cannot delete -> 403"
$after=@((Call GET "/facilities/$($room.id)/gallery" $null $mem).j)
Say ($after.Count -eq 8) "after one delete the list has 8 (main photo + 7 extras)" "got $($after.Count)"
Say ((Raw "/admin/facilities/$($room.id)/gallery" $png "image/png" $adm).s -eq 200) "after a delete there is room to add one again"
"`ngallery-check: $script:pass passed, $script:fail failed"

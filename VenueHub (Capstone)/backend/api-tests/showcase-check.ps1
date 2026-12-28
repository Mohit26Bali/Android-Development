# The showcase demo data: 18 varied facilities, each with a photo, plus the sample bookings.
# Run:  .\run-checks.ps1 -Test showcase-check -Showcase
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true;TimeoutSec=60}; if($null -ne $body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; @{s=[int]$r.StatusCode;j=($r.Content|ConvertFrom-Json -ErrorAction SilentlyContinue)} }
  catch{ $resp=$_.Exception.Response; @{s=[int]$resp.StatusCode;j=$null} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }
$sai=Token "sai.vivek@venuehub.com"
$f=@((Call GET "/facilities" $null $sai).j)
Say ($f.Count -eq 18) "18 facilities are offered (got $($f.Count))"
Say (@($f | Where-Object { $_.type -eq "COURT" }).Count -eq 6 -and @($f | Where-Object { $_.type -eq "HALL" }).Count -eq 6 -and @($f | Where-Object { $_.type -eq "ROOM" }).Count -eq 6) "six courts, six halls, six rooms"
Say (@($f | Where-Object { $_.name -in "Badminton Court 1","Community Hall","Meeting Room A" }).Count -eq 3) "the three original names are still there (the sample bookings need them)"
Say (@($f | Where-Object { -not $_.photoUrl }).Count -eq 0) "every facility has a photo"
$prices=@($f | ForEach-Object { $_.pricePerHourPaise } | Sort-Object -Unique); Say ($prices.Count -ge 10 -and ($prices | Measure-Object -Minimum).Minimum -gt 0) "prices vary ($($prices.Count) different prices, all above zero)"
$bad=@(); foreach($x in $f){ try{ $r=Invoke-WebRequest -Uri ("http://localhost:8098"+$x.photoUrl) -UseBasicParsing; if($r.StatusCode -ne 200 -or $r.Headers["Content-Type"] -notlike "image/jpeg*" -or $r.RawContentLength -lt 30000){ $bad+=$x.name } } catch { $bad+=$x.name } }
Say ($bad.Count -eq 0) "every photo downloads as a real JPEG over 30 KB without a login" ($bad -join ", ")
$names=@($f | ForEach-Object { $_.name } | Sort-Object -Unique); Say ($names.Count -eq 18) "all 18 names are different"
$areas=@($f | ForEach-Object { ($_.location -split ",")[-1].Trim() } | Sort-Object -Unique); Say ($areas.Count -ge 8) "the facilities are spread over $($areas.Count) different areas"
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time"); $d=$ist.Date.AddDays(2).ToString("yyyy-MM-dd")
$any=@($f | Where-Object { $_.name -eq "Mini Auditorium" })[0]
Say (@((Call GET "/facilities/$($any.id)/availability?date=$d" $null $sai).j).Count -ge 10) "a new facility already has slots for the booking window (Mini Auditorium on $d)"
Say (@((Call GET "/reservations/me" $null $sai).j).Count -eq 2) "Sai Vivek's two sample bookings were made"
$g=@("Badminton Court 1","Community Hall","Banquet Hall","Meeting Room A","Dance Studio","Futsal Turf")
$short=@(); foreach($n in $g){ $x=@($f | Where-Object { $_.name -eq $n })[0]; $l=@((Call GET "/facilities/$($x.id)/gallery" $null $sai).j); if($l.Count -ne 3 -or $l[0].cover -ne $true){ $short+=$n } }
Say ($short.Count -eq 0) "six facilities have a 3-picture gallery (main photo + 2 extras)" ($short -join ", ")
$x=@($f | Where-Object { $_.name -eq "Badminton Court 1" })[0]; $l=@((Call GET "/facilities/$($x.id)/gallery" $null $sai).j)
$r=Invoke-WebRequest -Uri ("http://localhost:8098"+$l[2].url) -UseBasicParsing
Say ($r.StatusCode -eq 200 -and $r.Headers["Content-Type"] -like "image/jpeg*" -and $r.RawContentLength -gt 30000) "an extra gallery picture downloads as a real JPEG without a login"
$rv=(Call GET "/facilities/ratings" $null $sai).j
Say (@($rv).Count -ge 8) "sample reviews exist for several facilities ($(@($rv).Count) have ratings)"
"---- showcase: $script:pass passed, $script:fail failed"

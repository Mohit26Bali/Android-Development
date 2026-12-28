# Dashboards and demo history: the administrator's analytics, a member's own activity, and the ten history members.
# Run:  .\run-checks.ps1 -Test analytics-check -Showcase      (the history is only seeded with -Showcase)
$b="http://localhost:8098/api/v1"; $script:pass=0; $script:fail=0
function Say($ok,$text,$extra=""){ if($ok){$script:pass++;"PASS $text"}else{$script:fail++;"FAIL $text $extra"} }
function Call($m,$u,$body=$null,$tok=$null){ $h=@{}; if($tok){$h["Authorization"]="Bearer $tok"}
  try{ $p=@{Method=$m;Uri="$b$u";Headers=$h;UseBasicParsing=$true;TimeoutSec=60}; if($body){$p.Body=($body|ConvertTo-Json);$p.ContentType="application/json"}
       $r=Invoke-WebRequest @p; $j=$null; if($r.Content){$j=$r.Content|ConvertFrom-Json}; @{s=[int]$r.StatusCode;j=$j} }
  catch{ $resp=$_.Exception.Response; $j=$null; try{$j=(New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd()|ConvertFrom-Json}catch{}; @{s=[int]$resp.StatusCode;j=$j} } }
function Token($e){ (Call POST "/auth/login" @{email=$e;password="Demo@1234"}).j.token }

$adm=Token "mohit.bali@venuehub.com"; $guest=Token "guest@venuehub.com"; $sai=Token "sai.vivek@venuehub.com"
$names=@("rahul.bhat","harsh","tarun.yadav","abhinandan.rai","anurag.bharadwaj","ambashish.sharma","hardik.gupta","mohit.yadav","aryan.gupta","hashit.gupta")

# ---- the ten history members
$tok=@{}; foreach($n in $names){ $tok[$n]=Token "$n@venuehub.com" }
Say (@($tok.Values | Where-Object { $_ }).Count -eq 10) "all ten history members can sign in with the demo password"
Say ((Call GET "/users/me" $null $tok["rahul.bhat"]).j.name -eq "Rahul Bhat") "Rahul Bhat's profile is complete"

# ---- the seeded history obeys the booking limits (nobody shows "12 of 8")
$over=@(); $reached=0
foreach($n in $names){ foreach($u in @((Call GET "/reservations/usage" $null $tok[$n]).j)){ if($u.used -gt $u.limit){ $over+="$n $($u.period) $($u.used)/$($u.limit)" }; if($u.used -eq $u.limit){ $reached++ } } }
Say ($over.Count -eq 0) "no history member is over a booking limit" ($over -join "; ")
Say ($reached -le 8) "only a few members are exactly at a limit ($reached), so the demo is not all red"

# ---- access
Say ((Call GET "/admin/analytics").s -eq 401) "analytics needs a login"
Say ((Call GET "/admin/analytics" $null $sai).s -eq 403) "a member cannot see the administrator's analytics -> 403"
Say ((Call GET "/reservations/me/stats").s -eq 401) "my activity needs a login"
Say ((Call GET "/reservations/me/stats" $null $adm).s -eq 403) "an administrator has no member activity -> 403"

# ---- the dashboard
$a=Call GET "/admin/analytics" $null $adm
$d=$a.j
Say ($a.s -eq 200 -and $d.days -eq 14 -and @($d.daily).Count -eq 14) "the default window is 14 days with one entry per day"
$ist=[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow,"India Standard Time").Date
Say ($d.daily[13].date -eq $ist.ToString("yyyy-MM-dd") -and $d.daily[0].date -eq $ist.AddDays(-13).ToString("yyyy-MM-dd")) "the days run from 13 days ago to today (India time), in order"
$sumB=($d.daily | Measure-Object bookings -Sum).Sum; $sumR=($d.daily | Measure-Object revenuePaise -Sum).Sum
Say ($sumB -gt 20) "the last 14 days have real activity ($sumB bookings)"
Say ($sumR -eq $d.revenueWindowPaise) "the window revenue equals the sum of the daily revenue"
Say (@($d.byType | ForEach-Object { $_.bookings } | Measure-Object -Sum).Sum -eq $sumB) "the booking share by type adds up to the bookings"
Say (@($d.topFacilities).Count -ge 3 -and @($d.topFacilities).Count -le 5) "the ranking lists 3 to 5 facilities"
$tb=@($d.topFacilities | ForEach-Object { $_.bookings }); $sorted=@($tb | Sort-Object -Descending)
Say (($tb -join ",") -eq ($sorted -join ",")) "the ranking is in order, most bookings first"
Say (@($d.bookedByHour).Count -eq 24 -and (($d.bookedByHour | Measure-Object -Sum).Sum -ge $sumB)) "24 hour-of-day counts, at least one hour per booking"
Say ($d.utilisationPercent -ge 1 -and $d.utilisationPercent -le 100) "utilisation is a sensible percentage ($($d.utilisationPercent)%)"
Say ($d.activeMembers -ge 5) "several different members booked ($($d.activeMembers))"
Say ($d.upcomingBookings -ge 2) "upcoming bookings are counted ($($d.upcomingBookings))"
Say ($d.revenueThisMonthPaise -gt 0) "this month's revenue is above zero"
Say ((Call GET "/admin/analytics?days=3" $null $adm).j.days -eq 7) "days=3 is raised to the minimum of 7"
$long=(Call GET "/admin/analytics?days=500" $null $adm).j
Say ($long.days -eq 90 -and @($long.daily).Count -eq 90) "days=500 is capped at 90"
Say ($long.revenueWindowPaise -ge $d.revenueWindowPaise) "a longer window never has less revenue"

# ---- a member's own activity must match their own booking list
$rahul=$tok["rahul.bhat"]
$mine=@((Call GET "/reservations/me" $null $rahul).j); $conf=@($mine | Where-Object { $_.status -eq "CONFIRMED" })
$st=(Call GET "/reservations/me/stats" $null $rahul).j
Say ($st.bookings -eq $conf.Count -and $conf.Count -ge 3) "Rahul's stats count his confirmed bookings ($($conf.Count))"
Say ($st.spentPaise -eq ($conf | Measure-Object amountPaise -Sum).Sum) "his money spent equals the sum of his bookings"
Say ([math]::Abs($st.hours - ($conf | Measure-Object hours -Sum).Sum) -lt 0.11) "his hours equal the sum of his bookings' hours"
Say (@($conf | ForEach-Object { $_.facilityName }) -contains $st.favouriteFacility -and $st.favouriteCount -ge 1) "his favourite facility is one he has booked ($($st.favouriteFacility), $($st.favouriteCount) times)"
Say ($st.cancelled -eq @($mine | Where-Object { $_.status -eq "CANCELLED" }).Count) "his cancelled count matches"
$gs=(Call GET "/reservations/me/stats" $null $guest).j
Say ($gs.bookings -eq 0 -and $gs.spentPaise -eq 0 -and $gs.favouriteFacility -eq $null) "the clean guest account has an empty activity"

# ---- the history makes reviewing genuine
$past=@($conf | Where-Object { [DateTime]::Parse($_.endAt).ToUniversalTime() -lt [DateTime]::UtcNow })
Say ($past.Count -ge 1) "Rahul has finished bookings in the past"
$fid=@((Call GET "/facilities" $null $rahul).j | Where-Object { $_.name -eq $past[0].facilityName })[0].id
$rv=(Call GET "/facilities/$fid/reviews" $null $rahul).j
Say ($rv.canReview -eq $true) "so he is allowed to review $($past[0].facilityName)"
$ratings=@((Call GET "/facilities/ratings" $null $rahul).j)
Say ($ratings.Count -ge 12) "most facilities now have ratings ($($ratings.Count) of 18)"
$al=(Call GET "/admin/reservations?size=100" $null $adm).j
Say (@($al.items | Where-Object { $_.memberName -eq "Rahul Bhat" }).Count -ge 1) "the administrator's reservation list shows the history members"
Say ($al.totalItems -gt 100) "the reservation list now has several pages ($($al.totalItems) bookings)"
"`nanalytics-check: $script:pass passed, $script:fail failed"

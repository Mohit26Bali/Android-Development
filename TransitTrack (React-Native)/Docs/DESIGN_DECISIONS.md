# TransitTrack: design decisions made by Claude

Choices the brief did not specify, and where to change them.
Backend paths are relative to `backend/src/main/java/com/transittrack/`.

## Changes to the brief's design

| # | Decision | Why | Where |
|---|---|---|---|
| 1 | A `trips` table, and minutes-from-start instead of one `plannedTime` per stop | With one time per stop, a route could run only once a day | `entity/Trip.java`, `entity/RouteStop.java` |
| 2 | OPEN cannot jump straight to RESOLVED | The brief's screen table and rules disagree; the stricter rule is used | `entity/ReportStatus.java` |
| 3 | Illegal status change is 409, stop not on route is 400 | The brief only says "reject" | `service/ReportService.java` |
| 4 | `GET /api/reports/{id}` and a status history table | The details screen needs them | `controller/ReportController.java` |

## Added behaviour

| # | Decision | Where |
|---|---|---|
| 5 | Four confidence levels; limits of 1, 5 and 30 minutes | `live/ArrivalEstimator.java` |
| 6 | A report is a rider alert for 60 minutes; the operator's case never expires | `entity/ServiceReport.java` |
| 7 | Optional `delayMinutes` (1 to 120) on delays. The middle value of current reports shifts arrivals planned within an hour | `service/LiveService.java`, `live/ArrivalEstimator.java` |
| 8 | Optional `clientKey`, so a resent report is stored once | `service/ReportService.java` |
| 9 | At most one followed bus per route | `live/BusSimulator.java` |
| 10 | Simulated routes run on a faster clock and are always marked `simulation` | `live/BusSimulator.java` |
| 11 | The app polls `/live`; no WebSocket yet, because polling is enough for one screen | `controller/RouteController.java` |
| 12 | Every trip runs every day; no weekend timetable | `entity/Trip.java` |
| 13 | Report list shows the newest 200 | `service/ReportService.java` |

## Setup

| # | Decision | Where |
|---|---|---|
| 14 | Port 8088; 8081 is Jenkins | `application.properties` |
| 15 | Own MySQL data folder on D, port 3307, because the normal MySQL stores data on C | `run.ps1`, `D:\mysql-transittrack` |
| 16 | Sample network of 5 running routes and 1 switched off (place: see 53) | `config/seed/RouteSeed.java` |
| 17 | No sign-in, as the brief says. Anyone who can reach the server can change a status or run the demo | `controller/ReportController.java`, `controller/DemoController.java` |

## App

Paths are relative to `frontend/src/`.

| # | Decision | Where |
|---|---|---|
| 18 | Minutes are shown only when something is known about the bus; a timetable time stays a clock time | `components/arrival/arrivalText.ts` |
| 19 | Offline, live times are removed at once and the saved timetable is used | `hooks/useLiveRoute.ts` |
| 20 | `departures` added to route details, so the phone can work out planned times offline | `utils/timetable.ts` |
| 21 | Reports written offline wait on the phone and are retried every 15 seconds | `hooks/useOutboxSender.ts` |
| 22 | One saved stop per rider, and no location permission | `state/commuteStore.ts` |
| 23 | The server address follows the PC that runs Expo | `services/config.ts` |
| 24 | Operator mode and the bus simulator are switches in Settings, both off at first | `screens/SettingsScreen.tsx` |
| 25 | The simulated bus runs at 15x speed | `services/demo.ts` |
| 26 | TanStack Query for server data, Zustand for the three things kept on the phone | `services/queryClient.ts`, `state/` |

## Second version: redesign and two features

| # | Decision | Where |
|---|---|---|
| 27 | Each route has a colour, stored with the route | backend `entity/BusRoute.java`, `config/seed/RouteSeed.java` |
| 28 | The panel colour shows certainty | `theme/color.ts`, `components/panel/CertaintyPanel.tsx` |
| 29 | "Still true" keeps an alert alive for another hour. Two more "over" than "still true" end it. The operator's case stays open | backend `entity/ServiceReport.java` |
| 30 | One vote per phone and report, which can be changed. Phones are told apart by a random key | backend `entity/ReportVote.java`, `state/deviceStore.ts` |
| 31 | How full: the middle of the five newest answers from the last 15 minutes; "too full" reports count as Full | backend `service/CrowdService.java` |
| 32 | How full is asked per route, not per bus, because only one bus per route is followed | backend `entity/CrowdReport.java` |
| 33 | Welcome screen plays an example instead of explaining slides | `components/welcome/ExampleLine.tsx` |
| 34 | Offline, no route claims to have "no alerts" | `screens/AlertsScreen.tsx`, `screens/RoutesScreen.tsx` |

## Third version: accounts, sharing a ride, map

| # | Decision | Where |
|---|---|---|
| 35 | Sign-in added because you asked for it; the brief leaves it out. Looking up buses, reporting and voting still work as a guest | backend `config/SecurityConfig.java` |
| 36 | Two roles, RIDER and OPERATOR. Sign-up always makes a RIDER; the operator exists only as a demo account | backend `service/AccountService.java`, `config/seed/UserSeed.java` |
| 37 | Changing a report's status now needs an operator (this replaces decision 17 and the switch from 24) | backend `config/SecurityConfig.java` |
| 38 | Tokens last 7 days. The signing key is made once by `run.ps1` and stays on this PC, git-ignored | `backend/run.ps1`, `application.properties` |
| 39 | Five wrong passwords lock an email for 5 minutes | backend `security/LoginGuard.java` |
| 40 | The token is kept in the phone's encrypted storage | `state/sessionStore.ts` |
| 41 | Sharing a ride needs an account, so made-up buses can be traced and stopped | backend `controller/RideController.java` |
| 42 | Positions are never stored. Only "metres along the route", in memory. The database knows that a ride was shared, not where it went | backend `live/RideTracker.java`, `entity/Ride.java` |
| 43 | A bus becomes visible only after it has passed the next stop, so nobody sees where a person got on | backend `live/RideTracker.java` |
| 44 | Refused positions: more than 100 m inexact, more than 60 m off the road, going backwards, faster than 90 km/h | backend `live/RideTracker.java` |
| 45 | Sharing ends at the chosen stop, after 2 minutes off the route, or after 3 hours | backend `service/RideService.java` |
| 46 | Several people on one bus count as one bus, and nobody is told how many | backend `live/SharedRides.java` |
| 47 | A route can show several buses (this replaces decision 9) | backend `live/ArrivalEstimator.java` |
| 48 | Sharing starts by holding the button, after a plain explanation | `components/ride/HoldButton.tsx`, `RideSetup.tsx` |
| 49 | "Pretend ride" drives along the route for a demo, always marked Simulated | `services/positions.ts` |
| 50 | The sample network lies on real roads, and travel times follow the real distances (place: see 53) | backend `resources/seed/network.txt` |
| 51 | `react-native-maps`: works in Expo Go without a key. A store build needs a Google Maps key | `components/map/NetworkMap.tsx` |
| 52 | Sample data is prepared before the server answers its first request | backend `config/seed/DataSeeder.java` |

## Fourth version: Mumbai and stops near me

| # | Decision | Where |
|---|---|---|
| 53 | The sample network is in Mumbai: 18 real places on real roads. Routes, numbers and times are invented; they are not BEST routes | backend `resources/seed/network.txt`, `config/seed/RouteSeed.java` |
| 54 | Buses average 18 km/h, stops included, because of city traffic | backend `config/seed/NetworkFile.java` |
| 55 | New database `transittrack_mumbai`. The old one, `transittrack`, is left as it was | `application.properties` |
| 56 | Phones forget the saved stop, sign-in and timetable of the old network, because the same numbers now mean other places. Raise `NETWORK_VERSION` when the network changes again | `state/storage.ts` |
| 57 | "Stops near me" asks for the location only when tapped (this replaces the second half of 22). The place never leaves the phone | `hooks/useNearby.ts`, `utils/nearby.ts` |
| 58 | Distances are straight lines. Beyond 30 km the app says that there are no stops near you | `components/map/NearbyCard.tsx` |
| 59 | The app opens with a welcome screen: sign in or create an account. The app cannot be used without one (the user's choice). The backend still accepts guests, as in the brief, and the app's guest code is still there but unused | `screens/WelcomeScreen.tsx` |
| 60 | The *Modern Transit* palette and the pin logo are the user's. Route colours stay as they were | `theme/tokens.ts`, `components/common/Logo.tsx`, `Docs/logo/` |
| 61 | Changed from the palette: amber text is `#B45309` and red `#C81E1E`, because the lighter ones are hard to read. The palette has no night colours; those are our own | `theme/tokens.ts` |
| 62 | A panel without any certainty is `#141D33`, not the brand navy, which is too close to route N1 | `theme/color.ts` |
| 63 | The supplied favicon is left out: it is navy on navy, so nothing can be seen | `Docs/logo/` |

## Left for later

Sharing with the screen off (needs a build, not Expo Go), notifications, "time to leave" reminder, operator overview, password reset, deleting an account.

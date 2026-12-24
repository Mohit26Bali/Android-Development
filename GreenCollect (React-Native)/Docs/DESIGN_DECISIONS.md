# GreenCollect: decisions the brief left open

## Backend

Paths are relative to `backend/src/main/java/com/greencollect/`.

| # | Decision | Where |
|---|---|---|
| 1 | Built around housing societies: they have a reason to keep records. The report covers recyclables only and is not an official filing | `service/ReportService.java` |
| 2 | No prices: scrap rates differ widely between sources | |
| 3 | Sign-in is optional, because the brief leaves it out. A guest can book, track and cancel with a random reference | `service/Access.java` |
| 4 | Addresses, phone numbers and notes are only shown to the people involved. The brief's list would show them to everybody | `service/Access.java`, `dto/response/CollectionResponse.java` |
| 5 | Changing a status needs a collector account, unlike the brief's open demo action | `service/StatusService.java` |
| 6 | An illegal step answers 409 (the brief allows 409 or 400) | `service/StatusService.java` |
| 7 | Estimates and weights are kept apart. Nothing is converted from one to the other, and the report adds up weights only | `entity/CollectionRequestItem.java` |
| 8 | Booking on a pickup day takes a place at once; other dates are allowed, and then a collector chooses the date | `service/BookingService.java`, `service/PlaceService.java` |
| 9 | One place per resident per day, so nobody can fill a day alone | `service/BookingService.java` |
| 10 | The next pickup of a series is made when one is collected, so no background job is needed. If that day is full, it waits without a place | `service/BookingService.java` |
| 11 | A missed pickup stays SCHEDULED with a new date and a history row | `service/StatusService.java` |
| 12 | Dates up to 90 days ahead | `service/BookingService.java` |
| 13 | Residents pick their society from a list, without proof that they live there. A manager can cancel a wrong booking | `service/AccountService.java` |
| 14 | Port 8090. Shares the MySQL on port 3307 with TransitTrack, in its own database | `backend/run.ps1` |
| 15 | Sample dates are counted from the day the database is first filled | `config/seed/PickupSeed.java` |
| 25 | A collector's position is kept in memory only, and only the newest one. Nobody can look up later where a collector has been. After ten minutes of silence it is forgotten | `service/LiveRounds.java` |
| 26 | Only the person who booked can follow the collector, only on the day, and only until the pickup is done. Not the manager | `service/LiveService.java` |
| 27 | Stops are sorted by the closest one next, in straight lines. The app shows this distance and the stops before you, but no arrival time, because it does not know the roads or the traffic | `service/RoundOrder.java` |
| 28 | A home in a society is put on the map by the address. Any other address only if the resident adds their location; no address is sent to a map service to look it up | `service/BookingService.java` |

## App

Paths are relative to `frontend/src/`.

| # | Decision | Where |
|---|---|---|
| 16 | One app for all roles. The tabs follow the role of whoever is signed in | `navigation/Tabs.tsx` |
| 17 | Which action buttons appear is decided by the server (`nextStatuses`), so the rules live in one place | `components/pickup/Actions.tsx` |
| 18 | A guest's bookings are found through references saved on the phone. Signing in does not move them to the account | `state/guestStore.ts`, `hooks/queries.ts` |
| 19 | Guests see counts over all pickups, labelled that way, because the brief's dashboard has no accounts | `screens/HomeScreen.tsx` |
| 20 | A weigh-in without a connection waits on the phone and is sent once, only for the collector who made it. If the server refuses it, the collector sees why | `hooks/useWeighSender.ts`, `state/weighStore.ts` |
| 21 | Only weighing works offline. Booking, confirming and moving need the server, because places can run out | |
| 22 | A promised material without a weight counts as not handed over. The app says so before saving | `screens/WeighInScreen.tsx` |
| 23 | Signing out removes saved lists from the phone, because they hold addresses. Unsent weigh-ins stay until that collector signs in again | `services/queryClient.ts` |
| 24 | The report is shared as text and says that it is not an official filing | `screens/ReportScreen.tsx` |
| 29 | Sharing starts with a button that says who can see the collector, and ends with the button, with the last stop, or when signing out | `services/roundSharer.ts`, `screens/RoundScreen.tsx` |
| 30 | Homes at one place share a pin. The numbers are the same as in the list | `utils/place.ts` |
| 31 | The app opens with a welcome screen: sign in or create an account. The app cannot be used without one (the user's choice). The backend still accepts guests, as in the brief, and the app's guest code is still there but unused | `screens/WelcomeScreen.tsx` |

## Known limits

Positions are only sent while the app is open, because Expo Go does not allow more. During Google Maps directions, residents see "last seen". A backend restart forgets the rounds until the next position arrives.

No password reset or account deletion. Guests are not limited in how many pickups they book. Tokens last 7 days and cannot be withdrawn earlier.

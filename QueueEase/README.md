# QueueEase: Local Service Appointments & Queue Tokens

Book a time slot, or take a walk-in queue token, without standing in line.
Built for the Flutter + Spring Boot 8-hour hackathon (Assignment 2). This is a scheduling prototype: no payments,
and not a medical or emergency service.

| Part | Folder | Stack |
|---|---|---|
| Mobile app | [`frontend/`](frontend/README.md) | Flutter 3.50 / Dart 3.14, Material 3, Provider |
| REST API | [`backend/`](backend/README.md) | Java 17, Spring Boot 3.5, Spring Data JPA, Spring Security (JWT), MySQL 8.4 |
| API reference | [`docs/API.md`](docs/API.md) | every endpoint with sample JSON |

## Features

**Appointments**
- Browse 10 sample providers across 7 categories (Salon, Barber, Repair, Tailoring, Cycles, Pet Care, Photography)
  with search and category filters. Each card shows the next free slot and the live walk-in queue.
- Provider page: photo header, hours, slot length, fee, tap-to-copy address.
- 14-day date strip and a slot grid grouped Morning / Afternoon / Evening, with free, taken and selected states.
- Booking form (prefilled name and mobile, optional note) returns a **unique booking reference**.
- A confirmation ticket with a drawn check mark, barcode and stamp.
- "My tickets": Upcoming / Past / Cancelled, ticket details with a live countdown, and cancel while the booking is `BOOKED`
  (the slot is released immediately).

**Walk-in queue tokens**
- Take a token for a provider, see "now serving" roll forward, people ahead and the estimated wait.
- The page updates live and turns coral with a haptic buzz when it is your turn. You can leave the queue.
- A demo simulator advances the counter and adds walk-ins so the queue keeps moving.

**Rules enforced by the backend**
- A slot can have **only one active booking**, enforced in the service (row lock) **and** in the database (unique key).
- A duplicate or racing booking returns **409 Conflict**; the app shows a "just missed it" state and refreshes the grid.
- Past slots cannot be booked; only `BOOKED`, not-yet-started appointments can be cancelled; repeat cancellation is a clear 409.
- Customers can only ever see or cancel their own bookings.

**Accounts**: register and sign in with a mobile number and password (BCrypt, JWT, 12 h), session restore, and an automatic
return to login when a token expires.

**Design**: a "paper ticket" identity: ink-navy and cream with violet and coral accents, ArchivoBlack and SpaceMono type,
notched ticket cards with perforation and barcode stubs, rolling-number counters, a floating pill navigation bar, real photos
(Pexels), haptics and dark mode.

## Quick start

1. MySQL running locally (the schema is created automatically).
2. **Backend**: see [backend/README.md](backend/README.md). Create `backend/config/application.properties` from the example
   (MySQL password and a JWT secret), then `mvn package` and `java -jar target/queueease-backend-1.0.0.jar` **from the `backend` folder**.
3. **App**: see [frontend/README.md](frontend/README.md). Build the APK, install it, and set the server address to `http://<PC-IP>:8084`.
4. Sign in with a demo account.

### Demo accounts

Password for all three: `Queue@123`.

| Name | Mobile |
|---|---|
| Rohan Deshmukh | 9811100001 (has an upcoming, a past and a cancelled booking) |
| Sana Qureshi | 9811100002 |
| Vikram Rathod | 9811100003 |

A fresh database is seeded with 10 providers, about 1,540 slots (3 days back to 7 days ahead, about a quarter already booked by
"other customers") and a live queue per provider. Everything is relative to today.

## Ports

| What | Port |
|---|---|
| QueueEase API | **8084** |
| In use by other tools on this machine (avoid) | 8081 Jenkins, 8082 PantryPal, 8083 Expo dev server, 8085 SplitMate |

Phone base URL: `http://<your PC's Wi-Fi IP>:8084`.

## Status and honest limits

Verified with `curl` against the running backend: login (200 / 401), registration validation (400 / 409), provider and slot
listing, date-range validation, **a simultaneous two-customer race for one slot (exactly one 201, one 409)**, cancel then rebook,
repeat-cancel 409, ownership (another user gets 404), `?mobile=` (own 200, someone else's 403), invalid mobile and wrong provider 400,
past-slot 400, and the token flow (take 201, duplicate 409, cancel).
The app compiles (`flutter analyze` is clean) and a debug APK builds.

Not yet done:
- **The app has not been run on a physical phone**, so the layout, gestures and animations are untested on a device.
- No automated tests (unit or widget).
- The queue "now serving" counter is a **simulation** (a scheduler), not a real staff console.
- Open CORS and plain HTTP: tighten before any real deployment.
- There is no provider/admin UI; providers and slots are seeded.

## Credits

Photos are from [Pexels](https://www.pexels.com) (credits in `frontend/assets/credits.json`). Fonts ArchivoBlack and SpaceMono are
open-licence (SIL OFL) from Google Fonts.

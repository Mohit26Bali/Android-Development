# VenueHub backend

The REST API behind VenueHub, an app for booking shared rooms, courts and halls in fixed time slots. Its one promise: **a confirmed slot belongs to one member, and two people can never hold the same one.**

- [VenueHub backend](#venuehub-backend)
  - [What it does](#what-it-does)
  - [Tech stack](#tech-stack)
  - [Prerequisites](#prerequisites)
  - [Quick start](#quick-start)
  - [Configuration](#configuration)
    - [Environment variables](#environment-variables)
    - [Business settings (`application.properties`, no code change needed)](#business-settings-applicationproperties-no-code-change-needed)
  - [Demo data and accounts](#demo-data-and-accounts)
  - [Try it](#try-it)
    - [In Swagger UI](#in-swagger-ui)
    - [From PowerShell](#from-powershell)
  - [API overview](#api-overview)
  - [Roles and permissions](#roles-and-permissions)
  - [Business rules](#business-rules)
  - [How double booking is prevented](#how-double-booking-is-prevented)
  - [Data model](#data-model)
  - [Errors](#errors)
  - [Project layout](#project-layout)
  - [Troubleshooting](#troubleshooting)

## What it does

| Area | Features |
| --- | --- |
| Sign-up and login | Three-step sign-up (account, contact, interests) with a password strength checker. Login with JWT. Change password |
| Facilities | List and details, opening hours, rules, type, price, a photo gallery (up to 8 extra pictures), reviews and ratings from members who have used the place |
| Availability | The slots a member can book on a date: inside opening hours, not started, not blocked, not booked |
| Booking | Book one or more back-to-back hours with attendees, a purpose and a note; booking limits per week, month and year; pay (demo provider or Razorpay) while the slot is held; change, move or cancel before a cutoff |
| Administration | Create, edit and switch off facilities, add photos and a gallery, block periods, make slots, list reservations, cancel any booking, manage booking purposes, and a dashboard (`/admin/analytics`) |
| Assistant | A chat assistant for members (Groq): looks up their bookings, summarises reviews, finds free times and explains the rules. Read-only: it cannot book, cancel or pay |
| Notifications | A message list per member, push token registration, push through Expo after a booking is confirmed or cancelled |

## Tech stack

| Part | Choice |
| --- | --- |
| Language | Java 17 |
| Framework | Spring Boot 4.2 (web, data JPA, validation, security, OAuth2 resource server) |
| Database | MySQL 8, schema created and updated by Hibernate (`ddl-auto=update`) |
| Authentication | JWT (HS256, 1 hour), passwords hashed with BCrypt |
| API documentation | springdoc OpenAPI, Swagger UI |
| Payments and AI | Razorpay (test mode) behind a provider interface with a demo provider; Groq (`openai/gpt-oss-20b`) for the assistant, called only from the backend |
| Build | Maven (the wrapper `mvnw` is included, no Maven install needed) |

## Prerequisites

- **JDK 17 or newer.** Check with `java -version`. If `JAVA_HOME` points at an older Java, builds fail (see [Troubleshooting](#troubleshooting)).
- **MySQL 8** running on `localhost:3306`.
- The MySQL password in the `DB_PASSWORD` environment variable (below).

## Quick start

1. **Set the MySQL password once** (never put it in a file). Open a new terminal afterwards so it is picked up:

   ```powershell
   [Environment]::SetEnvironmentVariable("DB_PASSWORD", "<your MySQL root password>", "User")
   ```

2. **Start the server** from this folder:

   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```

   The database `venuehub` and all tables are created on the first start. Wait for `Started VenueHubApplication`.
3. **Check it:**
   - Health: <http://localhost:8090/api/v1/health> should answer `{"status":"UP", ...}`
   - Swagger UI: <http://localhost:8090/swagger-ui.html>

To stop, press `Ctrl+C`.

## Configuration

Everything is set through environment variables or `src/main/resources/application.properties`. Environment variables win. **No secret is stored in the repository.**

**Where to put secrets.** Create `backend/config/application.properties` (it is git-ignored, and Spring Boot reads it automatically when you start the server from the `backend` folder). For example:

```properties
# the AI assistant (Groq)
app.chat.groq-api-key=<your Groq key>
# real payments through Razorpay TEST mode (the default is the demo provider, which needs nothing)
app.payments.provider=razorpay
app.payments.razorpay.key-id=rzp_test_...
app.payments.razorpay.key-secret=...
```

Without a Groq key the assistant answers "not set up yet" and nothing else is affected. Without Razorpay keys the demo provider is used. The automated checks never read this file.

### Environment variables

| Variable | Meaning | Default |
| --- | --- | --- |
| `DB_PASSWORD` | MySQL password | empty |
| `DB_USERNAME` | MySQL user | `root` |
| `DB_URL` | JDBC address of the database | local `venuehub` database (created if missing) |
| `SERVER_PORT` | Port the API listens on | `8090` |
| `VENUEHUB_JWT_SECRET` | Base64 signing key, at least 32 bytes. Without it a random key is made at startup, so tokens stop working after a restart | random |
| `SEED_DEMO_DATA` | Create demo accounts, facilities and slots | `true` |
| `SEED_FACILITY_SET` | `showcase` makes 18 facilities with photos (6 courts, 6 halls, 6 rooms); `basic` makes the original 3 without photos (used by the automated checks) | `showcase` |
| `SEED_HISTORY` | `true` adds ten more demo members and about two months of bookings and reviews, for the dashboard. The first start then takes about two minutes. The automated checks turn it off | `true` |
| `GROQ_API_KEY` | The key for the chat assistant. Better: put `app.chat.groq-api-key=...` in the git-ignored `backend/config/application.properties`. Without a key the assistant answers 503 "not set up yet" and nothing else is affected | none |
| `GROQ_MODEL` | The Groq model | `openai/gpt-oss-20b` |
| `PUSH_ENABLED` | Send push notifications through Expo. `false` stops all sending | `true` |
| `VENUEHUB_PHOTO_DIR` | Folder for facility photos | `uploads/photos` |

### Business settings (`application.properties`, no code change needed)

| Setting | Meaning | Default |
| --- | --- | --- |
| `app.timezone` | The business timezone: what "a date" means | `Asia/Kolkata` |
| `app.cancellation-cutoff-hours` | Members can cancel until this many hours before the slot starts | `2` |
| `app.slot-minutes` | Length of a slot | `60` |
| `app.slot-days-ahead` | How many days ahead members can book, and so how many days of slots are kept made. The app's calendar reads it from `GET /settings` (`slotDaysAhead`) | `60` |
| `app.max-active-bookings` | Upcoming confirmed bookings one member may hold | `5` |
| `app.slots.top-up-seconds` | How often `SlotTopUpJob` makes sure every active facility has slots for the next `slot-days-ahead` days | `3600` |
| `app.payments.enabled` | `false` confirms every booking at once, whatever the price | `true` |
| `app.payments.provider` | `demo` (no real money) or `razorpay` (needs `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the environment, never in a file) | `demo` |
| `app.payments.hold-seconds` | How long an unpaid booking keeps its slots | `600` |
| `app.payments.expiry-check-seconds` | How often unpaid holds that ran out are released | `30` |
| `app.limits.per-week` | Confirmed bookings one member may hold per calendar week (Mon to Sun); `0` = no limit | `0` |
| `app.limits.per-month` | The same, per calendar month | `8` |
| `app.limits.per-year` | The same, per calendar year | `60` |
| `app.jwt.expiration-ms` | Login token lifetime | `3600000` (1 hour) |

## Demo data and accounts

With `SEED_DEMO_DATA=true` (the default):

- **Once:** the accounts, 18 facilities with photos (six courts, six halls, six rooms; see `SEED_FACILITY_SET`), the booking purposes, sample reviews, and two months of history are created. The photos are in `src/main/resources/seed-photos/` (free Pexels pictures credited in `LICENSES.md` there; six facilities also have two gallery pictures). The first start takes about two minutes because of the history. To start again from scratch: stop the server, `DROP DATABASE venuehub;`, delete `backend\uploads`, start it.
- **At every start:** slots are topped up for the whole booking window (`app.slot-days-ahead`, 60 days by default), so the demo never runs out of future slots.
- **History (`SEED_HISTORY`, default true):** ten more members and about 200 bookings from 60 days ago to a week ahead (courts busy in the evening, halls at weekends, one in eight past bookings cancelled), made to OBEY the booking limits, plus reviews from members who have a finished booking. A fixed random seed makes it identical every time, so the dashboard shows the same numbers on every demo.

| Name | Role | Email | Notes |
| --- | --- | --- | --- |
| Mohit Bali | Administrator | `mohit.bali@venuehub.com` | |
| Sachin Suryawanshi | Member | `sachin.suryawanshi@venuehub.com` | no bookings |
| Vinod | Member | `vinod@venuehub.com` | no bookings |
| Sai Vivek | Member | `sai.vivek@venuehub.com` | two upcoming sample bookings |
| Demo Guest | Member | `guest@venuehub.com` | always empty, so the empty screens can be shown |
| Rahul Bhat, Harsh, Tarun Singh Yadav, Abhinandan Rai, Anurag Bharadwaj, Ambashish Kumar Sharma, Hardik Gupta, Mohit Yadav, Aryan Gupta, Hashit Gupta | Members | `rahul.bhat@`, `harsh@`, `tarun.yadav@`, `abhinandan.rai@`, `anurag.bharadwaj@`, `ambashish.sharma@`, `hardik.gupta@`, `mohit.yadav@`, `aryan.gupta@`, `hashit.gupta@` (all `@venuehub.com`) | two months of history |

The addresses and phone numbers are made up. With `SEED_FACILITY_SET=basic` only the original three facilities are made (Badminton Court 1, Meeting Room A, Community Hall); the automated checks use that set.

`Demo@1234` is a documented demo credential, not a secret. Set `SEED_DEMO_DATA=false` for any real use.

## Try it

### In Swagger UI

1. Open <http://localhost:8090/swagger-ui.html>.
2. Run `POST /api/v1/auth/login` with `{"email": "sachin.suryawanshi@venuehub.com", "password": "Demo@1234"}` and copy the `token` from the answer.
3. Click **Authorize**, paste the token, and call any endpoint.

### From PowerShell

```powershell
$base = "http://localhost:8090/api/v1"
$login = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType "application/json" `
         -Body (@{ email = "sachin.suryawanshi@venuehub.com"; password = "Demo@1234" } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.token)" }

$facilities = Invoke-RestMethod -Uri "$base/facilities" -Headers $h
$tomorrow   = (Get-Date).AddDays(1).ToString("yyyy-MM-dd")
$slots      = Invoke-RestMethod -Uri "$base/facilities/$($facilities[0].id)/availability?date=$tomorrow" -Headers $h

Invoke-RestMethod -Method Post -Uri "$base/reservations" -Headers $h -ContentType "application/json" `
         -Body (@{ slotId = $slots[0].id; hours = 2; attendees = 2 } | ConvertTo-Json)
```

Run the last line twice with a second member's token to see the "slot just taken" answer (409).

## API overview

All paths start with `/api/v1`. Every endpoint, with request and response examples, is documented live in Swagger UI (`/swagger-ui.html`).

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /health` | Anyone | Is the server reachable |
| `POST /auth/register` | Anyone | Sign-up step 1 (always a Member) |
| `POST /auth/login` | Anyone | Sign in |
| `GET /users/me` | Signed in | My profile |
| `PUT /users/me` | Signed in | Sign-up step 2 / Profile: phone, and the address in parts (house number and street, city, 6-digit PIN) |
| `PUT /users/me/name` | Signed in | Change my name |
| `PUT /users/me/interests` | Signed in | Sign-up step 3 (empty list skips) |
| `PUT /users/me/password` | Signed in | Change password |
| `GET /settings` | Signed in | The booking rules the app shows (cancellation cutoff, slot length, booking limit, timezone) |
| `GET /facilities`, `/facilities/{id}` | Signed in | Facilities and details |
| `GET /facilities/{id}/photo` | Public | The facility photo |
| `GET /facilities/{id}/gallery` | Any login | The photo gallery (main photo first, then up to 8 extras); the pictures are public |
| `GET/PUT/DELETE /facilities/{id}/reviews`, `GET /facilities/ratings` | Login (write: Member) | Reviews and ratings, see docs/API.md |
| `GET /facilities/{id}/availability?date=` | Signed in | Bookable slots for a date |
| `POST /reservations` | Member | Book one or more back-to-back hours, starting at `slotId` (`hours` defaults to 1, at most the facility's `maxHours`; an optional `purposeId` can shorten that) |
| `GET /admin/facilities/{id}/slots?date=` | Admin | Every hour of a facility on a day: FREE, BOOKED (who, which booking), BLOCKED (why), CLOSED or PAST |
| `POST /reservations/{id}/pay` | Member | Opens (or reuses) the payment order of my unpaid booking |
| `POST /reservations/{id}/demo-pay` | Member | Pays with the demo provider (404 when a real provider is on) |
| `POST /payments/verify` | Public | The checkout page reports a payment; the provider's signature proves it |
| `GET /pay/{orderId}` | Public | The Razorpay checkout page for one order (a web page, not JSON) |
| `GET /facilities/{id}/purposes` | Signed in | What a booking here can be for, with the longest booking for each |
| `GET/POST /admin/purposes`, `PUT /admin/purposes/{id}` | Admin | Manage booking purposes |
| `GET /reservations/me` | Member | My reservations |
| `GET /reservations/usage` | Member | How much of my weekly, monthly and yearly allowance is used |
| `PATCH /reservations/{id}` | Member (owner) | Change attendees and note |
| `PATCH /reservations/{id}/reschedule` | Member (owner) | Move to another slot at the same facility |
| `PATCH /reservations/{id}/cancel` | Member (owner) | Cancel before the cutoff |
| `POST /devices`, `DELETE /devices` | Signed in | Register or remove this phone for push |
| `GET /notifications`, `/notifications/unread-count`, `PATCH /notifications/{id}/read` | Signed in | My messages |
| `GET, POST /admin/facilities`, `PUT /admin/facilities/{id}` | Admin | Manage facilities |
| `POST /admin/facilities/{id}/photo` | Admin | Upload a facility photo |
| `POST /admin/facilities/{id}/gallery`, `DELETE /admin/facilities/{id}/gallery/{photoId}` | Admin | Add (up to 8) or delete an extra gallery picture |
| `GET /admin/analytics?days=14` | Admin | The dashboard numbers |
| `GET /reservations/me/stats` | Member | My own activity (bookings, hours, spent, favourite) |
| `POST /chat` | Member | Ask the assistant (needs a Groq key) |
| `POST, GET /admin/facility-blocks`, `DELETE /admin/facility-blocks/{id}` | Admin | Block, list and remove blocks |
| `POST /admin/slots` | Admin | Make slots for a day, or for `days` days in a row |
| `GET /admin/reservations` | Admin | All reservations, paged |
| `PATCH /admin/reservations/{id}/cancel` | Admin | Cancel any reservation |

## Roles and permissions

Two roles are enough: **MEMBER** and **ADMIN**. Anyone can sign up, and always as a Member. An administrator account can only be seeded.

| Action | Member | Admin |
| --- | --- | --- |
| Sign up, log in, edit own profile, change password | yes | yes |
| Browse facilities and availability | yes | yes |
| Book, view own bookings, cancel own booking | yes | no (403) |
| See other members' bookings or names | no | yes |
| Manage facilities, photos, blocks, slots | no (403) | yes |
| Cancel any booking | no | yes |

Permissions are enforced on the server, in `SecurityConfig` (by role) and in the services (by ownership). Hiding a button in the app is not security.

## Business rules

1. A slot has at most one active (CONFIRMED) reservation. A cancelled one frees the slot.
2. The server rechecks availability at booking time. An earlier availability answer is not a promise.
3. Only the owner can see or cancel a reservation. Someone else's reservation looks like it does not exist (404).
4. Members can cancel until the cutoff before the slot starts. Cancelling twice gives the same answer.
5. A block never silently removes a confirmed booking: the administrator gets 409 instead.
6. Attendees may not exceed the facility's capacity.
6b. **Payments.** A facility has a price per hour (`pricePerHourPaise`, whole paise, 0 = free). A priced booking starts `PENDING_PAYMENT` and holds its slots for `app.payments.hold-seconds`; paying makes it `CONFIRMED`; if the time runs out `PaymentExpiryJob` releases the slots (`EXPIRED`). Unpaid holds count against the 5-upcoming cap and the limits. Cancelling a paid booking (member before the cutoff, or the administrator any time) refunds in full; if the provider refuses the refund the cancel is undone. Money is whole paise; the amount is copied into the booking, so a price change never alters it. Written in `PaymentService` with `DemoGateway` and `RazorpayGateway` behind `PaymentGateway`.
7. A member can hold at most `app.max-active-bookings` upcoming bookings, and at most `app.limits.per-week` / `per-month` / `per-year` confirmed bookings in any calendar week, month or year (counted by the date of the slot in venue time; cancelling frees the allowance; a move is checked against the new date; `0` switches a limit off). Written in `BookingLimitService`.
8. A facility with upcoming bookings cannot be switched off.
9. Times are stored in UTC. "A date" means that day in the business timezone.
10. The signed-in user comes from the token, never from an id sent by the app.
11. A notice about a booking is sent only after the booking has committed.

## How double booking is prevented

Two layers, so that no mistake in the code can allow two bookings of one slot:

1. **A row lock.** Booking, cancelling and blocking first lock the facility row (`SELECT ... FOR UPDATE`). Two requests for the same facility then run one after the other, and the second finds the slot taken and receives `409`.
2. **A database rule.** `reservation_slots.active_slot_id` is unique. A booking is one `reservations` row plus one `reservation_slots` row for each hour it holds; that column holds the slot id while the booking is CONFIRMED and is `NULL` after cancelling or moving. MySQL allows many `NULL`s in a unique index, so released hours never block a slot, but two active holds on one slot are impossible.

This is checked by sending 20 simultaneous requests for one slot: exactly one succeeds and nineteen get `409`.

## Data model

Fourteen tables, created automatically (`ddl-auto=update`).

| Table | Holds |
| --- | --- |
| `users`, `user_interests` | Accounts (name, email, password hash, role, phone, address, whether sign-up is finished) and what each member will use VenueHub for |
| `facilities` | Rooms, courts and halls: type, capacity, price per hour in paise, longest booking, rules, opening hours, active flag |
| `facility_photos`, `facility_gallery` | The main photo and the up to 8 extra pictures of a facility (the pictures are files on disk) |
| `facility_slots` | Bookable one-hour windows in UTC, unique per facility and start time |
| `facility_blocks` | Periods when a facility cannot be booked |
| `reservations` | Bookings: member, facility, start and end, status, attendees, note, purpose, amount |
| `reservation_slots` | The hours of a booking, with a unique key that makes double booking impossible |
| `booking_purposes` | What a booking can be for, each with its own longest booking |
| `payments` | One row per attempt to pay: provider, order, amount, status |
| `reviews` | One rating (1 to 5) and comment per member per facility |
| `device_tokens`, `notifications` | Phones that receive push, and the notices kept for each user |

Facility photos are saved in `uploads/photos` (change with `VENUEHUB_PHOTO_DIR`). That folder is not in git. If you reset the database, delete it too.

## Errors

Every error has the same shape, with a plain sentence the app can show as it is:

```json
{ "status": 409, "message": "That slot was just taken. Pick another time.", "fieldErrors": {} }
```

`fieldErrors` names the field when one is wrong, for example `{"password": "Add an uppercase letter"}`. Stack traces and internal messages are never sent.

| Status | Meaning |
| --- | --- |
| 400 | A field is missing or wrong |
| 401 | No or bad token, or wrong login details |
| 403 | Signed in, but the role is not allowed |
| 404 | Not found, or not yours |
| 409 | A business rule stopped it (slot taken, past the cutoff, booking limit...) |
| 413 | Photo larger than 5 MB |
| 429 | Too many assistant questions, or the AI service is busy |
| 502 | The AI service failed (a plain sentence is returned) |
| 503 | The assistant has no key configured |

## Project layout

```text
backend/
  pom.xml                     dependencies and Java version
  mvnw, mvnw.cmd, .mvn/       Maven wrapper
  src/test/                   JUnit 5 / Spring Boot tests (in-memory H2)
  api-tests/                  live API checks and how to run them
  config/application.properties  YOUR secrets (Groq key, Razorpay test keys); git-ignored, you create it
  src/main/resources/
    application.properties    settings (no secrets)
  src/main/java/com/venuehub/
    VenueHubApplication.java  starts the app
    controller/               HTTP only: read the request, call one service
    service/                  the rules: booking, availability, limits, payments, reviews, gallery, analytics, the assistant (ChatService, ChatTools, GroqClient), admin, notifications, photos
    payment/                  the payment providers (demo and Razorpay) behind one interface
    repository/               database queries
    entity/                   tables and enums
    dto/request, dto/response what goes in and out of the API
    validation/               password strength, phone number
    security/                 token creation, current user, 401 and 403 as JSON
    exception/                one place that turns errors into the error shape
    config/                   security rules, JWT, CORS, Swagger, business settings, demo data
```

How a request travels: `controller` (reads it, checks the fields) calls a `service` (applies the rules inside a transaction), which uses a `repository` (queries) on `entity` objects, and answers with a `dto`.

## Tests

### JUnit 5 / Spring Boot tests (`mvnw test`)

```powershell
cd backend
.\mvnw.cmd test
```

49 tests, about a minute, no MySQL needed: they run the real application (every layer, real security and database rules) on an in-memory H2 database, through HTTP-style requests, as the app does. They never read your `config/application.properties` and never touch real data.

| Test class | What it proves |
| --- | --- |
| `AuthApiTest` (10) | valid login returns token and role; wrong password and unknown email are 401 and name the field; missing or garbage tokens are rejected; a member gets 403 on admin endpoints; sign-up always makes a Member; weak password or bad email is 400 and not saved; the assistant needs a member and says plainly when no key is set |
| `BookingRulesTest` (11) | only active facilities are listed; availability needs a date; a booked slot disappears; booking is 201 and linked to the member; the same slot twice is 409; members see only their own bookings; someone else's booking cannot be cancelled (404); cancelling frees the slot and repeating it is harmless; capacity and hours are enforced; multi-hour bookings hold every hour; notifications are created |
| `ConcurrencyTest` (2) | eight members booking the same slot at the same moment: exactly one wins; one member double-tapping cannot hold it twice |
| `AdminBlockTest` (4) | only admins block; a blocked slot is not offered or bookable; a block cannot break a confirmed booking (409); the admin list and cancel |
| `CutoffRuleTest` (2) | inside the cancellation cutoff is 409, before it works (the cutoff is set to 100 hours so no waiting) |
| `BookingLimitTest` (3) | the third booking in a month is 409 with the reason; another month and another member are free; cancelling gives the allowance back |
| `PaymentFlowTest` (5) | a priced booking is held (`PENDING_PAYMENT`) with the amount worked out by the server and a cheating amount ignored; a held slot cannot be booked by others; only the owner pays; an unpaid hold expires and releases the slot; giving up is free |
| `ReviewRulesTest` (5) | review only after a finished booking; one per member, writing again edits; averages; reviewers shown as first name and last initial, never an email; stars and comment limits; roles and deleting |
| `ValidationRulesTest` (4), `ReviewResponseTest` (1), `ChatServiceTest` (2) | the pure rules: phone numbers, password policy (including look-alike swaps and the app's own name), address plausibility, short names, the assistant's plain-text cleaning and its safety rules |

To prove the tests can fail, the booking-limit check was removed once on purpose: all three limit tests failed, and the code was restored.

### Live API checks (PowerShell)

The backend is checked by live API checks: PowerShell scripts that start the real server on a temporary database (deleted afterwards), call the endpoints over HTTP, and report each check. They never touch your real `venuehub` database and never send real push messages.

```powershell
cd backend\api-tests
.\run-checks.ps1                                   # all API checks
.\run-checks.ps1 -Test cutoff-check -Cutoff 100    # the cancellation cutoff
```

Last results: the main run is **135 of 135**. The separate checks: cutoff, booking limits (week, month and year), multi-hour (33), purposes (26), payments with the demo provider (42), Razorpay logic with made-up keys (21), admin forms (18), slots (23), profile (18), reviews (29), gallery (19), showcase data (13), analytics with the seeded history (34), and the assistant (34, with a scripted stand-in for the AI, so no key and no quota; plus 2 for the no-key case).

```powershell
.\run-checks.ps1 -Test reviews-check
.\run-checks.ps1 -Test gallery-check
.\run-checks.ps1 -Test analytics-check -Showcase     # the history is only seeded with -Showcase
.\run-checks.ps1 -Test chat-check
.\run-checks.ps1 -Test chat-smoke -Showcase          # a few REAL questions to Groq (reads your key file, never prints it); read the answers by eye
```

The runner makes the server read only the packaged settings, so your local `config/application.properties` (real keys) is never used by a test.

## Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| `release version 17 not supported` or the build fails at compile | `JAVA_HOME` points at an older JDK. Point it at JDK 17 or newer for the terminal: `$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"` |
| `Access denied for user 'root'` or the server cannot connect | `DB_PASSWORD` is missing or wrong, or the terminal was opened before you set it. Set it again and open a **new** terminal. Make sure MySQL is running |
| `Port 8090 was already in use` | Another program uses the port. Stop it, or start on another port: `$env:SERVER_PORT = "8091"` |
| Every request returns 401 after a restart | No `VENUEHUB_JWT_SECRET` is set, so a new random key is made at each start and old tokens stop working. Log in again, or set the variable |
| No slots are shown for a date | Slots exist for 60 days ahead by default and `SlotTopUpJob` keeps that window rolling every hour. Make slots by hand with `POST /admin/slots` (or the app's Slots screen), or raise `app.slot-days-ahead` |
| A photo upload says it is not a photo | Only real JPEG, PNG or WebP files up to 5 MB are accepted. The file type is read from the file itself, not its name |
| Push notifications do not arrive | Push needs a real phone with a development build and its own Firebase setup. The message is still saved and shows in `GET /notifications`. Set `PUSH_ENABLED=false` to turn sending off |
| You want a clean slate | Stop the server, run `DROP DATABASE venuehub;` in MySQL, delete `backend\uploads`, and start again |

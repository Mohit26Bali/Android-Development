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
| Facilities | List and details, opening hours, rules, type (court, room, hall), optional photo |
| Availability | The slots a member can book on a date: inside opening hours, not started, not blocked, not booked |
| Booking | Book a slot with attendees and an optional note, see my bookings, change a booking, move it to another time, cancel before a cutoff |
| Administration | Create, edit and switch off facilities, add photos, block periods, make slots, list reservations, cancel any booking |
| Notifications | A message list per member, push token registration, push through Expo after a booking is confirmed or cancelled |

## Tech stack

| Part | Choice |
| --- | --- |
| Language | Java 17 |
| Framework | Spring Boot 4.2 (web, data JPA, validation, security, OAuth2 resource server) |
| Database | MySQL 8, schema created and updated by Hibernate (`ddl-auto=update`) |
| Authentication | JWT (HS256, 1 hour), passwords hashed with BCrypt |
| API documentation | springdoc OpenAPI, Swagger UI |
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

### Environment variables

| Variable | Meaning | Default |
| --- | --- | --- |
| `DB_PASSWORD` | MySQL password | empty |
| `DB_USERNAME` | MySQL user | `root` |
| `DB_URL` | JDBC address of the database | local `venuehub` database (created if missing) |
| `SERVER_PORT` | Port the API listens on | `8090` |
| `VENUEHUB_JWT_SECRET` | Base64 signing key, at least 32 bytes. Without it a random key is made at startup, so tokens stop working after a restart | random |
| `SEED_DEMO_DATA` | Create demo accounts, facilities and slots | `true` |
| `PUSH_ENABLED` | Send push notifications through Expo. `false` stops all sending | `true` |
| `VENUEHUB_PHOTO_DIR` | Folder for facility photos | `uploads/photos` |

### Business settings (`application.properties`, no code change needed)

| Setting | Meaning | Default |
| --- | --- | --- |
| `app.timezone` | The business timezone: what "a date" means | `Asia/Kolkata` |
| `app.cancellation-cutoff-hours` | Members can cancel until this many hours before the slot starts | `2` |
| `app.slot-minutes` | Length of a slot | `60` |
| `app.slot-days-ahead` | How many days of slots are kept made in advance | `14` |
| `app.max-active-bookings` | Upcoming confirmed bookings one member may hold | `5` |
| `app.jwt.expiration-ms` | Login token lifetime | `3600000` (1 hour) |

## Demo data and accounts

With `SEED_DEMO_DATA=true` (the default):

- **Once:** five accounts and three facilities are created. All accounts use the demo password `Demo@1234`.
- **At every start:** slots are topped up for the next 14 days, so the demo never runs out of future slots.

| Name | Role | Email | Interests |
| --- | --- | --- | --- |
| Mohit Bali | Administrator | `mohit.bali@venuehub.com` | none |
| Sachin Suryawanshi | Member | `sachin.suryawanshi@venuehub.com` | sports and fitness, meetings |
| Vinod | Member | `vinod@venuehub.com` | events and parties |
| Sai Vivek | Member | `sai.vivek@venuehub.com` | study or practice, classes and workshops (has two sample bookings) |
| Demo Guest | Member | `guest@venuehub.com` | none. Never books, so the empty screens can always be shown |

The accounts are the project team, plus a clean guest. Phone numbers and addresses are made up. Sai Vivek gets two sample bookings so the administrator's list is not empty; no other account has any.

| Facility | Type | Capacity | Hours |
| --- | --- | --- | --- |
| Badminton Court 1 | court | 4 | 06:00 to 22:00 |
| Meeting Room A | room | 8 | 09:00 to 18:00 |
| Community Hall | hall | 60 | 08:00 to 21:00 |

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
         -Body (@{ slotId = $slots[0].id; attendees = 2 } | ConvertTo-Json)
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
| `GET /facilities`, `/facilities/{id}` | Signed in | Facilities and details |
| `GET /facilities/{id}/photo` | Public | The facility photo |
| `GET /facilities/{id}/availability?date=` | Signed in | Bookable slots for a date |
| `POST /reservations` | Member | Book a slot |
| `GET /reservations/me` | Member | My reservations |
| `PATCH /reservations/{id}` | Member (owner) | Change attendees and note |
| `PATCH /reservations/{id}/reschedule` | Member (owner) | Move to another slot at the same facility |
| `PATCH /reservations/{id}/cancel` | Member (owner) | Cancel before the cutoff |
| `POST /devices`, `DELETE /devices` | Signed in | Register or remove this phone for push |
| `GET /notifications`, `/notifications/unread-count`, `PATCH /notifications/{id}/read` | Signed in | My messages |
| `GET, POST /admin/facilities`, `PUT /admin/facilities/{id}` | Admin | Manage facilities |
| `POST /admin/facilities/{id}/photo` | Admin | Upload a facility photo |
| `POST, GET /admin/facility-blocks`, `DELETE /admin/facility-blocks/{id}` | Admin | Block, list and remove blocks |
| `POST /admin/slots` | Admin | Make a day's slots |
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
7. A member can hold at most `app.max-active-bookings` upcoming bookings.
8. A facility with upcoming bookings cannot be switched off.
9. Times are stored in UTC. "A date" means that day in the business timezone.
10. The signed-in user comes from the token, never from an id sent by the app.
11. A notice about a booking is sent only after the booking has committed.

## How double booking is prevented

Two layers, so that no mistake in the code can allow two bookings of one slot:

1. **A row lock.** Booking, cancelling and blocking first lock the facility row (`SELECT ... FOR UPDATE`). Two requests for the same facility then run one after the other, and the second finds the slot taken and receives `409`.
2. **A database rule.** `reservations.active_slot_id` is unique. It holds the slot id while the booking is CONFIRMED and is `NULL` after cancelling. MySQL allows many `NULL`s in a unique index, so cancelled bookings never block a slot, but two active ones are impossible.

This is checked by sending 20 simultaneous requests for one slot: exactly one succeeds and nineteen get `409`.

## Data model

Nine tables, created automatically. The tables are described below.

| Table | Holds |
| --- | --- |
| `users` | Accounts: name, email, password hash, role, phone, address, whether sign-up is finished |
| `user_interests` | What each member will use VenueHub for (one row per choice) |
| `facilities` | Rooms, courts and halls: type, capacity, rules, opening hours, active flag |
| `facility_photos` | Which picture file belongs to which facility (the picture itself is a file on disk) |
| `facility_slots` | Bookable time windows, in UTC, unique per facility and start time |
| `facility_blocks` | Periods when a facility cannot be booked |
| `reservations` | Bookings: slot, member, status, attendees, note |
| `device_tokens` | Phones that receive push notifications |
| `notifications` | Messages kept for each user |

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

## Project layout

```text
backend/
  pom.xml                     dependencies and Java version
  mvnw, mvnw.cmd, .mvn/       Maven wrapper
  api-tests/                  live API checks and how to run them
  src/main/resources/
    application.properties    settings (no secrets)
  src/main/java/com/venuehub/
    VenueHubApplication.java  starts the app
    controller/               HTTP only: read the request, call one service
    service/                  the rules: booking, availability, sign-up, admin, notifications, photos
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

The backend is checked by live API checks: PowerShell scripts that start the real server on a temporary database (deleted afterwards), call the endpoints over HTTP, and report each check. They never touch your real `venuehub` database and never send real push messages.

```powershell
cd backend\api-tests
.\run-checks.ps1                                   # all API checks
.\run-checks.ps1 -Test cutoff-check -Cutoff 100    # the cancellation cutoff
```

Last result: 129 of 129 checks pass, plus the cutoff check. The checks cover sign-up, booking, concurrency, cancelling, rescheduling, photos, notifications and the admin tools.

## Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| `release version 17 not supported` or the build fails at compile | `JAVA_HOME` points at an older JDK. Point it at JDK 17 or newer for the terminal: `$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"` |
| `Access denied for user 'root'` or the server cannot connect | `DB_PASSWORD` is missing or wrong, or the terminal was opened before you set it. Set it again and open a **new** terminal. Make sure MySQL is running |
| `Port 8090 was already in use` | Another program uses the port. Stop it, or start on another port: `$env:SERVER_PORT = "8091"` |
| Every request returns 401 after a restart | No `VENUEHUB_JWT_SECRET` is set, so a new random key is made at each start and old tokens stop working. Log in again, or set the variable |
| No slots are shown for a date | Slots exist for 14 days ahead by default. Make more with `POST /admin/slots`, or raise `app.slot-days-ahead` |
| A photo upload says it is not a photo | Only real JPEG, PNG or WebP files up to 5 MB are accepted. The file type is read from the file itself, not its name |
| Push notifications do not arrive | Push needs a real phone with a development build and its own Firebase setup. The message is still saved and shows in `GET /notifications`. Set `PUSH_ENABLED=false` to turn sending off |
| You want a clean slate | Stop the server, run `DROP DATABASE venuehub;` in MySQL, delete `backend\uploads`, and start again |

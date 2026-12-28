# VenueHub

Book a shared room, court or hall in fixed time slots. **Your slot, held**: a confirmed slot belongs to one member, and two people can never hold the same one.

VenueHub is a capstone project: a Spring Boot API with a MySQL database, and an Android app built with Expo (React Native).

| Part | Folder | What it is |
|---|---|---|
| Backend | [`backend/`](backend/README.md) | Spring Boot 4 REST API, MySQL 8, JWT sign-in, payments, push, an AI assistant. Tested with live API checks |
| Mobile app | [`frontend/`](frontend/README.md) | Expo SDK 58, React Native, TypeScript (strict), Expo Router, a layered structure checked by a script |

## What it does

**Members** sign up in three steps, browse 18 facilities (photos, ratings, search, filters, sorting), pick a day on a calendar and a time, choose how many hours and what the booking is for, pay (demo provider or Razorpay), and manage bookings: change, move or cancel them. They also get notifications (a list and push), photo galleries, reviews and ratings after they have used a place, a small "Your activity" summary, fingerprint sign-in, and an **AI assistant** (a floating button) that answers questions about their own bookings, summarises reviews and checks free times. It looks things up only; it cannot book, cancel or pay.

**Administrators** have a dashboard (bookings, revenue, utilisation, busiest hours, top facilities), a list of all reservations, blocking of periods, creating and editing facilities with photos and galleries, a day view of every slot, and the booking purposes with their own longest booking.

Rules the server enforces: no double booking (a database key plus a lock), booking limits per week, month and year, a cancellation cutoff, multi-hour bookings that must be back to back, held-until-paid bookings that expire, and one review per member per facility from a finished booking.

## Run it

You need: JDK 17 or newer, MySQL 8, Node 20 or newer, and an Android phone (Expo Go) or emulator.

1. **Backend.** Set the MySQL password once, then start it ([details](backend/README.md#quick-start)):
   ```powershell
   [Environment]::SetEnvironmentVariable("DB_PASSWORD", "<your MySQL root password>", "User")   # then open a NEW terminal
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
   The first start creates the database and demo data. Wait for `Demo data ready` (about two minutes the first time). Check <http://localhost:8090/swagger-ui.html>.
2. **App.** In another terminal ([details](frontend/README.md#run-it)):
   ```powershell
   cd frontend
   npm install
   # a real phone: put your PC's Wi-Fi address in frontend/.env.local, then scan the QR code with Expo Go
   #   EXPO_PUBLIC_API_URL=http://<your PC's Wi-Fi address>:8090
   npx expo start --go --port 8085
   # the Android emulator needs no .env.local; press a after starting
   ```
3. **Sign in** with a demo account below.

Optional extras (the app works without them): the AI assistant needs a Groq key and Razorpay needs test keys, both put in the git-ignored `backend/config/application.properties`; push notifications and the native Razorpay screen need a development build instead of Expo Go. See the backend and app READMEs.

## Demo accounts

All use the demo password `Demo@1234` (a documented demo credential, not a secret).

| Role | Email |
|---|---|
| Administrator | `mohit.bali@venuehub.com` |
| Members | `sachin.suryawanshi@venuehub.com`, `vinod@venuehub.com`, `sai.vivek@venuehub.com` (has 2 sample bookings), `guest@venuehub.com` (always empty, for showing empty screens) |
| Members with two months of history (bookings, reviews) | `rahul.bhat@venuehub.com`, `harsh@venuehub.com`, `tarun.yadav@venuehub.com`, `abhinandan.rai@venuehub.com`, `anurag.bharadwaj@venuehub.com`, `ambashish.sharma@venuehub.com`, `hardik.gupta@venuehub.com`, `mohit.yadav@venuehub.com`, `aryan.gupta@venuehub.com`, `hashit.gupta@venuehub.com` |

## Checks

- **Backend:** live API checks start the real server on a temporary database and call it over HTTP: `cd backend\api-tests` then `.\run-checks.ps1` (135 checks), plus separate checks for limits, payments, reviews, the gallery, analytics and the assistant. See [backend/README.md](backend/README.md#tests).
- **App:** `npm run typecheck`. (Unit tests and a layer-rule check exist on the author's machine and are not published.)

## Photos

The facility pictures are free Pexels photos, credited in `backend/src/main/resources/seed-photos/LICENSES.md`.

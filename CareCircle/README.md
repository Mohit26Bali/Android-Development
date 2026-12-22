# CareCircle: Family Task & Routine Coordinator

Make everyday family responsibilities visible, assignable and trackable. Add tasks, give them to a family member, set a due date,
tick them off and watch the family leaderboard. Routines repeat on their own, and can even take turns.
Built for the Flutter + Spring Boot 8-hour hackathon (Assignment 5).

| Part | Folder | Stack |
|---|---|---|
| Mobile app | [`frontend/`](frontend/README.md) | Flutter 3.50 / Dart 3.14, Material 3, Provider |
| REST API | [`backend/`](backend/README.md) | Java 17, Spring Boot 3.5, Spring Data JPA, Spring Security (JWT), MySQL 8.4 |
| API reference | [`docs/API.md`](docs/API.md) | every endpoint with sample JSON |

## Features

**Who's using the app?**
- A profile picker (like a streaming app) and a PIN pad with bouncing dots and a shake on a wrong PIN. This is the brief's
  "member selector", backed by real sign-in (JWT).
- Wrong-PIN protection: 5 wrong PINs lock that profile for 2 minutes (HTTP 429).

**Today**
- A progress ring with a mood face, the backend's counts (due today, overdue, done today), a streak and weekly points.
- Overdue, due today, coming up and done today as sticker-style task cards. Tap the round check to complete a task: it springs, a
  "+15 ⭐" bubble floats up, and finishing everything due triggers confetti.
- A **member strip** chooses whose tasks are shown (everyone or one person), so you can see another member's view.

**Board**: all household tasks, filtered by member and by Open / Done / All, searchable, grouped by Overdue, Today, Tomorrow, This week and Later.

**New task**: emoji categories, assignee avatars, due-date quick picks (past dates allowed, so overdue can be shown), a size/points
choice, and repeat (daily or weekly) with an optional **take turns** chore wheel.

**Task page**: facts, notes, an activity timeline (created, completed, reopened, reassigned, repeat set), and only the buttons the
member is allowed to use (complete, reopen, reassign, delete).

**Family**: an animated podium for this week's leaderboard, plus every member's points, streak and open tasks. Grown-ups can add members.

**Rules**: kids can only create tasks for themselves; only the assignee or a grown-up can complete or reopen; completion is
idempotent; completing a repeating task creates the next one; reopening a task whose next turn already exists is refused.

**Design**: a warm, playful "family fridge" identity: cream and aubergine with coral, sage, sky, butter and lilac, rounded Sniglet headings,
emoji avatars in each member's colour, sticker cards, pill tabs, haptics and dark mode.

## Rules enforced by the backend

- Title and assignee are mandatory; the assignee must exist (400 with a field error); due date must be a valid date (past dates allowed).
- New tasks **always start OPEN**; a client-supplied `COMPLETED` status is rejected.
- Completing sets `COMPLETED`, `completedAt`, who completed it and the points. **Completing again is idempotent**: 200, nothing changes, 0 points.
- **Overdue** means `OPEN` and due **before today**, compared as plain dates in the server's local time zone.
- Points: LOW 5, MEDIUM 10, HIGH 20, plus 5 for finishing on or before the due date. Reopening removes the points.
- Recurrence: DAILY / WEEKLY creates the next occurrence when completed (due date moves forward from the later of the old due date and today),
  with optional rotation to the next member in household order.
- Permissions are decided from the database on every request (never from the client): adults vs kids, assignee vs others.
- 401 wrong PIN, 403 not allowed, 404 unknown id, 409 concurrent change or blocked reopen, 429 too many wrong PINs.

## Quick start

1. MySQL running locally.
2. **Backend**: see [backend/README.md](backend/README.md). Create `backend/config/application.properties` from the example,
   `mvn package`, then `java -jar target/carecircle-backend-1.0.0.jar` **from the `backend` folder**.
3. **App**: see [frontend/README.md](frontend/README.md). Build the APK, install it, set the server address to `http://<PC-IP>:8087`.

### The demo family

**Every PIN is `1234`.**

| Member | Role | Can do |
|---|---|---|
| Meera Kulkarni 👩 | Mum, grown-up | everything |
| Rahul Kulkarni 🧔 | Dad, grown-up | everything |
| Aarav 🎧 | Teen | create tasks only for himself; complete his own |
| Tara 🦄 | Kid | create tasks only for herself; complete her own |

A fresh database is seeded with 14 open tasks (two overdue, several routines) and 13 completed ones across the past week, so the
leaderboard, points and streaks (Meera 6, Aarav 4, Tara 2, Rahul 1) already tell a story. Everything is relative to today.

## Ports

| What | Port |
|---|---|
| CareCircle API | **8087** |
| In use by other tools here (avoid) | 8081 Jenkins, 8082 PantryPal, 8083 Expo, 8084 QueueEase, 8085 SplitMate, 8086 FixIt |

## Status and honest limits

Verified with `curl` against the running backend: the public profile list, login, **the PIN lockout (4 wrong tries show attempts left, the 5th
locks, a correct PIN is refused while locked, other members are unaffected)**, bad PIN format, members with stats and ranks, summary counts
(everyone and per member), filters (assignee, status, due date, overdue), task ordering, create (201) with field errors for blank title, bad
category, priority, repeat, a missing due date, a client-supplied COMPLETED status, an unknown assignee and rotation without a repeat, past
due dates, **kids assigning to others (403)**, complete by a non-assignee kid (403) and by the assignee, **idempotent completion (second call:
200, 0 points, totals unchanged)**, reopen (points removed) and its permissions, the activity trail, reassign and delete permissions,
**recurrence: daily with rotation (hands over to the next member, wrapping around), daily without rotation, weekly (old due date + 7), an
overdue routine rolling forward to tomorrow, reopen blocked with 409 once the next occurrence exists**, late-completion points, member
creation (adult 201, kid 403, bad colour 400), bad id 400 and unknown task 404. The app compiles (`flutter analyze` is clean) and a debug APK builds.

Not yet done:
- **The app has not been run on a physical phone**, so the layout, gestures and animations are untested on a device.
- No automated tests; no push notifications or reminders; no editing of a task's title or due date after creation.
- The PIN lockout counters are in memory (reset on restart): fine for a prototype, not for production.
- Open CORS and plain HTTP: tighten before any real deployment.

## Credits

Photos are from [Pexels](https://www.pexels.com) (credits in `frontend/assets/credits.json`). The Sniglet font is open-licence (SIL OFL) from Google Fonts.

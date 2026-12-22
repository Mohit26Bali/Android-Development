# FixIt: Home Maintenance & Repair Tracker

Keep household repairs organised from issue reporting to resolution. Residents report problems and track them; technicians
work the queue, update status and leave notes; every change is kept as a permanent history.
Built for the Flutter + Spring Boot 8-hour hackathon (Assignment 4).

| Part | Folder | Stack |
|---|---|---|
| Mobile app | [`frontend/`](frontend/README.md) | Flutter 3.50 / Dart 3.14, Material 3, Provider |
| REST API | [`backend/`](backend/README.md) | Java 17, Spring Boot 3.5, Spring Data JPA, Spring Security (JWT), MySQL 8.4 |
| API reference | [`docs/API.md`](docs/API.md) | every endpoint with sample JSON |

## Features

**Residents**
- A 4-step **report wizard**: pick a category from photo tiles, describe it and choose the room, set urgency (each level states
  its fix-by target) and an optional preferred visit date, then review and submit.
- A dashboard of their own requests: status pipeline bar, urgent and SLA tiles, "needs attention" and latest lists.
- A request page with an animated **status pipeline** (Open, In progress, Resolved, with On hold shown as a pause), an **SLA clock**,
  the full **status history timeline** with technician notes, search and filters.

**Technicians**
- See **every** request on the site, plus an Urgent tab (high priority or past SLA).
- **Swipe** a card to start work, resolve or put it on hold, or open it and use **Update status** with a work note.
- A centre **Next job** button jumps to the most urgent unresolved request.
- Only legal moves are offered; if an illegal one is attempted, the server's refusal is shown in the app.

**Roles and the demo toggle**
- Real roles in the JWT. Demo accounts hold both roles and can switch from the Me tab; the app re-themes under a hazard-stripe wipe:
  **residents get a light "concrete" theme, technicians a dark "control room" theme**.
- The switch is safe: the server issues a new token only if the account really holds that role.

**Design**: a workshop / work-order identity: graphite, concrete and hazard yellow, Barlow Condensed headings, IBM Plex Mono
ticket codes, hazard-tape accents, a notched bottom bar with a centre action button, real photos (Pexels), haptics.

## Rules enforced by the backend

- New requests **always start OPEN**; a client cannot create one as RESOLVED (rejected with a field error).
- Title, description, category, location and priority are mandatory; priority must be `LOW`, `MEDIUM` or `HIGH`.
- **Status state machine**: OPEN to IN_PROGRESS or ON_HOLD; IN_PROGRESS to ON_HOLD or RESOLVED; ON_HOLD to IN_PROGRESS; RESOLVED is final.
  Anything else returns **400** with a message listing what is allowed.
- **Every status change writes a history row** (who, when, note), including the creation.
- 404 for unknown ids, and residents get 404 (not 403) for other people's requests.
- Only technicians can change status (403 otherwise); only residents can report (403 for technicians).
- **SLA** by priority (HIGH 24 h, MEDIUM 72 h, LOW 7 days) with `slaBreached` computed by the server.
- Two technicians changing the same request at once: the slower one gets a 409 (optimistic lock).

## Quick start

1. MySQL running locally.
2. **Backend**: see [backend/README.md](backend/README.md). Create `backend/config/application.properties` from the example,
   `mvn package`, then `java -jar target/fixit-backend-1.0.0.jar` **from the `backend` folder**.
3. **App**: see [frontend/README.md](frontend/README.md). Build the APK, install it, set the server address to `http://<PC-IP>:8086`.

### Demo accounts

Password for all: `Fixit@123`.

| Name | Email | Roles |
|---|---|---|
| Anaya Bhide (B-402) | anaya@fixit.demo | resident + technician (can switch) |
| Dev Malhotra (A-1101) | dev@fixit.demo | resident + technician (can switch) |
| Ira Joshi (C-205) | ira@fixit.demo | resident only |
| Kunal Pawar | kunal@fixit.demo | technician only |

A fresh database is seeded with 13 requests across every status (4 open, 3 in progress, 2 on hold, 4 resolved), complete histories
and several SLA breaches. Everything is relative to now.

## Ports

| What | Port |
|---|---|
| FixIt API | **8086** |
| In use by other tools here (avoid) | 8081 Jenkins, 8082 PantryPal, 8083 Expo, 8084 QueueEase, 8085 SplitMate |

## Status and honest limits

Verified with `curl` against the running backend: login (200 / 401), registration validation, role claims, the list scoped per role
(resident 5 / 4, technician 13), status/priority/search filters, create (201) with field errors for blank fields, a bad priority or
category, a past visit date and a client-supplied RESOLVED status, **all four legal transitions (200) and all four illegal ones (400,
including OPEN to RESOLVED, a move back, hold to resolved and a move out of RESOLVED)**, the history trail, resident
403 on status change, technician 403 on create, 404 on another resident's request, the role switch (allowed for demo accounts, 403 for a
resident-only account, the old token keeps its old role), registration 201 / 409, and bad-id 400 / unknown-route 404.
The app compiles (`flutter analyze` is clean) and a debug APK builds.

Not yet done:
- **The app has not been run on a physical phone**, so the layout, gestures and animations are untested on a device.
- No automated tests, and no photo attachments on requests.
- Open CORS and plain HTTP: tighten before any real deployment.
- Technician accounts cannot be created through the app (seeded only), and a request is not assigned to a specific technician.

## Credits

Photos are from [Pexels](https://www.pexels.com) (credits in `frontend/assets/credits.json`). Fonts Barlow Condensed and IBM Plex Mono are
open-licence (SIL OFL) from Google Fonts.

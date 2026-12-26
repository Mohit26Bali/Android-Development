# Architecture

## Overview

```mermaid
flowchart LR
  App["Expo mobile app<br/>(React Native, TypeScript)"] -- "JSON over HTTP<br/>Bearer token" --> API["Spring Boot REST API<br/>/api/v1"]
  API -- "JPA / SQL" --> DB[("MySQL<br/>venuehub")]
```

The app never talks to the database and never decides a rule. Every business decision and every permission check happens in the API.

## Layers in the API

```mermaid
flowchart TB
  C["controller: reads the request, calls one service"] --> S["service: the rules and transactions"]
  S --> R["repository: queries"]
  R --> E["entity: tables"]
  S --> D["dto: what leaves the API"]
  X["security: JWT, roles, 401 / 403 as JSON"] -.-> C
  H["exception handler: one error format"] -.-> C
```

## Database (ERD): 9 tables

```mermaid
erDiagram
  USERS ||--o{ RESERVATIONS : makes
  USERS ||--o{ USER_INTERESTS : "will use it for"
  USERS ||--o{ DEVICE_TOKENS : "has phones"
  USERS ||--o{ NOTIFICATIONS : receives
  FACILITIES ||--o{ FACILITY_SLOTS : has
  FACILITIES ||--o{ FACILITY_BLOCKS : has
  FACILITIES ||--o{ RESERVATIONS : receives
  FACILITIES ||--o| FACILITY_PHOTOS : "may have"
  FACILITY_SLOTS ||--o{ RESERVATIONS : "is booked by"
  USERS {
    bigint id PK
    varchar name
    varchar email UK
    varchar password_hash
    varchar role "MEMBER or ADMIN"
    varchar phone "10 digits, sign-up step 2"
    varchar address
    boolean onboarding_done
    boolean active
  }
  USER_INTERESTS {
    bigint user_id FK
    varchar interest "SPORTS_FITNESS, MEETINGS, EVENTS_PARTIES, CLASSES_WORKSHOPS, STUDY_PRACTICE, OTHER"
  }
  FACILITIES {
    bigint id PK
    varchar name
    varchar type "COURT, ROOM or HALL"
    varchar description
    varchar location
    int capacity
    varchar rules
    time opening_time
    time closing_time
    boolean has_photo
    boolean active
  }
  FACILITY_PHOTOS {
    bigint facility_id PK
    varchar content_type
    varchar file_name "the picture is a file on disk"
  }
  FACILITY_SLOTS {
    bigint id PK
    bigint facility_id FK
    datetime start_at "UTC, unique with facility"
    datetime end_at
    boolean active
  }
  FACILITY_BLOCKS {
    bigint id PK
    bigint facility_id FK
    datetime start_at
    datetime end_at
    varchar reason
    bigint created_by "admin user id"
  }
  RESERVATIONS {
    bigint id PK
    bigint slot_id FK
    bigint facility_id FK "copied from the slot"
    bigint member_id FK
    varchar status "CONFIRMED or CANCELLED"
    int attendees "never above the capacity"
    varchar note
    datetime created_at
    datetime cancelled_at
    bigint active_slot_id UK "slot id while CONFIRMED, NULL when cancelled"
  }
  DEVICE_TOKENS {
    bigint id PK
    bigint user_id FK
    varchar token UK "Expo push token"
    varchar platform
    datetime updated_at
  }
  NOTIFICATIONS {
    bigint id PK
    bigint user_id FK
    varchar title
    varchar body
    datetime created_at
    datetime read_at
  }
```

Keys and constraints that matter:

- `facility_slots`: unique on (`facility_id`, `start_at`), so a slot is never made twice.
- `reservations.active_slot_id`: unique. It holds the slot id while the booking is CONFIRMED and is `NULL` after cancelling. MySQL allows many `NULL`s in a unique index, so a cancelled booking never blocks the slot, and two active bookings of one slot are impossible even if the code were wrong. (PostgreSQL would use a partial unique index for this; MySQL has none, so a nullable unique column does the same job.)
- `users.email`: unique. `device_tokens.token`: unique (one phone belongs to one user at a time).
- `facility_photos` and `user_interests` are small by design: the photo is a file on disk, and an interest is one word per row.
- `reservations.facility_id` repeats what the slot already says. It is filled by the server from the slot and makes the admin queries simpler.

## Sign-up in three steps

| Step | Endpoint | What it saves |
| --- | --- | --- |
| 1. Account | `POST /auth/register` | name, email, password (strength checked). Always a MEMBER. Returns a token so the app can carry on |
| 2. Contact | `PUT /users/me` | phone and address |
| 3. Interests | `PUT /users/me/interests` | what the member will use VenueHub for (any of six, or none to skip). Finishes sign-up (`onboardingDone`) |

Each step is saved on its own, so a person who stops halfway continues at the next login (the login answer says `onboardingDone`). Step 3 needs step 2 first.

## The booking workflow

```mermaid
sequenceDiagram
  participant A as Member app
  participant S as ReservationService
  participant D as Database
  A->>S: POST /reservations {slotId} + token
  S->>D: find the slot
  S->>D: lock the facility row (SELECT ... FOR UPDATE)
  S->>D: slot active, not started, not blocked, not already CONFIRMED?
  alt something is wrong
    S-->>A: 409 plain-words message
  else free
    S->>D: insert CONFIRMED (active_slot_id = slot id)
    S-->>A: 201 reservation
  end
```

Two requests for the same facility reach the lock one after the other. The second one finds the slot taken and receives 409. The unique `active_slot_id` is the backstop. Cancelling and blocking take the same lock, so a block and a booking made at the same moment cannot both succeed.

## Security

- Passwords are hashed with BCrypt. Login returns a JWT (HS256, 1 hour) with user id, name and role.
- `SecurityConfig` maps endpoints to roles: `/api/v1/admin/**` needs ADMIN, `/api/v1/reservations/**` needs MEMBER, login, health and Swagger are public, everything else needs a signed-in user.
- Ownership is checked in the service: the member comes from the token, and another member's reservation answers 404.
- 401 and 403 are answered as JSON, also for bad or expired tokens.
- No secret is in the repository. The database password and the signing key come from environment variables.
- Stack traces and internal messages are never sent to the app.

## Time

Slots are stored as UTC instants. "A date" means that day in the business timezone (`app.timezone`, Asia/Kolkata), converted to a UTC range for the query. The app shows times in the viewer's local time.

## Notifications and push

```mermaid
sequenceDiagram
  participant S as ReservationService
  participant L as NotificationListener
  participant N as NotificationService
  participant E as Expo push service
  S->>S: save the booking (transaction)
  S-->>L: publish UserNotice (held until commit)
  Note over S,L: the transaction commits
  L->>N: send(user, title, body)
  N->>N: save a row in notifications
  N->>E: push to each of the user's device tokens
  E-->>N: (a failure is logged, never raised)
```

The notice is delivered only **after the booking has committed**, so nobody is told about a booking that was rolled back. A failed push never fails a booking, and the message is still kept in `notifications` for the in-app list.

## Facility photos

An administrator sends the raw picture (`image/jpeg`, `image/png` or `image/webp`) to `POST /admin/facilities/{id}/photo`. The server checks the real file type from its first bytes, limits it to 5 MB, saves it as `uploads/photos/{facilityId}.jpg|png|webp`, and records it in `facility_photos`. `GET /facilities/{id}/photo` is public because image views cannot send a login token. A facility without a photo has `photoUrl: null`, and the app shows the illustration for its `type`.

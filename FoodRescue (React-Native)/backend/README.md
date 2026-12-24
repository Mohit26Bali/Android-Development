# FoodRescue Backend

Spring Boot REST API for FoodRescue: donors publish surplus food, organisations reserve it, and the backend prevents two organisations from reserving the same donation.

## Prerequisites

- Java 17
- MySQL 8 running on `localhost:3306`
- (Maven is included as `mvnw`)

## Setup and run

The database `foodrescue` is created automatically on first start.

```powershell
cd backend
$env:DB_PASSWORD = "<your MySQL root password>"
# optional: keeps tokens valid across restarts (base64, at least 32 bytes)
# $env:FOODRESCUE_JWT_SECRET = "<base64 secret>"
.\mvnw spring-boot:run
```

| Setting | Environment variable | Default |
| --- | --- | --- |
| Port | `SERVER_PORT` | `8080` |
| Database URL | `DB_URL` | `jdbc:mysql://localhost:3306/foodrescue` |
| Database user | `DB_USERNAME` | `root` |
| Database password | `DB_PASSWORD` | empty |
| Demo logins and demo donations | `SEED_DEMO_USERS` | `true` (set `false` for real use) |
| JWT secret | `FOODRESCUE_JWT_SECRET` | random key at startup (tokens stop working after a restart) |

Mobile base URL: use `http://<PC LAN IP>:8080` on a physical phone, `http://10.0.2.2:8080` on the Android emulator.

Swagger UI: `http://localhost:8080/swagger-ui.html` (log in, copy the token, click **Authorize**, paste the token without the word "Bearer").

## Project structure

```text
com.foodrescue
  config/       security, JWT, CORS, Swagger, demo data
  controller/   REST endpoints
  service/      business rules and transactions
  repository/   Spring Data JPA
  entity/       database tables
  dto/request/  incoming JSON
  dto/response/ outgoing JSON
  security/     JWT creation
  exception/    error handling (400, 401, 404, 409)
```

## Users and roles

| Role | Can do | Demo login (password `Demo@1234`) |
| --- | --- | --- |
| DONOR | create donations | `donor@foodrescue.com` |
| ORGANISATION | reserve donations, see own reservations | `kitchen@foodrescue.com` (Hope Community Kitchen), `foodbank@foodrescue.com` (City Food Bank), `shelter@foodrescue.com` (Sunrise Shelter); more via `/api/auth/register` |
| OPERATOR | mark a donation completed | `operator@foodrescue.com` |

Any logged-in user can browse donations. Demo passwords are for local testing only.

## Tables

| Table | Purpose |
| --- | --- |
| `users` | logins: name, email, password hash, role, phone, address, optional organisation |
| `organisations` | recipient organisations (seeded) |
| `donations` | food donations and their status |
| `reservations` | which organisation reserved which donation (RESERVED, COMPLETED or CANCELLED) |
| `donation_photo_files` | which photo file belongs to which donation (the pictures themselves are files in `uploads/photos`, so this table stays small and readable) |

## ER diagram

```mermaid
erDiagram
    ORGANISATIONS ||--o{ RESERVATIONS : "makes"
    USERS ||--o{ DONATIONS : "creates (donor)"
    DONATIONS ||--o{ RESERVATIONS : "reserved over time, one active"
    ORGANISATIONS ||--o{ USERS : "has"

    ORGANISATIONS {
        bigint id PK
        varchar name
        varchar organisation_type
        varchar contact_name
        varchar phone
        boolean active
    }

    DONATIONS {
        bigint id PK
        bigint donor_id FK
        varchar donor_name
        varchar title
        varchar category
        text description
        int quantity
        varchar unit
        varchar pickup_location
        datetime available_until
        varchar status "AVAILABLE, RESERVED, COMPLETED"
        datetime created_at
    }

    RESERVATIONS {
        bigint id PK
        bigint donation_id FK
        bigint organisation_id FK
        datetime reserved_at
        varchar status
        varchar pickup_note
    }

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role "DONOR, ORGANISATION, OPERATOR"
        bigint organisation_id FK "optional"
    }
```

## REST endpoints

All endpoints are under `/api`. Errors return JSON: `{"status": 409, "message": "...", "fieldErrors": {}}`.

| Method and path | Who | Purpose | Status |
| --- | --- | --- | --- |
| `POST /api/auth/register` | public | create a DONOR or ORGANISATION user. Needs a strong password (8 to 72 characters, upper and lower case, a number, a special character, not a common password), a 10-digit Indian mobile number and an address | built |
| `POST /api/auth/login` | public | log in, returns a JWT. A wrong email or a wrong password is answered as a 401 with a field error on `email` or `password` | built |
| `GET /api/users/me` | any user | the logged-in user's name, email, phone, address and organisation | built |
| `GET /api/organisations` | public | active organisations (id, name, type) for the sign-up picker | built |
| `GET /api/donations` | any user | list available donations, optional `?category=` | built |
| `GET /api/donations/mine` | DONOR | the donor's own donations with status | built |
| `GET /api/donations/{id}` | any user | donation details | built |
| `POST /api/donations` | DONOR, OPERATOR | create a donation (status AVAILABLE) | built |
| `POST /api/donations/{id}/reserve` | ORGANISATION | reserve; 409 if not AVAILABLE | built |
| `GET /api/reservations` | ORGANISATION | the organisation's own reservations (organisation taken from the token) | built |
| `GET /api/donations/reserved` | OPERATOR | reserved donations waiting to be marked completed | built |
| `PATCH /api/donations/{id}/complete` | OPERATOR | mark a RESERVED donation COMPLETED | built |
| `PATCH /api/reservations/{id}/cancel` | ORGANISATION | give a reservation back; the donation is AVAILABLE again. 404 if it is not yours, 409 if already collected or cancelled | built |
| `PUT /api/donations/{id}` | DONOR, OPERATOR (owner only) | correct a donation (not the category). 409 unless it is still AVAILABLE | built |
| `PATCH /api/donations/{id}/withdraw` | DONOR, OPERATOR (owner only) | take a donation back (status WITHDRAWN). 409 unless it is still AVAILABLE | built |
| `GET /api/stats` | any user | impact numbers: donations rescued, organisations helped, available now | built |
| `POST /api/donations/{id}/photo` | DONOR, OPERATOR (owner only) | upload the photo: raw bytes (Content-Type image/jpeg, png or webp, used by the app) or multipart field `photo`; max 5 MB, checked by its first bytes | built |
| `GET /api/donations/{id}/photo` | public | the photo itself (public so image views can load it without the token); 404 if none | built |

Demo data: 8 open donations (7 with a photo that really shows that food), plus 3 already collected so the impact numbers are not zero. A donation's `photoUrl` in the JSON is `null` or a path like `/api/donations/7/photo`.

### Sample JSON

Login request:

```json
{ "email": "donor@foodrescue.com", "password": "Demo@1234" }
```

Login response:

```json
{
  "token": "<jwt>",
  "userId": 1,
  "name": "Demo Donor",
  "role": "DONOR",
  "organisationId": null
}
```

Register request:

```json
{
  "name": "City Food Bank",
  "email": "foodbank@example.com",
  "password": "Passw0rd!",
  "role": "ORGANISATION",
  "organisationId": 1
}
```

Conflict error (email already used, or donation already reserved):

```json
{ "status": 409, "message": "Email is already registered", "fieldErrors": {} }
```

Create donation request (`POST /api/donations`, donor login). The donor name comes from the token; `availableUntil` is local time without a zone:

```json
{
  "title": "Veg biryani trays",
  "category": "COOKED_MEALS",
  "quantity": 15,
  "unit": "trays",
  "pickupLocation": "Spice Garden, Lake View Road",
  "availableUntil": "2026-12-25T18:30:00",
  "description": "Freshly cooked, packed in trays.",
  "allergenNote": "Contains nuts"
}
```

Donation response (201), also the shape of items in `GET /api/donations`:

```json
{
  "id": 9,
  "donorId": 1,
  "donorName": "Demo Donor",
  "title": "Veg biryani trays",
  "category": "COOKED_MEALS",
  "description": "Freshly cooked, packed in trays.",
  "allergenNote": "Contains nuts",
  "quantity": 15,
  "unit": "trays",
  "pickupLocation": "Spice Garden, Lake View Road",
  "availableUntil": "2026-12-25T18:30:00",
  "status": "AVAILABLE",
  "createdAt": "2026-12-24T13:10:42"
}
```

Reserve request (`POST /api/donations/9/reserve`, organisation login). Send `{}` if there is no note; the request must have `Content-Type: application/json`:

```json
{ "pickupNote": "Van arrives at 6 pm" }
```

Reserve response (201), also the shape of items in `GET /api/reservations`:

```json
{
  "id": 1,
  "reference": "FR-000001",
  "status": "RESERVED",
  "reservedAt": "2026-12-24T13:12:05",
  "pickupNote": "Van arrives at 6 pm",
  "pickupInstructions": "Collect from Spice Garden, Lake View Road before 25 Dec, 6:30 PM. Quote reference FR-000001 at pickup.",
  "organisationId": 2,
  "donation": { "id": 9, "title": "Veg biryani trays", "status": "RESERVED" }
}
```

(`donation` holds the full donation object; shortened here.)

Second reservation of the same donation (409):

```json
{ "status": 409, "message": "This donation is no longer available: it has already been reserved.", "fieldErrors": {} }
```

Validation error (400):

```json
{ "status": 400, "message": "Validation failed", "fieldErrors": { "quantity": "must be greater than 0", "availableUntil": "must be a future date" } }
```

Every error uses the same shape, including 401 (not logged in or login expired), 403 (wrong role), 404 (also for unknown addresses), 405 and 500. A 500 never contains Java details.

```json
{ "status": 403, "message": "You are not allowed to do that.", "fieldErrors": {} }
```

Send the token on every other request: `Authorization: Bearer <jwt>`.

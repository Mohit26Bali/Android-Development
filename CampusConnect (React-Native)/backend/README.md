# CampusConnect backend

Spring Boot API for a campus lost and found desk. All people, posts and claims are invented sample data.

## Run it

Needs Java 17 or newer, Maven, MySQL 8.4 and the environment variable `DB_PASSWORD`.

```powershell
.\run.ps1        # starts the database if needed, then the API on port 8092
.\stop-db.ps1    # stops the database (TransitTrack and GreenCollect use the same one)
```

- API: `http://localhost:8092/api`
- From a phone on the same Wi-Fi: `http://<this PC's IP>:8092/api`
- Try it in a browser: `http://localhost:8092/swagger-ui.html`

`run.ps1` uses the hackathon apps' own MySQL in `D:\mysql-transittrack` (port 3307); how to create it is in TransitTrack's
backend README. With another MySQL, set `DB_URL` and run `mvn spring-boot:run`.

| Variable | Default | Meaning |
|---|---|---|
| `DB_PASSWORD` | none | MySQL password. Never in a file |
| `DB_URL`, `DB_USERNAME` | port 3307, database `campusconnect`, `root` | Another database |
| `CAMPUSCONNECT_JWT_SECRET` | made once by `run.ps1` | Signs login tokens. At least 32 bytes, Base64 |
| `SEED_DEMO_USERS`, `SEED_SAMPLE_ITEMS` | `true` | Demo accounts and sample posts in an empty database. Set both to `false` for real use |

### Demo accounts (password `Demo@1234`)

| Email | Role |
|---|---|
| `student@campusconnect.test`, `student2@campusconnect.test` | Students |
| `desk@campusconnect.test`, `desk2@campusconnect.test` | Desk staff (the brief's moderator) |

## Endpoints

| Method and path | Who | What |
|---|---|---|
| `GET /api/items?type=&category=&status=&locationId=&search=` | everybody | The board (brief) |
| `GET /api/items/{id}` | everybody | One post, with possible matches (brief) |
| `POST /api/items` | everybody | Report LOST or FOUND, always `OPEN` (brief) |
| `POST /api/items/{id}/claims` | everybody | Claim an open found item (brief) |
| `GET /api/items/{id}/claims` | desk | Claims with the private detail beside them (brief) |
| `PATCH /api/claims/{id}/status` | desk | `APPROVED` or `REJECTED` (brief) |
| `POST /api/claims/{id}/handover` | desk | Pickup, with the claimant's code |
| `GET /api/desk` | desk | Everything that needs attention |
| `POST /api/desk/items/{id}/received` | desk | The finder handed it in |
| `GET /api/items/matches?type=&category=&locationId=&eventDate=&itemName=&description=` | everybody | Possible matches while writing a report |
| `POST /api/items/{id}/close?reference=` | who posted it, desk | Take a post down |
| `PUT /api/items/{id}/photo?reference=` | the finder | JPEG or PNG as the body, at most 6 MB |
| `GET /api/items/{id}/photo` | desk | The photo |
| `GET /api/items/mine`, `GET /api/claims/mine` | signed in | Own posts and claims |
| `GET /api/items/by-reference/{reference}`, `GET /api/claims/by-reference/{reference}` | guest | Find a post or claim again |
| `GET /api/categories`, `GET /api/locations` | everybody | For the forms |
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me` | | Accounts |

Errors: `{"status": 409, "message": "This item has already gone back to somebody.", "fieldErrors": {}}`. 400 for a wrong field, 401 not
signed in, 403 not allowed, 404 unknown, 409 breaks a rule, 413 photo too large, 429 too many wrong passwords.

### Sample: report something you found

```json
POST /api/items
{"reportType": "FOUND", "category": "KEYS", "itemName": "Bunch of keys", "description": "Keys on a metal ring",
 "locationId": 3, "eventDate": "2026-12-24", "question": "How many keys, and what hangs on the ring?",
 "privateDetail": "Four keys and a small red torch"}

201
{"message": "Thank you. Please hand it in at the lost and found desk.", "reference": "LF-7K2P9XQM",
 "item": {"id": 14, "status": "OPEN", ...}, "matches": []}
```

### Sample: claim it

```json
POST /api/items/14/claims
{"claimantName": "Rohan Das", "contact": "9000001002", "identifyingDetails": "Four keys with a little red torch"}

201
{"message": "Sent. The desk compares your answer with what the finder told us.", "reference": "CL-M4T8WQ2R",
 "claim": {"id": 6, "status": "SUBMITTED", ...}}
```

### Sample: decide

```json
PATCH /api/claims/6/status
{"status": "APPROVED", "note": "Matches"}
```

## Tables

```text
users 1--* lost_found_items *--1 campus_locations
users 1--* claims *--1 lost_found_items      claims.lost_item_id: the claimant's own LOST post
lost_found_items 1--0..1 item_photos
```

## Tests

`mvn test` uses its own database `campusconnect_test`. It covers every rule above, what each role may see, and two people at
the desk approving different claims at the same moment.

# GreenCollect backend

Spring Boot API for recycling pickups in housing societies. Residents book, collectors weigh, and the society's manager gets a
monthly record made of weighed kilos only. Societies, people and pickups are invented sample data.

## Run it

Needs Java 17 or newer, Maven, MySQL 8.4 and the environment variable `DB_PASSWORD`.

```powershell
.\run.ps1        # starts the database if needed, then the API on port 8090
.\stop-db.ps1    # stops the database (TransitTrack uses the same one)
```

- `.\demo-round.ps1` plays a collector driving through Mumbai, for a demo with one phone
- API: `http://localhost:8090/api`
- From a phone on the same Wi-Fi: `http://<this PC's IP>:8090/api`
- Try it in a browser: `http://localhost:8090/swagger-ui.html`

`run.ps1` uses the hackathon apps' own MySQL in `D:\mysql-transittrack` (port 3307); how to create it is in TransitTrack's
backend README. With another MySQL, set `DB_URL` and run `mvn spring-boot:run`.

| Variable | Default | Meaning |
|---|---|---|
| `DB_PASSWORD` | none | MySQL password. Never in a file |
| `DB_URL`, `DB_USERNAME` | port 3307, database `greencollect`, `root` | Another database |
| `GREENCOLLECT_JWT_SECRET` | made once by `run.ps1` | Signs login tokens. At least 32 bytes, Base64 |
| `SEED_DEMO_USERS`, `SEED_SAMPLE_REQUESTS` | `true` | Demo accounts and sample pickups in an empty database. Set both to `false` for real use |

### Demo accounts (password `Demo@1234`)

| Email | Role |
|---|---|
| `resident@greencollect.test` | Resident of Lotus Court |
| `collector@greencollect.test`, `collector2@greencollect.test` | Collectors |
| `manager@greencollect.test` | Manager of Lotus Court |

## Endpoints

| Method and path | Who | What |
|---|---|---|
| `GET /api/waste-categories` | everybody | Accepted materials (brief) |
| `POST /api/collections` | guest, resident | Book a pickup, always `REQUESTED` (brief) |
| `GET /api/collections?status=` | everybody | List; see "Who sees what" (brief) |
| `GET /api/collections/summary` | everybody | Counts by status, for the same list (brief) |
| `GET /api/collections/{id}` | everybody | Details and history (brief) |
| `PATCH /api/collections/{id}/status` | see below | Next step, with an optional note (brief) |
| `GET /api/collections/by-reference/{reference}` | guest | Find a guest booking again |
| `POST /api/collections/{id}/weigh-in` | collector | Weights per material; marks it collected |
| `POST /api/collections/{id}/missed` | collector | New date for a pickup that did not happen |
| `GET /api/collector/stops?date=` | collector | A day's round, with unfinished stops from earlier days |
| `PUT /api/collector/position` | collector | Current position during a round |
| `DELETE /api/collector/position?roundKey=` | collector | Ends the round |
| `GET /api/collections/{id}/live` | the resident who booked | Where the collector is, on the day |
| `GET /api/collections/by-reference/{reference}/live` | guest | The same for a guest booking |
| `GET /api/pickup-days` | signed in | Coming pickup days and places left |
| `POST /api/pickup-days`, `DELETE /api/pickup-days/{id}` | manager | Plan or remove a day |
| `POST /api/pickup-days/{id}/schedule` | collector | Confirm everybody booked on that day |
| `GET /api/collectors` | manager | To choose from when planning a day |
| `GET /api/society/report?month=2026-12` | manager | Kilos per material, and the last six months |
| `GET /api/societies` | everybody | For the sign-up form |
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me` | | Accounts |

### Sample: book as a guest

```http
POST /api/collections
{
  "requesterName": "Leela Bose", "contact": "9000000009",
  "address": "12 Hill Street", "area": "Bandra West",
  "preferredDate": "2026-12-26", "estimatedQuantity": 6, "quantityUnit": "KG",
  "items": [{ "categoryId": 1, "quantity": 6, "notes": "Two bundles" }]
}
```

`201 Created` (shortened):

```json
{
  "message": "Request received. A collector will confirm the date.",
  "reference": "GC-86V7B6JQ",
  "request": { "id": 34, "status": "REQUESTED", "totalKg": null, "nextStatuses": ["CANCELLED"], "details": { "address": "12 Hill Street" } }
}
```

### Sample: a step that is not allowed

```http
PATCH /api/collections/34/status
{ "status": "COLLECTED" }
```

`409 Conflict`

```json
{ "status": 409, "message": "A pickup that is requested cannot become collected. The next step is scheduled.", "fieldErrors": {} }
```

Every error has this shape. `400` = a field is wrong, `401` = log in first, `403` = not your job, `404` = unknown, `409` = not possible now.

## Rules

- `REQUESTED -> SCHEDULED -> COLLECTED`. `CANCELLED` only before collection. Every change writes a history row.
- **Scheduling, weighing:** the collector the pickup belongs to; any collector may take one that belongs to nobody.
- **Cancelling:** the resident, the assigned collector, the society's manager, or a guest who sends the `reference`.
- **Places:** booking on a pickup day of your society takes a place. The day's row is locked, so the last place is given once.
- **Weights:** marking `COLLECTED` through the status call works, as in the brief, but the report counts that pickup as not weighed.
- **Repeating pickups:** collecting one books the next. Cancelling the next one ends the series.
- **Sending twice:** a repeated `clientKey` does not book or weigh a second time.

### Who sees what

| Who | List and counts | Address, phone, notes |
|---|---|---|
| Guest | All requests | Only with the reference of a guest booking |
| Resident | Their own | Their own |
| Collector | Theirs, and requests nobody has taken | Theirs only |
| Manager | Their society | Their society |

## Tables

```
societies 1--* users            (role RESIDENT, COLLECTOR or MANAGER)
societies 1--* pickup_days *--1 users (collector)
collection_requests *--1 users (requester, collector), societies, pickup_days   (each may be empty)
collection_requests 1--* collection_request_items *--1 waste_categories
collection_requests 1--* collection_status_history
```

## Tests

```powershell
.\run.ps1 -DatabaseOnly
mvn test
```

27 tests in their own database, `greencollect_test`: every rule over HTTP and MySQL, the dates of repeating pickups, and ten
people booking the last three places at the same moment.

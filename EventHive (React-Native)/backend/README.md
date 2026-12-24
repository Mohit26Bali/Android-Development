# EventHive backend

Spring Boot API for community events and registrations. All people and events are invented sample data.

## Run it

Needs Java 17 or newer, Maven, MySQL 8.4 and the environment variable `DB_PASSWORD`.

```powershell
.\run.ps1        # starts the database if needed, then the API on port 8094
.\stop-db.ps1    # stops the database (the other hackathon apps use the same one)
```

- API: `http://localhost:8094/api`
- From a phone on the same Wi-Fi: `http://<this PC's IP>:8094/api`
- Try it in a browser: `http://localhost:8094/swagger-ui.html`

`run.ps1` uses the hackathon apps' own MySQL in `D:\mysql-transittrack` (port 3307); how to create it is in TransitTrack's
backend README. With another MySQL, set `DB_URL` and run `mvn spring-boot:run`.

| Variable | Default | Meaning |
|---|---|---|
| `DB_PASSWORD` | none | MySQL password. Never in a file |
| `DB_URL`, `DB_USERNAME` | port 3307, database `eventhive`, `root` | Another database |
| `EVENTHIVE_JWT_SECRET` | made once by `run.ps1` | Signs login tokens. At least 32 bytes, Base64 |
| `SEED_DEMO_USERS`, `SEED_SAMPLE_EVENTS` | `true` | Demo accounts and sample events. Set both to `false` for real use |

### Demo accounts (password `Demo@1234`)

| Email | Role |
|---|---|
| `participant@eventhive.test`, `participant2@eventhive.test` | Participants |
| `organiser@eventhive.test`, `organiser2@eventhive.test` | Organisers |

## Endpoints

| Method and path | Who | What |
|---|---|---|
| `GET /api/events?category=&search=` | everybody | Upcoming open events, soonest first (brief) |
| `GET /api/events/{id}` | everybody | One event with its seats (brief) |
| `POST /api/events/{id}/register` | signed in | Take a seat (brief), or wait for one with `waitlist: true` |
| `GET /api/registrations?contact=` | signed in | Own registrations (brief) |
| `PATCH /api/registrations/{id}/cancel` | who registered | Give the seat back (brief) |
| `GET /api/events/hosting` | organiser | Own events |
| `POST /api/events`, `PUT /api/events/{id}` | organiser | Create, change |
| `PATCH /api/events/{id}/cancel` | its organiser | Call it off |
| `GET /api/events/{id}/registrations` | its organiser | Who is coming |
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me` | | Accounts |

Errors: `{"status": 409, "message": "This event is full. You can join the waiting list.", "fieldErrors": {}}`. 400 for a wrong field, 401 not
signed in, 403 not allowed, 404 unknown, 409 full, already registered, started or called off, 429 too many wrong passwords.

### Sample: register

```json
POST /api/events/3/register
{"participantName": "Tara Joshi", "contact": "tara@example.com", "note": "Vegetarian"}

201
{"id": 412, "registrationReference": "EH-7K2P9XQM", "status": "ACTIVE", "placeInLine": null,
 "event": {"id": 3, "title": "Build your first mobile app", "capacity": 40, "seatsTaken": 32, "seatsLeft": 8, ...}, ...}
```

### Sample: a new event

```json
POST /api/events
{"title": "Chess evening", "category": "COMMUNITY", "venue": "Room 5", "startTime": "2027-01-08T13:30:00Z",
 "endTime": "2027-01-08T15:30:00Z", "capacity": 16}
```

Categories: `TECHNOLOGY`, `CULTURE`, `SPORTS`, `COMMUNITY`. Times are UTC; the app shows them in the phone's time zone.

## Tables

```text
users 1--* events            (organiser)
users 1--* registrations *--1 events
```

## Tests

`mvn test` uses its own database `eventhive_test`. It covers every rule above, what each role may see, and eight people going for
three seats at the same moment.

# TransitTrack backend

Spring Boot API for a city bus service. It answers one question: is my bus coming, and how sure are we?
The sample network is in Mumbai: real places and roads, invented routes and times (not BEST routes).

## Run

Needs Java 17 or newer, Maven, MySQL 8.4 installed, and the `DB_PASSWORD` environment variable.

```powershell
cd "D:\Android Projects\TransitTrack (React-Native)\backend"
.\run.ps1        # starts the database if needed, then the API on port 8088
.\stop-db.ps1    # when finished
```

Swagger: http://localhost:8088/swagger-ui.html

**Phone address:** `http://<PC Wi-Fi IP>:8088`, or over USB `adb reverse tcp:8088 tcp:8088` with `http://localhost:8088`.

**Nothing is written to the C drive.** TransitTrack has its own MySQL data folder at `D:\mysql-transittrack` (port 3307),
and temporary files go to `D:\tmp`. To use another MySQL server, set `DB_URL`.

First time on a new PC, create the data folder once, then set the root password:

```powershell
New-Item -ItemType Directory -Force D:\mysql-transittrack\data, D:\mysql-transittrack\tmp
# create D:\mysql-transittrack\my.ini with: port=3307, bind-address=127.0.0.1, mysqlx=OFF, datadir and tmpdir as above
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --defaults-file=D:/mysql-transittrack/my.ini --initialize-insecure
.\run.ps1 -DatabaseOnly
mysql -h 127.0.0.1 -P 3307 -u root -e "ALTER USER 'root'@'localhost' IDENTIFIED BY '<your DB_PASSWORD>'"
```

| Variable | Default | Purpose |
|---|---|---|
| `DB_PASSWORD` | empty | MySQL root password |
| `DB_URL` | port 3307, database `transittrack_mumbai` | Another database |
| `SERVER_PORT` | `8088` | API port |
| `APP_ZONE` | `Asia/Kolkata` | Time zone of the timetable |
| `SEED_SAMPLE_REPORTS` | `true` | Sample reports in an empty database |
| `SEED_DEMO_USERS` | `true` | The two demo accounts |
| `TRANSITTRACK_JWT_SECRET` | made by `run.ps1` | Signs the login tokens |
| `DEMO_ENABLED` | `true` | The bus simulator |

## Demo accounts

Password for both: `Demo@1234`. For local use only; switch them off with `SEED_DEMO_USERS=false`.

| Email | Can |
|---|---|
| `rider@transittrack.test` | share rides, keep a stop and reports |
| `operator@transittrack.test` | also change the status of reports |

## Endpoints

Send `Authorization: Bearer <token>` where an account is needed.

| Method and path | Purpose | From |
|---|---|---|
| `GET /api/routes?q=` | Active routes; search by number, place or stop | Brief |
| `GET /api/routes/{id}` | Route details, with its departure times | Brief |
| `GET /api/routes/{id}/stops` | Stops in order with the next planned time | Brief |
| `POST /api/reports` | Create a report, always OPEN | Brief |
| `GET /api/reports?status=&routeId=` | Reports, newest first | Brief |
| `PATCH /api/reports/{id}/status` | OPEN → IN_REVIEW → RESOLVED only | Brief, operator only |
| `GET /api/reports/{id}` | Report with its status history | Added |
| `POST /api/reports/{id}/votes` | A rider says "still true" or "over" | Added |
| `POST /api/routes/{id}/crowd` | A rider says how full the bus is: SEATS, STANDING or FULL | Added |
| `GET /api/routes/{id}/live` | Bus, arrivals with confidence, alerts, how full | Added |
| `GET /api/stops` | Stops and the routes that serve them | Added |
| `GET /api/stops/{id}/arrivals` | Next bus of every route at a stop | Added |
| `GET /api/map` | Roads and stops of the whole network | Added |
| `GET /api/live` | Every bus that can be seen now | Added |
| `POST /api/auth/register`, `POST /api/auth/login` | Create an account, sign in | Added |
| `GET /api/me`, `GET /api/me/reports` | My account, my reports | Account |
| `PUT /api/me/commute` | Keep my stop | Account |
| `POST /api/rides` | "I'm on board": start sharing | Account |
| `POST /api/rides/{id}/position` | Where I am now, every 5 seconds | Account |
| `DELETE /api/rides/{id}` | Stop sharing | Account |
| `POST /api/demo/routes/{id}/bus` | Start a simulated bus | Demo |
| `POST /api/demo/routes/{id}/bus/lose-signal` | The bus drives on, unseen | Demo |
| `POST /api/demo/routes/{id}/bus/restore-signal` | It is seen again | Demo |
| `DELETE /api/demo/routes/{id}/bus` | Remove the bus | Demo |

### Create a report

```json
POST /api/reports
{ "routeId": 1, "stopId": 5, "issueType": "DELAY", "description": "Not here yet", "delayMinutes": 10, "clientKey": "a-random-id" }
```

`delayMinutes` (delays only) and `clientKey` are optional. `issueType` is DELAY, OVERCROWDING, MISSED_STOP or OTHER.

```json
201 Created
{
  "message": "Report 5 received. Riders on route S1 can see it now.",
  "report": {
    "id": 5, "routeId": 1, "routeNumber": "S1", "routeName": "CSMT to Dadar TT",
    "stopId": 5, "stopName": "Siddhivinayak Temple", "issueType": "DELAY", "description": "Not here yet",
    "delayMinutes": 10, "status": "OPEN", "nextStatuses": ["IN_REVIEW"], "current": true,
    "createdAt": "2026-01-05T03:10:00Z", "updatedAt": "2026-01-05T03:10:00Z"
  }
}
```

### Change its status

```json
PATCH /api/reports/5/status
{ "status": "RESOLVED" }

409 Conflict
{ "status": 409, "message": "A report that is open cannot become resolved. The next step is in review.", "fieldErrors": {} }
```

### Errors

Always `{ "status", "message", "fieldErrors" }`. 400 for invalid input, 401 when not signed in, 403 when not allowed, 404 for unknown ids, 409 for a conflict, 429 after too many wrong passwords.

## How sure are we?

Every arrival has one confidence level, decided on the server (`live/ArrivalEstimator.java`):

| Level | When | Minutes |
|---|---|---|
| `LIVE` | Bus seen under 1 minute ago | One number |
| `AGEING` | Seen 1 to 5 minutes ago | A range: it kept moving, or it is stuck |
| `ESTIMATED` | Seen 5 to 30 minutes ago, or riders reported a delay in minutes | One number, to show as "around" |
| `SCHEDULED` | Nothing known | Timetable |

## Tables

```mermaid
erDiagram
    BUS_ROUTES ||--o{ ROUTE_STOPS : has
    BUS_STOPS ||--o{ ROUTE_STOPS : "is on"
    BUS_ROUTES ||--o{ TRIPS : "departs as"
    BUS_ROUTES ||--o{ SERVICE_REPORTS : about
    BUS_STOPS ||--o{ SERVICE_REPORTS : at
    SERVICE_REPORTS ||--o{ REPORT_STATUS_HISTORY : records
    SERVICE_REPORTS ||--o{ REPORT_VOTES : "confirmed by"
    BUS_ROUTES ||--o{ CROWD_REPORTS : "how full"
    USERS ||--o{ RIDES : shares
    BUS_ROUTES ||--o{ RIDES : on
```

## Tests

```powershell
.\run.ps1 -DatabaseOnly
mvn test
```

57 tests: every rule in the brief over HTTP and MySQL (its own database, `transittrack_test`), plus the estimator, the simulator and the ride tracker. One of them drives a bus along every route.

Road shapes in `resources/seed/network.txt`: © OpenStreetMap contributors (ODbL), fetched once with OSRM.

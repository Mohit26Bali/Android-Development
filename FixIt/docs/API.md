# FixIt REST API

Base URL: `http://<host>:8086/api`. JSON in, JSON out.

- **Auth:** every endpoint except register and login needs `Authorization: Bearer <token>`. The token carries the **active role**
  (`RESIDENT` or `TECHNICIAN`), which decides what each call may do.
- Null fields are omitted from responses. Timestamps are ISO-8601 local server time. Sample values use 2026-12-22.

## Endpoint summary

| Method | Path | Who | Purpose | Success |
|---|---|---|---|---|
| POST | `/auth/register` | public | Create a resident account | 201 |
| POST | `/auth/login` | public | Sign in | 200 |
| GET | `/auth/me` | any | Current user and active role | 200 |
| POST | `/auth/switch-role` | any (needs the role) | Demo role toggle: new token for the other role | 200 |
| GET | `/maintenance-requests?status=&priority=&q=` | any | List (resident: own, technician: all) | 200 |
| POST | `/maintenance-requests` | resident | Report a problem (always `OPEN`) | 201 |
| GET | `/maintenance-requests/{id}` | any (own for residents) | One request | 200 |
| PATCH | `/maintenance-requests/{id}/status` | technician | Change status, appends history | 200 |
| GET | `/maintenance-requests/summary` | any | Counts grouped by status (scoped) | 200 |
| GET | `/maintenance-requests/{id}/history` | any (own for residents) | Status history | 200 |

## Errors

```json
{ "timestamp": "2026-12-22T14:05:54.12", "status": 400, "message": "Cannot move from OPEN to RESOLVED. Allowed: IN_PROGRESS or ON_HOLD" }
```

Validation failures add `"fieldErrors": { "priority": "Priority must be LOW, MEDIUM or HIGH" }`.

| Status | When |
|---|---|
| 400 | Validation, malformed JSON/date, unknown status/priority value, **illegal status transition**, same-status change |
| 401 | Wrong email or password, or a missing, invalid or expired token: `{"status":401,"message":"Please sign in again"}` |
| 403 | Resident changing status; technician reporting; switching to a role the account does not hold |
| 404 | Unknown id, **or another resident's request**, or an unknown endpoint |
| 405 | Wrong HTTP method |
| 409 | Email already registered; two people changed the same request at once |
| 500 | Unexpected server error |

---

## Auth

### POST /auth/register: 201

```json
{ "name": "Test Resident", "email": "test@fixit.demo", "flat": "B-9", "password": "Abcdef12" }
```

Creates a `RESIDENT` (flat is stored upper-case). Password: 8+ characters with a letter and a number. `409` if the email exists.

### POST /auth/login: 200

```json
{ "email": "anaya@fixit.demo", "password": "Fixit@123" }
```

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "expiresAt": "2026-12-23T02:05:00Z",
  "user": { "id": 1, "name": "Anaya Bhide", "email": "anaya@fixit.demo", "flat": "B-402", "role": "RESIDENT", "roles": ["RESIDENT", "TECHNICIAN"] }
}
```

`role` is the role this token acts as (a fresh login starts as `RESIDENT` when the account has it); `roles` lists everything the account may switch to.

### POST /auth/switch-role: 200

```json
{ "role": "TECHNICIAN" }
```

Returns the same shape with a **new token** whose `role` is `TECHNICIAN`. `403 "This account cannot act as a technician"` for an account
without that role. `400` for a value other than `RESIDENT` / `TECHNICIAN`. The previous token keeps working with its old role until it expires.

### GET /auth/me: 200

```json
{ "id": 1, "name": "Anaya Bhide", "email": "anaya@fixit.demo", "flat": "B-402", "role": "RESIDENT", "roles": ["RESIDENT", "TECHNICIAN"] }
```

---

## Maintenance requests

### Request object

```json
{
  "id": 1,
  "code": "FX-0001",
  "title": "Kitchen tap leaking under the sink",
  "description": "Water drips steadily from the pipe joint below the kitchen sink. ...",
  "category": "Plumbing",
  "location": "Kitchen",
  "priority": "HIGH",
  "status": "OPEN",
  "createdAt": "2026-12-21T08:05:20",
  "updatedAt": "2026-12-21T08:05:20",
  "preferredVisitDate": "2026-12-23",
  "residentName": "Anaya Bhide",
  "residentFlat": "B-402",
  "slaDueAt": "2026-12-22T08:05:20",
  "slaBreached": true,
  "allowedNextStatuses": ["IN_PROGRESS", "ON_HOLD"]
}
```

Computed by the server:
- `code`: the ticket number, `FX-` plus the id padded to four digits.
- `slaDueAt`: `createdAt` plus the priority's target (HIGH 24 h, MEDIUM 72 h, LOW 7 days).
- `slaBreached`: unresolved and past due, or resolved after the due time.
- `allowedNextStatuses`: the legal moves from the current status (the state machine). `resolvedAt` appears once resolved.

### GET /maintenance-requests: 200

Array of request objects, newest first. A resident gets only their own; a technician gets all. All filters are optional:
`status` (`OPEN`, `IN_PROGRESS`, `ON_HOLD`, `RESOLVED`), `priority` (`LOW`, `MEDIUM`, `HIGH`), and `q` (text match on title, room or category).
An unknown `status` or `priority` value returns `400`.

### POST /maintenance-requests: 201

```json
{
  "title": "Hallway light not working",
  "description": "The corridor bulb outside the flat has gone.",
  "category": "Electrical",
  "location": "Corridor",
  "priority": "MEDIUM",
  "preferredVisitDate": "2026-12-30"
}
```

| Field | Rule |
|---|---|
| `title` | required, max 100 |
| `description` | required, max 1000 |
| `category` | required: Plumbing, Electrical, Appliance, Carpentry, Painting, Pest Control, Air Conditioning, Cleaning or Other |
| `location` | required, max 80 |
| `priority` | required: `LOW`, `MEDIUM` or `HIGH` |
| `preferredVisitDate` | optional, today or later |
| `status` | optional, and **only `OPEN` is accepted**: `{"fieldErrors":{"status":"New requests always start as OPEN"}}` |

Response: the request object with `"status":"OPEN"`. Also writes the first history row ("Request created"). A technician gets
`403 "Switch to resident mode to report an issue"`.

Invalid example (`{"title":" ","category":"Nope","priority":"URGENT", ...}`):

```json
{
  "status": 400, "message": "Please fix the highlighted fields",
  "fieldErrors": { "category": "Pick a valid category", "priority": "Priority must be LOW, MEDIUM or HIGH", "title": "Title is required" }
}
```

### GET /maintenance-requests/{id}: 200

The request object. `404` if it does not exist or (for a resident) belongs to someone else.

### PATCH /maintenance-requests/{id}/status: 200

```json
{ "status": "IN_PROGRESS", "note": "On my way" }
```

Technician only. `note` is optional (max 500). Response: the updated request object. A history row is appended.

| From | Allowed to |
|---|---|
| `OPEN` | `IN_PROGRESS`, `ON_HOLD` |
| `IN_PROGRESS` | `ON_HOLD`, `RESOLVED` |
| `ON_HOLD` | `IN_PROGRESS` |
| `RESOLVED` | nothing (final) |

| Case | Result |
|---|---|
| Legal move | 200 |
| Illegal move, e.g. OPEN to RESOLVED | `400 "Cannot move from OPEN to RESOLVED. Allowed: IN_PROGRESS or ON_HOLD"` |
| Same status | `400 "Request is already OPEN"` |
| Move out of RESOLVED | `400 "Cannot move from RESOLVED to IN_PROGRESS. Allowed: none, RESOLVED is final"` |
| Value not a status | `400` with `fieldErrors.status` |
| Resident calling it | `403 "Only technicians can update a request's status"` |
| Unknown id | `404` |
| Two technicians at once | the slower one gets `409 "This request was just updated by someone else. Refresh and try again."` |

### GET /maintenance-requests/summary: 200

```json
{ "open": 4, "inProgress": 3, "onHold": 2, "resolved": 4, "total": 13, "urgentOpen": 4, "slaBreached": 4, "resolvedThisWeek": 3 }
```

Scoped to the caller (a resident's own requests, or everything for a technician). `urgentOpen` is HIGH priority and unresolved;
`slaBreached` counts unresolved requests past their SLA.

### GET /maintenance-requests/{id}/history: 200

Oldest first. The creation row has no `oldStatus`.

```json
[
  { "id": 11, "newStatus": "OPEN", "note": "Request created", "changedAt": "2026-12-17T10:10:00", "changedByName": "Anaya Bhide", "changedByRole": "RESIDENT" },
  { "id": 12, "oldStatus": "OPEN", "newStatus": "IN_PROGRESS", "note": "Moisture source found at the terrace joint.", "changedAt": "2026-12-17T15:10:00", "changedByName": "Kunal Pawar", "changedByRole": "TECHNICIAN" }
]
```

---

## Try it with curl

```bash
TOKEN=$(curl -s -X POST http://localhost:8086/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"kunal@fixit.demo","password":"Fixit@123"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0)).token)")

curl -s http://localhost:8086/api/maintenance-requests/summary -H "Authorization: Bearer $TOKEN"

# a legal move, then an illegal one
curl -s -X PATCH http://localhost:8086/api/maintenance-requests/1/status -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"status":"IN_PROGRESS","note":"Starting now"}'
curl -s -X PATCH http://localhost:8086/api/maintenance-requests/1/status -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"status":"OPEN"}'
```

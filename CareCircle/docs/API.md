# CareCircle REST API

Base URL: `http://<host>:8087/api`. JSON in, JSON out.

- **Auth:** every endpoint except `GET /auth/profiles` and `POST /auth/login` needs `Authorization: Bearer <token>`. The token only identifies
  the member; permissions (grown-up or kid) are read from the database on every request.
- Null fields are omitted from responses. Dates are `YYYY-MM-DD`, timestamps ISO-8601 local server time. Sample values use 2026-12-22.

## Endpoint summary

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | `/auth/profiles` | **Public.** Household members for the "who's using the app?" picker | 200 |
| POST | `/auth/login` | Sign in with a member id and 4-digit PIN | 200 |
| GET | `/auth/me` | Who am I (validates a saved token) | 200 |
| GET | `/household` | Household name and member count | 200 |
| GET | `/household/members` | Members with stats (open tasks, points, streak, rank) | 200 |
| POST | `/household/members` | Add a member (grown-ups only) | 201 |
| GET | `/household/leaderboard` | This week's leaderboard, best first | 200 |
| GET | `/tasks?assigneeId=&status=&dueDate=&overdue=` | List tasks (open first) | 200 |
| POST | `/tasks` | Create a task (always `OPEN`) | 201 |
| GET | `/tasks/{id}` | One task | 200 |
| PATCH | `/tasks/{id}/complete` | Complete (idempotent), awards points, may spawn the next occurrence | 200 |
| PATCH | `/tasks/{id}/reopen` | Reopen (removes points) | 200 |
| PATCH | `/tasks/{id}/assign` | Reassign (grown-ups only) | 200 |
| DELETE | `/tasks/{id}` | Delete (creator or grown-up) | 204 |
| GET | `/tasks/{id}/activity` | Activity log | 200 |
| GET | `/tasks/summary?assigneeId=` | Counts: due today, overdue, open, completed, completed today | 200 |

## Errors

```json
{ "timestamp": "2026-12-22T14:23:25.07", "status": 403, "message": "Kids can only create tasks for themselves. Ask a grown-up to assign tasks to others" }
```

Validation failures add `"fieldErrors": { "title": "Title is required" }`.

| Status | When |
|---|---|
| 400 | Validation, malformed JSON/date or id, unknown assignee, rotation without a repeat, a client-supplied status other than `OPEN` |
| 401 | Wrong PIN (`"Wrong PIN. 4 attempts left"`), or a missing, invalid or expired token: `{"status":401,"message":"Please sign in again"}` |
| 403 | A kid assigning to someone else; completing or reopening someone else's task as a kid; reassigning, adding members or deleting without permission |
| 404 | Unknown task id or endpoint |
| 405 | Wrong HTTP method |
| 409 | Reopen blocked because the next occurrence exists; reassigning a completed task; two people changed the same task at once |
| 429 | Too many wrong PINs: `"Too many wrong PINs. Try again in 2 minutes"` |
| 500 | Unexpected server error |

---

## Auth

### GET /auth/profiles: 200 (public)

```json
[
  { "id": 1, "name": "Meera Kulkarni", "roleLabel": "Mum", "adult": true, "avatarEmoji": "👩", "color": "#FF8A65" },
  { "id": 4, "name": "Tara", "roleLabel": "Kid", "adult": false, "avatarEmoji": "🦄", "color": "#F06292" }
]
```

No PINs and no stats are exposed.

### POST /auth/login: 200

```json
{ "memberId": 1, "pin": "1234" }
```

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "expiresAt": "2026-12-23T02:05:00Z",
  "member": { "id": 1, "name": "Meera Kulkarni", "roleLabel": "Mum", "adult": true, "avatarEmoji": "👩", "color": "#FF8A65" }
}
```

`pin` must be 4 digits (400 otherwise). A wrong PIN returns `401` with the attempts left. **5 wrong PINs lock that member for 2 minutes**: the 5th and
every later attempt (even with the correct PIN) returns `429`. Other members are unaffected, and a correct PIN resets the counter.

### GET /auth/me: 200

The member object above.

---

## Household

### GET /household/members: 200

```json
[
  { "id": 1, "name": "Meera Kulkarni", "roleLabel": "Mum", "adult": true, "avatarEmoji": "👩", "color": "#FF8A65",
    "openTasks": 3, "completedThisWeek": 6, "pointsThisWeek": 80, "totalPoints": 80, "streak": 6, "rank": 1 }
]
```

- `pointsThisWeek` / `completedThisWeek` cover the rolling last 7 days (today and the 6 before).
- `streak`: consecutive days with at least one completed task, counted back from today (or yesterday, so it is not lost until a whole day passes).
- `rank`: position on this week's leaderboard; equal points share a rank.

### GET /household/leaderboard: 200

The same objects, ordered by `rank`.

### POST /household/members: 201 (grown-ups only)

```json
{ "name": "Nani", "roleLabel": "Gran", "adult": true, "avatarEmoji": "👵", "color": "#FFD54F", "pin": "4321" }
```

`color` must look like `#RRGGBB`, `pin` is 4 digits. A kid gets `403 "Only adults can add household members"`. Returns the member with stats.

---

## Tasks

### Task object

```json
{
  "id": 6,
  "title": "Pay the electricity bill",
  "description": "Due this week. Use the app, the amount is on the fridge note.",
  "category": "Bills",
  "priority": "HIGH",
  "status": "OPEN",
  "recurrence": "NONE",
  "rotate": false,
  "dueDate": "2026-12-21",
  "createdAt": "2026-12-20T14:05:20",
  "points": 20,
  "overdue": true,
  "assignee": { "id": 2, "name": "Rahul Kulkarni", "roleLabel": "Dad", "avatarEmoji": "🧔", "color": "#4DB6AC" },
  "createdByName": "Meera Kulkarni",
  "canComplete": true,
  "canReopen": false,
  "canReassign": true,
  "canDelete": true
}
```

- `overdue`: `OPEN` and `dueDate` before today (plain date comparison in the server's local time zone).
- `points`: what it is worth while open; the points awarded once completed. `completedAt`, `completedByName` and `nextTaskId` appear when relevant.
- `canComplete` / `canReopen` / `canReassign` / `canDelete`: **the caller's permissions**, so a client never has to guess.

### GET /tasks: 200

Open tasks first (soonest due, then highest priority), then completed tasks (most recently done first). All filters are optional:
`assigneeId`, `status` (`OPEN` or `COMPLETED`), `dueDate` (an exact day) and `overdue=true`. An unknown `status` returns `400`.
Everyone in the household can see every task.

### POST /tasks: 201

```json
{
  "title": "Sweep the balcony",
  "description": "Include the corners",
  "category": "Cleaning",
  "assigneeId": 4,
  "dueDate": "2026-12-22",
  "priority": "MEDIUM",
  "recurrence": "DAILY",
  "rotate": true
}
```

| Field | Rule |
|---|---|
| `title` | required, max 100 |
| `description` | optional, max 500 |
| `category` | required: Cleaning, Kitchen, Laundry, Plants, Pets, Shopping, Bills, School, Events or Other |
| `assigneeId` | required and must exist; **a kid may only use their own id** (403) |
| `dueDate` | required; past dates are allowed |
| `priority` | optional (`LOW`, `MEDIUM`, `HIGH`), default `MEDIUM` |
| `recurrence` | optional (`NONE`, `DAILY`, `WEEKLY`), default `NONE` |
| `rotate` | optional; only valid with a repeating task |
| `status` | optional, and **only `OPEN` is accepted**: `{"fieldErrors":{"status":"New tasks always start as OPEN"}}` |

Invalid example (`{"title":" ","category":"Nope","priority":"URGENT","recurrence":"MONTHLY"}`):

```json
{
  "status": 400, "message": "Please fix the highlighted fields",
  "fieldErrors": { "title": "Title is required", "category": "Pick a valid category", "priority": "Priority must be LOW, MEDIUM or HIGH",
                   "recurrence": "Repeat must be NONE, DAILY or WEEKLY", "assigneeId": "Choose who should do it", "dueDate": "Pick a due date" }
}
```

### PATCH /tasks/{id}/complete: 200

Only the assignee or a grown-up (else `403 "Only the assignee or an adult can complete this task"`).

```json
{
  "task": { "id": 31, "status": "COMPLETED", "points": 15, "completedAt": "2026-12-22T14:23:27", "completedByName": "Tara", "...": "task fields" },
  "pointsAwarded": 15,
  "onTime": true,
  "next": { "id": 32, "title": "Water the balcony plants", "dueDate": "2026-12-23", "status": "OPEN", "...": "task fields" }
}
```

- Points = priority (LOW 5, MEDIUM 10, HIGH 20) + 5 if completed on or before the due date.
- **Idempotent**: completing an already-completed task returns 200 with `pointsAwarded: 0` and changes nothing.
- `next` appears for DAILY / WEEKLY tasks. Its due date is `max(old due date, today)` plus 1 or 7 days; with `rotate` it is assigned to the next member in household order (wrapping around).

### PATCH /tasks/{id}/reopen: 200

Same permissions as complete. Sets the task back to `OPEN` and removes its points. Reopening an already-open task is a no-op (200).
`409 "The next occurrence of this routine already exists, so this one cannot be reopened"` for a repeating task that has already moved on.

### PATCH /tasks/{id}/assign: 200 (grown-ups only)

```json
{ "assigneeId": 3 }
```

`403` for a kid, `400` for an unknown member, `409 "Completed tasks cannot be reassigned"`. Writes a `REASSIGNED` activity.

### DELETE /tasks/{id}: 204

The creator or a grown-up; otherwise `403`. Removes the task and its activity.

### GET /tasks/{id}/activity: 200

```json
[
  { "id": 61, "action": "CREATED", "note": "Assigned to Tara", "actorName": "Meera Kulkarni", "createdAt": "2026-12-22T14:23:26" },
  { "id": 62, "action": "COMPLETED", "note": "+15 points (on time)", "actorName": "Tara", "createdAt": "2026-12-22T14:23:27" },
  { "id": 63, "action": "REOPENED", "note": "Points removed", "actorName": "Tara", "createdAt": "2026-12-22T14:25:00" }
]
```

`action` is `CREATED`, `COMPLETED`, `REOPENED`, `REASSIGNED` or `RECURRED`.

### GET /tasks/summary: 200

```json
{ "dueToday": 5, "overdue": 2, "open": 14, "completed": 13, "completedToday": 2 }
```

Optional `?assigneeId=` limits the counts to one member. `overdue` is `OPEN` and due before today.

---

## Try it with curl

```bash
TOKEN=$(curl -s -X POST http://localhost:8087/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"memberId":1,"pin":"1234"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0)).token)")

curl -s http://localhost:8087/api/tasks/summary -H "Authorization: Bearer $TOKEN"
curl -s "http://localhost:8087/api/tasks?assigneeId=4&status=OPEN" -H "Authorization: Bearer $TOKEN"
curl -s -X PATCH http://localhost:8087/api/tasks/3/complete -H "Authorization: Bearer $TOKEN"
```

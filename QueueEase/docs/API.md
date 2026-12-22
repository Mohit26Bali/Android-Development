# QueueEase REST API

Base URL: `http://<host>:8084/api`. JSON in, JSON out.

- **Auth:** every endpoint except register and login needs `Authorization: Bearer <token>`.
- Null fields are omitted from responses. Dates and times are ISO-8601 (`2026-12-23T11:00:00`, local server time).
- Sample values below use today's date, 2026-12-22.

## Endpoint summary

| Method | Path | Purpose | Success |
|---|---|---|---|
| POST | `/auth/register` | Create an account and sign in | 201 |
| POST | `/auth/login` | Sign in | 200 |
| GET | `/auth/me` | Who am I (validates a saved token) | 200 |
| GET | `/providers?category=` | List active providers (optional category) | 200 |
| GET | `/categories` | Distinct categories | 200 |
| GET | `/providers/{id}` | Provider details | 200 |
| GET | `/providers/{id}/slots?date=YYYY-MM-DD` | Slots for one day | 200 |
| POST | `/bookings` | Book a slot (only if still free) | 201 |
| GET | `/bookings` | Your bookings, soonest first (optional `?mobile=` = your own number) | 200 |
| GET | `/bookings/{id}` | One of your bookings | 200 |
| PATCH | `/bookings/{id}/cancel` | Cancel and release the slot | 200 |
| GET | `/providers/{id}/queue` | Live walk-in queue status | 200 |
| POST | `/providers/{id}/tokens` | Take a queue token | 201 |
| GET | `/tokens` | Your tokens for today with live position | 200 |
| PATCH | `/tokens/{id}/cancel` | Leave the queue | 200 |

## Errors

```json
{ "timestamp": "2026-12-22T13:04:07.23", "status": 409, "message": "This booking is already cancelled" }
```

Validation failures (400) add `"fieldErrors": { "mobile": "Enter a valid 10-digit mobile number" }`.

| Status | When |
|---|---|
| 400 | Validation, malformed JSON/date or id, slot date out of range, slot already passed, slot belongs to another provider |
| 401 | Wrong mobile or password, or a missing, invalid or expired token: `{"status":401,"message":"Please sign in again"}` |
| 403 | `GET /bookings?mobile=` with someone else's number |
| 404 | Unknown provider/slot/booking/token, **or another customer's booking or token** (not disclosed), or an unknown endpoint |
| 405 | Wrong HTTP method for an endpoint |
| 409 | Slot just taken, booking or token already cancelled, token already held or already called, mobile already registered |
| 500 | Unexpected server error |

---

## Auth

### POST /auth/register: 201

```json
{ "name": "Rohan Deshmukh", "mobile": "9811100099", "password": "Abcdef12" }
```

Rules: name required (max 60); mobile `^[6-9][0-9]{9}$`; password 8+ characters with a letter and a number.

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "expiresAt": "2026-12-22T18:51:11Z",
  "user": { "id": 5, "name": "Rohan Deshmukh", "mobile": "9811100099" }
}
```

`409` if the mobile number is already registered.

### POST /auth/login: 200

```json
{ "mobile": "9811100001", "password": "Queue@123" }
```

Response as above. `401` with the same message for a wrong password or an unknown number.

### GET /auth/me: 200

```json
{ "id": 1, "name": "Rohan Deshmukh", "mobile": "9811100001" }
```

---

## Providers and slots

### GET /providers: 200

```json
[
  {
    "id": 5,
    "name": "ByteBench Laptop Repair",
    "category": "Repair",
    "description": "Screen, battery, keyboard and motherboard repairs for all brands. ...",
    "area": "Kothrud",
    "address": "Unit 6, Karve Road, Kothrud, Pune",
    "rating": 4.4,
    "reviewCount": 203,
    "fee": 399,
    "durationMinutes": 30,
    "openHour": 10,
    "closeHour": 19,
    "imageSlug": "bytebench",
    "nextAvailable": "2026-12-22T14:00:00",
    "queueWaiting": 2,
    "queueWaitMinutes": 40
  }
]
```

`nextAvailable` is the soonest free future slot (omitted when fully booked). `queueWaiting` and `queueWaitMinutes` describe today's walk-in line.

### GET /providers/{id}/slots?date=2026-12-23: 200

```json
[
  { "id": 441, "startTime": "2026-12-23T10:00:00", "endTime": "2026-12-23T10:30:00", "state": "AVAILABLE" },
  { "id": 442, "startTime": "2026-12-23T10:30:00", "endTime": "2026-12-23T11:00:00", "state": "BOOKED" }
]
```

`state` is `AVAILABLE`, `BOOKED` or `PASSED` (already started today). `date` must be today to today+13 days (400 otherwise).
Slots run from opening to closing hour every `durationMinutes`, with a 13:00 lunch break for providers open 8+ hours.

---

## Bookings

### POST /bookings: 201

```json
{ "providerId": 4, "slotId": 444, "customerName": "Rohan Deshmukh", "mobile": "9811100001", "note": "Fade please" }
```

| Field | Rule |
|---|---|
| `providerId`, `slotId` | required; the slot must belong to the provider (400) |
| `customerName` | required, max 60 |
| `mobile` | required, `^[6-9][0-9]{9}$` (this can differ from your account number, e.g. booking for family) |
| `note` | optional, max 300 |

Checks, in order: slot exists (404), belongs to the provider (400), is in the future (400), is still free (**409**).
The slot row is locked while this runs, so two simultaneous requests for the same slot give exactly one `201` and one `409`.

```json
{
  "id": 371,
  "reference": "QE-G4NJCZ",
  "status": "BOOKED",
  "providerId": 4,
  "providerName": "Nawab Cuts Barbershop",
  "providerCategory": "Barber",
  "providerArea": "Aundh",
  "providerAddress": "Shop 9, ITI Road, Aundh, Pune",
  "imageSlug": "nawab-cuts",
  "fee": 250,
  "slotId": 444,
  "startTime": "2026-12-23T11:00:00",
  "endTime": "2026-12-23T11:30:00",
  "customerName": "Rohan Deshmukh",
  "mobile": "9811100001",
  "note": "Fade please",
  "createdAt": "2026-12-22T13:04:06.9",
  "canCancel": true
}
```

`reference` is unique and uses an alphabet without 0, O, 1 and I. `canCancel` is true when the status is `BOOKED` and the
appointment has not started.

Conflict example: `409 {"status":409,"message":"That slot was just taken. Please pick another time."}`.

### GET /bookings: 200

Your bookings (by account), soonest first, same object as above (`cancelledAt` appears once cancelled).
`?mobile=` is optional and must equal your own number, otherwise `403 {"message":"You can only view your own bookings"}`.

### GET /bookings/{id}: 200

One booking. Someone else's booking returns `404`.

### PATCH /bookings/{id}/cancel: 200

Sets `status` to `CANCELLED`, stamps `cancelledAt`, and frees the slot so it can be booked again.

| Case | Result |
|---|---|
| Owner, `BOOKED`, not started | 200, `"status":"CANCELLED"`, `"canCancel":false` |
| Already cancelled (repeat call) | `409 "This booking is already cancelled"` |
| Appointment already started | `409 "This appointment has already started, so it cannot be cancelled"` |
| Not your booking | `404` |

---

## Walk-in queue

### GET /providers/{id}/queue: 200

```json
{ "providerId": 6, "providerName": "PhoneDoc Mobile Repair", "nowServing": 3, "lastIssued": 5, "waiting": 2, "waitMinutes": 30, "perCustomerMinutes": 15 }
```

### POST /providers/{id}/tokens: 201

No body. Issues the next token number under a row lock.

```json
{
  "id": 1, "providerId": 6, "providerName": "PhoneDoc Mobile Repair", "providerCategory": "Repair", "imageSlug": "phonedoc",
  "tokenNumber": 6, "nowServing": 3, "ahead": 2, "waitMinutes": 45, "state": "WAITING", "issuedAt": "2026-12-22T12:55:59.5"
}
```

`state` is `WAITING`, `YOUR_TURN` (token equals now serving), `DONE` (already called) or `CANCELLED`. `ahead = token - nowServing - 1`.
`409 "You already hold token #6 at PhoneDoc Mobile Repair"` if you already have a live token there today.

### GET /tokens: 200

Your tokens for today, newest first, each with its live position (same object as above).

### PATCH /tokens/{id}/cancel: 200

Returns the token with `"state":"CANCELLED"`. `409` if already cancelled or already called; `404` if it is not yours.

> The "now serving" counter is advanced by a demo scheduler every 40 seconds, and walk-ins join at random, so the line keeps moving.

---

## Try it with curl

```bash
TOKEN=$(curl -s -X POST http://localhost:8084/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9811100001","password":"Queue@123"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0)).token)")

curl -s http://localhost:8084/api/providers -H "Authorization: Bearer $TOKEN"
curl -s "http://localhost:8084/api/providers/4/slots?date=$(date -d '+1 day' +%F)" -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:8084/api/bookings -H "Authorization: Bearer $TOKEN"
```

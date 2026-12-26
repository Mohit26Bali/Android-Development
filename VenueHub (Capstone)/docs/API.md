# API reference

Base address `http://localhost:8090/api/v1`. All bodies are JSON, except photo uploads (the raw picture). Dates are ISO-8601; times are UTC instants such as `2027-01-02T04:30:00Z`.
Protected endpoints need the header `Authorization: Bearer <token>`. Live documentation: `http://localhost:8090/swagger-ui.html`.

## Errors (always this shape)

```json
{ "status": 409, "message": "That slot was just taken. Pick another time.", "fieldErrors": {} }
```

| Status | Meaning here |
| --- | --- |
| 400 | A field is missing or wrong. `fieldErrors` names it, for example `{"phone": "Enter a valid 10-digit mobile number, for example 98765 43210"}` |
| 401 | No token, a bad or expired token, or wrong login details (the field is named) |
| 403 | Signed in, but the role is not allowed |
| 404 | Not found, or not yours (another member's reservation or notification looks like it does not exist) |
| 409 | A business rule stopped it: slot taken, slot started, blocked, booking limit, past the cancellation cutoff, a block over a booking, a facility with upcoming bookings cannot be switched off, sign-up step 3 before step 2, email already registered |
| 413 | Photo larger than 5 MB |

## Endpoints

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /health` | Anyone | Is the server reachable |
| `POST /auth/register` | Anyone | Sign-up step 1: account (always a Member) |
| `POST /auth/login` | Anyone | Sign in |
| `GET /users/me` | Signed in | My profile, interests and whether sign-up is finished |
| `PUT /users/me` | Signed in | Sign-up step 2 / Profile: phone and address |
| `PUT /users/me/interests` | Signed in | Sign-up step 3: what I will use VenueHub for (empty list = skip) |
| `PUT /users/me/password` | Signed in | Change my password |
| `GET /facilities` | Signed in | Active facilities |
| `GET /facilities/{id}` | Signed in | One facility with its rules and hours |
| `GET /facilities/{id}/photo` | **Public** | The facility photo (image) |
| `GET /facilities/{id}/availability?date=YYYY-MM-DD` | Signed in | Bookable slots for a date |
| `POST /reservations` | Member | Book a slot |
| `GET /reservations/me` | Member | My reservations |
| `PATCH /reservations/{id}/cancel` | Member (owner) | Cancel before the cutoff |
| `POST /devices` | Signed in | Register this phone for push notifications |
| `DELETE /devices` | Signed in | Unregister this phone (on sign-out) |
| `GET /notifications` | Signed in | My messages, newest first (up to 50) |
| `GET /notifications/unread-count` | Signed in | How many are unread |
| `PATCH /notifications/{id}/read` | Signed in | Mark one read |
| `GET /admin/facilities` | Admin | All facilities, including switched-off ones |
| `POST /admin/facilities` | Admin | Make a facility (its slots are made at once) |
| `PUT /admin/facilities/{id}` | Admin | Change or switch off a facility |
| `POST /admin/facilities/{id}/photo` | Admin | Upload the facility photo (raw image) |
| `POST /admin/facility-blocks` | Admin | Block a period |
| `GET /admin/facility-blocks?facilityId=` | Admin | Blocks of a facility |
| `DELETE /admin/facility-blocks/{id}` | Admin | Remove a block |
| `POST /admin/slots` | Admin | Make a day's slots for a facility |
| `GET /admin/reservations?status=&date=&page=&size=` | Admin | All reservations, paged |
| `PATCH /admin/reservations/{id}/cancel` | Admin | Cancel any reservation (the member is told) |

## Examples

### Sign-up in three steps

**Step 1** `POST /auth/register`

```json
{ "name": "Priya Nair", "email": "priya@example.com", "password": "Court#Booking42" }
```

`201`

```json
{ "token": "<jwt>", "userId": 9, "name": "Priya Nair", "role": "MEMBER", "onboardingDone": false }
```

Any `role` sent is ignored: a new account is always a Member.
Password rules (the same checker runs in the app): 8 to 72 characters, no spaces, a lowercase letter, an uppercase letter, a number, a special character, and not a common password. Each failure is a `400` naming the first broken rule under `fieldErrors.password`, for example "That password is too common. Choose something harder to guess." (`Password@123` and `P@ssw0rd` are both refused.)
An email already in use is `409` with `fieldErrors.email` "An account with this email already exists".

**Step 2** `PUT /users/me` with `{"phone": "98765 43210", "address": "22 Garden Road, Bengaluru"}` returns the profile with `"phone": "+91 98765 43210"`. The phone accepts 10 digits starting 6 to 9, with spaces, dashes, `+91`, `91` or a leading `0`, and is stored as 10 digits. The address is 10 to 255 characters.

**Step 3** `PUT /users/me/interests`

```json
{ "interests": ["SPORTS_FITNESS", "MEETINGS"] }
```

The choices are `SPORTS_FITNESS`, `MEETINGS`, `EVENTS_PARTIES`, `CLASSES_WORKSHOPS`, `STUDY_PRACTICE`, `OTHER`. An empty list `[]` skips the question. Either way the answer has `"onboardingDone": true`. Sending this before step 2 is `409` "Add your phone number and address first."

### Sign in

`POST /auth/login`

```json
{ "email": "member@venuehub.com", "password": "Demo@1234" }
```

`200`

```json
{ "token": "<jwt>", "userId": 1, "name": "Asha Member", "role": "MEMBER", "onboardingDone": true }
```

If `onboardingDone` is false the app continues the sign-up steps. Wrong password: `401` with `fieldErrors.password` "Incorrect password. Please try again.". Unknown email: `401` with `fieldErrors.email` "No account found with this email address".

### Profile and password

`GET /users/me` returns `200`

```json
{ "id": 1, "name": "Asha Member", "email": "member@venuehub.com", "role": "MEMBER",
  "phone": "+91 98765 10001", "address": "12 Lake View Road, Bengaluru 560001",
  "interests": ["MEETINGS", "SPORTS_FITNESS"], "onboardingDone": true }
```

`PUT /users/me/password` with `{"currentPassword": "...", "newPassword": "..."}` returns `204`. A wrong current password is `401` on `currentPassword`; a weak or unchanged new password is `400` on `newPassword`.

### Facilities

`GET /facilities` returns `200`

```json
[ { "id": 1, "name": "Badminton Court 1", "type": "COURT", "description": "Indoor wooden court with good lighting.",
    "location": "Sports Complex, Ground Floor", "capacity": 4, "rules": "Non-marking shoes only. ...",
    "openingTime": "06:00", "closingTime": "22:00", "photoUrl": null, "active": true } ]
```

`photoUrl` is `"/api/v1/facilities/1/photo"` when an administrator has added a photo, otherwise `null` and the app shows the illustration for `type` (court, room or hall).

### Availability

`GET /facilities/1/availability?date=2027-01-02` returns `200`, only slots a member can book (inside opening hours, not started, not blocked, not booked):

```json
[ { "id": 101, "startAt": "2027-01-02T00:30:00Z", "endAt": "2027-01-02T01:30:00Z" } ]
```

A past date is `400` "Choose today or a later date". A missing date is `400`.

### Book

`POST /reservations`

```json
{ "slotId": 101, "attendees": 3, "note": "Friendly match" }
```

Only `slotId` is required. `attendees` defaults to 1 and may not exceed the facility's capacity. `201`

```json
{ "id": 7, "facilityId": 1, "facilityName": "Badminton Court 1", "slotId": 101,
  "startAt": "2027-01-02T00:30:00Z", "endAt": "2027-01-02T01:30:00Z", "status": "CONFIRMED",
  "attendees": 3, "note": "Friendly match", "createdAt": "2026-12-26T12:00:00Z", "cancelledAt": null,
  "cancelBy": "2026-12-31T22:30:00Z", "memberName": null }
```

The member is taken from the token. `cancelBy` is the last moment the member can cancel.

Errors: `409` "That slot was just taken. Pick another time." (lost the race, or already booked), `409` "That slot has already started. Pick a later time.", `409` "That slot is not available. Pick another time." (blocked), `409` "You already have 5 upcoming bookings. Cancel one to book another.", `400` with `fieldErrors.attendees` "This facility holds at most 4 people", `404` unknown slot, `400` no slot id, `403` an administrator.

### Cancel

`PATCH /reservations/7/cancel` returns `200` with `"status": "CANCELLED"`. Repeating it gives the same answer.
Past the cutoff: `409` "Cancellation closed 2 hours before the slot." Someone else's reservation: `404`.

### Notifications and devices

After a booking is confirmed or cancelled, the member gets a message in `GET /notifications` and, if a phone is registered, a push notification:

```json
[ { "id": 12, "title": "Booking confirmed", "body": "Badminton Court 1, Sat 2 Jan, 06:00. Your slot is held.",
    "createdAt": "2026-12-26T12:00:01Z", "read": false } ]
```

`POST /devices` with `{"token": "ExponentPushToken[xxxx]", "platform": "android"}` returns `204`. A token that is not an Expo push token is `400`. The same phone signing in as someone else moves to that user. `DELETE /devices` with the same body (on sign-out) returns `204`.

### Admin: facilities and photos

`POST /admin/facilities`

```json
{ "name": "Study Room B", "type": "ROOM", "description": "Quiet study room.", "location": "Library, Second Floor",
  "capacity": 6, "rules": "Silence please.", "openingTime": "09:00", "closingTime": "12:00" }
```

`201` returns the facility. Slots for the next 14 days are made at once. Closing must be after opening and fit at least one slot, and capacity at least 1 (`400` otherwise).
`PUT /admin/facilities/{id}` takes the same body plus `"active": true|false`. Switching a facility off while members hold upcoming bookings there is `409` "This facility has upcoming bookings. Cancel them before switching it off."
`POST /admin/facilities/{id}/photo` with the raw picture and `Content-Type: image/jpeg`, `image/png` or `image/webp` returns the facility with its `photoUrl`. The real file type is checked from the first bytes (a text file renamed `.jpg` is `400`), and the limit is 5 MB.

### Admin: blocks, slots and reservations

`POST /admin/facility-blocks` with `{"facilityId": 1, "startAt": "...", "endAt": "...", "reason": "Maintenance"}` returns `201`. It is `409` "A confirmed booking falls inside this period. Choose another time." if a booking overlaps (a block never cancels one silently), `400` if the end is not after the start, `403` for a member.
`GET /admin/facility-blocks?facilityId=1` lists them; `DELETE /admin/facility-blocks/{id}` removes one (`204`) and the period can be booked again.
`POST /admin/slots` with `{"facilityId": 1, "date": "2027-01-10"}` returns `201` `{"created": 16}`. Repeating it returns `{"created": 0}`.
`GET /admin/reservations?status=CONFIRMED&date=2027-01-02&page=0&size=20` returns

```json
{ "items": [ { "id": 7, "facilityName": "Badminton Court 1", "status": "CONFIRMED", "memberName": "Asha Member", "...": "..." } ],
  "page": 0, "size": 20, "totalItems": 1, "totalPages": 1 }
```

`size` is capped at 50. Only this endpoint shows member names.
`PATCH /admin/reservations/{id}/cancel` cancels any reservation, at any time, and tells the member.

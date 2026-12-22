# PantryPal REST API

Base URL: `http://<host>:8082/api` (8081 is reserved for Jenkins). JSON in, JSON out.

- **Auth:** every endpoint except register and login needs `Authorization: Bearer <token>`.
- **Nulls are omitted** from responses (for example an item with no expiry has no `expiryDate`, `daysUntilExpiry` or `freshnessPercent`).
- **Dates** are ISO `YYYY-MM-DD`; timestamps are ISO-8601.
- Sample values below use today's date, 2026-12-22.

## Endpoint summary

| Method | Path | Purpose | Success |
|---|---|---|---|
| POST | `/auth/register` | Create an account and sign in | 201 |
| POST | `/auth/login` | Sign in | 200 |
| GET | `/auth/me` | Who am I (validates a saved token) | 200 |
| GET | `/pantry` | List pantry items (A to Z) | 200 |
| POST | `/pantry` | Create an item | 201 |
| GET | `/pantry/{id}` | One item | 200 |
| PUT | `/pantry/{id}` | Update details or quantity | 200 |
| DELETE | `/pantry/{id}` | Mark consumed (removes the row, writes a log entry) | 204 |
| GET | `/pantry/expiring?days=7` | Expiring within N days, including expired (N = 0 to 365) | 200 |
| GET | `/pantry/summary` | Dashboard cards + "use soon" list | 200 |
| GET | `/pantry/stats` | Saved-from-waste statistics | 200 |
| GET | `/recipes/suggestions` | Recipes ranked for the current pantry | 200 |
| GET | `/recipes/{slug}` | One ranked recipe | 200 |
| GET | `/shopping-list` | List entries (to-buy first, newest first) | 200 |
| POST | `/shopping-list` | Add an entry | 201 |
| PUT | `/shopping-list/{id}` | Change name, quantity or unit | 200 |
| PATCH | `/shopping-list/{id}/purchased?value=true` | Mark purchased (`false` undoes) | 200 |
| DELETE | `/shopping-list/{id}` | Remove an entry | 204 |

## Errors

All errors share one shape:

```json
{
  "timestamp": "2026-12-22T11:44:25.258",
  "status": 400,
  "message": "Please fix the highlighted fields",
  "fieldErrors": { "name": "Name is required", "quantity": "Quantity must be greater than zero" }
}
```

`fieldErrors` appears only for validation failures (400).

| Status | When |
|---|---|
| 400 | Validation failed, malformed JSON or date, or a bad parameter such as `days=-3` (`"days cannot be negative"`) |
| 401 | Wrong email or password (`"Invalid email or password"`), or a missing, invalid or expired token: `{"status":401,"message":"Please sign in again"}` |
| 404 | Unknown id or recipe slug (`"Pantry item 999 not found"`) |
| 409 | Registering an email that already exists |
| 500 | Unexpected server error (`"Something went wrong on the server"`) |

---

## Auth

### POST /auth/register: 201

```json
// request
{ "name": "Zoya Siddiqui", "email": "zoya2@example.com", "password": "Abcdef12" }
```

Rules: name required (max 60); email valid; password at least 8 characters with a letter and a number.
Emails are stored lower-case.

```json
// response (same shape as login)
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "expiresAt": "2026-12-22T18:51:11.329Z",
  "user": { "id": 4, "name": "Zoya Siddiqui", "email": "zoya2@example.com" }
}
```

Errors: `400` with `fieldErrors`; `409` `{"status":409,"message":"An account with this email already exists"}`.

### POST /auth/login: 200

```json
{ "email": "zoya@pantrypal.demo", "password": "Pantry@123" }
```

Response: same as register. `401` for any wrong email or password (same message for both, so emails cannot be probed).

### GET /auth/me: 200

```json
{ "id": 1, "name": "Zoya Siddiqui", "email": "zoya@pantrypal.demo" }
```

---

## Pantry

### Item object

```json
{
  "id": 1,
  "name": "Full Cream Milk",
  "category": "Dairy",
  "quantity": 1.00,
  "unit": "litre",
  "expiryDate": "2026-12-24",
  "minimumQuantity": 1.00,
  "daysUntilExpiry": 2,
  "expiryStatus": "EXPIRING_SOON",
  "lowStock": true,
  "freshnessPercent": 25
}
```

Computed by the backend:
- `expiryStatus`: `NO_EXPIRY`, `FRESH`, `EXPIRING_SOON` (0 to 7 days left) or `EXPIRED`.
- `daysUntilExpiry`: negative when expired.
- `freshnessPercent`: share of shelf life left (added date to expiry date), 0 to 100.
- `lowStock`: `quantity <= minimumQuantity` (only when a minimum is set).

### POST /pantry: 201 and PUT /pantry/{id}: 200

```json
{
  "name": "Cheddar Cheese",
  "category": "Dairy",
  "quantity": 2,
  "unit": "pack",
  "expiryDate": "2027-01-05",
  "minimumQuantity": 1
}
```

| Field | Rule |
|---|---|
| `name` | required, not blank |
| `quantity` | required, greater than 0 |
| `unit` | required, not blank |
| `expiryDate` | optional; **past dates are allowed** (to demonstrate expired items) |
| `minimumQuantity` | optional, 0 or more |
| `category` | optional (defaults to `Other`) |

Response: the item object. Invalid body, for example `{"name":" ","quantity":0,"unit":""}`:

```json
{
  "status": 400,
  "message": "Please fix the highlighted fields",
  "fieldErrors": {
    "name": "Name is required",
    "unit": "Unit is required",
    "quantity": "Quantity must be greater than zero"
  }
}
```

### DELETE /pantry/{id}: 204

Documented choice: DELETE means **consumed**. The row is removed permanently and a consumption-log entry is written
(`saved` if it was still in date, otherwise wasted). A second call returns `404`.

### GET /pantry/expiring?days=7: 200

Array of item objects, soonest first, **including already-expired items**. `days` must be 0 to 365 (default 7).

### GET /pantry/summary: 200

```json
{
  "totalItems": 40,
  "expiringSoon": 10,
  "expired": 3,
  "lowStock": 5,
  "shoppingListCount": 6,
  "useSoon": [ { "id": 18, "name": "Multigrain Bread", "expiryStatus": "EXPIRED", "...": "item fields" } ]
}
```

`shoppingListCount` is the number of **unpurchased** entries. `useSoon` holds up to 5 items.

### GET /pantry/stats: 200

```json
{ "consumedThisWeek": 10, "savedTotal": 10, "wastedTotal": 2, "savedPercent": 83 }
```

`savedPercent` is 0 when nothing has been logged.

---

## Recipes

### GET /recipes/suggestions: 200

Ranked: fully cookable first, then the most expiring items used, then fewest missing, then quickest.
**Expired pantry items never count as available.**

```json
[
  {
    "slug": "veggie-omelette",
    "title": "Spinach Omelette",
    "blurb": "Fluffy eggs folded around wilted spinach.",
    "minutes": 10,
    "servings": 2,
    "ingredients": [
      { "name": "Eggs",    "available": true,  "expiring": false, "expired": false, "pantryItemId": 3 },
      { "name": "Spinach", "available": true,  "expiring": true,  "expired": false, "pantryItemId": 8 },
      { "name": "Bread",   "available": false, "expiring": false, "expired": true }
    ],
    "steps": [
      "Whisk 3 eggs with a splash of milk and a pinch of salt.",
      "Wilt the spinach in a hot pan for one minute."
    ],
    "missingCount": 0,
    "usesExpiring": 1,
    "canCook": true
  }
]
```

- `available`: a usable (non-expired) match exists in the pantry; `pantryItemId` points at it.
- `expiring`: that match expires within 7 days (cooking this rescues food).
- `expired`: only an expired match exists (it is **not** offered as usable).
- `missingCount` counts ingredients that are not available; `canCook` is true when it is 0.

### GET /recipes/{slug}: 200

One suggestion object, or `404` for an unknown slug.

---

## Shopping list

### Entry object

```json
{ "id": 1, "name": "Bananas", "quantity": 6.00, "unit": "pcs", "purchased": false }
```

### POST /shopping-list: 201 and PUT /shopping-list/{id}: 200

```json
{ "name": "Bananas", "quantity": 6, "unit": "pcs" }
```

Rules: `name` required, `quantity` greater than 0, `unit` required. Response: the entry object.

### PATCH /shopping-list/{id}/purchased?value=true: 200

Marks purchased and persists it; `value=false` undoes a tick. Response: the entry object. Unknown id returns `404`.

### DELETE /shopping-list/{id}: 204

---

## Try it with curl

```bash
# sign in and capture the token
TOKEN=$(curl -s -X POST http://localhost:8082/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"zoya@pantrypal.demo","password":"Pantry@123"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0)).token)")

curl -s http://localhost:8082/api/pantry/summary -H "Authorization: Bearer $TOKEN"
curl -s "http://localhost:8082/api/pantry/expiring?days=3" -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:8082/api/recipes/suggestions -H "Authorization: Bearer $TOKEN"
```

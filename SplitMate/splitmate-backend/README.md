# SplitMate backend (Spring Boot)

REST API for the SplitMate app. Java 17, Spring Boot, Spring Data JPA,
Bean Validation, Spring Security with JWT, MySQL.

## Setup

1. MySQL running on `localhost:3306`, user `root`. The database `splitmate` and
   its tables are created on first start.
2. Set two environment variables (PowerShell), then open a new terminal:

```powershell
[Environment]::SetEnvironmentVariable("DB_PASSWORD", "<your MySQL password>", "User")
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
[Environment]::SetEnvironmentVariable("SPLITMATE_JWT_SECRET", [Convert]::ToBase64String($b), "User")
```

3. Run:

```powershell
.\mvnw.cmd spring-boot:run
```

- API: `http://localhost:8085/api` (from the Android emulator `http://10.0.2.2:8085/api`)
- Swagger: `http://localhost:8085/swagger-ui/index.html`
- CORS allows web pages served from `localhost`.

## Demo data

One group, "Flat 12", with four people (see `DataSeeder`), created when the
database is empty. Demo password for all: `Password@123`, stored as a BCrypt
hash. Anyone else signs up in the app and creates or joins a group.

**Upgrading an older database:** on start-up, people from the old
`group_member` table are copied into `app_user` and `group_membership`, keeping
their ids, so existing expenses, shares and logins still work. Groups from
before join codes get a code. The old table is left in place, unused.

## Endpoints

All except `/api/auth/**` need the header `Authorization: Bearer <token>`.
The brief's `demo` in the path is replaced by the group id.

| Method | Path | Success |
|---|---|---|
| POST | `/api/auth/register` | 201 |
| POST | `/api/auth/login` | 200 |
| GET | `/api/groups` (the caller's groups) | 200 |
| POST | `/api/groups` (create) | 201 |
| POST | `/api/groups/join` (with a code) | 200 |
| GET | `/api/groups/{groupId}` | 200 |
| GET | `/api/groups/{groupId}/members` | 200 |
| POST | `/api/groups/{groupId}/members` (add by email) | 201 |
| GET | `/api/groups/{groupId}/expenses` | 200 |
| POST | `/api/groups/{groupId}/expenses` | 201 |
| GET | `/api/groups/{groupId}/balances` | 200 |
| GET | `/api/groups/{groupId}/debts` (who pays whom) | 200 |
| GET | `/api/groups/{groupId}/analytics` | 200 |
| POST | `/api/groups/{groupId}/settle` | 201 |
| GET | `/api/expenses/{id}` | 200 |
| PUT | `/api/expenses/{id}` (edit) | 200 |
| DELETE | `/api/expenses/{id}` | 204 |

`settle` records that the logged-in member has paid what they owe. The body is
optional: `{"amount": 100}` pays part of the debt, no body pays all of it. No
money moves. It returns the payments, each marked `"settlement": true`.

Errors: 400 invalid input, 401 no or bad token, 403 not your group, 404 not
found, 409 already exists. Body: `{"error": "message"}` (a 401 for a missing
token has no body).

### Sign up

```json
{ "name": "Asha Rao", "email": "asha@example.com", "password": "Strong@123" }
```
The password needs at least 8 characters with an uppercase letter, a lowercase
letter, a number and a special character (`@StrongPassword`). The reply is the
same as for login, so the person is signed in straight away.

### Add someone to a group

```json
{ "email": "rahul.bhat@example.com" }
```
Any member of the group may add a person who already has an account. Errors: 404 no
account has that email, 409 already in the group, 403 the caller is not in the group.
The other way in is the group code (below).

### Create and join a group

```json
{ "name": "Goa Trip" }
```
```json
{ "id": 2, "name": "Goa Trip", "joinCode": "K7M2QX", "memberCount": 1 }
```
Others join with `POST /api/groups/join` and `{ "code": "K7M2QX" }`.

### Login

```json
{ "email": "member@example.com", "password": "Password@123" }
```
```json
{ "token": "eyJ...", "memberId": 1, "name": "Asha", "email": "asha@example.com" }
```

### Create an expense

Every expense has a `category` (`FOOD`, `GROCERIES`, `RENT`, `TRAVEL`, `BILLS`,
`SHOPPING`, `ENTERTAINMENT` or `OTHER`; left out means `OTHER`). An equal split needs
only who takes part:

```json
{ "description": "Groceries", "amount": 300, "paidByMemberId": 1,
  "expenseDate": "2026-12-16", "participantIds": [1, 2, 3] }
```
The app offers Equal and Amounts (EXACT); the API also accepts PERCENT and SHARES.
To divide it unequally, send `splitType` and `splits` instead of `participantIds`.
`splitType` is `EQUAL` (the default), `EXACT`, `PERCENT` or `SHARES`:

```json
{ "description": "Rent", "amount": 100, "paidByMemberId": 1,
  "expenseDate": "2026-12-16", "splitType": "PERCENT",
  "splits": [ { "memberId": 1, "value": 60 }, { "memberId": 2, "value": 40 } ] }
```

| splitType | `value` is | Must |
|---|---|---|
| `EXACT` | an amount | add up to the total |
| `PERCENT` | a percentage | add up to 100 |
| `SHARES` | a number of shares (2, 1, 1) | be above zero |

`PUT /api/expenses/{id}` takes the same body and replaces the description, amount,
date and split. The payer cannot be changed. Only the payer may edit, not after
someone has paid it back (409), and a payment record cannot be edited.

Response (also the shape of `GET /api/expenses/{id}`):
```json
{ "id": 1, "description": "Groceries", "amount": 300.00,
  "paidByMemberId": 1, "paidByName": "Asha", "expenseDate": "2026-12-16",
  "shares": [ { "memberId": 1, "memberName": "Asha", "shareAmount": 100.00 } ],
  "settlement": false, "splitType": "EQUAL", "edited": false, "category": "FOOD" }
```

### Who pays whom (`/debts`)

The fewest payments that settle the group (`DebtCalculator`): a chain such as
A owes B and B owes C becomes one payment, A pays C. At most n - 1 payments for n
people.

```json
[ { "fromMemberId": 2, "fromName": "Rahul Bhat", "toMemberId": 1,
    "toName": "Mohit Bali", "amount": 250.00 } ]
```
`settle` pays the person logged in along **their own entries** in this list, so the
list and the Pay button always agree.

### Chart figures (`/analytics`)

One reply feeds all the charts. `paid` and `used` are the group view, per person.
`myShare` and `myPaid` are about **the logged-in person**, one slice per expense
(the five biggest, then "Others"), so each member sees their own.

```json
{ "total": 400.00,
  "paid": [ { "memberId": 1, "memberName": "Asha", "amount": 300.00, "percent": 75.0 } ],
  "used": [ { "memberId": 2, "memberName": "Bilal", "amount": 133.34, "percent": 33.3 } ],
  "myShareTotal": 133.34,
  "myShare": [ { "expenseId": 5, "description": "Dinner", "amount": 83.34, "percent": 62.5 } ],
  "myPaidTotal": 300.00,
  "myPaid": [ { "expenseId": 5, "description": "Dinner", "amount": 300.00, "percent": 100.0 } ],
  "byCategory": [ { "category": "FOOD", "amount": 300.00, "percent": 100.0 } ],
  "myByCategory": [ { "category": "FOOD", "amount": 100.00, "percent": 100.0 } ] }
```
Payments between members are not counted as spending.

### Members and balances

```json
[ { "id": 1, "name": "Asha", "email": "asha@example.com" } ]
```
```json
[ { "memberId": 1, "memberName": "Asha", "totalPaid": 300.00,
    "totalShare": 100.00, "paidBack": 0, "received": 0, "balance": 200.00 } ]
```

## Rules

- Description required; amount above zero with at most two decimals.
- Payer and participants must belong to the group; at least two participants.
- Every split is worked out in whole paise (`SplitCalculator`), so shares always
  add up to the total: 100 among 3 is 33.34, 33.33, 33.33. Leftover paise go to
  the largest fractions. Amounts must add up to the total, percentages to 100,
  and nobody may get less than a paisa.
- Expense and shares are saved and deleted in one transaction.
- Balance = paid - own shares + paid back - received.
- Only the payer can edit or delete an expense, and not after it has been paid
  back. Editing replaces the shares, so balances follow by themselves.
- Amounts too small to give everyone a paisa, and future dates, are refused.
- A person can be in many groups, and reaches only those (403 otherwise).
- A group code is 6 characters; joining twice is refused (409).
- A payment cannot be more than what is owed, and needs at most two decimals.
- Sign-up refuses a taken email (409) and a weak password (400).

## Tables

| Table | Columns |
|---|---|
| `app_user` | id, name, email (unique), password_hash |
| `expense_group` | id, name, join_code (unique), created_by |
| `group_membership` | id, group_id, member_id (a pair is unique) |
| `expense` | id, group_id, description, amount, paid_by_member_id, expense_date, created_at, settlement, split_type, category, updated_at |
| `expense_share` | id, expense_id, member_id, share_amount |

```mermaid
erDiagram
    app_user      ||--o{ group_membership : "joins"
    expense_group ||--o{ group_membership : "has"
    expense_group ||--o{ expense : has
    app_user      ||--o{ expense : pays
    expense       ||--o{ expense_share : "split into"
    app_user      ||--o{ expense_share : owes
```

The links are stored as id columns; there are no foreign key constraints.

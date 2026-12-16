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

One group, "Flat 12", with four members (see `DataSeeder`). Demo password for
all: `Password@123`, stored as a BCrypt hash.

## Endpoints

All except login need the header `Authorization: Bearer <token>`.
The brief's `demo` in the path is replaced by the group id (1).

| Method | Path | Success |
|---|---|---|
| POST | `/api/auth/login` | 200 |
| GET | `/api/groups/{groupId}` | 200 |
| GET | `/api/groups/{groupId}/members` | 200 |
| GET | `/api/groups/{groupId}/expenses` | 200 |
| POST | `/api/groups/{groupId}/expenses` | 201 |
| GET | `/api/groups/{groupId}/balances` | 200 |
| GET | `/api/expenses/{id}` | 200 |
| DELETE | `/api/expenses/{id}` | 204 |
| POST | `/api/groups/{groupId}/settle` | 201 |

`settle` (no body) records that the logged-in member has paid what they owe.
No money moves. It returns the payments, each marked `"settlement": true`.

Errors: 400 invalid input, 401 no or bad token, 404 not found. Body:
`{"error": "message"}` (a 401 for a missing token has no body).

### Login

```json
{ "email": "member@example.com", "password": "Password@123" }
```
```json
{ "token": "eyJ...", "memberId": 1, "name": "Asha", "groupId": 1 }
```

### Create an expense

```json
{ "description": "Groceries", "amount": 300, "paidByMemberId": 1,
  "expenseDate": "2026-12-16", "participantIds": [1, 2, 3] }
```
Response (also the shape of `GET /api/expenses/{id}`):
```json
{ "id": 1, "description": "Groceries", "amount": 300.00,
  "paidByMemberId": 1, "paidByName": "Asha", "expenseDate": "2026-12-16",
  "shares": [ { "memberId": 1, "memberName": "Asha", "shareAmount": 100.00 } ] }
```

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
- Equal split in whole paise, so shares add up to the total (100 among 3 is
  33.34, 33.33, 33.33).
- Expense and shares are saved and deleted in one transaction.
- Balance = paid - own shares + paid back - received.
- Only the payer can delete an expense, and not after it has been paid back.
- Amounts too small to give everyone a paisa, and future dates, are refused.
- Members can reach only their own group (403).

## Tables

| Table | Columns |
|---|---|
| `expense_group` | id, name |
| `group_member` | id, name, email, group_id, password_hash |
| `expense` | id, group_id, description, amount, paid_by_member_id, expense_date, created_at, settlement |
| `expense_share` | id, expense_id, member_id, share_amount |

```mermaid
erDiagram
    expense_group ||--o{ group_member : has
    expense_group ||--o{ expense : has
    group_member  ||--o{ expense : pays
    expense       ||--o{ expense_share : "split into"
    group_member  ||--o{ expense_share : owes
```

The links are stored as id columns; there are no foreign key constraints.


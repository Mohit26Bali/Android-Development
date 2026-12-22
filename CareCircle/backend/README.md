# CareCircle Backend

Spring Boot REST API. Java 17, Spring Boot 3.5.6, Spring Data JPA, Bean Validation, Spring Security with JWT
(OAuth2 resource server, HS256), MySQL 8.4.

## Requirements

- JDK 17 or newer (the build targets Java 17), Maven 3.9+
- MySQL 8 on `localhost:3306`

## Configuration (secrets are NOT in git)

The committed `src/main/resources/application.properties` contains no passwords. Put them in a git-ignored file:

1. Copy `config/application.properties.example` to `config/application.properties`.
2. Fill in your MySQL password and a JWT secret (Base64 of at least 32 random bytes):
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
   ```
3. **Start the app from the `backend` folder**: Spring Boot loads `./config/application.properties` automatically.

(Alternatively set the environment variables `DB_PASSWORD` and `CARECIRCLE_JWT_SECRET`.)

| Setting | Value |
|---|---|
| Port | `8087` (8081 Jenkins, 8082 PantryPal, 8083 Expo, 8084 QueueEase, 8085 SplitMate, 8086 FixIt) |
| Bind address | `0.0.0.0` (so a phone on the same Wi-Fi can connect) |
| Database | `carecircle`, created automatically |
| Schema | created/updated by Hibernate (`ddl-auto=update`) |
| Token lifetime | 12 hours |
| Household name | `app.household-name` (default "The Kulkarni Nest") |

## Run

```bash
cd backend
mvn package
java -jar target/carecircle-backend-1.0.0.jar
```

> If `mvn package` cannot rename the jar, the backend is still running and holding it open. Stop it first.

On first start (empty database) it seeds 4 members (every PIN is `1234`), 14 open tasks and 13 completed ones, relative to today.
Wait a couple of seconds after the first start before the first login (the seeder runs just after the server opens). To reset, drop the
`carecircle` database and start again.

## Phone access over Wi-Fi

Same Wi-Fi network (not a guest network with client isolation). Allow the port in Windows Firewall (run as administrator):

```powershell
New-NetFirewallRule -DisplayName "CareCircle API 8087" -Direction Inbound -Protocol TCP -LocalPort 8087 -Action Allow -Profile Private
```

The network must be marked **Private**. Enter `http://<PC-IP>:8087` in the app (`ipconfig` shows the IPv4 address).

## Package layout

```
com.carecircle
├── controller   AuthController, HouseholdController, TaskController
├── service      AuthService (PIN login + lockout), MemberService (stats, ranks, streaks), TaskService (all task rules)
├── repository   Spring Data JPA interfaces
├── entity       HouseholdMember, Task, TaskActivity, Priority, Status, Recurrence
├── dto          request/response records
├── exception    NotFound / Conflict / Unauthorized / Forbidden / BadRequest / TooManyRequests / ValidationFailed + GlobalExceptionHandler
└── config       SecurityConfig, JwtConfig, DataSeeder
```

## Database

```
household_member  id PK | name | role_label | adult | avatar_emoji | color (#RRGGBB) | pin_hash (BCrypt) | created_at
task              id PK | title | description | category | assignee_id FK | created_by_id FK | due_date | priority LOW/MEDIUM/HIGH
                  | status OPEN/COMPLETED | recurrence NONE/DAILY/WEEKLY | rotate | points | created_at | completed_at
                  | completed_by_id FK NULL | next_task_id NULL | version (optimistic lock)
task_activity     id PK | task_id FK | action CREATED/COMPLETED/REOPENED/REASSIGNED/RECURRED | note | actor_name | created_at
```

`task_activity` is append-only. There is a single household, so there is no household table.

## Business rules

| Rule | Where |
|---|---|
| Title and assignee mandatory; category and priority validated; due date required and must parse (past dates allowed) | `TaskRequest` |
| The assignee must exist: 400 with `fieldErrors.assigneeId` | `TaskService.create` |
| New tasks are **always `OPEN`**; a supplied `status` other than `OPEN` is rejected with a field error | `TaskRequest`, `TaskService.create` |
| Rotation requires a repeating task (400 otherwise) | `TaskService.create` |
| **Kids can only create tasks for themselves** (403); adults can assign to anyone | `TaskService.create` |
| **Only the assignee or an adult can complete or reopen** (403); only adults can reassign; only the creator or an adult can delete | `TaskService` |
| Completing sets `COMPLETED`, `completedAt`, `completedBy` and **points** = priority (5 / 10 / 20) + 5 if done on or before the due date | `TaskService.complete` |
| **Completion is idempotent**: an already-completed task returns 200, changes nothing, awards 0 | `TaskService.complete` |
| **Overdue** = `OPEN` and `dueDate` before today, plain date comparison in the server's local time zone | `TaskResponse`, `TaskService` |
| Reopening removes the points; reopening an `OPEN` task is a no-op; reopening is refused (409) once the next occurrence exists | `TaskService.reopen` |
| **Recurrence**: completing a DAILY/WEEKLY task creates the next one, due from `max(old due, today) + 1 or 7 days`; with `rotate` it goes to the next member in household order, wrapping around | `TaskService.spawnNext` |
| Completed tasks cannot be reassigned (409) | `TaskService.assign` |
| The response carries the caller's permissions (`canComplete`, `canReopen`, `canReassign`, `canDelete`) so the app never guesses | `TaskResponse` |
| Points this week = rolling last 7 days; **streak** = consecutive days with a completion, counted from today or yesterday | `MemberService` |
| **PIN lockout**: 5 wrong PINs lock the member for 2 minutes (429); a success resets the counter | `AuthService.login` |
| Two people changing the same task at once: `@Version` optimistic lock, the slower one gets 409 | `Task`, `GlobalExceptionHandler` |

## Security

Stateless JWT. Only `GET /api/auth/profiles` (the picker needs names and avatars before sign-in) and `POST /api/auth/login` are public;
everything else under `/api` needs `Authorization: Bearer <token>` and returns JSON `401` otherwise. The token holds only the member id:
**adult/kid permissions are re-read from the database on every request**. PINs are BCrypt-hashed and never returned. Secrets stay out of git.
CORS is wide open and traffic is plain HTTP, so this is for development only.

See [../docs/API.md](../docs/API.md) for every endpoint with sample JSON.

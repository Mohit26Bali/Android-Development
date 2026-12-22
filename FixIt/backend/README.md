# FixIt Backend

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

(Alternatively set the environment variables `DB_PASSWORD` and `FIXIT_JWT_SECRET`.)

| Setting | Value |
|---|---|
| Port | `8086` (8081 Jenkins, 8082 PantryPal, 8083 Expo, 8084 QueueEase, 8085 SplitMate) |
| Bind address | `0.0.0.0` (so a phone on the same Wi-Fi can connect) |
| Database | `fixit`, created automatically |
| Schema | created/updated by Hibernate (`ddl-auto=update`) |
| Token lifetime | 12 hours |

## Run

```bash
cd backend
mvn package
java -jar target/fixit-backend-1.0.0.jar
```

> If `mvn package` cannot rename the jar, the backend is still running and holding it open. Stop it first.

On first start (empty database) it seeds 4 accounts and 13 requests with histories, relative to now. Wait a couple of seconds after the
first start before the first login (the seeder runs just after the server opens). To reset, drop the `fixit` database and start again.

## Phone access over Wi-Fi

Same Wi-Fi network (not a guest network with client isolation). Allow the port in Windows Firewall (run as administrator):

```powershell
New-NetFirewallRule -DisplayName "FixIt API 8086" -Direction Inbound -Protocol TCP -LocalPort 8086 -Action Allow -Profile Private
```

The network must be marked **Private**. Enter `http://<PC-IP>:8086` in the app (`ipconfig` shows the IPv4 address).

## Package layout

```
com.fixit
├── controller   AuthController, RequestController
├── service      AuthService, RequestService, Caller
├── repository   Spring Data JPA interfaces
├── entity       AppUser, MaintenanceRequest, StatusHistory, Role, Status, Priority
├── dto          request/response records
├── exception    NotFound / Conflict / Unauthorized / Forbidden / BadRequest + GlobalExceptionHandler
└── config       SecurityConfig, JwtConfig, DataSeeder
```

## Database

```
app_user             id PK | name | email UNIQUE | flat | roles ("RESIDENT,TECHNICIAN") | password_hash (BCrypt) | created_at
maintenance_request  id PK | title | description | category | location | priority LOW/MEDIUM/HIGH
                     | status OPEN/IN_PROGRESS/ON_HOLD/RESOLVED | created_at | updated_at | resolved_at
                     | preferred_visit_date | resident_id FK | version (optimistic lock)
status_history       id PK | request_id FK | old_status NULL | new_status | note | changed_at | changed_by_name | changed_by_role
```

`status_history` is append-only. The creation row has no `old_status`.

## Business rules

| Rule | Where |
|---|---|
| Title, description, category, location, priority are mandatory; priority is `LOW`/`MEDIUM`/`HIGH`; category must be a known one | `CreateRequest` |
| New requests are **always `OPEN`**; a supplied `status` other than `OPEN` is rejected with a field error | `CreateRequest`, `RequestService.create` |
| Preferred visit date, when given, cannot be in the past | `CreateRequest` |
| **State machine**: `OPEN` to `IN_PROGRESS`/`ON_HOLD`; `IN_PROGRESS` to `ON_HOLD`/`RESOLVED`; `ON_HOLD` to `IN_PROGRESS`; `RESOLVED` final. Illegal or same-status moves return 400 with the allowed moves | `Status`, `RequestService.updateStatus` |
| The API returns `allowedNextStatuses` so clients never duplicate the rules | `RequestResponse` |
| Every status change (and creation) writes a history row with who, when and the note | `RequestService` |
| `RESOLVED` stamps `resolvedAt` | `RequestService.updateStatus` |
| **SLA**: `slaDueAt = createdAt + 24 h / 72 h / 7 days` for HIGH / MEDIUM / LOW; `slaBreached` = unresolved past due, or resolved after it | `Priority`, `RequestResponse` |
| Only technicians can change status (403); only residents can report (403) | `RequestService` |
| Residents see only their own requests; another resident's id is **404**, never 403 | `RequestService.visible` |
| Concurrent updates: `@Version` optimistic lock, the slower writer gets **409** | `MaintenanceRequest`, `GlobalExceptionHandler` |
| Role switch only to a role the account holds (403 otherwise); the token's `role` claim drives all authorization | `AuthService.switchRole` |
| Email is stored lower-case and unique; passwords need 8+ characters with a letter and a number | `AuthService`, `RegisterRequest` |
| Login failure never reveals whether the email exists | `AuthService.login` |

## Security

Stateless JWT. Only `POST /api/auth/login` and `/register` are public; everything else under `/api` needs
`Authorization: Bearer <token>` and returns JSON `401` otherwise. The token carries the **active role**. Authorization is decided in the
service layer from the verified token, never from anything the client sends. Passwords are BCrypt-hashed. Secrets stay out of git.
CORS is wide open and traffic is plain HTTP, so this is for development only.

See [../docs/API.md](../docs/API.md) for every endpoint with sample JSON.

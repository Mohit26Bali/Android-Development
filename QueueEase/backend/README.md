# QueueEase Backend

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

(Alternatively set the environment variables `DB_PASSWORD` and `QUEUEEASE_JWT_SECRET`.)

| Setting | Value |
|---|---|
| Port | `8084` (8081 Jenkins, 8082 PantryPal, 8083 Expo dev server, 8085 SplitMate) |
| Bind address | `0.0.0.0` (so a phone on the same Wi-Fi can connect) |
| Database | `queueease`, created automatically |
| Schema | created/updated by Hibernate (`ddl-auto=update`) |
| Token lifetime | 12 hours |

## Run

```bash
cd backend
mvn package
java -jar target/queueease-backend-1.0.0.jar
```

> If `mvn package` says it cannot rename the jar, the backend is still running and holding it open. Stop it first.

On first start (empty database) it seeds, relative to today:

- 10 providers, a rolling window of slots (3 days back, 7 ahead; a nightly job at 00:10 keeps extending it)
- ~35% of future slots pre-booked by a hidden "Other customers" account
- 3 demo users (password `Queue@123`, mobiles 9811100001 to 9811100003) and Rohan's upcoming / past / cancelled bookings
- a live walk-in queue for every provider

Wait a couple of seconds after the first start before the first login (the seeder runs just after the server opens).
To reset, drop the `queueease` database and start again.

## Phone access over Wi-Fi

Same Wi-Fi network (not a guest network with client isolation), the Windows Firewall must allow the port (run as administrator):

```powershell
New-NetFirewallRule -DisplayName "QueueEase API 8084" -Direction Inbound -Protocol TCP -LocalPort 8084 -Action Allow -Profile Private
```

The network must be marked **Private**. Enter `http://<PC-IP>:8084` in the app (`ipconfig` shows the IPv4 address).

## Package layout

```
com.queueease
├── controller   AuthController, ProviderController (providers, slots, queue, tokens), BookingController
├── service      AuthService, ProviderService, BookingService, QueueService, SlotGenerator
├── repository   Spring Data JPA interfaces
├── entity       AppUser, ServiceProvider, ServiceSlot, Booking, QueueState, QueueToken
├── dto          request/response records
├── exception    NotFound / Conflict / Unauthorized / Forbidden / BadRequest + GlobalExceptionHandler
└── config       SecurityConfig, JwtConfig, DataSeeder
```

## Database

```
app_user        id PK | name | mobile UNIQUE(10) | password_hash (BCrypt) | created_at
service_provider id PK | name | category | description | area | address | rating | review_count | fee
                 | duration_minutes | per_customer_minutes | open_hour | close_hour | active | image_slug
service_slot    id PK | provider_id FK | start_time | end_time | status AVAILABLE/BOOKED   UNIQUE(provider_id, start_time)
booking         id PK | reference UNIQUE | provider_id FK | slot_id FK | active_slot_id UNIQUE NULL | user_id FK
                | customer_name | mobile | note | status BOOKED/CANCELLED | created_at | cancelled_at
queue_state     id PK | provider_id | queue_date | now_serving | last_issued          UNIQUE(provider_id, queue_date)
queue_token     id PK | provider_id FK | queue_date | token_number | user_id FK | status ACTIVE/CANCELLED | issued_at
                                                                                      UNIQUE(provider_id, queue_date, token_number)
```

## Business rules

| Rule | Where |
|---|---|
| Name and mobile are mandatory; mobile must be a valid 10-digit Indian number (`^[6-9][0-9]{9}$`) | `BookingRequest`, `RegisterRequest` |
| The booking slot must belong to the chosen provider (400) and start in the future (400) | `BookingService.create` |
| **A slot has only one active booking.** The slot row is locked (`SELECT ... FOR UPDATE`) and checked `AVAILABLE`; a loser gets **409** | `BookingService.create`, `ServiceSlotRepository.findByIdForUpdate` |
| Database safety net: `booking.active_slot_id` is UNIQUE and is set only while `BOOKED` (NULL once cancelled, so the slot can be rebooked) | `Booking`, `GlobalExceptionHandler` (409) |
| Booking references are `QE-` + 6 characters from an alphabet without 0/O/1/I, unique | `BookingService.newReference` |
| Only a `BOOKED` appointment that has not started can be cancelled; cancelling frees the slot; a repeat cancel is **409** | `BookingService.cancel` |
| Another customer's booking is reported as **404** (not 403) so ids cannot be probed; `?mobile=` must be your own number (403) | `BookingService` |
| Browsing slots: today to today+13 days only (400 otherwise); each slot reports `AVAILABLE`, `BOOKED` or `PASSED` | `ProviderService.slots` |
| Walk-in token numbers are issued under a row lock, so two people never get the same number | `QueueService.take` |
| One live token per customer per provider per day (409); a token already called cannot be cancelled (409) | `QueueService` |
| Queue position: `ahead = token - nowServing - 1`; state is `WAITING`, `YOUR_TURN`, `DONE` or `CANCELLED` (computed server-side) | `TokenResponse` |
| Demo simulator: every 40 s the counter calls the next person and a walk-in may join | `QueueService.simulate` |
| Login failure never reveals whether a mobile number is registered | `AuthService.login` |

## Security

Stateless JWT. Only `POST /api/auth/login` and `/register` are public; everything else under `/api` needs
`Authorization: Bearer <token>` and returns JSON `401` otherwise. Passwords are BCrypt-hashed. Secrets stay out of git.
CORS is wide open and traffic is plain HTTP, so this is for development only.

See [../docs/API.md](../docs/API.md) for every endpoint with sample JSON.

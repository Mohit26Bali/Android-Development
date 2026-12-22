# PantryPal Backend

Spring Boot REST API for PantryPal. Java 17, Spring Boot 3.5.6, Spring Data JPA, Bean Validation,
Spring Security with JWT (OAuth2 resource server, HS256), MySQL 8.4.

## Requirements

- JDK 17 or newer (the build targets Java 17)
- Maven 3.9+
- MySQL 8 running on `localhost:3306`

## Configuration (secrets are NOT in git)

The committed `src/main/resources/application.properties` has **no passwords**. Provide them in a git-ignored file:

1. Copy `config/application.properties.example` to `config/application.properties`.
2. Fill in:
   ```properties
   spring.datasource.password=YOUR_MYSQL_ROOT_PASSWORD
   app.jwt.secret=BASE64_OF_AT_LEAST_32_RANDOM_BYTES
   ```
   Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`
3. **Start the app from the `backend` folder.** Spring Boot automatically loads `./config/application.properties`
   and it overrides the defaults.

Alternatively set the environment variables `DB_PASSWORD` and `PANTRYPAL_JWT_SECRET`.
The app refuses to start without a JWT secret of at least 32 bytes.

| Setting | Value |
|---|---|
| Port | `8082` (8081 is reserved for Jenkins) |
| Bind address | `0.0.0.0` (so a phone on the same Wi-Fi can connect) |
| Database | `pantrypal` on MySQL, created automatically (`createDatabaseIfNotExist=true`) |
| DB user | `root` |
| Schema | created/updated by Hibernate (`ddl-auto=update`) |
| Token lifetime | 12 hours (`app.jwt.expiration-hours`) |

## Run

```bash
cd backend
mvn package            # add -DskipTests to skip tests (there are none yet)
java -jar target/pantrypal-backend-1.0.0.jar
```

On the first start the database is seeded (only when empty):

- 3 demo users (password `Pantry@123`): `zoya@`, `kabir@`, `tanvi@` + `pantrypal.demo`
- 40 pantry items spanning every category and expiry state (dates relative to today)
- 8 shopping-list entries, 12 consumption-log rows

> The seeder runs just after the web server opens. On the very first boot, wait a couple of seconds before the first
> login so the demo users exist.

To reset to a clean demo state, drop the `pantrypal` database and start again.

## Phone access over Wi-Fi

The phone must reach the PC on port 8082.

- Same Wi-Fi network (a guest network with client isolation will block this; use a phone hotspot instead).
- Windows Firewall rule (run in an **administrator** PowerShell):
  ```powershell
  New-NetFirewallRule -DisplayName "PantryPal API 8082" -Direction Inbound -Protocol TCP -LocalPort 8082 -Action Allow -Profile Private
  ```
  The Wi-Fi network must be marked **Private** (`Set-NetConnectionProfile -Name "<network>" -NetworkCategory Private`).
- Find your PC's IP with `ipconfig` (IPv4 Address) and enter `http://<ip>:8082` in the app.

## Package layout

```
com.pantrypal
├── controller   REST routes: Auth, Pantry, Shopping, Recipe
├── service      business rules: AuthService, PantryService, ShoppingService, RecipeService
├── repository   Spring Data JPA interfaces
├── entity       AppUser, PantryItem, ShoppingItem, ConsumptionLog
├── dto          request/response records (entities are never exposed directly)
├── exception    NotFound / Conflict / Unauthorized + GlobalExceptionHandler
└── config       SecurityConfig, JwtConfig, DataSeeder
```

## Database

```
app_user         id PK | name | email UNIQUE | password_hash (BCrypt) | created_at
pantry_item      id PK | name | category | quantity DECIMAL(10,2) | unit | expiry_date NULL
                 | minimum_quantity DECIMAL(10,2) NULL | created_at
shopping_item    id PK | name | quantity DECIMAL(10,2) | unit | purchased BOOL | created_at
consumption_log  id PK | item_name | category | saved BOOL | consumed_at
```

There are no foreign keys. Everyone shares one demo household, so the pantry and shopping tables are not
per-user. `consumption_log` is an append-only history written when a pantry item is removed.

## Business rules

| Rule | Where |
|---|---|
| Name is required and not blank; unit is required | `PantryItemRequest`, `ShoppingItemRequest` |
| Quantity must be greater than zero; minimum quantity cannot be negative | same |
| Expiry dates in the past are allowed (so expired items can be demonstrated) | `PantryItemRequest` |
| Expiry status: `NO_EXPIRY`, `FRESH`, `EXPIRING_SOON` (0 to 7 days), `EXPIRED` (past) | `PantryItemResponse` |
| `freshnessPercent` = days left ÷ shelf life (added date → expiry date), clamped to 0–100 | `PantryItemResponse` |
| Low stock = quantity ≤ minimum quantity (only when a minimum is set) | `PantryItemResponse` |
| `/expiring?days=N` returns items expiring within N days **including already expired**; N must be 0–365 | `PantryController` |
| `DELETE /api/pantry/{id}` means **consumed**: the row is removed permanently and a `consumption_log` row is written (saved if still in date, wasted if expired) | `PantryService.delete` |
| Purchased status persists; `PATCH …/purchased?value=false` undoes a tick | `ShoppingService` |
| Recipes: expired items are never available; ranking = cookable first, then most expiring items used, then fewest missing, then quickest | `RecipeService` |
| Unknown ids return 404; invalid input returns 400 with per-field messages | `GlobalExceptionHandler` |
| Email is stored lower-case and unique (409 on duplicate); passwords need 8+ characters with a letter and a number | `AuthService`, `RegisterRequest` |
| Login failure never reveals whether the email exists (same 401 message) | `AuthService.login` |

## Security

- Stateless JWT. Only `POST /api/auth/login` and `POST /api/auth/register` are public; every other `/api/**` route needs
  `Authorization: Bearer <token>`. Missing/invalid/expired tokens return JSON `401`.
- Passwords are hashed with BCrypt and never returned.
- The JWT secret and DB password are kept out of git (`config/application.properties` is ignored).
- CORS is wide open for development, and traffic is plain HTTP. Not production-ready.

See [../docs/API.md](../docs/API.md) for every endpoint with sample JSON.

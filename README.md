# Android Development

Mobile applications built with **Flutter**, each with its own **Spring Boot**
REST API and **MySQL** database.

## Projects

| Project | What it is | Backend port |
| --- | --- | --- |
| [Avenir Bank](#avenir-bank) | Mobile banking: accounts, fund transfers, transaction history | `9090` |
| [QuickCart](#quickcart) | Shopping: products, cart, orders, analytics, push notifications (Flutter and React Native apps) | `8080` |

---

## Avenir Bank

A simplified mobile banking app, with the tagline *Tomorrow Made Yours*.

### Features

#### Customer

- Log in and log out with JWT authentication
- View accounts, balances, account details and the total balance
- Open a new savings or current account
- Transfer money between accounts, with confirmation
- View transaction history with debit and credit

#### Admin (read only)

- View customers, accounts and transactions

### Tech stack

| Part | Used |
| --- | --- |
| App | Flutter, Dart, Provider, `http`, `flutter_secure_storage` |
| Backend | Java 17, Spring Boot 4.2, Spring Security, Spring Data JPA |
| Database | MySQL |
| API docs | Swagger (springdoc-openapi) |

### Architecture

```text
App:      Screen → ViewModel → Service → Repository → ApiClient
Backend:  Security → Controller → Service → Repository → MySQL
```

Folders:

```text
Avenir-Tomorrow Made Yours/avenir/
├── app/lib/
│   ├── screens/  viewmodels/  services/  repositories/
│   └── data/     models/      utils/
├── backend/src/main/java/com/avenir/
│   ├── config/   controller/  service/   repository/
│   └── entity/   dto/         security/  exception/
└── logo/
```

### Fund transfer rules

- The source account must belong to the logged-in customer.
- Source and destination must be different, and both active.
- The amount must be positive and no more than the balance.
- Debit, credit and the transaction record are saved in one database
  transaction, and both accounts are locked while it runs.

### API

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/login` | Public |
| GET | `/api/accounts` | Customer |
| POST | `/api/accounts` | Customer |
| GET | `/api/accounts/{id}` | Customer |
| GET | `/api/accounts/{id}/balance` | Customer |
| POST | `/api/transfers` | Customer |
| GET | `/api/accounts/{id}/transactions` | Customer |
| GET | `/api/admin/customers` | Admin |
| GET | `/api/admin/accounts` | Admin |
| GET | `/api/admin/transactions` | Admin |

A transfer names the destination by **account number**:

```json
{
  "fromAccountId": 1,
  "toAccountNumber": "1000001003",
  "amount": 500,
  "description": "Rent"
}
```

### Setup

You need Flutter (tested with 3.50.2), JDK 17, MySQL running on port `3306`
with a `root` user, and an Android emulator.

**1. Create the secrets file.** It is not committed, so create it once:

```powershell
cd "Avenir-Tomorrow Made Yours\avenir\backend"
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
"DB_PASSWORD=<your-mysql-password>", "JWT_SECRET=$([Convert]::ToBase64String($bytes))" |
    Set-Content local.properties -Encoding ascii
```

Then open `local.properties` and put in your MySQL password.

**2. Start the backend** from the `backend` folder:

```powershell
.\mvnw.cmd spring-boot:run
```

The `avenir` database, its tables and the sample data are created on first run.

**3. Start the app** from the `app` folder, in a second terminal:

```powershell
flutter pub get
flutter run
```

The app reaches the backend at `10.0.2.2:9090`, the Android emulator's address
for your computer.

**Swagger:** <http://localhost:9090/swagger-ui/index.html>

### Sample logins

These are made-up test accounts.

| Email | Password | Accounts |
| --- | --- | --- |
| `louis@avenir.com` | `Password@123` | `1000001001`, `1000001002` |
| `chloe@avenir.com` | `Password@123` | `1000001003` |
| `hugo@avenir.com` | `Password@123` | `1000001004` |
| `emma@avenir.com` | `Password@123` | none yet |
| `lucas@avenir.com` | `Password@123` | none yet |
| `manon@avenir.com` | `Password@123` | none yet |
| `admin@avenir.com` | `Admin@123` | none (admin) |

### Tests

```powershell
cd "Avenir-Tomorrow Made Yours\avenir\app"
flutter test
```

The app has tests for login, transfer, history and the admin screen. The backend
currently has a startup test only.

---

## QuickCart

A shopping app backed by a Spring Boot REST API and MySQL, with two clients: a
Flutter app and a React Native (Expo) app.

- Project guide: [QuickCart README](./QuickCart/quickcart/README.md)
- Flutter application: `QuickCart/quickcart/`
- React Native application: `QuickCart (React-Native)/QuickCart/`, with
  analytics, biometric unlock and push notifications (see its
  [README](./QuickCart%20(React-Native)/QuickCart/README.md))
- Spring Boot backend: `QuickCart/quickcart/quickcart-backend/`

### Quick start

1. Start a local MySQL server and configure the backend environment variables
   listed in the [QuickCart README](./QuickCart/quickcart/README.md).
2. Start the backend from `QuickCart/quickcart/quickcart-backend/` with
   `.\mvnw.cmd spring-boot:run`.
3. Start an Android emulator, then run `flutter pub get` and `flutter run` from
   `QuickCart/quickcart/`.

The Flutter app is configured to reach the backend through the Android
emulator host address at `10.0.2.2:8080`.

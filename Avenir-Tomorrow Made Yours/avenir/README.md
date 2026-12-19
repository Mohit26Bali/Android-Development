# Avenir Bank

A mobile banking app (Flutter) with a Spring Boot backend. *Tomorrow Made Yours.*

Everything is fictional: the bank, the customers, the cards, the bill companies and the contact
details. Money is never real.

| Part | Folder | Tech |
|---|---|---|
| Mobile app | [`app/`](app) | Flutter, Provider, `http`, `fl_chart`, secure storage |
| Backend | [`backend/`](backend) | Java 17, Spring Boot, Spring Security with JWT, JPA, MySQL, Swagger |

Both sides use the same layers:

- App: Screen -> ViewModel -> Service -> Repository -> ApiClient
- Backend: Security -> Controller -> Service -> Repository -> MySQL

## What it can do

**Customer**
- Sign up, log in, edit profile, change password, optional 4 digit app lock (PIN)
- Accounts (savings and current), balances, and a statement with filters, search and totals
- Transfers to a saved payee, to a new account, or between your own accounts
- Deposit and withdraw cash, saved payees
- Debit cards: freeze, daily limit, online payments on or off, a test purchase
- Fixed deposits, and loans of four types (personal, home, car, education) with an EMI calculator
- Bill payments (electricity, water, mobile, internet, TV) and savings goals
- Spending insights with charts, notifications with an unread badge
- Contact tab: contact details, quick answers, and a form to write to the bank

**Admin**
- Overview numbers, search, and block or unblock an account

The full list of screens, endpoints and rules is in [`FEATURES.md`](FEATURES.md).

## Security

- Passwords are stored as BCrypt hashes and must be strong (8+ characters, upper and lower case, a digit, a symbol).
- Login uses a JWT (1 hour). The user always comes from the token, never from the request, and one
  customer cannot see another's accounts, cards, payees, goals or messages.
- Money actions ask for the password again. Five wrong passwords lock that email for 5 minutes.
- Money movements lock the account row, so two requests cannot spend the same money.
- Secrets are not in the code: `backend/local.properties` is ignored by git.

## Run it

You need Java 17, MySQL 8, and Flutter.

**1. Backend** (port 9090)

Create `backend/local.properties` (it is git-ignored) with your own values:

```
DB_PASSWORD=your-mysql-root-password
JWT_SECRET=a-long-random-base64-string-of-at-least-32-bytes
```

Then, from `backend/`:

```
./mvnw spring-boot:run
```

The database `avenir` is created on first start and filled with sample data. Swagger:
http://localhost:9090/swagger-ui/index.html

**2. App**, from `app/`:

```
flutter pub get
flutter run                       # Android emulator (reaches the PC at 10.0.2.2)
```

On a real phone over USB:

```
adb reverse tcp:9090 tcp:9090
flutter run --dart-define=API_URL=http://localhost:9090/api
```

**Sample logins**

| Role | Email | Password |
|---|---|---|
| Customer | `louis@avenir.com` | `Password@123` |
| Customer | `chloe@avenir.com` | `Password@123` |
| Admin | `admin@avenir.com` | `Admin@123` |

## Tests

```
cd app     && flutter test                                  # 18 widget and unit tests
cd backend && ./mvnw test -Dtest=EmiCalculatorTest          # the loan and deposit maths
```

The app tests run the real screens against a pretend backend, so they need no server.

## Photos

The photos on Home and in the service pages are from [Pexels](https://www.pexels.com) and are
credited in [`app/assets/promo/CREDITS.txt`](app/assets/promo/CREDITS.txt).

## More notes

- [`FEATURES.md`](FEATURES.md): every feature, endpoint and rule (the current reference)
- `AppFlows.txt`, `AvenirBank.txt`, `PresentationNotes.md`: notes on the first version

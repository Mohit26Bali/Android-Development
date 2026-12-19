# Avenir Bank: Presentation Notes

## 1. In two sentences

A mobile banking app: customers log in, see their accounts, transfer money and read their history; an admin views customers, accounts and transactions.
**Spring Boot (Java 17) + MySQL** on the server, **Flutter (MVVM, with Provider)** on the phone, secured with **JWT**.

## 2. Architecture

```
Flutter:  Screen → ViewModel → Service → Repository → ApiClient
                                  │  HTTP + "Authorization: Bearer <token>"
Spring:   Security → Controller → Service → Repository → MySQL
```

| Layer | One job |
| --- | --- |
| Security | Check token and role before anything runs |
| Controller | Receive the request, return the response |
| Service | Business rules |
| Repository | Database access |
| DTO | What goes in and out (never the entity itself) |

## 3. Where things are

| Topic | File |
| --- | --- |
| Access rules | [SecurityConfig.java](backend/src/main/java/com/avenir/config/SecurityConfig.java) |
| Signing keys | [JwtConfig.java](backend/src/main/java/com/avenir/config/JwtConfig.java) |
| Creating the token | [JwtService.java](backend/src/main/java/com/avenir/security/JwtService.java) |
| Login | [AuthService.java](backend/src/main/java/com/avenir/service/AuthService.java) |
| Accounts, history | [AccountService.java](backend/src/main/java/com/avenir/service/AccountService.java) |
| **Fund transfer** | [TransferService.java](backend/src/main/java/com/avenir/service/TransferService.java) |
| Admin lists | [AdminService.java](backend/src/main/java/com/avenir/service/AdminService.java) |
| Errors | [GlobalExceptionHandler.java](backend/src/main/java/com/avenir/exception/GlobalExceptionHandler.java) |
| Sample data | [DataSeeder.java](backend/src/main/java/com/avenir/config/DataSeeder.java) |
| App to server | [api_client.dart](app/lib/data/api_client.dart) |

## 4. Data model

```
Customer 1 ──── * Account
BankTransaction: fromAccountId, toAccountId, amount, date, status, description
```

[Account.java](backend/src/main/java/com/avenir/entity/Account.java)

```java
// BigDecimal keeps money exact; double would cause rounding errors
@Column(nullable = false, precision = 15, scale = 2)
private BigDecimal balance;

@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "customer_id")
private Customer customer;
```

- Hibernate creates the tables from the `@Entity` classes (`spring.jpa.hibernate.ddl-auto=update`).
- `@ManyToOne`: many accounts, one owner. `customer_id` is the foreign key.
- `LAZY`: the customer is loaded only when used.
- The class is `BankTransaction` so it isn't confused with `@Transactional`.

## 5. Login and JWT

```
AuthController → AuthService → findByEmail → BCrypt check → JwtService → token
```

[AuthService.java, lines 29-39](backend/src/main/java/com/avenir/service/AuthService.java#L29-L39)

```java
Customer customer = customers
        .findByEmail(request.email().trim().toLowerCase())
        .filter(c -> passwordEncoder.matches(request.password(), c.getPassword()))
        // Same message for both cases, so nobody learns which emails exist
        .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid email or password"));
```

[JwtService.java, lines 32-38](backend/src/main/java/com/avenir/security/JwtService.java#L32-L38)

```java
JwtClaimsSet claims = JwtClaimsSet.builder()
        .subject(customer.getEmail())
        .claim("name", customer.getName())
        .claim("role", customer.getRole().name())
        .issuedAt(now)
        .expiresAt(now.plusMillis(expirationMs))   // 1 hour
        .build();
```

- **BCrypt** is a one-way, salted, deliberately slow hash. We never decrypt; we compare.
- The token is **signed (HS256), not encrypted**. It can be read but not changed.

## 6. Access rules

[SecurityConfig.java, lines 23-34](backend/src/main/java/com/avenir/config/SecurityConfig.java#L23-L34)

```java
.csrf(AbstractHttpConfigurer::disable)
.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
.authorizeHttpRequests(auth -> auth
    .requestMatchers("/api/auth/login").permitAll()
    .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
    .requestMatchers("/error").permitAll()
    .requestMatchers("/api/admin/**").hasRole("ADMIN")
    .requestMatchers("/api/accounts/**", "/api/transfers/**").hasRole("CUSTOMER")
    .anyRequest().authenticated())
.oauth2ResourceServer(o -> o.jwt(
        jwt -> jwt.jwtAuthenticationConverter(roleConverter())));
```

- **STATELESS:** the server keeps no session; every request brings its token.
- **CSRF off:** CSRF attacks rely on cookies the browser sends by itself. We use a header.
- **roleConverter:** turns the `role` claim into `ROLE_ADMIN` / `ROLE_CUSTOMER`, which `hasRole` checks.
- **401** = not logged in or bad token. **403** = logged in, wrong role.

## 7. A customer sees only their own accounts

[AccountService.java, line 66 onwards](backend/src/main/java/com/avenir/service/AccountService.java#L66)

```java
private Account findOwned(String email, Long accountId) {
    return accounts.findByAccountIdAndCustomerEmail(accountId, email)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Account not found"));
}
```

- The email comes from the **verified token**, never from the request.
- Someone else's account gives **404**, the same as a missing one, so IDs can't be discovered.
- Spring writes the query from the method name.

## 8. Fund transfer (the most important part)

[TransferService.java, lines 31-74](backend/src/main/java/com/avenir/service/TransferService.java#L31-L74)

**Step 1: find the destination (ID only)**

```java
@Transactional
public TransferResponse transfer(String email, TransferRequest request) {
    Long fromId = request.fromAccountId();
    Long toId = accounts.findIdByAccountNumber(request.toAccountNumber().trim())
            .orElseThrow(() -> notFound("Destination account not found"));
    if (fromId.equals(toId)) {
        throw badRequest("Source and destination must be different");
    }
```

**Step 2: lock both accounts, lower ID first**

```java
    Account first = lock(Math.min(fromId, toId));
    Account second = lock(Math.max(fromId, toId));
```

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select a from Account a where a.accountId = :id")
Optional<Account> findByIdForUpdate(@Param("id") Long id);
```

**Step 3: check the rules**

```java
    if (!from.getCustomer().getEmail().equals(email)) {
        throw notFound("Source account not found"); // not yours
    }
    if (from.getStatus() != Account.Status.ACTIVE
            || to.getStatus() != Account.Status.ACTIVE) {
        throw badRequest("Both accounts must be active");
    }
    if (from.getBalance().compareTo(request.amount()) < 0) {
        throw badRequest("Insufficient balance");
    }
```

**Steps 4 and 5: move the money and record it**

```java
    from.setBalance(from.getBalance().subtract(request.amount()));
    to.setBalance(to.getBalance().add(request.amount()));

    BankTransaction saved = transactions.save(new BankTransaction(
            fromId, toId, request.amount(), request.description()));
```

**Explain it like this**

- `@Transactional`: debit, credit and record all succeed, or none do. Our errors are runtime exceptions, so they trigger rollback.
- No `accounts.save()` is needed: Hibernate saves changed entities at commit (**dirty checking**).
- The lock makes a second transfer wait, then read the **new** balance.
- Lower ID first prevents **deadlock** between A→B and B→A.
- We fetch only the destination's ID at first, so each account is first loaded **by the locking query**, with a fresh balance.

**Input checks** ([TransferRequest.java](backend/src/main/java/com/avenir/dto/TransferRequest.java))

```java
@NotNull Long fromAccountId,
@NotBlank String toAccountNumber,
@NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal amount,
@Size(max = 100) String description
```

## 9. History: one record, two views

[TransactionResponse.java, lines 19-24](backend/src/main/java/com/avenir/dto/TransactionResponse.java#L19-L24)

```java
String type = t.getFromAccountId().equals(viewedAccountId) ? "DEBIT" : "CREDIT";
```

A transfer is stored once. It is a debit for the sender and a credit for the receiver.

## 10. Flutter side

### 10.1 What is inside `app/lib`

```
lib/
├── main.dart        app start, view models, which screen to show
├── theme.dart       logo colours and shared styles
├── screens/         what the user sees (7 files)
├── viewmodels/      screen state: loading, error, data
├── services/        business rules
│   └── auth_service.dart   account_service.dart   admin_service.dart
├── repositories/    endpoints for one feature, JSON into models
│   └── auth_repository.dart   account_repository.dart   admin_repository.dart
├── data/            the low-level plumbing
│   ├── api_client.dart      sends requests, adds token, reads errors
│   └── token_storage.dart   the JWT in secure storage
├── models/          Dart objects built from JSON
└── utils/format.dart   money, dates, masked account numbers
```

**Layered architecture: each layer has one job and calls only the one below.**

| Layer | Its one job | Must not |
|---|---|---|
| Screen | Show data, take input | Calculate or call the server |
| ViewModel | Loading, error and data for the screen | Know URLs |
| Service | Business rules | Build requests |
| Repository | Which endpoint, and JSON into models | Hold rules |
| ApiClient | Send, add token, handle errors | Know about accounts |

```
Screen → ViewModel → Service → Repository → ApiClient → backend
Screen ← notifyListeners() ← models ← JSON
```

The app and the backend both have `AccountService` and `AccountRepository`. Say which side you mean.

### 10.2 App start ([main.dart](app/lib/main.dart))

```dart
MultiProvider(
  providers: [
    ChangeNotifierProvider(create: (_) => AuthViewModel()..restoreSession()),
    ChangeNotifierProvider(create: (_) => AccountViewModel()),
    ChangeNotifierProvider(create: (_) => AdminViewModel()),
  ],
  child: MaterialApp(theme: appTheme, home: const StartupScreen()),
)
```

`StartupScreen` picks the screen from the login state:

```dart
final auth = context.watch<AuthViewModel>();

if (auth.isStarting) {
  return const Scaffold(body: Center(child: CircularProgressIndicator()));
}
if (auth.user == null) return const LoginScreen();

return auth.user!.isAdmin ? const AdminScreen() : const DashboardScreen();
```

Login and logout **don't navigate**. They change the state, and this widget rebuilds.

### 10.3 How the app connects to the backend

**Address** ([api_client.dart](app/lib/data/api_client.dart))

```dart
// 10.0.2.2 is how the Android emulator reaches this computer
static const baseUrl = 'http://10.0.2.2:9090/api';
static const _timeout = Duration(seconds: 15);
```

Inside the emulator, `localhost` means the emulator itself. On a real phone you would use the computer's Wi-Fi IP address.

**Android permissions** ([AndroidManifest.xml](app/android/app/src/main/AndroidManifest.xml))

```xml
<uses-permission android:name="android.permission.INTERNET"/>
<application android:usesCleartextTraffic="true" ...>
```

`usesCleartextTraffic` allows plain HTTP, which Android blocks by default. A real bank would use HTTPS and remove it.

**The token goes on every protected request** (`api_client.dart`)

```dart
Future<Map<String, String>> _headers({required bool withToken}) async {
  final token = withToken ? await _tokenStorage.read() : null;
  return {
    'Content-Type': 'application/json',
    if (token != null) 'Authorization': 'Bearer $token',
  };
}
```

**One method handles every response** (`api_client.dart`, `_send`)

```dart
try {
  response = await request().timeout(_timeout);
} catch (_) {
  throw const ApiException(0, 'Cannot reach the bank server.');
}

if (response.statusCode >= 200 && response.statusCode < 300) {
  return jsonDecode(response.body);
}
// The backend sends errors as {"error": "message"}
message = jsonDecode(response.body)['error'] as String;
throw ApiException(response.statusCode, message);
```

**The repository turns JSON into objects** ([account_repository.dart](app/lib/repositories/account_repository.dart))

```dart
Future<List<Account>> getAccounts() async {
  final body = await _client.get('/accounts') as List<dynamic>;
  return body.map((json) => Account.fromJson(json)).toList();
}
```

`Account.fromJson` reads each field; `(json['balance'] as num).toDouble()` works whether the server sends `500` or `500.0`.

**The service holds the rules** ([account_service.dart](app/lib/services/account_service.dart))

```dart
double totalBalance(List<Account> accounts) =>
    accounts.fold(0, (sum, account) => sum + account.balance);
```

It also checks the transfer amount and destination, and adds "check your balance" when the server never answered.

### 10.4 Which app call reaches which backend class

| App repository method | Endpoint | Backend |
|---|---|---|
| `AuthRepository.login` | POST `/auth/login` | `AuthController` → `AuthService.java` |
| `AccountRepository.getAccounts` | GET `/accounts` | `AccountController` → `AccountService.java` |
| `AccountRepository.transfer` | POST `/transfers` | `TransferController` → `TransferService.java` |
| `AccountRepository.getHistory` | GET `/accounts/{id}/transactions` | `AccountController` → `AccountService.java` |
| `AdminRepository.getCustomers` | GET `/admin/customers` | `AdminController` → `AdminService.java` |
| `AdminRepository.getAccounts` | GET `/admin/accounts` | `AdminController` → `AdminService.java` |
| `AdminRepository.getTransactions` | GET `/admin/transactions` | `AdminController` → `AdminService.java` |

`GET /accounts/{id}` and `/balance` exist in the backend, but the app doesn't call them: the account list already contains that data.

### 10.5 One transfer, from tap to screen

1. `TransferScreen` asks `AccountViewModel` to check the fields; the rules are in `AccountService`. Then it shows a confirm dialog.
2. `AccountViewModel.transfer()` sets `isTransferring = true`, so the button is disabled.
3. `AccountService` → `AccountRepository` → `ApiClient` sends:
   ```json
   POST /api/transfers
   Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
   { "fromAccountId": 1, "toAccountNumber": "1000001003",
     "amount": "500", "description": "Rent" }
   ```
4. Spring checks the token, then runs `TransferController` → `TransferService.java`.
5. The server answers:
   ```json
   { "transactionId": 6, "fromAccountId": 1, "toAccountId": 3,
     "amount": 500, "status": "SUCCESS",
     "message": "Fund transfer completed successfully" }
   ```
6. The view model reloads the accounts, so balances update everywhere.
7. `pushReplacement` shows the success screen.

The amount is sent **as typed**, so the phone does no rounding.

### 10.6 State management with Provider ([account_viewmodel.dart](app/lib/viewmodels/account_viewmodel.dart))

```dart
Future<void> loadAccounts() async {
  isLoading = true;
  error = null;
  notifyListeners();            // screen shows the spinner

  try {
    accounts = await _service.getAccounts();
  } on ApiException catch (e) {
    error = e.message;
    sessionExpired = e.statusCode == 401;
  }

  isLoading = false;
  notifyListeners();            // screen shows data or the error
}
```

| Call | Meaning | Used in |
|---|---|---|
| `context.watch<T>()` | Rebuild this widget when `T` changes | `build()` |
| `context.read<T>()` | Use `T` once, no rebuilding | button handlers, `initState` |

### 10.7 The screens

| Screen | Type | What to mention |
| --- | --- | --- |
| [Login](app/lib/screens/login_screen.dart) | Stateful | `Form` with validators, show/hide password, controllers disposed |
| [Dashboard](app/lib/screens/dashboard_screen.dart) | Stateful | Loads in `initState`, pull to refresh, total balance, quick actions, bottom sheet |
| [Account details](app/lib/screens/account_details_screen.dart) | Stateless | Reads the account from the view model, so it updates itself |
| [Transfer](app/lib/screens/transfer_screen.dart) | Stateful | Dropdown, validation, confirm dialog, no double submit |
| [Success](app/lib/screens/transfer_success_screen.dart) | Stateless | Transaction ID; Done returns to the dashboard |
| [History](app/lib/screens/history_screen.dart) | Stateful | Red debit, green credit, empty and error states |
| [Admin](app/lib/screens/admin_screen.dart) | Stateful | `DefaultTabController` with three tabs |

**Stateful or Stateless?** Stateful when the widget owns something that changes or must be cleaned up (text controllers, a selected value) or needs `initState`. Shared data lives in view models.

**Loading when a screen opens** ([dashboard_screen.dart](app/lib/screens/dashboard_screen.dart#L23-L27))

```dart
@override
void initState() {
  super.initState();
  // Load after the first frame has been drawn
  WidgetsBinding.instance.addPostFrameCallback((_) => _load());
}
```

Calling it directly would run `notifyListeners()` while widgets are still building, which Flutter rejects.

**Checks on the transfer form** ([transfer_screen.dart](app/lib/screens/transfer_screen.dart#L55-L76))

```dart
final amount = double.tryParse(text);
if (amount == null || amount <= 0) return 'Enter an amount above zero';
if (!RegExp(r'^\d+(\.\d{1,2})?$').hasMatch(text)) {
  return 'Use at most 2 decimal places';
}
if (amount > (_source?.balance ?? 0)) return 'Insufficient balance';
```

**Navigation**

| Call | Effect | Where |
| --- | --- | --- |
| `push` | Open a screen on top | details, transfer, history |
| `pushReplacement` | Swap the current screen | form → success |
| `popUntil(isFirst)` | Back to the root | Done, and expired session |

### 10.8 Login and session

```dart
// auth_viewmodel.dart
user = await _service.login(email, password);

// auth_service.dart
final token = await _repository.login(email, password);
await _repository.saveToken(token);       // encrypted storage
return UserSession.fromToken(token);      // name, email, role
```

- On restart, `restoreSession()` reads the token and checks `exp`; an expired one is deleted.
- The app only **reads** the token. The server **verifies the signature**.
- A **401** from the server sends the user back to login.
- Hiding admin screens is for convenience. The **backend** is what enforces roles.

### 10.9 Packages ([pubspec.yaml](app/pubspec.yaml))

| Package | Why |
| --- | --- |
| `provider` | Connects view models to screens |
| `http` | REST calls |
| `flutter_secure_storage` | Keeping the JWT safely |
| `intl` | Euro money format and dates |
| `material_ui` | Material widgets, used in place of `flutter/material.dart` |

### 10.10 Flutter cross-questions

| Question | Short answer |
| --- | --- |
| Why Provider? | The assignment asks for it. My view models are `ChangeNotifier`s that Provider delivers to screens. |
| `watch` vs `read`? | `watch` rebuilds on change; `read` doesn't. |
| What does `notifyListeners` do? | Tells watching widgets to rebuild. |
| Why check `mounted`? | After an `await` the screen may be gone; using its `context` would fail. |
| Why `dispose` controllers? | To free memory when the screen closes. |
| What is MVVM here? | View: screens. ViewModel: state and logic. Model: model classes and repositories. |
| Service vs repository? | A service decides *what* is allowed; a repository knows *where* the data is. |
| What did you move out of the old API class? | Endpoints went to repositories and rules to services; `ApiClient` only sends requests. |
| Why do some services only pass calls on? | It keeps one path, and new rules have an obvious home. `AuthService` and `AccountService` hold real logic. |
| Why not `SharedPreferences` for the token? | It is plain text; secure storage is encrypted. |
| What if there's no internet? | A 15 s timeout gives "Cannot reach the bank server". |
| What if the network drops during a transfer? | The app can't know the result, so it asks the user to check the balance first. |
| How did you test the app? | Widget tests with a mock HTTP client, for login, transfer, history and admin. |

**Flutter limitations:** no offline mode; no automatic token refresh; view models handle only `ApiException`, so badly formed server data isn't handled; built and run for Android only.

## 11. Less common annotations and methods

⭐ = learn these first. Say what it does **and what would break without it**.

### Backend

| Annotation or method | Where | What it does |
| --- | --- | --- |
| `@Lock(PESSIMISTIC_WRITE)` ⭐ | [AccountRepository](backend/src/main/java/com/avenir/repository/AccountRepository.java) | Locks the row until the transaction ends. Without it, two transfers could both read the old balance and overspend. |
| `@Query` and `@Param` | [AccountRepository](backend/src/main/java/com/avenir/repository/AccountRepository.java) | A hand-written query with a named value |
| `@Transactional(readOnly = true)` | [AccountService](backend/src/main/java/com/avenir/service/AccountService.java), [AdminService](backend/src/main/java/com/avenir/service/AdminService.java) | A transaction that only reads |
| `@RestControllerAdvice`, `@ExceptionHandler` | [GlobalExceptionHandler](backend/src/main/java/com/avenir/exception/GlobalExceptionHandler.java) | One place that turns errors into JSON |
| `@Digits`, `@DecimalMin` | [TransferRequest](backend/src/main/java/com/avenir/dto/TransferRequest.java) | Limit decimals and set a minimum amount |
| `@Value` | [JwtConfig](backend/src/main/java/com/avenir/config/JwtConfig.java), [JwtService](backend/src/main/java/com/avenir/security/JwtService.java) | Reads a setting from the properties files |
| `@Enumerated(EnumType.STRING)` | [entities](backend/src/main/java/com/avenir/entity) | Saves an enum as text, not a number |
| `CommandLineRunner.run` | [DataSeeder](backend/src/main/java/com/avenir/config/DataSeeder.java) | Runs once after startup |
| `compareTo` ⭐ | [TransferService](backend/src/main/java/com/avenir/service/TransferService.java) | Compares two `BigDecimal` values, which `<` cannot do |
| `Optional.filter` | [AuthService](backend/src/main/java/com/avenir/service/AuthService.java) | Keeps the customer only if the password matches |

### Flutter

| Method or syntax | Where | What it does |
| --- | --- | --- |
| `addPostFrameCallback` ⭐ | [dashboard](app/lib/screens/dashboard_screen.dart), [history](app/lib/screens/history_screen.dart), [admin](app/lib/screens/admin_screen.dart) | Runs after the first frame is drawn. Without it, `notifyListeners()` would run during a build and fail. |
| `mounted` ⭐ | [screens](app/lib/screens) | Is this widget still on screen? Without it, using `context` after an `await` could fail. |
| `popUntil((r) => r.isFirst)` | [transfer](app/lib/screens/transfer_screen.dart), [success](app/lib/screens/transfer_success_screen.dart), [history](app/lib/screens/history_screen.dart) | Closes screens back to the root |
| `Future.wait` | [AdminViewModel](app/lib/viewmodels/admin_viewmodel.dart) | Loads three lists at the same time |
| `..restoreSession()` | [main.dart](app/lib/main.dart) | Cascade: calls a method and keeps the object |
| `??=` | [dashboard](app/lib/screens/dashboard_screen.dart) | Assigns only if the value is still `null` |
| `fold` | [dashboard](app/lib/screens/dashboard_screen.dart) | Adds up the balances |
| `factory ... fromJson` | [models](app/lib/models) | A constructor that builds an object from JSON |
| `rethrow` | [AccountService](app/lib/services/account_service.dart) | Passes the same error on after checking it |

## 12. API list

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/login` | Public |
| GET | `/api/accounts` | Customer |
| POST | `/api/accounts` (open an account) | Customer |
| GET | `/api/accounts/{id}` | Customer |
| GET | `/api/accounts/{id}/balance` | Customer |
| POST | `/api/transfers` | Customer |
| GET | `/api/accounts/{id}/transactions` | Customer |
| GET | `/api/admin/customers` | Admin |
| GET | `/api/admin/accounts` | Admin |
| GET | `/api/admin/transactions` | Admin |

## 13. Likely cross-questions

| Question | Short answer |
| --- | --- |
| Server fails between debit and credit? | `@Transactional` rolls back both. |
| Two transfers at once? | Row lock; the second waits and sees the new balance. |
| Why pessimistic locking, not optimistic? | For money, waiting is simpler than failing and retrying. |
| Why `BigDecimal`? | `double` can't hold 0.1 exactly. |
| Why DTOs? | Hide the password hash; keep the API separate from the tables. |
| Where is validation? | Input format in DTOs; business rules in services. |
| Why is Flutter's balance a `double`? | Display only. All arithmetic is on the server. |
| Does logout invalidate the token? | No. The app deletes it; it stays valid until it expires. |
| What if the token is stolen? | It works until expiry, at most 1 hour. HTTPS is needed to protect it. |
| Why `toAccountNumber`, not `toAccountId`? | A customer can't know another person's internal ID. |
| Why MySQL? | The document allows it; JPA makes switching to PostgreSQL mostly configuration. |
| Why no registration? | The document makes it optional with preloaded customers. |

## 14. Limitations (say them before he does)

- No HTTPS in this local setup.
- No limit on failed login attempts.
- A request sent twice would transfer twice (no idempotency key).
- No refresh token; the user logs in again after 1 hour.
- Transactions have no foreign keys to accounts.
- The backend has only a basic startup test; the app has flow tests for login, transfer, history and admin.

## 15. Demo (about 2 minutes)

| Login | Password |
| --- | --- |
| `louis@avenir.com` | `Password@123` |
| `chloe@avenir.com` | `Password@123` |
| `admin@avenir.com` | `Admin@123` |

1. Log in as Louis; point out the total balance.
2. Send €500 to `1000001003`; show the success screen.
3. Open History: red **DEBIT**.
4. Log in as Chloe: the same money as a green **CREDIT**.
5. Log in as admin: three tabs.
6. In Swagger, show one failure (too large an amount) and one **403**.

**Start commands**

```powershell
cd "D:\Android Projects\Avenir-Tomorrow Made Yours\avenir\backend"
.\mvnw.cmd spring-boot:run
```

```powershell
cd "D:\Android Projects\Avenir-Tomorrow Made Yours\avenir\app"
flutter emulators --launch Medium_Phone
flutter run
```

Swagger: <http://localhost:9090/swagger-ui/index.html>

**Before your turn:** start everything early, log in fresh (tokens last 1 hour), and keep screenshots as a backup.

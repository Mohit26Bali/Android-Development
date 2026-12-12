# QuickCart

QuickCart is a Flutter shopping application with a Spring Boot REST API and a
MySQL database.

## Features

- Customer registration and login using JWT authentication.
- Product catalog and product details.
- Customer cart: add products, change quantities, remove items, and clear the
  cart.
- Checkout, order history, and individual order details.
- Admin product management and order status management.

## Project layout

```text
lib/                    Flutter application
quickcart-backend/      Spring Boot API
android/, ios/, web/    Flutter platform projects
```

## Requirements

- Flutter SDK with Dart 3.14.2 or newer.
- JDK 17.
- MySQL running locally or at a configured database URL.
- An Android emulator for the default API host configuration.

## Run the backend

The backend runs on port `8080` by default. It requires a MySQL database and a
Base64-encoded JWT signing secret that decodes to at least 32 bytes. Configure
these values in PowerShell before starting the server; do not commit real
credentials or signing secrets.

```powershell
cd "D:\Android Projects\QuickCart\quickcart\quickcart-backend"

$env:DB_URL = "jdbc:mysql://localhost:3306/quickcart?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "<your-mysql-username>"
$env:DB_PASSWORD = "<your-mysql-password>"
$env:QUICKCART_JWT_SECRET = "<base64-secret-decoding-to-at-least-32-bytes>"

.\mvnw.cmd spring-boot:run
```

The API base path is `http://localhost:8080/api`. The database schema is
updated by JPA, and starter products are inserted when the product table is
empty.

## Run the Flutter app

Start an Android emulator, then use a separate PowerShell terminal:

```powershell
cd "D:\Android Projects\QuickCart\quickcart"
flutter pub get
flutter run
```

The app's API base URL in `lib/services/api_service.dart` is
`http://10.0.2.2:8080/api`, which routes from the Android emulator to the host
computer. For a physical device or another runtime, configure the API base URL
to an address reachable from that device.

## Validation

Run static analysis and Flutter tests from the Flutter project directory:

```powershell
flutter analyze
flutter test
```

## Backend API overview

- Authentication: `/api/auth/register`, `/api/auth/login`
- Products: `/api/products`
- Customer cart: `/api/cart`
- Customer orders: `/api/orders`
- Admin order management: `/api/admin/orders`

Protected endpoints require the JWT returned by login or registration.

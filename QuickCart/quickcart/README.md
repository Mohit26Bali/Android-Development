# QuickCart

QuickCart is a Flutter shopping application with a Spring Boot REST API and a
MySQL database. The same API also serves the React Native app in
`QuickCart (React-Native)/QuickCart/` (see its
[README](../../QuickCart%20(React-Native)/QuickCart/README.md)).

## Features

- Customer registration and login using JWT authentication.
- Product catalog and product details.
- Customer cart: add products, change quantities, remove items, and clear the
  cart.
- Checkout, order history, and individual order details.
- Admin product management and order status management.
- Also in the API, and used by the React Native app: customer profile and
  delivery addresses.
- Analytics for customers (spending by category, order trend, monthly spending)
  and for admins (order statistics and revenue).
- Push notifications: the backend tells a customer's phone when an order is
  placed, confirmed, shipped, delivered or cancelled.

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

The backend runs on port `8080` by default; set the `PORT` environment variable
to use another port. It requires a MySQL database and a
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

To run in a browser instead (no emulator needed):

```powershell
flutter run -d chrome
flutter run -d edge
```

The server address is set in `lib/config/api_config.dart`:
`http://localhost:8080/api` on the web and `http://10.0.2.2:8080/api` on the
Android emulator. The backend's CORS rule (`SecurityConfig`) only allows web
pages served from this computer. For Safari, run
`flutter run -d web-server --web-port 5000` and open `http://localhost:5000` on
the same Mac that runs the backend. For a physical device or another computer,
change the address and the CORS rule, and serve the web app over HTTPS.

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
- Customer profile and addresses: `/api/customers/profile`,
  `/api/customers/addresses`
- Customer analytics: `/api/analytics/customer/category-spending`,
  `/api/analytics/customer/order-trend?period=DAILY|WEEKLY|MONTHLY`,
  `/api/analytics/customer/monthly-spending`
- Admin analytics: `/api/analytics/admin/order-stats?period=...`,
  `/api/analytics/admin/revenue`
- Push tokens (customers): `POST` and `DELETE` on
  `/api/customers/me/push-tokens`

Protected endpoints require the JWT returned by login or registration.

## Push notifications

A customer's app registers its Expo push token with
`POST /api/customers/me/push-tokens` (stored in the `customer_push_tokens`
table). When an order is placed, or an admin changes its status, the backend
sends a message to the customer's active tokens through the Expo push service
(`https://exp.host/--/api/v2/push/send`, configurable with
`app.push.expo-url`). The message is sent only after the database change is
saved, on a separate thread, and a failed push never fails the order. No
Firebase key is stored in the backend; it is uploaded to Expo (EAS).

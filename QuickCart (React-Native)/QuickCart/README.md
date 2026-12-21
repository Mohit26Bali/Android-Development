# QuickCart (React Native / Expo)

A shopping app for Android built with Expo and React Native. It talks to the
QuickCart Spring Boot REST API (`QuickCart/quickcart/quickcart-backend/`),
which stores everything in MySQL.

## Features

**Customer**

- Log in (JWT stored in secure storage) and log out. New customers register
  through the API (`POST /api/auth/register`) or the Flutter app.
- Product list with images, shopping cart with a live item badge.
- Checkout with a delivery address, order history, order details, cancel an
  order while it is still `PLACED`.
- My Profile and My Addresses (add, edit, delete, default address).
- **Analytics:** spending by category (donut chart), order value over time
  (daily / weekly / monthly bars) and spending per month. Tap a slice or bar for
  its details. See [analytics README](./src/features/analytics/README.md).
- **Biometric unlock:** turn it on in My Profile. When the app opens, the
  fingerprint prompt replaces typing the password.
- **Push notifications:** a notification arrives when an order is placed,
  confirmed, shipped, delivered or cancelled by the admin.

**Admin**

- Add, edit and delete products.
- See every order and move it along its life cycle
  (`PLACED -> CONFIRMED -> SHIPPED -> DELIVERED`, or `CANCELLED`).
- **Analytics:** orders and revenue over time for the whole shop.

## Tech stack

- Expo SDK 58, React Native 0.88, React 19, TypeScript.
- `expo-router` (file-based navigation).
- `expo-secure-store` (JWT and settings), `expo-local-authentication`
  (fingerprint), `expo-notifications` (push), `expo-dev-client`.
- `react-native-gifted-charts` with `react-native-svg` (charts).

## Project layout

```text
src/app/                   screens (one file per route; index.tsx opens first)
src/components/            shared components such as ProductCard
src/services/              calls to the backend, token storage, biometrics, push
src/features/analytics/    analytics screens, charts, hooks (own README)
src/types/                 TypeScript types for the API
app.json, eas.json         Expo and EAS configuration
```

## Run it

You need Node.js, JDK 17, Android Studio with an emulator, MySQL and the
backend running.

1. Start the backend (see the
   [backend README](../../QuickCart/quickcart/README.md)). If port 8080 is
   taken, start it with another port, for example `$env:PORT = "8095"`.
2. Install and build the app **once**. Biometrics and push notifications do not
   work in Expo Go, so the app runs as a development build:

   ```powershell
   npm install
   npx expo run:android
   ```

3. Start Metro with the backend port, and open the QuickCart app on the
   emulator:

   ```powershell
   $env:EXPO_PUBLIC_API_PORT = "8095"   # the backend port from step 1
   npx expo start --dev-client
   ```

The app finds the backend by itself: it uses the computer's address that Expo
reports, or `10.0.2.2` on the Android emulator (`src/services/api.ts`).

You only rebuild (`npx expo run:android`) when a native package, a plugin in
`app.json` or `google-services.json` changes. Normal code changes reload
instantly.

### Windows: "path too long" while building

The native build can fail when the project folder path is long (Windows limits
paths to 260 characters). Copy the project to a short folder such as `D:\qc`,
run `npm ci` and `npx expo run:android` there, then keep developing in the
original folder.

## Push notifications

The delivery path is: **Spring Boot -> Expo push service -> Firebase (FCM) ->
phone.**

- The app asks for permission, gets an Expo push token and sends it to
  `POST /api/customers/me/push-tokens` when a customer opens the products
  screen. Logging out deactivates the token (`DELETE` on the same address).
- When the admin changes an order's status, the backend sends the message to
  every active token of that customer.
- Setup needed once: a Firebase project with an Android app (package
  `com.anonymous.QuickCart`), its `google-services.json` in the project root,
  an EAS project (`npx eas-cli init`) and the Firebase service-account key
  uploaded with `npx eas-cli credentials` (Android, FCM V1).

**Never commit secrets.** `google-services.json` is listed in `.gitignore`, and
the service-account key must stay outside the project. Do not paste either in
a chat or an issue.

## Sample accounts

Use the accounts of your own database. Register a customer with
`POST /api/auth/register` (Swagger: `/swagger-ui.html` on the backend). The
first admin is created with `app.admin.bootstrap.enabled=true` plus the
`quickcart.admin.*` settings; switch it back to `false` afterwards.

## Checks

```powershell
npx tsc --noEmit      # type check
npx expo lint         # lint
```

## Not included

- iOS has not been tried.
- There is no PIN code screen yet; unlock uses the phone's biometrics.

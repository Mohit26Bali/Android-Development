# Android Development

This repository contains mobile application projects organized in separate
folders. **QuickCart** is the project currently included in this repository.

## Projects

### QuickCart

A Flutter shopping app backed by a Spring Boot REST API and MySQL.

- Project guide: [QuickCart README](./QuickCart/quickcart/README.md)
- Flutter application: `QuickCart/quickcart/`
- Spring Boot backend: `QuickCart/quickcart/quickcart-backend/`

## QuickCart quick start

1. Start a local MySQL server and configure the backend environment variables
   listed in the [QuickCart README](./QuickCart/quickcart/README.md).
2. Start the backend from `QuickCart/quickcart/quickcart-backend/` with
   `.\mvnw.cmd spring-boot:run`.
3. Start an Android emulator, then run `flutter pub get` and `flutter run` from
   `QuickCart/quickcart/`.

The Flutter app is configured to reach the backend through the Android
emulator host address at `10.0.2.2:8080`.

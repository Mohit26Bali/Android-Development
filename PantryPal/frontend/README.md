# PantryPal App (Flutter)

Android app for PantryPal. Flutter 3.50 / Dart 3.14, Material 3, Provider for state, `http` for the API.

## Requirements

- Flutter SDK (stable) with the Android SDK configured
- The PantryPal backend running (see [../backend/README.md](../backend/README.md))
- A phone on the same Wi-Fi as the PC

## Run on a phone

```bash
cd frontend
flutter pub get
flutter build apk --debug
# APK: build/app/outputs/flutter-apk/app-debug.apk
flutter install            # with the phone plugged in and USB debugging on; or copy the APK across
```

On first launch:

1. Tap the **gear icon** (top-right of the login screen) and set the server address to `http://<PC-IP>:8082`
   (the default is `http://192.168.3.13:8082`). The value is remembered.
2. Sign in with a demo account, e.g. `zoya@pantrypal.demo` / `Pantry@123`.

If the app cannot connect, check: backend is running, same Wi-Fi network, the Windows firewall allows port 8082,
and the IP is current (`ipconfig`). The error screen has a "Change server address" button.

## Screens

| Tab / screen | What it does |
|---|---|
| Login / Register | Email + password, password-strength meter, demo-account chips, shake on error, server-address button |
| Home | Collapsing photo header, animated pantry-health ring, saved-from-waste card, stat cards, Cook tonight teaser, Use soon list |
| Pantry | Search, category and low-stock filters, swipe left = used up (undo), swipe right = add to shopping list |
| Item details | Quantity stepper (persists), freshness bar, edit, add to shopping list, mark consumed |
| Add / Edit item | Bottom sheet with category chips, unit, expiry quick-picks and date picker, low-stock level, inline server validation errors |
| Cook | Recipe carousel, ranked by the backend, filters (Ready now / Saves food), recipe sheet, step-by-step cook mode |
| Shopping | Photo banner with progress, quick add, restock suggestions, tick to buy, swipe to remove, move to pantry |
| Expiring | 3 / 7 / 14 day window, expired items listed separately |
| Account sheet | Name and email, server address, sign out |

## Project structure

Layered architecture (the same one as SplitMate): a screen talks to a view model, the view model to a service, the service to a repository, the repository to the API client.

```
lib/
├── main.dart              composition root: builds the layers bottom-up and provides the view models
├── data/          HTTP and device storage only (api_client: JWT header, timeout, ApiException; local_storage: SharedPreferences)
│     api_client, local_storage
├── models/        plain data classes, one file per model, JSON parsing inside
│     auth_user, dashboard_summary, expiry_status, pantry_draft, pantry_item, pantry_stats, recipe, shopping_item
├── repositories/  one per API area: call the endpoints and turn JSON into models, nothing else
│     auth_repository, pantry_repository, recipe_repository, shopping_repository
├── services/      use-case logic (rules, filtering, ranking, session handling); built on repositories
│     auth_service, pantry_service, recipe_service, settings_service, shopping_service
├── viewmodels/    one ChangeNotifier per screen or feature; screens read these, never services or HTTP
│     auth_form_viewmodel, auth_viewmodel, dashboard_viewmodel, expiring_viewmodel, form_outcome, item_details_viewmodel, item_form_viewmodel, pantry_viewmodel, recipe_viewmodel, server_settings_viewmodel, shopping_viewmodel
├── utils/         app_theme, constants, format, validators and similar helpers
│     app_theme, constants, dates, format, validators
├── widgets/       reusable UI pieces
│     common, fx
├── screens/       thin pages: draw the view model, forward taps to it
│     account_sheet, auth_screen, cook_screen, dashboard_screen, expiring_screen, home_shell, item_details_screen, item_form, pantry_screen, server_dialog, shopping_screen
```

Rules that keep the layers apart: only `data/api_client` imports `http`; only `data/local_storage` touches SharedPreferences; view-model actions return `null` (success) or a message to show, so screens never catch exceptions; screens keep only text controllers and animation controllers.

## How it behaves

- **State:** every change calls the API and then re-reads from the backend, so the screen always matches the database.
  Shopping ticks and quantity changes update instantly first (optimistic) and roll back if the server rejects them.
- **Errors:** `ApiException` carries a message, per-field validation errors, and whether it was a network problem.
  The UI shows field errors inline, a retry screen when nothing is loaded, and a banner when a refresh fails.
- **Auth:** the JWT is saved on the device. On launch the app calls `/api/auth/me`; if the server is unreachable it
  trusts the saved session and shows the offline banner. Any `401` signs the user out and clears data.
- **Android:** `INTERNET` permission and cleartext HTTP are enabled in the manifest, because the dev API is plain HTTP.

## Assets and tooling

- **Photos:** `tools/fetch_images.js` (in the repo root `tools/` folder) downloads a fixed set of Pexels photos.
  It reads the API key from a file you pass on the command line, so the key is **never** stored in the app or repo.
  Re-run with `node tools/fetch_images.js <path-to-key-file>`.
- **Icons:** `dart run tool/make_icons.dart` rebuilds the Android launcher icons (legacy + adaptive) and the in-app logo from
  `branding/symbol_source.png`.
- Photographer credits: [`assets/credits.json`](assets/credits.json).

## Checks

```bash
flutter analyze      # currently reports no issues
```

There are no automated tests yet, and the app has not been run on a physical device at the time of writing.

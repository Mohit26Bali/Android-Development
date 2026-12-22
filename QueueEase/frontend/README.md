# QueueEase App (Flutter)

Android app for QueueEase. Flutter 3.50 / Dart 3.14, Material 3, Provider for state, `http` for the API.

## Requirements

- Flutter SDK (stable) with the Android SDK configured
- The QueueEase backend running (see [../backend/README.md](../backend/README.md))
- A phone on the same Wi-Fi as the PC

## Run on a phone

```bash
cd frontend
flutter pub get
flutter build apk --debug
# APK: build/app/outputs/flutter-apk/app-debug.apk
flutter install            # phone plugged in with USB debugging on; or copy the APK across
```

On first launch tap the **gear icon** (top-right of the login screen) and set the server address to `http://<PC-IP>:8084`
(default `http://192.168.3.13:8084`). It is remembered. Then sign in with a demo account, for example
`9811100001` / `Queue@123`.

If it cannot connect, check that the backend is running, the phone is on the same Wi-Fi, the Windows firewall allows port 8084
and the IP is current (`ipconfig`). The error screen has a "Change server address" button.

> Gradle note: `android/gradle.properties` sets `kotlin.incremental=false`. The project lives on a different drive from some
> plugin sources and Kotlin's incremental cache fails across drives without it.

## Screens

| Screen | What it does |
|---|---|
| Login / Register | Mobile + password, strength meter, shake on error, server-address button |
| Explore | Greeting, search, category chips, **live queue tokens**, "Up next" ticket, provider cards with next slot and queue length |
| Provider | Parallax photo, info tiles, tap-to-copy address, switch between **Book a slot** and **Walk-in queue** |
| Book a slot | 14-day date strip, Morning / Afternoon / Evening slot grid (free / taken / selected), sticky booking bar |
| Booking sheet | Prefilled name and mobile, note, inline server validation errors, "just missed it" slot-conflict dialog |
| Confirmation | Animated check, ticket drops in, stamp, big booking reference and barcode |
| Walk-in queue | Rolling "now serving" counter, people waiting, estimated wait, **Take a token** |
| Token | Live position, progress, turns coral and buzzes on your turn, leave queue |
| Tickets | Live tokens, then Upcoming / Past / Cancelled bookings as ticket cards |
| Booking details | Full ticket, live countdown, copy address, guarded **Cancel booking** |
| Me | Profile, counts, server address, refresh, sign out |

## Project structure

Layered architecture (the same one as SplitMate): a screen talks to a view model, the view model to a service, the service to a repository, the repository to the API client.

```
lib/
├── main.dart              composition root: builds the layers bottom-up and provides the view models
├── data/          HTTP and device storage only (api_client: JWT header, timeout, ApiException; local_storage: SharedPreferences)
│     api_client, local_storage
├── models/        plain data classes, one file per model, JSON parsing inside
│     auth_user, booking, queue_status, queue_token, slot, venue
├── repositories/  one per API area: call the endpoints and turn JSON into models, nothing else
│     auth_repository, booking_repository, queue_repository, venue_repository
├── services/      use-case logic (rules, filtering, ranking, session handling); built on repositories
│     auth_service, booking_service, queue_service, settings_service, venue_service
├── viewmodels/    one ChangeNotifier per screen or feature; screens read these, never services or HTTP
│     auth_form_viewmodel, auth_viewmodel, booking_form_viewmodel, bookings_viewmodel, explore_viewmodel, form_outcome, queue_viewmodel, server_settings_viewmodel, venue_viewmodel
├── utils/         app_theme, constants, format, validators and similar helpers
│     app_theme, dates, format, validators
├── widgets/       reusable UI pieces
│     booking_ticket, common, live_token_card, ticket, venue_card
├── screens/       thin pages: draw the view model, forward taps to it
│     auth_screen, booking_details_screen, booking_sheet, confirmation_screen, home_screen, home_shell, profile_screen, provider_screen, server_dialog, tickets_screen, token_screen
```

Rules that keep the layers apart: only `data/api_client` imports `http`; only `data/local_storage` touches SharedPreferences; view-model actions return `null` (success) or a message to show, so screens never catch exceptions; screens keep only text controllers and animation controllers.

## How it behaves

- **State**: mutations call the API and then re-read from the backend. A 10-second timer refreshes queues and tokens; the
  token and provider screens poll faster while open.
- **Errors**: `ApiException` carries the message, per-field validation errors, a network flag and the HTTP status. The UI shows
  field errors inline, a retry screen when nothing is loaded, an offline banner when a refresh fails, and a dedicated state for
  409 "slot just taken".
- **Auth**: the JWT is saved on the device; on launch the app calls `/api/auth/me`, and trusts the saved session if the server
  is unreachable. Any 401 signs out and clears data.
- **Android**: `INTERNET` permission and cleartext HTTP are enabled because the dev API is plain HTTP.

## Assets and tooling

`tools/fetch_assets.js` (repo root `tools/` folder) downloads the fonts and the provider photos. It reads the Pexels API key from a
file you pass on the command line, so the key is never stored in the app or repo:
`node tools/fetch_assets.js <path-to-key-file>`. Photo credits are in [`assets/credits.json`](assets/credits.json).

## Checks

```bash
flutter analyze      # currently reports no issues
```

There are no automated tests yet, and the app has not been run on a physical device at the time of writing.
The app icon is still the default Flutter icon.

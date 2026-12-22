# FixIt App (Flutter)

Android app for FixIt. Flutter 3.50 / Dart 3.14, Material 3, Provider for state, `http` for the API.

## Requirements

- Flutter SDK (stable) with the Android SDK configured
- The FixIt backend running (see [../backend/README.md](../backend/README.md))
- A phone on the same Wi-Fi as the PC

## Run on a phone

```bash
cd frontend
flutter pub get
flutter build apk --debug
# APK: build/app/outputs/flutter-apk/app-debug.apk
flutter install            # phone plugged in with USB debugging on; or copy the APK across
```

On first launch tap the **gear icon** (top-right of the login screen) and set the server address to `http://<PC-IP>:8086`
(default `http://192.168.3.13:8086`). It is remembered. Then sign in with a demo account, for example `anaya@fixit.demo` /
`Fixit@123`.

If it cannot connect, check that the backend is running, the phone is on the same Wi-Fi, the Windows firewall allows port 8086 and the IP
is current (`ipconfig`). The error screen has a "Change server address" button.

> Gradle note: `android/gradle.properties` sets `kotlin.incremental=false`. The project lives on a different drive from some plugin
> sources and Kotlin's incremental cache fails across drives without it.

## Demo walk-through (the brief's journeys)

1. Sign in as **Ira** (resident). The Home dashboard shows her requests from the backend.
2. Tap **+**: report a problem through the 4 steps. It appears in Jobs with status OPEN.
3. Open it: see the pipeline and the one-line history. Sign out and sign in as **Anaya**, then open **Me** and switch to **Technician**
   (the app turns dark).
4. Swipe the new request right to start work (OPEN to IN PROGRESS), open it, **Update status**, add a note and mark RESOLVED.
5. Try an illegal move: pick the locked **OPEN** or **RESOLVED** option from an in-progress request. The server refuses it and the sheet shows its message.
6. Switch back to **Resident**: the status, note and history are there, and the dashboard counts changed.

## Screens

| Screen | What it does |
|---|---|
| Login / Register | Email + password (register also takes a flat number), strength meter, server-address button |
| Home | Role-aware: pipeline bar of counts, urgent / SLA / done tiles, "needs attention" and latest requests |
| Jobs | Search, status chips with counts, priority filter; technicians can swipe cards to move status |
| Urgent | Unresolved requests that are HIGH priority or past SLA |
| Report wizard | Category photo tiles, details and room, urgency cards with fix-by targets, preferred date, review, success screen |
| Request details | Photo header, SLA banner, animated status pipeline, facts, description, history timeline |
| Update status | Technician sheet: all four statuses (illegal ones locked), work note, the server's refusal message |
| Me | Profile, **role switch** (demo accounts), stats, server address, sign out |

## Project structure

Layered architecture (the same one as SplitMate): a screen talks to a view model, the view model to a service, the service to a repository, the repository to the API client.

```
lib/
├── main.dart              composition root: builds the layers bottom-up and provides the view models
├── data/          HTTP and device storage only (api_client: JWT header, timeout, ApiException; local_storage: SharedPreferences)
│     api_client, local_storage
├── models/        plain data classes, one file per model, JSON parsing inside
│     auth_user, history_item, overview, repair_request
├── repositories/  one per API area: call the endpoints and turn JSON into models, nothing else
│     auth_repository, request_repository
├── services/      use-case logic (rules, filtering, ranking, session handling); built on repositories
│     auth_service, request_service, settings_service
├── viewmodels/    one ChangeNotifier per screen or feature; screens read these, never services or HTTP
│     auth_form_viewmodel, auth_viewmodel, create_request_viewmodel, dashboard_viewmodel, form_outcome, request_details_viewmodel, request_list_viewmodel, requests_viewmodel, server_settings_viewmodel, status_update_viewmodel
├── utils/         app_theme, constants, format, validators and similar helpers
│     app_theme, constants, dates, format, validators
├── widgets/       reusable UI pieces
│     common, pipeline
├── screens/       thin pages: draw the view model, forward taps to it
│     auth_screen, create_request_screen, dashboard_screen, home_shell, profile_screen, request_details_screen, requests_screen, server_dialog, status_sheet
```

Rules that keep the layers apart: only `data/api_client` imports `http`; only `data/local_storage` touches SharedPreferences; view-model actions return `null` (success) or a message to show, so screens never catch exceptions; screens keep only text controllers and animation controllers.

## How it behaves

- **Role-aware data**: the backend scopes every response to the caller's role. The app clears and reloads data when the role changes.
- **Legal moves come from the server**: `allowedNextStatuses` drives swipe actions and the sheet; the app never duplicates the state machine.
- **Errors**: `ApiException` carries the message, per-field validation errors, a network flag and the HTTP status. The wizard jumps to the
  step owning a rejected field; the status sheet shows the server's refusal; a retry screen and an offline banner cover connection problems.
- **Auth**: the JWT is saved on the device and validated with `/api/auth/me` on launch (a saved session is trusted if the server is
  unreachable). Any 401 signs out and clears data.
- **Android**: `INTERNET` permission and cleartext HTTP are enabled because the dev API is plain HTTP.

## Assets and tooling

`tools/fetch_assets.js` (repo root `tools/` folder) downloads the fonts and the category photos. It reads the Pexels API key from a file you
pass on the command line, so the key is never stored in the app or repo: `node tools/fetch_assets.js <path-to-key-file>`.
Photo credits are in [`assets/credits.json`](assets/credits.json).

## Checks

```bash
flutter analyze      # currently reports no issues
```

There are no automated tests yet, and the app has not been run on a physical device at the time of writing.
The app icon is still the default Flutter icon.

# CareCircle App (Flutter)

Android app for CareCircle. Flutter 3.50 / Dart 3.14, Material 3, Provider for state, `http` for the API.

## Requirements

- Flutter SDK (stable) with the Android SDK configured
- The CareCircle backend running (see [../backend/README.md](../backend/README.md))
- A phone on the same Wi-Fi as the PC

## Run on a phone

```bash
cd frontend
flutter pub get
flutter build apk --debug
# APK: build/app/outputs/flutter-apk/app-debug.apk
flutter install            # phone plugged in with USB debugging on; or copy the APK across
```

On first launch tap the **gear icon** (top-right of the picker) and set the server address to `http://<PC-IP>:8087`
(default `http://192.168.3.13:8087`). It is remembered. Then pick a family member and enter the PIN **1234**.

If it cannot connect, check that the backend is running, the phone is on the same Wi-Fi, the Windows firewall allows port 8087 and the IP is
current (`ipconfig`). The error screen has a "Change server address" button.

> Gradle note: `android/gradle.properties` sets `kotlin.incremental=false`. The project lives on a different drive from some plugin
> sources and Kotlin's incremental cache fails across drives without it.

## Demo walk-through (the brief's journeys)

1. Open the app and pick **Meera** (PIN 1234). Today shows her ring, the backend counts, and her tasks.
2. Tap **New task**, add "Pack the picnic" for **Tara**, due today. It appears on the Board, and on Tara's view in the member strip.
3. Switch the strip to **Tara**: the task is there and not under Aarav. This is the "not shown to the wrong person" check.
4. **Me**, then **Switch family member**, and pick **Aarav**. Open Tara's task and note the check is dimmed: he is not the assignee or a grown-up.
   Try to create a task for Tara: the other avatars show a lock, and the server would answer 403 anyway.
5. Switch to **Tara**, tap the check on her task: it springs, "+15 ⭐" floats up, the ring and counts move. Tap the check again to reopen it.
6. Complete a repeating task (for example "Water the balcony plants"): the next one is created, with the next person when it rotates.
7. Open **Family** to see the podium and streaks change.

## Screens

| Screen | What it does |
|---|---|
| Picker + PIN pad | Profile cards, 4-digit PIN with shake, lockout and attempts-left messages, server-address button |
| Today | Member strip, progress ring with a mood face, backend counts, streak and points, overdue / today / coming up / done today |
| Board | Member strip, search, Open / Done / All, grouped by due date |
| New task | Emoji categories, assignee bubbles (locked for kids), due-date chips and picker, points sizes, repeat and take-turns |
| Task page | Facts, notes, activity timeline, permission-aware actions (done, reopen, reassign, delete) |
| Family | Animated podium, every member's points, streak and open tasks, add member (grown-ups) |
| Me | Your card and stats, switch member, server address, refresh |

## Project structure

Layered architecture (the same one as SplitMate): a screen talks to a view model, the view model to a service, the service to a repository, the repository to the API client.

```
lib/
├── main.dart              composition root: builds the layers bottom-up and provides the view models
├── data/          HTTP and device storage only (api_client: JWT header, timeout, ApiException; local_storage: SharedPreferences)
│     api_client, local_storage
├── models/        plain data classes, one file per model, JSON parsing inside
│     activity, completion, member, overview, profile, task
├── repositories/  one per API area: call the endpoints and turn JSON into models, nothing else
│     auth_repository, household_repository, task_repository
├── services/      use-case logic (rules, filtering, ranking, session handling); built on repositories
│     auth_service, household_service, settings_service, task_service
├── viewmodels/    one ChangeNotifier per screen or feature; screens read these, never services or HTTP
│     add_member_viewmodel, auth_viewmodel, board_viewmodel, create_task_viewmodel, form_outcome, home_viewmodel, household_viewmodel, pin_viewmodel, server_settings_viewmodel, task_details_viewmodel, tasks_viewmodel, today_viewmodel
├── utils/         app_theme, constants, format, validators and similar helpers
│     app_theme, constants, dates, format
├── widgets/       reusable UI pieces
│     common, fx, member_strip, task_card
├── screens/       thin pages: draw the view model, forward taps to it
│     board_screen, create_task_screen, family_screen, home_shell, picker_screen, profile_screen, server_dialog, task_details_screen, today_screen
```

Rules that keep the layers apart: only `data/api_client` imports `http`; only `data/local_storage` touches SharedPreferences; view-model actions return `null` (success) or a message to show, so screens never catch exceptions; screens keep only text controllers and animation controllers.

## How it behaves

- **Permissions come from the server**: tasks carry `canComplete`, `canReopen`, `canReassign` and `canDelete` for the signed-in member, so the UI just follows them.
- **Backend counts**: the dashboard tiles and ring use `GET /api/tasks/summary?assigneeId=`, so they reflect saved data for the member being viewed.
- **Errors**: `ApiException` carries the message, per-field validation errors, a network flag and the HTTP status. Forms show field errors inline, the PIN pad shows
  attempts left or the lockout, and a retry screen plus an offline banner cover connection problems.
- **Auth**: the JWT is saved on the device and validated with `/api/auth/me` on launch (a saved session is trusted if the server is unreachable).
  Any 401 returns to the picker. The household refreshes quietly every 20 seconds so other members' changes appear.
- **Android**: `INTERNET` permission and cleartext HTTP are enabled because the dev API is plain HTTP.

## Assets and tooling

`tools/fetch_assets.js` (repo root `tools/` folder) downloads the font and two photos. It reads the Pexels API key from a file you pass on the
command line, so the key is never stored in the app or repo: `node tools/fetch_assets.js <path-to-key-file>`. Credits are in [`assets/credits.json`](assets/credits.json).

## Checks

```bash
flutter analyze      # currently reports no issues
```

There are no automated tests yet, and the app has not been run on a physical device at the time of writing. The app icon is still the default Flutter icon.

# SplitMate (Flutter app)

Record shared household expenses and see who owes whom. The app talks to the
SplitMate Spring Boot backend (separate repository).

## Run

1. Start the backend on port **8085** (see its README).
2. Then:

```powershell
flutter pub get
flutter run                 # Android emulator
flutter run -d chrome       # browser
```

Log in with a member email from the backend's `DataSeeder` and the demo
password `Password@123`.

## Backend URL

Set in `lib/data/api_client.dart`:

| Where the app runs | URL |
| --- | --- |
| Android emulator | `http://10.0.2.2:8085/api` |
| Browser | `http://localhost:8085/api` |

For a real phone over USB:

```powershell
adb reverse tcp:8085 tcp:8085
flutter run -d <device id> --dart-define=API_URL=http://localhost:8085/api
```

## Screens

Login, Dashboard, Add expense, Expense details (with delete), Expense list,
Balances, Members.

## Structure

```text
Screen -> ViewModel -> Service -> Repository -> ApiClient -> backend
```

| Folder in `lib/` | Contents |
| --- | --- |
| `screens/`, `widgets/` | What the user sees |
| `viewmodels/` | Screen state (`ChangeNotifier`, `provider`) |
| `services/` | App logic: login session, the member's group |
| `repositories/` | One class per part of the API, JSON to models |
| `data/` | `ApiClient`: URL, token, error messages |
| `models/` | Member, Expense, Balance, LoginResponse |
| `utils/` | Colours and category icons |

Category icons are guessed from the description; expenses have no category.

## Test

```powershell
flutter analyze
flutter test      # runs the whole flow against a pretend backend
```

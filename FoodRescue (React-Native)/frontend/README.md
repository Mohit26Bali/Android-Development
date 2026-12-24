# FoodRescue mobile app

React Native (Expo) + TypeScript app for FoodRescue. Donors publish surplus food, recipient organisations reserve it, and an operator marks it collected. It talks to the Spring Boot backend in `../backend`.

## Prerequisites

- Node.js 20 or newer (built with 22) and npm
- The **Expo Go** app on an Android phone (Play Store), or an Android emulator
- The backend running (see `../backend/README.md`)
- Phone and PC on the **same Wi-Fi** when using a real phone

## Setup and run

```powershell
cd frontend
npm install
copy .env.example .env.local      # then edit .env.local (see below)
npx expo start --port 8083        # any free port; 8081 is the default
```

Scan the QR code with Expo Go. For the emulator press `a` in the terminal.

### Backend address (`.env.local`)

| Variable | Meaning | Default |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Backend address. Real phone: `http://<PC Wi-Fi IP>:8080` (find the IP with `ipconfig`). Android emulator: `http://10.0.2.2:8080` | `http://10.0.2.2:8080` |
| `EXPO_PUBLIC_SHOW_DEMO_LOGINS` | `false` hides the quick demo login buttons | `true` |

Restart Expo after changing `.env.local`. The profile screen shows the address the app is using ("Server: ...").

## Demo accounts

Created by the backend on first start. Password for all: `Demo@1234`. The login screen has one-tap buttons for them.

| Role | Email | What they can do |
| --- | --- | --- |
| Donor | `donor@foodrescue.com` | publish donations, follow their status |
| Food bank (organisation) | `foodbank@foodrescue.com` | browse, reserve, see reservations |
| Shelter (organisation) | `shelter@foodrescue.com` | same, as a second organisation |
| Operator | `operator@foodrescue.com` | mark reserved donations collected |

New accounts: **Create an account** on the login screen (donor, or organisation chosen from the list).

## Demo script (about 3 minutes)

1. Log in as **Food bank**. Discover shows the seeded donations. Filter with the category chips.
2. Open a donation (details, allergen note), then **Reserve** with a pickup note. The confirmation shows the reference and pickup instructions.
3. Log out, log in as **Shelter**. The reserved donation is gone from Discover. (Opening it directly would show it is already reserved; the backend answers **409** to a second reserve.)
4. Log in as **Donor**, open **Donate**, publish a new donation. **My donations** shows its status.
5. Log in as **Operator**, open the waiting list, open a donation and **Mark as collected**.
6. Log in as **Food bank** again: **Reservations** shows it as Completed.

## Screens

| Role | Tabs | Screens opened from them |
| --- | --- | --- |
| Not logged in | Login, Create account | |
| Organisation | Discover, Reservations, Profile | Donation details (reserve), Reservation confirmation |
| Donor | My donations, Donate, Profile | Donation details (status only) |
| Operator | To complete, Profile | Donation details (mark collected) |

## How the code is organised

```text
src/
  screens/       10 thin screens: layout only
  components/    reusable pieces: common/ (button, field, card, chip, icon...),
                 donation/, reservation/, auth/, profile/, feedback/ (loading, empty, error views)
  hooks/         screen logic: useLoad (loading data), useReserve, useCreateDonation, ...
  context/       login state (AuthContext + authStore)
  services/      the backend calls: api.ts (one place for HTTP), one file per resource
  models/        TypeScript types matching the backend's JSON
  navigation/    stacks, role tabs, which part of the app to show
  theme/         brand colours, spacing, typography
  utils/         pure helpers: dates, validation, form rules, token reading
assets/          brand logos, the 12 duotone icons, stock photos (see below)
```

How a request flows: **screen** → **hook** (state, checks) → **service** (one function per endpoint) → **`api.ts`** (base URL, token, JSON, timeout, errors). Screens never call `fetch` directly.

Rules followed throughout:

- Small files, one job each. Screens only compose hooks and components.
- Logic without React (loading, login state, form rules) lives in plain files so it can be tested on its own.
- Every list screen has loading, empty, error (with "Try again") and pull-to-refresh states, plus a quiet reload when you come back to it.
- Forms are checked before sending; the backend's messages are mapped back onto the right fields.
- Errors always show readable text. Technical details are never shown to the user.
- Colours: green is the main action colour; orange is an accent only. Text/background pairs meet contrast 4.5 (3 for outlines and icons). Status always has a word as well as a colour.

## Login and security

- The login token is kept in the phone's secure storage (`expo-secure-store`), not plain storage.
- At start-up an expired saved login is dropped; if the backend rejects the token while you use the app you are logged out with a notice.
- The backend checks the token on every request and enforces each role's permissions. The app hiding a button is only convenience.

## Checks

```powershell
npx tsc --noEmit        # type check, must print nothing
npx expo export --platform android --output-dir ../dist-check   # bundles the app; delete the folder afterwards
```

## Troubleshooting

| Problem | Likely cause |
| --- | --- |
| "Cannot reach the server" | Backend not running, wrong `EXPO_PUBLIC_API_URL`, phone on another network, or Windows Firewall blocking port 8080. Check the "Server:" line on the Profile screen. |
| "The server took too long to answer" | Backend is starting or the PC went to sleep. |
| Logged out unexpectedly | The login lasts one hour. Log in again. |
| Changes to `.env.local` ignored | Stop Expo and start it again. |
| Tabs hidden under the Android buttons | Already handled (the bar adds the phone's bottom space). Report it if you still see it. |

## Stock photos and credits

`assets/stock/pexels/` holds free photos from Pexels, downloaded with `../fetch_pexels.py` (needs a Pexels API key in a local file, never committed). `credits.json` lists the photographers; Pexels asks that they are credited if the photos are shown in the app.

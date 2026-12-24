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
powershell -File scripts\start-phone.ps1      # real phone with Expo Go: finds this PC's Wi-Fi address itself
powershell -File scripts\start-emulator.ps1   # Android emulator: uses 10.0.2.2
```

The scripts set the backend address for you. To do it by hand instead: `copy .env.example .env.local`, edit it, then `npx expo start --port 8083` (any free port; 8081 is the default). Scan the QR code with Expo Go, or press `a` for the emulator.

### Backend address (`.env.local`)

| Variable | Meaning | Default |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Backend address. Real phone: `http://<PC Wi-Fi IP>:8080` (find the IP with `ipconfig`). Android emulator: `http://10.0.2.2:8080` | `http://10.0.2.2:8080` |
| `EXPO_PUBLIC_SHOW_DEMO_LOGINS` | `true` shows the quick demo login buttons on the login screen | `false` (hidden) |

Restart Expo after changing `.env.local`. The profile screen shows the address the app is using ("Server: ...").

## Demo accounts

Created by the backend on first start. Password for all: `Demo@1234`. Type them in on the login screen. (One-tap buttons exist but are hidden; set `EXPO_PUBLIC_SHOW_DEMO_LOGINS=true` in `.env.local` to show them.)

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

## Photos

Donors add a real photo of their food when they create a donation (camera or gallery, optional). It is uploaded to the backend after the donation is created and shown on the card and the details screen. There are **no stock pictures**: a donation without a photo shows a plain "No photo added" placeholder, so a photo is always the food it says it is. The seeded demo donations carry matching photos from Pexels (stored in the backend, `src/main/resources/seed-photos/`).

Needs `expo-image-picker`: run `npx expo install expo-image-picker` once, inside `frontend`.

## Extras for the demo

- **Impact strip** on Discover: donations rescued, organisations helped, available now (counts up).
- **Cancel reservation** in My reservations, for an organisation that cannot collect after all.
- **Edit and Withdraw** on a donor's own donation while it is still available (open it from My donations).
- **Help and food safety**: Profile tab, then "Help and food safety".

## Feel

Press feedback on every touchable, staggered list entrance, skeleton loading, a toast for "published", the animated reservation confirmation, a pulse on donations with under an hour left, and light haptics (choices, success, "someone else got it first"). Everything animated is switched off when the phone's reduce-motion setting is on. The motion settings are in `src/utils/motion.ts`.

# VenueHub app

The mobile app for VenueHub: browse facilities, see free slots and book one, with the promise that **a confirmed slot belongs to one member**. Built with Expo (React Native), TypeScript and Expo Router. It talks to the [backend](../backend/README.md) over JSON and a login token.

**Status:** sign-in, the three-step sign-up, the facility list and facility details, and the Account tab are built. Choosing a time and booking, My bookings, and the admin screens come next.

## Run it

1. **Start the backend** (MySQL running, `DB_PASSWORD` set):
   ```powershell
   cd ..\backend
   .\mvnw.cmd spring-boot:run
   ```
   If the build complains about the Java version, use JDK 17: `$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"`.
2. **Install the app's packages once:**
   ```powershell
   cd frontend
   npm install
   ```
3. **Start the app.** The script sets the backend address for you:
   ```powershell
   .\scripts\start-emulator.ps1      # Android emulator (reaches your PC at 10.0.2.2)
   .\scripts\start-phone.ps1         # a real phone with Expo Go (same Wi-Fi as the PC)
   ```
4. **Sign in** with a demo account (password `Demo@1234`). To show the accounts as quick-fill buttons, create `.env.local` containing `EXPO_PUBLIC_SHOW_DEMO_LOGINS=true` and restart.

| Account | Role |
|---|---|
| `mohit.bali@venuehub.com` | Admin |
| `sachin.suryawanshi@venuehub.com`, `vinod@venuehub.com`, `sai.vivek@venuehub.com` | Member |
| `guest@venuehub.com` | Member with no bookings or notifications, for showing empty screens |

Useful commands:

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the pure functions: password and phone rules, form checks, token reading (no phone or backend needed) |
| `npm run check` | Checks the layer rules, file sizes and header comments (needs only Node) |
| `npm run typecheck` | TypeScript, strict mode |
| `npm run icons` | Rebuilds the icon file from the design system's SVGs |

## Architecture: layers

Every screen follows the same path. Each layer only talks to the layer below it, and `npm run check` enforces it.

```
 app/ (routes)  ->  screens  ->  hooks  ->  services  ->  backend / phone storage
                       |           |            |
                  components    store        models, utils, theme (pure, used by everyone)
```

| Layer | Folder | Job | May import |
|---|---|---|---|
| Route | `app/` | One line per file: the file name is the address, and it points at a screen | screens, navigation |
| Navigation | `src/navigation/` | Fonts, splash screen, which screens exist while signed in or out | screens, store, hooks, components, theme |
| Screen | `src/screens/` | What the person sees: layout wired to a hook. No rules, no network | components, hooks, store, theme, models, utils |
| Component | `src/components/` | Reusable pieces (Button, TextField...) with no business logic | theme, models, utils |
| Hook | `src/hooks/` | Screen logic: form state, checks, calling services | store, services, models, utils |
| Store | `src/store/` | App-wide state: who is signed in | services, models, utils |
| Service | `src/services/` | The **only** code that touches the network or the phone's storage | models, utils |
| Util | `src/utils/` | Pure functions (validators, token reading) that are easy to test | models |
| Model | `src/models/` | Types that match the backend's records | nothing |
| Theme | `src/theme/` | Colours, spacing, text styles, fonts from the design system | nothing |

Why layers: a redesign touches only screens and components; a changed endpoint touches only a service; the rules in a hook can be changed without touching the layout. Each file does one job and stays short (the limit is 160 lines).

## File convention

Every file starts with a comment that says what it is and how it fits in:

```
/**
 * <FileName>: what it does, in one line.
 *
 * Layer:   which layer it belongs to
 * Uses:    what it depends on, and why
 * Used by: who depends on it, and how
 * Why:     the reason it exists or the design choice behind it
 */
```

## How sign-in flows through the layers

1. `app/(auth)/login.tsx` (route) shows `LoginScreen`.
2. `LoginScreen` (screen) draws the form with `TextField` and `Button` (components) and wires it to `useLogin` (hook).
3. `useLogin` checks the fields with `validateLogin` (util), calls `login` in `authService` (service), and on success calls `signIn` from the store.
4. `authService` sends the request through `api.ts`, the one place that calls the backend (adds the address, the token header, a timeout, and turns every failure into an `ApiError`).
5. `AuthContext` (store) keeps the token in memory for `api.ts`, saves the session with `sessionStorage` (secure storage on the phone) and updates the state.
6. `AppStack` (navigation) sees the state change and unlocks the `(app)` screens, so the person lands on `HomeScreen`. On the next start, `AuthContext` restores the saved session, unless the token has expired.

## How sign-up flows through the layers

Three short steps, each saved on its own, so a person who stops halfway carries on at their next sign-in.

| Step | Screen (route) | Hook | Service call | Saved |
|---|---|---|---|---|
| 1. Account | `SignUpScreen` (`/sign-up`) | `useSignUp` | `authService.register` | name, email, password. The password is checked as it is typed (bar and checklist, the same rules as the backend). The answer carries a token, so the person is signed in at once |
| 2. Contact | `ContactScreen` (`/contact`) | `useContactStep` | `profileService.saveContact` | phone (a fixed "+91" is shown in front, so only 10 digits are typed) and the address in three parts: house number and street, city, 6-digit PIN code (pre-filled if already saved) |
| 3. Interests | `InterestsScreen` (`/interests`) | `useInterestsStep` | `profileService.saveInterests` | any of six choices, or none with "Skip for now" |

Navigation has three states (`navigation/AppStack.tsx`), and only one group of screens exists at a time:

| State | Screens available |
|---|---|
| Signed out | `(auth)`: sign in, sign-up step 1 |
| Signed in, sign-up unfinished (`onboardingDone` false) | `(onboarding)`: steps 2 and 3 |
| Signed in, sign-up finished | `(app)`: the real app |

Step 3 sets `onboardingDone` in the saved session, and the router opens the app by itself.

## How the facility list flows through the layers

| Layer | File | Job |
|---|---|---|
| Route | `app/(app)/(tabs)/index.tsx` | the Facilities tab, at "/" |
| Screen | `FacilitiesScreen` | four states: loading (grey skeleton cards), failed ("Try again"), empty, and the cards. Pull down to refresh |
| Hook | `useFacilities` over `useAsyncData` | loads the facilities and the member's interests together; facilities that match the interests come first, marked "For you". If the profile cannot be read, the list still shows |
| Service | `facilityService` | `GET /facilities`, and turns the photo path into a full address (only this layer knows where the backend is) |
| Util | `utils/facilities` | the ordering rule and the words ("Up to 4 people", "06:00 to 22:00"), unit tested |
| Component | `FacilityCard`, `FacilityImage` | the card; a photo if there is one, otherwise the plan illustration for the type (court, meeting room, hall) |

Tapping a card opens `app/(app)/facility/[id].tsx` -> `FacilityDetailScreen` -> `useFacility`: the picture, type, description, where, opening hours, space and the house rules (shown before booking).

`useAsyncData` is the one generic loader behind every list and detail screen, so they all behave the same: loading, error with "Try again", pull-to-refresh, and a slow old answer never overwrites a fresh one.

## Folder map

```
frontend/
  app/                      route files, one line each
    _layout.tsx               -> navigation/RootLayout
    (auth)/login.tsx          -> screens/LoginScreen      (signed out)
    (auth)/sign-up.tsx        -> screens/SignUpScreen     (step 1)
    (onboarding)/contact.tsx  -> screens/ContactScreen    (step 2)
    (onboarding)/interests.tsx-> screens/InterestsScreen  (step 3)
    (app)/(tabs)/index.tsx    -> screens/FacilitiesScreen (Facilities tab, "/")
    (app)/(tabs)/account.tsx  -> screens/AccountScreen    (Account tab)
    (app)/facility/[id].tsx   -> screens/FacilityDetailScreen
  src/
    theme/        colors, spacing, typography, fonts
    models/       auth, profile, facility, health (types)
    utils/        validators, password, phone, address, facilities, token, usageOptions, demoAccounts
    services/     config, ApiError, api, authService, profileService, facilityService, healthService, sessionStorage
    store/        AuthContext
    hooks/        useAsyncData, useFacilities, useFacility, useProfile, useLogin, useSignUp, useContactStep, useInterestsStep, useServerStatus
    components/
      common/     Button, TextField, TextLink, StepIndicator, ScreenContainer, ScreenFrame, Logo, Icon, Illustration,
                  Shapes, Chip, InfoRow, BackButton, EmptyState, StatusBanner
      auth/       DemoLogins, PasswordStrength, OptionCard
      facility/   FacilityCard, FacilityImage, FacilitySkeleton
    screens/      LoginScreen, SignUpScreen, ContactScreen, InterestsScreen, FacilitiesScreen, FacilityDetailScreen, AccountScreen
    navigation/   RootLayout, AppStack, MemberTabs
  assets/         fonts and images from the design system
  tests/          unit tests for the pure functions
  scripts/        start-phone.ps1, start-emulator.ps1, check-structure.js, make-icons.js
```

## Settings

| Setting | Meaning |
|---|---|
| `EXPO_PUBLIC_API_URL` | Where the backend is. The start scripts set it. Without it the app uses `http://10.0.2.2:8090` (the emulator) |
| `EXPO_PUBLIC_SHOW_DEMO_LOGINS` | `true` shows the demo accounts on the sign-in screen. Off by default |

Only names that start with `EXPO_PUBLIC_` are visible inside the app, so no secret belongs in them. `.env.local` and `google-services.json` are git-ignored.

## Design

Colours, fonts, spacing and the six components come from the VenueHub design system: petrol for actions, marigold only for "yours", warm paper backgrounds, 48-point touch targets, a label above every field, and an error that is both a red border and a sentence. Dark mode comes after the must-have screens, as the design system says.

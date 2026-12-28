# VenueHub app

The mobile app for VenueHub: browse facilities, see free slots and book one, with the promise that **a confirmed slot belongs to one member**. Built with Expo (React Native), TypeScript and Expo Router. It talks to the [backend](../backend/README.md) over JSON and a login token.

**Status:** sign-in, the three-step sign-up, the facility list and details, booking (a pop-up calendar, free slots, confirm sheet), My bookings with cancelling, and the Account tab are built. Editing and moving a booking, and the admin screens, come next.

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
| `npm run icons` | Rebuilt the icon and drawing files from the design system's SVGs. The design system folder is no longer in the project (the generated `iconData.ts` and `illustrationData.ts` are the source now), so this command only works if you bring that folder back |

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

## How booking flows through the layers

| Step | Where | What happens |
|---|---|---|
| 1. Pick a day | `DateField` (a field that opens a calendar sheet: `CalendarGrid`, `utils/calendar`) <- `useAvailability`, `useBookingWindow` | tap the date to open a month calendar in a bottom sheet: today up to as far ahead as the server allows (`slotDaysAhead` from `GET /settings`, 60 days by default; later days are greyed and cannot be tapped), arrows to change month, today ringed, the chosen day solid. Choosing a day closes the sheet. The same field is used to move a booking, to block a period and to look at a facility's slots. Changing the day loads that day's free slots |
| 2. See free slots | `SlotGrid` / `SlotChip` <- `useAvailability` -> `bookingService.getAvailability` | the backend returns only slots that can be booked (inside opening hours, not started, not blocked, not taken) |
| 3. Tap a slot | `BookingSection` (screen part) opens `BookingSheet` | the sheet shows date and time, the facility, the free-cancellation line (the server's real cutoff, from `GET /settings`), how many people (never above the capacity) and an optional note |
| 3a. What is it for? | `BookingSheet` (chips) <- `usePurposes`, `useBookingForm` | asked only when the facility has purposes. The chosen purpose can SHORTEN the hours offered (`utils/bookings.allowedHours`): a class may be 2 hours in a hall that allows 8 |
| 3b. Choose how long | `BookingSheet` (the "How many hours?" stepper) <- `useBookingForm`, `utils/bookings.bookableHours` | shown only when the facility allows more than one hour. The choices run from 1 up to the facility's longest booking, cut short by the next taken hour. The sheet shows the whole range, such as "10:00 to 12:00" |
| 3c. Price | `BookingSheet` | shows the total (`utils/money`) and, if payment is on, "your slot is held for 10 minutes while you pay"; the button reads "Continue to pay ₹600" |
| 4. Book | `useBookingForm` -> `bookingService.createReservation` | the button is disabled while the request runs. The backend rechecks the slot under a lock |
| 5a. Success | `BookingSection` | the sheet closes, a green notice says what was booked with "See my bookings", and the grid reloads (that slot is gone) |
| 5b. Lost the race (409) | `BookingSection` | the sheet closes, a red notice says "That slot was just taken. Pick another time.", and the grid reloads to what is still free |
| 5c. Held, to be paid | `BookingSection` | a priced booking is only HELD: a blue notice says so with "Pay now" (to My bookings) |
| 6. My bookings | `MyBookingsScreen` <- `useMyReservations` | upcoming first (soonest first), then earlier; status words Confirmed, Awaiting payment, Expired, Cancelled, Past; refreshes whenever the tab is shown again. A confirmed booking is ONE tappable card (chevron) that opens its Change screen, so the list is not a wall of buttons; a marigold bar on the left edge marks a booking that is yours or held for you (the design system's "yours") |
| 6b. Allowance | `UsageCard` <- `useBookingUsage` -> `bookingService.getUsage` | "Your booking allowance" at the top of My bookings: a row per limit that is switched on (month, year, and week if enabled) with "3 of 8 used" and a bar. Full shows "Limit reached" in words. Reloads after a cancellation |
| 6c. Pay | `ReservationCard` <- `usePayment` -> `paymentService` | a booking awaiting payment shows "Pay within 09:41" (a countdown that ticks inside its own small component, `PayCountdown`, so the list does not redraw), the amount and a **Pay** button. With the demo provider one call completes the payment; with Razorpay the checkout page opens in the phone's browser and the list reloads when the app comes back. Giving up an unpaid booking is allowed at any time, from a quiet red "Give up" link |
| 6d. Change a booking | `EditBookingScreen` <- `useReservation`; `EditBookingForm` <- `useEditBooking`, `useFacility`; `MoveBookingSection` <- `useMoveBooking`, `useAvailability` | "Change booking" on a confirmed booking opens a screen with two parts. **Details**: how many people (never above the capacity) and the note, saved with one button ("Saved."). **Move to another time**: a day strip and only the starts with room for the whole booking, keeping its length and price; the booking's own hours count as free, so it can move one hour later. Moving closes at the same cutoff as cancelling (shown in words after that). A booking awaiting payment, cancelled, expired or past says why it cannot be changed |
| 6e. Profile | `AccountScreen` -> `EditProfileScreen` <- `useEditProfile`; `ChangePasswordScreen` <- `useChangePassword` | **Edit profile**: name, phone, address (same checks as sign-up) and what you use VenueHub for, saved with one button. The server has three separate saves (name, contact, interests), so they run one after another and stop at the first problem, shown under its box; the email cannot be changed. **Change password**: current password, new password (strength list, same rules as sign-up) and again. A wrong current password is a 401 with a field error, and the app does NOT sign the member out for it (`api.ts` only signs out on a 401 that has no field error) |
| 7. Cancel | `CancelBookingSection` (the last part of the Change booking screen) <- `useCancelReservation` -> `bookingService.cancelReservation` | asks "Cancel this booking?" first, naming the refund for a paid booking (the red choice is the destructive one). Offered only before the cutoff; afterwards the section says "Cancelling closed". If the server refuses, the reason stays on screen; on success the screen closes |

**Times:** the backend sends UTC; `utils/time.ts` shows them in the venue's time (Asia/Kolkata, UTC+5:30), so a 10:00 slot reads 10:00 on every phone whatever its own timezone. **The backend decides everything that matters**; the app only asks and shows the answer.

## How the administrator's screens flow through the layers

An administrator signs in with the same screen; the login answer carries `role: "ADMIN"` and `navigation/RoleTabs` shows **Reservations, Block slots, Facilities, Account** instead of the member's tabs. (Hiding tabs is convenience only: every `/admin/**` call is refused with 403 for a member by the backend.)

| Step | Where | What happens |
|---|---|---|
| 1. All bookings | `AdminReservationsScreen` <- `useAdminReservations` -> `adminService.listAllReservations` | everyone's bookings with the member's name, newest first; filter All / Confirmed / Cancelled (`ChoiceChips`); says "Showing the latest 50 of N" when there are more |
| 2. Cancel any booking | `useAdminCancel` -> `adminService.cancelAsAdmin` | asks first and names the member, who is notified. No cutoff applies to an administrator |
| 3. Block a period | `BlockSlotsScreen` <- `useBlockForm` -> `adminService.createBlock` | pick a facility, a day, a start and an end hour (plus/minus buttons, the end is always after the start) and a reason |
| 4. Booking inside the period | `useBlockForm` | the server answers 409 ("A confirmed booking falls inside this period") and the sentence is shown; blocking never cancels anyone silently |
| 5. Remove a block | `useBlocks` -> `adminService.removeBlock` | the period becomes bookable again; the list reloads |

| 6. Facilities | `AdminFacilitiesScreen` <- `useAdminFacilities` -> `adminService.listAdminFacilities` | every facility, including switched-off ones (marked "Switched off" in words), with its price, longest booking and hours. Tap one to change it, or "Add a facility" |
| 7. Edit or add a facility | `FacilityEditScreen` <- `useFacilityEditor`, `utils/adminForms` -> `adminService.saveFacility` | name, kind, description, place, most people, **price per hour** (typed in rupees, sent as paise with no floating point), **longest booking**, opening and closing time (24-hour), rules, and "Offer to members". Numbers are checked before sending; the server's refusals appear under the right box (for example switching off a facility that still has bookings coming). Changes apply to new bookings only |
| 8. Booking purposes | `AdminPurposesScreen`, `PurposeEditScreen` <- `useAdminPurposes`, `usePurposeEditor` -> `adminService.savePurpose` | opened from the Facilities tab. Add or change what a booking can be for, where it applies (any facility or one kind) and its longest booking; switch one off instead of deleting it |

| 9. Photo | `PhotoSection` <- `useFacilityPhoto` -> `photoPicker` (phone) and `adminService.uploadFacilityPhoto` | on a saved facility: "Choose a photo" (library) or "Take a photo" (camera). Cropped to 3:2, compressed, sent as raw bytes, and saved the moment it is chosen. The server checks the real file type and the 5 MB limit. Needs `npx expo install expo-image-picker` once |
| 10. Slots | `AdminSlotsScreen` <- `useAdminSlots` -> `adminService.listAdminSlots / createSlots` | opened from "Look at its slots" on the edit form: pick a day and see every hour as Free, Booked (with who), Blocked (with why), Closed or Past. "Make slots for this day" and "Make the next 14 days" are for the rare empty day; making them again never creates copies |

Slots are normally made by themselves: when a facility is created, and by `SlotTopUpJob` every hour (so the 14-day window keeps rolling forward without a restart).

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
    (app)/(tabs)/bookings.tsx -> screens/MyBookingsScreen (My bookings tab)
    (app)/(tabs)/account.tsx  -> screens/AccountScreen    (Account tab)
    (app)/facility/[id].tsx   -> screens/FacilityDetailScreen
  src/
    theme/        colors, spacing, typography, fonts
    models/       auth, profile, facility, booking, settings, health (types)
    utils/        validators, password, phone, address, facilities, time, bookings, token, usageOptions, demoAccounts
    services/     config, ApiError, api, authService, profileService, facilityService, bookingService, settingsService, healthService, sessionStorage
    store/        AuthContext
    hooks/        useAsyncData, useFacilities, useFacility, useAvailability, useBookingForm, useMyReservations,
                  useCancelReservation, useSettings, useProfile, useLogin, useSignUp, useContactStep, useInterestsStep, useServerStatus
    components/
      common/     Button, TextField, TextLink, StepIndicator, ScreenContainer, ScreenFrame, Logo, Icon, Illustration,
                  Shapes, Chip, InfoRow, BackButton, EmptyState, StatusBanner, StatusBadge, Stepper
      auth/       DemoLogins, PasswordStrength, OptionCard
      facility/   FacilityCard, FacilityImage, FacilitySkeleton
      booking/    DateField, CalendarGrid, SlotChip, SlotGrid, BookingSheet, ReservationCard
    screens/      LoginScreen, LockScreen, SignUpScreen, ContactScreen, InterestsScreen, FacilitiesScreen, FacilityDetailScreen, BookingSection, MyBookingsScreen, NotificationsScreen, AccountScreen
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

Colours, fonts and the logo come from the VenueHub branding kit: teal `#0E7C70` for actions (the kit's brighter `#20B8A5` is used for decoration only because white text on it fails contrast), navy `#142B3B` for anchors (sign-in band, price pills), amber for "yours", ivory `#F6F4EE` backgrounds. Headings are Manrope, body text is Inter (TTFs in `assets/fonts`). The doorway logo is an SVG (`Logo.tsx`); the app icon and splash are regenerated from it by `scripts/make-brand-assets.py`. Spacing and the six components come from the earlier design system: 48-point touch targets, a label above every field, and an error that is both a red border and a sentence. Dark mode comes after the must-have screens, as the design system says.

## The assistant (floating chat)

Members see a doorway-shaped assistant floating over the tab screens (drag it anywhere, it snaps to an edge). Tapping it opens a bottom sheet: a greeting, quick questions, and answers with booking and facility cards drawn from real data. Files: `components/chat/*` (Mascot, FloatingAssistant, ChatSheet, ChatMessage, the two cards, TypingDots), `hooks/useChat.ts`, `services/chatService.ts`, `navigation/ChatLauncher.tsx` (mounted by `RoleTabs` for members only). The backend does the thinking (see `docs/DESIGN_DECISIONS.md` #68 to #70); the app only sends the question and the last 8 turns.

## Motion, haptics and pictures

- **Motion** (`src/components/motion/`): `PressScale` (squash on press, optional haptic), `FadeInUp` (staggered entrance), `Pop`, `Wiggle` (the unread bell), `Shimmer` (loading skeletons), `BrandGradient` (navy to deep teal with drifting tickets), `CelebrationModal` (after a booking or demo payment). All use React Native's Animated and stop when the phone's "Remove animations" setting is on (`useReduceMotion`).
- **Haptics** (`haptics.ts`): light tick on buttons and cards, selection click on slots, days and chips, success and error patterns.
- **Pictures** (`assets/art`, named in `components/common/art.ts`): 15 empty-state and moment pictures. `EmptyState` takes either one of these or an older plan drawing.
- **Packages for these:** `npx expo install expo-haptics expo-linear-gradient expo-local-authentication`. All work in Expo Go. Push and Razorpay checkout need a development build.
- **Fingerprint sign-in:** Account switch (asks the password once), button on the sign-in screen, optional lock on app start. Details in `docs/DESIGN_DECISIONS.md` #57.
- **Home screen:** welcome banner with the notifications bell, search, type chips and a sort sheet.

## Shared look and feel (from the design review)

- **Press feedback:** every tappable thing reacts when pressed: a light petrol tint, plus the system ripple on Android (`theme/feedback.ts`, `pressedBackground`, `ripple`, `pressedOpacity`).
- **Bottom sheet:** `components/common/BottomSheet.tsx` is the booking sheet's panel: a drag handle, swipe down to close, slides in over 250 ms and out over 200 ms, instant if the phone's Reduce Motion is on. Built from React Native's own Modal, Animated and PanResponder (nothing to install).
- **Keyboard:** every screen with text boxes uses one constant, `KEYBOARD_BEHAVIOR` ("padding"), because Android draws edge to edge in this SDK and no longer shrinks the window itself. It has not been tried on a device yet; if a box is hidden by the keyboard, change that one constant.
- **Loading:** `RowSkeleton` (plain rows) for lists and forms; `FacilitySkeleton` (a card with a picture) only for the facility list and page.
- **Quiet destructive choices:** `TextLink tone="danger"` (red text link) for "Give up" and the administrator's "Cancel booking", so a long list is not a column of red buttons.

# TransitTrack mobile design

Plan for the app, made with the `mobile-taste` skill.

## App Read

A **field utility** for shuttle riders: used standing up, one-handed, in sunlight, for a few seconds at a time.
Look: transit signage. Large, high contrast, and built from the route colours.
The app's own colours are the *Modern Transit* palette: navy, route blue, teal and amber on a near-white background.

- Platforms: Android first (your phone), iOS should work. **Expo Go only, no native build.**
- Posture: one brand on both, with native navigation.
- Dials: expression **7**, motion **5** (raised after the first version looked too plain), density **4**.

## Nav Read

```
platforms: Android first-class, iOS best-effort, web none
tabs (4): Now · Map · Routes · Alerts
Now
  Now                    saved stop and route, answered at once
  -> RouteDetails (push)
Map
  Map                    all routes and live buses; tap a stop for its next buses
  -> RouteDetails (push)
Routes
  RouteList              search and filter
  -> RouteDetails (push) The Line, stops, times
Alerts
  ReportList             filter by status
  -> ReportDetails (push) history; operator buttons in operator mode
modals:
  PickCommute            choose route, then stop
  ReportIssue -> ReportSent (its one internal push)
  Ride                   explain -> share -> thank you
  SignIn <-> SignUp
pushed from Account: MyReports
sharing bar: above the tabs for as long as a ride is shared, with a Stop button
sheets: none
demo controls: a bar under The Line (not a sheet, which would cover the line it changes)
entry points: ReportIssue from RouteDetails and Alerts; Account from the Now header
android back: default; ReportIssue confirms before throwing away typed text
max taps to any core screen: 2
```

- **Four tabs:** the things riders come back for. Settings and the account are not a tab.
- **No floating button:** most visits are to look, not to create. Reporting starts on a route, where it can be filled in.
- **Operator controls** appear on a report when an operator is signed in.
- **No sign-in wall:** an account is asked for only at the moment it is needed, with the reason.
- Bends one rule: the skill prefers Expo Router. We use React Navigation, as in the brief's folder list and FoodRescue.

## Colour means certainty

Every route has its own colour. The panel behind the answer shows it in full when the bus is live, and it **drains to dark** (`#141D33`, darker than the brand navy, so it is not taken for route N1)
as we know less: live 100%, less sure 60%, estimated 28%, timetable 0% (`src/theme/color.ts`).
A report that is sent uses the full colour; one still waiting on the phone is dark. The word and the shape always say the same.

| Route | Colour | White text on it |
|---|---|---|
| S1 | `#0A6F7D` | 5.9:1 |
| S2 | `#A8286F` | 6.6:1 |
| S3 | `#6A3FB5` | 7.0:1 |
| S4 | `#8A4B14` | 6.8:1 |
| N1 | `#2B4170` | 10.0:1 |

## Logo

The files are in `Docs/logo`. It is the app icon and the splash screen, and stands on the welcome screen. It is not on the Now screen:
there the time comes first. Where there is no route, the panel is the logo's blue (`#1D4ED8`): the welcome screen and the account.
The logo's bright amber is not used in the app, because amber means "getting old" there.

## Signature element: The Line

A vertical strip of the route with the bus on it. The marker is drawn from `vehicle.metres` to `vehicle.reachMetres`,
so **it stretches as the data gets older**. Solid = live, stretched = ageing, dashed = estimated, hollow = timetable.
On the Now screen it lies flat inside the panel; on the route screen it stands upright with times next to it.

## Tokens

Contrast was calculated against both background and surface. The lowest is 4.8:1 (4.5:1 is the usual minimum for text).

| Token | Light | Dark | Use |
|---|---|---|---|
| background | `#F8FAFC` | `#0A1020` | |
| surface | `#FFFFFF` | `#172138` | |
| text | `#172554` | `#EEF3FC` | Navy. Also the fill of buttons and chosen things, so they do not fight the routes |
| muted | `#475569` | `#A6B3CB` | |
| action | `#1D4ED8` | `#93B4FF` | Small accents such as the chosen stop |
| live | `#0F766E` | `#2DD4BF` | Live data only |
| ageing | `#B45309` | `#F5B544` | Data getting old |
| alert | `#C81E1E` | `#FF9489` | Disruptions only |

- Every level also has its own word and shape, never colour alone.
- Spacing 4, 8, 12, 16, 24, 32. Screen padding 20. Radius 8 (controls), 16 (cards) and 28 (panels). Touch targets at least 48.
- Font: Anek (Latin now; Devanagari is in the same family for later); numbers with fixed width.
- Haptics: choosing an option, and success or failure of a report. Nothing else.

**Risks taken on purpose:** a custom font (needs loading before the first screen), and showing doubt openly
(some people may prefer one confident wrong number).

## Rules for every screen

Skeleton while loading, composed empty state, inline error with retry, pull to refresh, last known data when offline.
Reduced motion respected. No emoji icons, no gradients, no pop-up alerts except to confirm discarding.
Anything simulated shows the word **Simulated**.

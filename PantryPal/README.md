# PantryPal: Smart Kitchen & Grocery Companion

Reduce food waste, avoid duplicate purchases and make grocery planning easier.
PantryPal answers three questions for a household: **What do we have? What is expiring? What should we buy?**
It also suggests **what to cook tonight**, ranking recipes by what you own and what needs using up first.

Built for the Flutter + Spring Boot 8-hour hackathon (Assignment 1).

| Part | Folder | Stack |
|---|---|---|
| Mobile app | [`frontend/`](frontend/README.md) | Flutter 3.50 / Dart 3.14, Material 3, Provider |
| REST API | [`backend/`](backend/README.md) | Java 17, Spring Boot 3.5, Spring Data JPA, Spring Security (JWT), MySQL 8.4 |
| API reference | [`docs/API.md`](docs/API.md) | every endpoint with sample JSON |

## Features

**Pantry**
- Add, edit and remove items with category, quantity, unit, expiry date and a low-stock level.
- Expiry status (fresh / expiring soon / expired / no expiry), days left, a freshness percentage and low-stock
  flags are all **computed by the backend**, so every screen agrees.
- Search, filter by category or low stock, swipe left for "used up" (with undo), swipe right to add to the shopping list.

**Dashboard**
- Animated pantry-health ring, count-up stat cards, a "Use soon" list and a "Cook tonight" teaser.
- "% of food saved" score from a consumption log (removed in date = saved, removed after expiry = wasted).

**Cook**
- Swipeable recipe cards ranked: fully cookable first, then recipes that rescue the most expiring food.
- **Expired food is never counted as available.**
- Ingredient checklist, "add missing to shopping list", and a full-screen step-by-step cook mode that finishes by asking which items you used up.

**Shopping list**
- Quick add, restock suggestions from low-stock items, tick to buy (instant, optimistic), swipe to remove,
  and move a bought item into the pantry.

**Expiring soon**
- 3 / 7 / 14 day window from the backend, with already-expired items called out separately.

**Accounts**
- Register and sign in with email and password. BCrypt-hashed passwords, JWT bearer tokens (12 h), session
  restore on launch, automatic return to login when a token expires.

**Mobile polish**
- Real photos (Pexels), shimmer skeletons, pull-to-refresh, empty / error / offline states, haptics,
  hero transitions, confetti celebrations, dark mode, editable server address for a phone on Wi-Fi.

## Architecture

```
Flutter app ──HTTP/JSON + Bearer JWT──► Spring Boot (port 8082) ──JPA──► MySQL (pantrypal)
  screens → AppState/AuthState → ApiClient     controller → service → repository → entity
```

- App: screens never call HTTP directly; `ApiClient` maps every failure to an `ApiException`
  (network / validation / auth), which the UI turns into friendly messages.
- API: controller → service → repository → entity packages, DTOs (records) at the edge, one
  `GlobalExceptionHandler` for readable JSON errors.

## Quick start

1. **Database:** MySQL running locally (the schema is created automatically).
2. **Backend:** see [backend/README.md](backend/README.md). Copy `config/application.properties.example`,
   fill in your MySQL password and a JWT secret, then `mvn package` and `java -jar target/pantrypal-backend-1.0.0.jar`
   **from the `backend` folder**.
3. **App:** see [frontend/README.md](frontend/README.md). `flutter build apk --debug`, install on a phone on the
   same Wi-Fi, and set the server address to `http://<PC-IP>:8082`.
4. Sign in with a demo account (below).

### Demo accounts

Password for all three: `Pantry@123`. They share one household pantry.

| Name | Email |
|---|---|
| Zoya Siddiqui | zoya@pantrypal.demo |
| Kabir Menon | kabir@pantrypal.demo |
| Tanvi Oberoi | tanvi@pantrypal.demo |

A fresh database is seeded with 40 pantry items (fresh, expiring, expired, low stock, no-expiry), an 8-item
shopping list and a short consumption history. Dates are relative to today, so every state is always visible.

## Ports and addresses

| What | Value |
|---|---|
| API port | **8082** (8081 is reserved for Jenkins) |
| API base path | `/api` |
| Phone base URL | `http://<your PC's Wi-Fi IP>:8082` |

## Status and honest limits

Verified:
- The backend was exercised with `curl`: auth (200 / 400 / 401 / 409), pantry create 201 / update 200 / delete 204 then 404,
  validation errors, expiring and stats endpoints, recipe ranking, and the seeded summary numbers.
- The app compiles (`flutter analyze` is clean) and a debug APK builds.

Not yet done:
- **The app has not been run on a physical phone**, so the UI and gestures are untested on a device.
- There are no automated tests (unit or widget).
- Demo CORS is fully open and the API is plain HTTP. Tighten both before any real deployment.
- Recipes are a built-in catalogue (10 recipes) rather than a database table.

## Credits

Photos are from [Pexels](https://www.pexels.com). Photographer credits are in
[`frontend/assets/credits.json`](frontend/assets/credits.json). The logo and icon are in `frontend/branding/`.

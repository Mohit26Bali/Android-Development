# QuickCart Analytics (React Native)

Charts for **customers** (their own orders) and **admins** (all orders).
Everything for this feature lives in `src/features/analytics/`, apart from two
tiny route files in `src/app/`.

| Who | Screen | Opens from |
| --- | --- | --- |
| Customer | `/analytics` (My Analytics) | 📊 Analytics in the customer action bar |
| Admin | `/admin-analytics` (Admin Analytics) | 📊 Analytics in the admin action bar |

The two are separate: separate routes, separate services, separate API paths,
and the backend refuses a customer on admin URLs (403) and the other way round.

## What each screen shows

**Customer** (`CustomerAnalyticsScreen`)

1. Spending by category: interactive donut + legend (last 12 months)
2. Order value over time: bar chart with **Daily / Weekly / Monthly**
3. Monthly spending: interactive donut + legend (last 12 months)
4. Three summary tiles: spent, orders, average order

**Admin** (`AdminAnalyticsScreen`)

1. Order statistics: number of orders of all customers, **Daily / Weekly / Monthly**
2. Revenue: combined order value of all customers, month by month (last 12 months)
3. Three summary tiles: revenue, orders, average order

Tap a slice or a bar to see its details. Tap it again to let go.

Rules that apply everywhere:

- **Cancelled orders are never counted.**
- Daily = last 14 days, Weekly = last 12 weeks (Monday to Sunday), Monthly = last 12 months.
- Days, weeks and months without orders are still drawn, with zero.
- Money is in rupees: `₹4,89,008` in full, `₹4.9L` on axes.

## Packages

| Package | Version | Used for |
| --- | --- | --- |
| `react-native-gifted-charts` | ^1.4.83 | the donut (`PieChart`) and the bars (`BarChart`) |
| `react-native-svg` | 15.16.0 | drawing, needed by the chart library |
| `expo-linear-gradient` | ~58.0.4 | needed by the chart library |

Install (from the `QuickCart` app folder). `expo install` picks the versions
that match your Expo SDK:

```bash
npx expo install react-native-svg expo-linear-gradient
npm install react-native-gifted-charts
```

Then restart Expo with a cleared cache, so the new routes are picked up:

```bash
npx expo start -c
```

## Folder map and what each file does

```text
src/
  app/
    analytics.tsx            route /analytics  -> CustomerAnalyticsScreen
    admin-analytics.tsx      route /admin-analytics -> AdminAnalyticsScreen
    _layout.tsx              both routes are registered inside <Stack>
    products.tsx             the 📊 Analytics buttons (customer + admin action bars)
  features/analytics/
    types/analytics.ts            shapes of the API answers (mirror the backend DTOs)
    services/analyticsService.ts  the 5 API calls (token, errors, 401/403)
    hooks/useAnalyticsData.ts     loads one chart: data, loading, error, reload
    utils/chartColors.ts          every colour, in one place
    utils/chartFormat.ts          ₹ formatting, "27 orders", "90.1%"
    utils/chartData.ts            API answer -> bars; "Last 14 days" subtitles
    components/
      AnalyticsHeader.tsx         back button + title
      ChartCard.tsx               white card: title, loading / error / empty states
      PeriodSelector.tsx          Daily | Weekly | Monthly buttons
      StatTile.tsx                small summary box
      DonutChart.tsx              interactive donut (tap a slice)
      LegendList.tsx              colour key under a donut
      TrendChart.tsx              interactive bar chart (tap a bar)
    screens/
      CustomerAnalyticsScreen.tsx
      AdminAnalyticsScreen.tsx
```

How the pieces fit:

```text
screen --uses--> useAnalyticsData(loader) --calls--> analyticsService --HTTP--> backend
screen --draws-> ChartCard { PeriodSelector, DonutChart + LegendList | TrendChart }
```

Each chart loads on its own, so one failing chart (with its own "Try Again")
does not hide the others. A chart reloads when its screen comes into view and
when its period changes.

## API

All calls need the login token (`Authorization: Bearer ...`). The user is read
from the token on the server. No call ever sends an email or user id.

| Call | Endpoint | Role | Returns |
| --- | --- | --- | --- |
| `getCategorySpending()` | `GET /api/analytics/customer/category-spending` | CUSTOMER | `CategorySpendingResponse` |
| `getCustomerOrderTrend(period)` | `GET /api/analytics/customer/order-trend?period=DAILY\|WEEKLY\|MONTHLY` | CUSTOMER | `TrendResponse` |
| `getMonthlySpending()` | `GET /api/analytics/customer/monthly-spending` | CUSTOMER | `MonthlySpendingResponse` |
| `getAdminOrderStats(period)` | `GET /api/analytics/admin/order-stats?period=...` | ADMIN | `TrendResponse` |
| `getAdminRevenue()` | `GET /api/analytics/admin/revenue` | ADMIN | `RevenueResponse` |

Errors: no token or 401 -> back to Login. 403 -> "You do not have access to
these analytics." A bad `period` -> 400 "period must be DAILY, WEEKLY or MONTHLY".

Backend files (in `quickcart-backend`): `AnalyticsController`, `AnalyticsService`,
`AnalyticsPeriod`, `AnalyticsResponses` (DTOs), the analytics queries in
`OrderRepository` and `OrderItemRepository`, and the two rules in `SecurityConfig`.

## Navigation

1. `src/app/analytics.tsx` and `src/app/admin-analytics.tsx` re-export the screens.
   Expo Router turns each file name into a route.
2. `src/app/_layout.tsx` registers both as `<Stack.Screen>` **inside** `<Stack>`
   (outside it, the app crashes), with `headerShown: false` because the screens
   draw their own header.
3. `products.tsx` has an `ActionItem` (📊 Analytics) in each action bar:
   `router.push("/analytics" as never)` for customers and
   `router.push("/admin-analytics" as never)` for admins. `as never` is needed
   until Expo has been restarted with `-c` and typed routes know the new paths.

## Running it

```powershell
# backend (QuickCart backend folder), on a free port
$env:PORT="8095"; ./mvnw spring-boot:run

# app (QuickCart React Native folder)
$env:EXPO_PUBLIC_API_PORT="8095"; npx expo start -c --port 19000
```

Log in as a customer to see My Analytics, and as the admin to see Admin Analytics.

## Changing things

- **Colours**: `utils/chartColors.ts`.
- **How far back each period looks**: `AnalyticsPeriod.java` (`DAILY(14)`, `WEEKLY(12)`, `MONTHLY(12)`).
- **Which orders count**: `EXCLUDED` in `AnalyticsService.java`.
- **A new chart**: add a DTO + endpoint on the backend, a type and a call here,
  then use `useAnalyticsData` with `ChartCard` and a `DonutChart` or `TrendChart`.

## Checks that exist

- Backend: `AnalyticsPeriodTest` and `AnalyticsServiceTest` (16 tests,
  `./mvnw test -Dtest="Analytics*Test"`).
- The five endpoints were called against a copy of the database: role rules
  (200 / 401 / 403), bad period (400), and totals compared with plain SQL.
- App: `npx tsc --noEmit` is clean, and `npx expo export --platform android` bundles.

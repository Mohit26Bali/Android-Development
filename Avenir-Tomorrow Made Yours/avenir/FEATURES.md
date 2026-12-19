# Avenir Bank: what the app does now

`AppFlows.txt`, `AvenirBank.txt` and `PresentationNotes.md` describe the first version
(login, accounts, transfer, history, admin read-only). This file covers everything added since.
Read it together with them.

Both sides keep the same layers:

- App: Screen -> ViewModel -> Service -> Repository -> ApiClient
- Backend: Security -> Controller -> Service -> Repository -> MySQL

Money is always a `BigDecimal` on the server (2 decimals) and is sent to the server as text.

## Run it

- Backend: from `backend/`, with `DB_PASSWORD` and `JWT_SECRET` in `local.properties`, run `./mvnw spring-boot:run` (port 9090).
  Swagger: http://localhost:9090/swagger-ui/index.html
- App on the emulator: `flutter run` (reaches the PC at 10.0.2.2).
- App on a real phone: `adb reverse tcp:9090 tcp:9090`, then
  `flutter run --dart-define=API_URL=http://localhost:9090/api`
- Tests: `flutter test` in `app/` (18 tests), `./mvnw test -Dtest=EmiCalculatorTest` in `backend/`.
- Sample logins: `louis@avenir.com`, `chloe@avenir.com`, `hugo@avenir.com` with `Password@123`;
  admin `admin@avenir.com` with `Admin@123`.

The database upgrades itself when the backend starts (new tables and columns; `SchemaFixer`
relaxes two old NOT NULL columns and widens `kind`). Nothing is deleted.

## Customer features

| Feature | Where in the app | Main endpoints |
|---|---|---|
| Sign up (strong password rules) | Login screen -> "Create an account" | `POST /api/auth/register` |
| Profile, edit name/phone, change password | Profile tab | `GET/PUT /api/profile`, `POST /api/profile/password` |
| App lock with a 4 digit PIN | Profile tab -> App lock | on the phone only |
| Transfer (password to confirm): to a payee, to a new account, between my accounts | Home -> Transfer | `POST /api/transfers` |
| Saved payees | Home -> Payees | `GET/POST /api/beneficiaries`, `DELETE /api/beneficiaries/{id}` |
| Deposit and withdraw | Home -> Cash -> Deposit money / Withdraw cash | `POST /api/accounts/{id}/deposit`, `.../withdraw` |
| Statement with filters and totals | Home -> History | `GET /api/accounts/{id}/transactions?type&from&to&q` |
| Debit cards: freeze, limits, test purchase | Cards tab | `GET /api/cards`, `POST .../freeze`, `.../unfreeze`, `PUT .../settings`, `POST .../pay` |
| Notifications and unread badge | Home -> bell | `GET /api/notifications`, `POST .../read`, `.../read-all` |
| Spending insights (charts) | Insights tab | `GET /api/insights` |
| Fixed deposits | Home -> Deposits | `GET /api/deposits/rates`, `GET/POST /api/deposits`, `POST .../close` |
| Loans of 4 types (personal, home, car, education), EMI calculator | Home -> Loans -> choose a type | `GET /api/loans/types`, `GET /api/loans/emi?type=`, `GET/POST /api/loans`, `POST .../pay` |
| Bill payments (electricity, water, mobile, internet, TV) | Home -> Bills -> choose a bill | `GET /api/bills/categories`, `POST /api/bills/pay` |
| Contact us: details, quick answers, write to the bank, see your messages | Contact tab | `GET/POST /api/support` |
| Savings goals | Home -> Goals | `GET/POST /api/goals`, `POST .../add`, `POST .../withdraw`, `DELETE /api/goals/{id}` |

## Admin features

Overview numbers, search, and block or unblock an account:
`GET /api/admin/summary`, `POST /api/admin/accounts/{id}/block`, `.../unblock`.
A blocked account cannot send, receive, deposit, withdraw, pay by card or open deposits and loans.
The customer gets a notification.

## The eight services on Home

Transfer, Cash, Payees, History, Deposits, Loans, Bills, Goals. Four of them hold sub-services and
open a page of photo cards first (`ServiceHubScreen`): Transfer (3), Cash (2), Loans (4), Bills (5).
The Home screen also has an auto-sliding carousel of six promo cards that open these services.
Photos are in `app/assets/promo/`, from Pexels, with credits in `CREDITS.txt`.

## Contact tab

The fourth tab. It shows phone, email and address (made up; tap one to copy it), a "Lost or stolen
card?" shortcut to Cards, five quick answers, and a form that sends a message to the bank. Messages
are saved in `support_tickets` with status OPEN or RESOLVED, and a customer sees only their own.
At most 5 open messages at a time, and each one creates a notification. There is no admin screen for
reading them yet.

## Opening another account

The first account is opened at sign-up with no questions. Any later account needs: the password,
fewer than 5 accounts, no blocked account, and for a Current account a phone number in the profile.

## Loan types

| Type | Rate | Amount | Months |
|---|---|---|---|
| Personal | 10.5% | 1,000 to 100,000 | 3 to 60 |
| Home | 8.0% | 20,000 to 500,000 | 12 to 240 |
| Car | 9.0% | 5,000 to 200,000 | 12 to 84 |
| Education | 7.0% | 1,000 to 100,000 | 12 to 120 |

At most 500,000 can be borrowed at one time across all loans. The calculator reads these numbers
from `GET /api/loans/types`, so the phone and the server always agree.

## Bills and goals

- Bills: the companies are made up. A bill needs the password, a reference of 4 to 20 letters or
  digits, and at most 50,000. It counts towards the daily limit.
- Goals: at most 10. Adding money moves it out of an account into the goal. Taking it out needs the
  password. A goal can be deleted only when it is empty. Goals and deposits are not counted as spending
  in Insights.

## Rules worth knowing

- Passwords: 8+ characters with upper and lower case, a digit and a symbol (`@StrongPassword`).
- Re-entering the password is required for transfers, withdrawals, fixed deposits and loan installments.
  A wrong one returns 403. All of these share one lockout with login: 5 wrong passwords lock that
  email for 5 minutes (429). This stops a stolen token being used to guess the password.
- Daily limit: 100,000.00 of transfers, withdrawals and card payments together. Moving money into
  a deposit or paying a loan does not count towards it.
- One deposit is at most 100,000.00. A card has its own daily limit (default 5,000.00).
- Every customer-facing endpoint takes the user from the token, never from the request, and a
  customer who asks for someone else's account, payee, card or notification gets a 404.
- Money movements lock the account row (`findByIdForUpdate`), so two requests cannot spend the same money.
- A notification is saved in the same database transaction as the movement it describes.

## Fixed deposits and loans

- Deposit terms and yearly rates: 6 months 5.5%, 12 months 6.5%, 24 months 7.0%, 36 months 7.5%.
  Minimum 1000.00. Simple interest: `principal x rate x months / 1200`.
  Closing at or after maturity pays principal plus interest; closing early pays the principal only.
- Loans: 1000.00 to 100,000.00 borrowed at one time, 3 to 60 months. Yearly rate by length:
  up to 12 months 9.5%, up to 36 months 10.5%, longer 11.5%. Approved at once; the money goes
  into the chosen account. One installment is paid at a time; the loan closes after the last one.
- EMI formula: `P x r x (1+r)^n / ((1+r)^n - 1)`, r = yearly % / 12 / 100, n = months.
  The same formula is in `backend/.../service/EmiCalculator.java` and `app/lib/utils/emi.dart`,
  and both are unit tested against the same numbers.

## Insights

`GET /api/insights` returns six months of money in and out, where money went (transfers, card
payments, cash, loan installments) and the top five recipients. Transfers between your own
accounts, deposits placed or collected, and loan payouts are not counted as income or spending.

## Transaction kinds

`TRANSFER`, `DEPOSIT`, `WITHDRAWAL`, `CARD_PAYMENT`, `FD_BOOKING`, `FD_PAYOUT`, `LOAN_DISBURSAL`,
`LOAN_PAYMENT`, `BILL_PAYMENT`, `GOAL_DEPOSIT`, `GOAL_WITHDRAWAL`. Deposit-like kinds have no sender; withdrawal-like kinds have no receiver. An old
row with no kind is a plain transfer.

## Tables added

`beneficiaries`, `notifications`, `cards`, `fixed_deposits`, `loans`, `savings_goals`, `support_tickets`; `loans` gained `type`; `customers` gained `phone`
and `created_at`; `transactions` gained `kind`.

## Not built (on purpose)

- Fingerprint or face unlock: needs a phone plugin; the PIN lock is there instead.
- PDF or CSV statements: needs a file saving plugin.
- Real card numbers, CVV or card networks: the cards are for demonstration.
- Email or SMS: notifications live inside the app only.

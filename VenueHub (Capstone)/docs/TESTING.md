# Testing

## What is tested and how

The backend is checked by live API checks: PowerShell scripts that start the real server on a **temporary database** (`venuehub_apitest`, deleted afterwards) and call the endpoints over HTTP. They do not touch your real `venuehub` database, and they switch real push delivery off (`PUSH_ENABLED=false`), so no message is ever sent to Expo.

```powershell
cd backend\api-tests
.\run-checks.ps1                                        # all API checks
.\run-checks.ps1 -Test cutoff-check -Cutoff 100         # the cancellation cutoff (server started with a 100-hour rule)
```

Needs the `DB_PASSWORD` environment variable. The scripts store no password.

## Result (last run)

**93 of 93 checks passed**, plus the cutoff check passed.

| Area | Checks |
| --- | --- |
| Authentication | health is public; no token gives 401; wrong password gives 401 on the password field; unknown email gives 401 on the email field; member and administrator logins return the right role |
| **Sign-up** | weak password 400; `Password@123` refused as too common; no special character refused; bad email 400; 201 as a Member even when ADMIN is asked for; duplicate email 409; step 3 before step 2 is 409; contact saved and shown as +91; unknown interest 400; interests saved and sign-up finished; skipping step 3 finishes sign-up; the new member can log in |
| Password change | wrong current 401; weak new 400; same as current 400; success 204; the new password works and the old one does not |
| Facilities | three facilities listed; detail has rules and hours; unknown facility 404 |
| Availability | slots listed; past date 400; missing date 400; booked slot disappears; blocked slot disappears; a removed block makes the slot bookable again |
| Booking | book gives 201 CONFIRMED; same slot by another member 409; administrator cannot book 403; missing slot id 400; unknown slot 404; a cancelled slot can be booked again; attendees over capacity 400; attendees and note are kept; **a member's sixth upcoming booking is refused (409)** |
| **Concurrency** | **two members book the same slot at the same moment: exactly one 201 and one 409. Twenty parallel requests for one slot: exactly one success and nineteen 409** |
| Ownership | a member sees only their own bookings; another member cannot cancel mine (404); another member cannot read my notification (404) |
| Cancellation | owner cancels; cancelling twice gives the same answer; inside the cutoff gives 409 with "Cancellation closed 100 hours before the slot."; an administrator cancels any booking and the member is told |
| Administration | member cannot use admin endpoints 403; paged list with member names; filter by status; block a free slot 201; block over a confirmed booking 409; end before start 400; booking a blocked slot 409; list and remove blocks; make slots (twice creates none); create a facility with slots at once; bad hours 400; capacity 0 400; edit a facility; switching off a facility with upcoming bookings 409; switching off an empty facility works and hides it from members |
| Photos | member cannot upload 403; a text file sent as a photo 400; an administrator's upload sets `photoUrl`; the photo is public and served as `image/png`; a facility without a photo gives 404 |
| Notifications and devices | the booking confirmation is in the member's list; unread count; mark read; bad push token 400; register, move to another user, and unregister a device |
| Profile | phone and address shown; update accepts "+91 98765-43210" and shows "+91 98765 43210"; bad phone 400; short address 400 |

## Honest limits

- These are API checks, not JUnit tests. The repository contains only the default Spring Boot test. JUnit tests for the booking rules are a planned addition.
- The cutoff check uses a 100-hour setting because no slot starts within 2 hours at every time of day.
- Push delivery to a real phone is **not tested**: the checks prove the message is created after commit and stored, and that device tokens are managed, but they switch the call to Expo off. This needs a development build on a phone.
- The mobile app is not built yet, so there are no device tests yet.
- Checks run on the developer's machine, not in a CI pipeline.

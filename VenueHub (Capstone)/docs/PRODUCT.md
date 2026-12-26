# Product: personas, scope, backlog

## Problem

Shared rooms, courts and halls are booked by calls, spreadsheets and messages. Nobody can see what is really free, and clashes happen. VenueHub shows free slots and books one with a guarantee that no one else can hold it.

## Personas

| Persona | What they do |
| --- | --- |
| Member | Signs up, browses facilities, checks free slots for a date, books one, sees and cancels their own bookings, gets notified |
| Facility administrator | Looks after facilities and their photos, blocks time for maintenance or private use, makes slots, reviews and cancels reservations |
| Reception operator | Optional stretch role in the specification. **Not built** (no stories or endpoints are defined for it) |

Two roles are enough for the specification: **Member** and **Admin**. Anyone can sign up as a Member; nobody can sign up as an Admin.

## Scope

**Built (backend):** sign-up in three steps with a password strength checker, login with roles, profile (phone, address, interests), change password, facility list and detail with photos, availability by date, booking with a recheck under a lock (with attendees, a note and a booking limit), my reservations, cancel before a cutoff, notifications and push-token registration, and for administrators: facility management and photos, blocks (add, list, remove), slot creation, the reservation list, and cancelling any reservation.

**Not built yet:** the mobile app (next), biometric unlock (an app feature), real push delivery tested on a phone, payments.

**Out of scope (specification):** dynamic pricing, memberships, recurring schedules, refunds, calendar sync, multi-tenant setup. **Not planned:** forgot-password by email (needs an email service).

## Business rules

1. A slot has at most one active (CONFIRMED) reservation. A cancelled one frees the slot.
2. The server rechecks availability at booking time. An earlier availability answer is not a promise.
3. Only the owner may see or cancel a reservation. Someone else's reservation looks like it does not exist (404).
4. A member can cancel until 2 hours before the slot starts (`app.cancellation-cutoff-hours`). Cancelling twice gives the same answer. An administrator can cancel at any time.
5. A block never silently removes a confirmed booking. If one overlaps, the administrator gets 409.
6. Times are stored in UTC and shown in the business timezone (Asia/Kolkata).
7. The server decides who the user is from the login token, never from an id sent by the app.
8. The number of attendees can never exceed the facility's capacity.
9. A member can hold at most 5 upcoming bookings (`app.max-active-bookings`), so nobody hoards slots.
10. A facility with upcoming bookings cannot be switched off.
11. A notice about a booking is sent only after the booking has committed.

## Epics, stories and acceptance criteria

Status: **Done** = built and checked by an automated API check (see [TESTING.md](TESTING.md)).

### E1 Identity and facility catalogue

| Story | Acceptance criteria | Status |
| --- | --- | --- |
| **VH-01** As a member I sign in so my reservations are linked to my account | Valid login returns token, name, role and whether sign-up is finished. Invalid credentials return 401, naming the wrong field. Protected endpoints reject a missing or invalid token | Done |
| **VH-02** As a member I browse facilities to choose a suitable one | List shows name, type, location, capacity, description and photo. Inactive facilities are not shown or bookable. Detail shows rules and opening hours | Done |

### E2 Availability

| Story | Acceptance criteria | Status |
| --- | --- | --- |
| **VH-03** As a member I view available slots to choose a time | Facility and date are required. Only slots inside opening hours, not blocked, not booked and not started are returned. The date must be today or later. No other member's details appear | Done |

### E3 Reservation lifecycle

| Story | Acceptance criteria | Status |
| --- | --- | --- |
| **VH-04** As a member I reserve an available slot | The server rechecks inside a transaction. At most one active reservation per slot. The reservation is linked to the signed-in member and starts CONFIRMED. Concurrent requests cannot both succeed; the loser gets 409. Attendees may not exceed the capacity. A member cannot hold more than 5 upcoming bookings | Done |
| **VH-05** As a member I view and cancel my reservation | I see only my own. Cancelling is allowed only before the cutoff. A cancelled reservation stops blocking the slot. Cancelling twice is safe | Done |

### E4 Administration

| Story | Acceptance criteria | Status |
| --- | --- | --- |
| **VH-06** As an administrator I block a slot | Only an administrator can. A block over a confirmed booking returns 409. Blocked slots are not returned as available. The administrator can list reservations with status and time | Done |
| **VH-09** (added) As an administrator I manage facilities | Make, edit and switch off a facility, with type and opening hours. Hours must be valid. A facility with upcoming bookings cannot be switched off. New facilities get slots at once | Done |
| **VH-10** (added) As an administrator I add a facility photo | Only an administrator. JPEG, PNG or WebP, real file type checked, at most 5 MB. Without a photo the app shows an illustration for the type | Done |
| **VH-11** (added) As an administrator I list and remove blocks, and cancel any booking | Removing a block makes the period bookable again. An admin cancellation frees the slot and tells the member | Done |
| **VH-12** (added; the specification has no endpoint for it) As an administrator I make slots for a date | One slot per slot length inside opening hours. Running it twice makes no duplicates. Past dates refused | Done |

### E5 Sign-up and profile (added)

| Story | Acceptance criteria | Status |
| --- | --- | --- |
| **VH-13** As a visitor I sign up with a strong password | Name, email and password. The password follows the strength rules (8 to 72 characters, upper, lower, number, special, no spaces, not a common password such as `Password@123`). The email must be new (409). The account is always a Member | Done |
| **VH-14** As a new member I add my contact details | Indian 10-digit mobile (+91, spaces, dashes and a leading 0 accepted, stored as 10 digits) and an address of 10 to 255 characters | Done |
| **VH-15** As a new member I say what I will use VenueHub for | Any of six choices, or none (skip). Needs the contact step first. Finishes sign-up. I can continue at my next login if I stop halfway | Done |
| **VH-16** As a member I change my password | The current password must be right. The new one follows the strength rules and differs from the current one | Done |

### E6 Notifications and optional payment

| Story | Acceptance criteria | Status |
| --- | --- | --- |
| **VH-07** As a member I get a booking confirmation notification | The device token belongs to the signed-in member. The message is generated only after the booking commits. It contains no payment or sensitive details. Cancellation messages work the same way | Backend done and checked (messages stored and listed; push goes through Expo). Delivery to a real phone is not yet tested |
| **VH-17** (added) As a member I see my notifications | Newest first, unread count, mark as read. I only ever see my own | Done |
| **VH-08** Reservation fee with Razorpay Test Mode | Not built (optional, deferred by decision) | Not built |

## Priorities (MoSCoW)

| Priority | Items |
| --- | --- |
| Must (P0) | VH-01 to VH-06, VH-12, VH-13 to VH-15, mobile app for the member journey |
| Should (P1) | VH-07 and VH-17 notifications, VH-09 to VH-11 admin tools, VH-16, biometric unlock in the app |
| Could (P2) | VH-08 payments |

## Definition of Ready

The outcome is clear and has one purpose. Acceptance criteria are specific and testable. Roles and rules are identified. Dependencies and data changes are understood. It can be estimated and has a test approach.

## Definition of Done

Every acceptance criterion is met. Checks and authorisation happen on the server. An automated API check exists. No secrets are committed or logged. Loading, empty and error states exist on the mobile screen. Documentation is updated. It is demonstrated with a clean test account.

## Traceability

| Story | Endpoint | Proof (check name in `api-checks.ps1`) |
| --- | --- | --- |
| VH-01 | `POST /auth/login` | wrong password 401 on password field; unknown email 401 on email field; no token 401 |
| VH-02 | `GET /facilities`, `/{id}` | 3 facilities listed; detail has rules and hours; unknown facility 404; list shows the photoUrl |
| VH-03 | `GET /facilities/{id}/availability` | slots listed; past date 400; booked slot gone; blocked slot gone; removed block bookable again |
| VH-04 | `POST /reservations` | books 201; same slot 409; race: one 201 and one 409; 20 parallel requests, one success; attendees over capacity 400; sixth upcoming booking 409 |
| VH-05 | `GET /me`, `PATCH /{id}/cancel` | sees own only; other member 404; cancel twice same answer; cutoff 409; rebooking a cancelled slot |
| VH-06 | `POST /admin/facility-blocks`, `GET /admin/reservations` | block 201; member 403; block over booking 409; end before start 400 |
| VH-09, VH-10 | `/admin/facilities`, `/photo` | creates with slots; bad hours 400; capacity 0 400; member 403; switch-off with bookings 409; photo upload, text-as-photo 400, public photo served |
| VH-11 | `/admin/facility-blocks`, `/admin/reservations/{id}/cancel` | list and remove blocks; admin cancel; member told; member 403 |
| VH-12 | `POST /admin/slots` | creates slots; twice creates none |
| VH-13 | `POST /auth/register` | weak, common (`Password@123`) and no-special-character passwords 400; bad email 400; 201 MEMBER even when ADMIN is asked for; duplicate email 409 |
| VH-14, VH-15 | `PUT /users/me`, `/users/me/interests` | contact saved and shown as +91; step 3 before step 2 409; unknown interest 400; interests saved; skipping finishes sign-up |
| VH-16 | `PUT /users/me/password` | wrong current 401; weak new 400; same as current 400; new works and old does not |
| VH-07, VH-17 | `/notifications`, `/devices` | confirmation is listed; unread count; mark read; another member 404; bad token 400; register, move and unregister a device |

# EventHive: decisions the brief left open

Paths in 1 to 13 are relative to `backend/src/main/java/com/eventhive/`, from 14 to `frontend/src/`.

| # | Decision | Where |
|---|---|---|
| 1 | Everything that changes seats locks the event's row first, then counts. Two people can never get the same last seat | `repository/EventRepository.java`, `service/Seats.java` |
| 2 | Seats are counted from the registrations. There is no separate counter that could become wrong | `service/EventViews.java` |
| 3 | A waiting list, which the brief does not ask for. A full event still answers 409, unless the request says `waitlist: true` | `service/RegistrationService.java` |
| 4 | A seat given back goes to whoever waited longest, in the same transaction. It is only free again when nobody waits | `service/Seats.java` |
| 5 | Registering needs an account. The brief's list by contact would show anybody's registrations to anybody, so `?contact=` only searches your own | `service/RegistrationService.java` |
| 6 | One registration for each account and for each contact. `+91 98200 11111`, `098200-11111` and `9820011111` count as the same contact: only the last ten digits are compared | `service/Contact.java` |
| 7 | Cancelling twice answers 409. Cancelling somebody else's registration answers 404, which does not even say that it exists | `service/RegistrationService.java` |
| 8 | Nothing can be cancelled after the start | `service/RegistrationService.java` |
| 9 | Organisers change and call off only their own events, before the start. They cannot go below the number of seats already taken | `service/EventService.java` |
| 10 | When an event is called off, registrations stay, so people see it in their list | `service/EventService.java` |
| 11 | A registration remembers the time and place it was made for. If the organiser changes them, the app says so | `entity/Registration.java` |
| 12 | A retry after a lost answer returns the same registration instead of a second one | `controller/RegistrationController.java` |
| 13 | Sample events pass like real ones. If none is ahead when the server starts, a new set is added. Turn that off with `SEED_SAMPLE_EVENTS=false` | `config/seed/DataSeeder.java` |
| 14 | The app opens with a welcome screen and cannot be used without an account, like the other apps | `screens/WelcomeScreen.tsx` |
| 15 | The end of an event is asked as a length, so it cannot be before the start | `hooks/useEventForm.ts` |
| 16 | If the last seat goes while somebody fills in the form, they are told, and the button changes to the waiting list | `hooks/useRegisterForm.ts` |
| 17 | The organiser's list of people is not saved on the phone | `services/queryClient.ts` |
| 18 | The supplied favicon and the other logo files are kept in `Docs/logo`; the app draws the mark itself | `components/common/Logo.tsx` |
| 19 | Ports 8094 and 8095. Shares the MySQL on port 3307, in its own database | `backend/run.ps1`, `frontend/start.ps1` |

## Known limits

No notifications: somebody who moves up from the waiting list sees it when they open the app. No check-in at the door, password reset or
account deletion. Organisers' accounts are not made in the app. Payment and QR tickets are out of scope in the brief.

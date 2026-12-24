# CampusConnect: decisions the brief left open

Paths in 1 to 16 are relative to `backend/src/main/java/com/campusconnect/`, from 17 to `frontend/src/`.

| # | Decision | Where |
|---|---|---|
| 1 | The finder can record a private detail that the listing leaves out. Claimants are asked about it; only the desk and the finder see the answer. The brief's public description alone would let anybody copy it into a claim | `entity/LostFoundItem.java` |
| 2 | A private detail that the listing or the question already contains is refused | `service/Text.java` |
| 3 | A found ID card, wallet, phone or laptop is listed by category, place and date only | `entity/ItemCategory.java`, `dto/response/ItemResponse.java` |
| 4 | Search and matches use only what is public, so hidden text cannot be guessed by trying words | `repository/ItemRepository.java`, `service/MatchService.java` |
| 5 | One claim per person and item, also after a rejection, so nobody can keep guessing. Guests are recognised by phone number, which is weaker: another number gets another try | `service/ClaimService.java` |
| 6 | Reviewing needs a desk account, unlike the brief's open demo action. Nobody decides about their own claim | `config/SecurityConfig.java`, `service/ClaimService.java` |
| 7 | Reporting and claiming work without an account, as in the brief. A guest finds a post or claim again with a random reference | `service/Keys.java` |
| 8 | Approving marks the item RETURNED, as the brief says. The real pickup is a separate date, set when the claimant shows the six-digit code | `service/ClaimService.java` |
| 9 | Approving rejects all other claims on the item. The item's row is locked first, so two approvals at one moment cannot both succeed | `service/ClaimService.java` |
| 10 | Matches are found by plain rules and always say why. No percentage, because the app cannot know one | `service/MatchService.java` |
| 11 | Photos are optional and only for the desk. The brief leaves uploads out; a public photo would give the proof away | `service/PhotoService.java` |
| 12 | A photo is drawn again as a new JPEG, which removes hidden data such as the place where it was taken. It is deleted at pickup or when the post is closed | `service/PhotoService.java` |
| 13 | WITHDRAWN is added to the statuses, for a found post that was a mistake. A lost thing that turned up counts as RETURNED | `entity/ItemStatus.java` |
| 14 | Dates may be up to a year old, not in the future | `service/ItemService.java` |
| 15 | Port 8092. Shares the MySQL on port 3307, in its own database | `backend/run.ps1` |
| 16 | A found item that the desk reports itself counts as handed in at once | `service/ItemService.java` |
| 17 | The app looks for matches while a report is being filled in, so somebody can claim the thing instead of posting | `hooks/useReportForm.ts` |
| 18 | If the photo cannot be sent, the report still counts. The photo can be added later on the post | `hooks/useReportForm.ts`, `components/item/ItemActions.tsx` |
| 19 | If a claimant has exactly one open lost post of the same kind, it is chosen beforehand. They can change that | `hooks/useClaimForm.ts` |
| 20 | The board starts with open posts. Returned ones have their own filter | `screens/BoardScreen.tsx` |
| 21 | The desk's private data is not saved on the phone | `services/queryClient.ts` |
| 22 | The app opens with a welcome screen: sign in or create an account. The app cannot be used without one (the user's choice). The backend still accepts guests, as in the brief, and the app's guest code is still there but unused | `screens/WelcomeScreen.tsx` |

## Known limits

Posts a guest made stay on that phone and do not move into an account created later. They are hidden while signed in.

An approval cannot be undone in the app. No password reset or account deletion. Guests are not limited in how much they post. No notifications: people see news when they open the app.

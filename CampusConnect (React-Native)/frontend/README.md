# CampusConnect app

React Native (Expo SDK 58, TypeScript). Runs in **Expo Go**, no build needed.

## Run

1. Start the backend: `..\backend\run.ps1`
2. Start the app:

```powershell
cd "D:\Android Projects\CampusConnect (React-Native)\frontend"
npm install            # first time only
.\start.ps1            # phone on the same Wi-Fi: scan the QR code with Expo Go
.\start.ps1 -Usb       # phone on the cable: no Wi-Fi or firewall needed
```

The app finds the backend by itself: same PC as Expo, port 8092. To use another address: account icon > Connection.

## Demo

Accounts are in the [backend README](../backend/README.md).

1. **Student** (`student2@`): tap *Report something*, then *I found something*. Add a detail only the owner knows, and a photo. Try writing the same detail in the description: it is refused.
2. **Student** (`student@`): the board shows a yellow card for the lost bottle. Open it, tap *This is mine* and answer the question.
3. **Desk** (`desk@`): *Black headphones* has two claims. Compare them with what the finder said and approve one. The other is rejected by itself.
4. **Pickup:** the student sees a code under *Mine*. At the desk, open *Bunch of keys* and enter it. The keys drop into their outline.

## Structure

```text
src/
  screens/      one file per screen
  components/   common, shape, item, report, claim, account
  hooks/        data and logic
  services/     api.ts is the only file that talks HTTP
  state/        session, guest references, settings
  models/  navigation/  theme/  utils/
```

`npm run check` checks the types.

## Offline

The board and your own posts and claims, with the pickup code, are saved on the phone. What the desk sees is never saved, because it is private. Reporting and claiming need the server.

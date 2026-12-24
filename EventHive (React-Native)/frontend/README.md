# EventHive app

React Native (Expo SDK 58, TypeScript). Runs in **Expo Go**, no build needed.

## Run

1. Start the backend: `..\backend\run.ps1`
2. Start the app:

```powershell
cd "D:\Android Projects\EventHive (React-Native)\frontend"
npm install            # first time only
.\start.ps1            # phone on the same Wi-Fi: scan the QR code with Expo Go
.\start.ps1 -Usb       # phone on the cable: no Wi-Fi or firewall needed
```

The app finds the backend by itself: same PC as Expo, port 8094. To use another address: the gear on the welcome screen, or account icon > Connection.

## Demo

Accounts are in the [backend README](../backend/README.md).

1. **Participant** (`participant2@`): open *Repair cafe* and take one of the last two seats. The cell drops into place, with your reference.
2. Under *My events*, open it and cancel. The seats go back up.
3. *Block printing workshop* is full: join the waiting list and see your place in line.
4. **Organiser** (`organiser@`): open *Block printing workshop*, change the seats from 12 to 18. Everybody who waited has a seat at once.
5. Change the time of *Folk songs on the terrace*. `participant@` sees that under *My events*.

## Structure

```text
src/
  screens/      one file per screen
  components/   common, comb, event, registration, hosting, account
  hooks/        data and forms
  services/     api.ts is the only file that talks HTTP
  state/        session, settings
  models/  navigation/  theme/  utils/
```

`npm run check` checks the types.

## Offline

Events and your own registrations, with their references, are saved on the phone. Registering and cancelling need the server.

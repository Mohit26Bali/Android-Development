# GreenCollect app

React Native (Expo SDK 58, TypeScript). Runs in **Expo Go**, no build needed.

## Run

1. Start the backend: `..\backend\run.ps1`
2. Start the app:

```powershell
cd "D:\Android Projects\GreenCollect (React-Native)\frontend"
npm install            # first time only
.\start.ps1            # phone on the same Wi-Fi: scan the QR code with Expo Go
.\start.ps1 -Usb       # phone on the cable: no Wi-Fi or firewall needed
```

The app finds the backend by itself: same PC as Expo, port 8090. To use another address: account icon > Connection.

## Demo

Accounts are in the [backend README](../backend/README.md).

1. **Resident:** tap a material on Home, add more, and watch the bale grow. Book it.
2. **Resident:** book on a day with a truck. The place is yours at once. Choose *Every week*.
3. **Collector:** *Days > Confirm everybody*. On *Round*, weigh a stop. Turn on flight mode and weigh another: it waits on the phone and is sent later.
4. **Collector:** open a scheduled pickup and choose *Could not collect it*. The resident sees the new date and the reason.
5. **Live, with one phone:** sign in as the resident. On the PC run `..\backend\demo-round.ps1`. The collector appears on Home and moves on the pickup's map.
6. **Live, with two phones:** one signs in as the collector and taps *Start round*, the other as the resident. The distance is real, so far from Mumbai it is large.
7. **Manager:** *Report* shows the month as one bale. Go back a month, then share it.

## Structure

```text
src/
  screens/      one file per screen
  components/   common, bale, material, pickup, live, map, weigh, report, account
  hooks/        data and logic
  services/     api.ts is the only file that talks HTTP
  state/        session, guest references, unsent weigh-ins, settings
  models/  navigation/  theme/  utils/
```

`npm run check` checks the types.

## Offline

The collector's round, pickups, pickup days and the materials are saved on the phone. Weighing works without a connection; everything else needs the server.

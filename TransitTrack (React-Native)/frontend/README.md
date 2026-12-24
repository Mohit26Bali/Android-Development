# TransitTrack app

React Native (Expo SDK 58, TypeScript). Runs in **Expo Go**, no build needed.

## Run

1. Start the backend: `..\backend\run.ps1`
2. Start the app:

```powershell
cd "D:\Android Projects\TransitTrack (React-Native)\frontend"
npm install            # first time only
.\start.ps1            # phone on the same Wi-Fi: scan the QR code with Expo Go
.\start.ps1 -Usb       # phone on the cable: no Wi-Fi or firewall needed
```

The app finds the backend by itself: same PC as Expo, port 8088. To use another address: Now > account icon > Connection.
Port 8089 is used because 8081 is Jenkins and 8083 is FoodRescue. Temporary files and Expo's own folder are kept on D (see `start.ps1`).

## Demo

1. **Now > account icon:** turn on *Bus simulator*.
2. **Now:** choose a stop, for example S1 and Siddhivinayak Temple, or tap **Find stops near me**. It shows a planned time, marked *Timetable*.
3. **See the line > Start a simulated bus.** Times turn *Live*.
4. **Cut signal.** After about 4 seconds the marker stretches and times become ranges; after about 20 seconds they are only *Estimated*.
5. **Restore signal.** The bus is found again.
6. **Report a problem.** Sign in as `operator@transittrack.test` (password `Demo@1234`), open the report in **Alerts**, and press
   *Demo: try to skip the review*. The server refuses with a 409. Then do it properly.
7. **I'm on board** with *Pretend ride*: a second phone sees the bus appear after the next stop, on Now and on the **Map**.
   Without the simulator it uses your real location, and works on the roads of the sample network only.

## Structure

```text
src/
  screens/      one file per screen, thin
  components/   common, panel, line, map, arrival, now, ride, report, crowd, account, welcome, demo
  hooks/        data and logic
  services/     api.ts is the only file that talks HTTP
  state/        session, saved stop, settings, unsent reports, the ride being shared
  models/  navigation/  theme/  utils/
```

`npm run check` checks the types.

## Offline

The timetable is saved on the phone. Live times never are: when the server cannot be reached they disappear within
seconds and planned times take their place. Reports written offline are sent by themselves later, once each.

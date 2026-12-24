# EventHive: how the app looks

Values are in `frontend/src/theme/tokens.ts`, the honeycomb in `frontend/src/components/comb/`.

**The idea.** The name taken literally: an event is a honeycomb, and every cell is a seat.

- **Filled:** somebody has it.
- **Outline:** free.
- **Coral with a white edge:** yours.

Up to 60 seats, one cell is one seat. In larger events a cell stands for 2, 5, 10 or 20, and the text says so. Rounding never hides the
last free seat. When you register, one large cell drops into its outline; on the waiting list only the dashed outline is there.
The numbers always stand next to the honeycomb, so nothing depends on seeing it.

**Colour.** The user's palette: midnight (`#211B4A`) behind the honeycomb, violet for taken seats and buttons, on a near-white violet.
Coral (`#FF8066`) means one thing: *yours*. The button violet is a little darker than in the palette (`#6240F0`) and so are muted text and red, to
keep every text at 5:1 or better. The night colours are our own. The palette's pink and its gradient are only in the logo. Categories have
a word and an icon, not a colour: together with violet and coral, four more colours would say nothing clearly.

**Logo.** The files are in `Docs/logo`. It is the app icon, the splash screen, and stands on the welcome screen and on Explore.

**Type.** Familjen Grotesk, one family for everything.

**Screens**

- Tabs: Explore and My events. Organisers also have Hosting, and start there.
- Explore is an agenda: the day on the left, once for each day. Above it your own next event, or else the next one with free seats.
- The main button stays at the bottom, in reach of the thumb. On forms, the first problem is repeated above it.

**Rules**

- The button says what will happen: "Take a seat" or "Join the waiting list". Nobody ends up waiting without having pressed that.
- What cannot be undone is asked twice, with what it means for others.
- A clash with another event of yours is a warning, not a ban.
- Loading shows grey blocks, not a spinner. Vibration only for choosing and for results.
- Touch targets are at least 48 points. Animations respect the reduced-motion setting. Light and dark follow the phone.

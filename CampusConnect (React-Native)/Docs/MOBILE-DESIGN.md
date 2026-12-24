# CampusConnect: how the app looks

Values are in `frontend/src/theme/tokens.ts`, the shapes in `frontend/src/components/shape/`.

**The idea.** A workshop tool board, where every tool has its outline painted on the board and a missing one shows at once.

- **Lost:** only the dashed outline.
- **Found:** the solid shape.
- **Returned:** the solid shape inside its outline. It drops into place at the pickup.

There are eleven shapes, one for each category. Shape and text always say the same, so nothing depends on colour.

**Colour.** Navy (`#172554`) on a near-white board, and a dark navy board at night. The palette is the user's *Campus Pulse*, with two changes: its violet is only used in the logo, and yellow stays for matches. Yellow (`#FFC61A`) means one thing: *this could be yours*. It only appears for the person who lost something. Red is for errors.

**Logo.** The mark is in `Docs/logo`. It is the app icon, the splash screen, and stands on the welcome screen and the board.

**Photo.** One campus photo on the welcome screen, by Lobiya on Pexels. Things on the board never get a stock photo: people would take it for the real thing.

**Type.** Barlow Condensed for titles and codes, Barlow for reading.

**Rules**

- Photos and private details stand under "Only the desk sees this" or "Only you and the desk see this".
- A match always gives its reasons, never a percentage.
- When claiming, the finder's question is the largest text on the screen.
- What cannot be undone is asked twice.
- Touch targets are at least 48 points. The main button stays at the bottom, in reach of the thumb.
- On forms, the first problem is repeated above the button, because its field may be out of sight.
- Loading shows grey blocks, not a spinner.
- Vibration only for choosing and for results.
- Animations respect the phone's reduced-motion setting. Light and dark follow the phone.

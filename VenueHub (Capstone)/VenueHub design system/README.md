# VenueHub

A mobile app for booking shared rooms, courts and halls. The one promise is that a confirmed slot is yours alone. Tagline: **Your slot, held.**

## Art direction

**The timetable, made calm.** VenueHub borrows from noticeboard timetables and painted court lines: a strict grid, flat fills, plain words. It should feel certain, unhurried and local, like a well-run front desk. It should not feel like a nightlife ticketing app or an enterprise dashboard.

| It is | It is not |
| --- | --- |
| Certain: every state has a word | Vague: colour-only dots |
| Calm: warm paper, one strong colour | Glossy: gradients, glass, heavy shadow |
| Plain: "Book slot", "Slot just taken" | Cute: mascots, confetti, exclamation marks |
| Grid-built: tiles, straight alignment | Organic blobs |

Audience: members booking on a phone, often in a hurry, and administrators checking the day. Both need to read a time and a state at a glance.

## Colour

- **Petrol `primary`** carries actions. It avoids the default blue of most booking tools and stays distinct from success green.
- **Marigold `accent`** means "yours" and nothing else. If it appears for decoration in the app, the meaning is lost.
- **Slate `secondary`** and **warm neutrals** do the rest. Aim for about 80% neutral, 15% petrol, 5% marigold.
- `border` is decorative. Any boundary a user must see to use a control takes `border-control`.
- Semantic colours always travel with a word or icon.

### Measured contrast

| Foreground | Ground | Needs | Light | Dark |
| --- | --- | --- | --- | --- |
| `text` | `background` | 4.5:1 | 14.3:1 | 15.6:1 |
| `text` | `surface` | 4.5:1 | 15.6:1 | 13.8:1 |
| `text` | `primary-tint` | 4.5:1 | 13.1:1 | 10.6:1 |
| `text-muted` | `background` | 4.5:1 | 6.2:1 | 9.0:1 |
| `text-muted` | `surface` | 4.5:1 | 6.8:1 | 7.9:1 |
| `text-muted` | `surface-sunken` | 4.5:1 | 5.6:1 | 6.8:1 |
| `on-primary` | `primary` | 4.5:1 | 8.4:1 | 8.4:1 |
| `on-primary` | `primary-pressed` | 4.5:1 | 11.5:1 | 10.2:1 |
| `primary` | `surface` | 4.5:1 | 8.4:1 | 8.4:1 |
| `primary` | `background` | 4.5:1 | 7.7:1 | 9.5:1 |
| `on-secondary` | `secondary` | 4.5:1 | 13.8:1 | 12.0:1 |
| `secondary` | `surface` | 4.5:1 | 13.8:1 | 10.6:1 |
| `on-accent` | `accent` | 4.5:1 | 9.0:1 | 10.2:1 |
| `success` | `success-tint` | 4.5:1 | 5.8:1 | 7.3:1 |
| `warning` | `warning-tint` | 4.5:1 | 6.2:1 | 7.8:1 |
| `danger` | `danger-tint` | 4.5:1 | 6.0:1 | 7.3:1 |
| `info` | `info-tint` | 4.5:1 | 6.4:1 | 7.3:1 |
| `danger` | `surface` | 4.5:1 | 7.2:1 | 8.0:1 |
| `on-danger` | `danger` | 4.5:1 | 7.2:1 | 9.3:1 |
| `border-control` | `surface` | 3:1 | 4.0:1 | 4.4:1 |
| `border-control` | `background` | 3:1 | 3.7:1 | 4.9:1 |
| `focus` | `background` | 3:1 | 7.7:1 | 10.3:1 |
| `focus` | `surface` | 3:1 | 8.4:1 | 9.1:1 |

## Logo

**Concept:** five booked tiles on a timetable grid form a V. The lowest tile is marigold: your slot, held.

| Asset (assets/Logos) | Use |
| --- | --- |
| `logo-primary-*` | Horizontal lockup: login, README, slides |
| `logo-stacked-*` | Secondary: splash and narrow or centred layouts |
| `symbol-*` | Where the name is already on screen |
| `favicon.svg`, `favicon-48.png` | Web docs or a future web admin |
| `app-icon-1024.png` | Expo `icon` |
| `android-adaptive-foreground-1024.png` | Adaptive icon foreground, background `#0B5563` |
| `splash-mark-1024.png` | Expo splash, background `#F7F5F0` |
| `notification-icon-96.png` | Android notification icon, white on transparent (invisible on a white preview) |

`light` is for light grounds, `dark` for dark grounds, `mono-ink` and `mono-white` for single-colour print or photos. Clear space is one tile on every side. Minimum widths: lockup 120, symbol 24; below that use the favicon. Do not rotate, recolour single tiles, move the marigold tile, add effects, or retype the wordmark.

**Name check:** "VenueHub" is already used by a [hackathon project](https://devpost.com/software/venuehub) and a [company listed as VenueHub](https://www.cbinsights.com/company/venuehub-hk/alternatives-competitors). It is fine for a capstone. Before any public release, run a trademark and app store search.

## Typography

**Bricolage Grotesque** for headings: slightly irregular, signboard character, so the app does not look like a template. **IBM Plex Sans** for everything else: clear at small sizes, with even figures for times. Both are Google Fonts under the SIL Open Font License; the files are in `fonts/`. Sizes, weights, line heights and tracking are in the type styles.

Allow system font scaling up to at least 1.3 and let rows grow. Never set text below 12.

## Visual hierarchy

| Level | Style | Colour | Rule |
| --- | --- | --- | --- |
| Page title | `title` | `text` | One per screen, top left |
| Section heading | `heading` | `text` | 24 above, 12 below |
| Subtitle, card title | `subtitle` | `text` | |
| Body | `body`, `body-small` | `text`, `text-muted` | |
| Caption | `caption` | `text-muted` | Never for anything needed to decide |
| Navigation | `nav` | `text-muted`, active `primary` | |
| Button | `button` | by variant | |
| Critical information | `time` or `heading` | `text` | Time and date come before everything else in a booking |

On the confirm sheet the reading order is: date and time, facility, cancellation deadline, button.

## UI language

- **Grid:** 4-point scale. Phones use 4 columns, 16 margins (`space-4`), 12 gutters. Slot grid is 3 columns.
- **Radius:** 6 for slots and badges, 10 for controls, 16 for cards and sheets. Pills only for filters and avatars.
- **Borders before shadows:** cards take a 1px border. Only sheets and dialogs use `shadow-sheet`.
- **Touch:** 48 minimum height, 8 minimum between targets.
- **Forms:** one column, label above, one primary action at the bottom.
- **Navigation:** labelled bottom tabs, native back header.
- **Feedback:** skeleton tiles while loading; empty states with one illustration, one sentence, one action; errors say what happened and what to do.

## Visual elements

- **Icons:** [Lucide](https://lucide.dev), 24 in a 48 target, 2px stroke, outline only (`assets/Icons`).
- **Illustration:** top-down plan drawings in `primary` lines on `primary-tint`, no people, no perspective. A marigold seat or tile only where it means "your place".
- **Photography:** real facilities, daylight, eye level, ready for use, no identifiable faces. Crop 3:2. No stock handshakes.
- **Image treatment:** no filters. If text must sit on a photo, use a flat 60% `#14262C` panel.
- **Pattern:** the slot grid, and a 135 degree hatch that means "closed". No decorative gradients.

## Words

Sentence case. 24-hour or 12-hour time, chosen once; examples here use 24-hour. Dates as "Tue 29 Dec".

| Moment | Say |
| --- | --- |
| Success | Booked. Court 1, Tue 29 Dec, 10:00. |
| Conflict (409) | That slot was just taken. Pick another time. |
| Past cutoff | Cancellation closed 2 hours before the slot. |
| Empty | No bookings yet. Find a facility. |
| Offline | No connection. Check your network and try again. |

The 2 hour cutoff is an example; use the value the trainer confirms.

## Consistency

- **Tokens:** use names, never raw HEX, in screens. `theme.ts` mirrors `tokens.json` for React Native.
- **Components:** Button, SlotChip, FacilityCard, TextField, StatusBadge, TabBar. Build these before screens.
- **Spacing:** only the seven steps. Inside a group 8 or 12, between groups 24.
- **Responsive:** under 600 wide, single column. From 600, two panes (list and detail), 8 columns, 24 margins, slot grid 4 or 5 columns.
- **Dark mode:** same hierarchy and meanings, lighter petrol and marigold, surfaces get lighter as they rise, no pure black. Follow the system setting.
- **Motion:** 150ms for press and selection, 250ms for sheets, ease-out. Respect Reduce Motion.

## Build order for a five-day project

1. `theme.ts`, fonts, Button, TextField.
2. SlotChip and FacilityCard with the booking screens.
3. Badges, empty and error states, app icon and splash.
4. Dark mode only after every must-have story is done.

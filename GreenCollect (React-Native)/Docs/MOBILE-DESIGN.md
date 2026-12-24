# GreenCollect: how the app looks

Values are in `frontend/src/theme/tokens.ts`.

**The idea.** Every pickup is a bale standing on a weighing scale. Each material is a layer.

- **Striped** means estimate. **Solid with straps** means weighed. The same rule holds on every screen.
- Layers grow with the amount, but each is always tall enough to read.
- A new material drops onto the bale. After weighing, the bale is pressed down.

**Colour.** Forest green (`#166534`) on pale mint, and dark forest at night, from the user's *Eco-modern* palette. The app itself uses this one green; the palette's teal and lime are only in the logo, so they are not taken for a material. The bright colours are the materials:

| Material | Colour |
|---|---|
| Paper | `#708CFF` |
| Cardboard | `#E8963D` |
| Plastic | `#BE001E` |
| Metal | `#495D6C` (deliberately grey) |
| Glass | `#1CCCB2` |
| E-waste | `#9C19BC` |

The set was checked with a colour-blindness validator. Layers also carry their name and have a gap between them, so nothing depends on colour alone.

**Logo.** The files are in `Docs/logo`. It is the app icon, the splash screen, and stands on the welcome screen and on Home.

**Type.** Archivo in three weights. Numbers are the largest thing on a screen.

**Map.** Stops are numbered pins, the resident's own pickup is a house, the collector is a round truck. When the truck's position is old, it loses its fill and the text says when it was last seen.

**Rules**

- Touch targets are at least 48 points; the weighing keys are 58 high.
- The main button stays at the bottom, in reach of the thumb.
- Loading shows grey blocks in the shape of the content, not a spinner.
- An error stands beside its field. When booking, it is also repeated above the button, because the field may be out of sight.
- Vibration only for choosing and for results.
- Animations respect the phone's reduced-motion setting. Light and dark follow the phone.

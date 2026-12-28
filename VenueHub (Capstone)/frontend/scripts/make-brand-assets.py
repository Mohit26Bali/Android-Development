# Draws the app icon, the Android adaptive-icon foreground, the splash mark and the favicon from the doorway mark's shape
# (assets/brand/doorway-mark.json, the same file the in-app Logo component draws).
#
# Why a script: the brand kit's logo is a low-resolution picture. This redraws it from numbers, so every size is sharp, and
# the icon, splash and in-app logo can never drift apart.
# Run:  python scripts/make-brand-assets.py      (needs Pillow; only when the mark or the colours change)
import json, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
mark = json.load(open(os.path.join(ROOT, "assets", "brand", "doorway-mark.json")))
OUT = os.path.join(ROOT, "assets", "images")
NAVY, TEAL, IVORY = (mark["colors"][k] for k in ("navy", "teal", "ivory"))

def toward(a, b, d):
    dx, dy = b[0] - a[0], b[1] - a[1]; length = (dx * dx + dy * dy) ** 0.5 or 1; t = min(d, length / 2) / length
    return (a[0] + dx * t, a[1] + dy * t)

def rounded(points, r, steps=14):
    """The polygon with every corner cut back by r and joined by a quadratic curve (the same rule as Logo.tsx), as a polyline."""
    n, out = len(points), []
    for i in range(n):
        prev, here, nxt = points[i - 1], points[i], points[(i + 1) % n]
        p0, p2 = toward(here, prev, r), toward(here, nxt, r)
        for s in range(steps + 1):
            t = s / steps
            out.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * here[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * here[1] + t * t * p2[1]))
    return out

def draw_mark(canvas, left_color, width_fraction, offset=(0.5, 0.5)):
    """Draws the mark centred on a canvas, `width_fraction` of its width wide (4x supersampled, then reduced)."""
    size = canvas.width * 4
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    scale = size * width_fraction / mark["viewBox"]
    ox, oy = size * offset[0] - mark["viewBox"] * scale / 2, size * offset[1] - mark["viewBox"] * scale / 2
    for pts, color in ((mark["navy"], left_color), (mark["teal"], TEAL)):
        d.polygon([(ox + x * scale, oy + y * scale) for x, y in rounded(pts, mark["radius"])], fill=color)
    layer = layer.resize((canvas.width, canvas.height), Image.LANCZOS)
    canvas.alpha_composite(layer)

def save(name, image): image.save(os.path.join(OUT, name)); print("wrote", name, image.size)

# App icon: a full square (the phone rounds it), navy, ivory + teal mark.
icon = Image.new("RGBA", (1024, 1024), NAVY); draw_mark(icon, IVORY, 0.60); save("icon.png", icon.convert("RGB"))
# Android adaptive icon: transparent, the mark inside the safe circle (about 66%); the navy comes from app.json.
fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0)); draw_mark(fg, IVORY, 0.52); save("android-icon-foreground.png", fg)
# Splash: the mark alone on transparent; the navy ground comes from app.json.
sp = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0)); draw_mark(sp, IVORY, 0.80); save("splash-mark.png", sp)
# Favicon
fav = Image.new("RGBA", (96, 96), NAVY); draw_mark(fav, IVORY, 0.64); save("favicon.png", fav.convert("RGB"))

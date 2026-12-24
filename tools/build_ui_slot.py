from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEET = ROOT / "public" / "assets" / "ui" / "slot.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "ui_slot_preview.png"

SIZE = 40

COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),
    "b1": (0x4a, 0x2e, 0x1c, 255),
    "b2": (0x7a, 0x4a, 0x2a, 255),
    "b3": (0xb0, 0x78, 0x40, 255),
    "s1": (0x3a, 0x3a, 0x50, 255),
    "s2": (0x6a, 0x6a, 0x80, 255),
    "s3": (0xa8, 0xa8, 0xb8, 255),
    "y": (0xf8, 0xd0, 0x40, 255),
    "o": (0xf0, 0x88, 0x38, 255),
    "w": (0xf4, 0xf0, 0xe0, 255),
}


def build_slot(active=False):
    im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    p = im.load()

    hi = COLORS["y"] if active else COLORS["s3"]
    mid = COLORS["o"] if active else COLORS["s2"]
    lo = COLORS["b2"] if active else COLORS["s1"]
    fill = COLORS["s1"]

    for y in range(SIZE):
        for x in range(SIZE):
            dx = min(x, SIZE - 1 - x)
            dy = min(y, SIZE - 1 - y)
            if dx == 0 and dy == 0:
                continue
            if dx == 0 or dy == 0:
                p[x, y] = COLORS["O"]
            elif dx == 1 or dy == 1:
                p[x, y] = hi if (x <= 1 or y <= 1) else lo
            elif dx == 2 or dy == 2:
                p[x, y] = mid if (x <= 2 or y <= 2) else lo
            elif dx == 3 or dy == 3:
                p[x, y] = COLORS["O"]
            else:
                p[x, y] = fill

    # Crisp corner gleam on active slot
    if active:
        p[2, 2] = COLORS["w"]
        p[SIZE - 3, 2] = COLORS["y"]
        p[2, SIZE - 3] = COLORS["y"]
        p[SIZE - 3, SIZE - 3] = COLORS["o"]

    return im


def main():
    normal = build_slot(active=False)
    active = build_slot(active=True)

    sheet = Image.new("RGBA", (SIZE * 2, SIZE), (0, 0, 0, 0))
    sheet.paste(normal, (0, 0))
    sheet.paste(active, (SIZE, 0))

    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SHEET)

    scale = 4
    pad = 8
    pw = (SIZE * 2 + pad * 3) * scale
    ph = (SIZE + pad * 2) * scale
    prev = Image.new("RGBA", (pw, ph), COLORS["s1"])
    ppix = prev.load()
    for y in range(ph):
        for x in range(pw):
            if ((x // 16) + (y // 16)) % 2 == 0:
                ppix[x, y] = COLORS["s2"]
    prev.alpha_composite(normal.resize((SIZE * scale, SIZE * scale), Image.NEAREST), (pad * scale, pad * scale))
    prev.alpha_composite(active.resize((SIZE * scale, SIZE * scale), Image.NEAREST), ((pad * 2 + SIZE) * scale, pad * scale))
    prev.save(OUT_PREVIEW)
    print(f"Wrote {OUT_SHEET} ({sheet.size}) and {OUT_PREVIEW} ({prev.size})")


if __name__ == "__main__":
    main()

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_IMG = ROOT / "public" / "assets" / "ui" / "panel.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "ui_panel_preview.png"

SIZE = 48
BORDER = 12

COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),
    "b1": (0x4a, 0x2e, 0x1c, 255),
    "b2": (0x7a, 0x4a, 0x2a, 255),
    "b3": (0xb0, 0x78, 0x40, 255),
    "b4": (0xd8, 0xb0, 0x70, 255),
    "s1": (0x3a, 0x3a, 0x50, 255),
    "s2": (0x6a, 0x6a, 0x80, 255),
    "y": (0xf8, 0xd0, 0x40, 255),
    "o": (0xf0, 0x88, 0x38, 255),
}


def build_panel():
    im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    p = im.load()

    # Rounded outer corners cut 2px diagonally for crisp pixel UI frame
    for y in range(SIZE):
        for x in range(SIZE):
            dx = min(x, SIZE - 1 - x)
            dy = min(y, SIZE - 1 - y)
            if dx == 0 and dy == 0:
                continue
            if (dx == 0 and dy == 1) or (dx == 1 and dy == 0):
                p[x, y] = COLORS["O"]
                continue

            # Outer border layers (12px total)
            if dx == 0 or dy == 0 or dx == 1 or dy == 1:
                p[x, y] = COLORS["O"]
            elif dx == 2 or dy == 2:
                # Top-left highlight vs bottom-right shadow
                p[x, y] = COLORS["b4"] if (x < SIZE - 1 - y or y == 2 or x == 2) else COLORS["b1"]
            elif dx in (3, 4) or dy in (3, 4):
                p[x, y] = COLORS["b3"] if (y < 5 or x < 5) else COLORS["b2"]
            elif dx in (5, 6, 7) or dy in (5, 6, 7):
                p[x, y] = COLORS["b2"]
            elif dx in (8, 9) or dy in (8, 9):
                p[x, y] = COLORS["b1"]
            elif dx == 10 or dy == 10:
                p[x, y] = COLORS["O"]
            elif dx == 11 or dy == 11:
                p[x, y] = COLORS["s2"] if (y == 11 or x == 11) else COLORS["s1"]
            else:
                # Inner fill (tileable flat dark slate)
                p[x, y] = COLORS["s1"]

    # Bottom-right inner bevel tweak
    for y in range(SIZE):
        for x in range(SIZE):
            if (x == SIZE - 3 and 2 <= y <= SIZE - 3) or (y == SIZE - 3 and 2 <= x <= SIZE - 3):
                p[x, y] = COLORS["b1"]
            if (x == SIZE - 12 and 11 <= y <= SIZE - 12) or (y == SIZE - 12 and 11 <= x <= SIZE - 12):
                p[x, y] = COLORS["O"]

    # Corner gold rivets inside the wood frame
    rivets = [(5, 5), (SIZE - 7, 5), (5, SIZE - 7), (SIZE - 7, SIZE - 7)]
    for rx, ry in rivets:
        p[rx, ry] = COLORS["y"]
        p[rx + 1, ry] = COLORS["o"]
        p[rx, ry + 1] = COLORS["o"]
        p[rx + 1, ry + 1] = COLORS["b1"]

    return im


def stretch_9slice(src, dst_w, dst_h, border=BORDER):
    dst = Image.new("RGBA", (dst_w, dst_h), (0, 0, 0, 0))
    sw, sh = src.size
    b = border
    mid_sw = sw - b * 2
    mid_sh = sh - b * 2
    mid_dw = dst_w - b * 2
    mid_dh = dst_h - b * 2

    # Corners
    dst.paste(src.crop((0, 0, b, b)), (0, 0))
    dst.paste(src.crop((sw - b, 0, sw, b)), (dst_w - b, 0))
    dst.paste(src.crop((0, sh - b, b, sh)), (0, dst_h - b))
    dst.paste(src.crop((sw - b, sh - b, sw, sh)), (dst_w - b, dst_h - b))
    # Edges
    dst.paste(src.crop((b, 0, b + mid_sw, b)).resize((mid_dw, b), Image.NEAREST), (b, 0))
    dst.paste(src.crop((b, sh - b, b + mid_sw, sh)).resize((mid_dw, b), Image.NEAREST), (b, dst_h - b))
    dst.paste(src.crop((0, b, b, b + mid_sh)).resize((b, mid_dh), Image.NEAREST), (0, b))
    dst.paste(src.crop((sw - b, b, sw, b + mid_sh)).resize((b, mid_dh), Image.NEAREST), (dst_w - b, b))
    # Center
    dst.paste(src.crop((b, b, b + mid_sw, b + mid_sh)).resize((mid_dw, mid_dh), Image.NEAREST), (b, b))
    return dst


def main():
    panel = build_panel()
    OUT_IMG.parent.mkdir(parents=True, exist_ok=True)
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    panel.save(OUT_IMG)

    # Preview: raw 48x48 (3x) + stretched 160x100 (2x)
    zoom_raw = panel.resize((SIZE * 3, SIZE * 3), Image.NEAREST)
    sample = stretch_9slice(panel, 160, 100, BORDER)
    zoom_sample = sample.resize((320, 200), Image.NEAREST)

    pw = zoom_raw.width + zoom_sample.width + 48
    ph = max(zoom_raw.height, zoom_sample.height) + 32
    prev = Image.new("RGBA", (pw, ph), COLORS["s1"])
    ppix = prev.load()
    for y in range(ph):
        for x in range(pw):
            if ((x // 16) + (y // 16)) % 2 == 0:
                ppix[x, y] = COLORS["s2"]
    prev.alpha_composite(zoom_raw, (16, (ph - zoom_raw.height) // 2))
    prev.alpha_composite(zoom_sample, (32 + zoom_raw.width, (ph - zoom_sample.height) // 2))
    prev.save(OUT_PREVIEW)
    print(f"Wrote {OUT_IMG} ({panel.size}) and {OUT_PREVIEW} ({prev.size})")


if __name__ == "__main__":
    main()

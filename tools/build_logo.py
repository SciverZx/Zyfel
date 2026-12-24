from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_IMG = ROOT / "public" / "assets" / "ui" / "logo.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "logo_preview.png"

W = 256
H = 96

COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),
    "b1": (0x4a, 0x2e, 0x1c, 255),
    "b2": (0x7a, 0x4a, 0x2a, 255),
    "b3": (0xb0, 0x78, 0x40, 255),
    "g1": (0x2e, 0x5c, 0x2a, 255),
    "g2": (0x4a, 0x9a, 0x3a, 255),
    "g3": (0xa0, 0xd8, 0x48, 255),
    "s1": (0x3a, 0x3a, 0x50, 255),
    "s2": (0x6a, 0x6a, 0x80, 255),
    "o": (0xf0, 0x88, 0x38, 255),
    "y": (0xf8, 0xd0, 0x40, 255),
    "w": (0xf4, 0xf0, 0xe0, 255),
}

# Chunky 5x7 pixel font for "ZYFEL"
FONT = {
    "Z": [
        "11111",
        "00001",
        "00010",
        "00100",
        "01000",
        "10000",
        "11111",
    ],
    "Y": [
        "10001",
        "10001",
        "01010",
        "00100",
        "00100",
        "00100",
        "00100",
    ],
    "F": [
        "11111",
        "10000",
        "10000",
        "11110",
        "10000",
        "10000",
        "10000",
    ],
    "E": [
        "11111",
        "10000",
        "10000",
        "11110",
        "10000",
        "10000",
        "11111",
    ],
    "L": [
        "10000",
        "10000",
        "10000",
        "10000",
        "10000",
        "10000",
        "11111",
    ],
}


def build_logo():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mask = [[False for _ in range(W)] for _ in range(H)]

    word = "ZYFEL"
    px_scale = 8
    letter_gap = 1
    total_cols = len(word) * 5 + (len(word) - 1) * letter_gap
    start_x = (W - total_cols * px_scale) // 2
    start_y = (H - 7 * px_scale) // 2 - 2

    # Populate letter mask
    cursor_x = start_x
    for ch in word:
        glyph = FONT[ch]
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == "1":
                    for dy in range(px_scale):
                        for dx in range(px_scale):
                            mx = cursor_x + gx * px_scale + dx
                            my = start_y + gy * px_scale + dy
                            if 0 <= mx < W and 0 <= my < H:
                                mask[my][mx] = True
        cursor_x += (5 + letter_gap) * px_scale

    p = im.load()

    # Drop shadow (shifted right/down)
    for y in range(H):
        for x in range(W):
            sx, sy = x - 4, y - 5
            if 0 <= sx < W and 0 <= sy < H and mask[sy][sx]:
                p[x, y] = COLORS["O"]

    # Thick 3px dark outline around letters
    for y in range(H):
        for x in range(W):
            if mask[y][x]:
                continue
            hit = False
            for oy in range(-3, 4):
                ny = y + oy
                if not (0 <= ny < H):
                    continue
                for ox in range(-3, 4):
                    nx = x + ox
                    if 0 <= nx < W and mask[ny][nx]:
                        hit = True
                        break
                if hit:
                    break
            if hit:
                p[x, y] = COLORS["O"]

    # Fill letters with crisp vertical gold -> orange -> wood-bronze shading + cream top glint
    top_y = start_y
    bot_y = start_y + 7 * px_scale - 1
    for y in range(H):
        for x in range(W):
            if not mask[y][x]:
                continue
            rel = (y - top_y) / max(1, bot_y - top_y)
            # Top crisp rim highlight
            is_top_edge = y == 0 or not mask[y - 1][x]
            is_bot_edge = y == H - 1 or not mask[y + 1][x]
            if is_top_edge or (rel < 0.14):
                p[x, y] = COLORS["w"]
            elif is_bot_edge:
                p[x, y] = COLORS["b2"]
            elif rel < 0.56:
                p[x, y] = COLORS["y"]
            elif rel < 0.84:
                p[x, y] = COLORS["o"]
            else:
                p[x, y] = COLORS["b3"]

    # Small green leaf sprout accent on top-right of the 'L'
    lx = start_x + (total_cols * px_scale) - 8
    ly = start_y - 4
    leaf_pts = [
        (0, 2, "g1"), (1, 1, "g2"), (2, 0, "g3"), (3, 0, "g3"),
        (1, 2, "g2"), (2, 1, "g2"), (3, 1, "g2"), (4, 1, "g1"),
        (2, 2, "g1"), (3, 2, "g1"),
    ]
    for dx, dy, ckey in leaf_pts:
        tx, ty = lx + dx * 2, ly + dy * 2
        for sy in range(2):
            for sx in range(2):
                nx, ny = tx + sx, ty + sy
                if 0 <= nx < W and 0 <= ny < H:
                    p[nx, ny] = COLORS[ckey]

    return im


def main():
    logo = build_logo()
    OUT_IMG.parent.mkdir(parents=True, exist_ok=True)
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    logo.save(OUT_IMG)

    scale = 2
    pad = 12
    pw = (W + pad * 2) * scale
    ph = (H + pad * 2) * scale
    prev = Image.new("RGBA", (pw, ph), COLORS["s1"])
    ppix = prev.load()
    for y in range(ph):
        for x in range(pw):
            if ((x // 16) + (y // 16)) % 2 == 0:
                ppix[x, y] = COLORS["s2"]
    prev.alpha_composite(logo.resize((W * scale, H * scale), Image.NEAREST), (pad * scale, pad * scale))
    prev.save(OUT_PREVIEW)
    print(f"Wrote {OUT_IMG} ({logo.size}) and {OUT_PREVIEW} ({prev.size})")


if __name__ == "__main__":
    main()

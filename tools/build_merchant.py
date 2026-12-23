from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEET = ROOT / "public" / "assets" / "sprites" / "merchant.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "merchant_preview.png"

FRAME_W = 32
FRAME_H = 64

COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),
    "b1": (0x4a, 0x2e, 0x1c, 255),
    "b2": (0x7a, 0x4a, 0x2a, 255),
    "b3": (0xb0, 0x78, 0x40, 255),
    "b4": (0xd8, 0xb0, 0x70, 255),
    "g1": (0x2e, 0x5c, 0x2a, 255),
    "g2": (0x4a, 0x9a, 0x3a, 255),
    "s1": (0x3a, 0x3a, 0x50, 255),
    "s2": (0x6a, 0x6a, 0x80, 255),
    "s3": (0xa8, 0xa8, 0xb8, 255),
    "r": (0xd8, 0x48, 0x38, 255),
    "o": (0xf0, 0x88, 0x38, 255),
    "y": (0xf8, 0xd0, 0x40, 255),
    "c": (0x58, 0xa8, 0xe8, 255),
    "w": (0xf4, 0xf0, 0xe0, 255),
}


def make_grid():
    return [[None for _ in range(FRAME_W)] for _ in range(FRAME_H)]


def rect(g, x0, y0, x1, y1, col):
    for y in range(y0, y1 + 1):
        if 0 <= y < FRAME_H:
            for x in range(x0, x1 + 1):
                if 0 <= x < FRAME_W:
                    g[y][x] = col


def px(g, x, y, col):
    if 0 <= x < FRAME_W and 0 <= y < FRAME_H:
        g[y][x] = col


def add_outline(g):
    out = [row[:] for row in g]
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if g[y][x] is not None:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H and g[ny][nx] is not None:
                    out[y][x] = "O"
                    break
    return out


def build_frame(bob=0):
    g = make_grid()

    # Merchant tall rounded hat / hood (b2/b3 with gold buckle)
    y0 = bob
    rect(g, 11, 12 + y0, 20, 14 + y0, "g2")
    rect(g, 10, 15 + y0, 21, 17 + y0, "g2")
    rect(g, 11, 12 + y0, 16, 13 + y0, "g2")
    rect(g, 18, 15 + y0, 21, 17 + y0, "g1")
    rect(g, 8, 18 + y0, 23, 19 + y0, "g1")
    rect(g, 9, 18 + y0, 21, 18 + y0, "g2")
    # Hat band + gold emblem
    rect(g, 10, 17 + y0, 21, 17 + y0, "b2")
    px(g, 15, 17 + y0, "y")
    px(g, 16, 17 + y0, "y")

    # Head / face
    rect(g, 11, 20 + y0, 20, 29 + y0, "b4")
    # Cheek shading on right
    rect(g, 19, 20 + y0, 20, 29 + y0, "b3")
    # Eyes (friendly pixel eyes looking left-ish/front)
    px(g, 13, 23 + y0, "O")
    px(g, 14, 23 + y0, "O")
    px(g, 13, 22 + y0, "w")
    px(g, 18, 23 + y0, "O")
    px(g, 19, 23 + y0, "O")
    px(g, 18, 22 + y0, "w")
    # Nose highlight
    px(g, 16, 24 + y0, "o")
    # Beard & mustache (warm brown)
    rect(g, 11, 26 + y0, 20, 30 + y0, "b2")
    rect(g, 12, 26 + y0, 19, 28 + y0, "b3")
    rect(g, 13, 30 + y0, 18, 31 + y0, "b2")
    rect(g, 14, 31 + y0, 17, 31 + y0, "b1")
    # Smile / mouth peek
    px(g, 15, 27 + y0, "O")
    px(g, 16, 27 + y0, "O")

    # Shoulders & rich merchant cloak (green/blue/brown trim)
    rect(g, 8, 32 + y0, 23, 35 + y0, "g2")
    rect(g, 19, 32 + y0, 23, 35 + y0, "g1")
    # Cream scarf/collar
    rect(g, 11, 31 + y0, 20, 33 + y0, "w")
    rect(g, 14, 34 + y0, 17, 35 + y0, "w")

    # Torso coat & apron
    rect(g, 9, 36 + y0, 22, 50 + y0, "b2")
    rect(g, 18, 36 + y0, 22, 50 + y0, "b1")
    # Cream apron center
    rect(g, 12, 37 + y0, 19, 50 + y0, "b4")
    rect(g, 17, 37 + y0, 19, 50 + y0, "b3")
    # Leather belt + gold buckle
    rect(g, 9, 43 + y0, 22, 44 + y0, "b1")
    rect(g, 14, 42 + y0, 17, 45 + y0, "y")
    rect(g, 15, 43 + y0, 16, 44 + y0, "o")

    # Arms + pouch on right side
    rect(g, 7, 35 + y0, 9, 44 + y0, "g2")
    rect(g, 7, 44 + y0, 9, 46 + y0, "b4")  # left hand
    rect(g, 22, 35 + y0, 24, 44 + y0, "g1")
    rect(g, 22, 44 + y0, 24, 46 + y0, "b3")  # right hand

    # Coin pouch hanging on belt
    rect(g, 20, 45 + y0, 24, 49 + y0, "b3")
    rect(g, 21, 46 + y0, 23, 48 + y0, "y")
    px(g, 21, 46 + y0, "w")

    # Backpack / merchant bundle slightly visible behind shoulder
    rect(g, 5, 34 + y0, 7, 42 + y0, "b2")
    rect(g, 5, 34 + y0, 6, 36 + y0, "r")
    px(g, 6, 35 + y0, "y")

    # Trousers & sturdy boots (feet ALWAYS planted on row 62 inner -> outline row 63)
    rect(g, 10, 51, 14, 58, "s2")
    rect(g, 17, 51, 21, 58, "s1")
    rect(g, 10, 51, 11, 58, "s3")
    # Boots touching y=62 (outline at y=63)
    rect(g, 9, 59, 14, 62, "b1")
    rect(g, 10, 59, 13, 60, "b2")
    rect(g, 17, 59, 22, 62, "b1")
    rect(g, 18, 59, 21, 60, "b2")

    return add_outline(g)


def render_grid(g):
    im = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    pix = im.load()
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            c = g[y][x]
            if c is not None:
                pix[x, y] = COLORS[c]
    return im


def main():
    f0 = render_grid(build_frame(bob=0))
    f1 = render_grid(build_frame(bob=1))

    sheet = Image.new("RGBA", (FRAME_W * 2, FRAME_H), (0, 0, 0, 0))
    sheet.paste(f0, (0, 0))
    sheet.paste(f1, (FRAME_W, 0))

    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SHEET)

    # Preview at 4x on strictly palette.hex background (s1 / s2 checkerboard)
    scale = 4
    pad = 8
    pw = (FRAME_W * 2 + pad * 3) * scale
    ph = (FRAME_H + pad * 2) * scale
    prev = Image.new("RGBA", (pw, ph), COLORS["s1"])
    ppix = prev.load()
    for y in range(ph):
        for x in range(pw):
            if ((x // 16) + (y // 16)) % 2 == 0:
                ppix[x, y] = COLORS["s2"]
    prev.alpha_composite(f0.resize((FRAME_W * scale, FRAME_H * scale), Image.NEAREST), (pad * scale, pad * scale))
    prev.alpha_composite(f1.resize((FRAME_W * scale, FRAME_H * scale), Image.NEAREST), ((pad * 2 + FRAME_W) * scale, pad * scale))
    prev.save(OUT_PREVIEW)
    print(f"Wrote {OUT_SHEET} ({sheet.size}) and {OUT_PREVIEW} ({prev.size})")


if __name__ == "__main__":
    main()

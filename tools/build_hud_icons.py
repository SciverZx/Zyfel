from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEET = ROOT / "public" / "assets" / "ui" / "hud_icons.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "hud_icons_preview.png"

SIZE = 16

COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),
    "b1": (0x4a, 0x2e, 0x1c, 255),
    "b2": (0x7a, 0x4a, 0x2a, 255),
    "s1": (0x3a, 0x3a, 0x50, 255),
    "s2": (0x6a, 0x6a, 0x80, 255),
    "r": (0xd8, 0x48, 0x38, 255),
    "o": (0xf0, 0x88, 0x38, 255),
    "y": (0xf8, 0xd0, 0x40, 255),
    "w": (0xf4, 0xf0, 0xe0, 255),
}

HEART_MAP = [
    "................",
    "................",
    "..OOOO....OOOO..",
    ".OrrrrO..OrrrrO.",
    "OrwwrrrOOrrrrrrO",
    "OrwrrrrrrrrrrroO",
    "OrrrrrrrrrrrrroO",
    "OrrrrrrrrrrrrroO",
    ".OrrrrrrrrrrroO.",
    "..OrrrrrrrrroO..",
    "...OrrrrrrroO...",
    "....OrrrrroO....",
    ".....OrrroO.....",
    "......OroO......",
    ".......OO.......",
    "................",
]

COIN_MAP = [
    "................",
    ".....OOOOOO.....",
    "...OOyyyyyyOO...",
    "..OywwwwyyyyoO..",
    "..OywyyyyyyyoO..",
    ".OywyOOyyyyyyoO.",
    ".OyyOywoyyyyyoO.",
    ".OyyOywoyyyyyoO.",
    ".OyyOywoyyyyyoO.",
    ".OyyOywoyyyyyoO.",
    ".OyyyOOyyyyyyoO.",
    "..OyyyyyyyyooO..",
    "..OyyyyyyoooO...",
    "...OOooooOO.....",
    ".....OOOOOO.....",
    "................",
]


def render_map(rows):
    im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    p = im.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                p[x, y] = COLORS[ch]
    return im


def main():
    heart = render_map(HEART_MAP)
    coin = render_map(COIN_MAP)

    sheet = Image.new("RGBA", (SIZE * 2, SIZE), (0, 0, 0, 0))
    sheet.paste(heart, (0, 0))
    sheet.paste(coin, (SIZE, 0))

    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SHEET)

    scale = 8
    pad = 4
    pw = (SIZE * 2 + pad * 3) * scale
    ph = (SIZE + pad * 2) * scale
    prev = Image.new("RGBA", (pw, ph), COLORS["s1"])
    ppix = prev.load()
    for y in range(ph):
        for x in range(pw):
            if ((x // 16) + (y // 16)) % 2 == 0:
                ppix[x, y] = COLORS["s2"]
    prev.alpha_composite(heart.resize((SIZE * scale, SIZE * scale), Image.NEAREST), (pad * scale, pad * scale))
    prev.alpha_composite(coin.resize((SIZE * scale, SIZE * scale), Image.NEAREST), ((pad * 2 + SIZE) * scale, pad * scale))
    prev.save(OUT_PREVIEW)
    print(f"Wrote {OUT_SHEET} ({sheet.size}) and {OUT_PREVIEW} ({prev.size})")


if __name__ == "__main__":
    main()

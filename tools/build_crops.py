from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEET = ROOT / "public" / "assets" / "sprites" / "crops.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "crops_preview.png"

FRAME_W = 32
FRAME_H = 32
FRAME_COUNT = 8

# Strict palette.hex colors
COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),  # outline (dark warm)
    "d": (0x2e, 0x5c, 0x2a, 255),  # dark green
    "g": (0x4a, 0x9a, 0x3a, 255),  # mid green
    "l": (0xa0, 0xd8, 0x48, 255),  # light lime green
    "r": (0xd8, 0x48, 0x38, 255),  # deep orange-red shadow
    "o": (0xf0, 0x88, 0x38, 255),  # bright orange
    "y": (0xf8, 0xd0, 0x40, 255),  # golden highlight
    "b": (0x4a, 0x2e, 0x1c, 255),  # dark brown
    "m": (0x7a, 0x4a, 0x2a, 255),  # mid brown
}

def make_grid():
    return [[None for _ in range(FRAME_W)] for _ in range(FRAME_H)]

def px(grid, x, y, ch):
    if 0 <= x < FRAME_W and 0 <= y < FRAME_H:
        grid[y][x] = ch

def rect(grid, x0, y0, w, h, ch):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            px(grid, x, y, ch)

def ellipse(grid, cx, cy, rx, ry, ch):
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            nx = (x - cx) / rx
            ny = (y - cy) / ry
            if nx * nx + ny * ny <= 1.0:
                px(grid, x, y, ch)

def add_outline(grid, keep_bottom_clean=False):
    out = [row[:] for row in grid]
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if grid[y][x] is not None:
                continue
            has_n = False
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H and grid[ny][nx] is not None:
                    has_n = True
                    break
            if has_n:
                out[y][x] = "O"
    if keep_bottom_clean:
        # Leave pixels untouched so plant base directly meets farmland when desired
        pass
    return out

def render_grid(grid):
    img = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            ch = grid[y][x]
            if ch is not None:
                img.putpixel((x, y), COLORS[ch])
    return img

def shift_to_bottom(grid):
    max_y = -1
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if grid[y][x] is not None:
                max_y = y
    if max_y == -1 or max_y == FRAME_H - 1:
        return grid
    dy = (FRAME_H - 1) - max_y
    shifted = make_grid()
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if grid[y][x] is not None and 0 <= y + dy < FRAME_H:
                shifted[y + dy][x] = grid[y][x]
    return shifted

# ------------------------------------------------------------------
# CARROT FRAMES (0..3)
# ------------------------------------------------------------------
def build_carrot_0():
    # Tiny sprout, two small green leaves, ~8px tall (base at y=31)
    g = make_grid()
    # Center stem
    rect(g, 15, 27, 2, 4, "g")
    px(g, 16, 29, "d")
    px(g, 16, 30, "d")
    # Left leaf (light side)
    px(g, 12, 25, "l"); px(g, 13, 25, "l")
    px(g, 13, 26, "g"); px(g, 14, 26, "g"); px(g, 12, 26, "l")
    px(g, 14, 27, "g")
    # Right leaf
    px(g, 18, 25, "l"); px(g, 19, 25, "g")
    px(g, 17, 26, "g"); px(g, 18, 26, "g"); px(g, 19, 26, "d")
    px(g, 17, 27, "d")
    return shift_to_bottom(add_outline(g))

def build_carrot_1():
    # Small plant, 3-4 leaves, ~14px tall
    g = make_grid()
    # Central stalk
    rect(g, 15, 23, 2, 8, "g")
    rect(g, 16, 24, 1, 7, "d")
    # Center upright leaf
    px(g, 15, 19, "l"); px(g, 16, 20, "l")
    px(g, 15, 20, "l"); px(g, 15, 21, "g"); px(g, 16, 21, "g")
    px(g, 15, 22, "g"); px(g, 16, 22, "d")
    # Left leaf
    px(g, 10, 22, "l"); px(g, 11, 21, "l"); px(g, 12, 22, "l")
    px(g, 11, 22, "g"); px(g, 12, 23, "g"); px(g, 13, 23, "g"); px(g, 14, 24, "g")
    px(g, 12, 24, "d"); px(g, 13, 24, "d")
    # Right leaf
    px(g, 19, 21, "l"); px(g, 20, 22, "g"); px(g, 21, 22, "g")
    px(g, 18, 22, "g"); px(g, 19, 22, "g"); px(g, 17, 23, "g"); px(g, 18, 23, "d")
    px(g, 19, 23, "d"); px(g, 17, 24, "d")
    # Lower side shoots
    px(g, 12, 26, "l"); px(g, 13, 26, "g"); px(g, 14, 27, "g")
    px(g, 18, 26, "g"); px(g, 19, 27, "d"); px(g, 17, 27, "d")
    return shift_to_bottom(add_outline(g))

def build_carrot_2():
    # Bushy feathery green leaves, ~22px tall, hint of orange at soil line
    g = make_grid()
    # Hint of orange carrot crown at bottom
    rect(g, 14, 28, 4, 3, "o")
    px(g, 14, 28, "y")
    px(g, 17, 29, "r"); px(g, 17, 30, "r")
    px(g, 13, 30, "o"); px(g, 18, 30, "r")
    # Main stem cluster above carrot
    rect(g, 14, 22, 4, 6, "g")
    rect(g, 17, 23, 1, 5, "d")
    # Tall feathery center frond
    for y in range(11, 22):
        px(g, 15, y, "l" if y < 16 else "g")
        px(g, 16, y, "g" if y < 17 else "d")
    px(g, 14, 12, "l"); px(g, 17, 13, "g")
    px(g, 13, 15, "l"); px(g, 14, 15, "g"); px(g, 17, 16, "g"); px(g, 18, 16, "d")
    px(g, 13, 18, "l"); px(g, 14, 18, "g"); px(g, 17, 19, "g"); px(g, 18, 19, "d")
    # Left feathery frond
    for (x, y, c) in [
        (10, 16, "l"), (11, 16, "l"), (9, 17, "l"), (10, 17, "g"), (11, 17, "g"),
        (12, 18, "l"), (11, 18, "g"), (10, 19, "g"), (12, 19, "g"), (13, 20, "g"),
        (12, 20, "g"), (13, 21, "g"), (11, 21, "d"), (12, 21, "d"), (13, 22, "g"),
        (9, 21, "l"), (10, 22, "g"), (11, 23, "g"), (12, 23, "d"), (13, 24, "g"),
        (10, 24, "g"), (11, 25, "d"), (12, 25, "d"),
    ]:
        px(g, x, y, c)
    # Right feathery frond
    for (x, y, c) in [
        (20, 15, "l"), (21, 16, "g"), (22, 17, "d"), (20, 16, "g"), (19, 17, "g"),
        (21, 17, "g"), (18, 18, "g"), (19, 18, "g"), (20, 18, "d"), (19, 19, "g"),
        (18, 20, "g"), (20, 20, "d"), (17, 21, "g"), (18, 21, "d"), (19, 21, "d"),
        (21, 22, "g"), (20, 22, "g"), (19, 23, "d"), (18, 23, "d"), (21, 24, "d"),
        (20, 25, "d"), (18, 25, "d"),
    ]:
        px(g, x, y, c)
    return shift_to_bottom(add_outline(g))

def build_carrot_3():
    # Ripe carrot: full leafy top ~26px tall, bright orange carrot top clearly visible at bottom
    g = make_grid()
    # Big bright orange carrot crown sticking out of soil
    ellipse(g, 15.5, 28.5, 5.5, 4.2, "o")
    # Crop below y=30
    for x in range(FRAME_W):
        px(g, x, 31, None)
    # Shading & highlight on carrot top (top-left light)
    for y in range(25, 31):
        for x in range(10, 22):
            if g[y][x] == "o":
                if x <= 14 and y <= 27:
                    g[y][x] = "y"
                elif x >= 18 or y == 30:
                    g[y][x] = "r"
    # Horizontal carrot ridges
    px(g, 13, 27, "r"); px(g, 14, 27, "r")
    px(g, 17, 28, "r"); px(g, 18, 28, "r")
    px(g, 12, 29, "r"); px(g, 13, 29, "r")

    # Full lush leafy crown (starts at y=6)
    # Center tall frond
    for y in range(7, 25):
        px(g, 15, y, "l" if y < 15 else "g")
        px(g, 16, y, "g" if y < 16 else "d")
    px(g, 14, 7, "l"); px(g, 15, 6, "l"); px(g, 16, 7, "g")
    px(g, 13, 9, "l"); px(g, 14, 9, "l"); px(g, 17, 10, "g"); px(g, 18, 10, "d")
    px(g, 12, 12, "l"); px(g, 13, 12, "l"); px(g, 14, 12, "g")
    px(g, 17, 12, "g"); px(g, 18, 12, "g"); px(g, 19, 13, "d")
    px(g, 13, 15, "l"); px(g, 14, 15, "g"); px(g, 17, 15, "g"); px(g, 18, 15, "d")
    px(g, 14, 18, "g"); px(g, 17, 18, "g"); px(g, 13, 21, "g"); px(g, 18, 21, "d")

    # Left sweeping frond
    for (x, y, c) in [
        (8, 13, "l"), (9, 12, "l"), (10, 12, "l"), (7, 14, "l"), (8, 14, "l"),
        (9, 13, "g"), (10, 13, "g"), (11, 14, "l"), (10, 14, "g"), (9, 15, "g"),
        (11, 15, "g"), (12, 16, "g"), (13, 17, "g"), (12, 17, "g"), (11, 17, "d"),
        (10, 17, "d"), (8, 18, "l"), (9, 18, "g"), (10, 19, "g"), (11, 19, "g"),
        (12, 19, "g"), (13, 20, "g"), (11, 20, "d"), (12, 21, "d"), (9, 21, "g"),
        (10, 22, "g"), (11, 22, "d"), (12, 23, "g"), (13, 23, "g"), (14, 24, "g"),
        (13, 24, "d"),
    ]:
        px(g, x, y, c)

    # Right sweeping frond
    for (x, y, c) in [
        (21, 12, "l"), (22, 12, "g"), (23, 13, "g"), (24, 14, "d"),
        (20, 13, "g"), (21, 13, "g"), (22, 14, "g"), (23, 14, "d"),
        (19, 14, "g"), (20, 15, "g"), (21, 15, "d"), (19, 16, "g"),
        (18, 17, "g"), (19, 17, "d"), (20, 17, "d"), (22, 18, "g"), (23, 18, "d"),
        (21, 18, "g"), (20, 19, "g"), (19, 19, "d"), (18, 20, "g"),
        (21, 21, "g"), (20, 22, "d"), (19, 22, "d"), (18, 23, "d"), (17, 24, "d"),
    ]:
        px(g, x, y, c)

    # Re-stamp carrot crown front pixels so outline cleanly hugs crown
    ellipse(g, 15.5, 28.5, 5.2, 3.8, "o")
    for y in range(25, 31):
        for x in range(10, 22):
            if g[y][x] == "o":
                if x <= 14 and y <= 27:
                    g[y][x] = "y"
                elif x >= 18 or y == 30:
                    g[y][x] = "r"
    px(g, 13, 27, "r"); px(g, 14, 27, "r")
    px(g, 17, 28, "r"); px(g, 18, 28, "r")
    px(g, 12, 29, "r"); px(g, 13, 29, "r")
    # Small green collar where leaves emerge from carrot top
    px(g, 13, 24, "g"); px(g, 14, 24, "l"); px(g, 15, 24, "g"); px(g, 16, 24, "g"); px(g, 17, 24, "d")
    px(g, 14, 25, "d"); px(g, 15, 25, "g"); px(g, 16, 25, "d")
    return shift_to_bottom(add_outline(g))

# ------------------------------------------------------------------
# PUMPKIN FRAMES (4..7)
# ------------------------------------------------------------------
def build_pumpkin_0():
    # Tiny sprout with two round leaves, ~8px tall
    g = make_grid()
    rect(g, 15, 27, 2, 4, "g")
    px(g, 16, 29, "d"); px(g, 16, 30, "d")
    # Left round cotyledon
    ellipse(g, 12.5, 26, 2.1, 1.5, "l")
    px(g, 13, 27, "g"); px(g, 14, 27, "g")
    # Right round cotyledon
    ellipse(g, 18.5, 26, 2.1, 1.5, "g")
    px(g, 18, 25, "l"); px(g, 19, 27, "d"); px(g, 17, 27, "d")
    return shift_to_bottom(add_outline(g))

def build_pumpkin_1():
    # Small vine with 2-3 big leaves and a tiny green bud, ~12px tall
    g = make_grid()
    # Ground vine
    rect(g, 10, 29, 12, 2, "g")
    rect(g, 10, 30, 12, 1, "d")
    # Stem up
    rect(g, 15, 25, 2, 5, "g")
    # Tiny green bud
    px(g, 15, 28, "l"); px(g, 16, 28, "g"); px(g, 15, 29, "l"); px(g, 16, 29, "d")
    # Left big rounded leaf
    ellipse(g, 10.5, 24.5, 3.3, 2.5, "g")
    ellipse(g, 9.8, 23.8, 1.8, 1.2, "l")
    px(g, 12, 26, "d"); px(g, 11, 26, "d")
    # Right big rounded leaf
    ellipse(g, 20.5, 24.5, 3.3, 2.5, "g")
    ellipse(g, 19.8, 23.8, 1.6, 1.1, "l")
    px(g, 22, 26, "d"); px(g, 21, 26, "d")
    # Center top leaf
    ellipse(g, 15.5, 22, 2.8, 2.1, "g")
    px(g, 14, 21, "l"); px(g, 15, 21, "l"); px(g, 17, 23, "d")
    return shift_to_bottom(add_outline(g))

def build_pumpkin_2():
    # Wider vine with large leaves and a small green pumpkin, ~18px tall
    g = make_grid()
    # Vine base
    rect(g, 5, 29, 22, 2, "g")
    rect(g, 6, 30, 20, 1, "d")
    # Back large leaves
    ellipse(g, 8.5, 22, 4.2, 3.1, "g")
    ellipse(g, 7.5, 21, 2.2, 1.5, "l")
    ellipse(g, 22.5, 22.5, 4.2, 3.0, "g")
    ellipse(g, 21.5, 21.5, 2.0, 1.3, "l")
    ellipse(g, 15.5, 19, 4.5, 3.3, "g")
    ellipse(g, 14.2, 17.8, 2.3, 1.6, "l")
    px(g, 18, 21, "d"); px(g, 17, 21, "d"); px(g, 11, 24, "d"); px(g, 24, 24, "d")
    # Small green unripe pumpkin in front
    ellipse(g, 15.5, 26.5, 4.4, 3.8, "g")
    for y in range(23, 31):
        for x in range(11, 21):
            if g[y][x] == "g" and ((x - 15.5) / 4.4) ** 2 + ((y - 26.5) / 3.8) ** 2 <= 1.0:
                if x in (13, 14) and y in (24, 25, 26):
                    g[y][x] = "l"
                elif x >= 18 or y >= 29:
                    g[y][x] = "d"
                elif x == 15:
                    g[y][x] = "d"
    # Tiny stem on top of green pumpkin
    rect(g, 15, 21, 2, 2, "b")
    px(g, 15, 21, "m")
    # Tiny curling tendril
    px(g, 6, 26, "l"); px(g, 5, 27, "g")
    px(g, 25, 26, "g"); px(g, 26, 27, "d")
    return shift_to_bottom(add_outline(g))

def build_pumpkin_3():
    # Ripe big round orange pumpkin (~18px wide, ~16px tall) with short green stem & leaves beside it
    g = make_grid()
    # Left leaf behind/beside pumpkin
    ellipse(g, 6.2, 25.5, 3.5, 2.7, "g")
    px(g, 4, 24, "l"); px(g, 5, 24, "l"); px(g, 6, 24, "l")
    px(g, 5, 27, "d"); px(g, 6, 27, "d")
    # Right leaf behind/beside pumpkin
    ellipse(g, 25.2, 25.8, 3.4, 2.6, "g")
    px(g, 24, 24, "l"); px(g, 25, 24, "l")
    px(g, 26, 27, "d"); px(g, 27, 27, "d")
    # Short green/brown stem on top
    rect(g, 14, 13, 4, 4, "g")
    px(g, 14, 13, "l"); px(g, 15, 13, "l"); px(g, 17, 14, "d"); px(g, 17, 15, "d"); px(g, 17, 16, "d")
    px(g, 15, 12, "g"); px(g, 16, 12, "d")
    # Slight curve to stem tip
    px(g, 17, 12, "d")

    # Big round orange pumpkin (x = 7..24 -> 18px wide, y = 16..30 -> 15px tall + outline = 16-17px)
    ellipse(g, 15.5, 23.5, 8.8, 7.2, "o")
    # Shade ribs cleanly (3-4 shades: y highlight, o mid, r deep shadow)
    for y in range(16, 31):
        for x in range(6, 26):
            if g[y][x] != "o":
                continue
            # Rib shadows at vertical seams
            if x in (11, 15, 16, 20) and y >= 18 and y <= 29:
                if x == 15:
                    g[y][x] = "r"
                elif x == 11 and y >= 19:
                    g[y][x] = "r"
                elif x == 20 and y >= 19:
                    g[y][x] = "r"
            # Bottom/right warm shadow
            if y >= 28 or x >= 22:
                g[y][x] = "r"
            # Top-left bright specular highlights on each rib
            elif y in (18, 19, 20, 21) and x in (9, 10, 12, 13, 14):
                g[y][x] = "y"
            elif y in (18, 19, 20) and x in (17, 18):
                g[y][x] = "y"
    # Soft rim highlight on far-left rib
    px(g, 8, 22, "y"); px(g, 8, 23, "y")
    px(g, 13, 22, "y"); px(g, 13, 23, "y")
    # Re-apply clear base ribs
    for y in range(19, 29):
        px(g, 15, y, "r")
    px(g, 15, 17, "r"); px(g, 16, 17, "r")
    px(g, 11, 20, "r"); px(g, 11, 21, "r"); px(g, 11, 26, "r"); px(g, 11, 27, "r")
    px(g, 20, 20, "r"); px(g, 20, 21, "r"); px(g, 20, 26, "r"); px(g, 20, 27, "r")
    # Tiny dark seam right under stem
    px(g, 14, 16, "r"); px(g, 15, 16, "r"); px(g, 16, 16, "r"); px(g, 17, 16, "r")
    # Keep tiny foreground leaf tip on right
    px(g, 24, 28, "g"); px(g, 25, 28, "d"); px(g, 25, 27, "g")
    # Little vine curl on left
    px(g, 4, 28, "l"); px(g, 5, 29, "g")
    return shift_to_bottom(add_outline(g))

def main():
    builders = [
        build_carrot_0,
        build_carrot_1,
        build_carrot_2,
        build_carrot_3,
        build_pumpkin_0,
        build_pumpkin_1,
        build_pumpkin_2,
        build_pumpkin_3,
    ]
    sheet = Image.new("RGBA", (FRAME_W * FRAME_COUNT, FRAME_H), (0, 0, 0, 0))
    for i, fn in enumerate(builders):
        grid = fn()
        frame_img = render_grid(grid)
        sheet.paste(frame_img, (i * FRAME_W, 0))

    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SHEET)

    # Save 6x checkerboard preview in raw/ for easy inspection
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    scale = 6
    pw, ph = sheet.width * scale, sheet.height * scale
    bg = Image.new("RGBA", (pw, ph), (0xf4, 0xf0, 0xe0, 255))
    for y in range(0, ph, 16):
        for x in range(0, pw, 16):
            c = (0xa8, 0xa8, 0xb8, 255) if ((x // 16 + y // 16) % 2 == 0) else (0xf4, 0xf0, 0xe0, 255)
            for yy in range(y, min(y + 16, ph)):
                for xx in range(x, min(x + 16, pw)):
                    bg.putpixel((xx, yy), c)
    # Draw subtle frame dividers on preview only (palette color #3a3a50)
    scaled = sheet.resize((pw, ph), Image.NEAREST)
    bg.alpha_composite(scaled)
    for i in range(1, FRAME_COUNT):
        fx = i * FRAME_W * scale
        for y in range(ph):
            bg.putpixel((fx, y), (0x3a, 0x3a, 0x50, 255))
    bg.save(OUT_PREVIEW)
    print(f"Saved {OUT_SHEET} ({sheet.size[0]}x{sheet.size[1]})")
    print(f"Saved {OUT_PREVIEW} ({bg.size[0]}x{bg.size[1]})")

if __name__ == "__main__":
    main()

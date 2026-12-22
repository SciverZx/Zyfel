from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEET = ROOT / "public" / "assets" / "sprites" / "slime.png"
OUT_RAW = ROOT / "public" / "assets" / "raw" / "slime_raw.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "slime_preview.png"

FRAME_W = 32
FRAME_H = 32
FRAME_COUNT = 4

# Strict palette.hex colors only
COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),  # dark warm outline & features (never pure black)
    "d": (0x2e, 0x5c, 0x2a, 255),  # dark green shadow
    "g": (0x4a, 0x9a, 0x3a, 255),  # mid green body
    "l": (0xa0, 0xd8, 0x48, 255),  # light lime green (translucent look)
    "w": (0xf4, 0xf0, 0xe0, 255),  # cream specular highlight / eye glint
}


def make_grid():
    return [[None for _ in range(FRAME_W)] for _ in range(FRAME_H)]


def px(grid, x, y, ch):
    if 0 <= x < FRAME_W and 0 <= y < FRAME_H:
        grid[y][x] = ch


def build_blob_frame(width, height, arch_power=2.0, eye_mode="normal"):
    """
    Build a smooth-edged pixel-art slime dome centered horizontally with
    its outer 1px dark outline touching bottom row (y=31).
    Outer bounding box width = width, height = height.
    """
    g = make_grid()
    inner_w = width - 2
    inner_h = height - 2
    bottom_inner_y = FRAME_H - 2  # y=30 so outline sits on y=31
    top_inner_y = bottom_inner_y - inner_h + 1
    cx = (FRAME_W - 1) / 2.0  # 15.5
    rx = inner_w / 2.0
    ry = float(inner_h)

    # Fill body silhouette with dome shape (flat bottom, rounded sides/top)
    for y in range(top_inner_y, bottom_inner_y + 1):
        # Normalized height from bottom (0 at bottom, 1 at top)
        t = (bottom_inner_y - y) / max(1.0, ry - 0.5)
        # Slightly bulbous just above bottom for cute jelly look
        if y == bottom_inner_y:
            half_w = rx - 1.1
        elif y == bottom_inner_y - 1:
            half_w = rx - 0.2
        else:
            curve = max(0.0, 1.0 - (t ** arch_power))
            half_w = rx * (curve ** 0.55)

        if half_w < 0.8:
            continue

        x0 = int(round(cx - half_w + 0.5))
        x1 = int(round(cx + half_w - 0.5))
        for x in range(x0, x1 + 1):
            # 4-shade jelly shading (light from top-left)
            nx = (x - cx) / max(1.0, rx)  # -1 left .. +1 right
            ny = (y - (top_inner_y + bottom_inner_y) / 2.0) / max(1.0, ry / 2.0)  # -1 top .. +1 bottom

            if y >= bottom_inner_y - 1 or (ny > 0.35 and nx > -0.15) or nx > 0.68:
                ch = "d"
            elif (nx < 0.05 and ny < -0.18) or (nx < -0.25 and ny < 0.2):
                ch = "l"
            else:
                ch = "g"
            px(g, x, y, ch)

    # Subtle translucent lime bounce near the bottom-left inside edge
    for x in range(FRAME_W):
        y = bottom_inner_y - 2
        if 0 <= y < FRAME_H and g[y][x] in ("g", "d") and x < cx - 1:
            if g[y][x - 1] is not None and g[y][x + 1] is not None:
                if (x - int(cx)) % 2 == 0:
                    px(g, x, y, "l")

    # Add crisp glossy highlight arc on top-left
    hl_y = top_inner_y + max(1, inner_h // 6)
    hl_x = int(round(cx - rx * 0.48))
    if 0 <= hl_y < FRAME_H and 0 <= hl_x < FRAME_W:
        if g[hl_y][hl_x] is not None:
            px(g, hl_x, hl_y, "w")
            if g[hl_y][hl_x + 1] is not None:
                px(g, hl_x + 1, hl_y, "w")
        if hl_y + 1 < FRAME_H and hl_x - 1 >= 0 and g[hl_y + 1][hl_x - 1] is not None:
            px(g, hl_x - 1, hl_y + 1, "w")
        if hl_y + 2 < FRAME_H and hl_x - 1 >= 0 and g[hl_y + 2][hl_x - 1] is not None and inner_h >= 16:
            px(g, hl_x - 1, hl_y + 2, "l")

    # Second tiny glossy dot near top-left
    dot_y = top_inner_y + max(2, inner_h // 3)
    dot_x = int(round(cx - rx * 0.25))
    if 0 <= dot_y < FRAME_H and 0 <= dot_x < FRAME_W and g[dot_y][dot_x] in ("l", "g") and inner_h >= 14:
        px(g, dot_x, dot_y, "w")

    # Faces RIGHT: eyes shifted right of center
    eye_y = top_inner_y + int(round(inner_h * 0.50))
    left_eye_x = int(round(cx + 0.5))
    right_eye_x = left_eye_x + (5 if width >= 26 else 4)

    if eye_mode == "normal":
        # Cute mischievous 2x3 eyes looking right
        for ex in (left_eye_x, right_eye_x):
            px(g, ex, eye_y - 1, "O")
            px(g, ex + 1, eye_y - 1, "O")
            px(g, ex, eye_y, "O")
            px(g, ex + 1, eye_y, "O")
            px(g, ex, eye_y + 1, "O")
            px(g, ex + 1, eye_y + 1, "O")
            # Tiny top-left specular glint
            px(g, ex, eye_y - 1, "w")
        # Small mischievous smirk mouth
        my = eye_y + 3
        mx = left_eye_x + 2
        px(g, mx, my, "O")
        px(g, mx + 1, my, "O")
        px(g, mx + 2, my - 1, "O")

    elif eye_mode == "squish":
        # Slightly wider/lower mischievous eyes
        for ex in (left_eye_x, right_eye_x):
            px(g, ex, eye_y, "O")
            px(g, ex + 1, eye_y, "O")
            px(g, ex, eye_y + 1, "O")
            px(g, ex + 1, eye_y + 1, "O")
            px(g, ex, eye_y, "w")
        # Slight grin
        my = eye_y + 3
        mx = left_eye_x + 2
        if my <= bottom_inner_y - 1:
            px(g, mx, my, "O")
            px(g, mx + 1, my, "O")
            px(g, mx + 2, my - 1, "O")

    elif eye_mode == "jump":
        # Wide open excited eyes in mid-air jump
        ey = top_inner_y + int(round(inner_h * 0.42))
        lex = int(round(cx + 0.0))
        rex = lex + 4
        for ex in (lex, rex):
            px(g, ex, ey - 2, "O")
            px(g, ex + 1, ey - 2, "O")
            px(g, ex, ey - 1, "w")
            px(g, ex + 1, ey - 1, "O")
            px(g, ex, ey, "O")
            px(g, ex + 1, ey, "O")
            px(g, ex, ey + 1, "O")
            px(g, ex + 1, ey + 1, "O")
        # Cute open 'o' mouth
        my = ey + 3
        mx = lex + 2
        px(g, mx, my, "O")
        px(g, mx + 1, my, "O")

    elif eye_mode == "land":
        # Squinting eyes (> <) on landing squash
        ey = top_inner_y + int(round(inner_h * 0.48))
        lex = int(round(cx + 0.5))
        rex = lex + 5
        # Horizontal squint bars with subtle tilt
        px(g, lex, ey - 1, "O")
        px(g, lex + 1, ey, "O")
        px(g, lex + 2, ey, "O")
        px(g, rex, ey, "O")
        px(g, rex + 1, ey, "O")
        px(g, rex + 2, ey - 1, "O")
        # Flat wide mouth
        my = ey + 2
        mx = lex + 3
        if my <= bottom_inner_y - 1:
            px(g, mx, my, "O")
            px(g, mx + 1, my, "O")

    # Add 1px dark outline around filled pixels
    out = [row[:] for row in g]
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if g[y][x] is not None:
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H and g[ny][nx] is not None:
                    out[y][x] = "O"
                    break
    return out


def render_grid(grid):
    img = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            ch = grid[y][x]
            if ch is not None:
                img.putpixel((x, y), COLORS[ch])
    return img


def measure_frame(img, idx):
    pixels = img.load()
    min_x, max_x = FRAME_W, -1
    min_y, max_y = FRAME_H, -1
    opaque = 0
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if pixels[x, y][3] > 0:
                opaque += 1
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y
    w = max_x - min_x + 1
    h = max_y - min_y + 1
    cx = (min_x + max_x) / 2.0
    print(f"Frame {idx}: bbox=({min_x}..{max_x}, {min_y}..{max_y}) size={w}x{h} bottom={max_y} centerX={cx:.1f} px={opaque}")


def main():
    frames = [
        build_blob_frame(width=26, height=18, arch_power=2.1, eye_mode="normal"),
        build_blob_frame(width=28, height=16, arch_power=2.2, eye_mode="squish"),
        build_blob_frame(width=20, height=26, arch_power=1.9, eye_mode="jump"),
        build_blob_frame(width=30, height=12, arch_power=2.4, eye_mode="land"),
    ]

    sheet = Image.new("RGBA", (FRAME_W * FRAME_COUNT, FRAME_H), (0, 0, 0, 0))
    for i, grid in enumerate(frames):
        f_img = render_grid(grid)
        measure_frame(f_img, i)
        sheet.paste(f_img, (i * FRAME_W, 0))

    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    OUT_RAW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SHEET)
    sheet.save(OUT_RAW)

    # Create 4x nearest-neighbor preview on dark sky background
    scale = 4
    preview = Image.new("RGBA", (sheet.width * scale, sheet.height * scale), (0x1a, 0x1c, 0x2c, 255))
    big = sheet.resize((sheet.width * scale, sheet.height * scale), Image.NEAREST)
    preview.alpha_composite(big)
    preview.save(OUT_PREVIEW)
    print(f"Saved {OUT_SHEET} ({sheet.width}x{sheet.height})")
    print(f"Saved {OUT_PREVIEW} ({preview.width}x{preview.height})")


if __name__ == "__main__":
    main()

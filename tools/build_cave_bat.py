from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEET = ROOT / "public" / "assets" / "sprites" / "cave_bat.png"
OUT_RAW = ROOT / "public" / "assets" / "raw" / "cave_bat_raw.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "cave_bat_preview.png"

FRAME_W = 32
FRAME_H = 32
FRAME_COUNT = 4

# Strict palette.hex colors only
COLORS = {
    "O": (0x1a, 0x14, 0x10, 255),  # dark warm outline (never pure black)
    "s": (0x3a, 0x3a, 0x50, 255),  # dark purple-grey shadow
    "m": (0x6a, 0x6a, 0x80, 255),  # mid purple-grey fur / wing membrane
    "l": (0xa8, 0xa8, 0xb8, 255),  # light lavender-grey highlight / finger bones / wing rim
    "r": (0xd8, 0x48, 0x38, 255),  # menacing small red eyes
    "w": (0xf4, 0xf0, 0xe0, 255),  # tiny white fangs / eye sparkle
}


def make_grid():
    return [[None for _ in range(FRAME_W)] for _ in range(FRAME_H)]


def px(grid, x, y, ch):
    if 0 <= x < FRAME_W and 0 <= y < FRAME_H:
        grid[y][x] = ch


def draw_line(grid, x0, y0, x1, y1, ch):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(steps + 1):
        t = i / steps
        x = int(round(x0 + (x1 - x0) * t))
        y = int(round(y0 + (y1 - y0) * t))
        px(grid, x, y, ch)


def fill_poly_pixels(grid, points, ch):
    """Fill a simple polygon using scanline even-odd test (hard pixel edges)."""
    min_y = max(0, min(p[1] for p in points))
    max_y = min(FRAME_H - 1, max(p[1] for p in points))
    n = len(points)
    for y in range(min_y, max_y + 1):
        intersections = []
        for i in range(n):
            x1, y1 = points[i]
            x2, y2 = points[(i + 1) % n]
            if y1 == y2:
                continue
            if (y1 <= y < y2) or (y2 <= y < y1):
                ix = x1 + (y - y1) * (x2 - x1) / (y2 - y1)
                intersections.append(ix)
        intersections.sort()
        for i in range(0, len(intersections), 2):
            if i + 1 < len(intersections):
                xs = int(round(intersections[i]))
                xe = int(round(intersections[i + 1]))
                for x in range(max(0, xs), min(FRAME_W - 1, xe) + 1):
                    px(grid, x, y, ch)


def draw_wing(grid, side, shoulder, wrist, tip, mid_scallop, inner_scallop, is_back=False):
    """
    Draw a leathery bat wing with finger bones and lighter top/outer edges
    so it reads clearly against a dark cave background.
    """
    membrane = "s" if is_back else "m"
    bone = "m" if is_back else "l"
    rim = "l"

    # Filled wing membrane polygon
    poly = [shoulder, wrist, tip, mid_scallop, inner_scallop]
    fill_poly_pixels(grid, poly, membrane)

    # Dark shade along the bottom/scalloped underside
    draw_line(grid, tip[0], tip[1], mid_scallop[0], mid_scallop[1], "s")
    draw_line(grid, mid_scallop[0], mid_scallop[1], inner_scallop[0], inner_scallop[1], "s")

    # Finger bones radiating from wrist
    draw_line(grid, wrist[0], wrist[1], tip[0], tip[1], bone)
    draw_line(grid, wrist[0], wrist[1], mid_scallop[0], mid_scallop[1], bone)
    draw_line(grid, wrist[0], wrist[1], inner_scallop[0], inner_scallop[1], bone)

    # Leading edge highlight (top-left light readability against dark cave)
    draw_line(grid, shoulder[0], shoulder[1], wrist[0], wrist[1], rim)
    draw_line(grid, wrist[0], wrist[1], tip[0], tip[1], rim)

    # Subtle outer pixel highlight on wing scallops for dark-cave contrast
    px(grid, tip[0], tip[1], rim)
    px(grid, mid_scallop[0], mid_scallop[1], bone)


def draw_bat_body(grid):
    """
    Draw fixed cave bat body (head, torso, pointed ears, red eyes, tiny fangs)
    centered at x=15..16, y=11..21, facing RIGHT.
    Identical pixels in every frame.
    """
    # Pointed ears (left ear slightly brighter from top-left light)
    ear_l = [(12, 12), (12, 9), (13, 10), (14, 12)]
    fill_poly_pixels(grid, ear_l, "m")
    px(grid, 12, 9, "l")
    px(grid, 12, 10, "l")
    px(grid, 13, 11, "s")  # inner ear shadow

    ear_r = [(17, 12), (18, 9), (19, 10), (19, 12)]
    fill_poly_pixels(grid, ear_r, "m")
    px(grid, 18, 9, "l")
    px(grid, 19, 10, "m")
    px(grid, 18, 11, "s")  # inner ear shadow

    # Head & fuzzy torso oval (fixed position across all 4 frames)
    cx, cy = 15.5, 16.0
    rx, ry = 4.2, 5.1
    for y in range(10, 23):
        for x in range(10, 22):
            nx = (x - cx) / rx
            ny = (y - cy) / ry
            if nx * nx + ny * ny <= 1.0:
                # 3-shade fur (light from top-left)
                if ny < -0.25 and nx < 0.2:
                    ch = "l"
                elif ny > 0.45 or nx > 0.55:
                    ch = "s"
                else:
                    ch = "m"
                px(grid, x, y, ch)

    # Extra fuzzy tuft on top-left cheek/chest
    px(grid, 13, 12, "l")
    px(grid, 14, 12, "l")
    px(grid, 12, 14, "l")
    px(grid, 15, 20, "s")
    px(grid, 16, 20, "s")

    # Small red menacing eyes facing RIGHT
    # Left-side eye (closer to center)
    px(grid, 15, 14, "r")
    px(grid, 16, 14, "r")
    px(grid, 15, 15, "r")
    px(grid, 16, 15, "r")
    px(grid, 15, 14, "w")  # tiny specular glint

    # Right-side eye (toward front)
    px(grid, 18, 14, "r")
    px(grid, 19, 14, "r")
    px(grid, 18, 15, "r")
    px(grid, 19, 15, "r")
    px(grid, 18, 14, "w")

    # Tiny dark brow / snout accent
    px(grid, 15, 13, "s")
    px(grid, 18, 13, "s")

    # Small menacing mouth with two tiny white fangs pointing down
    px(grid, 16, 17, "O")
    px(grid, 17, 17, "O")
    px(grid, 18, 17, "O")
    px(grid, 19, 17, "O")
    px(grid, 16, 18, "w")
    px(grid, 19, 18, "w")

    # Tiny tucked feet below torso
    px(grid, 14, 21, "s")
    px(grid, 17, 21, "s")


def add_outline(grid):
    out = [row[:] for row in grid]
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if grid[y][x] is not None:
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H and grid[ny][nx] is not None:
                    out[y][x] = "O"
                    break
    return out


def build_frame(pose):
    g = make_grid()

    # Wing poses (kept strictly within x=1..30 and y=2..28 so outline has margin)
    if pose == "up":
        # Frame 0 (1): wings raised high above body (upstroke start)
        draw_wing(
            g, "left",
            shoulder=(13, 14), wrist=(9, 6), tip=(4, 5),
            mid_scallop=(8, 11), inner_scallop=(11, 16),
            is_back=False,
        )
        draw_wing(
            g, "right",
            shoulder=(18, 14), wrist=(22, 6), tip=(27, 5),
            mid_scallop=(23, 11), inner_scallop=(20, 16),
            is_back=True,
        )
    elif pose == "mid_up":
        # Frame 1 (2): wings half raised, angled up and outward
        draw_wing(
            g, "left",
            shoulder=(13, 15), wrist=(7, 9), tip=(2, 11),
            mid_scallop=(6, 15), inner_scallop=(10, 17),
            is_back=False,
        )
        draw_wing(
            g, "right",
            shoulder=(18, 15), wrist=(24, 9), tip=(29, 11),
            mid_scallop=(25, 15), inner_scallop=(21, 17),
            is_back=True,
        )
    elif pose == "down":
        # Frame 2 (3): wings lowered, spread down and outward (downstroke)
        draw_wing(
            g, "left",
            shoulder=(13, 16), wrist=(7, 21), tip=(3, 26),
            mid_scallop=(7, 24), inner_scallop=(11, 20),
            is_back=False,
        )
        draw_wing(
            g, "right",
            shoulder=(18, 16), wrist=(24, 21), tip=(28, 26),
            mid_scallop=(24, 24), inner_scallop=(20, 20),
            is_back=True,
        )
    elif pose == "mid_down":
        # Frame 3 (4): wings half lowered, angled slightly down
        draw_wing(
            g, "left",
            shoulder=(13, 16), wrist=(6, 17), tip=(2, 20),
            mid_scallop=(6, 20), inner_scallop=(10, 19),
            is_back=False,
        )
        draw_wing(
            g, "right",
            shoulder=(18, 16), wrist=(25, 17), tip=(29, 20),
            mid_scallop=(25, 20), inner_scallop=(21, 19),
            is_back=True,
        )

    # Always draw body on top so it stays identically crisp in every frame
    draw_bat_body(g)
    return add_outline(g)


def render_grid(grid):
    img = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            ch = grid[y][x]
            if ch is not None:
                img.putpixel((x, y), COLORS[ch])
    return img


def main():
    poses = ["up", "mid_up", "down", "mid_down"]
    sheet = Image.new("RGBA", (FRAME_W * FRAME_COUNT, FRAME_H), (0, 0, 0, 0))

    for i, pose in enumerate(poses):
        grid = build_frame(pose)
        img = render_grid(grid)
        px_data = img.load()
        xs = [x for y in range(FRAME_H) for x in range(FRAME_W) if px_data[x, y][3] > 0]
        ys = [y for y in range(FRAME_H) for x in range(FRAME_W) if px_data[x, y][3] > 0]
        print(
            f"Frame {i} ({pose}): bbox=({min(xs)}..{max(xs)}, {min(ys)}..{max(ys)}) "
            f"size={max(xs)-min(xs)+1}x{max(ys)-min(ys)+1} bottom={max(ys)} "
            f"centerX={(min(xs)+max(xs))/2:.1f}"
        )
        sheet.paste(img, (i * FRAME_W, 0))

    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    OUT_RAW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SHEET)
    sheet.save(OUT_RAW)

    # 4x nearest-neighbor preview on dark cave background (#1a1c2c)
    scale = 4
    preview = Image.new("RGBA", (sheet.width * scale, sheet.height * scale), (0x1a, 0x1c, 0x2c, 255))
    big = sheet.resize((sheet.width * scale, sheet.height * scale), Image.NEAREST)
    preview.alpha_composite(big)
    preview.save(OUT_PREVIEW)
    print(f"Saved {OUT_SHEET} ({sheet.width}x{sheet.height})")
    print(f"Saved {OUT_PREVIEW} ({preview.width}x{preview.height})")


if __name__ == "__main__":
    main()

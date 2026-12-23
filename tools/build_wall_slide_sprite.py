from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PLAYER_PATH = ROOT / "public" / "assets" / "sprites" / "player.png"
OUT_SPRITE = ROOT / "public" / "assets" / "sprites" / "player_wall_slide.png"

# Strict palette.hex colors
OUTLINE = (0x1A, 0x14, 0x10, 255)
HAIR_DARK = (0x4A, 0x2E, 0x1C, 255)
HAIR_MID = (0x7A, 0x4A, 0x2A, 255)
SKIN_MID = (0xB0, 0x78, 0x40, 255)
SKIN_HI = (0xD8, 0xB0, 0x70, 255)
SCARF = (0xD8, 0x48, 0x38, 255)
SCARF_HI = (0xF0, 0x88, 0x38, 255)
TUNIC = (0x58, 0xA8, 0xE8, 255)
TUNIC_SHADE = (0x3A, 0x3A, 0x50, 255)
BELT = (0xF8, 0xD0, 0x40, 255)
PANTS_DARK = (0x3A, 0x3A, 0x50, 255)
PANTS_MID = (0x6A, 0x6A, 0x80, 255)
EYE_WHITE = (0xF4, 0xF0, 0xE0, 255)


def new_grid(w=32, h=64):
    return [[None for _ in range(w)] for _ in range(h)]


def px(g, x, y, c):
    if 0 <= y < len(g) and 0 <= x < len(g[0]):
        g[y][x] = c


def draw_line(g, x0, y0, x1, y1, thickness, c):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(steps + 1):
        t = i / steps
        cx = round(x0 + (x1 - x0) * t)
        cy = round(y0 + (y1 - y0) * t)
        for dy in range(-(thickness // 2), (thickness + 1) // 2):
            for dx in range(-(thickness // 2), (thickness + 1) // 2):
                px(g, cx + dx, cy + dy, c)


def apply_outline(g):
    h, w = len(g), len(g[0])
    out = [r[:] for r in g]
    for y in range(h):
        for x in range(w):
            if g[y][x] is not None:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and g[ny][nx] is not None:
                    out[y][x] = OUTLINE
                    break
    return out


def copy_head_from_idle(g, idle0, dx=0, dy=0):
    """Copy exact organic head/hair/face from idle frame 0 (rows 13..29)."""
    for y in range(13, 30):
        for x in range(0, 24):
            c = idle0.getpixel((x, y))
            if c[3] > 0:
                tx, ty = x + dx, y + dy
                if 0 <= tx < 32 and 0 <= ty < 64:
                    g[ty][tx] = c


def build_wall_slide_frame(idle0, frame_idx=0):
    """
    32x64 facing RIGHT against a wall (unshifted — zero clipped pixels).
    Approved v3 relaxed one-hand hang pose:
      - Wall-side arm straight UP holding wall (only hand touches wall).
      - Wall-side leg bent, boot sole planted on wall (dust spawn point).
      - Outer arm hangs loosely DOWN with clear air gap from torso.
      - Outer leg hangs nearly straight DOWN with clear air gap from wall.
      - Torso slightly open facing camera, leaning away from wall.
      - 2 frames: subtle hanging limb sway + scarf flutters upward.
    Rightmost opaque outline pixel is x=25 (so GameScene aligns visual sprite
    flush against body.right / body.left with zero gap and zero wall overlap).
    """
    g = new_grid(32, 64)
    swing = 0 if frame_idx == 0 else 1

    # 1. Wall-side arm reaching STRAIGHT UP holding the wall
    draw_line(g, 16, 29, 20, 21, 3, TUNIC_SHADE)
    draw_line(g, 20, 21, 22, 11, 3, SKIN_MID)
    draw_line(g, 21, 8, 23, 10, 3, SKIN_HI)
    px(g, 23, 11, SKIN_MID)

    # 2. Scarf fluttering UPWARD behind outer shoulder
    if frame_idx == 0:
        draw_line(g, 10, 30, 6, 24, 3, SCARF)
        draw_line(g, 6, 24, 4, 19, 2, SCARF)
        px(g, 7, 25, SCARF_HI)
        px(g, 5, 20, SCARF_HI)
    else:
        draw_line(g, 10, 30, 5, 25, 3, SCARF)
        draw_line(g, 5, 25, 2, 20, 2, SCARF)
        px(g, 6, 26, SCARF_HI)
        px(g, 3, 21, SCARF_HI)

    # 3. Outer (hanging) arm dangling loosely DOWN with clear air gap
    arm_end_x = 4 - swing
    arm_end_y = 43 + swing
    draw_line(g, 9, 31, 6, 35, 3, TUNIC)
    draw_line(g, 6, 35, arm_end_x, arm_end_y, 2, SKIN_MID)
    px(g, arm_end_x, arm_end_y + 1, SKIN_HI)

    # 4. Bent wall-side leg — boot sole planted on wall
    hip_y = 42
    draw_line(g, 13, hip_y, 19, 45, 4, PANTS_DARK)
    draw_line(g, 19, 45, 19, 50, 3, PANTS_DARK)
    draw_line(g, 19, 50, 23, 50, 3, HAIR_DARK)
    px(g, 23, 49, HAIR_DARK)
    px(g, 23, 51, HAIR_MID)

    # 5. Slightly open torso leaning away from wall
    for y in range(30, 43):
        t = (y - 30) / 12.0
        left_x = round(10 - t * 1)
        right_x = round(17 - t * 1)
        for x in range(left_x, right_x + 1):
            c = TUNIC
            if x >= right_x - 1:
                c = TUNIC_SHADE
            elif y >= 39:
                c = HAIR_DARK
            px(g, x, y, c)
    px(g, 12, 39, BELT)
    px(g, 13, 39, BELT)
    px(g, 12, 40, BELT)
    px(g, 13, 40, EYE_WHITE)

    # Scarf collar wrap
    draw_line(g, 10, 30, 17, 30, 3, SCARF)
    draw_line(g, 11, 30, 15, 30, 1, SCARF_HI)

    # 6. Outer leg hanging nearly STRAIGHT DOWN
    leg_end_x = 9 - swing
    leg_end_y = 60
    draw_line(g, 11, hip_y + 1, 10 - swing, 51, 4, PANTS_MID)
    draw_line(g, 10 - swing, 51, leg_end_x, leg_end_y - 3, 3, PANTS_MID)
    draw_line(g, leg_end_x - 1, leg_end_y - 2, leg_end_x + 2, leg_end_y - 1, 3, HAIR_MID)
    draw_line(g, leg_end_x - 1, leg_end_y, leg_end_x + 2, leg_end_y + 1, 2, HAIR_DARK)

    # 7. Exact idle head/hair/face copied directly
    copy_head_from_idle(g, idle0, dx=-2, dy=2)

    out = apply_outline(g)
    im = Image.new("RGBA", (32, 64), (0, 0, 0, 0))
    p = im.load()
    for y in range(64):
        for x in range(32):
            if out[y][x] is not None:
                p[x, y] = out[y][x]
    return im


def main():
    player_sheet = Image.open(PLAYER_PATH).convert("RGBA")
    idle0 = player_sheet.crop((0, 0, 32, 64))
    f0 = build_wall_slide_frame(idle0, 0)
    f1 = build_wall_slide_frame(idle0, 1)

    pal = {
        tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
        for h in (ROOT / "palette.hex").read_text().splitlines()
        if h.strip()
    }
    sheet = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for idx, f in enumerate((f0, f1)):
        data = f.getdata() if not hasattr(f, "get_flattened_data") else f.get_flattened_data()
        extra = {px_c[:3] for px_c in data if px_c[3] > 0} - pal
        if extra:
            raise SystemExit(f"Frame {idx} has off-palette colors: {extra}")
        sheet.paste(f, (idx * 32, 0))

    OUT_SPRITE.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_SPRITE)
    print(f"OK saved {OUT_SPRITE} (64x64, 2 frames)")
    print(f"frame0 bbox={f0.getbbox()}")
    print(f"frame1 bbox={f1.getbbox()}")


if __name__ == "__main__":
    main()

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / "public" / "assets" / "tiles" / "tileset.png"
LEAF_LARGE_PATH = ROOT / "public" / "assets" / "sprites" / "leaf_clump_large.png"
LEAF_SMALL_PATH = ROOT / "public" / "assets" / "sprites" / "leaf_clump_small.png"

OUT_MID = ROOT / "public" / "assets" / "sprites" / "trunk_mid.png"
OUT_BASE = ROOT / "public" / "assets" / "sprites" / "trunk_base.png"
OUT_TOP = ROOT / "public" / "assets" / "sprites" / "trunk_top.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "tree_trunk_preview.png"

# Strict palette.hex colors
OUTLINE = (0x1A, 0x14, 0x10, 255)
WOOD_DARK = (0x4A, 0x2E, 0x1C, 255)
WOOD_MID = (0x7A, 0x4A, 0x2A, 255)
WOOD_LIGHT = (0xB0, 0x78, 0x40, 255)
WOOD_HI = (0xD8, 0xB0, 0x70, 255)
BG_SLATE = (0x3A, 0x3A, 0x50, 255)
BG_SKY = (0x58, 0xA8, 0xE8, 255)
FRAME_REF = (0xA8, 0xA8, 0xB8, 255)

# Nominal trunk column spans x = 6..25 (20px wide, centered in 32px tile)
# Shared across all horizontal seams (base top, mid top/bottom, top bottom).
# [6] OUTLINE | [7..10] LIGHT (4px) | [11..19] MID (9px) | [20..24] DARK (5px) | [25] OUTLINE
SEAM_LEFT = 6
SEAM_RIGHT = 25
CANON_LIGHT_END = 4
CANON_DARK_START = 6

MID_W, MID_H = 32, 32

# Base frame includes 12px margin left/right for flaring roots and 4px bottom overlap into grass top.
BASE_MARGIN_X = 12
BASE_MARGIN_BOTTOM = 4
BASE_W = 32 + BASE_MARGIN_X * 2  # 56
BASE_H = 32 + BASE_MARGIN_BOTTOM  # 36

# Top frame includes 16px margin left/right and 16px above so forked branches enter the canopy cleanly.
TOP_MARGIN_X = 16
TOP_MARGIN_TOP = 16
TOP_W = 32 + TOP_MARGIN_X * 2  # 64
TOP_H = 32 + TOP_MARGIN_TOP  # 48


def new_grid(w, h):
    return [[None for _ in range(w)] for _ in range(h)]


def set_px(grid, x, y, color):
    if 0 <= y < len(grid) and 0 <= x < len(grid[0]):
        grid[y][x] = color


def fill_rect(grid, x0, y0, x1, y1, color):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            set_px(grid, x, y, color)


def fill_ellipse(grid, cx, cy, rx, ry, color, only_empty=False):
    h = len(grid)
    w = len(grid[0])
    for y in range(max(0, int(cy - ry - 1)), min(h, int(cy + ry + 2))):
        for x in range(max(0, int(cx - rx - 1)), min(w, int(cx + rx + 2))):
            dx = (x - cx) / rx
            dy = (y - cy) / ry
            if dx * dx + dy * dy <= 1.0:
                if not only_empty or grid[y][x] is None:
                    grid[y][x] = color


def fill_capsule(grid, x0, y0, x1, y1, r0, r1, color):
    steps = max(int(max(abs(x1 - x0), abs(y1 - y0)) * 2), 1)
    for i in range(steps + 1):
        t = i / steps
        cx = x0 + (x1 - x0) * t
        cy = y0 + (y1 - y0) * t
        r = r0 + (r1 - r0) * t
        fill_ellipse(grid, cx, cy, r, r, color)


def shade_trunk_row(grid, y, x_left, x_right, light_delta=0, dark_delta=0):
    """Consistent single-outline cylinder shading with organic boundary deltas."""
    light_max = max(2, min(7, CANON_LIGHT_END + light_delta))
    dark_max = max(2, min(8, (CANON_DARK_START - 1) + dark_delta))
    for x in range(x_left, x_right + 1):
        rel_l = x - x_left
        rel_r = x_right - x
        if rel_l == 0 or rel_r == 0:
            c = OUTLINE
        elif rel_l <= light_max:
            c = WOOD_LIGHT
        elif rel_r <= dark_max:
            c = WOOD_DARK
        else:
            c = WOOD_MID
        set_px(grid, x, y, c)


def make_organic_column(w, h, x_left, x_right, light_wave, dark_wave, y_start=0, y_end=None):
    """Fill trunk column with smooth jagged wood-grain light/dark boundaries (no boxy blocks)."""
    if y_end is None:
        y_end = h
    grid = new_grid(w, h)
    for y in range(y_start, y_end):
        ld = light_wave[y] if y < len(light_wave) else 0
        dd = dark_wave[y] if y < len(dark_wave) else 0
        shade_trunk_row(grid, y, x_left, x_right, light_delta=ld, dark_delta=dd)
    return grid


def apply_outline_masked(grid, protect_rows=None, skip_x_range=None, skip_y_range=None):
    """Apply 1px outline only around protruding pixels so straight trunk walls never double to ##."""
    h = len(grid)
    w = len(grid[0])
    out = [row[:] for row in grid]
    for y in range(h):
        if protect_rows and y in protect_rows:
            continue
        for x in range(w):
            if grid[y][x] is not None:
                continue
            if skip_x_range and skip_y_range:
                if skip_x_range[0] <= x <= skip_x_range[1] and skip_y_range[0] <= y <= skip_y_range[1]:
                    continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and grid[ny][nx] is not None:
                    out[y][x] = OUTLINE
                    break
    return out


def grid_to_img(grid):
    h = len(grid)
    w = len(grid[0])
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for y in range(h):
        for x in range(w):
            if grid[y][x] is not None:
                px[x, y] = grid[y][x]
    return img


def draw_broken_bark(grid, strokes):
    """Short broken staggered wood grain notches (no long straight lines)."""
    for x, y, length, color in strokes:
        for dy in range(length):
            set_px(grid, x, y + dy, color)


def make_mid_variants():
    # Variant 0: clean organic bark with tapered wood-grain shading (0 delta at seam rows)
    wave_l0 = [0, 0, 0, 1, 1, 1, 0, 0, 0, -1, -1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, -1, -1, 0, 0, 0, 0, 0, 0]
    wave_d0 = [0, 0, 0, 0, -1, -1, 0, 0, 1, 1, 1, 0, 0, 0, -1, -1, 0, 0, 0, 1, 1, 1, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0]
    g0 = make_organic_column(MID_W, MID_H, SEAM_LEFT, SEAM_RIGHT, wave_l0, wave_d0)
    draw_broken_bark(g0, [
        (8, 5, 3, WOOD_HI),
        (9, 13, 4, WOOD_HI),
        (8, 22, 2, WOOD_HI),
        (12, 3, 4, WOOD_DARK),
        (13, 10, 3, WOOD_LIGHT),
        (14, 17, 5, WOOD_DARK),
        (16, 6, 4, WOOD_DARK),
        (17, 23, 4, WOOD_DARK),
        (19, 11, 3, WOOD_MID),
        (22, 16, 4, WOOD_MID),
        (21, 25, 3, WOOD_MID),
        (11, 26, 3, WOOD_DARK),
    ])
    shade_trunk_row(g0, 0, SEAM_LEFT, SEAM_RIGHT)
    shade_trunk_row(g0, MID_H - 1, SEAM_LEFT, SEAM_RIGHT)

    # Variant 1: organic bark with a rounded knot (mata kayu)
    wave_l1 = [0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1, -1, 0, 0, 1, 1, 0, 0, 0, -1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]
    wave_d1 = [0, 0, 0, 1, 1, 0, 0, -1, -1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, -1, -1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]
    g1 = make_organic_column(MID_W, MID_H, SEAM_LEFT, SEAM_RIGHT, wave_l1, wave_d1)
    draw_broken_bark(g1, [
        (8, 7, 3, WOOD_HI),
        (8, 20, 3, WOOD_HI),
        (12, 3, 3, WOOD_DARK),
        (13, 21, 4, WOOD_DARK),
        (17, 5, 3, WOOD_DARK),
        (18, 23, 4, WOOD_DARK),
        (22, 9, 3, WOOD_MID),
        (21, 19, 3, WOOD_MID),
    ])
    fill_ellipse(g1, 15, 14, 4.0, 3.4, WOOD_DARK)
    fill_ellipse(g1, 15, 14, 2.8, 2.3, WOOD_MID)
    fill_ellipse(g1, 14, 13, 1.6, 1.3, WOOD_DARK)
    set_px(g1, 12, 12, OUTLINE)
    set_px(g1, 13, 11, OUTLINE)
    set_px(g1, 14, 11, OUTLINE)
    set_px(g1, 15, 11, OUTLINE)
    set_px(g1, 17, 15, OUTLINE)
    set_px(g1, 16, 16, OUTLINE)
    set_px(g1, 15, 16, OUTLINE)
    set_px(g1, 14, 16, OUTLINE)
    set_px(g1, 12, 13, WOOD_LIGHT)
    set_px(g1, 12, 14, WOOD_LIGHT)
    set_px(g1, 13, 12, WOOD_HI)
    set_px(g1, 14, 12, WOOD_LIGHT)
    shade_trunk_row(g1, 0, SEAM_LEFT, SEAM_RIGHT)
    shade_trunk_row(g1, MID_H - 1, SEAM_LEFT, SEAM_RIGHT)

    # Variant 2: organic bark with small branch stub (tunggul cabang) on the right
    wave_l2 = [0, 0, 0, 0, -1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, -1, -1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0]
    wave_d2 = [0, 0, 0, -1, 0, 0, 1, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0]
    g2 = make_organic_column(MID_W, MID_H, SEAM_LEFT, SEAM_RIGHT, wave_l2, wave_d2)
    draw_broken_bark(g2, [
        (8, 12, 4, WOOD_HI),
        (9, 24, 3, WOOD_HI),
        (13, 4, 4, WOOD_DARK),
        (15, 17, 4, WOOD_DARK),
        (12, 22, 3, WOOD_DARK),
        (13, 9, 2, WOOD_LIGHT),
        (17, 6, 3, WOOD_DARK),
        (19, 24, 3, WOOD_MID),
    ])
    stub_mask = new_grid(MID_W, MID_H)
    fill_capsule(stub_mask, 22, 16, 28, 12, 3.0, 2.0, 1)
    for y in range(MID_H):
        for x in range(25, MID_W):
            if stub_mask[y][x] == 1:
                if y <= 13:
                    g2[y][x] = WOOD_LIGHT
                elif y >= 16:
                    g2[y][x] = WOOD_DARK
                else:
                    g2[y][x] = WOOD_MID
    set_px(g2, 25, 13, WOOD_LIGHT)
    set_px(g2, 24, 13, WOOD_MID)
    set_px(g2, 24, 12, WOOD_LIGHT)
    set_px(g2, 28, 11, WOOD_HI)
    set_px(g2, 29, 11, WOOD_LIGHT)
    set_px(g2, 29, 12, WOOD_LIGHT)
    set_px(g2, 29, 13, WOOD_MID)
    set_px(g2, 28, 13, WOOD_DARK)
    # Outline ONLY protruding stub pixels so trunk walls stay single-outline #
    g2 = apply_outline_masked(
        g2,
        protect_rows={0, MID_H - 1},
        skip_x_range=(SEAM_LEFT - 1, SEAM_RIGHT),
        skip_y_range=(0, MID_H - 1),
    )
    shade_trunk_row(g2, 0, SEAM_LEFT, SEAM_RIGHT)
    shade_trunk_row(g2, MID_H - 1, SEAM_LEFT, SEAM_RIGHT)

    return [grid_to_img(g0), grid_to_img(g1), grid_to_img(g2)]


def make_base_variant(has_left=True, has_right=True):
    grid = new_grid(BASE_W, BASE_H)
    ox = BASE_MARGIN_X

    mask = new_grid(BASE_W, BASE_H)
    for y in range(0, 32):
        flare_l = 0
        flare_r = 0
        if y >= 12:
            t = (y - 12) / 20.0
            if has_left:
                flare_l = int(t * t * 6)
            if has_right:
                flare_r = int(t * t * 6)
        x0 = ox + SEAM_LEFT - flare_l
        x1 = ox + SEAM_RIGHT + flare_r
        fill_rect(mask, x0, y, x1, y, 1)

    if has_left:
        fill_capsule(mask, ox + 10, 18, 9, 31, 5.2, 3.6, 1)
        fill_capsule(mask, 9, 31, 4, 32, 3.2, 2.2, 1)
        fill_capsule(mask, ox + 11, 25, 16, 33, 4.0, 2.5, 1)

    if has_right:
        fill_capsule(mask, ox + 21, 18, BASE_W - 10, 31, 5.2, 3.6, 1)
        fill_capsule(mask, BASE_W - 10, 31, BASE_W - 5, 32, 3.2, 2.2, 1)
        fill_capsule(mask, ox + 20, 25, ox + 20, 33, 4.2, 2.8, 1)

    fill_capsule(mask, ox + 15, 22, ox + 15, 32, 5.5, 4.2, 1)

    # On no-root sides, ground the trunk firmly down to y=33 so there is no sharp L-notch at y=32
    if not has_left:
        fill_rect(mask, ox + SEAM_LEFT, 29, ox + 14, 33, 1)
    if not has_right:
        fill_rect(mask, ox + 16, 29, ox + SEAM_RIGHT, 33, 1)

    if not has_left:
        for y in range(BASE_H):
            for x in range(0, ox + SEAM_LEFT):
                mask[y][x] = None
        mask[33][ox + SEAM_LEFT] = None
    if not has_right:
        for y in range(BASE_H):
            for x in range(ox + SEAM_RIGHT + 1, BASE_W):
                mask[y][x] = None
        mask[33][ox + SEAM_RIGHT] = None

    for y in range(BASE_H):
        for x in range(BASE_W):
            if mask[y][x] == 1:
                grid[y][x] = WOOD_MID

    # Upper trunk section (y=0..12) uses exact canonical single-outline organic shading
    wave_lb = [0, 0, 0, 1, 1, 0, 0, 0, -1, 0, 0, 1, 1]
    wave_db = [0, 0, 0, 0, -1, 0, 0, 1, 1, 0, 0, 0, 0]
    for y in range(0, 13):
        shade_trunk_row(grid, y, ox + SEAM_LEFT, ox + SEAM_RIGHT, light_delta=wave_lb[y], dark_delta=wave_db[y])

    for y in range(13, BASE_H):
        for x in range(BASE_W):
            if mask[y][x] != 1:
                continue
            if has_left and x <= ox + 10 and y >= 16:
                if mask[y - 1][x] is None or (y > 1 and mask[y - 2][x] is None):
                    grid[y][x] = WOOD_HI
                elif x <= ox + 8 and y <= 31:
                    grid[y][x] = WOOD_LIGHT
            if ox + 6 <= x <= ox + 10 and y <= 29:
                grid[y][x] = WOOD_LIGHT
            if has_right and x >= ox + 24 and y <= 29 and (mask[y - 1][x] is None or (y > 1 and mask[y - 2][x] is None)):
                grid[y][x] = WOOD_MID
            if x >= ox + 20 and y >= 13:
                grid[y][x] = WOOD_DARK
            if y >= 31 and x >= ox + 12:
                grid[y][x] = WOOD_DARK
            if y + 1 < BASE_H and mask[y + 1][x] is None and y >= 29:
                grid[y][x] = WOOD_DARK

    for y in range(0, 30):
        if mask[y][ox + SEAM_LEFT - 1] is None:
            grid[y][ox + SEAM_LEFT] = OUTLINE
        if mask[y][ox + SEAM_RIGHT + 1] is None:
            grid[y][ox + SEAM_RIGHT] = OUTLINE

    bark_strokes = [
        (ox + 14, 15, 4, WOOD_DARK),
        (ox + 15, 5, 4, WOOD_DARK),
        (ox + 8, 8, 3, WOOD_HI),
    ]
    if has_left:
        bark_strokes.extend([
            (ox + 11, 21, 5, WOOD_DARK),
            (ox + 12, 26, 6, OUTLINE),
            (10, 27, 3, WOOD_LIGHT),
            (7, 29, 2, WOOD_HI),
        ])
    if has_right:
        bark_strokes.extend([
            (ox + 18, 22, 4, WOOD_DARK),
            (ox + 19, 27, 5, OUTLINE),
            (BASE_W - 14, 24, 3, WOOD_MID),
        ])
    draw_broken_bark(grid, bark_strokes)

    out = apply_outline_masked(
        grid,
        protect_rows={0},
        skip_x_range=(ox + SEAM_LEFT - 1, ox + SEAM_RIGHT + 1),
        skip_y_range=(0, 12),
    )
    shade_trunk_row(out, 0, ox + SEAM_LEFT, ox + SEAM_RIGHT)
    return grid_to_img(out)


def make_base_variants():
    # Order matches TRUNK_BASE_FRAMES in src/logic/trees.js:
    # 0: both, 1: left, 2: right, 3: none
    return [
        make_base_variant(has_left=True, has_right=True),
        make_base_variant(has_left=True, has_right=False),
        make_base_variant(has_left=False, has_right=True),
        make_base_variant(has_left=False, has_right=False),
    ]


def make_top_sprite():
    grid = new_grid(TOP_W, TOP_H)
    ox = TOP_MARGIN_X
    oy = TOP_MARGIN_TOP

    mask = new_grid(TOP_W, TOP_H)
    for y in range(oy + 8, TOP_H):
        fill_rect(mask, ox + SEAM_LEFT, y, ox + SEAM_RIGHT, y, 1)

    fill_capsule(mask, ox + 15.5, oy + 12, ox + 15.5, oy + 4, 9.2, 7.6, 1)
    fill_capsule(mask, ox + 11, oy + 10, 12, 7, 5.2, 2.8, 1)
    fill_capsule(mask, 19, 13, 19, 5, 2.6, 1.8, 1)
    fill_capsule(mask, ox + 16, oy + 6, ox + 18, 4, 4.2, 2.4, 1)
    fill_capsule(mask, ox + 21, oy + 11, TOP_W - 10, 9, 4.6, 2.4, 1)
    fill_capsule(mask, ox + 28, oy + 1, ox + 29, 8, 2.2, 1.6, 1)

    for y in range(TOP_H):
        for x in range(TOP_W):
            if mask[y][x] == 1:
                grid[y][x] = WOOD_MID

    # Lower seam section (y=oy+16..TOP_H-1) uses exact canonical single-outline organic shading
    wave_lt = [0, 1, 1, 0, 0, -1, -1, 0, 0, 1, 1, 0, 0, 0, 0, 0]
    wave_dt = [0, 0, -1, 0, 0, 1, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0]
    for i, y in enumerate(range(oy + 16, TOP_H)):
        shade_trunk_row(grid, y, ox + SEAM_LEFT, ox + SEAM_RIGHT, light_delta=wave_lt[i], dark_delta=wave_dt[i])

    for y in range(TOP_H):
        for x in range(TOP_W):
            if mask[y][x] != 1:
                continue
            top_edge = (y > 0 and mask[y - 1][x] is None) or (y > 1 and mask[y - 2][x] is None)
            bot_edge = (y + 1 < TOP_H and mask[y + 1][x] is None) or (y + 2 < TOP_H and mask[y + 2][x] is None)
            left_edge = (x > 0 and mask[y][x - 1] is None) or (x > 1 and mask[y][x - 2] is None)
            right_edge = (x + 1 < TOP_W and mask[y][x + 1] is None) or (x + 2 < TOP_W and mask[y][x + 2] is None)
            if y < oy + 16:
                if top_edge or left_edge:
                    grid[y][x] = WOOD_LIGHT
                    if x < ox + 14 and y < oy + 6 and (y > 0 and mask[y - 1][x] is None):
                        grid[y][x] = WOOD_HI
                elif bot_edge or right_edge:
                    grid[y][x] = WOOD_DARK

    draw_broken_bark(grid, [
        (ox + 13, oy + 3, 4, OUTLINE),
        (ox + 14, oy + 7, 3, WOOD_DARK),
        (ox + 20, oy + 4, 4, OUTLINE),
        (ox + 19, oy + 8, 3, WOOD_DARK),
        (ox + 15, oy + 19, 4, WOOD_DARK),
        (ox + 8, oy + 21, 3, WOOD_HI),
        (ox + 19, oy + 24, 4, WOOD_DARK),
    ])

    out = apply_outline_masked(
        grid,
        protect_rows={TOP_H - 1},
        skip_x_range=(ox + SEAM_LEFT - 1, ox + SEAM_RIGHT + 1),
        skip_y_range=(oy + 16, TOP_H - 1),
    )
    shade_trunk_row(out, TOP_H - 1, ox + SEAM_LEFT, ox + SEAM_RIGHT)
    return grid_to_img(out)


def extract_row_slice(img, x0, x1, y):
    return [img.getpixel((x, y)) for x in range(x0, x1 + 1)]


def verify_seams(mids, bases, top):
    ref = extract_row_slice(mids[0], 0, 31, 0)
    errors = []
    for i, m in enumerate(mids):
        if extract_row_slice(m, 0, 31, 0) != ref:
            errors.append(f"mid[{i}] top row mismatch")
        if extract_row_slice(m, 0, 31, 31) != ref:
            errors.append(f"mid[{i}] bottom row mismatch")
        for y in range(32):
            if m.getpixel((SEAM_LEFT - 1, y))[3] != 0:
                errors.append(f"mid[{i}] extra pixel at left wall x={SEAM_LEFT - 1}, y={y}")
    if extract_row_slice(top, TOP_MARGIN_X, TOP_MARGIN_X + 31, TOP_H - 1) != ref:
        errors.append("top bottom seam mismatch")
    for y in range(TOP_MARGIN_TOP + 16, TOP_H):
        if top.getpixel((TOP_MARGIN_X + SEAM_LEFT - 1, y))[3] != 0:
            errors.append(f"top extra pixel left wall y={y}")
        if top.getpixel((TOP_MARGIN_X + SEAM_RIGHT + 1, y))[3] != 0:
            errors.append(f"top extra pixel right wall y={y}")
    for i, b in enumerate(bases):
        if extract_row_slice(b, BASE_MARGIN_X, BASE_MARGIN_X + 31, 0) != ref:
            errors.append(f"base[{i}] top seam mismatch")
        for y in range(0, 13):
            if b.getpixel((BASE_MARGIN_X + SEAM_LEFT - 1, y))[3] != 0:
                errors.append(f"base[{i}] extra pixel left wall y={y}")
            if b.getpixel((BASE_MARGIN_X + SEAM_RIGHT + 1, y))[3] != 0:
                errors.append(f"base[{i}] extra pixel right wall y={y}")
    return errors


def save_sheet(frames, frame_w, frame_h, out_path):
    sheet = Image.new("RGBA", (frame_w * len(frames), frame_h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f, (i * frame_w, 0))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)


def draw_zoomed(canvas, img, x, y, scale=2):
    if scale == 1:
        canvas.alpha_composite(img, (x, y))
    else:
        scaled = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
        canvas.alpha_composite(scaled, (x, y))


def build_preview(mid_frames, base_img, top_img):
    tileset = Image.open(TILESET_PATH).convert("RGBA")
    grass_tile = tileset.crop((32 * 1, 0, 32 * 2, 32))

    large_sheet = Image.open(LEAF_LARGE_PATH).convert("RGBA")
    small_sheet = Image.open(LEAF_SMALL_PATH).convert("RGBA")
    large_frames = [large_sheet.crop((i * 72, 0, (i + 1) * 72, 72)) for i in range(3)]
    small_frames = [small_sheet.crop((i * 40, 0, (i + 1) * 40, 40)) for i in range(3)]

    W, H = 720, 420
    canvas = Image.new("RGBA", (W, H), BG_SLATE)
    draw = ImageDraw.Draw(canvas)

    for i, f in enumerate(mid_frames):
        fx = 24 + i * 84
        fy = 24
        draw.rectangle([fx - 1, fy - 1, fx + 64, fy + 64], outline=FRAME_REF)
        draw_zoomed(canvas, f, fx, fy, 2)

    bx, by = 24, 120
    draw.rectangle([bx + BASE_MARGIN_X * 2 - 1, by - 1, bx + (BASE_MARGIN_X + 32) * 2, by + 64], outline=FRAME_REF)
    draw_zoomed(canvas, base_img, bx, by, 2)

    tx, ty = 24, 224
    draw.rectangle(
        [tx + TOP_MARGIN_X * 2 - 1, ty + TOP_MARGIN_TOP * 2 - 1, tx + (TOP_MARGIN_X + 32) * 2, ty + TOP_H * 2],
        outline=FRAME_REF,
    )
    draw_zoomed(canvas, top_img, tx, ty, 2)

    stack_w, stack_h = 96, 224
    stack_bg = Image.new("RGBA", (stack_w, stack_h), BG_SKY)
    for gx in range(0, stack_w, 32):
        stack_bg.alpha_composite(grass_tile, (gx, stack_h - 32))
    cx = stack_w // 2
    ground_y = stack_h - 32
    stack_bg.alpha_composite(base_img, (cx - BASE_W // 2, ground_y - 32))
    stack_bg.alpha_composite(mid_frames[0], (cx - 16, ground_y - 64))
    stack_bg.alpha_composite(mid_frames[1], (cx - 16, ground_y - 96))
    stack_bg.alpha_composite(mid_frames[2], (cx - 16, ground_y - 128))
    stack_bg.alpha_composite(top_img, (cx - TOP_W // 2, ground_y - 160 - TOP_MARGIN_TOP))

    def make_tree_scene(trunk_height=5):
        tw, th = 192, 272
        scene = Image.new("RGBA", (tw, th), BG_SKY)
        for gx in range(0, tw, 32):
            scene.alpha_composite(grass_tile, (gx, th - 32))
        tcx = tw // 2
        gy = th - 32
        scene.alpha_composite(base_img, (tcx - BASE_W // 2, gy - 32))
        order = [0, 2, 1, 0, 2]
        for row in range(1, trunk_height - 1):
            m = mid_frames[order[(row - 1) % len(order)]]
            scene.alpha_composite(m, (tcx - 16, gy - 32 * (row + 1)))
        top_tile_y = gy - 32 * trunk_height
        scene.alpha_composite(top_img, (tcx - TOP_W // 2, top_tile_y - TOP_MARGIN_TOP))
        top_cy = top_tile_y + 16
        placements = [
            (small_frames[1], tcx - 54, top_cy + 10),
            (small_frames[2], tcx + 54, top_cy + 10),
            (small_frames[0], tcx - 40, top_cy + 26),
            (small_frames[1], tcx + 40, top_cy + 26),
            (large_frames[2], tcx - 28, top_cy + 6),
            (large_frames[0], tcx + 28, top_cy + 6),
            (large_frames[1], tcx, top_cy - 14),
            (small_frames[0], tcx - 16, top_cy - 32),
            (small_frames[2], tcx + 18, top_cy - 28),
        ]
        for img, px, py in placements:
            scene.alpha_composite(img, (px - img.width // 2, py - img.height // 2))
        return scene

    canvas.alpha_composite(stack_bg, (292, 24))
    canvas.alpha_composite(make_tree_scene(5), (404, 24))

    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT_PREVIEW)


def main():
    mids = make_mid_variants()
    bases = make_base_variants()
    top = make_top_sprite()

    errors = verify_seams(mids, bases, top)
    if errors:
        print("SEAM ERRORS:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)

    save_sheet(mids, MID_W, MID_H, OUT_MID)
    save_sheet(bases, BASE_W, BASE_H, OUT_BASE)
    top.save(OUT_TOP)
    build_preview(mids, bases[0], top)

    print("ALL SEAM CHECKS PASSED (0 errors)!")
    print(f"Saved {OUT_MID} ({MID_W * len(mids)}x{MID_H})")
    print(f"Saved {OUT_BASE} ({BASE_W * len(bases)}x{BASE_H})")
    print(f"Saved {OUT_TOP} ({TOP_W}x{TOP_H})")
    print(f"Saved {OUT_PREVIEW}")


if __name__ == "__main__":
    main()

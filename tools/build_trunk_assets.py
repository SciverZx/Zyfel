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
SEAM_LEFT = 6
SEAM_RIGHT = 25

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


def shade_trunk_row(grid, y, x_left, x_right, shift=0):
    """Apply consistent chunky cylinder shading (light from top-left)."""
    # Canonical width 20 (6..25):
    # [x_left] = OUTLINE
    # [x_left+1 .. x_left+4] = WOOD_LIGHT
    # [x_left+5 .. x_right-6] = WOOD_MID
    # [x_right-5 .. x_right-1] = WOOD_DARK
    # [x_right] = OUTLINE
    for x in range(x_left, x_right + 1):
        rel_l = x - x_left
        rel_r = x_right - x
        if rel_l == 0 or rel_r == 0:
            c = OUTLINE
        elif rel_l <= 4 + shift:
            c = WOOD_LIGHT
        elif rel_r <= 5 - shift:
            c = WOOD_DARK
        else:
            c = WOOD_MID
        set_px(grid, x, y, c)


def apply_outline(grid, protect_rows=None):
    h = len(grid)
    w = len(grid[0])
    out = [row[:] for row in grid]
    for y in range(h):
        if protect_rows and y in protect_rows:
            continue
        for x in range(w):
            if grid[y][x] is not None:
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


def make_mid_base():
    grid = new_grid(MID_W, MID_H)
    for y in range(MID_H):
        shade_trunk_row(grid, y, SEAM_LEFT, SEAM_RIGHT, shift=0)
    return grid


def make_mid_variants():
    # Variant 0: clean chunky bark with staggered short grooves & soft sunlit patches
    g0 = make_mid_base()
    # Chunky sunlit lobe on upper-left mid band
    fill_rect(g0, 7, 5, 11, 10, WOOD_LIGHT)
    fill_rect(g0, 8, 6, 9, 8, WOOD_HI)
    fill_rect(g0, 7, 19, 10, 23, WOOD_LIGHT)
    # Chunky shadow plates on right side
    fill_rect(g0, 18, 9, 23, 14, WOOD_DARK)
    fill_rect(g0, 19, 21, 24, 25, WOOD_DARK)
    # Broken short bark cracks
    draw_broken_bark(g0, [
        (11, 3, 4, WOOD_DARK),
        (12, 12, 3, WOOD_DARK),
        (15, 7, 5, WOOD_DARK),
        (14, 18, 4, WOOD_DARK),
        (17, 25, 3, WOOD_DARK),
        (9, 14, 3, WOOD_MID),
        (16, 15, 2, WOOD_LIGHT),
        (12, 24, 3, WOOD_LIGHT),
        (21, 4, 3, WOOD_MID),
    ])
    # Re-lock exact seam rows (y=0, y=31)
    shade_trunk_row(g0, 0, SEAM_LEFT, SEAM_RIGHT)
    shade_trunk_row(g0, MID_H - 1, SEAM_LEFT, SEAM_RIGHT)

    # Variant 1: chunky bark with a rounded knot (mata kayu)
    g1 = make_mid_base()
    fill_rect(g1, 7, 7, 10, 11, WOOD_LIGHT)
    fill_rect(g1, 19, 14, 24, 20, WOOD_DARK)
    fill_rect(g1, 18, 4, 23, 8, WOOD_DARK)
    draw_broken_bark(g1, [
        (12, 3, 3, WOOD_DARK),
        (17, 22, 4, WOOD_DARK),
        (10, 21, 3, WOOD_LIGHT),
        (11, 25, 3, WOOD_DARK),
        (21, 26, 2, WOOD_MID),
    ])
    # Rounded wood knot centered around (15, 14)
    fill_ellipse(g1, 15, 14, 4.2, 3.6, WOOD_DARK)
    fill_ellipse(g1, 15, 14, 3.0, 2.5, WOOD_MID)
    fill_ellipse(g1, 14, 13, 1.8, 1.5, WOOD_DARK)
    # Dark crease ring around top/bottom of knot + sunlit upper-left lip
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

    # Variant 2: chunky bark with a small branch stub (tunggul cabang) on the right
    g2 = make_mid_base()
    fill_rect(g2, 7, 12, 10, 18, WOOD_LIGHT)
    fill_rect(g2, 8, 13, 9, 15, WOOD_HI)
    fill_rect(g2, 19, 6, 24, 10, WOOD_DARK)
    fill_rect(g2, 18, 22, 23, 27, WOOD_DARK)
    draw_broken_bark(g2, [
        (13, 4, 4, WOOD_DARK),
        (15, 17, 4, WOOD_DARK),
        (11, 22, 3, WOOD_DARK),
        (12, 8, 3, WOOD_LIGHT),
        (10, 26, 2, WOOD_LIGHT),
    ])
    # Stub emerging from x=23..30, y=12..19 (stays inside 32x32 frame with 1px outline!)
    stub_mask = new_grid(MID_W, MID_H)
    fill_capsule(stub_mask, 22, 16, 28, 12, 3.2, 2.2, 1)
    for y in range(MID_H):
        for x in range(24, MID_W):
            if stub_mask[y][x] == 1:
                # Top-left lit ridge, bottom shadow
                if y <= 13:
                    g2[y][x] = WOOD_LIGHT
                elif y >= 16:
                    g2[y][x] = WOOD_DARK
                else:
                    g2[y][x] = WOOD_MID
    # Connect stub smoothly into trunk edge (open dark outline at base of stub)
    for y in range(13, 19):
        set_px(g2, 25, y, WOOD_DARK if y >= 16 else WOOD_MID)
    set_px(g2, 25, 13, WOOD_LIGHT)
    set_px(g2, 24, 13, WOOD_MID)
    set_px(g2, 24, 12, WOOD_LIGHT)
    # Cut flat wood ring face at the tip of the stub
    set_px(g2, 28, 11, WOOD_HI)
    set_px(g2, 29, 11, WOOD_LIGHT)
    set_px(g2, 29, 12, WOOD_LIGHT)
    set_px(g2, 29, 13, WOOD_MID)
    set_px(g2, 28, 13, WOOD_DARK)
    # Outline around the protruding stub only (keeping top/bottom trunk seams clean)
    g2 = apply_outline(g2, protect_rows={0, MID_H - 1})
    shade_trunk_row(g2, 0, SEAM_LEFT, SEAM_RIGHT)
    shade_trunk_row(g2, MID_H - 1, SEAM_LEFT, SEAM_RIGHT)

    return [grid_to_img(g0), grid_to_img(g1), grid_to_img(g2)]


def make_base_variant(has_left=True, has_right=True):
    # Nominal 32x32 tile occupies x = 12..44, y = 0..32
    # Bottom 4 rows (y = 32..35) let roots sit organically on top of the grass tile.
    grid = new_grid(BASE_W, BASE_H)
    ox = BASE_MARGIN_X

    mask = new_grid(BASE_W, BASE_H)
    # Upper trunk flaring gently downward only on sides with a root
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
        # Thick left flaring root curving outwards & gripping down
        fill_capsule(mask, ox + 10, 18, 9, 31, 5.2, 3.6, 1)
        fill_capsule(mask, 9, 31, 4, 32, 3.2, 2.2, 1)
        # Secondary small left root toe
        fill_capsule(mask, ox + 11, 25, 16, 33, 4.0, 2.5, 1)

    if has_right:
        # Thick right flaring root curving outwards & gripping down
        fill_capsule(mask, ox + 21, 18, BASE_W - 10, 31, 5.2, 3.6, 1)
        fill_capsule(mask, BASE_W - 10, 31, BASE_W - 5, 32, 3.2, 2.2, 1)
        # Secondary small right root toe
        fill_capsule(mask, ox + 20, 25, ox + 20, 33, 4.2, 2.8, 1)

    # Rounded center base buttress reaching y=33 (stays strictly within nominal trunk width)
    fill_capsule(mask, ox + 15, 22, ox + 15, 32, 5.5, 4.2, 1)

    # Keep no-root sides strictly inside the nominal 32x32 tile (no overhang into neighbors)
    if not has_left:
        for y in range(BASE_H):
            for x in range(0, ox + SEAM_LEFT):
                mask[y][x] = None
    if not has_right:
        for y in range(BASE_H):
            for x in range(ox + SEAM_RIGHT + 1, BASE_W):
                mask[y][x] = None

    # Paint chunky cel-shaded wood inside mask (light from top-left)
    for y in range(BASE_H):
        row_xs = [x for x in range(BASE_W) if mask[y][x] == 1]
        if not row_xs:
            continue
        for x in row_xs:
            grid[y][x] = WOOD_MID

    # Apply upper trunk cylinder bands so y=0 matches the exact canonical seam
    for y in range(0, 14):
        shade_trunk_row(grid, y, ox + SEAM_LEFT, ox + SEAM_RIGHT)

    # Sunlit top-left planes on left root & center trunk ridge
    for y in range(12, BASE_H):
        for x in range(BASE_W):
            if mask[y][x] != 1:
                continue
            # Left root upper sunlit face
            if has_left and x <= ox + 10 and y >= 16:
                if mask[y - 1][x] is None or (y > 1 and mask[y - 2][x] is None):
                    grid[y][x] = WOOD_HI
                elif x <= ox + 8 and y <= 31:
                    grid[y][x] = WOOD_LIGHT
            # Main left lit column continuing into center buttress
            if ox + 6 <= x <= ox + 11 and y <= 29:
                grid[y][x] = WOOD_LIGHT
            # Right root upper shoulder gets a tiny mid/light rim (catching top-left light)
            if has_right and x >= ox + 24 and y <= 29 and (mask[y - 1][x] is None or (y > 1 and mask[y - 2][x] is None)):
                grid[y][x] = WOOD_MID
            # Deep shadows on bottom-right side & root undersides
            if x >= ox + 20 and y >= 14:
                grid[y][x] = WOOD_DARK
            if y >= 31 and x >= ox + 12:
                grid[y][x] = WOOD_DARK
            # Under-root overhang shadows on very bottom row
            if y + 1 < BASE_H and mask[y + 1][x] is None and y >= 29:
                grid[y][x] = WOOD_DARK

    # Dark crease splits separating root toes where present
    bark_strokes = [
        (ox + 14, 15, 4, WOOD_DARK),
        (ox + 15, 5, 4, WOOD_DARK),
        (ox + 10, 8, 3, WOOD_HI),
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

    # Outline around silhouette (keeping top seam clean and straight sides crisp)
    out = apply_outline(grid, protect_rows={0})
    # Re-lock exact seam row at y=0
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
    # Nominal 32x32 tile occupies x = 16..48, y = 16..48
    # Upper 16px (y=0..15) and left/right 16px spread forked branches into the canopy.
    grid = new_grid(TOP_W, TOP_H)
    ox = TOP_MARGIN_X
    oy = TOP_MARGIN_TOP

    mask = new_grid(TOP_W, TOP_H)

    # Lower trunk column connecting seamlessly at y = TOP_H - 1 (row 47)
    for y in range(oy + 8, TOP_H):
        fill_rect(mask, ox + SEAM_LEFT, y, ox + SEAM_RIGHT, y, 1)

    # Slight pinch at fork shoulder
    fill_capsule(mask, ox + 15.5, oy + 12, ox + 15.5, oy + 4, 9.2, 7.6, 1)

    # Thick left main branch reaching up-left deep into the leaves
    fill_capsule(mask, ox + 11, oy + 10, 12, 7, 5.2, 2.8, 1)
    # Small secondary twig off left branch
    fill_capsule(mask, 19, 13, 19, 5, 2.6, 1.8, 1)

    # Center-upper vertical fork reaching top edge of canopy core
    fill_capsule(mask, ox + 16, oy + 6, ox + 18, 4, 4.2, 2.4, 1)

    # Right main branch spreading up-right into the leaves
    fill_capsule(mask, ox + 21, oy + 11, TOP_W - 10, 9, 4.6, 2.4, 1)
    # Small upward shoot off right branch
    fill_capsule(mask, ox + 28, oy + 1, ox + 29, 8, 2.2, 1.6, 1)

    # Base fill
    for y in range(TOP_H):
        for x in range(TOP_W):
            if mask[y][x] == 1:
                grid[y][x] = WOOD_MID

    # Consistent cylinder shading on lower seam section
    for y in range(oy + 16, TOP_H):
        shade_trunk_row(grid, y, ox + SEAM_LEFT, ox + SEAM_RIGHT)

    # Sunlit top-left planes on branches & right shadow undersides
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

    # Inner dark fork creases separating branches cleanly
    draw_broken_bark(grid, [
        (ox + 13, oy + 3, 4, OUTLINE),
        (ox + 14, oy + 7, 3, WOOD_DARK),
        (ox + 20, oy + 4, 4, OUTLINE),
        (ox + 19, oy + 8, 3, WOOD_DARK),
        (ox + 15, oy + 19, 4, WOOD_DARK),
        (ox + 10, oy + 22, 3, WOOD_LIGHT),
        (ox + 8, oy + 21, 3, WOOD_HI),
        (ox + 19, oy + 24, 4, WOOD_DARK),
    ])

    out = apply_outline(grid, protect_rows={TOP_H - 1})
    # Re-lock exact seam row at bottom (y = TOP_H - 1)
    shade_trunk_row(out, TOP_H - 1, ox + SEAM_LEFT, ox + SEAM_RIGHT)
    return grid_to_img(out)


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

    # Top-left: 3 middle variations at 2x scale with 32x32 nominal box outline
    for i, f in enumerate(mid_frames):
        fx = 24 + i * 84
        fy = 24
        draw.rectangle([fx - 1, fy - 1, fx + 64, fy + 64], outline=FRAME_REF)
        draw_zoomed(canvas, f, fx, fy, 2)

    # Middle-left: base with flaring roots at 2x scale (nominal 32x32 marked)
    bx, by = 24, 120
    draw.rectangle([bx + BASE_MARGIN_X * 2 - 1, by - 1, bx + (BASE_MARGIN_X + 32) * 2, by + 64], outline=FRAME_REF)
    draw_zoomed(canvas, base_img, bx, by, 2)

    # Bottom-left: top with branches at 2x scale (nominal 32x32 marked)
    tx, ty = 24, 224
    draw.rectangle(
        [tx + TOP_MARGIN_X * 2 - 1, ty + TOP_MARGIN_TOP * 2 - 1, tx + (TOP_MARGIN_X + 32) * 2, ty + TOP_H * 2],
        outline=FRAME_REF,
    )
    draw_zoomed(canvas, top_img, tx, ty, 2)

    # Seamless stack check (base -> mid0 -> mid1 -> mid2 -> top) without leaves at 1x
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
    canvas.alpha_composite(stack_bg, (290, 24))

    # Full tree preview WITH semi-transparent leaves overlay check & solid leaves
    def make_tree_scene(leaf_alpha=255, trunk_height=5):
        tw, th = 192, 272
        scene = Image.new("RGBA", (tw, th), BG_SKY)
        for gx in range(0, tw, 32):
            scene.alpha_composite(grass_tile, (gx, th - 32))
        tcx = tw // 2
        gy = th - 32
        # Base
        scene.alpha_composite(base_img, (tcx - BASE_W // 2, gy - 32))
        # Mid segments
        order = [0, 2, 1, 0, 2]
        for row in range(1, trunk_height - 1):
            m = mid_frames[order[(row - 1) % len(order)]]
            scene.alpha_composite(m, (tcx - 16, gy - 32 * (row + 1)))
        # Top branches
        top_tile_y = gy - 32 * trunk_height
        scene.alpha_composite(top_img, (tcx - TOP_W // 2, top_tile_y - TOP_MARGIN_TOP))

        # Canopy layer using real leaf_clump_large & leaf_clump_small
        canopy = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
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
            canopy.alpha_composite(img, (px - img.width // 2, py - img.height // 2))

        if leaf_alpha < 255:
            alpha = canopy.getchannel("A").point(lambda a: (a * leaf_alpha) // 255)
            canopy.putalpha(alpha)
        scene.alpha_composite(canopy, (0, 0))
        return scene

    # Full tree (opaque leaves)
    full_opaque = make_tree_scene(leaf_alpha=255, trunk_height=5)

    # Shorter full tree (height 4) showcasing another mid variation
    def make_short_tree():
        tw, th = 160, 224
        scene = Image.new("RGBA", (tw, th), BG_SKY)
        for gx in range(0, tw, 32):
            scene.alpha_composite(grass_tile, (gx, th - 32))
        tcx = tw // 2
        gy = th - 32
        scene.alpha_composite(base_img, (tcx - BASE_W // 2, gy - 32))
        scene.alpha_composite(mid_frames[1], (tcx - 16, gy - 64))
        scene.alpha_composite(mid_frames[2], (tcx - 16, gy - 96))
        top_tile_y = gy - 128
        scene.alpha_composite(top_img, (tcx - TOP_W // 2, top_tile_y - TOP_MARGIN_TOP))
        top_cy = top_tile_y + 16
        for img, px, py in [
            (small_frames[1], tcx - 48, top_cy + 10),
            (small_frames[2], tcx + 48, top_cy + 10),
            (large_frames[0], tcx - 18, top_cy + 2),
            (large_frames[2], tcx + 18, top_cy - 6),
            (small_frames[0], tcx, top_cy - 28),
        ]:
            scene.alpha_composite(img, (px - img.width // 2, py - img.height // 2))
        return scene

    short_tree = make_short_tree()

    # Compose right area cleanly without any semi-transparent blending artifacts
    canvas_final = Image.new("RGBA", (W, H), BG_SLATE)
    canvas_final.alpha_composite(canvas, (0, 0))
    draw2 = ImageDraw.Draw(canvas_final)
    draw2.rectangle([280, 0, W, H], fill=BG_SLATE)

    # Bare stack check (shows roots + seamless mids + forked branches)
    canvas_final.alpha_composite(stack_bg, (292, 24))
    # Full tall tree (leaves on top)
    canvas_final.alpha_composite(full_opaque, (404, 24))
    # Full short tree (alternate height & mid ordering)
    canvas_final.alpha_composite(short_tree, (544, 172))

    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    canvas_final.save(OUT_PREVIEW)


def main():
    mids = make_mid_variants()
    bases = make_base_variants()
    top = make_top_sprite()

    save_sheet(mids, MID_W, MID_H, OUT_MID)
    save_sheet(bases, BASE_W, BASE_H, OUT_BASE)
    top.save(OUT_TOP)
    build_preview(mids, bases[0], top)

    print(f"Saved {OUT_MID} ({MID_W * len(mids)}x{MID_H})")
    print(f"Saved {OUT_BASE} ({BASE_W * len(bases)}x{BASE_H})")
    print(f"Saved {OUT_TOP} ({TOP_W}x{TOP_H})")
    print(f"Saved {OUT_PREVIEW}")


if __name__ == "__main__":
    main()

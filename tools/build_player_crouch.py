from PIL import Image, ImageDraw
import os

PAL = {
    '.': (0, 0, 0, 0),
    'K': (0x1a, 0x14, 0x10, 255),  # outline / pupil
    'd': (0x4a, 0x2e, 0x1c, 255),  # dark brown (hair shadow, boot sole, belt)
    'h': (0x7a, 0x4a, 0x2a, 255),  # med brown (hair mid, boot mid)
    'H': (0xb0, 0x78, 0x40, 255),  # light brown (hair hi, boot hi, skin shadow)
    's': (0xd8, 0xb0, 0x70, 255),  # skin
    'P': (0x3a, 0x3a, 0x50, 255),  # dark grey pants
    'p': (0x6a, 0x6a, 0x80, 255),  # mid grey pants
    'l': (0xa8, 0xa8, 0xb8, 255),  # light grey pants
    'r': (0xd8, 0x48, 0x38, 255),  # red scarf
    'o': (0xf0, 0x88, 0x38, 255),  # scarf highlight
    'g': (0xf8, 0xd0, 0x40, 255),  # gold buckle
    't': (0x58, 0xa8, 0xe8, 255),  # light blue tunic
    'w': (0xf4, 0xf0, 0xe0, 255),  # eye white / tunic specular
}


def make_canvas():
    return [['.' for _ in range(32)] for _ in range(32)]


def draw_pattern(grid, ox, oy, pattern):
    for ry, row in enumerate(pattern):
        y = oy + ry
        if 0 <= y < 32:
            for rx, ch in enumerate(row):
                x = ox + rx
                if 0 <= x < 32 and ch != '.':
                    grid[y][x] = ch


def draw_line(grid, x0, y0, x1, y1, ch, thickness=2):
    """Draw a crisp integer pixel limb between two points."""
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(steps + 1):
        t = i / steps
        cx = round(x0 + (x1 - x0) * t)
        cy = round(y0 + (y1 - y0) * t)
        for dy in range(thickness):
            for dx in range(thickness):
                nx, ny = cx + dx, cy + dy
                if 0 <= nx < 32 and 0 <= ny < 32:
                    grid[ny][nx] = ch


def render_grid(grid):
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    px = im.load()
    for y in range(32):
        for x in range(32):
            px[x, y] = PAL[grid[y][x]]
    return im


def add_outline(grid):
    """Add a 1px dark outline around all non-transparent pixels."""
    h = len(grid)
    w = len(grid[0])
    out = [row[:] for row in grid]
    for y in range(h):
        for x in range(w):
            if grid[y][x] == '.':
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and grid[ny][nx] not in ('.', 'K'):
                        out[y][x] = 'K'
                        break
    return out


# Shared head facing RIGHT (matches player.png: swept brown hair, bright skin,
# two crisp eyes looking right with white glint, light from top-left)
HEAD_SIDE = [
    "...HHHHHHH...",
    "..HHHHhhhhh..",
    ".HHHhHHHHhhh.",
    ".dhhHHHHHhhh.",
    ".dhhHhhhhhddd",
    ".dhhssHsssdd.",
    ".dhssKwsKwsK.",
    ".dHssKwsKwsK.",
    "..Hssssssws..",
    "..Hsssssss...",
    "...HHssssH...",
]


def draw_head(g, ox, oy):
    draw_pattern(g, ox, oy, HEAD_SIDE)


# --- CROUCH IDLE (frames 0 & 1) ---
def build_crouch_idle(breath_dy=0, scarf_wave=0):
    g = make_canvas()
    cx = 2  # center offset horizontally inside 32x32 cell

    # Back leg & boot (far side, darker)
    draw_pattern(g, 16 + cx, 23 + breath_dy, [
        "PPPP.",
        "PPpp.",
        "PPpp.",
        ".PPP.",
    ])
    draw_pattern(g, 16 + cx, 28, [
        "hHHh.",
        "hhdd.",
        "dddd.",
    ])

    # Scarf tail trailing behind to the left (connected cleanly to collar)
    if scarf_wave == 0:
        draw_pattern(g, 6 + cx, 16 + breath_dy, [
            "orrrr",
            "rrrr.",
            ".rr..",
        ])
    else:
        draw_pattern(g, 6 + cx, 16 + breath_dy, [
            ".orrr",
            "orrrr",
            ".rrr.",
        ])

    # Torso (light-blue tunic + belt + gold buckle)
    draw_pattern(g, 10 + cx, 17 + breath_dy, [
        "twwtttt.",
        "ttttttt.",
        "ttttttt.",
        "ttttttP.",
        "ddggddP.",
        "ddddddP.",
    ])

    # Front leg bent forward (grey pants with top-left highlight)
    draw_pattern(g, 9 + cx, 23 + (breath_dy // 2), [
        "lllppp..",
        "llpppp..",
        "PPppPP..",
        ".PPpp...",
        "..PPp...",
    ])

    # Front boot planted squarely on row 30 (outline touches row 31)
    draw_pattern(g, 9 + cx, 28, [
        "HHHHh.",
        "hhhhh.",
        "ddddd.",
    ])

    # Back arm resting forward near knee
    draw_pattern(g, 17 + cx, 19 + breath_dy, [
        "tt.",
        "tt.",
        "sH.",
    ])

    # Front arm resting on bent knee
    draw_pattern(g, 10 + cx, 20 + breath_dy, [
        "tt..",
        "tts.",
        "ssH.",
    ])

    # Red scarf around neck
    draw_pattern(g, 9 + cx, 15 + breath_dy, [
        "orrrrrrr",
        "rrrrrrrr",
    ])

    # Head tucked slightly forward
    draw_head(g, 8 + cx, 5 + breath_dy)

    return add_outline(g)


# --- CRAWL CYCLE (frames 2..7) ---
def build_crawl_frame(phase):
    g = make_canvas()
    # (bob_y, f_hand_x, b_hand_x, f_knee_x, b_knee_x, b_boot_dy, f_boot_dy, scarf_dy)
    params = [
        (0, 23, 17, 11,  7, -1,  0,  0),  # 0: near arm forward reach, far leg back
        (1, 21, 18, 10,  9,  0,  0,  0),  # 1: plant & pull forward
        (0, 19, 20,  9, 10,  0, -1,  1),  # 2: passing mid-stride
        (0, 17, 23,  7, 11,  0, -1,  0),  # 3: opposite reach
        (1, 18, 21,  9, 10,  0,  0,  0),  # 4: plant & pull forward
        (0, 20, 19, 10,  9, -1,  0,  1),  # 5: passing back
    ]
    bob, fx, bx, fk, bk, b_lift, f_lift, sdy = params[phase]

    # Far leg (connected hip -> knee -> boot)
    draw_line(g, 10, 22 + bob, bk, 27, 'P', thickness=2)
    draw_pattern(g, bk - 2, 26 + b_lift, [
        "hHh",
        "ddd",
    ])
    draw_pattern(g, bk, 28, [
        "PP",
        "PP",
        "PP",
    ])

    # Far arm (connected shoulder -> hand on row 30, outline on row 31)
    draw_line(g, 19, 21 + bob, bx, 28, 'P', thickness=2)
    draw_pattern(g, bx, 28, [
        "sH",
        "ssH",
        "sdd",
    ])

    # Scarf tail flowing horizontally left (connected directly to collar at x=14)
    if sdy == 0:
        draw_pattern(g, 7, 17 + bob, [
            "orrrrrrr",
            ".rrrrrr.",
        ])
    else:
        draw_pattern(g, 7, 18 + bob, [
            "orrrrrrr",
            "..rrrrr.",
        ])

    # Horizontal torso (light-blue tunic + belt & gold buckle)
    draw_pattern(g, 8, 19 + bob, [
        ".twwtttttttttt.",
        "tttttttttttttt.",
        "ttddgttttttttt.",
        "PPddgPPPPPPttP.",
    ])

    # Near leg (connected hip -> bent knee on row 30, outline on row 31)
    draw_line(g, 10, 22 + bob, fk, 27, 'p', thickness=3)
    draw_pattern(g, fk, 27, [
        "llpp",
        "pppp",
        "PPpp",
        "PPPP",
    ])
    # Near brown boot tucked behind knee
    draw_pattern(g, fk - 4, 27 + f_lift, [
        "hHHh",
        "dhhh",
        "dddd",
    ])

    # Near arm (connected shoulder -> forearm -> hand flat on row 30, outline on row 31)
    draw_line(g, 19, 21 + bob, fx, 27, 't', thickness=2)
    draw_pattern(g, fx - 1, 28, [
        "ssH",
        "ssssH",
        "ssddd",
    ])

    # Red scarf wrapped around neck
    draw_pattern(g, 14, 17 + bob, [
        "orrrrrr.",
        "rrrrrrr.",
    ])

    # Head UP looking forward (RIGHT)
    draw_head(g, 13, 7 + bob)

    return add_outline(g)


frames = [
    build_crouch_idle(breath_dy=0, scarf_wave=0),
    build_crouch_idle(breath_dy=1, scarf_wave=1),
] + [build_crawl_frame(i) for i in range(6)]

sheet = Image.new('RGBA', (256, 32), (0, 0, 0, 0))
for i, g in enumerate(frames):
    sheet.paste(render_grid(g), (i * 32, 0))

os.makedirs('public/assets/sprites', exist_ok=True)
os.makedirs('public/assets/raw', exist_ok=True)
out_path = 'public/assets/sprites/player_crouch.png'
sheet.save(out_path)

# Enlarged 4x preview on checkerboard
scale = 4
pw, ph = 256 * scale, 32 * scale
prev = Image.new('RGBA', (pw, ph), (225, 225, 225, 255))
draw = ImageDraw.Draw(prev)
cell = 8
for y in range(0, ph, cell):
    for x in range(0, pw, cell):
        if ((x // cell) + (y // cell)) % 2 == 1:
            draw.rectangle([x, y, x + cell - 1, y + cell - 1], fill=(195, 195, 195, 255))
prev.alpha_composite(sheet.resize((pw, ph), Image.NEAREST))
for i in range(1, 8):
    draw.line([(i * 32 * scale, 0), (i * 32 * scale, ph)], fill=(90, 120, 220, 200), width=1)
prev.save('public/assets/raw/player_crouch_preview.png')

# Verify dimensions, bottom contact, and color compliance
for i in range(8):
    f = sheet.crop((i * 32, 0, (i + 1) * 32, 32))
    bb = f.getbbox()
    cx = (bb[0] + bb[2]) / 2
    print(f'Frame {i}: bbox={bb}, height={bb[3]-bb[1]}, bottom_row={bb[3]-1}, width={bb[2]-bb[0]}, center_x={cx:.1f}')

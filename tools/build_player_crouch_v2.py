from pathlib import Path
from PIL import Image, ImageDraw

# Palette indices matching palette.hex
PAL = {
    '.': (0, 0, 0, 0),
    '0': (0x1a, 0x14, 0x10, 255),  # outline / pupil
    '1': (0x4a, 0x2e, 0x1c, 255),  # dark brown (hair shadow, boot sole, belt)
    '2': (0x7a, 0x4a, 0x2a, 255),  # med brown (hair mid, boot mid)
    '3': (0xb0, 0x78, 0x40, 255),  # light brown (hair hi, boot hi, skin shadow)
    '4': (0xd8, 0xb0, 0x70, 255),  # skin
    '5': (0x2e, 0x5c, 0x2a, 255),  # dark green
    '6': (0x4a, 0x9a, 0x3a, 255),  # mid green
    '7': (0xa0, 0xd8, 0x48, 255),  # light green
    '8': (0x3a, 0x3a, 0x50, 255),  # dark grey-blue (pants/tunic shadow)
    '9': (0x6a, 0x6a, 0x80, 255),  # mid grey-blue (pants)
    'a': (0xa8, 0xa8, 0xb8, 255),  # light grey-blue (pants hi)
    'b': (0xd8, 0x48, 0x38, 255),  # red scarf
    'c': (0xf0, 0x88, 0x38, 255),  # orange scarf hi
    'd': (0xf8, 0xd0, 0x40, 255),  # gold buckle
    'e': (0x58, 0xa8, 0xe8, 255),  # light blue tunic
    'f': (0xf4, 0xf0, 0xe0, 255),  # white eye / specular
}

REV_PAL = {v[:3]: k for k, v in PAL.items() if k != '.'}


def extract_standing_head():
    """Extract the exact 17-row head (rows 13..29) from player.png frame 0."""
    im = Image.open('public/assets/sprites/player.png').convert('RGBA')
    crop = im.crop((0, 0, 32, 64))
    px = crop.load()
    rows = []
    for y in range(13, 30):
        row = []
        for x in range(32):
            r, g, b, a = px[x, y]
            row.append('.' if a == 0 else REV_PAL[(r, g, b)])
        rows.append(row)
    return rows


def make_grid(w=32, h=32):
    return [['.' for _ in range(w)] for _ in range(h)]


def blit_head(grid, head_rows, dx, top_y):
    """Paste the exact 17-row standing head with horizontal shift dx and top at top_y."""
    for ry, row in enumerate(head_rows):
        y = top_y + ry
        if 0 <= y < 32:
            for rx, ch in enumerate(row):
                if ch != '.':
                    x = dx + rx
                    if 0 <= x < 32:
                        grid[y][x] = ch


def fill_rect(grid, x0, y0, x1, y1, ch):
    for y in range(y0, y1 + 1):
        if 0 <= y < 32:
            for x in range(x0, x1 + 1):
                if 0 <= x < 32:
                    grid[y][x] = ch


def set_px(grid, x, y, ch):
    if 0 <= x < 32 and 0 <= y < 32:
        grid[y][x] = ch


def draw_pat(grid, ox, oy, pat):
    for ry, line in enumerate(pat):
        for rx, ch in enumerate(line):
            if ch != '.':
                set_px(grid, ox + rx, oy + ry, ch)


def auto_outline(grid):
    """Add 1px dark outline ('0') around any non-transparent pixel lacking an outline."""
    to_outline = []
    for y in range(32):
        for x in range(32):
            if grid[y][x] == '.':
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < 32 and 0 <= ny < 32 and grid[ny][nx] not in ('.', '0'):
                        to_outline.append((x, y))
                        break
    for x, y in to_outline:
        grid[y][x] = '0'


def render_grid(grid):
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    px = im.load()
    for y in range(32):
        for x in range(32):
            px[x, y] = PAL[grid[y][x]]
    return im


def build_crouch_idle(head_rows, bob=0):
    """Frames 0-1: Crouch idle facing right, EXACT standing head (17px tall at y=2..18 / 3..19).
    Height = 30px (frame 0) / 29px (frame 1), bottom touching y=31.
    """
    g = make_grid()

    # Back leg bent & boot firmly planted on y=31
    draw_pat(g, 10, 26, [
        "8889",
        "8899",
        "1223",
        "1222",
        "1111",
    ])
    for x in range(10, 14):
        set_px(g, x, 31, '0')

    # Front leg bent forward (knee protruding slightly right) + brown boot on y=31
    draw_pat(g, 14, 25, [
        "..888",
        "88a99",
        "89a98",
        "22333",
        "12223",
        "11111",
    ])
    for x in range(14, 19):
        set_px(g, x, 31, '0')

    # Compressed torso (light blue tunic + brown belt + gold buckle)
    ty = 21 + bob
    draw_pat(g, 10, ty, [
        "efffeeee8",
        "feeeeee88",
        "eeeeeee88",
        "112ddd218",
        "111dfd118",
    ])

    # Arm lowered beside torso/knee (skin hand)
    draw_pat(g, 11, ty + 1, [
        "444",
        "444",
        "443",
        "443",
    ])

    # Red scarf wrapped right under chin with trailing tail left
    sy = 18 + bob
    if bob == 0:
        draw_pat(g, 6, sy, [
            "...bccccccbbbb",
            "..cbbbbbbbbbbb",
            ".cbbbbbbbbbbb",
            ".bb..",
        ])
    else:
        draw_pat(g, 5, sy, [
            "....bccccccbbbb",
            "..ccbbbbbbbbbbb",
            ".cbb..",
            ".bb...",
        ])

    # Exact 17-row standing head at top_y = 2 + bob (rows 2..18 or 3..19)
    blit_head(g, head_rows, dx=0, top_y=2 + bob)

    # Keep top outline cleanly at y=2+bob (never touch y=0 or y=1)
    auto_outline(g)
    # Remove any accidental outline pixel above row 2+bob
    for y in range(0, 2 + bob):
        for x in range(32):
            g[y][x] = '.'
    return g


def build_crawl_frame(head_rows, phase):
    """Frames 2-7 (phase 0..5): Crawl cycle on hands and knees, facing right.
    EXACT same 17-row standing head (shifted forward dx=6, top_y=3 or 4).
    Total height = 28..29px (<= 30px), bottom touching y=31.
    """
    g = make_grid()

    head_bob = [0, 1, 1, 0, 1, 1][phase]
    head_dx = 6
    head_top_y = 3 + head_bob  # rows 3..19 (or 4..20)
    scarf_wave = [0, -1, 0, 1, 0, -1][phase]

    # Alternating knees/boots (left side) and hands (right side)
    back_knee_x = [8, 9, 11, 10, 9, 7][phase]
    back_boot_x = [3, 4, 6, 5, 4, 2][phase]
    front_knee_x = [11, 10, 8, 9, 10, 12][phase]
    front_boot_x = [6, 5, 3, 4, 5, 7][phase]

    back_hand_x = [20, 19, 17, 18, 20, 21][phase]
    front_hand_x = [17, 19, 21, 22, 20, 18][phase]

    torso_y = 20 + head_bob

    # Far arm (darker shade)
    fill_rect(g, min(18, back_hand_x), torso_y + 3, max(18, back_hand_x) + 1, torso_y + 5, '8')
    fill_rect(g, back_hand_x, torso_y + 5, back_hand_x + 2, 29, '3')
    fill_rect(g, back_hand_x, 29, back_hand_x + 3, 30, '4')
    fill_rect(g, back_hand_x, 31, back_hand_x + 3, 31, '0')

    # Far leg (knee + boot)
    fill_rect(g, back_knee_x - 1, torso_y + 4, back_knee_x + 2, 29, '8')
    draw_pat(g, back_boot_x, 27, [
        "1223",
        "1122",
        "1111",
        "0000",
    ])
    fill_rect(g, back_knee_x, 28, back_knee_x + 2, 30, '8')
    fill_rect(g, back_knee_x, 31, back_knee_x + 2, 31, '0')

    # Horizontal torso / tunic + hip pants + belt & gold buckle
    fill_rect(g, 7, torso_y + 1, 11, torso_y + 5, '8')
    fill_rect(g, 8, torso_y + 2, 10, torso_y + 4, '9')

    fill_rect(g, 10, torso_y, 20, torso_y + 5, 'e')
    fill_rect(g, 11, torso_y, 14, torso_y + 1, 'f')
    fill_rect(g, 10, torso_y + 4, 20, torso_y + 5, '8')
    fill_rect(g, 12, torso_y, 13, torso_y + 5, '1')
    set_px(g, 12, torso_y + 2, 'd')
    set_px(g, 13, torso_y + 2, 'd')
    set_px(g, 12, torso_y + 3, 'f')
    set_px(g, 13, torso_y + 3, 'd')

    # Near leg (brighter pants ramp + boot)
    fill_rect(g, front_knee_x - 1, torso_y + 4, front_knee_x + 2, 29, '9')
    fill_rect(g, front_knee_x, torso_y + 5, front_knee_x + 2, 28, 'a')
    draw_pat(g, front_boot_x, 27, [
        "2233",
        "1223",
        "1111",
        "0000",
    ])
    fill_rect(g, front_knee_x, 28, front_knee_x + 2, 30, '9')
    set_px(g, front_knee_x + 1, 28, 'a')
    fill_rect(g, front_knee_x, 31, front_knee_x + 2, 31, '0')

    # Near arm (tunic sleeve + skin hand planted on y=31)
    fill_rect(g, min(17, front_hand_x), torso_y + 2, max(19, front_hand_x), torso_y + 4, 'e')
    fill_rect(g, front_hand_x, torso_y + 4, front_hand_x + 2, 29, '4')
    set_px(g, front_hand_x, 27, '3')
    fill_rect(g, front_hand_x, 29, front_hand_x + 3, 30, '4')
    fill_rect(g, front_hand_x, 31, front_hand_x + 3, 31, '0')

    # Red scarf wrapped around neck with continuous tail fluttering behind
    sy = 19 + head_bob
    fill_rect(g, 15, sy, 24, sy + 1, 'b')
    fill_rect(g, 16, sy, 22, sy, 'c')
    # Continuous scarf tail flowing left from neck (x=15) to x=3
    draw_pat(g, 6, sy - 1 + scarf_wave, [
        "...bbbbbbb",
        "ccbbbbbbbb",
    ])
    draw_pat(g, 3, sy + scarf_wave, [
        "cbb",
    ])
    # Bridge tail to neck collar
    fill_rect(g, 14, sy, 16, sy + 1, 'b')

    # Exact 17-row standing head at top_y = 3 + head_bob
    blit_head(g, head_rows, dx=head_dx, top_y=head_top_y)

    auto_outline(g)
    for y in range(0, head_top_y):
        for x in range(32):
            g[y][x] = '.'
    return g


def main():
    head_rows = extract_standing_head()
    frames = [
        build_crouch_idle(head_rows, bob=0),
        build_crouch_idle(head_rows, bob=1),
        build_crawl_frame(head_rows, 0),
        build_crawl_frame(head_rows, 1),
        build_crawl_frame(head_rows, 2),
        build_crawl_frame(head_rows, 3),
        build_crawl_frame(head_rows, 4),
        build_crawl_frame(head_rows, 5),
    ]

    # Save 256x32 raw strip
    strip = Image.new('RGBA', (256, 32), (0, 0, 0, 0))
    for i, g in enumerate(frames):
        strip.paste(render_grid(g), (i * 32, 0))
    raw_out = Path('public/assets/raw/player_crouch_raw.png')
    strip.save(raw_out, 'PNG')
    print(f'[OK] Disimpan {raw_out} {strip.size}')

    # Save 4x preview with palette-safe lines
    bg = (0x3a, 0x3a, 0x50, 255)
    div = (0x6a, 0x6a, 0x80, 255)
    limit = (0xd8, 0x48, 0x38, 255)
    bottom = (0xf8, 0xd0, 0x40, 255)

    scaled = strip.resize((256 * 4, 32 * 4), Image.NEAREST)
    preview = Image.new('RGBA', scaled.size, bg)
    preview.alpha_composite(scaled)
    draw = ImageDraw.Draw(preview)
    for i in range(1, 8):
        draw.line([(i * 32 * 4, 0), (i * 32 * 4, 127)], fill=div, width=1)
    draw.line([(0, 2 * 4), (1023, 2 * 4)], fill=limit, width=1)
    draw.line([(0, 127), (1023, 127)], fill=bottom, width=1)
    prev_out = Path('public/assets/raw/player_crouch_raw_preview.png')
    preview.save(prev_out, 'PNG')
    print(f'[OK] Disimpan {prev_out} {preview.size}')

    for i, g in enumerate(frames):
        xs, ys = [], []
        for y in range(32):
            for x in range(32):
                if g[y][x] != '.':
                    xs.append(x)
                    ys.append(y)
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        print(f'Frame {i}: x=[{min_x},{max_x}] (w={max_x-min_x+1}), y=[{min_y},{max_y}] (h={max_y-min_y+1}), bottom_y31={max_y==31}, clip={min_x==0 or max_x==31}')

    print('\n--- ASCII Frame 0 (crouch idle) ---')
    for y in range(32):
        print(f'{y:02d}: ' + ''.join(frames[0][y]))
    print('\n--- ASCII Frame 2 (crawl 1) ---')
    for y in range(32):
        print(f'{y:02d}: ' + ''.join(frames[2][y]))


if __name__ == '__main__':
    main()

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_RAW = ROOT / 'public' / 'assets' / 'raw'
OUT_RAW.mkdir(parents=True, exist_ok=True)
PLAYER_PATH = ROOT / 'public' / 'assets' / 'sprites' / 'player.png'

# Locked Zyfel palette.hex colors
OUTLINE = (0x1a, 0x14, 0x10, 255)   # 1a1410
WOOD_DK = (0x4a, 0x2e, 0x1c, 255)   # 4a2e1c
WOOD_MD = (0x7a, 0x4a, 0x2a, 255)   # 7a4a2a
WOOD_LT = (0xb0, 0x78, 0x40, 255)   # b07840
WOOD_HI = (0xd8, 0xb0, 0x70, 255)   # d8b070
STONE_DK = (0x3a, 0x3a, 0x50, 255)  # 3a3a50
STONE_MD = (0x6a, 0x6a, 0x80, 255)  # 6a6a80
STONE_HI = (0xa8, 0xa8, 0xb8, 255)  # a8a8b8
RED = (0xd8, 0x48, 0x38, 255)       # d84838
ORANGE = (0xf0, 0x88, 0x38, 255)    # f08838
YELLOW = (0xf8, 0xd0, 0x40, 255)    # f8d040
BLUE = (0x58, 0xa8, 0xe8, 255)      # 58a8e8
CREAM = (0xf4, 0xf0, 0xe0, 255)     # f4f0e0
GREEN_MD = (0x4a, 0x9a, 0x3a, 255)  # 4a9a3a
TRANSP = (0, 0, 0, 0)

MAT_COLORS = {
    'bronze':   (WOOD_MD, WOOD_LT, WOOD_HI),
    'iron':     (STONE_DK, STONE_MD, STONE_HI),
    'silver':   (STONE_MD, STONE_HI, CREAM),
    'gold':     (WOOD_LT, ORANGE, YELLOW),
    'diamond':  (STONE_MD, BLUE, CREAM),
    'titanium': (STONE_MD, STONE_HI, CREAM),
}


def px(img, x, y, color):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), color)


def rect(img, x0, y0, x1, y1, color):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(img, x, y, color)


def draw_pickaxe(mat):
    dk, md, hi = MAT_COLORS[mat]
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Handle (diagonal bottom-left -> top-right)
    for i in range(18):
        x = 5 + i
        y = 26 - i
        rect(img, x - 1, y - 1, x + 1, y + 1, OUTLINE)
    for i in range(18):
        x = 5 + i
        y = 26 - i
        px(img, x, y, WOOD_LT)
        px(img, x, y + 1, WOOD_MD)
    # Curved pickaxe head
    pts = [
        (11, 6), (12, 5), (13, 5), (14, 5), (15, 5), (16, 5), (17, 6),
        (18, 7), (19, 8), (20, 9), (21, 10), (22, 11), (23, 12),
        (24, 13), (25, 14), (25, 15), (26, 16), (26, 17), (26, 18), (25, 19),
    ]
    for x, y in pts:
        rect(img, x - 1, y - 1, x + 1, y + 1, OUTLINE)
    for x, y in pts:
        rect(img, x, y, x + 1, y + 1, md)
        px(img, x, y, hi)
    # Tips sharper
    rect(img, 10, 6, 12, 7, dk)
    rect(img, 24, 17, 25, 19, dk)
    px(img, 19, 9, hi)
    px(img, 20, 10, hi)
    px(img, 22, 12, hi)
    return img


def draw_drill():
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Rear body housing (iron + coal grip)
    rect(img, 4, 10, 15, 21, OUTLINE)
    rect(img, 5, 11, 14, 20, STONE_MD)
    rect(img, 5, 11, 14, 12, STONE_HI)
    rect(img, 5, 19, 14, 20, STONE_DK)
    # Quartz power core window
    rect(img, 8, 14, 11, 17, OUTLINE)
    rect(img, 9, 15, 10, 16, YELLOW)
    # Handle
    rect(img, 6, 21, 10, 27, OUTLINE)
    rect(img, 7, 21, 9, 26, WOOD_MD)
    # Diamond spiral bit pointing right
    for i in range(13):
        x = 16 + i
        half = max(0, (12 - i) // 2)
        rect(img, x, 15 - half - 1, x, 16 + half + 1, OUTLINE)
        rect(img, x, 15 - half, x, 16 + half, BLUE if (i % 3 != 0) else CREAM)
        if half >= 1:
            px(img, x, 16 + half, STONE_MD)
    return img


def draw_sword(mat):
    dk, md, hi = MAT_COLORS[mat]
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Pommel & grip
    rect(img, 4, 24, 7, 27, OUTLINE)
    rect(img, 5, 25, 6, 26, dk)
    for i in range(6):
        x = 6 + i
        y = 24 - i
        rect(img, x - 1, y - 1, x + 1, y + 1, OUTLINE)
        px(img, x, y, WOOD_LT)
    # Crossguard
    guard = [(9, 15), (10, 16), (11, 17), (12, 18), (13, 19), (14, 20), (15, 21)]
    for x, y in guard:
        rect(img, x - 1, y - 1, x + 1, y + 1, OUTLINE)
    for x, y in guard:
        rect(img, x, y, x + 1, y, dk)
        px(img, x, y, hi)
    # Blade
    for i in range(14):
        x = 12 + i
        y = 18 - i
        rect(img, x - 2, y - 2, x + 2, y + 2, OUTLINE)
    for i in range(14):
        x = 12 + i
        y = 18 - i
        px(img, x, y, md)
        px(img, x - 1, y - 1, hi)
        px(img, x + 1, y + 1, dk)
        px(img, x, y - 1, hi)
    # Bright tip
    px(img, 26, 4, CREAM)
    return img


def draw_helm_icon(mat):
    dk, md, hi = MAT_COLORS[mat]
    img = Image.new('RGBA', (32, 32), TRANSP)
    rect(img, 8, 7, 23, 21, OUTLINE)
    rect(img, 10, 6, 21, 7, OUTLINE)
    rect(img, 9, 8, 22, 20, md)
    rect(img, 10, 7, 21, 8, hi)
    rect(img, 10, 9, 15, 11, hi)
    rect(img, 20, 9, 22, 19, dk)
    # Visor cutout
    rect(img, 11, 14, 20, 18, OUTLINE)
    rect(img, 14, 15, 17, 16, STONE_DK)
    # Crest for gold/titanium
    if mat in ('gold', 'titanium'):
        rect(img, 14, 4, 17, 6, OUTLINE)
        rect(img, 15, 4, 16, 6, RED if mat == 'titanium' else YELLOW)
    return img


def draw_chest_icon(mat):
    dk, md, hi = MAT_COLORS[mat]
    img = Image.new('RGBA', (32, 32), TRANSP)
    rect(img, 6, 7, 25, 25, OUTLINE)
    rect(img, 4, 8, 9, 14, OUTLINE)
    rect(img, 22, 8, 27, 14, OUTLINE)
    # Body
    rect(img, 7, 8, 24, 24, md)
    rect(img, 5, 9, 8, 13, hi)
    rect(img, 23, 9, 26, 13, dk)
    # Neck cutout
    rect(img, 12, 7, 19, 10, OUTLINE)
    rect(img, 13, 7, 18, 9, TRANSP)
    # Chest highlight & trim
    rect(img, 9, 11, 16, 14, hi)
    rect(img, 9, 21, 22, 23, dk)
    rect(img, 14, 12, 17, 20, hi if mat == 'titanium' else dk)
    return img


def draw_boots_icon(mat):
    dk, md, hi = MAT_COLORS[mat]
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Left boot
    rect(img, 5, 10, 12, 24, OUTLINE)
    rect(img, 4, 20, 13, 25, OUTLINE)
    rect(img, 6, 11, 11, 23, md)
    rect(img, 5, 21, 12, 24, md)
    rect(img, 6, 11, 11, 12, hi)
    rect(img, 5, 23, 12, 24, dk)
    # Right boot
    rect(img, 18, 10, 25, 24, OUTLINE)
    rect(img, 18, 20, 27, 25, OUTLINE)
    rect(img, 19, 11, 24, 23, md)
    rect(img, 19, 21, 26, 24, md)
    rect(img, 19, 11, 24, 12, hi)
    rect(img, 19, 23, 26, 24, dk)
    return img


def draw_ring_icon():
    img = Image.new('RGBA', (32, 32), TRANSP)
    rect(img, 9, 11, 22, 24, OUTLINE)
    rect(img, 10, 12, 21, 23, YELLOW)
    rect(img, 12, 14, 19, 21, OUTLINE)
    rect(img, 13, 15, 18, 20, TRANSP)
    rect(img, 13, 7, 18, 12, OUTLINE)
    rect(img, 14, 8, 17, 11, CREAM)
    px(img, 15, 9, YELLOW)
    return img


def draw_charm_icon():
    img = Image.new('RGBA', (32, 32), TRANSP)
    rect(img, 14, 5, 17, 9, OUTLINE)
    rect(img, 15, 6, 16, 8, STONE_HI)
    rect(img, 10, 9, 21, 24, OUTLINE)
    rect(img, 11, 10, 20, 23, BLUE)
    rect(img, 12, 11, 17, 16, CREAM)
    rect(img, 16, 18, 20, 22, STONE_MD)
    return img


def draw_pendant_icon():
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Chain
    for i in range(6):
        px(img, 10 + i, 5 + i, YELLOW)
        px(img, 21 - i, 5 + i, YELLOW)
    # Ruby gem
    rect(img, 11, 11, 20, 23, OUTLINE)
    rect(img, 12, 12, 19, 22, RED)
    rect(img, 13, 13, 16, 16, ORANGE)
    px(img, 14, 14, CREAM)
    return img


def draw_watch_icon():
    img = Image.new('RGBA', (32, 32), TRANSP)
    rect(img, 14, 4, 17, 8, OUTLINE)
    rect(img, 15, 5, 16, 7, YELLOW)
    rect(img, 8, 8, 23, 25, OUTLINE)
    rect(img, 9, 9, 22, 24, YELLOW)
    rect(img, 11, 11, 20, 22, OUTLINE)
    rect(img, 12, 12, 19, 21, CREAM)
    rect(img, 15, 13, 16, 17, OUTLINE)
    rect(img, 16, 16, 19, 17, OUTLINE)
    return img


def overlay_armor_on_player(base, mat):
    dk, md, hi = MAT_COLORS[mat]
    img = base.copy()

    # Helmet (covers top of head y=12..21, leaves face/eyes visible)
    rect(img, 8, 12, 22, 17, OUTLINE)
    rect(img, 9, 13, 21, 16, md)
    rect(img, 10, 13, 18, 14, hi)
    rect(img, 19, 14, 21, 16, dk)
    # Side cheek guards
    rect(img, 8, 17, 10, 22, OUTLINE)
    rect(img, 9, 17, 10, 21, md)
    rect(img, 20, 17, 22, 22, OUTLINE)
    rect(img, 20, 17, 21, 21, dk)
    if mat in ('gold', 'titanium'):
        rect(img, 13, 10, 17, 12, OUTLINE)
        rect(img, 14, 11, 16, 12, RED if mat == 'titanium' else YELLOW)

    # Chestplate (y=29..43, x=9..21)
    rect(img, 9, 29, 21, 43, OUTLINE)
    rect(img, 10, 30, 20, 42, md)
    rect(img, 10, 30, 16, 33, hi)
    rect(img, 18, 30, 20, 42, dk)
    rect(img, 10, 40, 20, 42, dk)
    rect(img, 14, 32, 16, 39, hi if mat == 'titanium' else YELLOW if mat == 'gold' else dk)

    # Boots (y=56..63, x=11..21)
    rect(img, 10, 56, 20, 63, OUTLINE)
    rect(img, 11, 57, 19, 62, md)
    rect(img, 11, 57, 17, 58, hi)
    rect(img, 11, 61, 20, 62, dk)
    px(img, 21, 61, OUTLINE)
    px(img, 21, 62, OUTLINE)
    return img


def main():
    player_sheet = Image.open(PLAYER_PATH).convert('RGBA')
    frame0 = player_sheet.crop((0, 0, 32, 64))

    W, H = 980, 620
    canvas = Image.new('RGBA', (W, H), (0x1a, 0x14, 0x10, 255))
    draw = ImageDraw.Draw(canvas)

    def label(x, y, text, color=(0xf4, 0xf0, 0xe0, 255)):
        draw.text((x, y), text, fill=color)

    def paste_scaled(icon, x, y, scale=2):
        s = icon.resize((icon.width * scale, icon.height * scale), Image.NEAREST)
        canvas.alpha_composite(s, (x, y))

    # Header
    label(20, 14, 'PREVIEW ASET GEAR - ZYFEL (100% palette.hex)', (0xf8, 0xd0, 0x40, 255))

    # Row 1: Tools
    label(20, 44, '1. ALAT (Pickaxe & Bor):', (0xd8, 0xb0, 0x70, 255))
    tools = [
        ('pickaxe_bronze', draw_pickaxe('bronze')),
        ('pickaxe_iron', draw_pickaxe('iron')),
        ('pickaxe_silver', draw_pickaxe('silver')),
        ('pickaxe_diamond', draw_pickaxe('diamond')),
        ('drill_diamond', draw_drill()),
    ]
    for i, (name, icon) in enumerate(tools):
        x = 24 + i * 116
        paste_scaled(icon, x, 64, scale=2)
        label(x, 134, name, (0xa8, 0xa8, 0xb8, 255))

    # Row 2: Weapons
    label(20, 164, '2. SENJATA (Pedang):', (0xd8, 0xb0, 0x70, 255))
    weapons = [
        ('sword_bronze', draw_sword('bronze')),
        ('sword_iron', draw_sword('iron')),
        ('sword_silver', draw_sword('silver')),
    ]
    for i, (name, icon) in enumerate(weapons):
        x = 24 + i * 116
        paste_scaled(icon, x, 184, scale=2)
        label(x, 254, name, (0xa8, 0xa8, 0xb8, 255))

    # Accessories on right side of Row 2
    label(420, 164, 'AKSESORI:', (0xd8, 0xb0, 0x70, 255))
    accs = [
        ('merchant_ring', draw_ring_icon()),
        ('regen_charm', draw_charm_icon()),
        ('damage_pendant', draw_pendant_icon()),
        ('pocket_watch', draw_watch_icon()),
    ]
    for i, (name, icon) in enumerate(accs):
        x = 424 + i * 124
        paste_scaled(icon, x, 184, scale=2)
        label(x, 254, name, (0xa8, 0xa8, 0xb8, 255))

    # Row 3: Armor Icons & Character Overlay
    label(20, 290, '3. ARMOR (Kepala / Badan / Kaki) + PREVIEW DI KARAKTER (player.png frame 0):', (0xd8, 0xb0, 0x70, 255))
    sets = ['bronze', 'iron', 'gold', 'titanium']
    for si, mat in enumerate(sets):
        bx = 24 + si * 234
        label(bx, 316, f'SET {mat.upper()}', (0xf8, 0xd0, 0x40, 255))
        paste_scaled(draw_helm_icon(mat), bx, 336, scale=2)
        paste_scaled(draw_chest_icon(mat), bx + 68, 336, scale=2)
        paste_scaled(draw_boots_icon(mat), bx + 136, 336, scale=2)
        label(bx + 8, 404, 'helm', (0xa8, 0xa8, 0xb8, 255))
        label(bx + 76, 404, 'chest', (0xa8, 0xa8, 0xb8, 255))
        label(bx + 144, 404, 'boots', (0xa8, 0xa8, 0xb8, 255))
        # Render on player character (scale 3x -> 96x192)
        worn = overlay_armor_on_player(frame0, mat)
        paste_scaled(worn, bx + 42, 420, scale=3)

    out_path = OUT_RAW / 'gear_preview.png'
    canvas.save(out_path)
    print('Saved preview to:', out_path)


if __name__ == '__main__':
    main()

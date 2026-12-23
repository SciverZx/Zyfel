from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT_RAW = ROOT / 'public' / 'assets' / 'raw'
OUT_RAW.mkdir(parents=True, exist_ok=True)

# Locked Zyfel palette.hex colors
OUTLINE = (0x1a, 0x14, 0x10, 255)   # 1a1410
WOOD_DK = (0x4a, 0x2e, 0x1c, 255)   # 4a2e1c
WOOD_MD = (0x7a, 0x4a, 0x2a, 255)   # 7a4a2a
WOOD_LT = (0xb0, 0x78, 0x40, 255)   # b07840
WOOD_HI = (0xd8, 0xb0, 0x70, 255)   # d8b070
IRON_DK = (0x3a, 0x3a, 0x50, 255)   # 3a3a50
IRON_MD = (0x6a, 0x6a, 0x80, 255)   # 6a6a80
IRON_HI = (0xa8, 0xa8, 0xb8, 255)   # a8a8b8
COPPER  = (0xf0, 0x88, 0x38, 255)   # f08838
SKY     = (0x58, 0xa8, 0xe8, 255)   # 58a8e8
GRASS   = (0x4a, 0x9a, 0x3a, 255)   # 4a9a3a
DIRT    = (0x7a, 0x4a, 0x2a, 255)   # 7a4a2a
TRANSP  = (0, 0, 0, 0)


def px(img, x, y, color):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), color)


def rect(img, x0, y0, x1, y1, color):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(img, x, y, color)


def draw_workbench_tile():
    img = Image.new('RGBA', (32, 32), TRANSP)

    # Back legs (depth, behind crossbar)
    rect(img, 7, 17, 9, 29, WOOD_DK)
    rect(img, 22, 17, 24, 29, WOOD_DK)
    for y in range(17, 30):
        px(img, 6, y, OUTLINE)
        px(img, 10, y, OUTLINE)
        px(img, 21, y, OUTLINE)
        px(img, 25, y, OUTLINE)

    # Lower horizontal shelf / cross-brace
    rect(img, 5, 24, 26, 26, WOOD_MD)
    rect(img, 6, 24, 25, 24, WOOD_LT)
    rect(img, 5, 26, 26, 26, WOOD_DK)
    for x in range(5, 27):
        px(img, x, 23, OUTLINE)
        px(img, x, 27, OUTLINE)

    # Main apron beam under tabletop
    rect(img, 4, 15, 27, 19, WOOD_MD)
    rect(img, 5, 16, 26, 17, WOOD_LT)
    rect(img, 4, 19, 27, 19, WOOD_DK)
    # Shadow immediately under overhang
    rect(img, 4, 15, 27, 15, WOOD_DK)
    # Front iron bolts / drawer pull
    px(img, 14, 17, IRON_DK)
    px(img, 15, 17, IRON_HI)
    px(img, 16, 17, IRON_HI)
    px(img, 17, 17, IRON_DK)

    # Front left leg
    rect(img, 3, 15, 6, 30, OUTLINE)
    rect(img, 4, 15, 5, 29, WOOD_MD)
    for y in range(15, 29):
        px(img, 4, y, WOOD_LT)
    px(img, 4, 29, WOOD_DK)
    px(img, 5, 29, WOOD_DK)

    # Front right leg
    rect(img, 25, 15, 28, 30, OUTLINE)
    rect(img, 26, 15, 27, 29, WOOD_MD)
    for y in range(15, 29):
        px(img, 26, y, WOOD_LT)
    px(img, 26, 29, WOOD_DK)
    px(img, 27, 29, WOOD_DK)

    # Iron corner brackets on legs
    px(img, 4, 16, IRON_HI)
    px(img, 5, 16, IRON_MD)
    px(img, 26, 16, IRON_HI)
    px(img, 27, 16, IRON_MD)
    px(img, 4, 25, IRON_HI)
    px(img, 5, 25, IRON_MD)
    px(img, 26, 25, IRON_HI)
    px(img, 27, 25, IRON_MD)

    # Side saw silhouette hanging on right apron
    rect(img, 28, 16, 29, 21, OUTLINE)
    px(img, 28, 17, IRON_MD)
    px(img, 28, 18, IRON_HI)
    px(img, 28, 19, IRON_MD)
    px(img, 28, 20, IRON_HI)
    px(img, 29, 17, COPPER)

    # Tabletop (thick plank surface)
    rect(img, 1, 9, 30, 15, OUTLINE)
    rect(img, 2, 10, 29, 13, WOOD_LT)
    rect(img, 2, 10, 29, 10, WOOD_HI)  # top-left light bevel
    rect(img, 2, 14, 29, 14, WOOD_MD)  # front thick lip
    # Plank seams & subtle 3x3 crafting grid hints on top
    for sx in (10, 16, 22):
        px(img, sx, 10, WOOD_LT)
        px(img, sx, 11, WOOD_MD)
        px(img, sx, 12, WOOD_MD)
        px(img, sx, 13, WOOD_MD)
    rect(img, 2, 12, 29, 12, WOOD_MD)
    px(img, 2, 11, WOOD_HI)
    px(img, 3, 11, WOOD_HI)
    px(img, 4, 11, WOOD_HI)

    # Tiny front pegs/nails on tabletop lip
    px(img, 5, 14, IRON_HI)
    px(img, 15, 14, IRON_MD)
    px(img, 26, 14, IRON_HI)

    # Bottom feet dark outline reinforcement
    rect(img, 3, 31, 6, 31, OUTLINE)
    rect(img, 25, 31, 28, 31, OUTLINE)
    # Shadow line connecting feet slightly? Keep transparent between legs.

    # Small tools resting on tabletop (left side: tiny hammer, right side: copper ingot/square)
    # Hammer handle
    px(img, 6, 8, WOOD_DK)
    px(img, 7, 8, WOOD_MD)
    px(img, 8, 7, WOOD_LT)
    px(img, 9, 7, WOOD_MD)
    # Hammer head
    rect(img, 8, 5, 11, 7, OUTLINE)
    px(img, 9, 6, IRON_HI)
    px(img, 10, 6, IRON_MD)
    # Handle outline
    px(img, 5, 8, OUTLINE)
    px(img, 6, 7, OUTLINE)
    px(img, 7, 7, OUTLINE)

    # Small copper square / blueprint block on right side of top
    rect(img, 19, 7, 23, 9, OUTLINE)
    rect(img, 20, 8, 22, 8, COPPER)
    px(img, 20, 8, WOOD_HI)

    return img


def build_preview(tile_img):
    # Create preview canvas: 1x, 4x, and in-world context (grass floor + sky)
    W, H = 360, 176
    canvas = Image.new('RGBA', (W, H), (0x24, 0x20, 0x28, 255))
    draw = ImageDraw.Draw(canvas)

    # Labels
    draw.text((14, 10), '1x (32x32)', fill=(0xf4, 0xf0, 0xe0, 255))
    draw.text((100, 10), '4x (128x128)', fill=(0xf4, 0xf0, 0xe0, 255))
    draw.text((246, 10), 'In-world 2x', fill=(0xf4, 0xf0, 0xe0, 255))

    # 1x on transparent-like dark backing
    draw.rectangle([14, 30, 50, 66], fill=SKY)
    canvas.alpha_composite(tile_img, (16, 32))

    # 4x
    big = tile_img.resize((128, 128), Image.NEAREST)
    draw.rectangle([98, 28, 230, 160], fill=(0x3a, 0x3a, 0x50, 255))
    canvas.alpha_composite(big, (100, 30))

    # In-world 2x (grass/dirt ground + sky)
    tileset_path = ROOT / 'public' / 'assets' / 'tiles' / 'tileset.png'
    world_w, world_h = 96, 96
    world = Image.new('RGBA', (world_w, world_h), SKY)
    if tileset_path.exists():
        ts = Image.open(tileset_path).convert('RGBA')
        grass = ts.crop((32, 0, 64, 32))
        for cx in range(0, 96, 32):
            world.alpha_composite(grass, (cx, 64))
    else:
        for cx in range(0, 96, 32):
            ImageDraw.Draw(world).rectangle([cx, 64, cx + 31, 95], fill=DIRT)
            ImageDraw.Draw(world).rectangle([cx, 64, cx + 31, 70], fill=GRASS)
    world.alpha_composite(tile_img, (32, 32))
    # Resize 1x scene cleanly inside preview
    world_2x = world.resize((96, 96), Image.NEAREST)
    canvas.alpha_composite(world_2x, (246, 40))

    out_path = OUT_RAW / 'workbench_preview.png'
    canvas.save(out_path)
    return out_path


def main():
    tile_img = draw_workbench_tile()
    tile_path = OUT_RAW / 'workbench_tile.png'
    tile_img.save(tile_path)
    preview_path = build_preview(tile_img)
    print(f'Saved {tile_path}')
    print(f'Saved {preview_path}')


if __name__ == '__main__':
    main()

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / 'public' / 'assets' / 'tiles' / 'tileset.png'
ITEMS_PATH = ROOT / 'public' / 'assets' / 'ui' / 'items.png'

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
CREAM = (0xf4, 0xf0, 0xe0, 255)     # f4f0e0
GREEN_MD = (0x4a, 0x9a, 0x3a, 255)  # 4a9a3a
GREEN_LT = (0xa0, 0xd8, 0x48, 255)  # a0d848
TRANSP = (0, 0, 0, 0)


def px(img, x, y, color):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), color)


def rect(img, x0, y0, x1, y1, color):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(img, x, y, color)


def draw_furnace_tile():
    img = Image.new('RGBA', (32, 32), TRANSP)

    # Outer silhouette & stone body
    rect(img, 3, 4, 28, 30, OUTLINE)
    rect(img, 4, 5, 27, 29, STONE_MD)
    rect(img, 4, 5, 27, 6, STONE_HI)     # top highlight
    rect(img, 4, 28, 27, 29, STONE_DK)   # base shadow
    rect(img, 26, 7, 27, 27, STONE_DK)   # right shadow

    # Small chimney lip at top
    rect(img, 10, 1, 21, 5, OUTLINE)
    rect(img, 11, 2, 20, 4, STONE_MD)
    rect(img, 11, 2, 20, 2, STONE_HI)
    rect(img, 13, 2, 18, 2, OUTLINE)     # dark chimney flue

    # Brick mortar lines
    for y in (10, 16, 22):
        rect(img, 4, y, 27, y, STONE_DK)
    for y, xs in ((7, (12, 21)), (13, (8, 17, 24)), (19, (6, 25)), (25, (9, 22))):
        for x in xs:
            rect(img, x, y - 2, x, y + 2, STONE_DK)

    # Arch opening (firebox)
    rect(img, 9, 14, 22, 27, OUTLINE)
    rect(img, 11, 13, 20, 14, OUTLINE)
    rect(img, 10, 15, 21, 26, OUTLINE)
    # Warm glowing embers inside
    rect(img, 11, 22, 20, 26, RED)
    rect(img, 12, 20, 19, 24, ORANGE)
    rect(img, 14, 19, 17, 23, YELLOW)
    px(img, 15, 18, YELLOW)
    px(img, 16, 17, ORANGE)
    px(img, 13, 19, RED)
    px(img, 18, 19, RED)
    px(img, 15, 22, CREAM)
    px(img, 16, 22, CREAM)
    # Iron grate bars across lower opening
    for x in (12, 15, 18):
        rect(img, x, 24, x, 26, OUTLINE)

    return img


def draw_copper_ingot():
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Classic trapezoid copper bar
    rows = [
        (9, 22, 10),
        (8, 23, 11),
        (7, 24, 12),
        (6, 25, 13),
        (5, 26, 14),
        (5, 26, 15),
        (5, 26, 16),
        (5, 26, 17),
        (5, 26, 18),
        (5, 26, 19),
        (6, 25, 20),
        (7, 24, 21),
    ]
    for x0, x1, y in rows:
        rect(img, x0 - 1, y, x1 + 1, y, OUTLINE)
    rect(img, 8, 9, 23, 9, OUTLINE)
    rect(img, 7, 22, 24, 22, OUTLINE)

    # Top face
    for i, (x0, x1, y) in enumerate(rows[:5]):
        rect(img, x0 + 1, y, x1 - 1, y, ORANGE if i > 0 else YELLOW)
    rect(img, 10, 11, 20, 12, YELLOW)
    rect(img, 11, 11, 15, 11, CREAM)

    # Front & side face
    for x0, x1, y in rows[5:]:
        rect(img, x0 + 1, y, x1 - 1, y, WOOD_LT if y < 18 else WOOD_MD)
    rect(img, 21, 15, 25, 20, WOOD_MD)
    rect(img, 7, 15, 18, 17, ORANGE)
    return img


def draw_carrot_soup():
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Steam wisps
    px(img, 12, 5, CREAM)
    px(img, 13, 6, STONE_HI)
    px(img, 12, 7, CREAM)
    px(img, 19, 4, CREAM)
    px(img, 20, 5, STONE_HI)
    px(img, 19, 6, CREAM)

    # Wooden bowl rim & body
    rect(img, 5, 12, 26, 17, OUTLINE)
    rect(img, 6, 18, 25, 20, OUTLINE)
    rect(img, 8, 21, 23, 23, OUTLINE)
    rect(img, 10, 24, 21, 25, OUTLINE)
    rect(img, 11, 26, 20, 26, OUTLINE)

    # Bowl interior soup surface
    rect(img, 6, 13, 25, 16, ORANGE)
    rect(img, 8, 12, 23, 12, YELLOW)
    rect(img, 10, 14, 15, 14, YELLOW)
    rect(img, 18, 15, 21, 15, RED)
    # Green herb garnish
    px(img, 14, 13, GREEN_MD)
    px(img, 15, 13, GREEN_LT)
    px(img, 16, 14, GREEN_MD)

    # Bowl exterior shading
    rect(img, 6, 17, 25, 17, WOOD_LT)
    rect(img, 7, 18, 24, 20, WOOD_MD)
    rect(img, 9, 21, 22, 23, WOOD_MD)
    rect(img, 11, 24, 20, 25, WOOD_DK)
    rect(img, 8, 18, 13, 19, WOOD_LT)
    return img


def draw_coal():
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Chunky faceted black-brown coal lump
    rect(img, 10, 8, 21, 9, OUTLINE)
    rect(img, 8, 10, 23, 12, OUTLINE)
    rect(img, 7, 13, 24, 20, OUTLINE)
    rect(img, 8, 21, 23, 23, OUTLINE)
    rect(img, 11, 24, 20, 25, OUTLINE)

    # Interior dark facets
    rect(img, 11, 9, 20, 10, STONE_DK)
    rect(img, 9, 11, 22, 13, STONE_DK)
    rect(img, 8, 14, 23, 19, OUTLINE)
    rect(img, 10, 13, 16, 16, STONE_DK)
    rect(img, 11, 11, 15, 13, STONE_MD)
    px(img, 12, 11, STONE_HI)
    px(img, 13, 12, STONE_MD)
    rect(img, 17, 15, 21, 18, STONE_DK)
    px(img, 19, 16, STONE_MD)
    rect(img, 10, 20, 19, 22, OUTLINE)
    px(img, 12, 21, WOOD_DK)
    px(img, 16, 20, STONE_DK)
    return img


def main():
    # Update tileset.png slot 9 as horizontal strip (expand width to 320x32)
    tileset = Image.open(TILESET_PATH).convert('RGBA')
    furnace_tile = draw_furnace_tile()
    needed_w = max(tileset.width, 10 * 32)
    if needed_w > tileset.width:
        expanded_t = Image.new('RGBA', (needed_w, tileset.height), TRANSP)
        expanded_t.paste(tileset, (0, 0))
        tileset = expanded_t
    tx = 9 * 32
    ty = 0
    tileset.paste(Image.new('RGBA', (32, 32), TRANSP), (tx, ty))
    tileset.paste(furnace_tile, (tx, ty))
    tileset.save(TILESET_PATH)
    print(f'Updated {TILESET_PATH} slot 9 at ({tx},{ty}), size={tileset.size}')

    # Update items.png slots 21..24 (expand to 4 rows = 32 slots if needed)
    items = Image.open(ITEMS_PATH).convert('RGBA')
    icols = items.width // 32
    needed_rows = max(items.height // 32, (24 // icols) + 1)
    if needed_rows * 32 > items.height:
        expanded = Image.new('RGBA', (items.width, needed_rows * 32), TRANSP)
        expanded.paste(items, (0, 0))
        items = expanded

    new_icons = {
        21: furnace_tile,
        22: draw_copper_ingot(),
        23: draw_carrot_soup(),
        24: draw_coal(),
    }
    for idx, icon in new_icons.items():
        ix = (idx % icols) * 32
        iy = (idx // icols) * 32
        items.paste(Image.new('RGBA', (32, 32), TRANSP), (ix, iy))
        items.paste(icon, (ix, iy))
    items.save(ITEMS_PATH)
    print(f'Updated {ITEMS_PATH} slots 21-24, size={items.size}')


if __name__ == '__main__':
    main()

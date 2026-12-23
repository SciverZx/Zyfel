"""Generate pixel-art assets for tileset slots 10-15 and items slots 25-37.

Derived directly from existing reference sprites in tileset.png and items.png
so silhouettes, outlines, shading ramps, and bounding boxes stay 100% consistent:
- coal_ore tile (15)     <- recolor copper nugget ramp on copper_ore tile (3)
- coal/quartz/gold_block <- recolor stone tile (2) and stone item (1)
- golden_carrot item(26) <- recolor carrot body ramp on carrot item (7)

All sprite pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / "public" / "assets" / "tiles" / "tileset.png"
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "step3_assets_preview.png"

# Exact palette.hex colors
P = {
    "black": (0x1A, 0x14, 0x10, 255),
    "dark_brown": (0x4A, 0x2E, 0x1C, 255),
    "brown": (0x7A, 0x4A, 0x2A, 255),
    "tan": (0xB0, 0x78, 0x40, 255),
    "sand": (0xD8, 0xB0, 0x70, 255),
    "dark_green": (0x2E, 0x5C, 0x2A, 255),
    "green": (0x4A, 0x9A, 0x3A, 255),
    "lime": (0xA0, 0xD8, 0x48, 255),
    "dark_slate": (0x3A, 0x3A, 0x50, 255),
    "slate": (0x6A, 0x6A, 0x80, 255),
    "silver": (0xA8, 0xA8, 0xB8, 255),
    "red": (0xD8, 0x48, 0x38, 255),
    "orange": (0xF0, 0x88, 0x38, 255),
    "gold": (0xF8, 0xD0, 0x40, 255),
    "blue": (0x58, 0xA8, 0xE8, 255),
    "cream": (0xF4, 0xF0, 0xE0, 255),
    "clear": (0, 0, 0, 0),
}


def new_cell():
    return Image.new("RGBA", (32, 32), P["clear"])


def rect(draw, x0, y0, x1, y1, color):
    draw.rectangle([x0, y0, x1, y1], fill=P[color])


def px(draw, x, y, color):
    draw.point((x, y), fill=P[color])


def recolor_sprite(src, color_map):
    out = src.copy()
    pixels = out.load()
    w, h = out.size
    rgba_map = {P[k]: P[v] for k, v in color_map.items()}
    for y in range(h):
        for x in range(w):
            c = pixels[x, y]
            if c in rgba_map:
                pixels[x, y] = rgba_map[c]
    return out


def get_tile(tileset, slot):
    return tileset.crop((slot * 32, 0, (slot + 1) * 32, 32)).convert("RGBA")


def get_item(items, slot):
    col = slot % 8
    row = slot // 8
    return items.crop((col * 32, row * 32, (col + 1) * 32, (row + 1) * 32)).convert("RGBA")


# --- TILES (slots 10..15) ---

def make_tile_torch():
    img = new_cell()
    d = ImageDraw.Draw(img)
    # Handle matching stick/wood ramp + 1px #1a1410 outline
    rect(d, 13, 14, 18, 30, "black")
    rect(d, 14, 15, 17, 29, "brown")
    rect(d, 15, 15, 16, 29, "tan")
    px(d, 15, 15, "sand")
    # Coal head
    rect(d, 12, 10, 19, 15, "black")
    rect(d, 13, 11, 18, 14, "dark_slate")
    px(d, 14, 12, "slate")
    # Flame
    rect(d, 13, 4, 18, 11, "orange")
    rect(d, 14, 2, 17, 4, "orange")
    rect(d, 14, 6, 17, 10, "gold")
    rect(d, 15, 8, 16, 10, "cream")
    return img


def make_tile_coal_block(stone_tile):
    return recolor_sprite(stone_tile, {
        "dark_slate": "black",
        "slate": "black",
        "silver": "dark_slate",
    })


def make_tile_quartz_block(stone_tile):
    img = recolor_sprite(stone_tile, {
        "dark_slate": "silver",
        "slate": "cream",
        "silver": "cream",
    })
    d = ImageDraw.Draw(img)
    # Subtle bevel consistent with wood_block/stone tile
    rect(d, 0, 31, 31, 31, "silver")
    rect(d, 31, 0, 31, 31, "silver")
    rect(d, 0, 0, 31, 0, "cream")
    return img


def make_tile_gold_block(stone_tile):
    img = recolor_sprite(stone_tile, {
        "dark_slate": "tan",
        "slate": "gold",
        "silver": "cream",
    })
    d = ImageDraw.Draw(img)
    # Inner metallic trim matching Zyfel bright cartoon block look
    rect(d, 0, 0, 31, 0, "cream")
    rect(d, 0, 0, 0, 31, "cream")
    rect(d, 0, 31, 31, 31, "brown")
    rect(d, 31, 0, 31, 31, "brown")
    rect(d, 5, 5, 26, 26, "orange")
    rect(d, 6, 6, 25, 25, "gold")
    rect(d, 7, 7, 12, 8, "cream")
    return img


def make_tile_iron_fence():
    img = new_cell()
    d = ImageDraw.Draw(img)
    for y in (9, 21):
        rect(d, 0, y, 31, y + 4, "black")
        rect(d, 0, y + 1, 31, y + 3, "slate")
        rect(d, 0, y + 1, 31, y + 1, "silver")
    for x in (4, 14, 24):
        rect(d, x, 2, x + 4, 31, "black")
        rect(d, x + 1, 3, x + 3, 31, "slate")
        rect(d, x + 1, 3, x + 1, 31, "silver")
        px(d, x + 2, 1, "silver")
    return img


def make_tile_coal_ore(copper_ore_tile):
    # Exact copper_ore tile silhouette & stone base, only recoloring ore ramp
    return recolor_sprite(copper_ore_tile, {
        "red": "black",
        "orange": "black",
        "gold": "dark_slate",
        "cream": "slate",
    })


# --- ITEMS (slots 25..37) ---

def make_item_canned_food():
    img = new_cell()
    d = ImageDraw.Draw(img)
    rect(d, 8, 6, 23, 27, "black")
    rect(d, 9, 7, 22, 26, "silver")
    rect(d, 9, 7, 22, 10, "cream")
    rect(d, 9, 11, 22, 22, "red")
    rect(d, 10, 14, 21, 19, "cream")
    rect(d, 12, 15, 19, 18, "orange")
    rect(d, 9, 23, 22, 26, "slate")
    return img


def make_item_golden_carrot(carrot_item):
    # Exact carrot item silhouette & leaves, recoloring body ramp to gold
    return recolor_sprite(carrot_item, {
        "red": "tan",
        "orange": "sand",
        "gold": "gold",
        "cream": "cream",
    })


def make_item_torch():
    return make_tile_torch()


def make_item_coal_block(stone_item):
    return recolor_sprite(stone_item, {
        "dark_slate": "black",
        "slate": "dark_slate",
        "silver": "slate",
        "cream": "silver",
    })


def make_item_quartz_block(stone_item):
    return recolor_sprite(stone_item, {
        "dark_slate": "silver",
        "slate": "cream",
        "silver": "cream",
        "cream": "cream",
    })


def make_item_gold_block(stone_item):
    return recolor_sprite(stone_item, {
        "dark_slate": "tan",
        "slate": "sand",
        "silver": "gold",
        "cream": "cream",
    })


def make_item_iron_fence():
    img = new_cell()
    src = make_tile_iron_fence().resize((24, 24), Image.NEAREST)
    img.paste(src, (4, 4), src)
    return img


def make_item_silver_bandage():
    img = new_cell()
    d = ImageDraw.Draw(img)
    rect(d, 6, 10, 25, 22, "black")
    rect(d, 7, 11, 24, 21, "cream")
    rect(d, 7, 11, 24, 13, "silver")
    rect(d, 14, 12, 17, 20, "slate")
    rect(d, 11, 15, 20, 17, "slate")
    rect(d, 15, 13, 16, 19, "silver")
    rect(d, 12, 15, 19, 16, "silver")
    return img


def make_item_mining_bomb():
    img = new_cell()
    d = ImageDraw.Draw(img)
    rect(d, 17, 4, 22, 7, "tan")
    rect(d, 21, 3, 25, 6, "orange")
    rect(d, 22, 4, 24, 5, "gold")
    rect(d, 13, 7, 18, 10, "black")
    rect(d, 14, 8, 17, 9, "slate")
    d.ellipse([6, 10, 25, 28], fill=P["dark_slate"], outline=P["black"])
    d.ellipse([8, 12, 23, 26], fill=P["black"])
    d.ellipse([9, 13, 16, 19], fill=P["slate"])
    rect(d, 11, 14, 13, 15, "cream")
    return img


def make_item_fertilizer():
    img = new_cell()
    d = ImageDraw.Draw(img)
    rect(d, 8, 8, 23, 27, "black")
    rect(d, 9, 9, 22, 26, "tan")
    rect(d, 9, 22, 22, 26, "brown")
    rect(d, 10, 6, 21, 9, "black")
    rect(d, 11, 7, 20, 8, "sand")
    rect(d, 9, 10, 22, 11, "brown")
    rect(d, 15, 15, 16, 22, "dark_green")
    rect(d, 11, 14, 15, 17, "lime")
    rect(d, 17, 14, 20, 17, "green")
    return img


def make_item_regen_charm():
    img = new_cell()
    d = ImageDraw.Draw(img)
    d.arc([10, 3, 21, 12], 180, 360, fill=P["silver"], width=2)
    pts = [(16, 9), (25, 18), (16, 28), (7, 18)]
    d.polygon(pts, fill=P["blue"], outline=P["black"])
    d.polygon([(16, 11), (21, 17), (16, 24), (11, 17)], fill=P["cream"])
    d.polygon([(16, 12), (20, 17), (16, 22), (12, 17)], fill=P["blue"])
    px(d, 14, 14, "cream")
    px(d, 15, 13, "cream")
    return img


def make_item_merchant_ring():
    img = new_cell()
    d = ImageDraw.Draw(img)
    d.ellipse([6, 9, 25, 27], fill=P["gold"], outline=P["black"])
    d.ellipse([10, 13, 21, 23], fill=P["clear"], outline=P["black"])
    rect(d, 13, 5, 18, 10, "black")
    rect(d, 14, 6, 17, 9, "red")
    px(d, 14, 6, "cream")
    rect(d, 8, 12, 10, 14, "cream")
    return img


def make_item_grappling_hook():
    img = new_cell()
    d = ImageDraw.Draw(img)
    rect(d, 6, 22, 12, 26, "black")
    rect(d, 7, 23, 11, 25, "tan")
    for i in range(13):
        x = 9 + i
        y = 22 - i
        rect(d, x - 1, y - 1, x + 2, y + 2, "black")
    for i in range(13):
        x = 9 + i
        y = 22 - i
        rect(d, x, y, x + 1, y + 1, "silver")
        px(d, x, y, "cream")
    rect(d, 16, 5, 26, 9, "black")
    rect(d, 22, 5, 26, 16, "black")
    rect(d, 17, 6, 25, 8, "silver")
    rect(d, 23, 6, 25, 15, "silver")
    px(d, 17, 6, "cream")
    px(d, 24, 6, "cream")
    return img


def build():
    old_tiles = Image.open(TILESET_PATH).convert("RGBA")
    stone_tile = get_tile(old_tiles, 2)
    copper_ore_tile = get_tile(old_tiles, 3)

    new_tiles = Image.new("RGBA", (16 * 32, 32), P["clear"])
    new_tiles.paste(old_tiles.crop((0, 0, min(old_tiles.width, 10 * 32), 32)), (0, 0))

    tile_builders = [
        (10, "torch", make_tile_torch()),
        (11, "coal_block", make_tile_coal_block(stone_tile)),
        (12, "quartz_block", make_tile_quartz_block(stone_tile)),
        (13, "gold_block", make_tile_gold_block(stone_tile)),
        (14, "iron_fence", make_tile_iron_fence()),
        (15, "coal_ore", make_tile_coal_ore(copper_ore_tile)),
    ]
    for idx, _name, cell in tile_builders:
        new_tiles.paste(cell, (idx * 32, 0))
    new_tiles.save(TILESET_PATH)

    old_items = Image.open(ITEMS_PATH).convert("RGBA")
    stone_item = get_item(old_items, 1)
    wood_block_item = get_item(old_items, 4)
    carrot_item = get_item(old_items, 7)

    new_items = Image.new("RGBA", (8 * 32, 5 * 32), P["clear"])
    new_items.paste(old_items.crop((0, 0, old_items.width, 4 * 32)), (0, 0))

    item_builders = [
        (25, "canned_food", make_item_canned_food()),
        (26, "golden_carrot", make_item_golden_carrot(carrot_item)),
        (27, "torch", make_item_torch()),
        (28, "coal_block", make_item_coal_block(stone_item)),
        (29, "quartz_block", make_item_quartz_block(stone_item)),
        (30, "gold_block", make_item_gold_block(stone_item)),
        (31, "iron_fence", make_item_iron_fence()),
        (32, "silver_bandage", make_item_silver_bandage()),
        (33, "mining_bomb", make_item_mining_bomb()),
        (34, "fertilizer", make_item_fertilizer()),
        (35, "regen_charm", make_item_regen_charm()),
        (36, "merchant_ring", make_item_merchant_ring()),
        (37, "grappling_hook", make_item_grappling_hook()),
    ]
    for idx, _name, cell in item_builders:
        col = idx % 8
        row = idx // 8
        new_items.paste(cell, (col * 32, row * 32))
    new_items.save(ITEMS_PATH)

    # Preview with reference row side-by-side
    scale = 3
    cell_px = 32 * scale
    pad = 16
    cols = 6
    label_h = 20
    refs = [
        ("ref:stone_t", stone_tile),
        ("ref:copper_t", copper_ore_tile),
        ("ref:stone_i", stone_item),
        ("ref:wood_b", wood_block_item),
        ("ref:carrot", carrot_item),
    ]
    item_rows = (len(item_builders) + cols - 1) // cols
    w = pad * 2 + cols * (cell_px + 12)
    h = pad * 2 + 28 + (cell_px + label_h + 16) + 28 + (cell_px + label_h + 16) + 28 + item_rows * (cell_px + label_h + 12)
    preview = Image.new("RGBA", (w, h), P["dark_slate"])
    pd = ImageDraw.Draw(preview)
    font = ImageFont.load_default()

    def draw_row(title, entries, y_start):
        pd.text((pad, y_start), title, fill=P["gold"], font=font)
        yy = y_start + 24
        for i, (label, cell) in enumerate(entries):
            c = i % cols
            r = i // cols
            x = pad + c * (cell_px + 12)
            ry = yy + r * (cell_px + label_h + 12)
            pd.rectangle([x - 1, ry - 1, x + cell_px, ry + cell_px], fill=P["slate"], outline=P["black"])
            scaled = cell.resize((cell_px, cell_px), Image.NEAREST)
            preview.paste(scaled, (x, ry), scaled)
            pd.text((x, ry + cell_px + 3), label, fill=P["cream"], font=font)
        rows_used = (len(entries) + cols - 1) // cols
        return yy + rows_used * (cell_px + label_h + 12) + 12

    y = draw_row("EXISTING REFERENCES (3x)", refs, pad)
    y = draw_row("NEW TILESET SLOTS 10-15 (3x)", [(f"{i}: {n}", c) for i, n, c in tile_builders], y)
    draw_row("NEW ITEMS SLOTS 25-37 (3x)", [(f"{i}: {n}", c) for i, n, c in item_builders], y)

    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    preview.save(PREVIEW_PATH)
    print(f"Saved tileset: {new_tiles.size}, items: {new_items.size}, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

"""Generate pixel-art assets for tin_ore & iron_ore and their bronze/iron derivatives.

Derived directly from existing reference sprites in tileset.png and items.png
so silhouettes, outlines, shading ramps, and bounding boxes stay 100% consistent:
- tileset 16 (tin_ore)       <- recolor ore ramp on copper_ore tile (3)
- tileset 17 (iron_ore)      <- recolor ore ramp on copper_ore tile (3)
- items 38 (tin_ore)         <- recolor ore ramp on copper_ore item (3)
- items 39 (iron_ore)        <- recolor ore ramp on copper_ore item (3)
- items 40 (bronze_ingot)    <- recolor metal ramp on copper_ingot item (22)
- items 41 (iron_ingot)      <- recolor metal ramp on copper_ingot item (22)
- items 42 (pickaxe_bronze)  <- recolor head ramp on pickaxe_copper item (12)
- items 43 (sword_bronze)    <- recolor blade ramp on sword_copper item (16)
- items 44 (pickaxe_iron)    <- recolor head ramp on pickaxe_copper item (12)
- items 45 (sword_iron)      <- recolor blade ramp on sword_copper item (16)
- items 46 (iron_bucket)     <- pixel-art iron bucket using #1a1410 outline + metal ramp

All sprite pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / "public" / "assets" / "tiles" / "tileset.png"
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "tin_iron_assets_preview.png"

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


# --- TILES (slots 16..17) ---

def make_tile_tin_ore(copper_ore_tile):
    # Warm sandy/pale tin veins on exact copper_ore stone base
    return recolor_sprite(copper_ore_tile, {
        "red": "brown",
        "orange": "tan",
        "gold": "sand",
        "cream": "cream",
    })


def make_tile_iron_ore(copper_ore_tile):
    # Crisp bright iron veins with dark shadow on exact copper_ore stone base
    return recolor_sprite(copper_ore_tile, {
        "red": "black",
        "orange": "cream",
        "gold": "silver",
        "cream": "cream",
    })


# --- ITEMS (slots 38..46) ---

def make_item_tin_ore(copper_ore_item):
    return recolor_sprite(copper_ore_item, {
        "red": "brown",
        "orange": "tan",
        "gold": "sand",
        "cream": "cream",
    })


def make_item_iron_ore(copper_ore_item):
    return recolor_sprite(copper_ore_item, {
        "red": "black",
        "orange": "cream",
        "gold": "silver",
        "cream": "cream",
    })


def make_item_bronze_ingot(copper_ingot_item):
    return recolor_sprite(copper_ingot_item, {
        "brown": "dark_brown",
        "tan": "brown",
        "orange": "tan",
        "gold": "sand",
        "cream": "cream",
    })


def make_item_iron_ingot(copper_ingot_item):
    return recolor_sprite(copper_ingot_item, {
        "brown": "dark_slate",
        "tan": "dark_slate",
        "orange": "slate",
        "gold": "silver",
        "cream": "cream",
    })


def make_item_pickaxe_bronze(pickaxe_copper_item):
    # Only recolor copper head ramp; wooden handle stays untouched
    return recolor_sprite(pickaxe_copper_item, {
        "red": "brown",
        "orange": "tan",
        "gold": "sand",
        "cream": "cream",
    })


def make_item_sword_bronze(sword_copper_item):
    return recolor_sprite(sword_copper_item, {
        "red": "brown",
        "orange": "tan",
        "gold": "sand",
        "cream": "cream",
    })


def make_item_pickaxe_iron(pickaxe_copper_item):
    return recolor_sprite(pickaxe_copper_item, {
        "red": "dark_slate",
        "orange": "slate",
        "gold": "silver",
        "cream": "cream",
    })


def make_item_sword_iron(sword_copper_item):
    return recolor_sprite(sword_copper_item, {
        "red": "dark_slate",
        "orange": "slate",
        "gold": "silver",
        "cream": "cream",
    })


def make_item_iron_bucket():
    img = new_cell()
    d = ImageDraw.Draw(img)
    # Bail handle arc above rim
    d.arc([8, 3, 23, 18], 180, 360, fill=P["black"], width=3)
    d.arc([9, 4, 22, 17], 180, 360, fill=P["silver"], width=1)
    # Outer trapezoid body outline
    body_outer = [(6, 11), (25, 11), (22, 27), (9, 27)]
    d.polygon(body_outer, fill=P["black"])
    # Inner metallic fill
    body_inner = [(7, 13), (24, 13), (21, 26), (10, 26)]
    d.polygon(body_inner, fill=P["slate"])
    # Left highlight band
    d.polygon([(8, 14), (13, 14), (13, 25), (11, 25)], fill=P["silver"])
    rect(d, 10, 15, 11, 23, "cream")
    # Right shadow band
    d.polygon([(19, 14), (23, 14), (21, 25), (18, 25)], fill=P["dark_slate"])
    # Rim ellipse (hollow interior)
    d.ellipse([6, 9, 25, 15], fill=P["silver"], outline=P["black"])
    d.ellipse([8, 10, 23, 13], fill=P["dark_slate"])
    d.ellipse([9, 11, 22, 13], fill=P["black"])
    # Handle rivets
    px(d, 7, 13, "black")
    px(d, 8, 13, "cream")
    px(d, 24, 13, "black")
    px(d, 23, 13, "cream")
    return img


def build():
    old_tiles = Image.open(TILESET_PATH).convert("RGBA")
    copper_ore_tile = get_tile(old_tiles, 3)

    # Expand 512x32 (16 slots) -> 576x32 (18 slots), preserving 0..15 verbatim
    new_tiles = Image.new("RGBA", (18 * 32, 32), P["clear"])
    new_tiles.paste(old_tiles.crop((0, 0, min(old_tiles.width, 16 * 32), 32)), (0, 0))

    tile_builders = [
        (16, "tin_ore", make_tile_tin_ore(copper_ore_tile)),
        (17, "iron_ore", make_tile_iron_ore(copper_ore_tile)),
    ]
    for idx, _name, cell in tile_builders:
        new_tiles.paste(cell, (idx * 32, 0))
    new_tiles.save(TILESET_PATH)

    old_items = Image.open(ITEMS_PATH).convert("RGBA")
    copper_ore_item = get_item(old_items, 3)
    pickaxe_copper_item = get_item(old_items, 12)
    sword_copper_item = get_item(old_items, 16)
    copper_ingot_item = get_item(old_items, 22)

    # Expand 256x160 (40 slots) -> 256x192 (48 slots), preserving 0..37 verbatim
    new_items = Image.new("RGBA", (8 * 32, 6 * 32), P["clear"])
    new_items.paste(old_items.crop((0, 0, old_items.width, min(old_items.height, 5 * 32))), (0, 0))

    item_builders = [
        (38, "tin_ore", make_item_tin_ore(copper_ore_item)),
        (39, "iron_ore", make_item_iron_ore(copper_ore_item)),
        (40, "bronze_ingot", make_item_bronze_ingot(copper_ingot_item)),
        (41, "iron_ingot", make_item_iron_ingot(copper_ingot_item)),
        (42, "pickaxe_bronze", make_item_pickaxe_bronze(pickaxe_copper_item)),
        (43, "sword_bronze", make_item_sword_bronze(sword_copper_item)),
        (44, "pickaxe_iron", make_item_pickaxe_iron(pickaxe_copper_item)),
        (45, "sword_iron", make_item_sword_iron(sword_copper_item)),
        (46, "iron_bucket", make_item_iron_bucket()),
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
    cols = 5
    label_h = 20
    refs = [
        ("ref:copper_t", copper_ore_tile),
        ("ref:copper_i", copper_ore_item),
        ("ref:ingot_cu", copper_ingot_item),
        ("ref:pick_cu", pickaxe_copper_item),
        ("ref:sword_cu", sword_copper_item),
    ]
    item_rows = (len(item_builders) + cols - 1) // cols
    w = pad * 2 + cols * (cell_px + 12)
    h = (
        pad * 2
        + 28 + (cell_px + label_h + 16)
        + 28 + (cell_px + label_h + 16)
        + 28 + item_rows * (cell_px + label_h + 12)
    )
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
    y = draw_row("NEW TILESET SLOTS 16-17 (3x)", [(f"{i}: {n}", c) for i, n, c in tile_builders], y)
    draw_row("NEW ITEMS SLOTS 38-46 (3x)", [(f"{i}: {n}", c) for i, n, c in item_builders], y)

    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    preview.save(PREVIEW_PATH)
    print(f"Saved tileset: {new_tiles.size}, items: {new_items.size}, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

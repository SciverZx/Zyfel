"""Generate pixel-art assets for pickaxe_silver, sword_silver, ruby_ore, and diamond_ore.

Derived directly from existing reference sprites in tileset.png and items.png:
- tileset 23 (ruby_ore)     <- recolor ore ramp on copper_ore tile (3)
- tileset 24 (diamond_ore)  <- recolor ore ramp on copper_ore tile (3)
- items 60 (pickaxe_silver) <- brighten metal ramp on pickaxe_iron item (44)
- items 61 (sword_silver)   <- brighten metal ramp on sword_iron item (45)
- items 62 (ruby)           <- recolor ore ramp on copper_ore item (3)
- items 63 (diamond)        <- recolor ore ramp on copper_ore item (3)

All sprite pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / "public" / "assets" / "tiles" / "tileset.png"
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "very_deep_ores_assets_preview.png"

P = {
    "black": (0x1A, 0x14, 0x10, 255),
    "dark_brown": (0x4A, 0x2E, 0x1C, 255),
    "brown": (0x7A, 0x4A, 0x2A, 255),
    "tan": (0xB0, 0x78, 0x40, 255),
    "sand": (0xD8, 0xB0, 0x70, 255),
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


def make_ruby_sprite(copper_src):
    return recolor_sprite(copper_src, {
        "red": "dark_brown",
        "orange": "red",
        "gold": "red",
        "cream": "cream",
    })


def make_diamond_sprite(copper_src):
    return recolor_sprite(copper_src, {
        "red": "dark_slate",
        "orange": "blue",
        "gold": "cream",
        "cream": "cream",
    })


def make_silver_gear_sprite(iron_src):
    return recolor_sprite(iron_src, {
        "dark_slate": "slate",
        "slate": "silver",
        "silver": "cream",
        "cream": "cream",
    })


def build():
    # 1. Expand tileset.png: 736x32 (23 slots) -> 800x32 (25 slots), preserving 0..22 verbatim
    old_tiles = Image.open(TILESET_PATH).convert("RGBA")
    copper_tile = get_tile(old_tiles, 3)

    new_tiles = Image.new("RGBA", (25 * 32, 32), P["clear"])
    new_tiles.paste(old_tiles.crop((0, 0, min(old_tiles.width, 23 * 32), 32)), (0, 0))

    tile_builders = [
        (23, "ruby_ore", make_ruby_sprite(copper_tile)),
        (24, "diamond_ore", make_diamond_sprite(copper_tile)),
    ]
    for idx, _name, cell in tile_builders:
        new_tiles.paste(cell, (idx * 32, 0))
    new_tiles.save(TILESET_PATH)

    # 2. Insert items 60..63 into existing 256x256 items.png (64 slots), preserving 0..59 verbatim
    items = Image.open(ITEMS_PATH).convert("RGBA")
    copper_item = get_item(items, 3)
    pick_iron = get_item(items, 44)
    sword_iron = get_item(items, 45)

    item_builders = [
        (60, "pickaxe_silver", make_silver_gear_sprite(pick_iron)),
        (61, "sword_silver", make_silver_gear_sprite(sword_iron)),
        (62, "ruby", make_ruby_sprite(copper_item)),
        (63, "diamond", make_diamond_sprite(copper_item)),
    ]
    for idx, _name, cell in item_builders:
        col = idx % 8
        row = idx // 8
        items.paste(cell, (col * 32, row * 32))
    items.save(ITEMS_PATH)

    # 3. Preview side-by-side with reference sprites
    scale = 3
    cell_px = 32 * scale
    pad = 16
    gap = 12
    label_h = 20
    header_h = 26
    cols = 4
    w = pad * 2 + cols * (cell_px + gap)
    h = pad * 2 + 3 * (header_h + cell_px + label_h + 14)
    preview = Image.new("RGBA", (w, h), P["dark_slate"])
    pd = ImageDraw.Draw(preview)
    font = ImageFont.load_default()

    def draw_row(title, entries, y_start):
        pd.text((pad, y_start), title, fill=P["gold"], font=font)
        yy = y_start + header_h
        for i, (label, cell) in enumerate(entries):
            x = pad + i * (cell_px + gap)
            pd.rectangle([x - 1, yy - 1, x + cell_px, yy + cell_px], fill=P["slate"], outline=P["black"])
            scaled = cell.resize((cell_px, cell_px), Image.NEAREST)
            preview.paste(scaled, (x, yy), scaled)
            pd.text((x, yy + cell_px + 3), label, fill=P["cream"], font=font)
        return yy + cell_px + label_h + 14

    y = draw_row("TILESET: REF vs NEW SLOTS 23-24 (3x)", [
        ("ref:copper_t", copper_tile),
        ("23: ruby_ore", tile_builders[0][2]),
        ("24: diamond_ore", tile_builders[1][2]),
    ], pad)
    y = draw_row("ITEMS GEAR: IRON REF vs SILVER 60-61 (3x)", [
        ("ref:pick_iron", pick_iron),
        ("60: pick_silver", item_builders[0][2]),
        ("ref:sword_iron", sword_iron),
        ("61: sword_silver", item_builders[1][2]),
    ], y)
    draw_row("ITEMS ORE: REF vs NEW SLOTS 62-63 (3x)", [
        ("ref:copper_i", copper_item),
        ("62: ruby", item_builders[2][2]),
        ("63: diamond", item_builders[3][2]),
    ], y)

    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    preview.save(PREVIEW_PATH)
    print(f"Saved tileset: {new_tiles.size}, items: {items.size}, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

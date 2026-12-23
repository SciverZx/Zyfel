"""Generate pixel-art assets for pickaxe_diamond and titanium_ore.

Derived directly from existing reference sprites in tileset.png and items.png:
- tileset 25 (titanium_ore)    <- recolor ore ramp on copper_ore tile (3)
- items 64 (pickaxe_diamond)   <- recolor metal ramp on pickaxe_iron item (44)
- items 65 (titanium_ore)      <- recolor ore ramp on copper_ore item (3)

All sprite pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / "public" / "assets" / "tiles" / "tileset.png"
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "titanium_assets_preview.png"

P = {
    "black": (0x1A, 0x14, 0x10, 255),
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


def make_titanium_sprite(copper_src):
    # Cream titanium crystal veins with slate outline (#f4f0e0 + #6a6a80)
    return recolor_sprite(copper_src, {
        "red": "slate",
        "orange": "cream",
        "gold": "cream",
        "cream": "cream",
    })


def make_diamond_pickaxe(iron_src):
    # Bright diamond blue blade with cream highlight
    return recolor_sprite(iron_src, {
        "dark_slate": "slate",
        "slate": "blue",
        "silver": "cream",
        "cream": "cream",
    })


def build():
    # 1. Expand tileset.png: 800x32 (25 slots) -> 832x32 (26 slots), preserving 0..24 verbatim
    old_tiles = Image.open(TILESET_PATH).convert("RGBA")
    copper_tile = get_tile(old_tiles, 3)
    titanium_tile = make_titanium_sprite(copper_tile)

    new_tiles = Image.new("RGBA", (26 * 32, 32), P["clear"])
    new_tiles.paste(old_tiles.crop((0, 0, min(old_tiles.width, 25 * 32), 32)), (0, 0))
    new_tiles.paste(titanium_tile, (25 * 32, 0))
    new_tiles.save(TILESET_PATH)

    # 2. Expand items.png: 256x256 (64 slots) -> 256x288 (72 slots), preserving 0..63 verbatim
    old_items = Image.open(ITEMS_PATH).convert("RGBA")
    copper_item = get_item(old_items, 3)
    pick_iron = get_item(old_items, 44)
    pick_diamond = make_diamond_pickaxe(pick_iron)
    titanium_item = make_titanium_sprite(copper_item)

    new_items = Image.new("RGBA", (256, 288), P["clear"])
    new_items.paste(old_items.crop((0, 0, 256, min(old_items.height, 256))), (0, 0))
    for idx, cell in [(64, pick_diamond), (65, titanium_item)]:
        col = idx % 8
        row = idx // 8
        new_items.paste(cell, (col * 32, row * 32))
    new_items.save(ITEMS_PATH)

    # 3. Preview side-by-side with reference sprites
    scale = 3
    cell_px = 32 * scale
    pad = 16
    gap = 12
    label_h = 20
    header_h = 26
    cols = 4
    w = pad * 2 + cols * (cell_px + gap)
    h = pad * 2 + 2 * (header_h + cell_px + label_h + 14)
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

    y = draw_row("TILESET: REF vs NEW SLOT 25 (3x)", [
        ("ref:copper_t", copper_tile),
        ("25: titanium_ore", titanium_tile),
    ], pad)
    draw_row("ITEMS: REF vs NEW SLOTS 64-65 (3x)", [
        ("ref:pick_iron", pick_iron),
        ("64: pick_diamond", pick_diamond),
        ("ref:copper_i", copper_item),
        ("65: titanium_ore", titanium_item),
    ], y)

    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    preview.save(PREVIEW_PATH)
    print(f"Saved tileset: {new_tiles.size}, items: {new_items.size}, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

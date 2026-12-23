"""Generate pixel-art assets for damage_pendant, red_lantern, and drill_diamond.

Derived directly from existing reference sprites in tileset.png and items.png:
- tileset 26 (red_lantern)    <- recolor flame/handle on torch tile (10)
- items 66 (damage_pendant)   <- recolor gem/trim on regen_charm item (35)
- items 67 (red_lantern)      <- recolor flame/handle on torch item (27)
- items 68 (drill_diamond)    <- diamond spiral drill derived strictly in palette.hex

All sprite pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / "public" / "assets" / "tiles" / "tileset.png"
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "endgame_items_assets_preview.png"

P = {
    "black": (0x1A, 0x14, 0x10, 255),
    "dark_brown": (0x4A, 0x2E, 0x1C, 255),
    "brown": (0x7A, 0x4A, 0x2A, 255),
    "tan": (0xB0, 0x78, 0x40, 255),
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


def make_red_lantern(torch_src):
    return recolor_sprite(torch_src, {
        "brown": "dark_slate",
        "tan": "slate",
        "orange": "red",
        "gold": "orange",
        "cream": "cream",
    })


def make_damage_pendant(regen_src):
    return recolor_sprite(regen_src, {
        "blue": "red",
        "silver": "gold",
        "cream": "cream",
    })


def make_drill_diamond():
    # Crisp 32x32 angled power drill pointing upper-right, using strictly palette.hex
    img = Image.new("RGBA", (32, 32), P["clear"])
    d = ImageDraw.Draw(img)

    # Handle (bottom-left grip)
    d.polygon([(5, 21), (10, 26), (13, 23), (8, 18)], fill=P["brown"], outline=P["black"])
    d.line([(6, 21), (9, 24)], fill=P["dark_brown"], width=1)

    # Iron body housing (mid-left)
    d.polygon([(8, 16), (16, 24), (21, 19), (13, 11)], fill=P["slate"], outline=P["black"])
    d.polygon([(10, 16), (14, 20), (18, 16), (14, 12)], fill=P["silver"])
    # Power indicator core (coal/gold)
    d.rectangle([13, 16, 15, 18], fill=P["gold"], outline=P["black"])

    # Diamond spiral drill cone (upper-right)
    d.polygon([(15, 11), (21, 17), (28, 5)], fill=P["blue"], outline=P["black"])
    d.line([(17, 13), (23, 11)], fill=P["cream"], width=2)
    d.line([(20, 10), (26, 7)], fill=P["cream"], width=1)
    d.line([(18, 15), (22, 14)], fill=P["dark_slate"], width=1)
    d.point([(27, 5)], fill=P["cream"])

    return img


def build():
    # 1. Expand tileset.png: 832x32 (26 slots) -> 864x32 (27 slots), preserving 0..25 verbatim
    old_tiles = Image.open(TILESET_PATH).convert("RGBA")
    torch_tile = get_tile(old_tiles, 10)
    red_lantern_tile = make_red_lantern(torch_tile)

    new_tiles = Image.new("RGBA", (27 * 32, 32), P["clear"])
    new_tiles.paste(old_tiles.crop((0, 0, min(old_tiles.width, 26 * 32), 32)), (0, 0))
    new_tiles.paste(red_lantern_tile, (26 * 32, 0))
    new_tiles.save(TILESET_PATH)

    # 2. Insert items 66..68 into existing 256x288 items.png (72 slots), preserving 0..65 verbatim
    items = Image.open(ITEMS_PATH).convert("RGBA")
    torch_item = get_item(items, 27)
    regen_item = get_item(items, 35)
    pick_diamond = get_item(items, 64)

    damage_pendant = make_damage_pendant(regen_item)
    red_lantern_item = make_red_lantern(torch_item)
    drill_diamond = make_drill_diamond()

    for idx, cell in [(66, damage_pendant), (67, red_lantern_item), (68, drill_diamond)]:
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

    y = draw_row("TILESET & CHARM: REF vs NEW (3x)", [
        ("ref:torch_t", torch_tile),
        ("26: red_lantern", red_lantern_tile),
        ("ref:regen_charm", regen_item),
        ("66: dmg_pendant", damage_pendant),
    ], pad)
    draw_row("ITEMS: REF vs NEW SLOTS 67-68 (3x)", [
        ("ref:torch_i", torch_item),
        ("67: red_lantern", red_lantern_item),
        ("ref:pick_diam", pick_diamond),
        ("68: drill_diam", drill_diamond),
    ], y)

    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    preview.save(PREVIEW_PATH)
    print(f"Saved tileset: {new_tiles.size}, items: {items.size}, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

"""Generate gold and titanium armor icons (items.png slots 69-76) and
24 pixel-aligned transparent overlay spritesheets in public/assets/sprites/armor/:
  {gold,titanium}_{head,body,legs,feet}_{player,crouch,wall_slide}.png

Derived directly by recoloring the verified iron armor icons (slots 50, 51, 52, 54)
and iron pose overlays (iron_*_*.png), guaranteeing 100% pixel-for-pixel alignment
across idle, walk, jump, fall, attack, hurt, crouch, crawl, and wall_slide.

All pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
SPRITES_DIR = ROOT / "public" / "assets" / "sprites"
ARMOR_DIR = SPRITES_DIR / "armor"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "gold_titanium_armor_poses_preview.png"

P = {
    "black": (0x1A, 0x14, 0x10, 255),
    "dark_brown": (0x4A, 0x2E, 0x1C, 255),
    "brown": (0x7A, 0x4A, 0x2A, 255),
    "tan": (0xB0, 0x78, 0x40, 255),
    "sand": (0xD8, 0xB0, 0x70, 255),
    "dark_slate": (0x3A, 0x3A, 0x50, 255),
    "slate": (0x6A, 0x6A, 0x80, 255),
    "silver": (0xA8, 0xA8, 0xB8, 255),
    "gold": (0xF8, 0xD0, 0x40, 255),
    "orange": (0xF0, 0x88, 0x38, 255),
    "blue": (0x58, 0xA8, 0xE8, 255),
    "cream": (0xF4, 0xF0, 0xE0, 255),
    "clear": (0, 0, 0, 0),
}

# Recolor maps from iron ramp (dark_slate, slate, silver, cream)
COLOR_MAPS = {
    "gold": {
        "dark_slate": "brown",
        "slate": "tan",
        "silver": "gold",
        "cream": "cream",
    },
    "titanium": {
        "dark_slate": "dark_slate",
        "slate": "blue",
        "silver": "silver",
        "cream": "cream",
    },
}


def recolor(src, mat):
    cmap = {P[k]: P[v] for k, v in COLOR_MAPS[mat].items()}
    out = src.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if c in cmap:
                px[x, y] = cmap[c]
    return out


def get_item(sheet, slot):
    col = slot % 8
    row = slot // 8
    return sheet.crop((col * 32, row * 32, (col + 1) * 32, (row + 1) * 32)).convert("RGBA")


def build():
    # 1. Expand items.png: 256x288 (72 slots) -> 256x320 (80 slots), preserving 0..68 verbatim
    old_items = Image.open(ITEMS_PATH).convert("RGBA")
    new_items = Image.new("RGBA", (256, 320), P["clear"])
    new_items.paste(old_items.crop((0, 0, 256, min(old_items.height, 288))), (0, 0))

    iron_icons = {
        "head": get_item(old_items, 50),
        "body": get_item(old_items, 51),
        "legs": get_item(old_items, 52),
        "feet": get_item(old_items, 54),
    }

    slot_map = [
        (69, "gold", "head"),
        (70, "gold", "body"),
        (71, "gold", "legs"),
        (72, "gold", "feet"),
        (73, "titanium", "head"),
        (74, "titanium", "body"),
        (75, "titanium", "legs"),
        (76, "titanium", "feet"),
    ]
    for slot_idx, mat, part in slot_map:
        icon = recolor(iron_icons[part], mat)
        col = slot_idx % 8
        row = slot_idx // 8
        new_items.paste(icon, (col * 32, row * 32))
    new_items.save(ITEMS_PATH)

    # 2. Generate 24 overlay spritesheets from iron_* overlays
    created = 0
    for mat in ("gold", "titanium"):
        for part in ("head", "body", "legs", "feet"):
            for pose in ("player", "crouch", "wall_slide"):
                src_path = ARMOR_DIR / f"iron_{part}_{pose}.png"
                dst_path = ARMOR_DIR / f"{mat}_{part}_{pose}.png"
                src = Image.open(src_path).convert("RGBA")
                dst = recolor(src, mat)
                dst.save(dst_path)
                created += 1

    # 3. Build composite pose preview (idle, walk, jump, crouch, crawl, wall_slide)
    player_sheet = Image.open(SPRITES_DIR / "player.png").convert("RGBA")
    crouch_sheet = Image.open(SPRITES_DIR / "player_crouch.png").convert("RGBA")
    ws_sheet = Image.open(SPRITES_DIR / "player_wall_slide.png").convert("RGBA")

    poses = [
        ("idle", player_sheet, "player", 0),
        ("walk", player_sheet, "player", 3),
        ("jump", player_sheet, "player", 8),
        ("crouch", crouch_sheet, "crouch", 0),
        ("crawl", crouch_sheet, "crouch", 3),
        ("wall_slide", ws_sheet, "wall_slide", 0),
    ]

    def frame(sheet, idx):
        cols = sheet.width // 32
        c = idx % cols
        r = idx // cols
        return sheet.crop((c * 32, r * 64, (c + 1) * 32, (r + 1) * 64)).convert("RGBA")

    scale = 2
    fw, fh = 32 * scale, 64 * scale
    pad, gap, label_h, header_h = 16, 10, 18, 22
    w = pad * 2 + len(poses) * (fw + gap)
    h = pad * 2 + 2 * (header_h + fh + label_h + 12)
    preview = Image.new("RGBA", (w, h), P["dark_slate"])
    pd = ImageDraw.Draw(preview)
    font = ImageFont.load_default()

    y = pad
    for mat in ("gold", "titanium"):
        pd.text((pad, y), f"{mat.upper()} FULL ARMOR SET (2x)", fill=P["gold"], font=font)
        yy = y + header_h
        for i, (pname, base_sheet, pose_key, idx) in enumerate(poses):
            comp = frame(base_sheet, idx)
            for part in ("legs", "feet", "body", "head"):
                ov_sheet = Image.open(ARMOR_DIR / f"{mat}_{part}_{pose_key}.png").convert("RGBA")
                ov = frame(ov_sheet, idx)
                comp.alpha_composite(ov)
            x = pad + i * (fw + gap)
            pd.rectangle([x - 1, yy - 1, x + fw, yy + fh], fill=P["slate"], outline=P["black"])
            scaled = comp.resize((fw, fh), Image.NEAREST)
            preview.paste(scaled, (x, yy), scaled)
            pd.text((x, yy + fh + 2), pname, fill=P["cream"], font=font)
        y = yy + fh + label_h + 12

    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    preview.save(PREVIEW_PATH)
    print(f"Saved items: {new_items.size}, overlays: {created}, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

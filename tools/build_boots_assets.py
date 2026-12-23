"""Generate boots item icons (items.png slots 53-54) and pixel-aligned
transparent feet armor overlay spritesheets for all player poses:
- player.png (idle, walk, jump, fall, attack, hurt) -> 256x128 (32x64)
- player_crouch.png (crouch, crawl)                 -> 256x64  (32x64)
- player_wall_slide.png (wall slide)                -> 64x64   (32x64)

Derived directly from the boot pixels (#7a4a2a, #b07840, #4a2e1c) in the
feet region of each frame so boots align pixel-for-pixel across all 6 poses.

All pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
SPRITES_DIR = ROOT / "public" / "assets" / "sprites"
ARMOR_DIR = SPRITES_DIR / "armor"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "boots_poses_preview.png"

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
    "cream": (0xF4, 0xF0, 0xE0, 255),
    "clear": (0, 0, 0, 0),
}

RAMPS = {
    "bronze": {
        "dark": P["dark_brown"],
        "mid": P["brown"],
        "light": P["tan"],
        "hi": P["sand"],
        "spec": P["cream"],
        "trim": P["gold"],
    },
    "iron": {
        "dark": P["dark_slate"],
        "mid": P["slate"],
        "light": P["silver"],
        "hi": P["cream"],
        "spec": P["cream"],
        "trim": P["silver"],
    },
}

BOOT_COLORS = {P["brown"], P["tan"], P["dark_brown"]}


def make_boots_icon(material):
    r = RAMPS[material]
    img = Image.new("RGBA", (32, 32), P["clear"])
    d = ImageDraw.Draw(img)

    # Left boot (slightly forward/lit)
    d.rectangle([5, 11, 13, 25], fill=P["black"])
    d.rectangle([4, 20, 15, 26], fill=P["black"])
    d.rectangle([6, 12, 12, 24], fill=r["mid"])
    d.rectangle([5, 21, 14, 24], fill=r["light"])
    d.rectangle([6, 12, 12, 14], fill=r["trim"])
    d.rectangle([7, 15, 9, 22], fill=r["hi"])
    d.point((7, 16), fill=r["spec"])
    d.rectangle([5, 24, 14, 25], fill=r["dark"])

    # Right boot (slightly back/shaded)
    d.rectangle([18, 10, 26, 24], fill=P["black"])
    d.rectangle([18, 19, 28, 25], fill=P["black"])
    d.rectangle([19, 11, 25, 23], fill=r["dark"])
    d.rectangle([19, 20, 27, 23], fill=r["mid"])
    d.rectangle([19, 11, 25, 13], fill=r["trim"])
    d.rectangle([20, 14, 22, 20], fill=r["light"])
    d.rectangle([19, 23, 27, 24], fill=r["dark"])
    return img


def build_feet_overlay(src_sheet, cols, rows, sheet_kind, material):
    r = RAMPS[material]
    fw, fh = 32, 64
    out = Image.new("RGBA", src_sheet.size, P["clear"])
    src_px = src_sheet.load()
    out_px = out.load()

    for row in range(rows):
        for col in range(cols):
            idx = row * cols + col
            ox = col * fw
            oy = row * fh

            def in_feet_region(x, y):
                if sheet_kind == "player":
                    return 56 <= y <= 63
                if sheet_kind == "crouch":
                    if idx <= 1:
                        return 57 <= y <= 63
                    return 0 <= x <= 8 and 50 <= y <= 63
                if sheet_kind == "wall_slide":
                    return 54 <= y <= 63
                return False

            matched = []
            for y in range(fh):
                for x in range(fw):
                    c = src_px[ox + x, oy + y]
                    if c[3] == 0 or not in_feet_region(x, y):
                        continue
                    if c in BOOT_COLORS:
                        matched.append((x, y, c))

            if not matched:
                continue

            min_y = min(y for _, y, _ in matched)
            for x, y, c in matched:
                if y == min_y:
                    out_px[ox + x, oy + y] = r["trim"]
                elif c == P["tan"]:
                    out_px[ox + x, oy + y] = r["hi"]
                elif c == P["brown"]:
                    out_px[ox + x, oy + y] = r["light"]
                else:
                    out_px[ox + x, oy + y] = r["dark"]
    return out


def composite_pose(base_sheet, frame_idx, cols, overlays):
    fw, fh = 32, 64
    c = frame_idx % cols
    r = frame_idx // cols
    cell = base_sheet.crop((c * fw, r * fh, (c + 1) * fw, (r + 1) * fh)).convert("RGBA")
    for ov in overlays:
        ov_cell = ov.crop((c * fw, r * fh, (c + 1) * fw, (r + 1) * fh)).convert("RGBA")
        cell.alpha_composite(ov_cell)
    return cell


def build():
    ARMOR_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)

    # 1. Insert icons 53 & 54 into existing 256x224 items.png (0..52 untouched)
    items = Image.open(ITEMS_PATH).convert("RGBA")
    icon_builders = [
        (53, "boots_bronze", make_boots_icon("bronze")),
        (54, "boots_iron", make_boots_icon("iron")),
    ]
    for idx, _name, cell in icon_builders:
        col = idx % 8
        row = idx // 8
        items.paste(cell, (col * 32, row * 32))
    items.save(ITEMS_PATH)

    # 2. Generate 6 feet overlays
    sheets = {
        "player": (Image.open(SPRITES_DIR / "player.png").convert("RGBA"), 8, 2),
        "crouch": (Image.open(SPRITES_DIR / "player_crouch.png").convert("RGBA"), 8, 1),
        "wall_slide": (Image.open(SPRITES_DIR / "player_wall_slide.png").convert("RGBA"), 2, 1),
    }

    for mat in ("bronze", "iron"):
        for kind, (src, cols, rows) in sheets.items():
            ov = build_feet_overlay(src, cols, rows, kind, mat)
            ov.save(ARMOR_DIR / f"{mat}_feet_{kind}.png")

    # 3. Preview all 6 poses with full armor (head+body+legs+feet) + new boots icons
    poses = [
        ("idle", "player", 0),
        ("walk", "player", 2),
        ("jump", "player", 8),
        ("crouch", "crouch", 0),
        ("crawl", "crouch", 3),
        ("wall_slide", "wall_slide", 0),
    ]
    scale = 3
    pw, ph = 32 * scale, 64 * scale
    pad = 16
    gap = 12
    label_h = 20
    header_h = 26
    w = pad * 2 + len(poses) * (pw + gap)
    h = pad * 2 + 2 * (header_h + ph + label_h + 14) + (header_h + 32 * scale + label_h + 8)
    preview = Image.new("RGBA", (w, h), P["dark_slate"])
    pd = ImageDraw.Draw(preview)
    font = ImageFont.load_default()

    def draw_row(title, mat, y_start):
        pd.text((pad, y_start), title, fill=P["gold"], font=font)
        yy = y_start + header_h
        for i, (label, kind, frame_idx) in enumerate(poses):
            src, cols, _rows = sheets[kind]
            ovs = [
                Image.open(ARMOR_DIR / f"{mat}_{s}_{kind}.png").convert("RGBA")
                for s in ("head", "body", "legs", "feet")
            ]
            comp = composite_pose(src, frame_idx, cols, ovs)
            scaled = comp.resize((pw, ph), Image.NEAREST)
            x = pad + i * (pw + gap)
            pd.rectangle([x - 1, yy - 1, x + pw, yy + ph], fill=P["slate"], outline=P["black"])
            preview.paste(scaled, (x, yy), scaled)
            pd.text((x, yy + ph + 3), label, fill=P["cream"], font=font)
        return yy + ph + label_h + 14

    y = draw_row("FULL BRONZE ARMOR + BOOTS (3x)", "bronze", pad)
    y = draw_row("FULL IRON ARMOR + BOOTS (3x)", "iron", y)

    pd.text((pad, y), "NEW BOOTS ICONS - SLOTS 53-54 (3x)", fill=P["gold"], font=font)
    yy = y + header_h
    iw = 32 * scale
    for i, (idx, name, cell) in enumerate(icon_builders):
        x = pad + i * (iw + gap)
        pd.rectangle([x - 1, yy - 1, x + iw, yy + iw], fill=P["slate"], outline=P["black"])
        scaled = cell.resize((iw, iw), Image.NEAREST)
        preview.paste(scaled, (x, yy), scaled)
        pd.text((x, yy + iw + 3), f"{idx}:{name}", fill=P["cream"], font=font)

    preview.save(PREVIEW_PATH)
    print(f"Saved items: {items.size}, boots overlays: 6, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

"""Generate armor item icons (items.png slots 47-52) and pixel-aligned
transparent armor overlay spritesheets for all player poses:
- player.png (idle, walk, jump, fall, attack, hurt) -> 256x128 (32x64)
- player_crouch.png (crouch, crawl)                 -> 256x64  (32x64)
- player_wall_slide.png (wall slide)                -> 64x64   (32x64)

Each overlay is derived directly from the player sprite silhouette colors
so head, body, and legs armor align pixel-for-pixel in every pose:
- Head armor replaces bandana/hair pixels (#d84838, #f08838, #7a4a2a, #4a2e1c, #b07840)
  inside the head region while leaving face skin and eyes visible.
- Body armor replaces tunic pixels (#58a8e8, #3a3a50, #6a6a80, #f8d040)
  inside the torso region while leaving hands/arms skin visible.
- Legs armor replaces pants pixels (#6a6a80, #3a3a50, #a8a8b8)
  inside the legs region while leaving boots visible.

All pixels strictly use the 16 colors in palette.hex (plus alpha=0).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ITEMS_PATH = ROOT / "public" / "assets" / "ui" / "items.png"
SPRITES_DIR = ROOT / "public" / "assets" / "sprites"
ARMOR_DIR = SPRITES_DIR / "armor"
PREVIEW_PATH = ROOT / "public" / "assets" / "raw" / "armor_poses_preview.png"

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

# Material shading ramps (dark -> mid -> light -> highlight)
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

HEAD_COLORS = {
    P["red"], P["orange"],
    P["brown"], P["dark_brown"], P["tan"],
}
BODY_COLORS = {
    P["blue"], P["dark_slate"], P["slate"], P["gold"],
}
LEG_COLORS = {
    P["slate"], P["dark_slate"], P["silver"],
}


def rect(draw, x0, y0, x1, y1, color):
    draw.rectangle([x0, y0, x1, y1], fill=P[color])


def px(draw, x, y, color):
    draw.point((x, y), fill=P[color])


def make_helmet_icon(material):
    r = RAMPS[material]
    img = Image.new("RGBA", (32, 32), P["clear"])
    d = ImageDraw.Draw(img)
    # Outer helmet dome
    d.rounded_rectangle([6, 7, 25, 24], radius=5, fill=P["black"])
    d.rounded_rectangle([7, 8, 24, 23], radius=4, fill=r["mid"])
    # Top highlight band
    d.rounded_rectangle([8, 9, 23, 14], radius=3, fill=r["light"])
    d.rectangle([10, 9, 17, 11], fill=r["hi"])
    d.point((11, 10), fill=r["spec"])
    # Cheek guards & nose/visor cutout
    d.rectangle([7, 17, 10, 23], fill=r["dark"])
    d.rectangle([21, 17, 24, 23], fill=r["dark"])
    d.rectangle([10, 16, 21, 24], fill=P["clear"])
    d.rectangle([11, 15, 20, 16], fill=P["black"])
    d.rectangle([10, 17, 10, 23], fill=P["black"])
    d.rectangle([21, 17, 21, 23], fill=P["black"])
    # Brow trim & crest ridge
    d.rectangle([8, 14, 23, 15], fill=r["trim"])
    d.rectangle([14, 8, 17, 14], fill=r["hi"])
    return img


def make_chestplate_icon(material):
    r = RAMPS[material]
    img = Image.new("RGBA", (32, 32), P["clear"])
    d = ImageDraw.Draw(img)
    # Shoulders + torso silhouette
    d.rectangle([4, 7, 11, 14], fill=P["black"])
    d.rectangle([20, 7, 27, 14], fill=P["black"])
    d.rectangle([8, 8, 23, 26], fill=P["black"])
    # Main plate
    d.rectangle([5, 8, 10, 13], fill=r["light"])
    d.rectangle([21, 8, 26, 13], fill=r["dark"])
    d.rectangle([9, 9, 22, 25], fill=r["mid"])
    # Neck cutout
    d.rectangle([12, 8, 19, 11], fill=P["clear"])
    d.rectangle([12, 11, 19, 11], fill=P["black"])
    # Chest bevel & specular highlight
    d.rectangle([10, 12, 15, 21], fill=r["light"])
    d.rectangle([11, 13, 13, 18], fill=r["hi"])
    d.point((11, 13), fill=r["spec"])
    # Lower shadow & waist trim
    d.rectangle([18, 12, 22, 24], fill=r["dark"])
    d.rectangle([9, 22, 22, 24], fill=r["trim"])
    return img


def make_leggings_icon(material):
    r = RAMPS[material]
    img = Image.new("RGBA", (32, 32), P["clear"])
    d = ImageDraw.Draw(img)
    # Waist + two legs
    d.rectangle([7, 7, 24, 13], fill=P["black"])
    d.rectangle([7, 12, 14, 26], fill=P["black"])
    d.rectangle([17, 12, 24, 26], fill=P["black"])
    # Fill metal
    d.rectangle([8, 8, 23, 12], fill=r["mid"])
    d.rectangle([8, 8, 23, 9], fill=r["trim"])
    # Left leg (lit)
    d.rectangle([8, 12, 13, 25], fill=r["mid"])
    d.rectangle([9, 13, 11, 23], fill=r["light"])
    d.rectangle([9, 14, 10, 18], fill=r["hi"])
    d.rectangle([8, 24, 13, 25], fill=r["dark"])
    # Right leg (shaded)
    d.rectangle([18, 12, 23, 25], fill=r["dark"])
    d.rectangle([19, 13, 21, 22], fill=r["mid"])
    d.point((19, 14), fill=r["light"])
    return img


def build_overlay_sheet(src_sheet, cols, rows, sheet_kind, material, slot):
    """Build a transparent overlay spritesheet for one (material, slot, sheet_kind)."""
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

            # Determine per-frame region predicate based on pose
            def in_region(x, y):
                if sheet_kind == "player":
                    if slot == "head":
                        return 12 <= y <= 31
                    if slot == "body":
                        return 32 <= y <= 50
                    if slot == "legs":
                        return 51 <= y <= 63
                elif sheet_kind == "crouch":
                    if idx <= 1:
                        # Upright crouch frames 0-1
                        if slot == "head":
                            return 33 <= y <= 46
                        if slot == "body":
                            return 47 <= y <= 56
                        if slot == "legs":
                            return 57 <= y <= 63
                    else:
                        # Horizontal crawl frames 2-7 (head right, torso mid, legs left)
                        if slot == "head":
                            return 16 <= x <= 29 and 34 <= y <= 51
                        if slot == "body":
                            return 9 <= x <= 17 and 38 <= y <= 58
                        if slot == "legs":
                            return 0 <= x <= 10 and 45 <= y <= 63
                elif sheet_kind == "wall_slide":
                    if slot == "head":
                        return 12 <= y <= 31
                    if slot == "body":
                        return 32 <= y <= 48
                    if slot == "legs":
                        return 49 <= y <= 63
                return False

            # Map silhouette colors -> material ramp
            target_colors = HEAD_COLORS if slot == "head" else (BODY_COLORS if slot == "body" else LEG_COLORS)
            matched_pixels = []
            for y in range(fh):
                for x in range(fw):
                    c = src_px[ox + x, oy + y]
                    if c[3] == 0 or not in_region(x, y):
                        continue
                    if c in target_colors:
                        matched_pixels.append((x, y, c))

            if not matched_pixels:
                continue

            min_x = min(x for x, _, _ in matched_pixels)
            max_x = max(x for x, _, _ in matched_pixels)
            min_y = min(y for _, y, _ in matched_pixels)
            max_y = max(y for _, y, _ in matched_pixels)
            mid_y = (min_y + max_y) / 2.0
            mid_x = (min_x + max_x) / 2.0

            for x, y, c in matched_pixels:
                if slot == "head":
                    # Top edge bright metallic helmet highlight, lower shadowed
                    if y <= min_y + 2:
                        col_out = r["hi"] if x <= mid_x + 2 else r["light"]
                    elif c in (P["red"], P["orange"]):
                        col_out = r["trim"] if y <= mid_y else r["light"]
                    elif c == P["dark_brown"]:
                        col_out = r["dark"]
                    else:
                        col_out = r["mid"] if x > mid_x else r["light"]
                elif slot == "body":
                    if c == P["gold"]:
                        col_out = r["trim"]
                    elif c == P["dark_slate"]:
                        col_out = r["dark"]
                    elif c == P["slate"]:
                        col_out = r["mid"]
                    else:
                        # Blue tunic -> crisp breastplate shading
                        if y <= min_y + 2 and x <= mid_x + 1:
                            col_out = r["hi"]
                        elif x <= mid_x:
                            col_out = r["light"]
                        else:
                            col_out = r["mid"]
                else:  # legs
                    if c == P["silver"]:
                        col_out = r["hi"]
                    elif c == P["dark_slate"]:
                        col_out = r["dark"]
                    else:
                        col_out = r["light"] if x <= mid_x else r["mid"]
                out_px[ox + x, oy + y] = col_out

            # Specular glint on the top-left of the helmet/chestplate
            if slot in ("head", "body"):
                for x, y, _ in matched_pixels:
                    if x == min_x + 1 and y == min_y + 1:
                        out_px[ox + x, oy + y] = r["spec"]
                        break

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

    # 1. Expand items.png: 256x192 (48 slots) -> 256x224 (56 slots), preserving 0..46 verbatim
    old_items = Image.open(ITEMS_PATH).convert("RGBA")
    new_items = Image.new("RGBA", (8 * 32, 7 * 32), P["clear"])
    new_items.paste(old_items.crop((0, 0, old_items.width, min(old_items.height, 6 * 32))), (0, 0))

    icon_builders = [
        (47, "helmet_bronze", make_helmet_icon("bronze")),
        (48, "chestplate_bronze", make_chestplate_icon("bronze")),
        (49, "leggings_bronze", make_leggings_icon("bronze")),
        (50, "helmet_iron", make_helmet_icon("iron")),
        (51, "chestplate_iron", make_chestplate_icon("iron")),
        (52, "leggings_iron", make_leggings_icon("iron")),
    ]
    for idx, _name, cell in icon_builders:
        col = idx % 8
        row = idx // 8
        new_items.paste(cell, (col * 32, row * 32))
    new_items.save(ITEMS_PATH)

    # 2. Build all 18 overlay spritesheets
    sheets = {
        "player": (Image.open(SPRITES_DIR / "player.png").convert("RGBA"), 8, 2),
        "crouch": (Image.open(SPRITES_DIR / "player_crouch.png").convert("RGBA"), 8, 1),
        "wall_slide": (Image.open(SPRITES_DIR / "player_wall_slide.png").convert("RGBA"), 2, 1),
    }

    generated = {}
    for mat in ("bronze", "iron"):
        for slot in ("head", "body", "legs"):
            for kind, (src, cols, rows) in sheets.items():
                ov = build_overlay_sheet(src, cols, rows, kind, mat, slot)
                out_path = ARMOR_DIR / f"{mat}_{slot}_{kind}.png"
                ov.save(out_path)
                generated[(mat, slot, kind)] = ov

    # 3. Build side-by-side preview of ALL 6 poses + item icons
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
    h = pad * 2 + 3 * (header_h + ph + label_h + 14) + (header_h + 32 * scale + label_h + 8)
    preview = Image.new("RGBA", (w, h), P["dark_slate"])
    pd = ImageDraw.Draw(preview)
    font = ImageFont.load_default()

    def draw_pose_row(title, mat, y_start):
        pd.text((pad, y_start), title, fill=P["gold"], font=font)
        yy = y_start + header_h
        for i, (label, kind, frame_idx) in enumerate(poses):
            src, cols, _rows = sheets[kind]
            ovs = [] if mat is None else [generated[(mat, s, kind)] for s in ("head", "body", "legs")]
            comp = composite_pose(src, frame_idx, cols, ovs)
            scaled = comp.resize((pw, ph), Image.NEAREST)
            x = pad + i * (pw + gap)
            pd.rectangle([x - 1, yy - 1, x + pw, yy + ph], fill=P["slate"], outline=P["black"])
            preview.paste(scaled, (x, yy), scaled)
            pd.text((x, yy + ph + 3), label, fill=P["cream"], font=font)
        return yy + ph + label_h + 14

    y = draw_pose_row("BASE CHARACTER - NO ARMOR (3x)", None, pad)
    y = draw_pose_row("BRONZE ARMOR - ALL 6 POSES (3x)", "bronze", y)
    y = draw_pose_row("IRON ARMOR - ALL 6 POSES (3x)", "iron", y)

    # Item icons row
    pd.text((pad, y), "NEW ARMOR ICONS - SLOTS 47-52 (3x)", fill=P["gold"], font=font)
    yy = y + header_h
    iw = 32 * scale
    for i, (idx, name, cell) in enumerate(icon_builders):
        x = pad + i * (iw + gap)
        pd.rectangle([x - 1, yy - 1, x + iw, yy + iw], fill=P["slate"], outline=P["black"])
        scaled = cell.resize((iw, iw), Image.NEAREST)
        preview.paste(scaled, (x, yy), scaled)
        pd.text((x, yy + iw + 3), f"{idx}:{name[:12]}", fill=P["cream"], font=font)

    preview.save(PREVIEW_PATH)
    print(f"Saved items: {new_items.size}, overlays: {len(generated)}, preview: {PREVIEW_PATH}")


if __name__ == "__main__":
    build()

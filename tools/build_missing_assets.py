from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT_RAW = ROOT / 'public' / 'assets' / 'raw'
OUT_UI = ROOT / 'public' / 'assets' / 'ui'
OUT_TILES = ROOT / 'public' / 'assets' / 'tiles'
OUT_RAW.mkdir(parents=True, exist_ok=True)
OUT_UI.mkdir(parents=True, exist_ok=True)
OUT_TILES.mkdir(parents=True, exist_ok=True)

# Locked Zyfel palette.hex colors
OUTLINE = (0x1a, 0x14, 0x10, 255)   # 1a1410
WOOD_DK = (0x4a, 0x2e, 0x1c, 255)   # 4a2e1c
WOOD_MD = (0x7a, 0x4a, 0x2a, 255)   # 7a4a2a
WOOD_LT = (0xb0, 0x78, 0x40, 255)   # b07840
WOOD_HI = (0xd8, 0xb0, 0x70, 255)   # d8b070
PAPER   = (0xf4, 0xf0, 0xe0, 255)   # f4f0e0
TRANSP  = (0, 0, 0, 0)


def px(img, x, y, color):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), color)


def draw_stick_icon():
    """32x32 diagonal wooden stick matching tool grip orientation (bottom-left to top-right)."""
    img = Image.new('RGBA', (32, 32), TRANSP)
    # Center line from (6, 25) to (25, 6)
    points = [(i, 31 - i) for i in range(6, 26)]

    # 1px outline around thick diagonal shaft
    for (cx, cy) in points:
        for dy in (-2, -1, 0, 1, 2):
            for dx in (-2, -1, 0, 1, 2):
                if abs(dx) + abs(dy) <= 2:
                    px(img, cx + dx, cy + dy, OUTLINE)

    # Mid wood body
    for (cx, cy) in points:
        px(img, cx, cy, WOOD_MD)
        px(img, cx + 1, cy, WOOD_DK)
        px(img, cx, cy + 1, WOOD_DK)
        px(img, cx - 1, cy, WOOD_LT)
        px(img, cx, cy - 1, WOOD_LT)

    # Top-left highlight streak
    for i, (cx, cy) in enumerate(points):
        if i % 4 != 2:
            px(img, cx - 1, cy - 1, WOOD_HI)

    # Little end caps
    px(img, 6, 25, WOOD_DK)
    px(img, 25, 6, WOOD_HI)
    return img


def make_workbench_icon():
    """32x32 workbench item icon derived from raw/workbench_tile.png with crisp framing."""
    wb_path = OUT_RAW / 'workbench_tile.png'
    if not wb_path.exists():
        raise FileNotFoundError(f'{wb_path} belum ada; jalankan tools/build_workbench.py dulu')
    tile = Image.open(wb_path).convert('RGBA')
    return tile


def main():
    stick_img = draw_stick_icon()
    stick_raw = OUT_RAW / 'stick_icon.png'
    stick_img.save(stick_raw)

    wb_tile = make_workbench_icon()

    # 1. Update public/assets/ui/items.png (frame 19 = stick, frame 20 = workbench)
    items_path = OUT_UI / 'items.png'
    items_img = Image.open(items_path).convert('RGBA')
    cols = items_img.width // 32
    for frame_idx, icon_img in [(19, stick_img), (20, wb_tile)]:
        c = frame_idx % cols
        r = frame_idx // cols
        x0, y0 = c * 32, r * 32
        # Clear target cell first so alpha stays crisp
        for y in range(y0, y0 + 32):
            for x in range(x0, x0 + 32):
                items_img.putpixel((x, y), TRANSP)
        items_img.alpha_composite(icon_img, (x0, y0))
    items_img.save(items_path)

    # 2. Expand public/assets/tiles/tileset.png from 256x32 (8 tiles) to 288x32 (9 tiles, id 8 = workbench)
    tileset_path = OUT_TILES / 'tileset.png'
    old_ts = Image.open(tileset_path).convert('RGBA')
    new_w = max(old_ts.width, 9 * 32)
    new_ts = Image.new('RGBA', (new_w, 32), TRANSP)
    new_ts.alpha_composite(old_ts, (0, 0))
    # Clear frame 8 before compositing
    for y in range(32):
        for x in range(8 * 32, 9 * 32):
            new_ts.putpixel((x, y), TRANSP)
    new_ts.alpha_composite(wb_tile, (8 * 32, 0))
    new_ts.save(tileset_path)

    # 3. Copy guide book UI assets from raw to ui/
    for fname in ('guide_book_icon.png', 'guide_book_spread.png'):
        src = OUT_RAW / fname
        if src.exists():
            Image.open(src).convert('RGBA').save(OUT_UI / fname)

    # 4. Build combined preview sheet
    prev = Image.new('RGBA', (420, 180), (0x24, 0x20, 0x28, 255))
    d = ImageDraw.Draw(prev)
    d.text((16, 10), 'Stik (frame 19)', fill=PAPER)
    d.text((156, 10), 'Workbench (frame 20 / tile 8)', fill=PAPER)

    # Stick 1x & 3x
    d.rectangle([16, 32, 52, 68], fill=(0x3a, 0x3a, 0x50, 255))
    prev.alpha_composite(stick_img, (18, 34))
    prev.alpha_composite(stick_img.resize((96, 96), Image.NEAREST), (18, 76))

    # Workbench 1x & 3x
    d.rectangle([156, 32, 192, 68], fill=(0x3a, 0x3a, 0x50, 255))
    prev.alpha_composite(wb_tile, (158, 34))
    prev.alpha_composite(wb_tile.resize((96, 96), Image.NEAREST), (158, 76))

    # Guide book icon 1x & 3x
    icon_path = OUT_UI / 'guide_book_icon.png'
    if icon_path.exists():
        gb_icon = Image.open(icon_path).convert('RGBA')
        d.text((296, 10), 'Ikon Buku', fill=PAPER)
        d.rectangle([296, 32, 320, 56], fill=(0x3a, 0x3a, 0x50, 255))
        prev.alpha_composite(gb_icon, (298, 34))
        prev.alpha_composite(gb_icon.resize((60, 60), Image.NEAREST), (298, 76))

    prev_path = OUT_RAW / 'missing_assets_preview.png'
    prev.save(prev_path)
    print(f'Updated {items_path} ({items_img.size})')
    print(f'Updated {tileset_path} ({new_ts.size})')
    print(f'Saved {stick_raw}')
    print(f'Saved {prev_path}')


if __name__ == '__main__':
    main()

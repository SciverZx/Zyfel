from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT_RAW = ROOT / 'public' / 'assets' / 'raw'
OUT_RAW.mkdir(parents=True, exist_ok=True)

# Locked Zyfel palette.hex colors
OUTLINE = (0x1a, 0x14, 0x10, 255)   # 1a1410
WOOD_DK = (0x4a, 0x2e, 0x1c, 255)   # 4a2e1c
WOOD_MD = (0x7a, 0x4a, 0x2a, 255)   # 7a4a2a
WOOD_LT = (0xb0, 0x78, 0x40, 255)   # b07840
WOOD_HI = (0xd8, 0xb0, 0x70, 255)   # d8b070
PAPER   = (0xf4, 0xf0, 0xe0, 255)   # f4f0e0
IRON_DK = (0x3a, 0x3a, 0x50, 255)   # 3a3a50
IRON_MD = (0x6a, 0x6a, 0x80, 255)   # 6a6a80
IRON_HI = (0xa8, 0xa8, 0xb8, 255)   # a8a8b8
RED     = (0xd8, 0x48, 0x38, 255)   # d84838
ORANGE  = (0xf0, 0x88, 0x38, 255)   # f08838
GOLD    = (0xf8, 0xd0, 0x40, 255)   # f8d040
GREEN   = (0x4a, 0x9a, 0x3a, 255)   # 4a9a3a
TRANSP  = (0, 0, 0, 0)


def draw_book_icon():
    img = Image.new('RGBA', (20, 20), TRANSP)
    d = ImageDraw.Draw(img)
    # Outer leather cover
    d.rectangle([2, 2, 17, 17], fill=WOOD_MD, outline=OUTLINE)
    # Spine shadow on left
    d.rectangle([3, 3, 5, 16], fill=WOOD_DK)
    d.line([(6, 3), (6, 16)], fill=OUTLINE)
    # Top highlight
    d.line([(7, 3), (16, 3)], fill=WOOD_LT)
    # Bottom stacked pages peek
    d.rectangle([6, 15, 16, 16], fill=PAPER)
    d.line([(6, 15), (16, 15)], fill=WOOD_HI)
    # Gold emblem/clasp on cover
    d.rectangle([10, 7, 13, 10], fill=GOLD, outline=WOOD_DK)
    d.point((11, 8), fill=PAPER)
    # Right edge brass corners
    d.point((16, 3), fill=GOLD)
    d.point((16, 14), fill=GOLD)
    return img


def draw_open_book(w=504, h=276):
    img = Image.new('RGBA', (w, h), TRANSP)
    d = ImageDraw.Draw(img)

    # Outer dark outline + leather cover
    d.rectangle([0, 0, w - 1, h - 1], fill=OUTLINE)
    d.rectangle([2, 2, w - 3, h - 3], fill=WOOD_MD)
    # Bevel highlight top-left, shadow bottom-right
    d.line([(2, 2), (w - 3, 2)], fill=WOOD_LT)
    d.line([(2, 2), (2, h - 3)], fill=WOOD_LT)
    d.line([(2, h - 3), (w - 3, h - 3)], fill=WOOD_DK)
    d.line([(w - 3, 2), (w - 3, h - 3)], fill=WOOD_DK)

    # Gold corner brackets on cover
    for (cx, cy, dx, dy) in [
        (3, 3, 1, 1),
        (w - 4, 3, -1, 1),
        (3, h - 4, 1, -1),
        (w - 4, h - 4, -1, -1),
    ]:
        for i in range(10):
            d.point((cx + i * dx, cy), fill=GOLD)
            d.point((cx, cy + i * dy), fill=GOLD)
        d.rectangle([min(cx, cx + 3 * dx), min(cy, cy + 3 * dy),
                     max(cx, cx + 3 * dx), max(cy, cy + 3 * dy)], fill=WOOD_HI)

    # Page stack thickness under both pages
    px0, py0 = 12, 10
    px1, py1 = w - 13, h - 16
    mid = w // 2

    # Side/bottom stacked page edges
    for off, col in [(4, WOOD_DK), (3, WOOD_LT), (2, WOOD_HI), (1, PAPER)]:
        d.rectangle([px0 - off + 2, py0 + 2, px1 + off - 2, py1 + off], fill=col, outline=OUTLINE)

    # Main open paper sheets
    d.rectangle([px0, py0, px1, py1], fill=PAPER, outline=OUTLINE)

    # Subtle inner border / aged margin on left & right pages
    d.line([(px0 + 1, py0 + 1), (px1 - 1, py0 + 1)], fill=WOOD_HI)
    d.line([(px0 + 1, py1 - 1), (px1 - 1, py1 - 1)], fill=WOOD_HI)
    d.line([(px0 + 1, py0 + 1), (px0 + 1, py1 - 1)], fill=WOOD_HI)
    d.line([(px1 - 1, py0 + 1), (px1 - 1, py1 - 1)], fill=WOOD_HI)

    # Center spine crease gradient (folds inward)
    crease_cols = [
        (-8, WOOD_HI), (-7, WOOD_HI), (-6, WOOD_HI),
        (-5, WOOD_LT), (-4, WOOD_LT),
        (-3, WOOD_MD), (-2, WOOD_MD),
        (-1, WOOD_DK), (0, OUTLINE), (1, WOOD_DK),
        (2, WOOD_MD), (3, WOOD_MD),
        (4, WOOD_LT), (5, WOOD_LT),
        (6, WOOD_HI), (7, WOOD_HI), (8, WOOD_HI),
    ]
    for dx, col in crease_cols:
        d.line([(mid + dx, py0 + 1), (mid + dx, py1 - 1)], fill=col)

    # Bookmark ribbon peeking at top/bottom of center crease
    d.rectangle([mid - 3, 2, mid + 3, 14], fill=RED, outline=OUTLINE)
    d.rectangle([mid - 2, py1 - 1, mid + 2, h - 2], fill=RED, outline=OUTLINE)
    d.polygon([(mid - 2, h - 2), (mid, h - 6), (mid + 2, h - 2)], fill=WOOD_DK)

    return img


def load_item_icon(items_img, icon_frame, size=20):
    col = icon_frame % 8
    row = icon_frame // 8
    crop = items_img.crop((col * 32, row * 32, col * 32 + 32, row * 32 + 32))
    return crop.resize((size, size), Image.NEAREST)


def draw_recipe_card_preview(canvas, d, x, y, w, h, title, pattern, legend, out_item, items_img, status='ok'):
    # Card frame
    border = GREEN if status == 'ok' else (RED if status == 'missing' else ORANGE)
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=PAPER, outline=WOOD_LT)
    d.rectangle([x, y, x + 2, y + h - 1], fill=border)

    # Mini 3x3 pattern grid
    cell = 14
    gap = 1
    gx0 = x + 8
    gy0 = y + (h - (3 * cell + 2 * gap)) // 2
    for r in range(3):
        for c in range(3):
            cx = gx0 + c * (cell + gap)
            cy = gy0 + r * (cell + gap)
            ch = pattern[r][c] if r < len(pattern) and c < len(pattern[r]) else '.'
            cell_fill = WOOD_HI if ch == '.' else PAPER
            cell_out = WOOD_LT if ch == '.' else WOOD_DK
            if status == 'missing' and ch != '.':
                cell_out = RED
            d.rectangle([cx, cy, cx + cell - 1, cy + cell - 1], fill=cell_fill, outline=cell_out)
            if ch != '.' and ch in legend:
                frame = legend[ch]
                icon = load_item_icon(items_img, frame, size=12)
                canvas.alpha_composite(icon, (cx + 1, cy + 1))

    # Arrow
    ax = gx0 + 3 * cell + 2 * gap + 6
    ay = y + h // 2
    d.line([(ax, ay), (ax + 10, ay)], fill=WOOD_DK, width=2)
    d.line([(ax + 7, ay - 3), (ax + 10, ay)], fill=WOOD_DK, width=2)
    d.line([(ax + 7, ay + 3), (ax + 10, ay)], fill=WOOD_DK, width=2)

    # Output box
    ox = ax + 16
    oy = y + (h - 28) // 2
    d.rectangle([ox, oy, ox + 27, oy + 27], fill=WOOD_HI, outline=WOOD_DK)
    out_icon = load_item_icon(items_img, out_item[0], size=22)
    canvas.alpha_composite(out_icon, (ox + 3, oy + 3))
    if out_item[1] > 1:
        d.text((ox + 16, oy + 16), f'x{out_item[1]}', fill=OUTLINE)

    # Text info
    tx = ox + 34
    d.text((tx, y + 10), title, fill=OUTLINE)
    if status == 'ok':
        d.text((tx, y + 26), 'Siap diisi', fill=GREEN)
    elif status == 'missing':
        d.text((tx, y + 26), 'Bahan kurang', fill=RED)
    else:
        d.text((tx, y + 26), 'Butuh workbench', fill=ORANGE)


def main():
    book_icon = draw_book_icon()
    book_icon.save(OUT_RAW / 'guide_book_icon.png')

    book_spread = draw_open_book(504, 276)
    book_spread.save(OUT_RAW / 'guide_book_spread.png')

    # Composite preview canvas with icon + spread + sample recipes
    preview = Image.new('RGBA', (560, 340), (0x24, 0x20, 0x28, 255))
    d = ImageDraw.Draw(preview)

    # Top bar showing book icon 1x and 2x
    d.text((28, 12), 'Ikon Buku 1x / 2x:', fill=PAPER)
    preview.alpha_composite(book_icon, (148, 8))
    preview.alpha_composite(book_icon.resize((40, 40), Image.NEAREST), (176, 4))
    d.text((232, 12), 'Open Spread 504x276 (2 halaman, 6 resep/spread -> 2 spread)', fill=WOOD_HI)

    # Place open book
    bx, by = 28, 48
    preview.alpha_composite(book_spread, (bx, by))

    # Page titles
    d.text((bx + 26, by + 18), 'Panduan Resep', fill=WOOD_DK)
    d.text((bx + 268, by + 18), 'Hal 1 / 2', fill=WOOD_MD)

    items_img = Image.open(ROOT / 'public' / 'assets' / 'ui' / 'items.png').convert('RGBA')
    # Sample recipes using real iconFrame indices from src/data/items.js
    # wood:2, wood_block:4, copper_ore:3, stone:1, stick:19 (empty in png -> placeholder), workbench:20, pickaxe_copper:13, sword_copper:17
    samples_left = [
        ('Blok Kayu x2', ['W..', '...', '...'], {'W': 2}, (4, 2), 'ok'),
        ('Stik x4', ['P..', 'P..', '...'], {'P': 4}, (19, 4), 'ok'),
        ('Workbench', ['PP.', 'PP.', '...'], {'P': 4}, (20, 1), 'missing'),
    ]
    samples_right = [
        ('Pickaxe Tembaga', ['CCC', '.S.', '.S.'], {'C': 3, 'S': 19}, (13, 1), 'workbench'),
        ('Kapak', ['PP.', 'PS.', '.S.'], {'P': 4, 'S': 19}, (14, 1), 'workbench'),
        ('Pedang Tembaga', ['C..', 'C..', 'S..'], {'C': 3, 'S': 19}, (17, 1), 'workbench'),
    ]

    for i, (name, pat, leg, out_i, st) in enumerate(samples_left):
        draw_recipe_card_preview(preview, d, bx + 24, by + 38 + i * 64, 214, 58, name, pat, leg, out_i, items_img, st)
    for i, (name, pat, leg, out_i, st) in enumerate(samples_right):
        draw_recipe_card_preview(preview, d, bx + 266, by + 38 + i * 64, 214, 58, name, pat, leg, out_i, items_img, st)

    # Bottom page turn buttons
    d.rectangle([bx + 24, by + 234, bx + 92, by + 252], fill=WOOD_HI, outline=WOOD_DK)
    d.text((bx + 34, by + 238), '< Prev', fill=OUTLINE)
    d.rectangle([bx + 412, by + 234, bx + 480, by + 252], fill=WOOD_HI, outline=WOOD_DK)
    d.text((bx + 422, by + 238), 'Next >', fill=OUTLINE)

    out_path = OUT_RAW / 'guide_book_preview.png'
    preview.save(out_path)
    print(f'Saved {OUT_RAW / "guide_book_icon.png"}')
    print(f'Saved {OUT_RAW / "guide_book_spread.png"}')
    print(f'Saved {out_path}')


if __name__ == '__main__':
    main()

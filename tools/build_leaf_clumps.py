from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
TILESET_PATH = ROOT / "public" / "assets" / "tiles" / "tileset.png"
OUT_LARGE = ROOT / "public" / "assets" / "sprites" / "leaf_clump_large.png"
OUT_SMALL = ROOT / "public" / "assets" / "sprites" / "leaf_clump_small.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "leaf_clumps_preview.png"

# Strict palette.hex colors
OUTLINE = (0x1A, 0x14, 0x10, 255)
G_DARK = (0x2E, 0x5C, 0x2A, 255)
G_MID = (0x4A, 0x9A, 0x3A, 255)
G_LIGHT = (0xA0, 0xD8, 0x48, 255)
BG_SLATE = (0x3A, 0x3A, 0x50, 255)
BG_SKY = (0x58, 0xA8, 0xE8, 255)
G_GRASS = (0x4A, 0x9A, 0x3A, 255)
WOOD_DARK = (0x4A, 0x2E, 0x1C, 255)
WOOD_MID = (0x7A, 0x4A, 0x2A, 255)
WOOD_LIGHT = (0xB0, 0x78, 0x40, 255)
WHITE = (0xF4, 0xF0, 0xE0, 255)

# Frame sizes include 4px margin on every side so organic leaf tufts
# can protrude cleanly beyond the nominal 64x64 (2x2) and 32x32 (1x1) tile boxes.
LARGE_TILE_BOX = 64
LARGE_MARGIN = 4
LARGE_FRAME = LARGE_TILE_BOX + LARGE_MARGIN * 2  # 72x72

SMALL_TILE_BOX = 32
SMALL_MARGIN = 4
SMALL_FRAME = SMALL_TILE_BOX + SMALL_MARGIN * 2  # 40x40


def make_grid(size):
    return [[None for _ in range(size)] for _ in range(size)]


def fill_ellipse(mask, cx, cy, rx, ry):
    h = len(mask)
    w = len(mask[0])
    for y in range(max(0, int(cy - ry - 1)), min(h, int(cy + ry + 2))):
        for x in range(max(0, int(cx - rx - 1)), min(w, int(cx + rx + 2))):
            dx = (x - cx) / rx
            dy = (y - cy) / ry
            if dx * dx + dy * dy <= 1.0:
                mask[y][x] = 1


def build_clump(size, blobs, highlights, shadows, seed):
    mask = make_grid(size)
    for cx, cy, rx, ry in blobs:
        fill_ellipse(mask, cx, cy, rx, ry)

    # Organic leaf-tuft notches along the outer rim (never a flat box edge)
    for y in range(size):
        for x in range(size):
            if mask[y][x] != 1:
                continue
            edge = (
                x == 0 or x == size - 1 or y == 0 or y == size - 1
                or mask[y - 1][x] is None
                or mask[y + 1][x] is None
                or mask[y][x - 1] is None
                or mask[y][x + 1] is None
            )
            if edge:
                h = ((x * 37 + y * 59 + seed * 101) ^ (x * 13 - y * 23)) & 15
                if h in (0, 6):
                    mask[y][x] = None

    # Base mid green fill
    grid = make_grid(size)
    for y in range(size):
        for x in range(size):
            if mask[y][x] == 1:
                grid[y][x] = G_MID

    # Deep green shadows on bottom-right lobes & undersides
    for cx, cy, rx, ry in shadows:
        for y in range(size):
            for x in range(size):
                if mask[y][x] != 1:
                    continue
                dx = (x - cx) / rx
                dy = (y - cy) / ry
                d2 = dx * dx + dy * dy
                if d2 <= 1.0:
                    grid[y][x] = G_DARK

    # Sunlit yellow-green tufts on top-left facing clusters
    for cx, cy, rx, ry in highlights:
        for y in range(size):
            for x in range(size):
                if mask[y][x] != 1:
                    continue
                dx = (x - cx) / rx
                dy = (y - cy) / ry
                d2 = dx * dx + dy * dy
                if d2 <= 1.0:
                    h = (x * 19 + y * 31 + seed * 17) % 5
                    if d2 <= 0.65 or h in (0, 2):
                        grid[y][x] = G_LIGHT

    # Crisp interior leaf cluster arcs (dark creases + tiny sunlit specks)
    for y in range(2, size - 2):
        for x in range(2, size - 2):
            if mask[y][x] != 1:
                continue
            h = ((x * 73 + y * 139 + seed * 47) ^ (x * 29)) & 31
            # Slight inner leaf scalloping between light and dark areas
            if grid[y][x] == G_MID and h in (1, 11, 23):
                grid[y][x] = G_DARK
            elif grid[y][x] == G_MID and h in (4, 18) and y < size * 0.52:
                grid[y][x] = G_LIGHT
            elif grid[y][x] == G_DARK and h == 9 and x + y < size * 1.15:
                grid[y][x] = G_MID

    # Crisp 1px dark outline (#1a1410) around silhouette (keeps 1px padding inside frame)
    out = [row[:] for row in grid]
    for y in range(size):
        for x in range(size):
            if grid[y][x] is not None:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < size and 0 <= ny < size and grid[ny][nx] is not None:
                    out[y][x] = OUTLINE
                    break

    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    for y in range(size):
        for x in range(size):
            if out[y][x] is not None:
                px[x, y] = out[y][x]
    return img


def make_large_variants():
    # Nominal 2x2 tile box sits at [4..68, 4..68]; blobs intentionally bulge to 1..70
    variants = [
        # Variant 0: balanced round plump bush
        dict(
            blobs=[
                (36, 36, 26, 23),
                (22, 24, 17, 15),
                (50, 26, 16, 14),
                (17, 42, 14, 15),
                (55, 42, 14, 14),
                (28, 53, 18, 14),
                (45, 53, 16, 13),
                (36, 15, 16, 11),
            ],
            highlights=[
                (32, 14, 12, 6),
                (20, 22, 11, 7),
                (46, 21, 9, 5),
                (27, 34, 10, 6),
                (16, 38, 6, 5),
                (41, 32, 8, 5),
            ],
            shadows=[
                (36, 57, 22, 9),
                (54, 48, 13, 10),
                (21, 51, 13, 9),
                (48, 39, 10, 7),
            ],
            seed=11,
        ),
        # Variant 1: tall crown-heavy fluffy cluster
        dict(
            blobs=[
                (36, 34, 24, 24),
                (33, 16, 19, 13),
                (20, 28, 16, 15),
                (52, 29, 15, 14),
                (18, 46, 14, 14),
                (52, 47, 15, 14),
                (36, 54, 20, 13),
                (45, 18, 12, 10),
            ],
            highlights=[
                (31, 12, 13, 7),
                (19, 25, 10, 7),
                (44, 19, 8, 5),
                (30, 31, 11, 6),
                (17, 42, 6, 5),
            ],
            shadows=[
                (39, 58, 22, 9),
                (53, 50, 12, 11),
                (20, 54, 12, 8),
                (51, 37, 10, 7),
            ],
            seed=29,
        ),
        # Variant 2: wide sprawling layered cloud
        dict(
            blobs=[
                (36, 38, 28, 21),
                (15, 36, 12, 15),
                (57, 36, 12, 15),
                (24, 22, 16, 13),
                (48, 22, 16, 13),
                (36, 19, 15, 11),
                (25, 53, 17, 13),
                (48, 52, 17, 13),
            ],
            highlights=[
                (23, 19, 11, 6),
                (35, 16, 9, 5),
                (46, 20, 9, 5),
                (15, 31, 7, 5),
                (29, 34, 11, 6),
                (45, 33, 8, 5),
            ],
            shadows=[
                (36, 56, 26, 9),
                (57, 42, 11, 10),
                (17, 46, 11, 9),
                (51, 51, 13, 8),
            ],
            seed=43,
        ),
    ]
    return [build_clump(LARGE_FRAME, **v) for v in variants]


def make_small_variants():
    # Nominal 1x1 tile box sits at [4..36, 4..36]; blobs intentionally bulge to 1..38
    variants = [
        # Variant 0: plump round tuft
        dict(
            blobs=[
                (20, 20, 13, 12),
                (13, 15, 9, 8),
                (27, 16, 8, 8),
                (14, 26, 9, 8),
                (26, 26, 9, 8),
                (20, 10, 9, 6),
            ],
            highlights=[
                (17, 11, 7, 4),
                (12, 16, 5, 4),
                (23, 14, 4, 3),
            ],
            shadows=[
                (21, 29, 12, 5),
                (27, 25, 6, 6),
            ],
            seed=7,
        ),
        # Variant 1: wide side puff (great for canopy edges)
        dict(
            blobs=[
                (20, 21, 15, 11),
                (9, 21, 6, 8),
                (31, 21, 6, 8),
                (16, 13, 9, 7),
                (25, 14, 8, 7),
                (20, 28, 11, 6),
            ],
            highlights=[
                (15, 13, 6, 4),
                (9, 19, 4, 3),
                (23, 15, 5, 3),
            ],
            shadows=[
                (21, 29, 13, 5),
                (30, 23, 6, 5),
            ],
            seed=19,
        ),
        # Variant 2: bubbly asymmetrical cluster
        dict(
            blobs=[
                (19, 20, 13, 13),
                (28, 18, 8, 10),
                (11, 24, 7, 9),
                (18, 10, 9, 7),
                (24, 28, 10, 7),
            ],
            highlights=[
                (16, 10, 6, 4),
                (12, 19, 5, 4),
                (24, 15, 5, 3),
            ],
            shadows=[
                (23, 29, 11, 5),
                (29, 22, 6, 6),
            ],
            seed=37,
        ),
    ]
    return [build_clump(SMALL_FRAME, **v) for v in variants]


def save_sheet(frames, frame_size, out_path):
    sheet = Image.new("RGBA", (frame_size * len(frames), frame_size), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f, (i * frame_size, 0))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)
    return sheet


def build_preview(large_frames, small_frames):
    # Load real trunk tile (index 6) and grass tile (index 1) from tileset.png
    tileset = Image.open(TILESET_PATH).convert("RGBA")
    grass_tile = tileset.crop((32 * 1, 0, 32 * 2, 32))
    trunk_tile = tileset.crop((32 * 6, 0, 32 * 7, 32))

    # Build a 2x scale showcase canvas (palette colors only)
    W, H = 640, 380
    canvas = Image.new("RGBA", (W, H), BG_SLATE)
    draw = ImageDraw.Draw(canvas)

    # Top row: 3 large variations (72x72) with tile box dashed marker omitted (clean)
    # Drawn at 2x so every pixel cluster is crisp
    lx = 28
    for i, f in enumerate(large_frames):
        fx = lx + i * 116
        fy = 24
        # subtle 64x64 inner reference box at 1x? Draw at 1x with crisp frame
        box_x = fx + LARGE_MARGIN
        box_y = fy + LARGE_MARGIN
        draw.rectangle([box_x, box_y, box_x + 63, box_y + 63], outline=WOOD_LIGHT)
        canvas.alpha_composite(f, (fx, fy))

    # Middle-left row: 3 small variations (40x40) with 32x32 reference box
    sx = 28
    for i, f in enumerate(small_frames):
        fx = sx + i * 74
        fy = 128
        box_x = fx + SMALL_MARGIN
        box_y = fy + SMALL_MARGIN
        draw.rectangle([box_x, box_y, box_x + 31, box_y + 31], outline=WOOD_LIGHT)
        canvas.alpha_composite(f, (fx, fy))

    # Right side & bottom: assembled full tree preview on sky + grass strip (2x zoom crisp)
    tree_w, tree_h = 224, 288
    tree_bg = Image.new("RGBA", (tree_w, tree_h), BG_SKY)
    # Ground grass strip
    for gx in range(0, tree_w, 32):
        tree_bg.alpha_composite(grass_tile, (gx, tree_h - 32))

    # Trunk: 5 tiles tall centered at x = 96
    tx = 96
    for row in range(1, 6):
        tree_bg.alpha_composite(trunk_tile, (tx, tree_h - 32 - row * 32))

    # Assemble lush irregular canopy from large + small clumps overlapping naturally
    # Back/side small edge puffs first
    tree_bg.alpha_composite(small_frames[1], (34, 78))
    tree_bg.alpha_composite(small_frames[2], (148, 82))
    tree_bg.alpha_composite(small_frames[0], (48, 114))
    tree_bg.alpha_composite(small_frames[1], (138, 116))
    # Main large 64x64 clumps overlapping the crown
    tree_bg.alpha_composite(large_frames[2], (44, 62))
    tree_bg.alpha_composite(large_frames[0], (104, 62))
    tree_bg.alpha_composite(large_frames[1], (76, 30))
    # Front top/edge detail small clumps for organic silhouette
    tree_bg.alpha_composite(small_frames[0], (92, 16))
    tree_bg.alpha_composite(small_frames[2], (58, 48))

    # Place assembled tree on right side of preview
    canvas.alpha_composite(tree_bg, (392, 24))

    # Also a second slightly smaller tree on bottom-left (2-tile wide feel)
    tree2_w, tree2_h = 160, 176
    tree2 = Image.new("RGBA", (tree2_w, tree2_h), BG_SKY)
    for gx in range(0, tree2_w, 32):
        tree2.alpha_composite(grass_tile, (gx, tree2_h - 32))
    for row in range(1, 4):
        tree2.alpha_composite(trunk_tile, (64, tree2_h - 32 - row * 32))
    tree2.alpha_composite(small_frames[1], (20, 48))
    tree2.alpha_composite(small_frames[2], (96, 50))
    tree2.alpha_composite(large_frames[0], (44, 24))
    tree2.alpha_composite(small_frames[0], (60, 8))
    canvas.alpha_composite(tree2, (28, 186))

    # Place a 3rd variation showcase tree beside tree2
    tree3 = Image.new("RGBA", (tree2_w, tree2_h), BG_SKY)
    for gx in range(0, tree2_w, 32):
        tree3.alpha_composite(grass_tile, (gx, tree2_h - 32))
    for row in range(1, 4):
        tree3.alpha_composite(trunk_tile, (64, tree2_h - 32 - row * 32))
    tree3.alpha_composite(small_frames[0], (16, 46))
    tree3.alpha_composite(small_frames[1], (102, 46))
    tree3.alpha_composite(large_frames[2], (44, 28))
    tree3.alpha_composite(small_frames[2], (72, 10))
    canvas.alpha_composite(tree3, (206, 186))

    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT_PREVIEW)


def main():
    large = make_large_variants()
    small = make_small_variants()
    save_sheet(large, LARGE_FRAME, OUT_LARGE)
    save_sheet(small, SMALL_FRAME, OUT_SMALL)
    build_preview(large, small)
    print(f"Saved {OUT_LARGE} ({LARGE_FRAME * len(large)}x{LARGE_FRAME})")
    print(f"Saved {OUT_SMALL} ({SMALL_FRAME * len(small)}x{SMALL_FRAME})")
    print(f"Saved {OUT_PREVIEW}")


if __name__ == "__main__":
    main()

from pathlib import Path
import math
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEET = ROOT / "public" / "assets" / "sprites" / "tree_canopy.png"
OUT_PREVIEW = ROOT / "public" / "assets" / "raw" / "tree_canopy_preview.png"

SIZE = 64

# Strict palette.hex colors
OUTLINE = (0x1A, 0x14, 0x10, 255)
G_DARK = (0x2E, 0x5C, 0x2A, 255)
G_MID = (0x4A, 0x9A, 0x3A, 255)
G_LIGHT = (0xA0, 0xD8, 0x48, 255)
WOOD_DARK = (0x4A, 0x2E, 0x1C, 255)
WOOD_MID = (0x7A, 0x4A, 0x2A, 255)
BG_PREVIEW = (0x3A, 0x3A, 0x50, 255)


def make_grid(w, h):
    return [[None for _ in range(w)] for _ in range(h)]


def draw_blob(grid, cx, cy, rx, ry, val):
    h = len(grid)
    w = len(grid[0])
    for y in range(max(0, int(cy - ry - 1)), min(h, int(cy + ry + 2))):
        for x in range(max(0, int(cx - rx - 1)), min(w, int(cx + rx + 2))):
            dx = (x - cx) / rx
            dy = (y - cy) / ry
            if dx * dx + dy * dy <= 1.0:
                grid[y][x] = val


def build_canopy():
    # Shape mask of lush overlapping pixel foliage clusters
    mask = make_grid(SIZE, SIZE)

    # Outer lobes (wider near middle/bottom, rounded crown on top)
    blobs = [
        (32, 20, 16, 12),  # crown top
        (20, 26, 14, 11),  # upper left
        (44, 26, 14, 11),  # upper right
        (14, 38, 12, 11),  # mid far left
        (50, 38, 12, 11),  # mid far right
        (24, 37, 15, 13),  # mid left
        (40, 37, 15, 13),  # mid right
        (32, 34, 18, 14),  # center dense
        (20, 46, 13, 10),  # lower left
        (44, 46, 13, 10),  # lower right
        (32, 48, 16, 9),   # bottom center
    ]
    for cx, cy, rx, ry in blobs:
        draw_blob(mask, cx, cy, rx, ry, 1)

    # Subtle leafy notches around outer rim for organic pixel silhouette
    for y in range(SIZE):
        for x in range(SIZE):
            if mask[y][x] == 1:
                n = ((x * 37 + y * 17) ^ (x * 13 - y * 29)) & 15
                edge = (
                    x == 0 or x == SIZE - 1 or y == 0 or y == SIZE - 1
                    or mask[y - 1][x] is None
                    or mask[y + 1][x] is None
                    or mask[y][x - 1] is None
                    or mask[y][x + 1] is None
                )
                if edge and n in (0, 5, 11):
                    mask[y][x] = None

    # Fill layered pixel leaf shading (dark underbelly, mid body, bright sunlit leaf clusters)
    grid = make_grid(SIZE, SIZE)

    # Base mid green everywhere inside mask
    for y in range(SIZE):
        for x in range(SIZE):
            if mask[y][x] == 1:
                grid[y][x] = G_MID

    # Deep leaf cluster shadows (bottom + under-lobes)
    shadow_blobs = [
        (16, 48, 11, 8),
        (32, 51, 15, 7),
        (48, 48, 11, 8),
        (22, 42, 10, 6),
        (42, 42, 10, 6),
        (14, 40, 6, 7),
        (50, 40, 6, 7),
    ]
    for cx, cy, rx, ry in shadow_blobs:
        for y in range(SIZE):
            for x in range(SIZE):
                if mask[y][x] != 1:
                    continue
                dx = (x - cx) / rx
                dy = (y - cy) / ry
                if dx * dx + dy * dy <= 1.0:
                    grid[y][x] = G_DARK

    # Sunlit leaf highlights (top-left biased clusters like pixel art foliage)
    light_blobs = [
        (29, 15, 9, 5),
        (19, 22, 8, 5),
        (39, 21, 7, 4),
        (24, 30, 8, 5),
        (36, 28, 7, 4),
        (14, 33, 5, 4),
        (46, 32, 5, 4),
        (30, 41, 6, 3),
    ]
    for cx, cy, rx, ry in light_blobs:
        for y in range(SIZE):
            for x in range(SIZE):
                if mask[y][x] != 1:
                    continue
                dx = (x - cx) / rx
                dy = (y - cy) / ry
                d2 = dx * dx + dy * dy
                if d2 <= 1.0:
                    # Dithered pixel leaf tufts
                    hval = (x * 19 + y * 31) % 7
                    if d2 <= 0.62 or hval in (0, 2, 4):
                        grid[y][x] = G_LIGHT

    # Crisp interior leaf texture specks & subtle branch hint inside lower canopy
    for y in range(8, SIZE - 6):
        for x in range(4, SIZE - 4):
            if mask[y][x] != 1:
                continue
            hval = ((x * 73 + y * 139) ^ (x * 17)) & 31
            if grid[y][x] == G_MID and hval in (0, 7, 19):
                grid[y][x] = G_DARK
            elif grid[y][x] == G_MID and hval in (3, 14) and y < 38:
                grid[y][x] = G_LIGHT
            elif grid[y][x] == G_DARK and hval == 5 and y > 40 and x % 2 == 0:
                grid[y][x] = G_MID

    # Subtle dark twig peeking inside the bottom-center of foliage
    for y in range(51, 56):
        for x in range(30, 34):
            if mask[y][x] == 1:
                grid[y][x] = WOOD_DARK if x in (30, 33) else WOOD_MID

    # Crisp 1px dark outline strictly around silhouette
    out = [row[:] for row in grid]
    for y in range(SIZE):
        for x in range(SIZE):
            if grid[y][x] is not None:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < SIZE and 0 <= ny < SIZE and grid[ny][nx] is not None:
                    out[y][x] = OUTLINE
                    break

    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    px = img.load()
    for y in range(SIZE):
        for x in range(SIZE):
            if out[y][x] is not None:
                px[x, y] = out[y][x]

    OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT_SHEET)

    # Preview 4x on slate palette background
    scale = 4
    prev = Image.new("RGBA", (SIZE * scale + 32, SIZE * scale + 32), BG_PREVIEW)
    scaled = img.resize((SIZE * scale, SIZE * scale), Image.NEAREST)
    prev.alpha_composite(scaled, (16, 16))
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    prev.save(OUT_PREVIEW)
    print(f"Saved {OUT_SHEET} ({SIZE}x{SIZE}) and {OUT_PREVIEW}")


if __name__ == "__main__":
    build_canopy()

#!/usr/bin/env python3
"""Petakan setiap piksel PNG ke warna terdekat dari palette.hex sambil mempertahankan alpha.

Pemakaian:
  python tools/quantize_to_palette.py <input.png> <palette.hex> [output.png]
  (Jika output.png tidak diisi, menimpa input.png.)
"""
import sys
from pathlib import Path
from PIL import Image


def load_palette(path: Path) -> list[tuple[int, int, int]]:
    colors = []
    for token in path.read_text(encoding="utf-8").split():
        token = token.strip().lstrip("#")
        if len(token) == 6:
            colors.append((int(token[0:2], 16), int(token[2:4], 16), int(token[4:6], 16)))
    if not colors:
        raise ValueError(f"Palet kosong atau tidak valid: {path}")
    return colors


def nearest_color(rgb: tuple[int, int, int], palette: list[tuple[int, int, int]]) -> tuple[int, int, int]:
    r, g, b = rgb
    best = palette[0]
    best_dist = (r - best[0]) ** 2 + (g - best[1]) ** 2 + (b - best[2]) ** 2
    for c in palette[1:]:
        d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2
        if d < best_dist:
            best_dist = d
            best = c
    return best


def quantize_image(src: Path, pal_path: Path, dst: Path) -> None:
    palette = load_palette(pal_path)
    pal_set = set(palette)
    cache: dict[tuple[int, int, int], tuple[int, int, int]] = {}

    im = Image.open(src).convert("RGBA")
    w, h = im.size
    px = im.load()

    changed = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                px[x, y] = (0, 0, 0, 0)
                continue
            rgb = (r, g, b)
            if rgb in pal_set:
                continue
            mapped = cache.get(rgb)
            if mapped is None:
                mapped = nearest_color(rgb, palette)
                cache[rgb] = mapped
            px[x, y] = (mapped[0], mapped[1], mapped[2], a)
            changed += 1

    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "PNG")
    print(f"[OK] Quantized {src} -> {dst} ({w}x{h}, {changed} piksel dipetakan)")


def main() -> None:
    if len(sys.argv) < 3:
        print("Pakai: python tools/quantize_to_palette.py <input.png> <palette.hex> [output.png]")
        sys.exit(2)
    src = Path(sys.argv[1])
    pal = Path(sys.argv[2])
    dst = Path(sys.argv[3]) if len(sys.argv) >= 4 else src
    quantize_image(src, pal, dst)


if __name__ == "__main__":
    main()

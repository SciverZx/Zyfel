#!/usr/bin/env python3
"""Cek apakah PNG hanya memakai warna dari palet yang diizinkan.
Pakai: python tools/check_palette.py public/assets palette.hex
palette.hex = satu warna per baris, format RRGGBB (tanpa #).
"""
import sys
from pathlib import Path
from PIL import Image

def load_palette(path):
    return {tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
            for h in Path(path).read_text().split() if len(h) == 6}

def main():
    folder, pal_file = Path(sys.argv[1]), sys.argv[2]
    palette = load_palette(pal_file)
    bad = 0
    for png in folder.rglob('*.png'):
        im = Image.open(png).convert('RGBA')
        colors = {p[:3] for p in im.getdata() if p[3] > 0}
        extra = colors - palette
        if extra:
            bad += 1
            print(f'[X] {png}: {len(extra)} warna di luar palet')
        else:
            print(f'[OK] {png}')
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()

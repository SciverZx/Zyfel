#!/usr/bin/env python3
"""Potong spritesheet jadi frame terpisah (untuk cek visual) dan laporkan ukurannya.
Pakai: python tools/slice_spritesheet.py player.png 16 16 out_dir
"""
import sys
from pathlib import Path
from PIL import Image

def main():
    src, fw, fh, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), Path(sys.argv[4])
    out.mkdir(parents=True, exist_ok=True)
    im = Image.open(src).convert('RGBA')
    cols, rows = im.width // fw, im.height // fh
    if im.width % fw or im.height % fh:
        print(f'[!] Ukuran {im.width}x{im.height} tidak habis dibagi {fw}x{fh}')
    n = 0
    for r in range(rows):
        for c in range(cols):
            im.crop((c*fw, r*fh, (c+1)*fw, (r+1)*fh)).save(out / f'frame_{n:03d}.png')
            n += 1
    print(f'{n} frame ({cols} kolom x {rows} baris) -> {out}')

if __name__ == '__main__':
    main()

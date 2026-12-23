from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SPRITES = ROOT / "public" / "assets" / "sprites"

SEAM_LEFT = 6
SEAM_RIGHT = 25
BASE_MARGIN_X = 12
TOP_MARGIN_X = 16


def row_slice(img, x0, x1, y):
    return [img.getpixel((x, y)) for x in range(x0, x1 + 1)]


def main():
    mid = Image.open(SPRITES / "trunk_mid.png").convert("RGBA")
    base = Image.open(SPRITES / "trunk_base.png").convert("RGBA")
    top = Image.open(SPRITES / "trunk_top.png").convert("RGBA")

    assert mid.size == (96, 32), f"unexpected trunk_mid size: {mid.size}"
    assert base.size == (224, 36), f"unexpected trunk_base size: {base.size}"
    assert top.size == (64, 48), f"unexpected trunk_top size: {top.size}"

    ref = row_slice(mid.crop((0, 0, 32, 32)), 0, 31, 0)
    errors = []

    for i in range(3):
        f = mid.crop((i * 32, 0, (i + 1) * 32, 32))
        if row_slice(f, 0, 31, 0) != ref:
            errors.append(f"trunk_mid[{i}] top row mismatch")
        if row_slice(f, 0, 31, 31) != ref:
            errors.append(f"trunk_mid[{i}] bottom row mismatch")
        for y in range(32):
            if f.getpixel((SEAM_LEFT - 1, y))[3] != 0:
                errors.append(f"trunk_mid[{i}] extra left wall pixel at y={y}")

    if row_slice(top, TOP_MARGIN_X, TOP_MARGIN_X + 31, 47) != ref:
        errors.append("trunk_top bottom seam row mismatch")
    for y in range(32, 48):
        if top.getpixel((TOP_MARGIN_X + SEAM_LEFT - 1, y))[3] != 0:
            errors.append(f"trunk_top extra left wall pixel at y={y}")
        if top.getpixel((TOP_MARGIN_X + SEAM_RIGHT + 1, y))[3] != 0:
            errors.append(f"trunk_top extra right wall pixel at y={y}")

    for i in range(4):
        f = base.crop((i * 56, 0, (i + 1) * 56, 36))
        if row_slice(f, BASE_MARGIN_X, BASE_MARGIN_X + 31, 0) != ref:
            errors.append(f"trunk_base[{i}] top seam row mismatch")
        for y in range(0, 13):
            if f.getpixel((BASE_MARGIN_X + SEAM_LEFT - 1, y))[3] != 0:
                errors.append(f"trunk_base[{i}] extra left wall pixel at y={y}")
            if f.getpixel((BASE_MARGIN_X + SEAM_RIGHT + 1, y))[3] != 0:
                errors.append(f"trunk_base[{i}] extra right wall pixel at y={y}")

    if errors:
        print("SEAM CHECK FAILED:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)

    print("OK: all trunk_mid[0..2], trunk_top, and trunk_base[0..3] seams match pixel-for-pixel!")


if __name__ == "__main__":
    main()

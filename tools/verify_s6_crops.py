from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
frames_dir = root / "public/assets/raw/crops_frames"
tileset = Image.open(root / "public/assets/tiles/tileset.png").convert("RGBA")
dirt_tile = tileset.crop((0 * 32, 0, 1 * 32, 32))
grass_tile = tileset.crop((1 * 32, 0, 2 * 32, 32))
farmland_tile = tileset.crop((5 * 32, 0, 6 * 32, 32))

brown_set = {
    (0x4a, 0x2e, 0x1c),
    (0x7a, 0x4a, 0x2a),
    (0xb0, 0x78, 0x40),
    (0xd8, 0xb0, 0x70),
}
frames = []
names = [
    "carrot_1", "carrot_2", "carrot_3", "carrot_4",
    "pumpkin_1", "pumpkin_2", "pumpkin_3", "pumpkin_4",
]
metrics = []

print("| Frame | Nama | x min..maks | y min..maks | Tinggi | Baris bawah | Tengah X | Tepi (K/Ka/A) | Piksel opak | Cokelat 3 baris bawah |")
print("|---|---|---|---|---|---|---|---|---|---|")
for i in range(8):
    fp = frames_dir / f"frame_{i:03d}.png"
    im = Image.open(fp).convert("RGBA")
    frames.append(im)
    px = im.load()
    xs, ys = [], []
    brown_bottom = 0
    for y in range(32):
        for x in range(32):
            r, g, b, a = px[x, y]
            if a > 0:
                xs.append(x)
                ys.append(y)
                if y >= 29 and (r, g, b) in brown_set:
                    brown_bottom += 1
    xmin, xmax = min(xs), max(xs)
    ymin, ymax = min(ys), max(ys)
    h = ymax - ymin + 1
    cx = (xmin + xmax) / 2
    left_e = "Y" if xmin == 0 else "-"
    right_e = "Y" if xmax == 31 else "-"
    top_e = "Y" if ymin == 0 else "-"
    edges = f"{left_e}/{right_e}/{top_e}"
    area = len(xs)
    metrics.append((i, names[i], xmin, xmax, ymin, ymax, h, cx, area, brown_bottom))
    print(f"| {i} | {names[i]} | {xmin}..{xmax} | {ymin}..{ymax} | {h} | {ymax} | {cx:.1f} | {edges} | {area} | {brown_bottom} |")

for label, idxs in [("Wortel", [0, 1, 2, 3]), ("Labu", [4, 5, 6, 7])]:
    hs = [metrics[i][6] for i in idxs]
    ars = [metrics[i][8] for i in idxs]
    cxs = [metrics[i][7] for i in idxs]
    h_ok = all(hs[k] < hs[k + 1] for k in range(3))
    a_ok = all(ars[k] < ars[k + 1] for k in range(3))
    print(f"CHECK_A {label}: heights={hs} strict_inc={h_ok}, areas={ars} strict_inc={a_ok}")
    print(f"CHECK_C {label}: max_cx_diff={max(cxs) - min(cxs):.1f} px (vals={cxs})")

b_warns = [(m[0], m[5]) for m in metrics if abs(m[5] - 31) > 1]
print(f"CHECK_B bottom_row_warnings: {b_warns}")

d_warns = [(m[0], m[9]) for m in metrics if m[9] > 10]
print(f"CHECK_D brown_gt_10_warnings: {d_warns}")

# Preview 4x nearest-neighbor, #1a1c2c sky
sky = (0x1a, 0x1c, 0x2c, 255)
col_w = 96  # dirt + farmland + dirt
row_h = 64  # plant + ground
cols = 8
canvas = Image.new("RGBA", (col_w * cols, row_h * 2 + 16), sky)

for i in range(8):
    x0 = i * col_w
    canvas.paste(dirt_tile, (x0, 32), dirt_tile)
    canvas.paste(farmland_tile, (x0 + 32, 32), farmland_tile)
    canvas.paste(dirt_tile, (x0 + 64, 32), dirt_tile)
    canvas.paste(frames[i], (x0 + 32, 0), frames[i])

y2 = row_h + 16
for slot_idx, frame_idx in enumerate([3, 7]):
    x0 = (slot_idx * 3 + 1) * col_w
    canvas.paste(grass_tile, (x0, y2 + 32), grass_tile)
    canvas.paste(grass_tile, (x0 + 32, y2 + 32), grass_tile)
    canvas.paste(grass_tile, (x0 + 64, y2 + 32), grass_tile)
    canvas.paste(frames[frame_idx], (x0 + 32, y2), frames[frame_idx])

preview = canvas.resize((canvas.width * 4, canvas.height * 4), Image.NEAREST)
out_prev = root / "public/assets/raw/crops_preview.png"
preview.save(out_prev, "PNG")
print(f"SAVED_PREVIEW: {out_prev} ({preview.size[0]}x{preview.size[1]})")

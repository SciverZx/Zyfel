# ASSET TASKS - Zyfel
Setiap aset dikerjakan sebagai task sendiri. Acuan: docs/ASSET_RULES.md dan indeks di public/assets/ASSETS.md.
Alur per aset: brief -> generate/gambar -> proses (script) -> cek palet -> masukkan ke public/assets -> update ASSETS.md -> ganti placeholder di game.

Status: TODO / DOING / REVIEW / DONE

| ID | Aset | Spesifikasi | Prioritas | Status |
|---|---|---|---|---|
| S0 | Kunci gaya & palet | lengkapi palette.hex (<=32 warna), 1 gambar acuan gaya | 1 | TODO |
| S1 | tileset dunia | tiles/tileset.png, 32x32, 8 tile awal (urutan di ASSETS.md), seamless | 1 | TODO |
| S2 | player | sprites/player.png, 32x64, 15 frame (idle 2, jalan 6, lompat, jatuh, serang 4, terluka) | 1 | TODO |
| S2b | player jongkok & crawl | sprites/player_crouch.png, frame 32x64 (gambar hanya mengisi 32 piksel bawah frame), 8 frame: jongkok diam 0-1, crawl 2-7 | 2 | DONE |
| S3 | ikon item | ui/items.png, 32x32, 20 ikon (urutan di ASSETS.md) | 1 | TODO |
| S4 | slime | sprites/slime.png, 32x32, 4 frame | 2 | DONE |
| S5 | cave bat | sprites/cave_bat.png, 32x32, 4 frame | 2 | DONE |
| S6 | tanaman | sprites/crops.png, 32x32, 8 frame (wortel 4 tahap, labu 4 tahap) | 2 | DONE |
| S7 | pedagang | sprites/merchant.png, 32x64, 2 frame idle | 2 | TODO |
| S8 | panel UI | ui/panel.png, 9-slice, border 12px (ukuran 48x48) | 3 | TODO |
| S9 | slot UI | ui/slot.png, 40x40 (normal) + 40x40 (aktif) = 80x40 | 3 | TODO |
| S10 | ikon HUD | ui/hud_icons.png, 16x16: hati, koin | 3 | TODO |
| S11 | logo title | ui/logo.png, tulisan "Zyfel", maks 256x96 | 4 | TODO |
| S12 | font pixel | pilih font OFL/CC0, catat nama & lisensi | 3 | TODO |
| S13 | SFX | audio/: gali, tebang, pasang, lompat, kena_damage, musuh_mati, panen, koin, klik | 4 | TODO |

Prioritas 1 = dibutuhkan agar dunia dan player terlihat layak. Sisanya bisa menyusul sambil gameplay jalan dengan placeholder.

## Template brief aset (salin per aset)
- Nama & ID:
- Fungsi di game:
- Ukuran frame / jumlah frame:
- Deskripsi visual (warna dominan dari palet, ciri khas):
- Referensi:
- Catatan animasi:

## Catatan alur pembuatan
- Pembuat aset (model gambar / tool / manual) HANYA menerima: ASSET_RULES.md + brief aset. Jangan beri konteks kode.
- Hasil generate sering tidak pas ukuran/palet/seamless. Rapikan dengan script (tools/) atau editor pixel (Aseprite, LibreSprite, Piskel).
- Aset lolos hanya jika semua checklist di ASSET_RULES.md terpenuhi.

## Catatan Aset
- **S4 (slime)**: saran hitbox dari rata-rata frame idle (0 dan 1): `SLIME_BODY_W = 27`, `SLIME_BODY_H = 17`, `SLIME_BODY_OFFSET_X = 2`, `SLIME_BODY_OFFSET_Y = 15`.
- **S5 (cave bat)**: bounding box badan rata-rata (kolom `x 12..19`, tanpa sayap) adalah `8×15` (`offX = 12`, `offY = 8`). Saran hitbox sedikit diperkecil agar terasa adil bagi pemain (ujung telinga/outline tidak memicu damage): `BAT_BODY_W = 8`, `BAT_BODY_H = 13`, `BAT_BODY_OFFSET_X = 12`, `BAT_BODY_OFFSET_Y = 9`.

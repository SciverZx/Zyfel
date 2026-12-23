# Aturan Desain Aset - Zyfel (kunci SEBELUM membuat aset)
Aturan ini harus dipatuhi semua aset, siapa pun (model, manusia, tool) yang membuatnya.

## Teknis
- Format: PNG, transparan (alpha) untuk sprite. Tanpa anti-aliasing, tanpa blur.
- **Tile: 32x32.** Player: **32x64** (1x2 tile). Musuh kecil dan NPC kecil: 32x32. NPC manusia: 32x64. Ikon item: 32x32.
- Ikon HUD kecil (hati, koin) boleh 16x16 (setengah tile).
- Spritesheet: frame berurutan kiri ke kanan, atas ke bawah, tanpa spasi/padding antar frame.
- Ukuran sheet harus kelipatan ukuran frame.
- Tile **harus bisa disambung (seamless)**: sisi kiri-kanan dan atas-bawah tidak membuat garis jahitan saat dijejer.
- Tileset: grid rapat dulu. Jika muncul garis tipis antar tile saat kamera bergerak, tambahkan extrusion (tile-extruder) pada tahap optimasi.
- Penamaan: huruf kecil, snake_case, contoh `player.png`, `tileset.png`, `items.png`.
- Folder: sprites/ tiles/ ui/ audio/. File mentah/hasil generate taruh di raw/ (tidak di-commit).
- Susunan indeks tile dan item dikunci di `public/assets/ASSETS.md`. Jangan ubah urutan tanpa mengubah data di kode.

## Visual
- Palet: maksimal 16 warna, simpan di `palette.hex` (satu warna per baris, RRGGBB). Palet dikunci (tema Zyfel: tanah/kayu/batu/rumput/tembaga/UI); jangan tambah warna di luar palet.
- Peran warna (panduan): gelap hangat = outline/shadow; ramp coklat = tanah/kayu/kulit; ramp hijau = rumput/daun/slime; ramp abu-biru = batu/wall/metal; merah/oranye/kuning/biru/putih hangat = HP/tembaga/koin/langit/UI.
- Outline: 1px warna gelap dari palet (bukan hitam murni), konsisten untuk semua sprite dan item. Tile dunia tanpa outline (supaya menyambung).
- Arah cahaya: dari kiri atas. Bayangan jatuh ke kanan bawah.
- Shading: 3-4 nada per material. Hindari dithering berlebihan.
- Gaya: kartun pixel cerah dan berwarna (dekat Terraria/Growtopia), bukan realistis.
- Pivot sprite: kaki di baris terbawah, tengah horizontal. Posisi kaki sama di semua frame animasi.
- Siluet harus terbaca jelas pada ukuran asli (layar 640x360, bukan zoom).
- **Wajib cek referensi yang sudah ada:** Sebelum membuat aset item/tile baru, periksa style, siluet, bounding box, dan preview aset yang sudah ada (`tileset.png`, `items.png`, dan `public/assets/raw/`). Untuk varian item/blok (`golden_carrot`, `*_block`, `*_ore`), turunkan langsung dari sprite referensi (recolor/overlay di atas `carrot`, `stone`, `wood_block`, atau `copper_ore`) dan tampilkan berdampingan di preview.

## Animasi
| Entitas | Animasi | Frame | FPS |
|---|---|---|---|
| Player | idle | 2 | 4 |
| Player | jalan | 6 | 10 |
| Player | lompat / jatuh | 1 / 1 | - |
| Player | serang (ayun) | 4 | 12 |
| Player | terluka | 1 | - |
| Slime | idle + lompat | 4 | 8 |
| Cave Bat | terbang | 4 | 10 |
| Pedagang | idle | 2 | 3 |
| Tanaman | tahap tumbuh | 4 per jenis | - |

Item di tangan: ikon item 32x32 diputar lewat kode saat menyerang/menggali. Tidak ada frame khusus per alat.

## UI
- Panel: 9-slice, border 12px.
- Slot hotbar/inventory: 40x40 (ikon item 32x32 + border 4px).
- Font: pixel font berlisensi bebas (OFL/CC0), ukuran kelipatan 8. Kandidat: `Press Start 2P` (OFL) atau `m5x7` (CC0). Cek lisensi sebelum dipakai.
- Kontras teks terhadap latar harus jelas.

## Cek kualitas (checklist tiap aset)
- [ ] Ukuran sesuai aturan
- [ ] Hanya warna dari palet (`python tools/check_palette.py public/assets palette.hex`)
- [ ] Tile seamless (dijejer 3x3 tidak ada jahitan)
- [ ] Nama file benar, tercatat di public/assets/ASSETS.md dengan indeks yang benar
- [ ] Terlihat jelas dalam ukuran asli
- [ ] Konsisten gaya dengan aset lain

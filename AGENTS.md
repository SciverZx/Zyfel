# AGENTS.md - Aturan Proyek (Zyfel)

## Gambaran
Zyfel: game pixel art 2D side-view (sandbox action RPG + farming + ekonomi) berbasis web.
Engine: Phaser 3 (JavaScript ES modules), bundler: Vite.
Resolusi internal 640x360, tile 32x32, player 32x64, `pixelArt: true` (tanpa anti-aliasing).
Semua ukuran dan angka dasar ada di `src/config.js`.

## Wajib dibaca sebelum bekerja
1. `docs/GDD.md` - apa yang dibuat dan apa yang TIDAK dibuat
2. `docs/TASKS.md` - ambil task berstatus TODO paling atas
3. `public/assets/ASSETS.md` - daftar aset, key, dan indeks tile/item
4. `docs/ASSET_RULES.md` - hanya jika menyentuh aset

## Aturan kerja
- Kerjakan SATU task per sesi/commit. Jangan menyentuh task lain.
- Setelah selesai: ubah status task di `docs/TASKS.md` (TODO -> DONE), jalankan `npm run build` dan `npm test`.
- Jangan menambah dependency baru tanpa izin. Jangan memindahkan struktur folder.
- Jangan membuat fitur di luar GDD (cek bagian "TIDAK dibuat"). Jika ragu, tanya.
- Angka gameplay (speed, damage, harga, waktu tumbuh) taruh di `src/config.js` atau `src/data/`, jangan hardcode di scene.
- Definisi item, tile, resep, tanaman, dan musuh = data di `src/data/` (bukan tersebar di kode).
- Logika murni (inventory, crafting, harga pasar, damage, pertumbuhan tanaman) tulis TERPISAH dari Phaser di `src/logic/` supaya bisa dites tanpa browser.
- Dunia adalah grid tile 256x128 dalam tilemap dinamis (layer foreground + layer wall latar). Render hanya area kamera; data dunia tetap di memori. Jangan membuat satu GameObject per tile (berat).
- Aset belum ada? Pakai placeholder (kotak warna), jangan membuat gambar sendiri.
- Sebelum membuat aset item atau tile baru, wajib memeriksa style, siluet, bounding box, dan preview aset yang sudah ada (`public/assets/tiles/tileset.png`, `public/assets/ui/items.png`, dan `public/assets/raw/`). Untuk varian dari item/blok yang sudah ada (mis. `golden_carrot`, `*_block`, `*_ore`), wajib menurunkan langsung dari sprite referensi yang sudah ada (recolor/overlay pada `carrot`, `stone`, `wood_block`, atau `copper_ore`) agar visualnya konsisten.
- Bug ditemukan tapi bukan bagian task: catat di `docs/BUGS.md`, jangan diperbaiki diam-diam.
- Sebelum memanggil metode atau properti pada objek dari file lain (mis. Enemy, Player, scene), buka file definisinya dan pastikan namanya ada; jangan menebak nama API. Setiap entitas baru harus ikut diuji di test siklus hidup di `tests/smoke.spec.js`.

## Struktur kode yang dituju
```
src/config.js        angka dasar
src/data/            items.js, tiles.js, recipes.js, crops.js, enemies.js
src/logic/           inventory.js, crafting.js, market.js, combat.js, farming.js, worldgen.js
src/scenes/          Boot, Title, Game, UI (HUD & panel), GameOver, Win
src/entities/        Player, Slime, CaveBat, Merchant
```

## Perintah
- `npm run dev` jalankan game
- `npm run build` build produksi (harus lolos sebelum commit)
- `npm run lint` cek nama tak terdefinisi (`no-undef`) dengan ESLint
- `npm test` smoke test
- `python tools/check_palette.py public/assets palette.hex` cek palet aset

## Definisi selesai (Definition of Done)
Build lolos, lint lolos, smoke test lolos, tidak ada error di console, task di-update, commit dengan pesan jelas.

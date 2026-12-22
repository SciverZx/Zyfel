# Editor Kalibrasi Hand Anchors (C6b)

Editor ini dipakai untuk menyetel posisi titik genggam (`x`, `y`), sudut tambahan (`angle`), dan status sembunyi (`hidden`) item di tangan untuk tiap frame sprite `player` dan `player_crouch`.

## Membuka Editor
1. Jalankan server dev: `npm run dev`
2. Buka di browser: `http://localhost:5173/?anchors`

## Kontrol
- **Kiri / Kanan**: pindah ke frame sebelumnya / berikutnya
- **Tab**: ganti sheet (`player` / `player_crouch`)
- **W / A / S / D**: geser anchor 1 piksel (atas / kiri / bawah / kanan)
- **Q / E**: putar sudut item `-5` / `+5` derajat
- **[ / ]**: ganti item pratinjau (`pickaxe_wood`, `pickaxe_copper`, `axe`, `hoe`, `sword_wood`, `sword_copper`, `dirt`, `wood`)
- **F**: balik arah hadap karakter (kanan / kiri)
- **H**: gilir mode frame aktif: **tampil** -> **swingOnly** (muncul hanya saat ayun/poke) -> **hidden** (selalu tersembunyi) -> **tampil**
- **P**: salin anchor (termasuk mode) dari frame sebelumnya
- **Spasi**: putar / hentikan pratinjau animasi (`player`: `attack`, `player_crouch`: `crouch_idle` atau `crawl`)
- **T**: (khusus sheet `player_crouch`) ganti animasi pratinjau antara `crouch_idle` dan `crawl`
- **Y**: (khusus sheet `player_crouch`) nyalakan / matikan pratinjau ayunan jongkok (`getCrouchSwingTransform`)
- **R**: reset draft ke isi `src/data/handAnchors.json`
- **S**: unduh `handAnchors.json`

Perubahan otomatis tersimpan sebagai draft di `localStorage` dengan key `zyfel_anchor_draft`. Untuk menguji draft langsung saat bermain game utama, set `DEBUG_USE_ANCHOR_DRAFT = true` sementara di `src/config.js`.

## Menyimpan ke Proyek
1. Tekan **S** di editor untuk mengunduh `handAnchors.json`.
2. Pindahkan file hasil unduhan tersebut ke `src/data/handAnchors.json` (timpa file lama).
3. Pastikan `DEBUG_USE_ANCHOR_DRAFT` dikembalikan ke `false` sebelum commit.

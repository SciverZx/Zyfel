# TASKS - Zyfel
Status: TODO / DOING / DONE. Satu task = satu commit (maks sekitar 1 jam kerja).
Acuan: docs/GDD.md. Logika murni ditulis di src/logic/ dan dites; scene hanya menyambungkan.

## Catatan urutan (dependency)
- C1 (model inventory) dan C2 (hotbar) sebelum B6/B7; C6 (item di tangan) sebelum B6.
- Tebang pohon (D5) sebelum C4/C5 (crafting alat pertama) - kayu adalah bahan dasar.
- Sumber bibit (B10 atau F2) sebelum D2.
- A4 (GameOver) sebelum E6; scene Win (F5) sebelum pembelian Zyfel Core (F6).
- Task > 1 jam (pecah jadi sub-task saat mulai): B2, B3, B6, C3, C5, E2, E5, F4, G3, H1-H3, I3.

## Fase A - Fondasi
- [DONE] A1. Proyek Phaser + Vite jalan, placeholder side-view (gerak + lompat)
- [DONE] A2. Struktur folder src/data, src/logic, src/entities + file data kosong (items, tiles, recipes, crops, enemies)
- [DONE] A3. Scene Title (judul + "tekan Enter") -> Game
- [DONE] A4. Scene GameOver (tombol respawn) - baru kerangka, dipanggil manual

## Fase B - Dunia & gerak
- [DONE] B1. Gerak player halus (akselerasi, body 28x64, lompat, cegah nyangkut di sudut)
- [DONE] B1b. Animasi player (idle 0-1, jalan 2-7, lompat 8, jatuh 9, flipX)
- [DONE] B1c. Perbaiki hitbox player (body 16x64, offset saat flipX, flag DEBUG_PHYSICS)
- [DONE] B1d. Perbaiki ghosting/jitter gerakan (fixedStep: false, roundPixels, pisah visual drop dari body fisika)
- [DONE] B1e. Perbaiki hitbox vertikal dan animasi lompat saat terhalang
- [DONE] B1f. Jongkok dan crawl (tahan S di tanah = jongkok; gerak = crawl ~45%; hitbox maks 28 px agar muat lorong 1 tile; berdiri hanya jika ruang di atas kosong; butuh aset S2b)
- [DONE] B1g. Fall damage (aman sampai 6 tile, lalu 8 HP/tile berikutnya, daun mereset, penyebab GameOver "jatuh", reset saat respawn)
- [DONE] B1h. Wall slide (kecepatan turun 20% maks, cek fall damage saat pegangan, reset saat merosot, pose bergantung satu tangan 2 frame, partikel debu & SFX gesek)
- [DONE] B2. Tilemap dinamis 256x128 (array data di memori, render hanya area kamera + margin) + collision + cek FPS
- [DONE] B5. Kamera mengikuti player, dibatasi tepi dunia
- [DONE] B3a. Generator dunia permukaan (src/logic/worldgen.js): heightmap bukit landai, rumput/tanah/batu, seed + test
- [DONE] B3b. Generator dunia gua
- [DONE] B3c. Generator dunia bijih tembaga
- [DONE] B4. Pohon di generator (batang + daun sebagai tile)
- [DONE] B6. Gali tile (mouse): bidik kursor, tahan klik kiri, progres kerusakan, tile hilang, tier alat membatasi (kayu < batu < tembaga)
- [DONE] B7. Pasang blok (klik kanan pada tile di bawah kursor): jangkauan 3 tile, sorotan tile target, tidak boleh menimpa player
- [DONE] B8. Drop item dari tile (item jatuh, bisa diambil dengan mendekat)
- [DONE] B9. Layer wall latar ala Terraria (layer kedua, lebih gelap, tidak digali)
- [DONE] B10. Drop bibit dari rumput liar (rarity per lokasi: wortel umum di permukaan, labu langka di area batu/gua)

## Fase C - Inventory & crafting
- [DONE] C1. Model inventory (src/logic/inventory.js): stack, tambah/kurang, hotbar 9 + 27 slot + test
- [DONE] C2. HUD hotbar (pilih 1-9 / scroll mouse, slot aktif disorot)
- [DONE] C3. Panel inventory (Tab/I): lihat dan pindah item
- [DONE] C3b. Perbaiki crash UIScene saat masuk game
- [DONE] C4. Crafting (src/logic/crafting.js): resep dari data + test
- [DONE] C5. Panel crafting: daftar resep, tombol buat, cek bahan
- [DONE] D5. Tebang pohon dengan kapak (lebih cepat) -> kayu
- [DONE] C6. Item di tangan: ikon alat diputar saat J (animasi ayun lewat kode)
- [DONE] C6b. Item menempel di tangan + ayunan lewat animasi lengan
- [DONE] C6d. Animasi item mengambang saat diam
- [DONE] C6c. SFX sintetis (Web Audio)
- [DONE] C6e. Ayunan dan item terlihat saat jongkok dan crawl
- [DONE] C7. Animasi player (idle, jalan, lompat/jatuh, serang, terluka) dari frame spritesheet
- [DONE] C8. Data & logika crafting grid 2×2/3×3 (pola berbentuk, cermin kiri/kanan, stik & workbench, konsumsi atomik)
- [DONE] C9. UI crafting grid 2×2 + kotak hasil di inventory (komponen reusable `CraftingGridView` untuk 3×3, hapus UI & kode crafting lama)
- [DONE] C10. Workbench (tile `id: 8`, pixel art `palette.hex`, ikon `stick` & `workbench`, klik kanan buka grid 3×3, auto-tutup aman, warna minimap)
- [DONE] C11. Guide Book (tampilan buku 2 halaman `palette.hex`, tombol balik halaman animasi, isi otomatis resep ke grid, tanda bahan kurang/"butuh workbench", prioritas Esc)
- [DONE] C12. Shortcut inventory & crafting ala Minecraft (Shift+klik hasil/item/resep, hover+1-9, drag bagi rata/taruh 1, klik ganda, Q/Shift+Q/klik luar buang, halaman shortcut Guide Book)
- [DONE] C13. Furnace (tile `id: 9`, aset pixel art `palette.hex`, resep 3×3, peleburan & masak berbasis waktu, UI `FurnacePanel`, isi tidak hilang saat dibongkar, warna minimap, serialisasi) + `src/logic/furnace.js` & `tests/furnace.spec.js`

## Fase D - Farming
- [DONE] D1. Cangkul: tanah -> lahan olahan
- [DONE] D2. Tanam bibit di lahan (wortel, labu)
- [DONE] D3. Pertumbuhan berbasis waktu (src/logic/farming.js, pakai timestamp, bukan per frame) + test
- [DONE] D4. Panen (tanaman matang -> item, lahan kembali kosong)

## Fase E - Combat
- [DONE] E1. Logika HP & damage (src/logic/combat.js) + test
- [DONE] E2. Serangan melee (klik kiri dengan pedang mengarah ke posisi kursor, player menghadap kursor): hitbox di depan, cooldown, knockback
- [DONE] E2b. Komitmen ayunan: satu klik menghasilkan satu ayunan penuh
- [DONE] E3. Slime: lompat mendekati player, damage saat bersentuhan
- [DONE] E3b. Perbaiki ReferenceError WORLD_H dan tambah pengaman nama tak terdefinisi
- [DONE] E3c. Perbaiki enemy.isAlive dan uji siklus hidup musuh
- [DONE] E4. Cave Bat: terbang mengejar jika dekat
- [DONE] E5. Spawner musuh (batas jumlah, jauh dari player, sesuai zona) + drop loot
- [DONE] E6. Player mati -> GameOver -> respawn (koin -20%)
- [DONE] E7. HUD HP (bar nyawa) + update saat kena damage/heal

## Fase F - Ekonomi
- [DONE] F1. Sistem koin (inventory + HUD)
- [DONE] F2. NPC Pedagang: berdiri di dunia, interaksi tombol F
- [DONE] F3. Logika pasar (src/logic/market.js): harga dasar, pengali 0.6-1.4, turun saat dijual, pulih seiring waktu, spread beli/jual + test
- [DONE] F4. UI toko: beli dan jual, tampilkan harga dan tren
- [DONE] F5. Scene Win (layar kemenangan, kembali ke title)
- [DONE] F6. Zyfel Core di toko (1.000 koin) -> scene Win

## Fase G - UI & alur
- [DONE] G1. Menu Title lengkap (Mulai, Keluar)
- [DONE] G2. Menu Pause (Esc)
- [TODO] G3. Ganti placeholder UI dengan aset final (file PNG sudah ada di `public/assets/ui/`, belum di-load di `BootScene.js`)
- [DONE] G4. Minimap (pojok kanan atas) & peta besar (M) dengan fog of war, zoom/drag, penanda player & pedagang

## Fase H - Aset final (detail di docs/ASSET_TASKS.md)
- [DONE] H1. Ganti sprite player, musuh, pedagang
- [DONE] H2. Ganti tileset dunia
- [DONE] H3. Ganti ikon item, tanaman
- [DONE] H4. Audio dasar (SFX)

## Fase I - Poles & optimasi
- [DONE] I1. Efek: hit flash, partikel debu saat gali
- [DONE] I2. Balancing angka (harga item, furnace, anti-arbitrase, Zyfel Core 3.000 koin)
- [DONE] I3. Optimasi: culling tile di luar kamera, pooling musuh/item drop
- [DONE] I3b. Sistem cahaya & kegelapan 2D (`src/logic/lighting.js`, overlay gelap di `GameScene`, fog-of-war berbasis cahaya & tile redup di `MapPanel`, test `tests/lighting.spec.js`)
- [DONE] I4. Save/load lokal (`src/logic/saveGame.js`, F5/F9, migrasi versi, autosave, `tests/saveGame.spec.js`)

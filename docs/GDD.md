# Game Design Document (GDD) - Zyfel
> Status: draf lengkap v0.1. Hal bertanda (ASUMSI) adalah keputusan sementara dan boleh diubah sebelum Tahap 2 selesai.

## 1. Konsep
- Judul kerja: Zyfel
- Genre: 2D sandbox action RPG, open world, dengan farming dan ekonomi
- Perspektif: side-view (tampak samping) berbasis tile 32x32, dunia bisa digali dan dibangun (ASUMSI, mengikuti Terraria/Growtopia)
- Pitch satu kalimat: Gali dunia, tanam dan panen hasil bumi, lalu jual ke pasar yang harganya naik-turun untuk membeli senjata dan alat yang cukup kuat menembus kedalaman Zyfel.
- Referensi:
  - Terraria: dunia side-view, galian, combat, progresi alat
  - Growtopia / PixelWorld: farming berbasis blok, ekonomi barang dan harga
  - Minecraft: loop gameplay (kumpulkan -> craft -> bangun -> jelajah)
- Platform: Web (desktop dulu), kontrol keyboard (gerak) + mouse (aksi).

## 2. Core loop
1. **Kumpulkan** bahan: gali tanah/batu/bijih, tebang pohon.
2. **Tanam & panen**: olah tanah, tanam bibit, tunggu tumbuh, panen.
3. **Jual & craft**: jual hasil ke Pedagang (harga dinamis), craft alat dan senjata dari bahan.
4. **Upgrade**: beli/craft alat dan senjata yang lebih kuat.
5. **Jelajah lebih dalam**: zona lebih dalam punya bijih lebih bagus dan musuh lebih kuat, lalu kembali ke langkah 1 dengan hasil lebih besar.

Dua sumber uang yang saling melengkapi: **farming** (stabil, lambat) dan **menambang/berburu** (cepat, berisiko).

## 3. Kontrol
Keyboard untuk gerak dan mouse untuk membidik serta aksi.

| Aksi | Input |
|---|---|
| Gerak kiri/kanan | A / D atau panah kiri/kanan |
| Lompat | W / Spasi / panah atas |
| Bidik target | Kursor mouse |
| Aksi utama (gali, tebang, serang, tanam, pakai item) | Klik kiri (tahan untuk terus) |
| Pasang blok / pakai item sekunder | Klik kanan |
| Ganti item hotbar | 1-9 atau scroll mouse |
| Interaksi (bicara NPC, buka peti) | F |
| Inventory & crafting | Tab atau I |
| Menu pause | Esc |

Prioritas klik kiri saat ditekan: (1) musuh hidup dalam jangkauan -> serang; (2) tanaman matang -> panen, lahan kosong + bibit terpilih -> tanam; (3) tile dalam jangkauan -> gali/tebang; (4) selain itu -> ayun/pakai item.

## 4. Fitur
**Wajib (vertical slice):**
- Dunia tile 2D yang bisa digali dan dipasangi blok (satu dunia, dibuat otomatis dari seed atau dibuat manual)
- Inventory + hotbar 9 slot, item bisa ditumpuk (stack)
- Menggali dan menebang pohon dengan alat (kayu -> batu -> tembaga)
- Farming: cangkul tanah, tanam bibit, tumbuh seiring waktu, panen (2 jenis tanaman)
- Crafting sederhana (7 resep awal)
- Combat melee dengan 2 musuh (slime di permukaan, kelelawar di gua)
- Pedagang NPC: beli dan jual item, harga dinamis sederhana (lihat bagian Ekonomi)
- HP, mati, dan respawn
- UI: HUD, inventory, crafting, toko, title, pause, game over
- Satu tujuan akhir (kondisi menang): beli **Zyfel Core**

**Nanti (setelah slice jadi), urut prioritas:**
1. Save/load lokal (localStorage)
2. Siklus siang-malam, musuh malam
3. Zona kedalaman kedua + bijih baru + musuh baru
4. Boss pertama
5. Lebih banyak tanaman, ternak, dan bangunan (rumah, peti)
6. Dukungan gamepad
7. Audio musik

**TIDAK dibuat (penting untuk menjaga scope):**
- Multiplayer, trading antar pemain, world publik/berbagi (inti Growtopia, terlalu besar)
- Online save, akun, leaderboard
- Mobile touch
- Fisika cairan (air/lava), wiring/redstone, lighting dinamis
- Banyak biome, banyak boss, sistem armor/aksesori lengkap
- NPC housing, quest berantai, dialog panjang
- Dunia tak terbatas (ukuran dunia tetap)

## 5. Entitas
Angka adalah titik awal untuk balancing (taruh di file data/config, jangan hardcode).

| Nama | Peran | Perilaku singkat | Stat awal |
|---|---|---|---|
| Player | Karakter utama | Gerak, lompat, gali, tanam, bertarung | HP 100, Speed 140 px/s (sekitar 4 tile/detik), jarak jangkau 3 tile (96 px) |
| Slime | Musuh permukaan | Melompat mendekati player, damage saat bersentuhan | HP 20, Damage 8, drop: gel (jual 3 koin) |
| Cave Bat | Musuh gua | Terbang mendekati player saat dalam jarak 6 tile, menyerang cepat | HP 12, Damage 6, drop: sayap kelelawar (jual 5 koin) |
| Pedagang | NPC toko | Diam di dekat spawn; beli/jual item | - |

**Alat & senjata (slice):**

| Item | Fungsi | Cara dapat |
|---|---|---|
| Pickaxe kayu | Gali tanah, batu, bijih tembaga (lambat) | Craft: 8 kayu |
| Pickaxe batu | Gali bijih tembaga | Craft: 8 kayu + 6 batu |
| Pickaxe tembaga | Gali semua blok, 2x lebih cepat | Craft: 8 kayu + 6 bijih tembaga |
| Kapak | Tebang pohon lebih cepat | Craft: 6 kayu |
| Cangkul | Mengubah tanah/rumput (bagian atas terbuka) menjadi lahan olahan; ayunan mengenai = satu tile | Craft: 5 kayu + 3 batu |
| Pedang kayu | Melee dasar (damage 6) | Craft: 7 kayu |
| Pedang tembaga | Melee (damage 12) | Craft: 8 bijih tembaga + 3 kayu |
| Blok Kayu | Bahan bangunan | Craft: 1 kayu -> 2 blok kayu |

Urutan tier alat: kayu -> batu -> tembaga (mengikuti Minecraft: tier di bawah harus selesai dulu).

**Tanaman (slice):**

| Tanaman | Bibit | Waktu tumbuh | Harga jual dasar |
|---|---|---|---|
| Wortel | Bibit wortel (beli 4 koin di Pedagang, atau drop dari rumput permukaan - umum) | 90 detik | 12 koin |
| Labu | Bibit labu (beli 10 koin di Pedagang, atau drop dari rumput di area berbatu/gua - langka) | 180 detik | 35 koin |

Semua bibit bisa dibeli; drop liar hanya bonus. Rarity berbeda per lokasi (wortel umum, labu langka di area batu/gua); angka drop ada di `src/data/crops.js`. Lahan olahan membutuhkan ruang udara kosong tepat di atasnya.

## 5b. Ekonomi
Tanpa multiplayer, "ekonomi" diwujudkan sebagai pasar NPC dengan harga dinamis.
- Setiap item punya **harga dasar**. Harga jual aktual = harga dasar x pengali pasar (0.6 - 1.4).
- **Supply:** menjual banyak item yang sama menurunkan pengalinya (mis. -3% per item). Pengali pulih pelan seiring waktu (mis. +1% per menit).
- **Event harian (opsional):** satu item acak mendapat bonus harga untuk beberapa menit.
- Harga beli dari Pedagang tetap atau berubah ringan, selalu lebih mahal dari harga jual (spread sekitar 30%) supaya tidak ada eksploitasi bolak-balik.
- Efek yang diinginkan: pemain terdorong **mendiversifikasi** (tanam beberapa jenis, bukan hanya satu) dan memilih antara farming dan berburu.
- Harga item penting: **Zyfel Core = 1.000 koin** (tujuan akhir slice, ASUMSI; sesuaikan setelah playtest agar bisa dicapai dalam sekitar 30-45 menit bermain).

## 6. Dunia & level
- Jumlah level di slice: 1 dunia
- Ukuran tile: 32x32 px. Player 32x64 (1x2 tile, muat lorong 1 tile). Musuh 32x32. Ikon item 32x32.
- Resolusi internal 640x360 (sekitar 20x11 tile terlihat), diskalakan ke layar tanpa blur.
- Ukuran dunia: 256 x 128 tile (8.192 x 4.096 px pada tile 32 px), ukuran tetap
- Render hemat: seluruh dunia disimpan di array data (memori); hanya tile di dalam kamera + margin yang digambar. Entity tetap tersimpan di posisinya, hanya di-cull dari render saat di luar kamera.
- Lapisan vertikal:
  - **Permukaan:** rumput, pohon, area tanam, rumah Pedagang, slime
  - **Gua dangkal:** tanah dan batu, bijih tembaga, cave bat
  - **Gua dalam (opsional untuk slice):** batu padat, bijih lebih langka
- Blok: tanah, rumput, batu, kayu (pohon), bijih tembaga, lahan olahan, blok kayu (bisa dipasang)
- Pembuatan dunia: noise/heightmap sederhana + gua acak, dengan seed. Jika sulit, buat satu peta manual dulu.
- Teknis: dua tilemap layer dinamis (Phaser): foreground (tile yang bisa digali) dan wall latar ala Terraria (lebih gelap, tidak digali di slice). Tile bisa ditambah/dihapus saat main di layer foreground.

## 7. UI
- **HUD:** bar HP, jumlah koin, hotbar 9 slot (slot aktif disorot), jam/hari (opsional)
- **Inventory:** grid 9 x 3 + hotbar, panel crafting di sampingnya
- **Toko:** daftar beli dan jual, harga, pengali pasar (naik/turun), tombol jumlah
- **Menu:** title (Mulai, Keluar), pause (Lanjut, Menu utama), game over (Respawn)
- Gaya: panel 9-slice, font pixel, ikon item 32x32

## 8. Audio (opsional)
- SFX minimal: gali, tebang, pasang blok, lompat, kena damage, musuh mati, panen, jual/beli (koin), UI klik
- Musik: skip dulu

## 9. Kriteria slice selesai
- [ ] Bisa mulai dari title screen
- [ ] Core loop (kumpulkan -> tanam/jual -> craft -> upgrade -> jelajah) bisa dimainkan 5 menit tanpa crash
- [ ] Kondisi menang: beli Zyfel Core di Pedagang -> layar kemenangan
- [ ] Kondisi kalah: HP habis -> game over -> respawn (kehilangan 20% koin)
- [ ] Semua aset slice berstatus final
- [ ] Dunia 256x128 berjalan stabil (target 60 FPS di laptop biasa)

## 10. Risiko & catatan teknis
- **Starter kit sudah side-view (placeholder):** gravitasi, lompat, dan lantai blok sudah ada. Tilemap dinamis dan generator dunia masih harus dibuat (lihat TASKS.md fase B).
- Tilemap dinamis dan generator dunia adalah bagian paling berat. Kerjakan lebih awal dan uji performa.
- Sandbox mudah membengkak. Fitur di luar bagian "Wajib" ditolak sampai slice selesai.
- Agent model gratis sebaiknya diberi task kecil: satu sistem per sesi (gali, inventory, farming, toko, dll.).

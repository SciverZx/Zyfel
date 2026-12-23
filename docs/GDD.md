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
| Buka/tutup peta besar | M (tutup: M atau Esc) |
| Mute/unmute audio | N |
| Menu pause | Esc |

Prioritas klik kiri saat ditekan: (1) musuh hidup dalam jangkauan -> serang; (2) tanaman matang -> panen, lahan kosong + bibit terpilih -> tanam; (3) tile dalam jangkauan -> gali/tebang; (4) selain itu -> ayun/pakai item.

## 4. Fitur
**Wajib (vertical slice):**
- Dunia tile 2D yang bisa digali dan dipasangi blok (satu dunia, dibuat otomatis dari seed atau dibuat manual)
- Inventory + hotbar 9 slot, item bisa ditumpuk (stack)
- Menggali dan menebang pohon dengan alat (kayu -> batu -> tembaga)
- Farming: cangkul tanah, tanam bibit, tumbuh seiring waktu, panen (2 jenis tanaman)
- Crafting grid berbentuk ala Minecraft (2×2 di tas & 3×3 di workbench; mendukung posisi bebas pola kecil & cermin kiri/kanan; alur kayu → papan → stik → alat)
- Combat melee dengan 2 musuh (slime di permukaan, kelelawar di gua)
- Pedagang NPC: beli dan jual item, harga dinamis sederhana (lihat bagian Ekonomi)
- HP, mati, dan respawn
- Minimap (pojok kanan atas) dan peta besar (M) dengan fog of war, zoom/drag, penanda player & pedagang
- UI: HUD, inventory, crafting, toko, peta, title, pause, game over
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
| Player | Karakter utama | Gerak, lompat, gali, tanam, bertarung, fall damage (aman 6 tile, lalu 8 HP/tile berikutnya; daun mereset; GameOver "jatuh"), wall slide (kecepatan turun 20% maks, tahan arah ke tembok, lepas dengan S/lepas arah/tembok habis) | HP 100, regenerasi 2 HP/detik setelah 6 detik tanpa terkena serangan (jam game), kebal 0,8 detik setelah terkena, Speed 140 px/s (sekitar 4 tile/detik), jarak jangkau 3 tile (96 px) |
| Slime | Musuh permukaan | Melompat mendekati player dalam jarak sekitar 7 tile (lebih lambat dari player), damage saat bersentuhan | HP 20, Damage kontak 8, drop: gel (100% x1-2; angka disetel di I2) |
| Cave Bat | Musuh gua | Terbang mendekati player saat dalam jarak sekitar 6 tile (lebih lambat dari player), mundur sekitar 1 detik setelah mengenai player | HP 12, Damage kontak 6, drop: sayap kelelawar (70% x1; angka disetel di I2) |
| Pedagang | NPC toko | Diam di dekat spawn; beli/jual item | - |

**Aturan spawn & despawn musuh (E5; angka disetel di I2):**
- **Slime**: zona permukaan (kedalaman player <= 10 tile di bawah permukaan), hanya di atas rumput terbuka (2 tile udara ketat di atasnya), batas 4 slime per radius 1000 px.
- **Cave Bat**: zona gua (kedalaman player >= 8 tile di bawah permukaan), minimal 10 tile di bawah permukaan di ruang terbuka 3x3 tile udara ketat, batas 3 kelelawar per radius 1000 px.
- **Umum**: spawner berjalan tiap 2 detik (jam game) setelah masa tenang awal 8 detik (3 detik setelah respawn), peluang 60% per pengecekan, paling banyak 1 musuh per pengecekan, selalu di luar layar kamera + margin 48 px, tidak di zona aman radius 12 tile dari titik spawn awal, dan tidak tumpang tindih dengan tile solid atau player.
- **Despawn**: musuh auto-spawn (bukan dummy) dihapus tanpa loot dan tanpa suara kematian jika jarak > 1100 px dari player dan berada di luar layar kamera.

**Drop loot musuh (E5; angka disetel di I2):**

| Musuh | Item drop | Peluang | Jumlah |
|---|---|---|---|
| Slime | Gel Slime (`gel`) | 100% | 1-2 |
| Cave Bat | Sayap Kelelawar (`bat_wing`) | 70% | 1 |

**Alat & senjata (slice):**

| Item | Fungsi | Cara dapat (grid) |
|---|---|---|
| Papan (`wood_block`) | Bahan bangunan & dasar crafting | 2×2: 1 kayu → 2 papan |
| Stik (`stick`) | Bahan gagang alat & senjata | 2×2: 2 papan vertikal → 4 stik |
| Workbench (`workbench`) | Meja crafting 3×3 | 2×2: 4 papan (2×2) → 1 workbench |
| Pickaxe kayu | Gali tanah, batu, bijih tembaga (lambat) | 3×3: `PPP` / `.S.` / `.S.` → 1 |
| Pickaxe tembaga | Gali semua blok, 2x lebih cepat | 3×3: `CCC` / `.S.` / `.S.` → 1 |
| Kapak | Tebang pohon lebih cepat | 3×3: `PP` / `PS` / `.S` → 1 |
| Cangkul | Mengubah tanah/rumput menjadi lahan olahan | 3×3: `BB` / `.S` / `.S` → 1 |
| Pedang kayu | Melee dasar (damage 6) | 3×3: `P` / `P` / `S` → 1 |
| Pedang tembaga | Melee (damage 12) | 3×3: `C` / `C` / `S` → 1 |

Urutan tier alat: kayu -> batu -> tembaga (mengikuti Minecraft: tier di bawah harus selesai dulu).

**Damage, jangkauan, & knockback senjata/alat (slice):**

| Senjata / Alat | Damage | Jangkauan (px) | Tinggi hitbox (px) | Knockback |
|---|---|---|---|---|
| Pedang tembaga | 12 | 48 | 56 | 200 |
| Pedang kayu | 6 | 44 | 56 | 170 |
| Pickaxe tembaga | 4 | 36 | 44 | 120 |
| Pickaxe kayu | 3 | 34 | 44 | 110 |
| Kapak | 4 | 36 | 44 | 130 |
| Cangkul | 2 | 32 | 40 | 90 |
| Tangan kosong | 1 | 24 | 40 | 70 |

Satu ayunan mengenai satu musuh sekali; damage pada momen impact; berlaku saat jongkok (tinggi hitbox dibatasi tinggi body + 8 px atas dan bawah). Semua angka akan disetel ulang di task I2 (balancing).

**Tanaman (slice):**

| Tanaman | Bibit | Waktu tumbuh | Harga jual dasar |
|---|---|---|---|
| Wortel | Bibit wortel (beli 4 koin di Pedagang, atau drop dari rumput permukaan - umum) | 90 detik | 12 koin |
| Labu | Bibit labu (beli 10 koin di Pedagang, atau drop dari rumput di area berbatu/gua - langka) | 180 detik | 35 koin |

**Hasil panen (slice):**

| Tanaman | Hasil panen | Peluang bibit kembali | Jumlah bibit kembali |
|---|---|---|---|
| Wortel | 1-2 wortel | 50% | 1 |
| Labu | 1 labu | 60% | 1 |

Semua angka hasil panen dan peluang bibit kembali akan disetel ulang di task I2 (balancing).

Semua bibit bisa dibeli; drop liar hanya bonus. Rarity berbeda per lokasi (wortel umum, labu langka di area batu/gua); angka drop ada di `src/data/crops.js`. Lahan olahan membutuhkan ruang udara kosong tepat di atasnya. Tanaman tidak solid, satu per sel lahan, dan akan tercabut otomatis (menjatuhkan bibitnya) jika lahan di bawahnya digali atau berubah. Jam tanam memakai jam game yang berhenti saat game dijeda atau tab tidak aktif; save/load nanti menyimpan jam game bersama data tanaman.

## 5b. Ekonomi
Tanpa multiplayer, "ekonomi" diwujudkan sebagai pasar NPC dengan harga dinamis.
- Setiap item punya **harga dasar**. Harga jual aktual = harga dasar x pengali pasar (0.6 - 1.4).
- **Supply:** menjual banyak item yang sama menurunkan pengalinya (mis. -3% per item). Pengali pulih pelan seiring waktu (mis. +1% per menit).
- **Event harian (opsional):** satu item acak mendapat bonus harga untuk beberapa menit.
- Harga beli dari Pedagang tetap atau berubah ringan, selalu lebih mahal dari harga jual (spread sekitar 30%) supaya tidak ada eksploitasi bolak-balik.
- Efek yang diinginkan: pemain terdorong **mendiversifikasi** (tanam beberapa jenis, bukan hanya satu) dan memilih antara farming dan berburu.
- Harga item penting: **Zyfel Core = 1.000 koin** (tujuan akhir slice, ASUMSI; sesuaikan setelah playtest agar bisa dicapai dalam sekitar 30-45 menit bermain).
- Koin adalah item di tas (maks 9.999 per slot), tampil di HUD di bawah bar HP; perubahan jumlah ditandai popup dan suara; koin yang tidak muat dijatuhkan di dekat player. Dompet terpisah adalah opsi masa depan.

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
- **HUD:** bar HP, jumlah koin, minimap (pojok kanan atas), hotbar 9 slot (slot aktif disorot), jam/hari (opsional)
- **Peta:** peta besar (M) dengan fog of war, zoom (scroll), geser (drag), penanda player dan pedagang
- **Inventory:** grid 9 x 3 + hotbar, panel crafting grid 2×2 (dan 3×3 di workbench)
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
- [ ] Kondisi kalah: HP habis -> animasi roboh -> layar Game Over -> Respawn di titik awal dengan HP penuh, kehilangan 20% koin (dibulatkan ke bawah); item, alat, dan tanaman tidak hilang
- [ ] Semua aset slice berstatus final
- [ ] Dunia 256x128 berjalan stabil (target 60 FPS di laptop biasa)

## 10. Risiko & catatan teknis
- **Starter kit sudah side-view (placeholder):** gravitasi, lompat, dan lantai blok sudah ada. Tilemap dinamis dan generator dunia masih harus dibuat (lihat TASKS.md fase B).
- Tilemap dinamis dan generator dunia adalah bagian paling berat. Kerjakan lebih awal dan uji performa.
- Sandbox mudah membengkak. Fitur di luar bagian "Wajib" ditolak sampai slice selesai.
- Agent model gratis sebaiknya diberi task kecil: satu sistem per sesi (gali, inventory, farming, toko, dll.).

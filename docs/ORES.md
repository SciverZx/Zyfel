# Desain Ore & Progresi Tambang — Zyfel

Dokumen ini merancang **12 ore** (1 sudah ada: **Tembaga** + **11 ore baru**) berdasarkan ukuran dunia saat ini (`256×128` tile, permukaan rata-rata baris `40 ± 8`, dasar tidak dapat digali baris `126–127`, sehingga kedalaman aman maksimum di bawah permukaan sekitar **`77–93` tile** tergantung bukit/lembah).

> **Status:** Menunggu persetujuan sebelum implementasi tile, item, aset (`palette.hex`), generasi dunia, minimap, update `GDD.md`/`TASKS.md`, dan test.

---

## 1. Peta Lapisan Kedalaman & Kelangkaan

Kedalaman (`dy`) diukur dalam **tile di bawah `surfaceRows[x]`** (contoh: `dy = 12` berarti 12 tile di bawah rumput kolom tersebut). Generasi dunia wajib memotong koordinat maksimum pada baris `125` (`height - UNBREAKABLE_BOTTOM_ROWS - 1`).

| Zona | Rentang `dy` (tile) | Ore | Tier Pickaxe Min. | Kelangkaan (Vein / Ukuran / Rasio Terbuka) |
|---|---:|---|---|---|
| **Dangkal** | `10–30` | **Batu bara** (`coal_ore`) | Tier 1 (Kayu) | Sangat umum (`110` urat, `5–10` tile, `40%` terbuka) |
| **Dangkal** | `12–85` *(sudah ada)* | **Tembaga** (`copper_ore`) | Tier 1 (Kayu) | Umum (`90` urat, `4–9` tile, `30%` terbuka) |
| **Dangkal** | `14–34` | **Timah** (`tin_ore`) | Tier 1 (Kayu) | Umum (`70` urat, `4–8` tile, `30%` terbuka) |
| **Sedang** | `26–50` | **Besi** (`iron_ore`) | Tier 2 (Tembaga/Perunggu) | Cukup umum (`60` urat, `4–8` tile, `25%` terbuka) |
| **Sedang** | `28–52` | **Belerang** (`sulfur_ore`) | Tier 2 (Tembaga/Perunggu) | Menengah (`48` urat, `3–7` tile, `25%` terbuka) |
| **Sedang** | `30–54` | **Kuarsa** (`quartz_ore`) | Tier 2 (Tembaga/Perunggu) | Menengah (`42` urat, `3–6` tile, `30%` terbuka) |
| **Dalam** | `44–66` | **Perak** (`silver_ore`) | Tier 3 (Besi) | Langka (`34` urat, `3–6` tile, `20%` terbuka) |
| **Dalam** | `46–68` | **Emas** (`gold_ore`) | Tier 3 (Besi) | Langka (`30` urat, `3–6` tile, `20%` terbuka) |
| **Dalam** | `48–70` | **Lapis lazuli** (`lapis_ore`) | Tier 3 (Besi) | Langka (`26` urat, `2–5` tile, `25%` terbuka) |
| **Sangat dalam** | `60–76` | **Ruby** (`ruby_ore`) | Tier 4 (Perak/Besi+) | Sangat langka (`18` urat, `2–4` tile, `15%` terbuka) |
| **Sangat dalam** | `62–78` | **Berlian** (`diamond_ore`) | Tier 4 (Perak/Besi+) | Sangat langka (`14` urat, `1–3` tile, `15%` terbuka) |
| **Paling dalam** | `70–84` | **Titanium** (`titanium_ore`) | Tier 5 (Berlian) | Paling langka (`10` urat, `2–3` tile, `10%` terbuka) |

---

## 2. Tangga Tier Pickaxe (Tanpa Jalan Buntu)

Setiap ore selalu bisa digali dengan pickaxe dari tier sebelumnya yang sudah bisa dibuat dari bahan yang lebih dangkal:

| Tier | Alat | Power | Membuka Ore | Dibuat Dari |
|---:|---|---:|---|---|
| `0` | Tangan (`hand`) | `0.5` | Tanah, rumput, blok kayu, workbench | Default |
| `1` | Pickaxe Kayu (`pickaxe_wood`) | `1.0` | Batu, **Batu bara**, **Tembaga**, **Timah** | Kayu → Papan → Stik (sejak awal) |
| `2` | Pickaxe Tembaga (`pickaxe_copper`) | `2.0` | **Besi**, **Belerang**, **Kuarsa** | Tembaga (Tier 1) + Stik |
| `2` | Pickaxe Perunggu (`pickaxe_bronze`) | `2.4` | Sama dengan Tier 2, lebih cepat & damage lebih baik | Tembaga + Timah (Tier 1) + Stik |
| `3` | Pickaxe Besi (`pickaxe_iron`) | `3.0` | **Perak**, **Emas**, **Lapis lazuli** | Besi (Tier 2) + Stik |
| `4` | Pickaxe Perak (`pickaxe_silver`) | `3.8` | **Ruby**, **Berlian** | Perak (Tier 3) + Stik |
| `5` | Pickaxe Berlian (`pickaxe_diamond`) | `5.0` | **Titanium** | Berlian (Tier 4) + Stik |
| `5` | Bor Berlian (`drill_diamond`) | `7.0` | Semua blok (sangat cepat, tanpa bonus combat, butuh isi ulang daya) | Berlian + Kuarsa + Titanium/Besi |

---

## 3. Referensi Harga Pasar Dasar (Acuan Keseimbangan)

Patokan dari `src/logic/market.js` saat ini: `dirt=1`, `stone=2`, `wood=3`, `gel=4`, `copper_ore=8`, `bat_wing=10`, `carrot=12`, `pumpkin=35`, `pickaxe_copper=50`, `zyfel_core=1000` (beli).

- Semua harga **jual** di bawah adalah harga dasar sebelum pengali pasar `0.6–1.4`.
- Harga **beli** (jika dijual Pedagang) selalu mengikuti aturan anti-arbitrase: `buy > round(sell * 1.4)`.
- **Catatan keseimbangan:** Dengan masuknya 11 ore baru, jika pendapatan dari tambang dalam terasa terlalu cepat mencapai **Zyfel Core**, disarankan menaikkan harga `zyfel_core` dari `1.000` → **`2.500`–`3.000` koin** (dibahas di Bagian 5).

---

## 4. Rincian Tiap Ore, Drop, Resep Grid, Efek, dan Harga

Konvensi resep grid:
- Pola `2×2` bisa dibuat langsung di inventory maupun workbench.
- Pola `3×3` wajib dibuat di workbench.
- `.` berarti slot kosong.
- Harga dalam koin (`jual` = harga jual dasar ke Pedagang).

---

### 4.1 Batu bara (`coal_ore`) — Dangkal
- **Kedalaman:** `dy 10–30` tile | **Kelangkaan:** Sangat umum (`110` urat, `5–10` tile)
- **Pickaxe min.:** Tier 1 (`pickaxe_wood`) | **Hardness:** `1.8`
- **Drop:** `coal` (100% × `1–2`) | **Harga jual `coal`:** `5` koin
- **Warna minimap (`palette.hex`):** `#1a1410` (dengan bintik batu `#3a3a50` di sprite tile)

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Bara Api / Batu Bara** (`coal`) | *(drop tambang)* | Bahan bakar furnace (jika furnace diaktifkan), bahan obor, blok bara, dan pengisian daya bor | `5` |
| **Obor** (`torch`) ×4 | `2×2`: `C` / `S` (`C=coal`, `S=stick`) | Blok dekorasi non-solid yang bisa dipasang di gua; penanda rute terang di minimap dan memperkecil peluang spawn musuh dalam radius 4 tile | `2` |
| **Blok Bara** (`coal_block`) ×1 | `2×2`: `CC` / `CC` (`C=coal`) | Blok bangunan gelap solid; menyimpan 4 batu bara secara ringkas; bisa dipakai sebagai bahan bakar tahan lama (4× nilai `coal`) | `18` |
| **Furnace** (`furnace`) ×1 | `3×3`: `BBB` / `B.B` / `BBB` (`B=stone`) *(diaktifkan batu bara)* | Station peleburan *(opsional, lihat Bagian 5)*: melebur 1 ore + `coal` → 1 ingot/bonus ×2 efisiensi jual | `20` |

---

### 4.2 Tembaga (`copper_ore`) — Dangkal *(sudah ada)*
- **Kedalaman:** `dy 12–85` tile *(existing)* | **Kelangkaan:** Umum (`90` urat, `4–9` tile)
- **Pickaxe min.:** Tier 1 (`pickaxe_wood`) | **Hardness:** `2.2`
- **Drop:** `copper_ore` (100% × `1`) | **Harga jual `copper_ore`:** `8` koin
- **Warna minimap (`palette.hex`):** `#f08838`

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Pickaxe Tembaga** (`pickaxe_copper`) *(ada)* | `3×3`: `CCC` / `.S.` / `.S.` | Tier 2, power `2.0`, membuka Besi, Belerang, Kuarsa | `50` |
| **Pedang Tembaga** (`sword_copper`) *(ada)* | `3×3`: `C` / `C` / `S` | Damage `12`, reach `48`, knockback `200` | `52` |
| **Panci Masak** (`cooking_pot`) *(baru)* | `3×3`: `C.C` / `CBC` / `.S.` (`B=coal`, `S=stick`) | Station masak / item aktif sederhana: mengolah hasil kebun (`carrot`, `pumpkin`, `tin_can`) menjadi makanan penyembuh HP | `30` |
| **Sup Wortel** (`carrot_soup`) *(baru)* | `2×2`: `W` / `P` (`W=carrot`, `P=cooking_pot` non-habis *(atau `2` wortel + `1` kayu)*) | Heal `+30` HP instan (jauh lebih hemat daripada jual mentah saat eksplorasi gua) | `18` |

---

### 4.3 Timah (`tin_ore`) — Dangkal
- **Kedalaman:** `dy 14–34` tile | **Kelangkaan:** Umum (`70` urat, `4–8` tile)
- **Pickaxe min.:** Tier 1 (`pickaxe_wood`) | **Hardness:** `2.2`
- **Drop:** `tin_ore` (100% × `1`) | **Harga jual `tin_ore`:** `9` koin
- **Warna minimap (`palette.hex`):** `#d8b070` (abu-krem kekuningan)

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Makanan Kaleng** (`canned_food`) ×2 | `2×2`: `TF` (`T=tin_ore`, `F=carrot` atau `pumpkin`) | Konsumsi: heal `+40` HP instan & bisa ditumpuk 16; bernilai jual lebih tinggi dari bahan mentah (jembatan **farming ↔ mining ↔ economy**) | `22` |
| **Perunggu** (`bronze_ingot`) ×2 | `2×2`: `CT` (`C=copper_ore`, `T=tin_ore`) | Campuran logam Tembaga + Timah; bahan alat, senjata, dan armor pemula | `14` |
| **Pickaxe Perunggu** (`pickaxe_bronze`) | `3×3`: `BBB` / `.S.` / `.S.` (`B=bronze_ingot`, `S=stick`) | Tier 2+, power `2.4` (20% lebih cepat dari Tembaga) | `62` |
| **Pedang Perunggu** (`sword_bronze`) | `3×3`: `B` / `B` / `S` | Damage `14`, reach `48`, knockback `210` | `58` |
| **Armor Perunggu** (`armor_bronze`) | `3×3`: `B.B` / `BBB` / `BBB` | Slot armor tunggal: **+1 defense** (mengurangi damage kontak Slime/Bat) | `110` |

---

### 4.4 Besi (`iron_ore`) — Sedang
- **Kedalaman:** `dy 26–50` tile | **Kelangkaan:** Cukup umum (`60` urat, `4–8` tile)
- **Pickaxe min.:** Tier 2 (`pickaxe_copper` / `pickaxe_bronze`) | **Hardness:** `3.2`
- **Drop:** `iron_ore` (100% × `1`) | **Harga jual `iron_ore`:** `16` koin
- **Warna minimap (`palette.hex`):** `#a8a8b8` (abu logam)

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Pickaxe Besi** (`pickaxe_iron`) | `3×3`: `III` / `.S.` / `.S.` (`I=iron_ore`, `S=stick`) | Tier 3, power `3.0`, membuka Perak, Emas, Lapis Lazuli | `90` |
| **Pedang Besi** (`sword_iron`) | `3×3`: `I` / `I` / `S` | Damage `18`, reach `50`, knockback `220` | `82` |
| **Pagar Besi** (`iron_fence`) ×4 | `2×2`: `II` / `SS` (`I=iron_ore`, `S=stick`) | Blok dekorasi/pembatas non-solid untuk melindungi area kebun/rumah (slime tidak bisa melompat melewatinya dari samping bila ditumpuk 2) | `6` |
| **Ember Besi** (`iron_bucket`) | `3×3`: `I.I` / `.I.` / `...` | Alat farming: menyiram lahan olahan (`farmland`) agar tanaman tumbuh **+35% lebih cepat** selama 1 siklus panen *(tanpa simulasi fisika cairan air)* | `48` |
| **Armor Besi** (`armor_iron`) | `3×3`: `I.I` / `III` / `III` | Slot armor tunggal: **+2 defense** | `160` |

---

### 4.5 Belerang (`sulfur_ore`) — Sedang
- **Kedalaman:** `dy 28–52` tile | **Kelangkaan:** Menengah (`48` urat, `3–7` tile)
- **Pickaxe min.:** Tier 2 (`pickaxe_copper` / `pickaxe_bronze`) | **Hardness:** `2.8`
- **Drop:** `sulfur` (100% × `1–2`) | **Harga jual `sulfur`:** `12` koin
- **Warna minimap (`palette.hex`):** `#f8d040`

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Bom Tambang** (`mining_bomb`) ×2 | `3×3`: `.F.` / `SFS` / `.C.` (`S=sulfur`, `C=coal`, `F=iron_ore` *(atau `stone`)*) | Item lempar: meledak setelah 1,2 detik, menghancurkan tile minable radius `2` (sesuai tier pickaxe yang dibawa) & memberi `25` damage area ke musuh. Tidak menghancurkan workbench/unbreakable. | `26` |
| **Pupuk Tanaman** (`fertilizer`) ×2 | `2×2`: `SG` (`S=sulfur`, `G=gel` atau `dirt`) | Dipakai pada lahan berisi tanaman: memangkas sisa waktu tumbuh **-40%** (1× per tanaman) → mendongkrak profit farming | `12` |

---

### 4.6 Kuarsa (`quartz_ore`) — Sedang
- **Kedalaman:** `dy 30–54` tile | **Kelangkaan:** Menengah (`42` urat, `3–6` tile)
- **Pickaxe min.:** Tier 2 (`pickaxe_copper` / `pickaxe_bronze`) | **Hardness:** `3.0`
- **Drop:** `quartz` (100% × `1–2`) | **Harga jual `quartz`:** `14` koin
- **Warna minimap (`palette.hex`):** `#f4f0e0`

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Blok Kuarsa** (`quartz_block`) ×2 | `2×2`: `QQ` / `QQ` (`Q=quartz`) | Blok hias putih-krem solid untuk bangunan/rumah | `24` |
| **Jam Saku** (`pocket_watch`) | `3×3`: `.G.` / `GQG` / `.G.` (`Q=quartz`, `G=gold_ore` atau `copper_ore`) | Item pasif di tas/aksesori: menampilkan waktu game, tren perubahan harga pasar berikutnya, & sisa waktu tumbuh tanaman terdekat di HUD | `85` |

---

### 4.7 Perak (`silver_ore`) — Dalam
- **Kedalaman:** `dy 44–66` tile | **Kelangkaan:** Langka (`34` urat, `3–6` tile)
- **Pickaxe min.:** Tier 3 (`pickaxe_iron`) | **Hardness:** `4.0`
- **Drop:** `silver_ore` (100% × `1`) | **Harga jual `silver_ore`:** `24` koin
- **Warna minimap (`palette.hex`):** `#a8a8b8` (dengan kilau `#f4f0e0` di sprite tile)

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Perban Perak** (`silver_bandage`) ×2 | `2×2`: `PA` (`P=silver_ore`, `A=bat_wing` atau `wood`) | Konsumsi cepat: heal `+50` HP dan memicu regen `+2 HP/s` selama 5 detik berikutnya | `28` |
| **Pickaxe Perak** (`pickaxe_silver`) | `3×3`: `PPP` / `.S.` / `.S.` (`P=silver_ore`, `S=stick`) | Tier 4, power `3.8`, membuka **Ruby** dan **Berlian** | `130` |
| **Pedang Perak** (`sword_silver`) | `3×3`: `P` / `P` / `S` | Damage `16` (normal), **`+50%` (24 damage) terhadap musuh terbang/gua (`cave_bat`)**; reach `52`, knockback `240` | `120` |

---

### 4.8 Emas (`gold_ore`) — Dalam
- **Kedalaman:** `dy 46–68` tile | **Kelangkaan:** Langka (`30` urat, `3–6` tile)
- **Pickaxe min.:** Tier 3 (`pickaxe_iron`) | **Hardness:** `4.2`
- **Drop:** `gold_ore` (100% × `1`) | **Harga jual `gold_ore`:** `32` koin
- **Warna minimap (`palette.hex`):** `#f8d040` (dengan bayangan `#b07840` di sprite tile)

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Wortel Emas** (`golden_carrot`) | `3×3`: `GGG` / `GCG` / `GGG` (`G=gold_ore`, `C=carrot`) | Item bernilai tinggi: heal penuh `+100` HP (darurat) **atau** dijual ke Pedagang dengan margin besar | `260` |
| **Blok Emas** (`gold_block`) ×1 | `3×3`: `GGG` / `GGG` / `GGG` | Blok dekorasi mewah & penyimpan nilai koin (anti penalti kematian `-20%` koin karena berupa barang!) | `280` |
| **Cincin Pedagang** (`merchant_ring`) | `3×3`: `.G.` / `G.G` / `.G.` | Aksesori pasif: **+15% harga jual ke Pedagang** (tetap di-clamp `< harga beli` agar tidak ada eksploitasi arbitrase) | `150` |
| **Armor Emas** (`armor_gold`) | `3×3`: `G.G` / `GGG` / `GGG` | Slot armor tunggal: **+1 defense** (lemah) tapi memberi **bonus +15% koin/drop bernilai** dari musuh yang dikalahkan | `240` |

---

### 4.9 Lapis lazuli (`lapis_ore`) — Dalam
- **Kedalaman:** `dy 48–70` tile | **Kelangkaan:** Langka (`26` urat, `2–5` tile)
- **Pickaxe min.:** Tier 3 (`pickaxe_iron`) | **Hardness:** `3.6`
- **Drop:** `lapis` (100% × `2–3`) | **Harga jual `lapis`:** `14` koin
- **Warna minimap (`palette.hex`):** `#58a8e8`

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Cat Biru** (`blue_dye`) ×2 | `2×2`: `LG` (`L=lapis`, `G=gel`) | Mewarnai blok bangunan (`wood_block`, `quartz_block`, `iron_fence`) menjadi varian biru *(atau sebagai item komoditas jual)* | `18` |
| **Jimat Regen** (`regen_charm`) | `3×3`: `.L.` / `LQL` / `.L.` (`L=lapis`, `Q=quartz`) | Aksesori pasif: mempercepat jeda regen dari `6s → 3.5s` dan menambah kecepatan regen dari `2 → 3 HP/s` | `120` |

---

### 4.10 Ruby (`ruby_ore`) — Sangat dalam
- **Kedalaman:** `dy 60–76` tile | **Kelangkaan:** Sangat langka (`18` urat, `2–4` tile)
- **Pickaxe min.:** Tier 4 (`pickaxe_silver`) | **Hardness:** `5.2`
- **Drop:** `ruby` (100% × `1`) | **Harga jual `ruby`:** `50` koin
- **Warna minimap (`palette.hex`):** `#d84838`

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Liontin Damage** (`damage_pendant`) | `3×3`: `.G.` / `RGR` / `.R.` (`R=ruby`, `G=gold_ore`) | Aksesori pasif: **+25% damage melee** pada semua senjata | `220` |
| **Lentera Merah** (`red_lantern`) | `3×3`: `.I.` / `IRI` / `.C.` (`I=iron_ore`, `R=ruby`, `C=coal`) | Blok gantung/pasang dekorasi dengan jangkauan aman lebih luas (radius 7 tile menolak spawn musuh) & penanda mencolok di minimap | `95` |

---

### 4.11 Berlian (`diamond_ore`) — Sangat dalam
- **Kedalaman:** `dy 62–78` tile | **Kelangkaan:** Sangat langka (`14` urat, `1–3` tile)
- **Pickaxe min.:** Tier 4 (`pickaxe_silver`) | **Hardness:** `6.0`
- **Drop:** `diamond` (100% × `1`) | **Harga jual `diamond`:** `70` koin
- **Warna minimap (`palette.hex`):** `#58a8e8` (dengan inti `#f4f0e0` pada sprite tile)

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Pickaxe Berlian** (`pickaxe_diamond`) | `3×3`: `DDD` / `.S.` / `.S.` (`D=diamond`, `S=stick`) | Tier 5, power `5.0`, membuka **Titanium**. *(Rapuh: opsi daya/durabilitas lihat Bagian 5)* | `290` |
| **Bor Berlian** (`drill_diamond`) | `3×3`: `.D.` / `DQD` / `ICI` (`D=diamond`, `Q=quartz`, `I=iron_ore`, `C=coal`) | Alat tambang sangat cepat (power `7.0`), menggunakan sistem **daya/charge** yang diisi ulang dengan `coal` (bukan hancur permanen), tanpa bonus combat | `340` |

---

### 4.12 Titanium (`titanium_ore`) — Paling dalam
- **Kedalaman:** `dy 70–84` tile | **Kelangkaan:** Paling langka (`10` urat, `2–3` tile)
- **Pickaxe min.:** Tier 5 (`pickaxe_diamond` / `drill_diamond`) | **Hardness:** `7.5`
- **Drop:** `titanium_ore` (100% × `1`) | **Harga jual `titanium_ore`:** `75` koin
- **Warna minimap (`palette.hex`):** `#f4f0e0` (dengan garis `#6a6a80` pada sprite tile)

| Item | Resep Grid | Efek / Kegunaan di Game | Harga Jual |
|---|---|---|---:|
| **Armor Titanium** (`armor_titanium`) | `3×3`: `T.T` / `TTT` / `TTT` (`T=titanium_ore`) | Slot armor terbaik: **+4 defense** dan **+20 Max HP** | `520` |
| **Grappling Hook** (`grappling_hook`) | `3×3`: `TT.` / `.IT` / `I..` (`T=titanium_ore`, `I=iron_ore`) | Alat mobilitas (klik kanan): menembakkan kait lurus hingga 8 tile ke tile solid dan menarik player ke arah kait (mempermudah panjat gua dalam) | `320` |

---

## 5. Evaluasi Keseimbangan & Usulan Perubahan terhadap `docs/GDD.md`

Berikut beberapa poin pada rancangan awal yang **bertabrakan dengan GDD saat ini atau berpotensi terlalu kuat / terlalu berat scope-nya**, beserta usulan penyelesaiannya:

1. **Bentrok dengan `GDD.md` bagian "TIDAK dibuat"**
   - `GDD.md` melarang *sistem armor/aksesori lengkap* dan *lighting dinamis*.
   - **Usulan:** Batasi sistem menjadi **1 slot Armor tunggal** (Perunggu, Besi, Emas, Titanium — bukan 4 potongan kepala/dada/celana/sepatu) dan **1 slot Aksesori pasif** (atau efek pasif dari tas untuk `pocket_watch`, `merchant_ring`, `regen_charm`, `damage_pendant`).
   - **Obor & Lentera Merah:** Jangan implementasi raycast dynamic lighting; cukup gunakan sprite dekorasi + penanda di minimap + **zona anti-spawn musuh lokal** (radius 4 tile untuk obor, 7 tile untuk lentera merah).

2. **Furnace (tungku peleburan)**
   - Saat ini game belum punya UI/sistem furnace (ore langsung bisa di-craft seperti `copper_ore`).
   - **Usulan:** Implementasi bertahap. Di tahap awal, **batu bara** langsung berfungsi di resep grid (`torch`, `coal_block`, `mining_bomb`, `cooking_pot`, pengisi daya `drill_diamond`). Furnace dibuat sebagai task terpisah berikutnya jika diinginkan.

3. **"Keras tapi rapuh" pada Berlian**
   - Game belum punya sistem durabilitas untuk alat mana pun.
   - **Usulan:** Agar tidak merombak semua alat lama, gunakan **sistem daya/charge khusus `drill_diamond`** (diisi ulang dengan `coal`), sementara `pickaxe_diamond` tetap kuat & tanpa hancur permanen (trade-off: sangat mahal & tanpa bonus armor).

4. **Defense Armor vs Musuh Saat Ini**
   - Musuh sekarang hanya `slime` (damage `8`) dan `cave_bat` (damage `6`). Dengan rumus `max(1, base - defense)`, defense `+10` membuat semua musuh cuma hit `1`.
   - **Usulan:** Skala defense diturunkan menjadi **`Perunggu +1`, `Besi +2`, `Emas +1 (+15% koin)`, `Titanium +4 (+20 Max HP)`**. Saat musuh kedalaman baru ditambahkan nanti, nilai ini tetap relevan tanpa membuat player kebal.

5. **Harga Pasar vs `Zyfel Core` (`1.000` koin)**
   - Dengan ore baru bernilai `16–75` koin dan `wortel emas` bernilai `260` koin, `Zyfel Core` bisa terbeli terlalu cepat.
   - **Usulan:** Naikkan harga `Zyfel Core` ke **`2.500` koin** (atau biarkan `1.000` untuk mode slice cepat dan buat target balancing baru di task `I2`).

6. **Cincin Pedagang & Anti-Arbitrase**
   - **Usulan:** Bonus `+15%` harga jual dari `merchant_ring` **selalu di-clamp** agar `harga jual <= harga beli - 1`, sehingga mustahil eksploitasi beli→jual.

7. **Grappling Hook (Titanium)**
   - **Usulan:** Gunakan tarikan lurus sederhana ke titik kait (tanpa fisika pendulum tali), jangkauan maksimal `8` tile, cooldown `0.6s`, dan dibatalkan saat mengenai tile solid atau melompat.

---

## 6. Rencana Teknis Setelah Disetujui

1. Update `docs/GDD.md` (cabut/revisi larangan armor tunggal & aksesori ringkas, tambah daftar ore & penyesuaian harga `Zyfel Core` jika disetujui) dan `docs/TASKS.md`.
2. Tambah **11 tile ore baru** (`id: 9..19`) di `src/data/tiles.js` dan konstanta generasi + `MAP_COLORS` di `src/config.js`.
3. Buat fungsi generasi ore berbasis config (`ORE_DEFS`) di `src/logic/worldgen.js` (tetap deterministik per seed & clamp di atas `BOTTOM_SOLID_ROWS`).
4. Tambah item ore, hasil craft, alat, armor, aksesori, dan `GRID_RECIPES` di `src/data/items.js`, `src/data/tools.js`, `src/data/gridRecipes.js`, serta harga di `src/logic/market.js`.
5. Buat aset pixel art tileset, ikon item (sesuai `palette.hex` via script Python di `tools/`), dan verifikasi `python tools/check_palette.py public/assets palette.hex`.
6. Update warna minimap di `src/logic/map.js` dan tambah efek item (armor/aksesori/consumable/ember/pupuk/bom/grappling hook) di `src/logic/` + `GameScene.js`/`UIScene.js`.
7. Tambah unit test untuk `worldgen`, `mining`, `market`, `craftingGrid`, dan efek item baru. Jalankan `npm run lint`, `npm run build`, dan test, lalu **1 commit**.

# Manifest Aset - Zyfel
Agent WAJIB membaca file ini sebelum memakai aset. Update setiap ada aset baru.
Status: `belum ada` -> `placeholder` -> `final`

## Daftar file
| Key (Phaser) | File | Ukuran frame | Jumlah frame | Keterangan | Status |
|---|---|---|---|---|---|
| tileset | tiles/tileset.png | 32x32 | 27 (slot 27 horizontal) | tile dunia, indeks di bawah | final |
| player | sprites/player.png | 32x64 | 15 | indeks frame di bawah | final |
| player_crouch | sprites/player_crouch.png | 32x64 | 8 | 0-1 jongkok diam, 2-7 crawl | final |
| slime | sprites/slime.png | 32x32 | 4 | 0-1 idle, 2 lompat, 3 mendarat | final |
| cave_bat | sprites/cave_bat.png | 32x32 | 4 | 0-3 siklus kepak (0 naik tinggi, 1 setengah naik, 2 turun lebar, 3 setengah turun), badan diam di tengah sel | final |
| merchant | sprites/merchant.png | 32x64 | 2 | idle | final |
| crops | sprites/crops.png | 32x32 | 8 | frame 0-3 wortel, 4-7 labu, dasar tanaman di baris paling bawah sel | final |
| items | ui/items.png | 32x32 | 77 (slot 80) | ikon item, indeks di bawah | final |
| armor_*_player | sprites/armor/{bronze,iron,gold,titanium}_{head,body,legs,feet}_player.png | 32x64 | 15 (slot 16) | overlay armor pose idle/jalan/lompat/jatuh/serang/terluka | final |
| armor_*_crouch | sprites/armor/{bronze,iron,gold,titanium}_{head,body,legs,feet}_crouch.png | 32x64 | 8 | overlay armor pose jongkok & crawl | final |
| armor_*_wall_slide | sprites/armor/{bronze,iron,gold,titanium}_{head,body,legs,feet}_wall_slide.png | 32x64 | 2 | overlay armor pose wall slide | final |
| guide_book_icon | ui/guide_book_icon.png | 20x20 | 1 | ikon tombol buku panduan resep | final |
| guide_book_spread | ui/guide_book_spread.png | 504x276 | 1 | latar buku panduan resep 2 halaman terbuka | final |
| ui_panel | ui/panel.png | 48x48 (9-slice 12px) | 1 | panel menu | belum ada |
| ui_slot | ui/slot.png | 40x40 | 2 | 0 normal, 1 aktif | belum ada |
| hud_icons | ui/hud_icons.png | 16x16 | 2 | 0 hati, 1 koin | belum ada |
| logo | ui/logo.png | maks 256x96 | 1 | logo title | belum ada |
| tree_canopy | sprites/tree_canopy.png | 64x64 | 1 | kanopi lama (digantikan leaf_clump_large/small) | placeholder |
| leaf_clump_large | sprites/leaf_clump_large.png | 72x72 (area 64x64 + margin 4px tiap sisi) | 3 | gumpalan daun besar 2x2 tile (3 variasi, latar transparan) | final |
| leaf_clump_small | sprites/leaf_clump_small.png | 40x40 (area 32x32 + margin 4px tiap sisi) | 3 | gumpalan daun kecil 1x1 tile untuk detail/pinggiran (3 variasi, latar transparan) | final |
| trunk_mid | sprites/trunk_mid.png | 32x32 | 3 | segmen batang tengah seamless (0 bersih, 1 mata kayu, 2 tunggul cabang) | placeholder |
| trunk_base | sprites/trunk_base.png | 56x36 (area 32x32 + margin 12px kiri/kanan, 4px bawah) | 1 | pangkal batang dengan akar melebar kiri/kanan | placeholder |
| trunk_top | sprites/trunk_top.png | 64x48 (area 32x32 + margin 16px kiri/kanan/atas) | 1 | ujung atas batang bercabang masuk ke daun | placeholder |

## Indeks tile (tiles/tileset.png, urut kiri ke kanan)
| Indeks | Tile | Catatan |
|---|---|---|
| 0 | dirt (tanah) | |
| 1 | grass (rumput di atas tanah) | tile tanah dengan rumput di sisi atas |
| 2 | stone (batu) | |
| 3 | copper_ore (bijih tembaga) | batu dengan bijih |
| 4 | wood_block (blok kayu) | bisa dipasang pemain |
| 5 | farmland (lahan olahan) | hasil cangkul |
| 6 | trunk (batang pohon) | |
| 7 | leaves (daun) | |
| 8 | workbench (meja crafting 3x3) | bisa dipasang pemain |
| 9 | furnace (tungku peleburan & masak) | bisa dipasang pemain |
| 10 | torch (obor) | non-solid, zona aman minimap |
| 11 | coal_block (blok bara) | solid, bahan bakar furnace |
| 12 | quartz_block (blok kuarsa) | solid, dekorasi |
| 13 | gold_block (blok emas) | solid, penyimpan nilai |
| 14 | iron_fence (pagar besi) | non-solid, pembatas |
| 15 | coal_ore (bijih batu bara) | dy 10-30, drop coal |
| 16 | tin_ore (bijih timah) | recolor dari copper_ore (3), drop tin_ore |
| 17 | iron_ore (bijih besi) | recolor dari copper_ore (3), drop iron_ore |
| 18 | sulfur_ore (bijih belerang) | recolor dari copper_ore (3), dy 28-52, drop sulfur |
| 19 | quartz_ore (bijih kuarsa) | recolor dari copper_ore (3), dy 30-54, drop quartz |
| 20 | silver_ore (bijih perak) | recolor dari copper_ore (3), dy 44-66, drop silver_ore |
| 21 | gold_ore (bijih emas) | recolor dari copper_ore (3), dy 46-68, drop gold_ore |
| 22 | lapis_ore (bijih lapis lazuli) | recolor dari copper_ore (3), dy 48-70, drop lapis |
| 23 | ruby_ore (bijih ruby) | recolor dari copper_ore (3), dy 60-76, drop ruby |
| 24 | diamond_ore (bijih berlian) | recolor dari copper_ore (3), dy 62-78, drop diamond |
| 25 | titanium_ore (bijih titanium) | recolor dari copper_ore (3), dy 70-84, drop titanium_ore |
| 26 | red_lantern (lentera merah) | recolor dari torch (10), non-solid, zona aman radius 7 |

Indeks "kosong/udara" = -1 di tilemap (tidak punya gambar).

## Indeks frame player (sprites/player.png, 8 kolom x 2 baris)
| Frame | Isi |
|---|---|
| 0-1 | idle |
| 2-7 | jalan |
| 8 | lompat |
| 9 | jatuh |
| 10-13 | serang |
| 14 | terluka |
| 15 | cadangan |

## Indeks ikon item (ui/items.png, 8 kolom)
| Indeks | Item | Indeks | Item |
|---|---|---|---|
| 0 | dirt | 11 | pickaxe_wood |
| 1 | stone | 12 | pickaxe_copper |
| 2 | wood | 13 | axe |
| 3 | copper_ore | 14 | hoe |
| 4 | wood_block | 15 | sword_wood |
| 5 | gel | 16 | sword_copper |
| 6 | bat_wing | 17 | zyfel_core |
| 7 | carrot | 18 | coin |
| 8 | pumpkin | 19 | stick |
| 9 | carrot_seed | 20 | workbench |
| 10 | pumpkin_seed | 21 | furnace |
| | | 22 | copper_ingot |
| | | 23 | carrot_soup |
| | | 24 | coal |
| | | 25 | canned_food |
| | | 26 | golden_carrot |
| | | 27 | torch |
| | | 28 | coal_block |
| | | 29 | quartz_block |
| | | 30 | gold_block |
| | | 31 | iron_fence |
| | | 32 | silver_bandage |
| | | 33 | mining_bomb |
| | | 34 | fertilizer |
| | | 35 | regen_charm |
| | | 36 | merchant_ring |
| | | 37 | grappling_hook |
| | | 38 | tin_ore |
| | | 39 | iron_ore |
| | | 40 | bronze_ingot |
| | | 41 | iron_ingot |
| | | 42 | pickaxe_bronze |
| | | 43 | sword_bronze |
| | | 44 | pickaxe_iron |
| | | 45 | sword_iron |
| | | 46 | iron_bucket |
| | | 47 | helmet_bronze |
| | | 48 | chestplate_bronze |
| | | 49 | leggings_bronze |
| | | 50 | helmet_iron |
| | | 51 | chestplate_iron |
| | | 52 | leggings_iron |
| | | 53 | boots_bronze |
| | | 54 | boots_iron |
| | | 55 | sulfur |
| | | 56 | quartz |
| | | 57 | silver_ore |
| | | 58 | gold_ore |
| | | 59 | lapis |
| | | 60 | pickaxe_silver |
| | | 61 | sword_silver |
| | | 62 | ruby |
| | | 63 | diamond |
| | | 64 | pickaxe_diamond |
| | | 65 | titanium_ore |
| | | 66 | damage_pendant |
| | | 67 | red_lantern |
| | | 68 | drill_diamond |
| | | 69 | helmet_gold |
| | | 70 | chestplate_gold |
| | | 71 | leggings_gold |
| | | 72 | boots_gold |
| | | 73 | helmet_titanium |
| | | 74 | chestplate_titanium |
| | | 75 | leggings_titanium |
| | | 76 | boots_titanium |
| | | 77-79 | cadangan |

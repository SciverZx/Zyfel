# Project Mapping — Zyfel

Dokumen ini adalah peta lengkap arsitektur, struktur file, API, event, status progres, dan catatan teknis proyek **Zyfel** untuk konteks cepat sebelum merencanakan atau mengeksekusi instruksi pengembangan berikutnya.

---

## 1. Ringkasan Proyek & Tech Stack

- **Nama Proyek**: Zyfel (`package.json` name: `pixel-game`, v`0.1.0`)
- **Genre**: 2D pixel-art side-view sandbox action RPG + farming + ekonomi dinamis (referensi: Terraria, Growtopia, Minecraft)
- **Engine & Tooling**:
  - **Phaser 3** (`^3.80.1`) — Arcade Physics (`fixedStep: false`, `pixelArt: true`, `roundPixels: true`)
  - **Vite** (`^5.4.0`, ES Modules, `base: './'`)
  - **Playwright** (`^1.48.0`) — unit test untuk `src/logic/` & integration/smoke test di Chromium (`tests/`)
  - **ESLint** (`^10.17.0`) — flat config (`eslint.config.js`), rule aktif `no-undef: error`
  - **Python** (`tools/`) — script pembuatan/kuantisasi/pemotongan spritesheet & validasi palet (`palette.hex`)
- **Spesifikasi Teknis Utama** (`src/config.js`):
  - Resolusi internal: `640×360` (`Phaser.Scale.FIT`, `CENTER_BOTH`)
  - Ukuran tile: `32×32` px | Player sprite: `32×64` px (hitbox berdiri `16×51`, jongkok `28×28`)
  - Ukuran dunia: `256×128` tile (`8.192×4.096` px), seed default `1337`
  - Flag debug aktif saat ini: `DEBUG_PHYSICS = true`
- **Perintah CLI**:
  - `npm run dev` — jalankan Vite dev server (`http://localhost:5173`)
  - `npm run build` — build produksi (`dist/`)
  - `npm run lint` — cek `no-undef` via ESLint
  - `npm test` — jalankan seluruh test suite Playwright
  - `python tools/check_palette.py public/assets palette.hex` — cek kepatuhan palet aset
- **Mode URL Khusus** (`BootScene.js`):
  - `/` -> `Title` -> `Game` (+ `UI` overlay)
  - `/?anchors` -> `AnchorEditor` (editor posisi tangan/held item)
  - `/?sfx` -> `SfxTest` (pengujian SFX Web Audio)

---

## 2. Struktur Direktori

```text
Zyfel/
├── AGENTS.md                 # Aturan kerja wajib untuk AI agent
├── README.md                 # Panduan starter kit & alur 7 tahap
├── MAPPING.md                # File ini (peta lengkap proyek)
├── index.html                # Entry HTML (#game)
├── package.json              # Dependencies & npm scripts
├── vite.config.js            # Konfigurasi Vite
├── playwright.config.js      # Konfigurasi Playwright (webServer port 5173)
├── eslint.config.js          # Konfigurasi ESLint (no-undef: error)
├── palette.hex               # Palet warna resmi proyek
├── docs/
│   ├── GDD.md                # Game Design Document (cakupan Wajib, Nanti, & TIDAK dibuat)
│   ├── TASKS.md              # Daftar task Fase A–I + status TODO/DONE
│   ├── ASSET_RULES.md        # Aturan pembuatan & validasi aset pixel art
│   ├── ASSET_TASKS.md        # Daftar & status produksi aset (S0–S13)
│   ├── ECONOMY_API.md        # Kontrak API sistem koin & ekonomi (F1+)
│   ├── ENEMY_API.md          # Kontrak API publik Enemy & subclass
│   ├── HAND_ANCHORS.md       # Dokumentasi sistem anchor tangan / held item
│   ├── SFX.md                # Dokumentasi SFX prosedural Web Audio
│   ├── TESTING.md            # Panduan testing
│   ├── OPTIMIZATION.md       # Panduan optimasi
│   ├── DEPLOY.md             # Panduan deployment
│   └── BUGS.md               # Log bug (saat ini kosong)
├── prompts/                  # Prompt referensi per tahap (01_foundation .. 07_deploy)
├── public/assets/
│   ├── ASSETS.md             # Manifest aset resmi (key Phaser, ukuran, indeks frame)
│   ├── sprites/              # player.png, player_crouch.png, slime.png, cave_bat.png, crops.png
│   ├── tiles/                # tileset.png
│   ├── ui/                   # items.png
│   ├── audio/                # (kosong, .gitkeep — SFX saat ini prosedural Web Audio)
│   └── raw/                  # Raw frames & preview hasil pipeline aset
├── src/
│   ├── main.js               # Bootstrap Phaser.Game (window.__game)
│   ├── config.js             # Semua konstanta gameplay, fisika, UI, SFX, combat, spawner
│   ├── audio/                # sfx.js (Web Audio synthesizer)
│   ├── data/                 # Definisi statis: items, tiles, tools, recipes, crops, enemies, handAnchors.json
│   ├── entities/             # Class Phaser entitas: Enemy, Slime, CaveBat
│   ├── logic/                # 21 modul logika murni (tanpa dependensi Phaser)
│   └── scenes/               # 7 Phaser Scene (Boot, Title, Game, UI, GameOver, AnchorEditor, SfxTest)
├── tests/                    # 22 file spec Playwright (193 test cases)
└── tools/                    # Script Python untuk build/slice/quantize/verify aset
```

---

## 3. Prinsip Arsitektur

1. **Pemisahan Pure Logic vs Phaser Scene**:
   - Semua logika gameplay, perhitungan, layout UI, state machine AI, dan validasi ditulis murni tanpa Phaser di `src/logic/` agar dapat diuji langsung di Node/Playwright.
   - `src/scenes/` hanya bertugas menyambungkan input, physics, rendering, audio, dan state ke fungsi di `src/logic/`.
2. **Data-Driven**:
   - Semua angka balancing & tuning berada di `src/config.js`.
   - Semua definisi entitas/item/tile/resep/crop/alat berada di `src/data/`.
3. **Definition of Done** (`AGENTS.md`):
   - 1 task = 1 commit terfokus; jangan menambah fitur di luar `docs/GDD.md` ("TIDAK dibuat").
   - Sebelum selesai: update `docs/TASKS.md`, pastikan `npm run lint`, `npm run build`, dan `npm test` lolos tanpa error console.
   - Entitas baru wajib ikut diuji di lifecycle test `tests/smoke.spec.js`.

---

## 4. Mapping Kode Sumber (`src/`)

### 4.1 Entry & Konfigurasi
| File | Baris | Peran |
|---|---|---|
| `src/main.js` | 30 | Inisialisasi `Phaser.Game` (`640×360`, Arcade physics, 7 scene), mengekspos `window.__game`. |
| `src/config.js` | 256 | Pusat konstanta: dimensi/hitbox player & crouch, worldgen/gua/tembaga/pohon, mining/building/drops, inventory/hotbar/crafting UI, held item & swing, SFX throttle/volume, coin HUD/popup, farming/clock, player HP/regen/death/respawn, melee combat, stat & AI Slime/CaveBat, dan spawner/despawner. |

### 4.2 Data Statis (`src/data/`)
| File | Export Utama | Ringkasan Isi |
|---|---|---|
| `src/data/items.js` | `ITEMS` | 19 item: `dirt`(0), `stone`(1), `wood`(2), `copper_ore`(3), `wood_block`(4), `gel`(5), `bat_wing`(6), `carrot`(7), `pumpkin`(8), `carrot_seed`(9), `pumpkin_seed`(10), `pickaxe_wood`(11), `pickaxe_copper`(12), `axe`(13), `hoe`(14), `sword_wood`(15), `sword_copper`(16), `zyfel_core`(17), `coin`(18, `maxStack: 9999`). Menyimpan `iconFrame`, `maxStack`, `placesTile`, `plantsCrop`, `heldStyle`, `grip`, serta stat melee (`swingTime`, `damage`, `reachPx`, `hitHeightPx`, `knockback`). |
| `src/data/tiles.js` | `TILES`, `TILE_BY_ID`, `SOLID_TILE_IDS` | 8 tile: `dirt`(0), `grass`(1, bonus drop `carrot_seed`), `stone`(2), `copper_ore`(3), `wood_block`(4), `farmland`(5), `trunk`(6, non-solid), `leaves`(7, non-solid, unminable). Properti: `solid`, `minable`, `kind`, `material`, `hardness`, `minTier`, `drop`, `tillable`, `tillTo`. |
| `src/data/tools.js` | `TOOLS`, `getToolByItemId` | Definisi tier & power gali: `hand`(tier 0, power 0.5), `pickaxe_wood`(tier 1, power 1), `pickaxe_copper`(tier 2, power 2), `axe`(tier 1, power 2.0), `hoe`(tier 0, power 0.5). |
| `src/data/recipes.js` | `RECIPES` | 7 resep crafting: `pickaxe_wood`, `pickaxe_copper`, `axe`, `hoe`, `sword_wood`, `sword_copper`, `wood_block` (output x2). |
| `src/data/crops.js` | `CROPS` | 2 tanaman: `carrot` (90s, 4 tahap, frame 0–3, panen 1–2, return seed 50%) dan `pumpkin` (180s, 4 tahap, frame 4–7, panen 1, return seed 60%). |
| `src/data/enemies.js` | `ENEMIES` | 3 definisi: `dummy` (testing), `slime` (surface, cap 4, drop `gel` 100% 1–2), `cave_bat` (cave, flying, cap 3, drop `bat_wing` 70% x1). |
| `src/data/handAnchors.json` | JSON | Koordinat anchor tangan (`x`, `y`, `angle`) per frame untuk spritesheet `player` dan `player_crouch`. |

### 4.3 Modul Logika Murni (`src/logic/` — 21 file)
| File | Baris | Tanggung Jawab | Export Utama |
|---|---|---|---|
| `worldgen.js` | 436 | Generator dunia deterministik (PRNG, heightmap bukit, gua + pintu gua, urat tembaga, pohon). | `TILE_*`, `createRng`, `getSurfaceRows`, `generateWorld`, `findSurfaceRow` |
| `mining.js` | 101 | Deteksi tile target, jangkauan, baris unbreakable, cek tier alat, progres galian. | `getTileAtPoint`, `isInReach`, `isUnbreakableRow`, `getEffectiveTool`, `canMine`, `getMineTime`, `createMiningState`, `resetMiningState`, `advanceMining` |
| `building.js` | 54 | Validasi penempatan blok (overlap entity/player & blokir eksternal). | `rectsOverlap`, `canPlace` |
| `trees.js` | 57 | Logika tebang pohon & keruntuhan batang/daun tanpa penyangga. | `getFellResult` |
| `tilling.js` | 49 | Validasi & hasil mencangkul tanah/rumput menjadi `farmland`. | `canTill`, `getTillResult`, `getTillTarget` |
| `farming.js` | 278 | State tanaman berbasis timestamp game clock, validasi tanam, pertumbuhan, panen, uproot, serialisasi. | `cellKey`, `createCropState`, `getCropAt`, `listCrops`, `canPlant`, `plantCrop`, `removeCrop`, `getUnsupportedCrops`, `getPlantTarget`, `serializeCrops`, `deserializeCrops`, `clampClockStep`, `getCropProgress`, `getCropStage`, `isCropMature`, `getRemainingSec`, `diffCropStages`, `canHarvest`, `getHarvestDrops`, `getCropAction`, `getCropActionTime` |
| `crouch.js` | 48 | Transisi stance berdiri/jongkok/crawl, cek ruang kepala (`canStand`), faktor kecepatan & lompat. | `canStand`, `nextStance`, `getMoveSpeed`, `canJump` |
| `heldItem.js` | 266 | Transform posisi/rotasi item di tangan, animasi float idle, crouch swing, state machine komitmen ayunan & deteksi impact. | `getSwingProgress`, `shouldSwing`, `getAnchor`, `getHeldTransform`, `validateAnchors`, `getFloatOffset`, `isFloatIdle`, `stepFloatWeight`, `getSwingAngleDeg`, `shouldShowHeld`, `getCrouchSwingTransform`, `didCrossSwingImpact`, `createSwingState`, `stepSwingState`, `didCrossImpact` |
| `drops.js` | 106 | Tabel drop tile/bonus/musuh, jarak pickup, vektor magnet, despawn timer. | `getDropForTile`, `getBonusDrops`, `isInRange`, `getMagnetVelocity`, `shouldDespawn`, `getEnemyDrops`, `validateDropTable` |
| `inventory.js` | 189 | Model inventory 36 slot (hotbar 0–8, tas 9–35), stack, pindah slot, serialisasi. | `createInventory`, `countItem`, `canAddItem`, `addItem`, `removeItem`, `removeFromSlot`, `moveSlot`, `serializeInventory`, `deserializeInventory` |
| `hotbar.js` | 59 | Navigasi slot hotbar 1–9 / scroll, kalkulasi layout & hit-test hotbar. | `cycleSlot`, `slotFromKeyNumber`, `getHotbarLayout`, `hitTestHotbar` |
| `inventoryUi.js` | 158 | Interaksi klik kiri/kanan slot (pickup/split/swap), pengembalian held item, layout & hit-test panel. | `leftClickSlot`, `rightClickSlot`, `returnHeldToInventory`, `getPanelLayout`, `hitTestPanel` |
| `crafting.js` | 125 | Cek kecukupan bahan, eksekusi craft atomik, validasi resep. | `getMissingIngredients`, `canCraft`, `craft`, `getCraftableRecipes`, `validateRecipes` |
| `craftingUi.js` | 136 | Layout gabungan inventory + crafting, scroll resep, hit-test, status & teks bahan. | `clampScrollRow`, `getCombinedLayout`, `hitTestCombined`, `getRecipeStatus`, `getIngredientLines` |
| `coins.js` | 145 | Operasi koin berbasis item `'coin'`, format angka, diff, dan batching/merge popup perubahan koin. | `getCoinCount`, `canAfford`, `spendCoins`, `canEarnCoins`, `earnCoins`, `formatCoins`, `diffCoins`, `createPopupState`, `addPopupDelta`, `flushDuePopups` |
| `combat.js` | 138 | Model HP, damage/defense, invulnerability window, heal, regen, knockback, blink, rasio HP bar. | `createHealth`, `isDead`, `calculateDamage`, `canTakeDamage`, `applyDamage`, `heal`, `stepRegen`, `getKnockback`, `isBlinkVisible`, `getHpRatio`, `getHpLevel`, `getAttackDamage` |
| `meleeCombat.js` | 135 | Hitbox ayunan melee, tracker 1-hit-per-enemy-per-swing, seleksi target, knockback musuh, profil senjata. | `getAttackHitbox`, `createSwingHitTracker`, `startSwing`, `canHit`, `markHit`, `selectHits`, `getEnemyKnockback`, `formatDamageText`, `getAttackProfile` |
| `enemyAI.js` | 281 | State machine AI murni untuk Slime (idle/aggro/hop/land/wander) dan CaveBat (idle bob/chase/retreat/wobble). | `rollRange`, `isPlayerInAggro`, `createSlimeBrain`, `stepSlimeBrain`, `normalize2`, `steerToward`, `createBatBrain`, `stepBatBrain` |
| `spawner.js` | 382 | Penentuan zona kedalaman, cap per radius, pencarian sel spawn permukaan/gua, cek di luar kamera, no-enemy zone, despawn. | `getPlayerDepthTiles`, `getAllowedKinds`, `countNearby`, `pickKind`, `pickSpawnX`, `findSurfaceSpawnCell`, `findCaveSpawnCell`, `isOutsideView`, `isInNoEnemyZone`, `rectOverlapsSolid`, `shouldDespawn`, `shouldCheckSpawn`, `pickSpawnCandidate` |
| `death.js` | 79 | Penalti koin saat mati (-20%), pembersihan musuh sekitar spawn, formatting teks Game Over, input delay guard. | `getDeathPenalty`, `applyDeathPenalty`, `getEnemiesToClear`, `formatKilledBy`, `formatCoinLoss`, `canAcceptGameOverInput` |
| `sfxLogic.js` | 125 | Mapping material tile -> nama suara, variasi pitch, throttle, akumulator langkah kaki, volume landing & jarak. | `getTileMaterial`, `getHitSoundName`, `getBreakSoundName`, `getStepSoundName`, `pickPitch`, `createThrottle`, `getStepInterval`, `stepAccumulator`, `getLandVolume`, `getPickupPitchStep`, `getDistanceVolume` |
| `merchant.js` | 73 | Logika murni NPC Pedagang: posisi spawn permukaan dekat spawn, cek jarak interaksi, aturan boleh interaksi, dan rect penghindar blok. | `findMerchantSpawnPos`, `isPlayerNearMerchant`, `canInteractWithMerchant`, `getMerchantAvoidRects`, `getMerchantBodyBounds` |
| `market.js` | 217 | Logika murni pasar dinamis (F3): tabel harga 19 item sesuai `items.js`, pengali `0.6–1.4`, dampak supply saat jual, pemulihan game clock, anti-arbitrase beli>jual, serialisasi. | `MARKET_PRICES`, `clampMultiplier`, `createMarketState`, `getMultiplier`, `getTrend`, `getSellPrice`, `getBuyPrice`, `getSellTotal`, `getBuyTotal`, `recoverMarket`, `recordSale`, `recordPurchase`, `listSellableItems`, `listBuyableItems`, `serializeMarket`, `deserializeMarket`, `validateMarketPrices` |
| `shop.js` | 253 | Logika murni UI & transaksi toko (F4): layout panel, hit-test, tren badge, scroll, dan transaksi atomik `buyItem`/`sellItem` memakai `earnCoins`/`spendCoins`. | `SHOP_VISIBLE_ROWS`, `formatTrendBadge`, `clampShopScroll`, `getShopLayout`, `hitTestShop`, `getShopRows`, `buyItem`, `sellItem` |

### 4.4 Entitas (`src/entities/`) & Audio (`src/audio/`)
| File | Baris | Ringkasan |
|---|---|---|
| `src/entities/Enemy.js` | 180 | Base class musuh mengikuti kontrak `docs/ENEMY_API.md`. Mengelola sprite Arcade, `health`, `isAlive()`, `getRect()`, `takeHit()`, hit flash, stagger, `die()` + fade kematian, `despawn()`, dan `destroy()`. |
| `src/entities/Slime.js` | 142 | Subclass `Enemy`; menghubungkan `enemyAI` (`createSlimeBrain`/`stepSlimeBrain`) dengan physics tanah, animasi `slime`, dan event `enemy-hop`/`enemy-land`. |
| `src/entities/CaveBat.js` | 144 | Subclass `Enemy`; musuh terbang (`allowGravity: false`), memakai `createBatBrain`/`stepBatBrain`, override `onHitPlayer()` untuk memicu retreat, emit `enemy-aggro`/`enemy-flap`. |
| `src/entities/Merchant.js` | 109 | NPC Pedagang (`F2`), berdiri di permukaan dekat spawn, memakai placeholder `merchant` (32×64), tidak masuk `enemies`, menampilkan petunjuk `F` saat dekat, dan emit `shop-open` saat ditekan `F`. |
| `src/audio/sfx.js` | 404 | `createSfx(game, config)` — Web Audio API synthesizer tanpa file MP3/WAV eksternal. Mendukung mute toggle, voice limit (`SFX_MAX_VOICES`), throttle per suara, dan seluruh SFX gameplay/UI/musuh/koin. |

> **Catatan**: Belum ada file `src/entities/Player.js`. Logika player saat ini dikelola langsung di `GameScene.js`.

### 4.5 Scenes (`src/scenes/`)
| Scene (Key) | File | Baris | Peran Utama |
|---|---|---|---|
| `Boot` | `BootScene.js` | 123 | Load 7 spritesheet final (`player`, `player_crouch`, `tileset`, `items`, `crops`, `slime`, `cave_bat`), generate texture fallback (`enemy`, `tile`, `merchant`, `crop_ph_*`), routing ke `Title` / `AnchorEditor` / `SfxTest`. |
| `Title` | `TitleScene.js` | 39 | Layar judul minimalis (`ZYFEL` + "Tekan Enter untuk mulai" -> `Game`). |
| `Game` | `GameScene.js` | 2.475 | Orkestrator utama gameplay: tilemap 256×128, player physics/animasi/crouch/hitbox, held item & swing, mining/building/trees/tilling/crops, item drops, combat & melee hitbox, enemy manager + spawner/despawner, NPC Pedagang (`Merchant`, `F`), coin API, death -> `GameOver` overlay -> respawn/title. Meluncurkan `UI` secara paralel. |
| `UI` | `UIScene.js` | 913 | Overlay HUD & menu: HP bar (`refreshHpBar`), Coin HUD + floating popup pool (`coinPopupPool`), Hotbar 9 slot, Panel Inventory 36 slot + Panel Crafting (`Tab`/`I`), cursor held item, tooltip, feedback toast. |
| `GameOver` | `GameOverScene.js` | 221 | Overlay modal di atas `Game` saat mati: info penyebab kematian & koin hilang, delay input (`GAMEOVER_INPUT_DELAY_MS`), tombol `Respawn` (`gameScene.respawnPlayer()`) & `Menu Utama` (`gameScene.returnToTitle()`). |
| `AnchorEditor` | `AnchorEditorScene.js` | 414 | Tool internal (`?anchors`) untuk kalibrasi `src/data/handAnchors.json` & export JSON. |
| `SfxTest` | `SfxTestScene.js` | 99 | Tool internal (`?sfx`) untuk preview semua efek suara Web Audio. |

---

## 5. Kontrak Event, Registry, API & Kontrol

### 5.1 Event Bus (`gameScene.events`)
- **Player & Combat**: `player-hurt`, `player-died`, `player-respawned`, `swing-start`, `swing-impact`, `enemy-hit`, `enemy-killed`, `enemy-despawned`, `enemy-hop`, `enemy-land`, `enemy-aggro`, `enemy-flap`.
- **World & Farming**: `tile-tilled`, `tile-broken`, `place-poke`, `crop-planted`, `crop-harvested`, `crop-removed`.
- **Ekonomi**: `coins-changed` `{ delta, total }` — didengarkan oleh `GameScene` (SFX koin) dan `UIScene` (update HUD + popup pool); `shop-open` `{ merchantId, name, x, y }` — dipancarkan oleh `Merchant.interact()` saat menekan `F` di dekat pedagang.

### 5.2 Registry & Metode Publik Penting
- `this.registry.set('sfx', this.sfx)` — instance SFX dibagikan ke `UIScene` dan `GameOverScene`.
- **`GameScene` Public API**:
  - Ekonomi (`docs/ECONOMY_API.md`): `earnCoins(amount)`, `spendCoins(price)`, `syncCoinBaseline()`, `checkCoinChange()`.
  - Combat/Lifecycle: `damagePlayer(amount, sourceX, opts)`, `openGameOverOverlay()`, `respawnPlayer()`, `returnToTitle()`, `spawnEnemy(kind, x, y)`, `clearEnemiesByKind(kind)`, `clearAllEnemies()`.
  - Spawner Debug: `debugSpawnTick(opts)`, `debugDespawnTick()`.
- **`Enemy` Public API** (`docs/ENEMY_API.md`): `isAlive()`, `getRect()`, `getCenterX()`, `getCenterY()`, `takeHit(...)`, `onHitPlayer()`, `die(nowMs)`, `despawn()`, `update(...)`, `destroy()`.

### 5.3 Kontrol Player & Tombol Debug (`GameScene.js` & `UIScene.js`)
- **Kontrol Gameplay**:
  - `A`/`D` atau Panah Kiri/Kanan: gerak | `W`/`Spasi`/Panah Atas: lompat | `S`: jongkok / crawl
  - `1`–`9` atau Mouse Wheel: ganti slot hotbar
  - Klik Kiri: gali / tebang / cangkul / panen / serang melee | Klik Kanan: pasang blok / tanam bibit
  - `F`: interaksi NPC Pedagang (memicu event `shop-open`)
  - `Tab` / `I`: buka-tutup panel Inventory & Crafting | `M`: mute/unmute SFX
- **Tombol Debug** (aktif hanya saat `DEBUG_PHYSICS = true`):
  - `G`: percepat waktu tanaman (`+30s`)
  - `Z`: damage player 10 HP | `K`: bunuh player (tes Game Over) | `X`: heal player +25 HP
  - `V`: spawn `dummy` | `N`: spawn `slime` (di kursor jika udara) | `C`: spawn `cave_bat` | `B`: hapus semua musuh
  - `T`: toggle spawner on/off
  - `U`: tambah 50 koin | `J`: kurangi 30 koin

---

## 6. Aset & Pipeline (`public/assets/` & `tools/`)

### 6.1 Status Aset (`public/assets/ASSETS.md`)
- **Final (sudah di-load di `BootScene.js`)**:
  - `tileset` (`tiles/tileset.png`, 32×32, 8 tile aktif)
  - `player` (`sprites/player.png`, 32×64, 15 frame)
  - `player_crouch` (`sprites/player_crouch.png`, 32×64, 8 frame)
  - `slime` (`sprites/slime.png`, 32×32, 4 frame)
  - `cave_bat` (`sprites/cave_bat.png`, 32×32, 4 frame)
  - `crops` (`sprites/crops.png`, 32×32, 8 frame)
  - `items` (`ui/items.png`, 32×32, 20 ikon)
- **Belum Ada (masih fallback Graphics/Text)**:
  - `merchant` (`sprites/merchant.png`, 32×64, 2 frame)
  - `ui_panel` (`ui/panel.png`, 48×48 9-slice)
  - `ui_slot` (`ui/slot.png`, 40×40, 2 frame)
  - `hud_icons` (`ui/hud_icons.png`, 16×16, 2 frame)
  - `logo` (`ui/logo.png`, maks 256×96)
  - Font pixel (saat ini pakai `monospace`)

### 6.2 Script Python (`tools/`)
- `build_slime.py`, `build_cave_bat.py`, `build_crops.py`, `build_player_crouch.py`, `build_player_crouch_v2.py` — generator/assembler spritesheet dari raw frames.
- `slice_spritesheet.py`, `quantize_to_palette.py`, `check_palette.py`, `verify_s6_crops.py` — utilitas slicing, kuantisasi palet, dan verifikasi aset.

---

## 7. Cakupan Testing (`tests/` — 22 file, 193 test cases)

- **Unit Test Pure Logic (21 file)**: `building` (7), `coins` (9), `combat` (10), `crafting` (5), `craftingUi` (4), `crouch` (5), `death` (8), `drops` (8), `enemyAI` (11), `farming` (16), `heldItem` (18), `hotbar` (6), `inventory` (7), `inventoryUi` (5), `meleeCombat` (8), `mining` (8), `sfxLogic` (6), `spawner` (12), `tilling` (3), `trees` (5), `worldgen` (19).
- **Integration / Smoke Test**: `tests/smoke.spec.js` (849 baris, 15 test cases) — menguji boot game, rendering, input, siklus hidup entitas, combat, death/respawn, coins, dll. di browser Chromium.

---

## 8. Status Progres (`docs/TASKS.md`) & Kondisi Git

### 8.1 Ringkasan Progres per Fase
| Fase | Status | Selesai (`DONE`) | Belum Selesai (`TODO`) |
|---|---|---|---|
| **A — Fondasi** | 4/4 | A1–A4 | — |
| **B — Dunia & Gerak** | 11/15 | B1b–B1f, B3a–B3c, B4, B5, B6, B7, B8 | B1 (polish gerak halus), B2 (tilemap dinamis + cek FPS*), B9 (layer wall latar), B10 (drop bibit liar per lokasi) |
| **C — Inventory & Crafting** | 11/12 | C1–C6e, D5 | C7 (animasi serang/terluka lengkap dari spritesheet) |
| **D — Farming** | 4/4 | D1–D4 | — |
| **E — Combat** | 10/10 | E1–E7 (termasuk E2b, E3b, E3c) | — |
| **F — Ekonomi** | 6/6 | F1 (Sistem koin), F2 (NPC Pedagang + tombol `F`), F3 (`src/logic/market.js` + `tests/market.spec.js`), F4 (`src/logic/shop.js`, `src/ui/ShopPanel.js`, `tests/shop.spec.js`), F5 (`src/scenes/WinScene.js`), F6 (Zyfel Core 1.000 koin -> Win + smoke test) | — |
| **G — UI & Alur** | 2/3 | G1 (Menu Title lengkap: Mulai, Keluar + fallback overlay), G2 (Menu Pause `Esc`: Lanjutkan, Menu Utama) | G3 (Aset UI final) |
| **H — Aset Final** | 0/4 | *(sebagian besar sprite utama sudah final di `ASSETS.md`)* | H1 (merchant + sinkronisasi), H2, H3, H4 |
| **I — Poles & Optimasi** | 0/4 | — | I1 (efek hit flash/partikel debu), I2 (balancing 30–45 menit), I3 (culling/pooling), I4 (save/load lokal) |

### 8.2 Kondisi Git Saat Ini
- **Commit Tugas 1**: `7cef29f chore: commit D2-F1 gameplay, assets, tests, eslint, and MAPPING.md` (seluruh perubahan D2–F1, aset final, test, ESLint, dan `MAPPING.md`).
- **Commit Tugas 2**: E7 (`HUD HP`) terverifikasi di `UIScene.js` (update lewat `getHpSignature()` saat damage, heal, regen, dan respawn) dan ditandai `DONE` di `docs/TASKS.md`.
- Folder artefak lokal `Microsoft/Windows/PowerShell/ModuleAnalysisCache` di root repo sengaja tidak di-commit.

---

## 9. Temuan Penting & Catatan untuk Instruksi Berikutnya

1. **Inkonsistensi `pickaxe_stone` & Indeks `iconFrame` Item**:
   - `docs/GDD.md` dan `public/assets/ASSETS.md` mencantumkan `pickaxe_batu` pada index `12` sehingga `zyfel_core` di `18` dan `coin` di `19`.
   - Namun **`src/data/items.js` (sumber kebenaran kode)** tidak memiliki `pickaxe_stone`: `pickaxe_copper` berada di `iconFrame: 12`, `zyfel_core` di `17`, dan `coin` di `18` (konsisten dengan `docs/ECONOMY_API.md` dan `UIScene.js`). Harap putuskan apakah `pickaxe_stone` akan ditambahkan atau `ASSETS.md`/`GDD.md` diselaraskan ke `items.js`.
2. **Sinkronisasi Status `docs/ASSET_TASKS.md`**:
   - `docs/ASSET_TASKS.md` masih menandai `S1`, `S2`, `S3` sebagai `TODO`, padahal `public/assets/ASSETS.md` sudah menandainya `final`. (Untuk `E7` HUD HP sudah diverifikasi dan ditandai `DONE` di `docs/TASKS.md`.)
3. **Ukuran `GameScene.js` (2.425 baris)**:
   - Sudah cukup gemuk. Saat mengerjakan **Fase F (F2–F6)**, pisahkan logika pasar ke `src/logic/market.js`, entitas pedagang ke `src/entities/Merchant.js`, UI toko ke `UIScene.js` atau scene/komponen terpisah, dan layar kemenangan ke `src/scenes/WinScene.js`.
4. **Prioritas Langkah Selanjutnya yang Direkomendasikan**:
   - **Langkah 1 (Selesaikan Core Loop Vertical Slice — Fase F)**:
     - `F2`: NPC Pedagang (`src/entities/Merchant.js`) di dekat spawn + interaksi tombol `F`
     - `F3`: Logika pasar dinamis (`src/logic/market.js` + `tests/market.spec.js`)
     - `F4`: UI Toko (beli/jual, harga & tren pasar)
     - `F5`: `WinScene.js` (layar kemenangan -> kembali ke Title)
     - `F6`: Item `zyfel_core` di toko (1.000 koin) -> memicu `WinScene`
   - **Langkah 3 (Lengkapi Slice UI & Dunia)**: `G1` (Menu Title), `G2` (Menu Pause `Esc`), `B9` (wall latar), `B10` (drop bibit liar), lalu masuk ke `I1–I4` (efek, balancing, optimasi, save/load) dan matikan `DEBUG_PHYSICS = false` sebelum rilis.

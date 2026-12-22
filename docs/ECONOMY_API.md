# Kontrak API Ekonomi (F1)

Dokumen ini menjadi acuan untuk sistem koin dan fitur ekonomi lanjutan (toko/pedagang di F2–F5).

## Sumber Kebenaran
- Koin disimpan sebagai item biasa `'coin'` (`src/data/items.js`: `maxStack: 9999`, `iconFrame: 18`) di dalam `gameScene.inventory`.
- Jumlah koin selalu dibaca melalui `countItem(inv, COIN_ITEM_ID)` atau helper `getCoinCount(inv)` di `src/logic/coins.js`.

## Metode Publik `GameScene`
- `gameScene.earnCoins(amount)`
  - Menambahkan `amount` (bilangan bulat > 0) ke `this.inventory` melalui `earnCoins` (`src/logic/coins.js`).
  - Sisa (`remainder`) yang tidak muat dijatuhkan sebagai drop item `'coin'` di dekat player melalui jalur `spawnDropAt` yang sudah ada.
  - Nilai kembali: `{ added: number, remainder: number }`.
- `gameScene.spendCoins(price)`
  - Mengurangi `price` (bilangan bulat >= 0) secara atomik dari `this.inventory` melalui `spendCoins` (`src/logic/coins.js`).
  - Jika koin kurang atau `price` tidak valid, inventory tidak berubah.
  - Nilai kembali: `{ ok: boolean, spent: number }`.
- `gameScene.syncCoinBaseline()`
  - Menyetel ulang `this.lastCoinCount` ke jumlah koin saat ini tanpa memancarkan event `'coins-changed'`, tanpa popup, dan tanpa suara.
  - Dipanggil setelah hukuman mati E6 diterapkan dan saat respawn.

## Event `GameScene`
- `'coins-changed'` dengan payload `{ delta: number, total: number }`
  - Dipancarkan sekali setiap kali `getCoinCount(this.inventory)` berubah dari `this.lastCoinCount`.
  - `delta > 0` memainkan suara `'coin'`; `delta < 0` memainkan suara `'coin_spend'` (throttle `COIN_SOUND_THROTTLE_MS`).

## Properti `UIScene` (untuk pengujian & integrasi)
- `uiScene.coinText`: objek `Phaser.GameObjects.Text` yang menampilkan jumlah koin terformat (`formatCoins`).
- `uiScene.coinIcon`: ikon koin (image `'items'` frame 18 atau fallback `Graphics` lingkaran kuning).
- `uiScene.coinPopupPool`: array pool objek popup melayang sebanyak `COIN_POPUP_POOL`.

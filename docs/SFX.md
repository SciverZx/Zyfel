# SFX Sintetis Zyfel (C6c)

Semua efek suara dibuat secara sintetis melalui Web Audio API (`src/audio/sfx.js`) tanpa file audio eksternal dan tanpa dependency baru. Satu pintu pemakaian: `sfx.play(name, { volume, pitch })`.

## Daftar Nama Suara
- **Aksi**: `swing`, `place`, `till`, `plant`, `harvest`, `pickup`, `jump`, `land`
- **Combat**: `hurt`, `death`, `hit_enemy`, `enemy_die`, `slime_hop`, `slime_land`, `bat_flap`, `bat_screech`
- **Pukul tile**: `hit_dirt`, `hit_stone`, `hit_ore`, `hit_wood`
- **Hancur tile**: `break_dirt`, `break_stone`, `break_ore`, `break_wood`
- **Langkah kaki**: `step_dirt`, `step_stone`, `step_wood`
- **UI**: `ui_tick`, `ui_open`, `ui_close`, `craft_ok`, `craft_fail`, `coin`, `coin_spend`, `win`

## Membuka Halaman Uji
1. Jalankan `npm run dev`.
2. Buka `http://localhost:5173/?sfx`.
3. Gunakan **Atas/Bawah** untuk memilih, **Enter/Spasi** untuk memainkan, **Kiri/Kanan** untuk mengubah pitch (0.7–1.5), dan **M** untuk mute.

## Mengganti dengan File Audio Final (S13)
1. Letakkan file audio (mis. `hit_stone.ogg` atau `.wav`) di `public/assets/audio/`.
2. Muat di `src/scenes/BootScene.js` dengan **key sama persis** seperti nama suara (mis. `this.load.audio('hit_stone', 'assets/audio/hit_stone.ogg')`).
3. `src/audio/sfx.js` otomatis mendeteksi key di cache audio Phaser dan memutarnya menggantikan versi sintetis.

## Penyetelan
- Volume master, batas voice, ambang kecepatan mendarat, jarak langkah, rantai pickup, dan interval throttle diatur di `src/config.js` (`SFX_*`).
- Parameter frekuensi, filter, dan envelope tiap suara dapat disetel di objek `synths` pada `src/audio/sfx.js`.
- Status mute dan volume tersimpan otomatis di `localStorage` dengan key `zyfel_sfx`.

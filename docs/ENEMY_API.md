# ENEMY_API - Kontrak API Publik `Enemy`

Satu gaya kontrak API untuk `Enemy` (`src/entities/Enemy.js`) dan semua subclass-nya (mis. `Slime` di `src/entities/Slime.js`, `CaveBat` di E4).

Scene (`GameScene`, dll.) hanya boleh mengakses anggota yang tercantum di bawah ini.

## Metode publik

| Metode | Return | Deskripsi |
| --- | --- | --- |
| `isAlive()` | `boolean` | `true` jika `!this.destroyed && !this.dying && this.alive && !isDead(this.health)`. |
| `getRect()` | `{ x, y, w, h } \| null` | Kotak hitbox Arcade (`sprite.body`), atau `null` jika body tidak tersedia. |
| `getCenterX()` | `number` | Koordinat X pusat badan musuh. |
| `getCenterY()` | `number` | Koordinat Y pusat badan musuh. |
| `takeHit({ amount, knockbackVx, knockbackVy, nowMs })` | `{ health, dealt, killed, blocked }` | Menerapkan damage, invulnerability, hit flash, stagger, dan knockback. |
| `onHitPlayer()` | `void` | Hook no-op default saat kontak damage musuh berhasil masuk ke player (`dealt > 0`); di-override oleh `CaveBat` untuk memicu `retreat`. |
| `die(nowMs)` | `void` | Memulai proses kematian (menonaktifkan body, emit `enemy-killed`, mulai fade). |
| `despawn()` | `void` | Menghapus musuh karena despawn jarak jauh: emit `enemy-despawned` `{ id, kind }` lalu memanggil `destroy()`. Tidak memicu `enemy-killed`, drop loot, atau suara kematian. |
| `update(nowMs)` | `void` | Memperbarui flash, fade kematian, dan pembersihan otomatis. Subclass `Slime` dan `CaveBat` menerima `(dtSecOrNowMs, ctx = null)` dan tetap memanggil `super.update(nowMs)`. |
| `destroy()` | `void` | Menghancurkan sprite dan memanggil `onDestroyed(this.id)` untuk menghapus dari `scene.enemies`. |

## Properti publik (read-only bagi scene)

| Properti | Tipe | Deskripsi |
| --- | --- | --- |
| `id` | `number` | Pengenal unik musuh. |
| `kind` | `string` | Kunci jenis musuh di `src/data/enemies.js` (mis. `dummy`, `slime`, `cave_bat`). |
| `def` | `object` | Definisi musuh dari `ENEMIES[kind]` (`hp`, `contactDamage`, `knockbackResist`, `flying`, dll.). |
| `health` | `object` | State HP dari `src/logic/combat.js`. |
| `dying` | `boolean` | `true` selama fase fade kematian. |
| `destroyed` | `boolean` | `true` setelah `destroy()` dipanggil. |
| `isStaggered` | `boolean` (getter) | `true` jika `scene.gameClockMs < staggerUntilMs`. |
| `sprite` | `Sprite \| null` | Referensi sprite Arcade (untuk physics group dan posisi teks damage). |

## Catatan kompatibilitas
- Gunakan `enemy.isAlive()` (jangan membaca flag internal `enemy.alive` langsung dari scene).
- Gunakan `enemy.getRect()` (tidak ada metode `getBodyRect()`).
- Subclass tidak boleh menimpa `isAlive()` kecuali tetap konsisten dengan kontrak `Enemy`.

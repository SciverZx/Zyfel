# OPTIMASI
Prinsip: UKUR dulu, baru optimasi. Catat angka sebelum dan sesudah.

## Ukur
- FPS & frame time: Chrome DevTools -> Performance, atau `game.loop.actualFps`.
- Ukuran build: `npm run build`, lihat folder dist/ (target awal: < 5 MB total).
- Memori: DevTools -> Memory, cek apakah naik terus saat bermain lama (kebocoran).
- Uji di perangkat lemah / throttle CPU 4x di DevTools.

## Checklist
**Aset**
- [x] Gabung sprite jadi texture atlas / spritesheet (kurangi draw call)
- [ ] Kompres PNG (oxipng / pngquant / squoosh)
- [x] Audio: pakai .ogg/.mp3 bitrate wajar, durasi pendek untuk SFX (saat ini prosedural Web Audio)
- [ ] Tidak ada aset yang dimuat tapi tidak dipakai

**Kode**
- [x] Object pooling untuk partikel/teks damage (`dustPool`: 48, `damageTextPool`: 12). Pooling musuh (`MAX_ENEMIES = 40`, spawner cap 4 slime + 3 bat) dan drop (`MAX_DROPS = 150`) belum perlu karena tidak ada bottleneck FPS.
- [ ] Hindari alokasi objek baru di dalam update()
- [x] Hapus event listener & timer saat scene berhenti
- [x] Batasi jumlah objek aktif; matikan yang di luar layar (culling tile Phaser aktif: `skipCull: false`, 138/32.768 tile dirender per layer)
- [x] Physics: hanya cek collision pasangan yang perlu

**Build**
- [x] Production build (minify) dipakai untuk deploy
- [ ] Phaser bundle besar: normal. Pertimbangkan custom build jika perlu
- [ ] Lazy-load scene/aset yang jarang dipakai

## Catatan hasil
| Tanggal | Yang diubah | FPS sebelum | FPS sesudah | Ukuran build |
|---|---|---|---|---|
| 2026-12-23 | I3 audit/pengukuran (culling tile & pooling partikel/damageText sudah aktif, tidak ada refactor berlebih) | 110,2 FPS (avg 9,07 ms, p95 12,5 ms, displayList 74, tile aktif 138+138 / 32.768) | Tidak diubah (sudah jauh di atas 60 FPS) | 1.776,1 KB (~1,73 MB) |

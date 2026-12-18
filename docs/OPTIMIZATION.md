# OPTIMASI
Prinsip: UKUR dulu, baru optimasi. Catat angka sebelum dan sesudah.

## Ukur
- FPS & frame time: Chrome DevTools -> Performance, atau `game.loop.actualFps`.
- Ukuran build: `npm run build`, lihat folder dist/ (target awal: < 5 MB total).
- Memori: DevTools -> Memory, cek apakah naik terus saat bermain lama (kebocoran).
- Uji di perangkat lemah / throttle CPU 4x di DevTools.

## Checklist
**Aset**
- [ ] Gabung sprite jadi texture atlas / spritesheet (kurangi draw call)
- [ ] Kompres PNG (oxipng / pngquant / squoosh)
- [ ] Audio: pakai .ogg/.mp3 bitrate wajar, durasi pendek untuk SFX
- [ ] Tidak ada aset yang dimuat tapi tidak dipakai

**Kode**
- [ ] Object pooling untuk peluru/musuh/partikel (hindari create/destroy terus)
- [ ] Hindari alokasi objek baru di dalam update()
- [ ] Hapus event listener & timer saat scene berhenti
- [ ] Batasi jumlah objek aktif; matikan yang di luar layar
- [ ] Physics: hanya cek collision pasangan yang perlu

**Build**
- [ ] Production build (minify) dipakai untuk deploy
- [ ] Phaser bundle besar: normal. Pertimbangkan custom build jika perlu
- [ ] Lazy-load scene/aset yang jarang dipakai

## Catatan hasil
| Tanggal | Yang diubah | FPS sebelum | FPS sesudah | Ukuran build |
|---|---|---|---|---|

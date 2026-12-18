# TESTING

## Otomatis
- `npm test` : smoke test Playwright (game boot, tanpa error console).
- Tambah test untuk logika murni (damage, inventory, spawn) di tests/. Pisahkan logika dari Phaser supaya mudah dites.
- Cek aset: `python tools/check_palette.py public/assets palette.hex`
- Build: `npm run build` harus lolos tanpa warning error.

## Manual - checklist playtest (centang tiap build)
- [ ] Game terbuka, title muncul
- [ ] Gerak responsif di semua arah, tidak nyangkut dinding
- [ ] Aksi utama bekerja, ada feedback visual
- [ ] Musuh muncul dan berperilaku sesuai GDD
- [ ] HP berkurang/bertambah benar, game over muncul saat HP habis
- [ ] Restart menghasilkan state bersih (tidak ada sisa dari run sebelumnya)
- [ ] Pause/resume benar
- [ ] Resize jendela / fullscreen tidak merusak tampilan
- [ ] Tidak ada error merah di console browser
- [ ] Bermain 5-10 menit tanpa crash atau lag

## Trial & error
- Mainkan dengan sengaja "berperilaku buruk": spam tombol, tabrak dinding, diam saja, restart cepat.
- Catat setiap temuan di docs/BUGS.md (format di sana).
- Fix satu bug per sesi agent, setelah itu tes ulang.

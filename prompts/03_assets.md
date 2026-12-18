# Prompt Tahap 3 - Aset
(Dipakai di sesi/tool terpisah untuk pembuat aset. JANGAN beri konteks kode.)

## 3a. Kunci aturan aset
Baca docs/ASSET_RULES.md dan isi semua bagian [ISI] dengan usulan yang konsisten untuk game di docs/GDD.md.
Buat/ubah palette.hex (maks 16 warna). Tunggu persetujuan saya. Jangan membuat aset dulu.

## 3b. Brief per aset (kirim ke model gambar / tool aset)
Terima hanya: isi docs/ASSET_RULES.md + satu brief dari docs/ASSET_TASKS.md.
Contoh instruksi:
"Buat pixel art spritesheet [NAMA] ukuran frame [WxH], [N] frame, susunan horizontal tanpa spasi.
Palet hanya dari palette.hex. Latar transparan. Tanpa anti-aliasing. Gaya & arah cahaya sesuai ASSET_RULES."

## 3c. Pemrosesan hasil (agent coding)
Baca docs/ASSET_RULES.md dan public/assets/ASSETS.md.
File mentah ada di public/assets/raw/[NAMA]. Tugasmu:
1. Rapikan agar ukuran sesuai aturan (tools/slice_spritesheet.py untuk cek frame).
2. Jalankan `python tools/check_palette.py public/assets palette.hex`.
3. Pindahkan ke folder yang benar, update public/assets/ASSETS.md (status final).
4. Ganti loader placeholder di src/scenes/BootScene.js untuk aset ini saja.
Satu aset per sesi.

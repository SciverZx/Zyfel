# Pixel Game Starter Kit

Starter kit untuk membuat game pixel art web dengan **OpenCode** (model gratis) + **Phaser 3 + Vite**.
Isi: dokumen perencanaan, prompt per tahap, proyek yang sudah bisa jalan (pakai placeholder), tool aset, dan smoke test.

## Mulai cepat
```bash
npm install
npm run dev        # buka http://localhost:5173
npm test           # smoke test (pertama kali: npx playwright install chromium)
pip install -r tools/requirements.txt   # untuk tool aset
```

## Alur 7 tahap
| Tahap | Tujuan | Prompt | Dokumen utama |
|---|---|---|---|
| 1 | Fondasi proyek | prompts/01_foundation.md | AGENTS.md |
| 2 | Desain & task | prompts/02_design_tasks.md | docs/GDD.md, docs/TASKS.md |
| 3 | Aset | prompts/03_assets.md | docs/ASSET_RULES.md, docs/ASSET_TASKS.md |
| 4 | Engine & gameplay | prompts/04_gameplay.md | docs/TASKS.md |
| 5 | Testing | prompts/05_testing.md | docs/TESTING.md, docs/BUGS.md |
| 6 | Optimasi | prompts/06_optimize.md | docs/OPTIMIZATION.md |
| 7 | Deploy | prompts/07_deploy.md | docs/DEPLOY.md |

## Cara pakai dengan OpenCode
1. Buka terminal di folder ini, jalankan `opencode`.
2. Pilih model gratis lewat `/models`.
3. Untuk setiap tahap: **mulai sesi baru**, tempel isi file prompt tahap itu.
4. Model gratis cepat lupa konteks panjang. File `.md` di repo ini adalah "memori" proyek, jadi selalu suruh agent membacanya dulu.
5. Satu task = satu commit. Kalau agent nyasar, `git reset` dan ulangi dengan task lebih kecil.

Tahap 3 (aset) dan tahap 4 (gameplay) boleh berjalan paralel: gameplay pakai placeholder dulu.

## Struktur
```
AGENTS.md                aturan proyek (dibaca agent otomatis)
docs/                    GDD, task, aturan aset, testing, optimasi, deploy
prompts/                 prompt siap tempel per tahap
src/                     kode game (Phaser)
public/assets/           aset + ASSETS.md (manifest)
tools/                   script cek palet & potong spritesheet
tests/                   smoke test Playwright
```

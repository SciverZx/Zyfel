# DEPLOY

## Sebelum rilis
- [ ] `npm run build` lolos
- [ ] `npm run preview` dites manual (bukan hanya dev mode)
- [ ] Semua checklist docs/TESTING.md tercentang
- [ ] Aset placeholder sudah diganti semua
- [ ] Judul, favicon, dan teks di index.html benar

## Opsi 1: itch.io (paling gampang untuk game)
1. `npm run build`
2. Zip ISI folder `dist/` (index.html harus di root zip)
3. itch.io -> Create new project -> Kind: HTML -> upload zip -> centang "This file will be played in the browser"
4. Atur ukuran viewport (mis. 960x540) dan fullscreen button

## Opsi 2: GitHub Pages
1. Push repo ke GitHub
2. Build: `npm run build`, publish folder `dist/` (pakai GitHub Actions atau branch gh-pages)
3. `base: './'` di vite.config.js sudah mendukung path relatif

## Opsi 3: Netlify / Cloudflare Pages
- Build command: `npm run build`, publish directory: `dist`

## Setelah rilis
- Tes URL publik di browser lain dan di perangkat lain
- Beri tag versi di git (`git tag v0.1.0`)

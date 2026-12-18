import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // supaya build bisa jalan di itch.io / GitHub Pages
  build: { chunkSizeWarningLimit: 1500 },
});

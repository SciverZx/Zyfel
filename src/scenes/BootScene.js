import Phaser from 'phaser';
import { TILE_SIZE, PLAYER_W, PLAYER_H } from '../config.js';

// Tahap awal: semua aset masih PLACEHOLDER (kotak warna) yang dibuat lewat kode.
// Saat aset asli siap (Tahap 3), ganti dengan this.load.image / this.load.spritesheet
// sesuai public/assets/ASSETS.md.
export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    // contoh aset asli (aktifkan kalau file sudah ada):
    this.load.spritesheet('player', 'assets/sprites/player.png', { frameWidth: 32, frameHeight: 64 });
    this.load.spritesheet('player_crouch', 'assets/sprites/player_crouch.png', { frameWidth: 32, frameHeight: 64 });
    this.load.spritesheet('tileset', 'assets/tiles/tileset.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('items', 'assets/ui/items.png', { frameWidth: 32, frameHeight: 32 });
  }

  create() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    const box = (key, color, w, h) => {
      g.clear();
      g.fillStyle(color, 1).fillRect(0, 0, w, h);
      g.lineStyle(1, 0x000000, 0.35).strokeRect(0.5, 0.5, w - 1, h - 1);
      g.generateTexture(key, w, h);
    };
    box('enemy', 0xb13e53, TILE_SIZE, TILE_SIZE);
    box('tile', 0x6b4a2f, TILE_SIZE, TILE_SIZE);
    g.destroy();
    const search = window.location.search || '';
    if (search.includes('anchors')) {
      this.scene.start('AnchorEditor');
    } else if (search.includes('sfx')) {
      this.scene.start('SfxTest');
    } else {
      this.scene.start('Title');
    }
  }
}

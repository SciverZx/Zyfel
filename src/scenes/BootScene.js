import Phaser from 'phaser';
import { TILE_SIZE } from '../config.js';
import { ensureHeavenPortalTextures } from '../graphics/heavenPortalSprites.js';
import { ensureSkyTextures } from '../graphics/skySprites.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    this.load.spritesheet('player', 'assets/sprites/player.png', { frameWidth: 32, frameHeight: 64 });
    this.load.spritesheet('player_crouch', 'assets/sprites/player_crouch.png', { frameWidth: 32, frameHeight: 64 });
    this.load.spritesheet('player_wall_slide', 'assets/sprites/player_wall_slide.png', { frameWidth: 32, frameHeight: 64 });
    for (const mat of ['bronze', 'iron', 'gold', 'titanium']) {
      for (const slot of ['head', 'body', 'legs', 'feet']) {
        this.load.spritesheet(`armor_${mat}_${slot}_player`, `assets/sprites/armor/${mat}_${slot}_player.png`, { frameWidth: 32, frameHeight: 64 });
        this.load.spritesheet(`armor_${mat}_${slot}_crouch`, `assets/sprites/armor/${mat}_${slot}_crouch.png`, { frameWidth: 32, frameHeight: 64 });
        this.load.spritesheet(`armor_${mat}_${slot}_wall_slide`, `assets/sprites/armor/${mat}_${slot}_wall_slide.png`, { frameWidth: 32, frameHeight: 64 });
      }
    }
    this.load.spritesheet('tileset', 'assets/tiles/tileset.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('items', 'assets/ui/items.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('crops', 'assets/sprites/crops.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('slime', 'assets/sprites/slime.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('cave_bat', 'assets/sprites/cave_bat.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('merchant', 'assets/sprites/merchant.png', { frameWidth: 32, frameHeight: 64 });
    this.load.spritesheet('leaf_clump_large', 'assets/sprites/leaf_clump_large.png', { frameWidth: 72, frameHeight: 72 });
    this.load.spritesheet('leaf_clump_small', 'assets/sprites/leaf_clump_small.png', { frameWidth: 40, frameHeight: 40 });
    this.load.spritesheet('trunk_mid', 'assets/sprites/trunk_mid.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('trunk_base', 'assets/sprites/trunk_base.png', { frameWidth: 56, frameHeight: 36 });
    this.load.image('trunk_top', 'assets/sprites/trunk_top.png');
    this.load.image('guide_book_icon', 'assets/ui/guide_book_icon.png');
    this.load.image('guide_book_spread', 'assets/ui/guide_book_spread.png');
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

    const makeCarrotStage = (stage) => {
      g.clear();
      const stem = 0x3b8c3e;
      const leaf = 0x5bc24d;
      const leafDark = 0x2d6e30;
      const orange = 0xe87b23;
      const orangeHi = 0xf7a440;
      if (stage === 0) {
        g.fillStyle(stem, 1).fillRect(15, 22, 2, 10);
        g.fillStyle(leaf, 1).fillRect(11, 21, 4, 3);
        g.fillStyle(leaf, 1).fillRect(10, 22, 2, 2);
        g.fillStyle(leaf, 1).fillRect(17, 21, 4, 3);
        g.fillStyle(leaf, 1).fillRect(20, 22, 2, 2);
      } else if (stage === 1) {
        g.fillStyle(stem, 1).fillRect(15, 17, 2, 15);
        g.fillStyle(leaf, 1).fillRect(10, 18, 5, 3);
        g.fillStyle(leaf, 1).fillRect(17, 17, 5, 3);
        g.fillStyle(leafDark, 1).fillRect(12, 14, 3, 4);
        g.fillStyle(leaf, 1).fillRect(17, 13, 3, 4);
      } else if (stage === 2) {
        g.fillStyle(stem, 1).fillRect(14, 16, 4, 16);
        g.fillStyle(leafDark, 1).fillRect(9, 17, 6, 4);
        g.fillStyle(leafDark, 1).fillRect(17, 16, 6, 4);
        g.fillStyle(leaf, 1).fillRect(10, 12, 4, 6);
        g.fillStyle(leaf, 1).fillRect(14, 10, 4, 7);
        g.fillStyle(leaf, 1).fillRect(18, 12, 4, 6);
      } else {
        g.fillStyle(leafDark, 1).fillRect(8, 14, 6, 5);
        g.fillStyle(leafDark, 1).fillRect(18, 14, 6, 5);
        g.fillStyle(leaf, 1).fillRect(9, 9, 4, 7);
        g.fillStyle(leaf, 1).fillRect(14, 7, 4, 9);
        g.fillStyle(leaf, 1).fillRect(19, 9, 4, 7);
        g.fillStyle(orange, 1).fillRect(11, 20, 10, 12);
        g.fillStyle(orangeHi, 1).fillRect(13, 21, 3, 9);
        g.fillStyle(orange, 1).fillRect(10, 22, 12, 6);
      }
      g.generateTexture(`crop_ph_carrot_${stage}`, TILE_SIZE, TILE_SIZE);
    };

    const makePumpkinStage = (stage) => {
      g.clear();
      const stem = 0x5c8529;
      const leaf = 0x84b83b;
      const leafDark = 0x4b6e20;
      const orange = 0xd96b1f;
      const orangeHi = 0xf09234;
      const orangeDark = 0xa84b14;
      if (stage === 0) {
        g.fillStyle(stem, 1).fillRect(15, 22, 2, 10);
        g.fillStyle(leaf, 1).fillRect(11, 21, 4, 3);
        g.fillStyle(leaf, 1).fillRect(10, 22, 2, 2);
        g.fillStyle(leaf, 1).fillRect(17, 21, 4, 3);
        g.fillStyle(leaf, 1).fillRect(20, 22, 2, 2);
      } else if (stage === 1) {
        g.fillStyle(stem, 1).fillRect(14, 18, 3, 14);
        g.fillStyle(leafDark, 1).fillRect(9, 20, 6, 4);
        g.fillStyle(leaf, 1).fillRect(17, 19, 6, 4);
        g.fillStyle(leaf, 1).fillRect(12, 15, 8, 4);
      } else if (stage === 2) {
        g.fillStyle(stem, 1).fillRect(10, 25, 12, 7);
        g.fillStyle(leafDark, 1).fillRect(5, 20, 8, 6);
        g.fillStyle(leafDark, 1).fillRect(19, 19, 8, 6);
        g.fillStyle(leaf, 1).fillRect(8, 15, 7, 6);
        g.fillStyle(leaf, 1).fillRect(17, 15, 7, 6);
        g.fillStyle(leaf, 1).fillRect(12, 13, 8, 5);
        g.fillStyle(orangeDark, 1).fillRect(14, 26, 4, 6);
      } else {
        g.fillStyle(leafDark, 1).fillRect(4, 22, 7, 6);
        g.fillStyle(leafDark, 1).fillRect(21, 21, 7, 6);
        g.fillStyle(leaf, 1).fillRect(6, 18, 6, 5);
        g.fillStyle(stem, 1).fillRect(14, 14, 4, 5);
        g.fillStyle(orangeDark, 1).fillRect(7, 20, 18, 12);
        g.fillStyle(orange, 1).fillRect(8, 19, 16, 13);
        g.fillStyle(orangeHi, 1).fillRect(10, 20, 4, 10);
        g.fillStyle(orangeHi, 1).fillRect(18, 20, 4, 10);
        g.fillStyle(orangeDark, 1).fillRect(15, 20, 2, 11);
      }
      g.generateTexture(`crop_ph_pumpkin_${stage}`, TILE_SIZE, TILE_SIZE);
    };

    for (let s = 0; s < 4; s += 1) {
      makeCarrotStage(s);
      makePumpkinStage(s);
    }
    g.destroy();
    ensureHeavenPortalTextures(this);
    ensureSkyTextures(this);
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

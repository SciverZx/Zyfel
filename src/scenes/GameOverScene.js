import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

// Kerangka scene GameOver (dipanggil manual dulu; logika mati/kehilangan koin di task E6).
export default class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOver'); }

  create() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add.text(cx, cy - 52, 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '40px',
      color: '#d84838',
      stroke: '#1a1410',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(cx, cy - 8, 'HP habis.', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f4f0e0',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5);

    const btnW = 148;
    const btnH = 38;
    const btnY = cy + 38;

    const bg = this.add.rectangle(cx, btnY, btnW, btnH, 0x4a2e1c)
      .setStrokeStyle(3, 0xf8d040)
      .setInteractive({ useHandCursor: true });

    const label = this.add.text(cx, btnY, 'Respawn', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#f4f0e0',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5);

    const respawn = () => {
      this.scene.start('Game');
    };

    bg.on('pointerover', () => {
      bg.setFillStyle(0x7a4a2a);
      label.setColor('#f8d040');
    });
    bg.on('pointerout', () => {
      bg.setFillStyle(0x4a2e1c);
      label.setColor('#f4f0e0');
    });
    bg.on('pointerdown', respawn);

    this.add.text(cx, btnY + 34, 'atau tekan Enter / R', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#a8a8b8',
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-ENTER', respawn);
    this.input.keyboard.once('keydown-R', respawn);
  }
}

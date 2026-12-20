import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

// Scene layar judul sederhana (placeholder teks sampai logo final siap).
export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add.text(cx, cy - 42, 'ZYFEL', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#f8d040',
      stroke: '#1a1410',
      strokeThickness: 6,
    }).setOrigin(0.5);

    const prompt = this.add.text(cx, cy + 36, 'Tekan Enter untuk mulai', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f4f0e0',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.tweens.add({
      targets: prompt,
      alpha: 0.35,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      this.scene.start('Game');
    });
  }
}

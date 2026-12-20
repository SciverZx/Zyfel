import Phaser from 'phaser';
import { createSfx } from '../audio/sfx.js';

export default class SfxTestScene extends Phaser.Scene {
  constructor() {
    super('SfxTest');
  }

  create() {
    this.sfx = createSfx(this.game);
    this.names = this.sfx.names;
    this.selectedIdx = 0;
    this.testPitch = 1.0;

    this.add.rectangle(0, 0, 640, 360, 0x1a1c2c).setOrigin(0, 0);

    // Bangun semua objek tampilan lebih dulu sebelum refreshView()
    this.hintText = this.add.text(16, 12, 'Klik atau tekan tombol dulu untuk mengaktifkan suara', {
      fontSize: '12px',
      color: '#fff4c8',
    });

    this.statusText = this.add.text(16, 32, '', {
      fontSize: '11px',
      color: '#80f8a0',
    });

    this.itemTexts = [];
    const perCol = 11;
    for (let i = 0; i < this.names.length; i += 1) {
      const col = Math.floor(i / perCol);
      const row = i % perCol;
      const t = this.add.text(24 + col * 210, 62 + row * 22, this.names[i], {
        fontSize: '12px',
        color: '#d0d8e8',
      });
      this.itemTexts.push(t);
    }

    this.controlsText = this.add.text(
      16,
      320,
      'Atas/Bawah: pilih | Enter/Spasi: mainkan | Kiri/Kanan: pitch (0.7-1.5) | M: mute',
      { fontSize: '11px', color: '#9aa4b8' }
    );

    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.ENTER,
    ]);

    this.input.keyboard.on('keydown', (event) => {
      this.handleKey(event);
    });

    this.events.once('shutdown', () => {
      if (this.sfx) {
        this.sfx.destroy();
        this.sfx = null;
      }
    });

    this.refreshView();
  }

  handleKey(event) {
    const code = event.code;
    if (code === 'ArrowUp') {
      this.selectedIdx = (this.selectedIdx - 1 + this.names.length) % this.names.length;
    } else if (code === 'ArrowDown') {
      this.selectedIdx = (this.selectedIdx + 1) % this.names.length;
    } else if (code === 'ArrowLeft') {
      this.testPitch = Math.max(0.7, Math.round((this.testPitch - 0.1) * 10) / 10);
    } else if (code === 'ArrowRight') {
      this.testPitch = Math.min(1.5, Math.round((this.testPitch + 0.1) * 10) / 10);
    } else if (code === 'Enter' || code === 'Space') {
      this.sfx.play(this.names[this.selectedIdx], { pitch: this.testPitch });
    } else if (code === 'KeyM') {
      this.sfx.setMuted(!this.sfx.isMuted());
    } else {
      return;
    }
    this.refreshView();
  }

  refreshView() {
    for (let i = 0; i < this.itemTexts.length; i += 1) {
      const selected = i === this.selectedIdx;
      this.itemTexts[i].setText(`${selected ? '> ' : '  '}${this.names[i]}`);
      this.itemTexts[i].setColor(selected ? '#f8e070' : '#d0d8e8');
    }
    this.statusText.setText(
      `Dipilih: ${this.names[this.selectedIdx]} | Pitch: ${this.testPitch.toFixed(1)} | Suara: ${this.sfx.isMuted() ? 'mati' : 'nyala'}`
    );
  }
}

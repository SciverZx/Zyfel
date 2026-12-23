import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.selectedIndex = 0;
    this.exitOverlayOpen = false;
    this.starting = false;

    this.add.text(cx, cy - 78, 'ZYFEL', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#f8d040',
      stroke: '#1a1410',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.buttonSpecs = [
      { id: 'start', label: 'Mulai', y: cy + 8 },
      { id: 'exit', label: 'Keluar', y: cy + 54 },
    ];
    this.buttonW = 190;
    this.buttonH = 34;

    this.buttonGraphics = this.add.graphics().setDepth(1);
    this.buttons = this.buttonSpecs.map((spec, idx) => {
      const hitArea = this.add.rectangle(cx, spec.y, this.buttonW, this.buttonH, 0x000000, 0)
        .setDepth(3)
        .setInteractive({ useHandCursor: true });
      const label = this.add.text(cx, spec.y, spec.label, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#f4f0e0',
        stroke: '#1a1410',
        strokeThickness: 3,
      }).setOrigin(0.5).setDepth(2);

      hitArea.on('pointerover', () => {
        if (this.exitOverlayOpen || this.starting) return;
        if (this.selectedIndex !== idx) {
          this.selectedIndex = idx;
          this.redrawButtons();
        }
      });

      hitArea.on('pointerdown', (_pointer, _lx, _ly, event) => {
        if (event && typeof event.stopPropagation === 'function') {
          event.stopPropagation();
        }
        if (this.exitOverlayOpen || this.starting) return;
        this.selectedIndex = idx;
        this.confirmSelection();
      });

      return { spec, hitArea, label };
    });

    this.hintText = this.add.text(cx, cy + 98, 'W/S atau Panah: pilih | Enter/Spasi: konfirmasi', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#a8a8b8',
      stroke: '#1a1410',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    this.redrawButtons();

    // Exit fallback overlay (shown when browser blocks window.close())
    this.exitBackdrop = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0e0c18, 0.88)
      .setDepth(10)
      .setInteractive()
      .setVisible(false);
    this.exitBackdrop.on('pointerdown', (_pointer, _lx, _ly, event) => {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
    });

    this.exitBox = this.add.graphics().setDepth(11).setVisible(false);
    const boxW = 360;
    const boxH = 128;
    const boxX = Math.round(cx - boxW / 2);
    const boxY = Math.round(cy - boxH / 2);
    this.exitBox.fillStyle(0x1e1c2b, 0.96);
    this.exitBox.fillRect(boxX, boxY, boxW, boxH);
    this.exitBox.lineStyle(2, 0xf8e070, 1);
    this.exitBox.strokeRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2);

    this.exitMsg = this.add.text(cx, cy - 22, 'Kamu bisa menutup tab browser ini', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f4f0e0',
      stroke: '#1a1410',
      strokeThickness: 3,
      align: 'center',
    }).setOrigin(0.5).setDepth(12).setVisible(false);

    this.exitBtnY = cy + 28;
    this.exitBtnW = 140;
    this.exitBtnH = 32;
    this.exitBtnGraphics = this.add.graphics().setDepth(12).setVisible(false);
    this.exitBtnHit = this.add.rectangle(cx, this.exitBtnY, this.exitBtnW, this.exitBtnH, 0x000000, 0)
      .setDepth(14)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.exitBtnLabel = this.add.text(cx, this.exitBtnY, 'Kembali', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#fff4c8',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(13).setVisible(false);

    this.redrawExitButton(false);

    this.exitBtnHit.on('pointerover', () => {
      if (!this.exitOverlayOpen) return;
      this.redrawExitButton(true);
    });
    this.exitBtnHit.on('pointerout', () => {
      if (!this.exitOverlayOpen) return;
      this.redrawExitButton(false);
    });
    this.exitBtnHit.on('pointerdown', (_pointer, _lx, _ly, event) => {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
      if (!this.exitOverlayOpen) return;
      this.setExitOverlayVisible(false);
    });

    this.onKeyDown = (event) => {
      const code = event?.code;
      if (code === 'Tab' || code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') {
        if (typeof event.preventDefault === 'function') {
          event.preventDefault();
        }
      }
      if (this.starting) return;

      if (this.exitOverlayOpen) {
        if (code === 'Enter' || code === 'Space' || code === 'Escape') {
          this.setExitOverlayVisible(false);
        }
        return;
      }

      if (code === 'ArrowUp' || code === 'KeyW') {
        this.selectedIndex = (this.selectedIndex - 1 + this.buttonSpecs.length) % this.buttonSpecs.length;
        this.redrawButtons();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.selectedIndex = (this.selectedIndex + 1) % this.buttonSpecs.length;
        this.redrawButtons();
      } else if (code === 'Enter' || code === 'Space') {
        this.confirmSelection();
      }
    };
    this.input.keyboard.on('keydown', this.onKeyDown);

    this.events.once('shutdown', () => {
      if (this.input?.keyboard && this.onKeyDown) {
        this.input.keyboard.off('keydown', this.onKeyDown);
      }
      this.onKeyDown = null;
      this.exitBackdrop?.removeAllListeners();
      this.exitBtnHit?.removeAllListeners();
      for (const b of this.buttons) {
        b.hitArea?.removeAllListeners();
      }
    });
  }

  redrawButtons() {
    const cx = GAME_WIDTH / 2;
    const g = this.buttonGraphics;
    g.clear();
    for (let i = 0; i < this.buttonSpecs.length; i += 1) {
      const spec = this.buttonSpecs[i];
      const active = i === this.selectedIndex;
      const x = Math.round(cx - this.buttonW / 2);
      const y = Math.round(spec.y - this.buttonH / 2);
      const isExit = spec.id === 'exit';
      const fill = active ? (isExit ? 0x5c2e2e : 0x3b4e32) : 0x242230;
      const border = active ? 0xf8e070 : 0x6e6a7c;
      g.fillStyle(fill, 0.95);
      g.fillRect(x, y, this.buttonW, this.buttonH);
      g.lineStyle(2, border, 1);
      g.strokeRect(x + 1, y + 1, this.buttonW - 2, this.buttonH - 2);
      this.buttons[i]?.label?.setColor(active ? '#fff4c8' : '#d8d0b8');
    }
  }

  redrawExitButton(hovered) {
    const cx = GAME_WIDTH / 2;
    const x = Math.round(cx - this.exitBtnW / 2);
    const y = Math.round(this.exitBtnY - this.exitBtnH / 2);
    const g = this.exitBtnGraphics;
    g.clear();
    g.fillStyle(hovered ? 0x3f6b36 : 0x2c4e28, 0.96);
    g.fillRect(x, y, this.exitBtnW, this.exitBtnH);
    g.lineStyle(2, hovered ? 0xf8e070 : 0x64d86b, 1);
    g.strokeRect(x + 1, y + 1, this.exitBtnW - 2, this.exitBtnH - 2);
  }

  setExitOverlayVisible(visible) {
    this.exitOverlayOpen = Boolean(visible);
    this.exitBackdrop.setVisible(this.exitOverlayOpen);
    this.exitBox.setVisible(this.exitOverlayOpen);
    this.exitMsg.setVisible(this.exitOverlayOpen);
    this.exitBtnGraphics.setVisible(this.exitOverlayOpen);
    this.exitBtnHit.setVisible(this.exitOverlayOpen);
    this.exitBtnLabel.setVisible(this.exitOverlayOpen);
  }

  confirmSelection() {
    const spec = this.buttonSpecs[this.selectedIndex];
    if (!spec) return;
    if (spec.id === 'start') {
      this.starting = true;
      this.scene.start('Game');
    } else if (spec.id === 'exit') {
      try {
        window.close();
      } catch {
        // Browser blocked window.close()
      }
      if (!window.closed) {
        this.setExitOverlayVisible(true);
      }
    }
  }
}

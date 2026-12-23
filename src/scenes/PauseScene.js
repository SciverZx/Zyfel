import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

const PAUSE_INPUT_DELAY_MS = 120;

export default class PauseScene extends Phaser.Scene {
  constructor() { super('Pause'); }

  init(data) {
    this.gameScene = data?.gameScene ?? null;
    this.selectedIndex = 0;
    this.shownAtMs = 0;
    this.closing = false;
  }

  create() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.selectedIndex = 0;
    this.shownAtMs = this.time.now;
    this.closing = false;

    this.backdrop = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0e0c18, 0.72)
      .setDepth(0)
      .setInteractive();
    this.backdrop.on('pointerdown', (_pointer, _lx, _ly, event) => {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
    });

    const boxW = 268;
    const boxH = 192;
    const boxX = Math.round(cx - boxW / 2);
    const boxY = Math.round(cy - boxH / 2);

    this.panelBox = this.add.graphics().setDepth(1);
    this.panelBox.fillStyle(0x1e1c2b, 0.96);
    this.panelBox.fillRect(boxX, boxY, boxW, boxH);
    this.panelBox.lineStyle(2, 0xf8e070, 1);
    this.panelBox.strokeRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2);

    this.titleText = this.add.text(cx, cy - 58, 'PAUSE', {
      fontFamily: 'monospace',
      fontSize: '30px',
      color: '#f8d040',
      stroke: '#1a1410',
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(2);

    this.buttonSpecs = [
      { id: 'resume', label: 'Lanjutkan', y: cy - 4 },
      { id: 'title', label: 'Menu Utama', y: cy + 40 },
    ];
    this.buttonW = 188;
    this.buttonH = 34;

    this.buttonGraphics = this.add.graphics().setDepth(2);
    this.buttons = this.buttonSpecs.map((spec, idx) => {
      const hitArea = this.add.rectangle(cx, spec.y, this.buttonW, this.buttonH, 0x000000, 0)
        .setDepth(4)
        .setInteractive({ useHandCursor: true });
      const label = this.add.text(cx, spec.y, spec.label, {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: '#f4f0e0',
        stroke: '#1a1410',
        strokeThickness: 3,
      }).setOrigin(0.5).setDepth(3);

      hitArea.on('pointerover', () => {
        if (!this.isInputAllowed() || this.closing) return;
        if (this.selectedIndex !== idx) {
          this.selectedIndex = idx;
          this.playSfx('ui_tick');
          this.redrawButtons();
        }
      });

      hitArea.on('pointerdown', (_pointer, _lx, _ly, event) => {
        if (event && typeof event.stopPropagation === 'function') {
          event.stopPropagation();
        }
        if (!this.isInputAllowed() || this.closing) return;
        this.selectedIndex = idx;
        this.confirmSelection();
      });

      return { spec, hitArea, label };
    });

    this.hintText = this.add.text(cx, cy + 78, 'W/S: pilih | Enter: ok | Esc: lanjut', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#a8a8b8',
      stroke: '#1a1410',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    this.redrawButtons();

    this.onKeyDown = (event) => {
      const code = event?.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Enter' ||
        code === 'Space' ||
        code === 'Escape' ||
        code === 'Tab'
      ) {
        if (typeof event.preventDefault === 'function') {
          event.preventDefault();
        }
      }
      if (event?.repeat) return;
      if (!this.isInputAllowed() || this.closing) return;

      if (code === 'Escape') {
        this.resumeGame();
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        this.selectedIndex = (this.selectedIndex + this.buttons.length - 1) % this.buttons.length;
        this.playSfx('ui_tick');
        this.redrawButtons();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.selectedIndex = (this.selectedIndex + 1) % this.buttons.length;
        this.playSfx('ui_tick');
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
      this.backdrop?.removeAllListeners();
      if (this.buttons) {
        for (const btn of this.buttons) {
          btn.hitArea?.removeAllListeners();
        }
      }
      this.gameScene = null;
      this.closing = false;
    });
  }

  isInputAllowed() {
    return (this.time.now - this.shownAtMs) >= PAUSE_INPUT_DELAY_MS;
  }

  playSfx(name) {
    const sfx = this.gameScene?.sfx ?? this.registry.get('sfx');
    if (sfx) sfx.play(name);
  }

  redrawButtons() {
    const cx = GAME_WIDTH / 2;
    const g = this.buttonGraphics;
    g.clear();
    for (let i = 0; i < this.buttons.length; i += 1) {
      const btn = this.buttons[i];
      const selected = i === this.selectedIndex;
      const x = Math.round(cx - this.buttonW / 2);
      const y = Math.round(btn.spec.y - this.buttonH / 2);
      if (btn.spec.id === 'resume') {
        g.fillStyle(selected ? 0x3f6b36 : 0x2c4e28, 0.96);
        g.fillRect(x, y, this.buttonW, this.buttonH);
        g.lineStyle(2, selected ? 0xf8e070 : 0x64d86b, 1);
      } else {
        g.fillStyle(selected ? 0x5c3e32 : 0x3b2a26, 0.96);
        g.fillRect(x, y, this.buttonW, this.buttonH);
        g.lineStyle(2, selected ? 0xf8e070 : 0x9b7a62, 1);
      }
      g.strokeRect(x + 1, y + 1, this.buttonW - 2, this.buttonH - 2);
      btn.label.setColor(selected ? '#fff4c8' : '#d8d2c0');
    }
  }

  confirmSelection() {
    const spec = this.buttonSpecs[this.selectedIndex];
    if (!spec) return;
    if (spec.id === 'resume') {
      this.resumeGame();
    } else if (spec.id === 'title') {
      this.returnToTitle();
    }
  }

  resumeGame() {
    if (this.closing) return;
    this.closing = true;
    this.playSfx('ui_tick');

    if (this.gameScene && typeof this.gameScene.resumeFromPause === 'function') {
      this.gameScene.resumeFromPause();
      return;
    }

    if (this.scene.isActive('Pause')) {
      this.scene.stop('Pause');
    }
    if (this.scene.isPaused('Game')) {
      this.scene.resume('Game');
    }
    if (this.scene.isPaused('UI')) {
      this.scene.resume('UI');
    }
  }

  returnToTitle() {
    if (this.closing) return;
    this.closing = true;
    this.playSfx('ui_open');

    if (this.gameScene && typeof this.gameScene.returnToTitle === 'function') {
      this.gameScene.returnToTitle();
      return;
    }

    if (this.scene.isActive('Pause')) {
      this.scene.stop('Pause');
    }
    if (this.scene.isActive('UI') || this.scene.isPaused('UI')) {
      this.scene.stop('UI');
    }
    if (this.scene.isActive('Game') || this.scene.isPaused('Game')) {
      this.scene.stop('Game');
    }
    this.scene.start('Title');
  }
}

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, GAMEOVER_INPUT_DELAY_MS } from '../config.js';
import { canAcceptGameOverInput } from '../logic/death.js';

export default class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOver'); }

  init(data) {
    this.killedByText = data?.killedByText ?? 'Kamu pingsan';
    this.coinLossText = data?.coinLossText ?? 'Tidak ada koin yang hilang';
    this.lost = Number.isFinite(data?.lost) ? data.lost : 0;
    this.gameScene = data?.gameScene ?? null;
    this.selectedIndex = 0;
    this.confirmed = false;
    this.shownAtMs = 0;
    this.inputReady = false;
    this.buttons = [];
  }

  create() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.shownAtMs = this.time.now;
    this.inputReady = canAcceptGameOverInput(this.time.now, this.shownAtMs, GAMEOVER_INPUT_DELAY_MS);
    this.confirmed = false;
    this.selectedIndex = 0;

    this.backdrop = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0e0c14, 0.78)
      .setDepth(0)
      .setInteractive();
    this.backdrop.on('pointerdown', (_pointer, _lx, _ly, event) => {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
    });

    this.titleText = this.add.text(cx, cy - 78, 'Game Over', {
      fontFamily: 'monospace',
      fontSize: '42px',
      color: '#d84838',
      stroke: '#1a1410',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(2);

    this.killedByLabel = this.add.text(cx, cy - 30, this.killedByText, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f4f0e0',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(2);

    this.coinLossLabel = this.add.text(cx, cy - 8, this.coinLossText, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#f8d040',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(2);

    this.buttonSpecs = [
      { id: 'respawn', label: 'Respawn', y: cy + 38 },
      { id: 'menu', label: 'Menu Utama', y: cy + 84 },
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
        if (!this.isInputAllowed() || this.confirmed) return;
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
        if (!this.isInputAllowed() || this.confirmed) return;
        this.selectedIndex = idx;
        this.confirmSelection();
      });

      return { spec, hitArea, label };
    });

    this.hintText = this.add.text(cx, cy + 122, 'W/S atau Panah: pilih | Enter/Spasi: konfirmasi', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#a8a8b8',
      stroke: '#1a1410',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    this.onKeyDown = (event) => {
      const code = event?.code;
      if (code === 'Tab' || code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') {
        if (typeof event.preventDefault === 'function') {
          event.preventDefault();
        }
      }
      if (!this.isInputAllowed() || this.confirmed) return;

      if (code === 'ArrowUp' || code === 'KeyW') {
        this.moveSelection(-1);
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.moveSelection(1);
      } else if (code === 'Enter' || code === 'Space') {
        this.confirmSelection();
      }
    };

    this.input.keyboard.on('keydown', this.onKeyDown);
    this.events.once('shutdown', () => {
      if (this.onKeyDown && this.input?.keyboard) {
        this.input.keyboard.off('keydown', this.onKeyDown);
      }
      this.onKeyDown = null;
      this.buttons = [];
      this.gameScene = null;
    });

    this.redrawButtons();
  }

  isInputAllowed() {
    return canAcceptGameOverInput(this.time.now, this.shownAtMs, GAMEOVER_INPUT_DELAY_MS);
  }

  playSfx(name) {
    const sfx = this.gameScene?.sfx ?? this.registry.get('sfx');
    if (sfx) sfx.play(name);
  }

  moveSelection(delta) {
    const count = this.buttons.length;
    if (count === 0) return;
    const next = (this.selectedIndex + delta + count) % count;
    if (next !== this.selectedIndex) {
      this.selectedIndex = next;
      this.playSfx('ui_tick');
      this.redrawButtons();
    }
  }

  confirmSelection() {
    if (this.confirmed) return;
    const chosen = this.buttons[this.selectedIndex]?.spec?.id;
    if (!chosen) return;
    this.confirmed = true;

    const targetGame = this.gameScene ?? this.scene.get('Game');
    if (chosen === 'respawn') {
      this.playSfx('ui_open');
      this.scene.stop('GameOver');
      if (targetGame && typeof targetGame.respawnPlayer === 'function') {
        targetGame.respawnPlayer();
      }
    } else if (chosen === 'menu') {
      this.scene.stop('GameOver');
      if (targetGame && typeof targetGame.returnToTitle === 'function') {
        targetGame.returnToTitle();
      } else {
        this.scene.stop('UI');
        this.scene.stop('Game');
        this.scene.start('Title');
      }
    }
  }

  redrawButtons() {
    if (!this.buttonGraphics) return;
    const cx = GAME_WIDTH / 2;
    const w = this.buttonW;
    const h = this.buttonH;
    const ready = this.isInputAllowed();
    const alpha = ready ? 1 : 0.45;
    const g = this.buttonGraphics;
    g.clear();

    for (let i = 0; i < this.buttons.length; i += 1) {
      const btn = this.buttons[i];
      const selected = i === this.selectedIndex;
      const fill = selected ? 0x6c4226 : 0x2c2018;
      const border = selected ? 0xf8d040 : 0x7c7084;
      const x = Math.round(cx - w / 2);
      const y = Math.round(btn.spec.y - h / 2);

      g.fillStyle(fill, 0.94 * alpha);
      g.fillRect(x, y, w, h);
      g.lineStyle(selected ? 3 : 2, border, alpha);
      g.strokeRect(x, y, w, h);

      btn.label.setColor(selected ? '#f8d040' : '#f4f0e0');
      btn.label.setAlpha(alpha);
    }
  }

  update() {
    const ready = this.isInputAllowed();
    if (ready !== this.inputReady) {
      this.inputReady = ready;
      this.redrawButtons();
    }
  }
}

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, GAMEOVER_INPUT_DELAY_MS } from '../config.js';
import { formatCoins } from '../logic/coins.js';
import { canAcceptGameOverInput } from '../logic/death.js';

function formatElapsedTime(totalSec) {
  const s = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}j ${remMins}m ${secs}d`;
  }
  return mins > 0 ? `${mins}m ${secs}d` : `${secs}d`;
}

export default class WinScene extends Phaser.Scene {
  constructor() { super('Win'); }

  init(data) {
    this.gameScene = data?.gameScene ?? null;
    this.elapsedSec = Number.isFinite(data?.elapsedSec) ? data.elapsedSec : 0;
    this.coins = Number.isFinite(data?.coins) ? data.coins : 0;
    this.shownAtMs = 0;
    this.confirmed = false;
    this.buttonHovered = false;
  }

  create() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.shownAtMs = this.time.now;
    this.confirmed = false;
    this.buttonHovered = false;
    this.playSfx('win');

    this.backdrop = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0e0c18, 0.88)
      .setDepth(0)
      .setInteractive();
    this.backdrop.on('pointerdown', (_pointer, _lx, _ly, event) => {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
    });

    this.titleText = this.add.text(cx, cy - 82, 'MENANG!', {
      fontFamily: 'monospace',
      fontSize: '44px',
      color: '#f8d040',
      stroke: '#1a1410',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(2);

    this.subtitleText = this.add.text(cx, cy - 34, 'Zyfel Core berhasil didapatkan!', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#64d86b',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(2);

    this.statsText = this.add.text(
      cx,
      cy - 4,
      `Waktu: ${formatElapsedTime(this.elapsedSec)}  |  Koin: ${formatCoins(this.coins)}`,
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f4f0e0',
        stroke: '#1a1410',
        strokeThickness: 3,
      }
    ).setOrigin(0.5).setDepth(2);

    this.buttonW = 200;
    this.buttonH = 36;
    this.buttonY = cy + 54;
    this.buttonGraphics = this.add.graphics().setDepth(1);
    this.buttonHit = this.add.rectangle(cx, this.buttonY, this.buttonW, this.buttonH, 0x000000, 0)
      .setDepth(3)
      .setInteractive({ useHandCursor: true });
    this.buttonLabel = this.add.text(cx, this.buttonY, 'Menu Utama', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#fff4c8',
      stroke: '#1a1410',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(2);

    this.redrawButton();

    this.buttonHit.on('pointerover', () => {
      if (!this.isInputAllowed() || this.confirmed) return;
      if (!this.buttonHovered) {
        this.buttonHovered = true;
        this.playSfx('ui_tick');
        this.redrawButton();
      }
    });
    this.buttonHit.on('pointerout', () => {
      if (this.buttonHovered) {
        this.buttonHovered = false;
        this.redrawButton();
      }
    });
    this.buttonHit.on('pointerdown', (_pointer, _lx, _ly, event) => {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
      if (!this.isInputAllowed() || this.confirmed) return;
      this.confirmReturnToTitle();
    });

    this.hintText = this.add.text(cx, cy + 104, 'Enter / Spasi atau klik untuk kembali ke Title', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#a8a8b8',
      stroke: '#1a1410',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    this.onKeyDown = (event) => {
      const code = event?.code;
      if (code === 'Tab' || code === 'Space' || code === 'Enter') {
        if (typeof event.preventDefault === 'function') {
          event.preventDefault();
        }
      }
      if (!this.isInputAllowed() || this.confirmed) return;
      if (code === 'Enter' || code === 'Space') {
        this.confirmReturnToTitle();
      }
    };
    this.input.keyboard.on('keydown', this.onKeyDown);

    this.events.once('shutdown', () => {
      if (this.input?.keyboard && this.onKeyDown) {
        this.input.keyboard.off('keydown', this.onKeyDown);
      }
      this.onKeyDown = null;
      this.buttonHit?.removeAllListeners();
      this.backdrop?.removeAllListeners();
      this.gameScene = null;
      this.confirmed = false;
    });
  }

  isInputAllowed() {
    return canAcceptGameOverInput(this.time.now, this.shownAtMs, GAMEOVER_INPUT_DELAY_MS);
  }

  playSfx(name) {
    const sfx = this.gameScene?.sfx ?? this.registry.get('sfx');
    if (sfx) sfx.play(name);
  }

  redrawButton() {
    const cx = GAME_WIDTH / 2;
    const x = Math.round(cx - this.buttonW / 2);
    const y = Math.round(this.buttonY - this.buttonH / 2);
    const g = this.buttonGraphics;
    g.clear();
    g.fillStyle(this.buttonHovered ? 0x3f6b36 : 0x2c4e28, 0.96);
    g.fillRect(x, y, this.buttonW, this.buttonH);
    g.lineStyle(2, this.buttonHovered ? 0xf8e070 : 0x64d86b, 1);
    g.strokeRect(x + 1, y + 1, this.buttonW - 2, this.buttonH - 2);
  }

  confirmReturnToTitle() {
    if (this.confirmed) return;
    this.confirmed = true;
    this.playSfx('ui_open');

    if (this.gameScene && typeof this.gameScene.returnToTitle === 'function') {
      this.gameScene.returnToTitle();
      return;
    }

    if (this.scene.isActive('UI') || this.scene.isPaused('UI')) {
      this.scene.stop('UI');
    }
    if (this.scene.isActive('Game') || this.scene.isPaused('Game')) {
      this.scene.stop('Game');
    }
    this.scene.stop('Win');
    this.scene.start('Title');
  }
}

import Phaser from 'phaser';
import handAnchorsDefault from '../data/handAnchors.json';
import { ITEMS } from '../data/items.js';
import {
  PLAYER_W,
  PLAYER_H,
  HAND_FALLBACK_ANCHOR,
  HELD_TOOL_SCALE,
  HELD_BLOCK_SCALE,
} from '../config.js';
import { getAnchor, getHeldTransform } from '../logic/heldItem.js';

const STORAGE_KEY = 'zyfel_anchor_draft';
const PREVIEW_SCALE = 5;
const SHEETS = ['player', 'player_crouch'];
const SHEET_FRAME_COUNTS = { player: 15, player_crouch: 8 };
const PREVIEW_ITEMS = [
  'pickaxe_wood',
  'pickaxe_copper',
  'axe',
  'hoe',
  'sword_wood',
  'sword_copper',
  'dirt',
  'wood',
];

function cloneAnchors(data) {
  return JSON.parse(JSON.stringify(data));
}

function loadDraftAnchors() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia atau korup
  }
  return cloneAnchors(handAnchorsDefault);
}

function saveDraftAnchors(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

export default class AnchorEditorScene extends Phaser.Scene {
  constructor() {
    super('AnchorEditor');
  }

  create() {
    this.anchors = loadDraftAnchors();
    this.sheetIdx = 0;
    this.frameIdx = 0;
    this.itemIdx = 0;
    this.facing = 1;
    this.playing = false;
    this.playTimer = 0;
    this.playStep = 0;
    this.statusTextValue = '';
    this.statusTimer = 0;

    // Koordinat frame pratinjau 5x (160x320) di kiri layar
    this.frameX = 56;
    this.frameY = 20;

    this.add.rectangle(0, 0, 640, 360, 0x1a1c2c).setOrigin(0, 0);
    this.frameBg = this.add.rectangle(
      this.frameX,
      this.frameY,
      PLAYER_W * PREVIEW_SCALE,
      PLAYER_H * PREVIEW_SCALE,
      0x29366f
    ).setOrigin(0, 0).setStrokeStyle(1, 0x566c86);

    // Semua objek tampilan dibuat lebih dulu sebelum refreshView() dipanggil
    this.previewSprite = this.add.sprite(this.frameX, this.frameY, 'player', 0)
      .setOrigin(0, 0)
      .setScale(PREVIEW_SCALE)
      .setDepth(2);

    this.previewItem = this.textures.exists('items')
      ? this.add.image(this.frameX, this.frameY, 'items', 0).setDepth(3)
      : null;

    this.anchorMarker = this.add.graphics().setDepth(4);

    this.infoText = this.add.text(244, 18, '', {
      fontSize: '12px',
      color: '#f4f0e0',
      lineSpacing: 4,
    }).setDepth(5);

    this.helpText = this.add.text(244, 178, [
      'Kontrol Editor Anchor:',
      'Kiri / Kanan : frame sebelumnya / berikutnya',
      'Tab          : ganti sheet (player / crouch)',
      'W / A / S / D: geser anchor 1 px',
      'Q / E        : putar -5 / +5 derajat',
      '[ / ]        : ganti item pratinjau',
      'F            : balik hadap kiri / kanan',
      'H            : sembunyikan (hidden) on/off',
      'P            : salin anchor frame sebelumnya',
      'Spasi        : putar / stop animasi',
      'R            : reset draft ke handAnchors.json',
      'S            : unduh handAnchors.json',
    ].join('\n'), {
      fontSize: '11px',
      color: '#c8d0e0',
      lineSpacing: 3,
    }).setDepth(5);

    this.statusText = this.add.text(244, 336, '', {
      fontSize: '11px',
      color: '#80f8a0',
    }).setDepth(5);

    // Tangkap input keyboard (preventDefault pada Tab dan Spasi agar fokus browser tidak pindah)
    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.TAB,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
    ]);

    this.input.keyboard.on('keydown', (event) => {
      this.handleKey(event);
    });

    this.refreshView();
  }

  getSheetKey() {
    return SHEETS[this.sheetIdx];
  }

  getMaxFrames() {
    return SHEET_FRAME_COUNTS[this.getSheetKey()];
  }

  ensureEntry(sheetKey, frameIdx) {
    if (!this.anchors[sheetKey]) this.anchors[sheetKey] = {};
    const k = String(frameIdx);
    if (!this.anchors[sheetKey][k]) {
      this.anchors[sheetKey][k] = {
        x: HAND_FALLBACK_ANCHOR.x,
        y: HAND_FALLBACK_ANCHOR.y,
        angle: HAND_FALLBACK_ANCHOR.angle,
      };
    }
    return this.anchors[sheetKey][k];
  }

  setStatus(msg) {
    this.statusTextValue = msg;
    this.statusTimer = 1.6;
    if (this.statusText) {
      this.statusText.setText(msg);
    }
  }

  downloadJson() {
    try {
      const blob = new Blob([JSON.stringify(this.anchors, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'handAnchors.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      this.setStatus('handAnchors.json diunduh.');
    } catch {
      this.setStatus('Gagal mengunduh file.');
    }
  }

  handleKey(event) {
    const code = event.code;
    const sheetKey = this.getSheetKey();
    const maxFrames = this.getMaxFrames();
    const entry = this.ensureEntry(sheetKey, this.frameIdx);
    let dirty = false;

    if (code === 'ArrowLeft') {
      this.playing = false;
      this.frameIdx = (this.frameIdx - 1 + maxFrames) % maxFrames;
    } else if (code === 'ArrowRight') {
      this.playing = false;
      this.frameIdx = (this.frameIdx + 1) % maxFrames;
    } else if (code === 'Tab') {
      this.playing = false;
      this.sheetIdx = (this.sheetIdx + 1) % SHEETS.length;
      this.frameIdx = 0;
    } else if (code === 'KeyW') {
      entry.y = Math.max(0, entry.y - 1);
      dirty = true;
    } else if (code === 'KeyS') {
      // S: geser bawah (dan jika Ctrl+S, unduh file? Instruksi menyebut S = unduh file!
      // Jadi W/A/S/D geser 1 px — agar tidak bentrok, ikuti Shift+S atau unduh lewat tombol S bila bukan geser.
      // Instruksi pengguna: "W/A/S/D = geser anchor 1 piksel; ... S = unduh file handAnchors.json"
      // Di sini: jika event.shiftKey -> unduh? Tidak, lebih aman tampilkan keduanya jelas:
      // Tahan Ctrl/Shift+S tidak mengganggu WASD, tapi untuk memenuhi instruksi literal "S = unduh",
      // kita pakai tombol S untuk geser bawah, dan Shift+S / tombol klik / D-down?
      // Mari cek kembali: pengguna menulis S untuk dua aksi (WASD dan S=unduh).
      // Jika user menekan S dengan Ctrl/Shift atau klik teks Unduh, unduh berjalan.
      if (event.ctrlKey || event.metaKey || event.shiftKey) {
        event.preventDefault();
        this.downloadJson();
      } else {
        entry.y = Math.min(PLAYER_H, entry.y + 1);
        dirty = true;
      }
    } else if (code === 'KeyA') {
      entry.x = Math.max(0, entry.x - 1);
      dirty = true;
    } else if (code === 'KeyD') {
      entry.x = Math.min(PLAYER_W, entry.x + 1);
      dirty = true;
    } else if (code === 'KeyQ') {
      entry.angle = Math.max(-360, (entry.angle ?? 0) - 5);
      dirty = true;
    } else if (code === 'KeyE') {
      entry.angle = Math.min(360, (entry.angle ?? 0) + 5);
      dirty = true;
    } else if (code === 'BracketLeft') {
      this.itemIdx = (this.itemIdx - 1 + PREVIEW_ITEMS.length) % PREVIEW_ITEMS.length;
    } else if (code === 'BracketRight') {
      this.itemIdx = (this.itemIdx + 1) % PREVIEW_ITEMS.length;
    } else if (code === 'KeyF') {
      this.facing *= -1;
    } else if (code === 'KeyH') {
      entry.hidden = !entry.hidden;
      dirty = true;
    } else if (code === 'KeyP') {
      const prevIdx = (this.frameIdx - 1 + maxFrames) % maxFrames;
      const prev = getAnchor(this.anchors, sheetKey, prevIdx, HAND_FALLBACK_ANCHOR);
      entry.x = prev.x;
      entry.y = prev.y;
      entry.angle = prev.angle;
      if (prev.hidden) entry.hidden = true;
      else delete entry.hidden;
      dirty = true;
      this.setStatus(`Disalin dari frame ${prevIdx}.`);
    } else if (code === 'Space') {
      this.playing = !this.playing;
      this.playTimer = 0;
      this.playStep = 0;
    } else if (code === 'KeyR') {
      this.anchors = cloneAnchors(handAnchorsDefault);
      dirty = true;
      this.setStatus('Draft direset ke handAnchors.json.');
    } else {
      return;
    }

    if (dirty) {
      saveDraftAnchors(this.anchors);
    }
    this.refreshView();
  }

  update(_time, delta) {
    const dt = Math.min(0.1, delta / 1000);
    if (this.statusTimer > 0) {
      this.statusTimer = Math.max(0, this.statusTimer - dt);
      if (this.statusTimer === 0 && this.statusText) {
        this.statusText.setText('');
      }
    }

    if (!this.playing) return;

    const sheetKey = this.getSheetKey();
    const seq = sheetKey === 'player' ? [10, 11, 12, 13] : [0, 1];
    const stepDuration = sheetKey === 'player' ? 0.12 : 0.3;

    this.playTimer += dt;
    if (this.playTimer >= stepDuration) {
      this.playTimer = 0;
      this.playStep = (this.playStep + 1) % seq.length;
      this.frameIdx = seq[this.playStep];
      this.refreshView();
    }
  }

  refreshView() {
    const sheetKey = this.getSheetKey();
    const itemId = PREVIEW_ITEMS[this.itemIdx];
    const itemDef = ITEMS[itemId];
    const anchor = getAnchor(this.anchors, sheetKey, this.frameIdx, HAND_FALLBACK_ANCHOR);
    const isToolOrWeapon = itemDef.heldStyle === 'tool' || itemDef.heldStyle === 'weapon';
    const itemScale = (isToolOrWeapon ? HELD_TOOL_SCALE : HELD_BLOCK_SCALE) * PREVIEW_SCALE;

    this.previewSprite.setTexture(sheetKey, this.frameIdx);
    this.previewSprite.setFlipX(this.facing < 0);

    const t = getHeldTransform({
      frameLeft: this.frameX,
      frameTop: this.frameY,
      frameW: PLAYER_W * PREVIEW_SCALE,
      anchor: {
        x: anchor.x * PREVIEW_SCALE,
        y: anchor.y * PREVIEW_SCALE,
        angle: anchor.angle,
      },
      facing: this.facing,
      grip: itemDef.grip ?? { x: 0.5, y: 0.5 },
    });

    if (this.previewItem) {
      if (anchor.hidden) {
        this.previewItem.setVisible(false);
      } else {
        this.previewItem.setVisible(true);
        this.previewItem.setFrame(itemDef.iconFrame);
        this.previewItem.setOrigin(t.originX, t.originY);
        this.previewItem.setFlipX(t.flipX);
        this.previewItem.setScale(itemScale);
        this.previewItem.setAngle(t.angleDeg);
        this.previewItem.setPosition(Math.round(t.x), Math.round(t.y));
      }
    }

    this.anchorMarker.clear();
    this.anchorMarker.fillStyle(anchor.hidden ? 0xe04848 : 0xff40ff, 1);
    this.anchorMarker.fillCircle(Math.round(t.x), Math.round(t.y), 3);

    this.infoText.setText([
      `Sheet  : ${sheetKey}`,
      `Frame  : ${this.frameIdx} / ${this.getMaxFrames() - 1}`,
      `Anchor : x=${anchor.x}, y=${anchor.y}`,
      `Angle  : ${anchor.angle} deg`,
      `Hidden : ${anchor.hidden ? 'YA' : 'TIDAK'}`,
      `Item   : ${itemId} (${itemDef.heldStyle})`,
      `Facing : ${this.facing > 0 ? 'Kanan (+1)' : 'Kiri (-1)'}`,
      `Anim   : ${this.playing ? 'PLAYING' : 'STOP'}`,
      `Unduh  : Ctrl+S / Shift+S`,
    ].join('\n'));
  }
}

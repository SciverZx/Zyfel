import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, HOTBAR_SIZE } from '../config.js';
import { ITEMS } from '../data/items.js';
import { getHotbarLayout } from '../logic/hotbar.js';

// Scene UI terpisah untuk HUD hotbar (C2).
// Hanya menggambar ulang saat isi 9 slot hotbar atau slot terpilih berubah.
export default class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  init(data) {
    this.gameScene = data?.game ?? null;
  }

  create() {
    this.layout = getHotbarLayout(GAME_WIDTH, GAME_HEIGHT);
    this.hasSlotTexture = this.textures.exists('ui_slot');
    this.hasItemsTexture = this.textures.exists('items');

    this.slotGraphics = this.add.graphics().setDepth(100);
    this.slotSprites = [];
    this.iconSprites = [];
    this.countTexts = [];
    this.numTexts = [];

    for (let i = 0; i < this.layout.slots.length; i++) {
      const rect = this.layout.slots[i];
      const cx = Math.round(rect.x + rect.w / 2);
      const cy = Math.round(rect.y + rect.h / 2);

      if (this.hasSlotTexture) {
        const bg = this.add.image(cx, cy, 'ui_slot', 0).setDepth(100);
        this.slotSprites.push(bg);
      }

      const iconKey = this.hasItemsTexture ? 'items' : 'tile';
      const icon = this.add.image(cx, cy, iconKey, 0).setVisible(false).setDepth(101);
      this.iconSprites.push(icon);

      // Nomor slot 1-9 kecil di pojok kiri atas
      const numText = this.add.text(rect.x + 3, rect.y + 2, String(i + 1), {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#d8d0b8',
        stroke: '#14100c',
        strokeThickness: 2,
      }).setDepth(102);
      this.numTexts.push(numText);

      // Jumlah (count) di pojok kanan bawah hanya jika > 1
      const countText = this.add.text(rect.x + rect.w - 3, rect.y + rect.h - 2, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#14100c',
        strokeThickness: 3,
      }).setOrigin(1, 1).setVisible(false).setDepth(102);
      this.countTexts.push(countText);
    }

    // Nama item terpilih rata tengah di atas hotbar
    const b = this.layout.bounds;
    this.selectedNameText = this.add.text(Math.round(b.x + b.w / 2), b.y - 6, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff4c8',
      stroke: '#14100c',
      strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(102);

    this.lastSignature = null;
    this.refreshHotbar();
  }

  getSignature() {
    if (!this.gameScene || !this.gameScene.inventory) return '';
    const { inventory, selectedSlot } = this.gameScene;
    const parts = [String(selectedSlot)];
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const slot = inventory.slots[i];
      parts.push(slot ? `${slot.itemId}:${slot.count}` : '');
    }
    return parts.join('|');
  }

  refreshHotbar() {
    if (!this.gameScene || !this.gameScene.inventory) return;
    const { inventory, selectedSlot } = this.gameScene;

    const g = this.slotGraphics;
    g.clear();

    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const rect = this.layout.slots[i];
      const isSelected = i === selectedSlot;

      if (this.hasSlotTexture) {
        this.slotSprites[i].setFrame(isSelected ? 1 : 0);
      } else {
        g.fillStyle(isSelected ? 0x3b364a : 0x1e1c28, isSelected ? 0.9 : 0.78);
        g.fillRect(rect.x, rect.y, rect.w, rect.h);
        g.lineStyle(isSelected ? 2 : 1, isSelected ? 0xf8e070 : 0x6e6a7c, 1);
        g.strokeRect(
          rect.x + (isSelected ? 1 : 0.5),
          rect.y + (isSelected ? 1 : 0.5),
          rect.w - (isSelected ? 2 : 1),
          rect.h - (isSelected ? 2 : 1)
        );
      }

      const slot = inventory.slots[i];
      const icon = this.iconSprites[i];
      const countText = this.countTexts[i];

      if (slot && ITEMS[slot.itemId]) {
        const itemDef = ITEMS[slot.itemId];
        if (this.hasItemsTexture) {
          icon.setFrame(itemDef.iconFrame);
        }
        icon.setVisible(true);

        if (slot.count > 1) {
          countText.setText(String(slot.count));
          countText.setVisible(true);
        } else {
          countText.setVisible(false);
        }
      } else {
        icon.setVisible(false);
        countText.setVisible(false);
      }
    }

    const activeSlot = inventory.slots[selectedSlot];
    const activeName = activeSlot ? (ITEMS[activeSlot.itemId]?.name ?? activeSlot.itemId) : '';
    this.selectedNameText.setText(activeName);
  }

  update() {
    const sig = this.getSignature();
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      this.refreshHotbar();
    }
  }
}

import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  TILE_SIZE,
} from '../config.js';
import { ITEMS } from '../data/items.js';
import { getHotbarLayout } from '../logic/hotbar.js';
import {
  leftClickSlot,
  rightClickSlot,
  returnHeldToInventory,
  getPanelLayout,
  hitTestPanel,
} from '../logic/inventoryUi.js';

// Scene UI terpisah untuk HUD hotbar (C2) dan panel inventory "Tas" (C3).
// Hanya menggambar ulang saat tanda tangan data (36 slot, held, buka, terpilih, hover) berubah.
export default class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  init(data) {
    this.gameScene = data?.game ?? null;
  }

  create() {
    this.layout = getHotbarLayout(GAME_WIDTH, GAME_HEIGHT);
    this.panelLayout = getPanelLayout(GAME_WIDTH, GAME_HEIGHT);
    this.hasSlotTexture = this.textures.exists('ui_slot');
    this.hasPanelTexture = this.textures.exists('ui_panel');
    this.hasItemsTexture = this.textures.exists('items');

    this.panelOpen = false;
    this.heldItem = null;
    this.hoverSlot = -1;

    // Hotbar (C2)
    this.slotGraphics = this.add.graphics().setDepth(100);
    this.hotbarViews = this.createSlotViews(this.layout.slots, 100, { showNumbers: true });

    // Nama item terpilih rata tengah di atas hotbar
    const b = this.layout.bounds;
    this.selectedNameText = this.add.text(Math.round(b.x + b.w / 2), b.y - 6, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff4c8',
      stroke: '#14100c',
      strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(102);

    // Panel inventory "Tas" (C3)
    const p = this.panelLayout.panel;
    this.panelBgGraphics = this.add.graphics().setDepth(110).setVisible(false);
    this.panelBgImage = null;
    if (this.hasPanelTexture) {
      this.panelBgImage = this.add
        .nineslice(p.x, p.y, 'ui_panel', 0, p.w, p.h, 12, 12, 12, 12)
        .setOrigin(0, 0)
        .setDepth(110)
        .setVisible(false);
    }

    this.panelSlotGraphics = this.add.graphics().setDepth(111).setVisible(false);
    this.panelTitleText = this.add.text(
      Math.round(this.panelLayout.title.x + this.panelLayout.title.w / 2),
      this.panelLayout.title.y + 4,
      'Tas',
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fff4c8',
        stroke: '#14100c',
        strokeThickness: 3,
      }
    ).setOrigin(0.5, 0).setDepth(112).setVisible(false);

    this.panelViews = this.createSlotViews(this.panelLayout.slots, 111, {
      showNumbers: true,
      maxNumberCount: HOTBAR_SIZE,
    });
    this.setPanelViewsVisible(false);

    // Tooltip nama item saat hover slot berisi dan tidak memegang item
    this.tooltipBg = this.add.graphics().setDepth(130).setVisible(false);
    this.tooltipText = this.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#ffffff',
      stroke: '#14100c',
      strokeThickness: 2,
    }).setDepth(131).setVisible(false);

    // Item yang sedang dipegang mengikuti kursor (paling atas)
    const heldIconKey = this.hasItemsTexture ? 'items' : 'tile';
    this.heldIcon = this.add.image(0, 0, heldIconKey, 0).setDepth(140).setVisible(false);
    this.heldCountText = this.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#ffffff',
      stroke: '#14100c',
      strokeThickness: 3,
    }).setOrigin(1, 1).setDepth(141).setVisible(false);

    // Keyboard: Tab/I toggle panel, Esc menutup panel jika terbuka. Cegah default Tab browser.
    this.input.keyboard.addCapture([Phaser.Input.Keyboard.KeyCodes.TAB]);
    this.tabKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    this.iKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // Klik kiri / kanan pada slot panel inventory
    this.input.on('pointerdown', (pointer) => {
      if (!this.panelOpen || !this.gameScene || !this.gameScene.inventory) return;
      const hit = hitTestPanel(this.panelLayout, pointer.x, pointer.y);
      if (hit.slot === -1) return;

      const inv = this.gameScene.inventory;
      if (pointer.rightButtonDown()) {
        this.heldItem = rightClickSlot(inv, this.heldItem, hit.slot);
      } else if (pointer.leftButtonDown()) {
        this.heldItem = leftClickSlot(inv, this.heldItem, hit.slot);
      }
    });

    this.lastSignature = null;
    this.drawPanelBackground();
    this.refreshUI();
  }

  /**
   * Helper bersama untuk membuat tampilan slot (background sprite, ikon, nomor 1-9, jumlah).
   * Dipakai bersama oleh hotbar (C2) dan panel inventory (C3) tanpa duplikasi kode.
   */
  createSlotViews(rects, baseDepth, options = {}) {
    const showNumbers = Boolean(options.showNumbers);
    const maxNumberCount = options.maxNumberCount ?? rects.length;
    const views = [];

    for (let i = 0; i < rects.length; i++) {
      const rect = rects[i];
      const cx = Math.round(rect.x + rect.w / 2);
      const cy = Math.round(rect.y + rect.h / 2);

      let bgSprite = null;
      if (this.hasSlotTexture) {
        bgSprite = this.add.image(cx, cy, 'ui_slot', 0).setDepth(baseDepth);
      }

      const iconKey = this.hasItemsTexture ? 'items' : 'tile';
      const icon = this.add.image(cx, cy, iconKey, 0).setVisible(false).setDepth(baseDepth + 1);

      let numText = null;
      if (showNumbers && i < maxNumberCount) {
        numText = this.add.text(rect.x + 3, rect.y + 2, String(i + 1), {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: '#d8d0b8',
          stroke: '#14100c',
          strokeThickness: 2,
        }).setDepth(baseDepth + 2);
      }

      const countText = this.add.text(rect.x + rect.w - 3, rect.y + rect.h - 2, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#14100c',
        strokeThickness: 3,
      }).setOrigin(1, 1).setVisible(false).setDepth(baseDepth + 2);

      views.push({ rect, bgSprite, icon, numText, countText });
    }
    return views;
  }

  /**
   * Helper bersama untuk menggambar status satu slot (background, ikon, jumlah).
   */
  renderSlotView(g, view, slot, isSelected, isHovered = false) {
    const { rect, bgSprite, icon, countText } = view;

    if (this.hasSlotTexture && bgSprite) {
      bgSprite.setFrame(isSelected ? 1 : 0);
    } else {
      const fill = isSelected ? 0x3b364a : isHovered ? 0x2d293a : 0x1e1c28;
      const alpha = isSelected ? 0.92 : isHovered ? 0.88 : 0.78;
      const border = isSelected ? 0xf8e070 : isHovered ? 0xc8c0a8 : 0x6e6a7c;
      const lw = isSelected ? 2 : 1;
      const inset = isSelected ? 1 : 0.5;
      g.fillStyle(fill, alpha);
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.lineStyle(lw, border, 1);
      g.strokeRect(rect.x + inset, rect.y + inset, rect.w - lw, rect.h - lw);
    }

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

  drawPanelBackground() {
    if (this.hasPanelTexture) return;
    const p = this.panelLayout.panel;
    const g = this.panelBgGraphics;
    g.clear();
    g.fillStyle(0x16141f, 0.92);
    g.fillRect(p.x, p.y, p.w, p.h);
    g.lineStyle(2, 0x8a8298, 1);
    g.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
  }

  setPanelViewsVisible(visible) {
    if (this.panelBgImage) this.panelBgImage.setVisible(visible);
    this.panelBgGraphics.setVisible(visible && !this.hasPanelTexture);
    this.panelSlotGraphics.setVisible(visible);
    this.panelTitleText.setVisible(visible);
    for (const v of this.panelViews) {
      if (v.bgSprite) v.bgSprite.setVisible(visible);
      if (v.numText) v.numText.setVisible(visible);
      if (!visible) {
        v.icon.setVisible(false);
        v.countText.setVisible(false);
      }
    }
    if (!visible) {
      this.tooltipBg.setVisible(false);
      this.tooltipText.setVisible(false);
    }
  }

  togglePanel() {
    if (this.panelOpen) {
      this.closePanel();
    } else {
      this.panelOpen = true;
      this.setPanelViewsVisible(true);
    }
  }

  closePanel() {
    if (!this.panelOpen) return;
    this.panelOpen = false;
    this.hoverSlot = -1;

    if (this.heldItem && this.gameScene && this.gameScene.inventory) {
      const leftover = returnHeldToInventory(this.gameScene.inventory, this.heldItem);
      this.heldItem = null;
      if (leftover && this.gameScene.player) {
        const px = this.gameScene.player.body.center.x;
        const py = this.gameScene.player.body.center.y;
        const col = Math.floor(px / TILE_SIZE);
        const row = Math.floor(py / TILE_SIZE);
        this.gameScene.spawnDrop(col, row, leftover);
      }
    }

    this.setPanelViewsVisible(false);
  }

  getSignature() {
    if (!this.gameScene || !this.gameScene.inventory) return '';
    const { inventory, selectedSlot } = this.gameScene;
    const heldPart = this.heldItem ? `${this.heldItem.itemId}:${this.heldItem.count}` : '';
    const parts = [
      String(this.panelOpen ? 1 : 0),
      String(selectedSlot),
      String(this.hoverSlot),
      heldPart,
    ];
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      const slot = inventory.slots[i];
      parts.push(slot ? `${slot.itemId}:${slot.count}` : '');
    }
    return parts.join('|');
  }

  refreshUI() {
    if (!this.gameScene || !this.gameScene.inventory) return;
    const { inventory, selectedSlot } = this.gameScene;

    // 1) Hotbar C2 (selalu tampil dan sinkron)
    const hg = this.slotGraphics;
    hg.clear();
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      this.renderSlotView(hg, this.hotbarViews[i], inventory.slots[i], i === selectedSlot);
    }
    const activeSlot = inventory.slots[selectedSlot];
    const activeName = activeSlot ? (ITEMS[activeSlot.itemId]?.name ?? activeSlot.itemId) : '';
    this.selectedNameText.setText(activeName);

    // 2) Panel inventory "Tas" C3 (hanya digambar saat terbuka)
    if (this.panelOpen) {
      const pg = this.panelSlotGraphics;
      pg.clear();
      // Garis tipis pemisah antara baris hotbar (0-8) dan tas utama (9-35)
      const p = this.panelLayout.panel;
      const divY = this.panelLayout.dividerY;
      pg.lineStyle(1, 0x6e6a7c, 0.9);
      pg.beginPath();
      pg.moveTo(p.x + 12, divY + 0.5);
      pg.lineTo(p.x + p.w - 12, divY + 0.5);
      pg.strokePath();

      for (let i = 0; i < this.panelViews.length; i++) {
        this.renderSlotView(
          pg,
          this.panelViews[i],
          inventory.slots[i],
          i === selectedSlot,
          i === this.hoverSlot
        );
      }
    }

    // 3) Item yang sedang dipegang
    if (this.heldItem && ITEMS[this.heldItem.itemId]) {
      const def = ITEMS[this.heldItem.itemId];
      if (this.hasItemsTexture) {
        this.heldIcon.setFrame(def.iconFrame);
      }
      this.heldIcon.setVisible(true);
      if (this.heldItem.count > 1) {
        this.heldCountText.setText(String(this.heldItem.count)).setVisible(true);
      } else {
        this.heldCountText.setVisible(false);
      }
    } else {
      this.heldIcon.setVisible(false);
      this.heldCountText.setVisible(false);
    }

    // 4) Tooltip nama item (hanya saat hover slot berisi dan tidak memegang item)
    if (
      this.panelOpen &&
      !this.heldItem &&
      this.hoverSlot >= 0 &&
      inventory.slots[this.hoverSlot]
    ) {
      const itemId = inventory.slots[this.hoverSlot].itemId;
      const label = ITEMS[itemId]?.name ?? itemId;
      this.tooltipText.setText(label).setVisible(true);
      this.tooltipBg.setVisible(true);
    } else {
      this.tooltipText.setVisible(false);
      this.tooltipBg.setVisible(false);
    }
  }

  updateCursorOverlays() {
    const pointer = this.input.activePointer;
    const px = Math.round(pointer.x);
    const py = Math.round(pointer.y);

    if (this.heldIcon.visible) {
      this.heldIcon.setPosition(px, py);
      if (this.heldCountText.visible) {
        this.heldCountText.setPosition(px + 14, py + 14);
      }
    }

    if (this.tooltipText.visible) {
      const tx = Math.min(px + 12, GAME_WIDTH - this.tooltipText.width - 8);
      const ty = Math.max(4, py - 18);
      this.tooltipText.setPosition(tx, ty);
      this.tooltipBg.clear();
      this.tooltipBg.fillStyle(0x14100c, 0.92);
      this.tooltipBg.fillRect(tx - 4, ty - 2, this.tooltipText.width + 8, this.tooltipText.height + 4);
      this.tooltipBg.lineStyle(1, 0x8a8298, 1);
      this.tooltipBg.strokeRect(tx - 4, ty - 2, this.tooltipText.width + 8, this.tooltipText.height + 4);
    }
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.tabKey) || Phaser.Input.Keyboard.JustDown(this.iKey)) {
      this.togglePanel();
    } else if (this.panelOpen && Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.closePanel();
    }

    if (this.panelOpen) {
      const pointer = this.input.activePointer;
      const hit = hitTestPanel(this.panelLayout, pointer.x, pointer.y);
      this.hoverSlot = hit.slot;
    } else {
      this.hoverSlot = -1;
    }

    const sig = this.getSignature();
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      this.refreshUI();
    }

    this.updateCursorOverlays();
  }
}

import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  TILE_SIZE,
  CRAFT_GRID_COLS,
  CRAFT_GRID_ROWS,
  CRAFT_FEEDBACK_TIME,
  CRAFT_DIM_ALPHA,
} from '../config.js';
import { ITEMS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { getHotbarLayout } from '../logic/hotbar.js';
import {
  leftClickSlot,
  rightClickSlot,
  returnHeldToInventory,
} from '../logic/inventoryUi.js';
import { craft } from '../logic/crafting.js';
import {
  clampScrollRow,
  getCombinedLayout,
  hitTestCombined,
  getRecipeStatus,
  getIngredientLines,
} from '../logic/craftingUi.js';

// Scene UI terpisah untuk HUD hotbar (C2), panel inventory "Tas" (C3), dan panel "Crafting" (C5).
// Hanya menggambar ulang saat tanda tangan data berubah.
export default class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  init(data) {
    this.gameScene = data?.game ?? null;
  }

  create() {
    this.layout = getHotbarLayout(GAME_WIDTH, GAME_HEIGHT);
    this.craftScrollRow = 0;
    this.combinedLayout = getCombinedLayout(GAME_WIDTH, GAME_HEIGHT, RECIPES.length, this.craftScrollRow);
    this.panelLayout = this.combinedLayout.inventory;
    this.craftingLayout = this.combinedLayout.crafting;

    this.hasSlotTexture = this.textures.exists('ui_slot');
    this.hasPanelTexture = this.textures.exists('ui_panel');
    this.hasItemsTexture = this.textures.exists('items');

    this.panelOpen = false;
    this.heldItem = null;
    this.hoverSlot = -1;
    this.hoverRecipe = -1;
    this.feedbackTextStr = '';
    this.feedbackTimer = 0;
    this.flashRecipe = -1;
    this.flashTimer = 0;

    // 1) Hotbar (C2)
    this.slotGraphics = this.add.graphics().setDepth(100);
    this.hotbarViews = this.createSlotViews(this.layout.slots, 100, { showNumbers: true });

    const b = this.layout.bounds;
    this.selectedNameText = this.add.text(Math.round(b.x + b.w / 2), b.y - 6, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff4c8',
      stroke: '#14100c',
      strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(102);

    // 2) Panel inventory "Tas" (C3, posisi digeser oleh getCombinedLayout)
    const ip = this.panelLayout.panel;
    this.panelBgGraphics = this.add.graphics().setDepth(110).setVisible(false);
    this.panelBgImage = null;
    if (this.hasPanelTexture) {
      this.panelBgImage = this.add
        .nineslice(ip.x, ip.y, 'ui_panel', 0, ip.w, ip.h, 12, 12, 12, 12)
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

    // 3) Panel "Crafting" (C5, di sebelah kanan panel Tas)
    const cp = this.craftingLayout.panel;
    this.craftBgGraphics = this.add.graphics().setDepth(110).setVisible(false);
    this.craftBgImage = null;
    if (this.hasPanelTexture) {
      this.craftBgImage = this.add
        .nineslice(cp.x, cp.y, 'ui_panel', 0, cp.w, cp.h, 12, 12, 12, 12)
        .setOrigin(0, 0)
        .setDepth(110)
        .setVisible(false);
    }

    this.craftSlotGraphics = this.add.graphics().setDepth(111).setVisible(false);
    this.craftTitleText = this.add.text(
      Math.round(this.craftingLayout.title.x + this.craftingLayout.title.w / 2),
      this.craftingLayout.title.y + 4,
      'Crafting',
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fff4c8',
        stroke: '#14100c',
        strokeThickness: 3,
      }
    ).setOrigin(0.5, 0).setDepth(112).setVisible(false);

    this.craftViews = this.createSlotViews(this.craftingLayout.cells, 111, { showNumbers: false });

    // Teks umpan balik crafting di dekat bawah panel crafting
    this.feedbackText = this.add.text(
      Math.round(cp.x + cp.w / 2),
      cp.y + cp.h + 4,
      '',
      {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ff9070',
        stroke: '#14100c',
        strokeThickness: 3,
      }
    ).setOrigin(0.5, 0).setDepth(125).setVisible(false);

    // 4) Tooltip (mendukung multi-baris berwarna untuk resep crafting)
    this.tooltipBg = this.add.graphics().setDepth(130).setVisible(false);
    this.tooltipLines = [];
    for (let i = 0; i < 6; i++) {
      const line = this.add.text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#14100c',
        strokeThickness: 2,
      }).setDepth(131).setVisible(false);
      this.tooltipLines.push(line);
    }
    this.tooltipHeight = 0;
    this.tooltipWidth = 0;

    // 5) Item yang sedang dipegang mengikuti kursor (paling atas)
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

    // Klik pada panel Tas atau panel Crafting
    this.input.on('pointerdown', (pointer) => {
      if (!this.panelOpen || !this.gameScene || !this.gameScene.inventory) return;
      const hit = hitTestCombined(this.combinedLayout, pointer.x, pointer.y);
      const inv = this.gameScene.inventory;

      if (hit.area === 'inventory' && hit.slot !== -1) {
        if (pointer.rightButtonDown()) {
          this.heldItem = rightClickSlot(inv, this.heldItem, hit.slot);
        } else if (pointer.leftButtonDown()) {
          this.heldItem = leftClickSlot(inv, this.heldItem, hit.slot);
        }
        return;
      }

      if (hit.area === 'crafting' && hit.recipeIndex !== -1 && pointer.leftButtonDown()) {
        this.onCraftCellClick(hit.recipeIndex);
      }
    });

    // Scroll mouse saat kursor di atas panel crafting -> gulir resep per baris
    this.input.on('wheel', (pointer, _gameObjects, _dx, dy) => {
      if (!this.panelOpen || dy === 0) return;
      const hit = hitTestCombined(this.combinedLayout, pointer.x, pointer.y);
      if (hit.area !== 'crafting') return;

      const delta = dy > 0 ? 1 : -1;
      const nextRow = clampScrollRow(
        this.craftScrollRow + delta,
        RECIPES.length,
        CRAFT_GRID_COLS,
        CRAFT_GRID_ROWS
      );
      if (nextRow !== this.craftScrollRow) {
        this.craftScrollRow = nextRow;
        this.combinedLayout = getCombinedLayout(GAME_WIDTH, GAME_HEIGHT, RECIPES.length, this.craftScrollRow);
        this.panelLayout = this.combinedLayout.inventory;
        this.craftingLayout = this.combinedLayout.crafting;
      }
    });

    // Semua objek UI sudah dibuat sebelum memanggil setPanelViewsVisible(false)
    this.lastSignature = null;
    this.drawPanelBackgrounds();
    this.setPanelViewsVisible(false);
    this.refreshUI();
  }

  onCraftCellClick(recipeIndex) {
    const recipe = RECIPES[recipeIndex];
    if (!recipe || !this.gameScene || !this.gameScene.inventory) return;

    if (this.heldItem) {
      this.showFeedback('Letakkan item dulu');
      this.playSfx('craft_fail');
      return;
    }

    const res = craft(this.gameScene.inventory, recipe);
    if (res.ok) {
      this.flashRecipe = recipeIndex;
      this.flashTimer = 0.18;
      this.playSfx('craft_ok');
    } else if (res.reason === 'missing') {
      this.showFeedback('Bahan kurang');
      this.playSfx('craft_fail');
    } else if (res.reason === 'no_space') {
      this.showFeedback('Tas penuh');
      this.playSfx('craft_fail');
    }
  }

  playSfx(name, opts) {
    const sfx = this.gameScene?.sfx ?? this.registry.get('sfx');
    if (sfx) sfx.play(name, opts);
  }

  showFeedback(msg) {
    this.feedbackTextStr = msg;
    this.feedbackTimer = CRAFT_FEEDBACK_TIME;
  }

  clearFeedback() {
    this.feedbackTextStr = '';
    this.feedbackTimer = 0;
  }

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

  renderSlotView(g, view, slot, isSelected, isHovered = false, alpha = 1) {
    const { rect, bgSprite, icon, countText } = view;

    if (this.hasSlotTexture && bgSprite) {
      bgSprite.setFrame(isSelected ? 1 : 0);
      bgSprite.setAlpha(1);
    } else {
      const fill = isSelected ? 0x3b364a : isHovered ? 0x2d293a : 0x1e1c28;
      const fillAlpha = isSelected ? 0.92 : isHovered ? 0.88 : 0.78;
      const border = isSelected ? 0xf8e070 : isHovered ? 0xc8c0a8 : 0x6e6a7c;
      const lw = isSelected ? 2 : 1;
      const inset = isSelected ? 1 : 0.5;
      g.fillStyle(fill, fillAlpha);
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.lineStyle(lw, border, 1);
      g.strokeRect(rect.x + inset, rect.y + inset, rect.w - lw, rect.h - lw);
    }

    if (slot && ITEMS[slot.itemId]) {
      const itemDef = ITEMS[slot.itemId];
      if (this.hasItemsTexture) {
        icon.setFrame(itemDef.iconFrame);
      }
      icon.setAlpha(alpha).setVisible(true);

      if (slot.count > 1) {
        countText.setText(String(slot.count)).setAlpha(alpha).setVisible(true);
      } else {
        countText.setVisible(false);
      }
    } else {
      icon.setVisible(false);
      countText.setVisible(false);
    }
  }

  drawPanelBackgrounds() {
    if (this.hasPanelTexture) return;
    const drawBox = (g, p) => {
      g.clear();
      g.fillStyle(0x16141f, 0.92);
      g.fillRect(p.x, p.y, p.w, p.h);
      g.lineStyle(2, 0x8a8298, 1);
      g.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
    };
    drawBox(this.panelBgGraphics, this.panelLayout.panel);
    drawBox(this.craftBgGraphics, this.craftingLayout.panel);
  }

  setPanelViewsVisible(visible) {
    if (this.panelBgImage) this.panelBgImage.setVisible(visible);
    this.panelBgGraphics.setVisible(visible && !this.hasPanelTexture);
    this.panelSlotGraphics.setVisible(visible);
    this.panelTitleText.setVisible(visible);

    if (this.craftBgImage) this.craftBgImage.setVisible(visible);
    this.craftBgGraphics.setVisible(visible && !this.hasPanelTexture);
    this.craftSlotGraphics.setVisible(visible);
    this.craftTitleText.setVisible(visible);

    for (const v of this.panelViews) {
      if (v.bgSprite) v.bgSprite.setVisible(visible);
      if (v.numText) v.numText.setVisible(visible);
      if (!visible) {
        v.icon.setVisible(false);
        v.countText.setVisible(false);
      }
    }

    for (const v of this.craftViews) {
      if (v.bgSprite) v.bgSprite.setVisible(visible);
      if (!visible) {
        v.icon.setVisible(false);
        v.countText.setVisible(false);
      }
    }

    if (!visible) {
      this.hideTooltip();
      this.feedbackText.setVisible(false);
    }
  }

  hideTooltip() {
    this.tooltipBg.setVisible(false);
    for (const line of this.tooltipLines) {
      line.setVisible(false);
    }
    this.tooltipWidth = 0;
    this.tooltipHeight = 0;
  }

  setTooltipEntries(entries) {
    if (!entries || entries.length === 0) {
      this.hideTooltip();
      return;
    }
    let maxW = 0;
    let totalH = 0;
    for (let i = 0; i < this.tooltipLines.length; i++) {
      const line = this.tooltipLines[i];
      if (i < entries.length) {
        line.setText(entries[i].text);
        line.setColor(entries[i].color ?? '#ffffff');
        line.setVisible(true);
        maxW = Math.max(maxW, line.width);
        totalH += 13;
      } else {
        line.setVisible(false);
      }
    }
    this.tooltipWidth = maxW;
    this.tooltipHeight = totalH;
    this.tooltipBg.setVisible(true);
  }

  togglePanel() {
    if (this.panelOpen) {
      this.closePanel();
    } else {
      this.panelOpen = true;
      this.setPanelViewsVisible(true);
      this.playSfx('ui_open');
    }
  }

  closePanel() {
    if (!this.panelOpen) return;
    this.panelOpen = false;
    this.playSfx('ui_close');
    this.hoverSlot = -1;
    this.hoverRecipe = -1;
    this.flashRecipe = -1;
    this.flashTimer = 0;
    this.clearFeedback();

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
      String(this.hoverRecipe),
      String(this.craftScrollRow),
      String(this.flashRecipe),
      this.feedbackTextStr,
      heldPart,
    ];
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      const slot = inventory.slots[i];
      parts.push(slot ? `${slot.itemId}:${slot.count}` : '');
    }
    if (this.panelOpen) {
      for (const cell of this.craftingLayout.cells) {
        if (cell.recipeIndex === null) {
          parts.push('e');
        } else {
          const st = getRecipeStatus(inventory, RECIPES[cell.recipeIndex]);
          parts.push(st.state);
        }
      }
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

    // 2) Panel Tas & Panel Crafting (hanya digambar saat terbuka)
    if (this.panelOpen) {
      const pg = this.panelSlotGraphics;
      pg.clear();
      const ip = this.panelLayout.panel;
      const divY = this.panelLayout.dividerY;
      pg.lineStyle(1, 0x6e6a7c, 0.9);
      pg.beginPath();
      pg.moveTo(ip.x + 12, divY + 0.5);
      pg.lineTo(ip.x + ip.w - 12, divY + 0.5);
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

      const cg = this.craftSlotGraphics;
      cg.clear();
      for (let i = 0; i < this.craftingLayout.cells.length; i++) {
        const cell = this.craftingLayout.cells[i];
        const view = this.craftViews[i];
        if (cell.recipeIndex === null) {
          this.renderSlotView(cg, view, null, false, false, 1);
          continue;
        }
        const recipe = RECIPES[cell.recipeIndex];
        const status = getRecipeStatus(inventory, recipe);
        const alpha = status.state === 'ok' ? 1 : CRAFT_DIM_ALPHA;
        const isFlashed = cell.recipeIndex === this.flashRecipe;
        const isHovered = cell.recipeIndex === this.hoverRecipe;
        this.renderSlotView(cg, view, recipe.output, isFlashed, isHovered, alpha);
      }

      if (this.feedbackTextStr) {
        this.feedbackText.setText(this.feedbackTextStr).setVisible(true);
      } else {
        this.feedbackText.setVisible(false);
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

    // 4) Tooltip (hover slot Tas saat tidak memegang item, atau hover sel resep Crafting)
    if (this.panelOpen && this.hoverRecipe >= 0 && RECIPES[this.hoverRecipe]) {
      const recipe = RECIPES[this.hoverRecipe];
      const outDef = ITEMS[recipe.output.itemId];
      const outLabel = (outDef?.name ?? recipe.output.itemId) + (recipe.output.count > 1 ? ` x${recipe.output.count}` : '');
      const entries = [{ text: outLabel, color: '#fff4c8' }];
      const lines = getIngredientLines(inventory, recipe, ITEMS);
      for (const ing of lines) {
        entries.push({
          text: `${ing.name} ${ing.have}/${ing.need}`,
          color: ing.enough ? '#ffffff' : '#ff7070',
        });
      }
      if (getRecipeStatus(inventory, recipe).state === 'no_space') {
        entries.push({ text: 'Tas penuh', color: '#ff7070' });
      }
      this.setTooltipEntries(entries);
    } else if (
      this.panelOpen &&
      !this.heldItem &&
      this.hoverSlot >= 0 &&
      inventory.slots[this.hoverSlot]
    ) {
      const itemId = inventory.slots[this.hoverSlot].itemId;
      const label = ITEMS[itemId]?.name ?? itemId;
      this.setTooltipEntries([{ text: label, color: '#ffffff' }]);
    } else {
      this.hideTooltip();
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

    if (this.tooltipBg.visible && this.tooltipHeight > 0) {
      const boxW = this.tooltipWidth + 8;
      const boxH = this.tooltipHeight + 4;
      const tx = Math.max(4, Math.min(px + 12, GAME_WIDTH - boxW - 4));
      const ty = Math.max(4, Math.min(py - boxH - 4, GAME_HEIGHT - boxH - 4));
      this.tooltipBg.clear();
      this.tooltipBg.fillStyle(0x14100c, 0.94);
      this.tooltipBg.fillRect(tx, ty, boxW, boxH);
      this.tooltipBg.lineStyle(1, 0x8a8298, 1);
      this.tooltipBg.strokeRect(tx, ty, boxW, boxH);

      let curY = ty + 2;
      for (const line of this.tooltipLines) {
        if (!line.visible) break;
        line.setPosition(tx + 4, curY);
        curY += 13;
      }
    }
  }

  update(_time, delta) {
    const dt = Math.min(0.1, delta / 1000);
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.feedbackTextStr = '';
      }
    }
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.flashTimer === 0) {
        this.flashRecipe = -1;
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.tabKey) || Phaser.Input.Keyboard.JustDown(this.iKey)) {
      this.togglePanel();
    } else if (this.panelOpen && Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.closePanel();
    }

    if (this.panelOpen) {
      const pointer = this.input.activePointer;
      const hit = hitTestCombined(this.combinedLayout, pointer.x, pointer.y);
      this.hoverSlot = hit.area === 'inventory' ? hit.slot : -1;
      this.hoverRecipe = hit.area === 'crafting' ? hit.recipeIndex : -1;
    } else {
      this.hoverSlot = -1;
      this.hoverRecipe = -1;
    }

    const sig = this.getSignature();
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      this.refreshUI();
    }

    this.updateCursorOverlays();
  }
}

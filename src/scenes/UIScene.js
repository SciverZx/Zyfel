import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  TILE_SIZE,
  REACH_TILES,
  PLAYER_DROP_PICKUP_DELAY,
  INVENTORY_CRAFT_GRID_SIZE,
  CRAFT_FEEDBACK_TIME,
  HP_BAR_COLORS,
  COIN_ITEM_ID,
  COIN_HUD_X,
  COIN_HUD_Y,
  COIN_ICON_SCALE,
  COIN_POP_SCALE,
  COIN_POP_MS,
  COIN_POPUP_MERGE_MS,
  COIN_POPUP_LIFETIME_MS,
  COIN_POPUP_RISE_PX,
  COIN_POPUP_POOL,
  COIN_COMPACT_THRESHOLD,
} from '../config.js';
import { ITEMS } from '../data/items.js';
import { GRID_RECIPES } from '../data/gridRecipes.js';
import { getHotbarLayout } from '../logic/hotbar.js';
import { addItem } from '../logic/inventory.js';
import {
  leftClickSlot,
  rightClickSlot,
  returnHeldToInventory,
  shiftClickSlot,
} from '../logic/inventoryUi.js';
import {
  EQUIPMENT_SLOTS,
  clickEquipmentSlot,
  unequipToInventory,
  getEquipSlotForItem,
  getTotalDefense,
} from '../logic/equipment.js';
import {
  getCombinedGridLayout,
  hitTestInventoryAndCrafting,
} from '../logic/craftingGridUi.js';
import { getItemTooltipEntries } from '../logic/itemTooltip.js';
import { shouldCloseWorkbench } from '../logic/workbench.js';
import { shouldCloseFurnace } from '../logic/furnace.js';
import {
  shiftClickOutputMax,
  quickMoveSlot,
  quickMoveGridToInventory,
  swapWithHotbar,
  swapGridWithHotbar,
  craftOutputToHotbar,
  createDragState,
  applyDragVisit,
  collectMatchingToHeld,
  dropFromArray,
  dropHeldItem,
} from '../logic/inventoryShortcuts.js';
import { getHpRatio, getHpLevel } from '../logic/combat.js';
import {
  getCoinCount,
  formatCoins,
  createPopupState,
  addPopupDelta,
  flushDuePopups,
} from '../logic/coins.js';
import CraftingGridView from '../ui/CraftingGridView.js';
import FurnacePanel from '../ui/FurnacePanel.js';
import { shiftMoveToFurnace } from '../logic/furnace.js';
import GuideBookPanel from '../ui/GuideBookPanel.js';
import ShopPanel from '../ui/ShopPanel.js';
import MapPanel from '../ui/MapPanel.js';
import { getDayTimeInfo } from '../logic/dayNight.js';
import { ensureSkyTextures } from '../graphics/skySprites.js';

export default class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  init(data) {
    this.gameScene = data?.game ?? null;
  }

  create() {
    this.layout = getHotbarLayout(GAME_WIDTH, GAME_HEIGHT);
    this.activeCraftSize = INVENTORY_CRAFT_GRID_SIZE;
    this.activeWorkbench = null;
    this.activeFurnace = null;
    this.hoverFurnaceArea = null;
    this.combinedLayout = getCombinedGridLayout(GAME_WIDTH, GAME_HEIGHT, this.activeCraftSize);
    this.equipmentLayout = this.combinedLayout.equipment;
    this.panelLayout = this.combinedLayout.inventory;
    this.craftingLayout = this.combinedLayout.crafting;

    this.hasSlotTexture = this.textures.exists('ui_slot');
    this.hasPanelTexture = this.textures.exists('ui_panel');
    this.hasItemsTexture = this.textures.exists('items');

    this.panelOpen = false;
    this.heldItem = null;
    this.dragState = null;
    this.pendingDragButton = null;
    this.lastClickInfo = { timeMs: 0, area: '', index: -1 };
    this.hoverSlot = -1;
    this.hoverEquipSlot = null;
    this.hoverCraftCell = -1;
    this.hoverCraftOutput = false;
    this.feedbackTextStr = '';
    this.feedbackTimer = 0;
    this.flashOutputTimer = 0;

    this.hpBarRect = { x: 8, y: 8, w: 124, h: 12 };
    this.hpBarGraphics = this.add.graphics().setDepth(100);
    this.hpBarText = this.add.text(
      this.hpBarRect.x + 4,
      this.hpBarRect.y + 1,
      'HP 100/100',
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#f4f0e0',
        stroke: '#1a1410',
        strokeThickness: 2,
      }
    ).setDepth(101);
    this.lastHpSignature = null;

    ensureSkyTextures(this);
    const clockW = 166;
    const clockH = 18;
    const clockX = Math.round((GAME_WIDTH - clockW) / 2);
    const clockY = 6;
    this.clockBg = this.add.graphics().setDepth(100);
    this.clockBg.fillStyle(0x1a1410, 0.82).fillRect(clockX, clockY, clockW, clockH);
    this.clockBg.lineStyle(1, 0xa8a8b8, 0.9).strokeRect(clockX + 0.5, clockY + 0.5, clockW - 1, clockH - 1);
    this.clockIcon = this.add
      .sprite(clockX + 10, clockY + Math.round(clockH / 2), 'hud_clock_icons', 0)
      .setDepth(101);
    this.clockText = this.add.text(
      clockX + 20,
      clockY + Math.round(clockH / 2),
      'Hari 1  07:00 AM (Pagi)',
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fff4c8',
        stroke: '#1a1410',
        strokeThickness: 2,
      }
    ).setOrigin(0, 0.5).setDepth(101);
    this.lastClockSignature = '';

    const coinIconSize = Math.round(TILE_SIZE * COIN_ICON_SCALE);
    const coinCenterX = COIN_HUD_X + Math.round(coinIconSize / 2);
    const coinCenterY = COIN_HUD_Y + Math.round(coinIconSize / 2);
    if (this.hasItemsTexture) {
      const coinFrame = ITEMS[COIN_ITEM_ID]?.iconFrame ?? 18;
      this.coinIcon = this.add.image(coinCenterX, coinCenterY, 'items', coinFrame)
        .setScale(COIN_ICON_SCALE)
        .setDepth(100);
    } else {
      const g = this.add.graphics().setDepth(100);
      g.fillStyle(0xf8d040, 1);
      g.fillCircle(coinCenterX, coinCenterY, Math.max(4, Math.floor(coinIconSize / 2) - 1));
      g.lineStyle(1, 0x1a1410, 1);
      g.strokeCircle(coinCenterX, coinCenterY, Math.max(4, Math.floor(coinIconSize / 2) - 1));
      this.coinIcon = g;
    }

    this.lastCoinDisplayed = getCoinCount(this.gameScene?.inventory);
    this.coinText = this.add.text(
      COIN_HUD_X + coinIconSize + 4,
      coinCenterY,
      formatCoins(this.lastCoinDisplayed, COIN_COMPACT_THRESHOLD),
      {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f4f0e0',
        stroke: '#1a1410',
        strokeThickness: 2,
      }
    ).setOrigin(0, 0.5).setDepth(101);
    this.coinPopTween = null;

    this.coinPopupState = createPopupState();
    this.coinPopupPool = [];
    for (let i = 0; i < COIN_POPUP_POOL; i += 1) {
      const t = this.add.text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffe066',
        stroke: '#1a1410',
        strokeThickness: 2,
      }).setOrigin(0, 0.5).setDepth(102).setVisible(false);
      this.coinPopupPool.push({
        text: t,
        active: false,
        startMs: 0,
        startX: 0,
        startY: 0,
      });
    }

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

    const equipLabels = { head: 'K', body: 'B', legs: 'L', feet: 'S', accessory: 'A' };
    this.equipBgGraphics = this.add.graphics().setDepth(110).setVisible(false);
    this.equipSlotGraphics = this.add.graphics().setDepth(111).setVisible(false);
    this.equipTitleText = this.add.text(
      Math.round(this.equipmentLayout.title.x + this.equipmentLayout.title.w / 2),
      this.equipmentLayout.title.y + 4,
      'DEF',
      {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f8d040',
        stroke: '#14100c',
        strokeThickness: 2,
      }
    ).setOrigin(0.5, 0).setDepth(112).setVisible(false);
    this.equipViews = this.equipmentLayout.slots.map((rect) => {
      const cx = Math.round(rect.x + rect.w / 2);
      const cy = Math.round(rect.y + rect.h / 2);
      const placeholder = this.add.text(cx, cy, equipLabels[rect.key] ?? '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#6e6a7c',
      }).setOrigin(0.5, 0.5).setDepth(111).setVisible(false);
      const icon = this.add.sprite(cx, cy, this.hasItemsTexture ? 'items' : 'tile', 0)
        .setDisplaySize(24, 24)
        .setDepth(112)
        .setVisible(false);
      return { key: rect.key, rect, placeholder, icon };
    });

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

    this.guideBookBtnRect = { x: cp.x + cp.w - 30, y: cp.y + 10, w: 20, h: 20 };
    if (this.textures.exists('guide_book_icon')) {
      this.guideBookBtn = this.add
        .image(this.guideBookBtnRect.x + 10, this.guideBookBtnRect.y + 10, 'guide_book_icon')
        .setDepth(113)
        .setVisible(false);
    } else {
      const g = this.add.graphics().setDepth(113).setVisible(false);
      g.fillStyle(0x7a4a2a, 1).fillRect(0, 0, 20, 20);
      this.guideBookBtn = g;
    }

    this.craftingGridView = new CraftingGridView(this, {
      size: INVENTORY_CRAFT_GRID_SIZE,
      layout: this.craftingLayout.grid,
      recipes: GRID_RECIPES,
      baseDepth: 111,
    });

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

    const heldIconKey = this.hasItemsTexture ? 'items' : 'tile';
    this.heldIcon = this.add.image(0, 0, heldIconKey, 0).setDepth(140).setVisible(false);
    this.heldCountText = this.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#ffffff',
      stroke: '#14100c',
      strokeThickness: 3,
    }).setOrigin(1, 1).setDepth(141).setVisible(false);

    this.input.keyboard.addCapture([Phaser.Input.Keyboard.KeyCodes.TAB]);
    this.iKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.mKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.fKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    this.shopPanel = new ShopPanel(this, this.gameScene);
    this.mapPanel = new MapPanel(this, this.gameScene);
    this.guideBookPanel = new GuideBookPanel(this, this.gameScene);

    this.onTabKeyDown = (event) => {
      if (event?.code !== 'Tab') return;
      if (event?.preventDefault) event.preventDefault();
      if (event?.repeat) return;
      this.handleTogglePanelKey();
    };
    this.input.keyboard.on('keydown', this.onTabKeyDown);

    this.onEscKeyDown = (event) => {
      if (event?.code !== 'Escape') return;
      if (event?.preventDefault) event.preventDefault();
      if (event?.repeat) return;
      if (!this.scene.isActive('UI')) return;

      if (this.guideBookPanel?.isOpen) {
        this.guideBookPanel.close();
      } else if (this.mapPanel?.isOpen) {
        this.mapPanel.close();
      } else if (this.shopPanel?.isOpen) {
        if (this.shopOpenedThisFrame) return;
        if (this.gameScene) {
          this.gameScene.shopCloseCooldownUntilMs = (this.gameScene.gameClockMs ?? 0) + 200;
        }
        this.shopPanel.close();
      } else if (this.panelOpen) {
        this.closePanel();
      } else if (this.gameScene && typeof this.gameScene.openPauseMenu === 'function') {
        this.gameScene.openPauseMenu();
      }
    };
    this.input.keyboard.on('keydown', this.onEscKeyDown);

    this.onGuideBookKeyDown = (event) => {
      if (!this.scene.isActive('UI') || !this.guideBookPanel?.isOpen) return;
      this.guideBookPanel.handleKeyDown(event);
    };
    this.input.keyboard.on('keydown', this.onGuideBookKeyDown);

    this.onShortcutKeyDown = (event) => {
      if (!this.scene.isActive('UI') || event?.repeat) return;
      if (
        !this.panelOpen ||
        this.guideBookPanel?.isOpen ||
        this.shopPanel?.isOpen ||
        this.mapPanel?.isOpen
      ) {
        return;
      }
      const inv = this.gameScene?.inventory;
      const grid = this.craftingGridView?.grid;
      if (!inv) return;

      const code = event?.code ?? '';
      if (code.startsWith('Digit')) {
        const num = Number(code.slice(5));
        if (num >= 1 && num <= HOTBAR_SIZE) {
          const hotbarIdx = num - 1;
          if (this.hoverSlot >= 0) {
            swapWithHotbar(inv, this.hoverSlot, hotbarIdx);
          } else if (this.hoverCraftCell >= 0 && grid) {
            swapGridWithHotbar(grid, this.hoverCraftCell, inv, hotbarIdx);
          } else if (this.hoverCraftOutput && grid) {
            const res = craftOutputToHotbar(grid, this.activeCraftSize, GRID_RECIPES, inv, hotbarIdx);
            if (res.ok) {
              this.flashOutputTimer = 0.18;
              this.playSfx('craft_ok');
            } else if (res.reason === 'no_space') {
              this.showFeedback('Slot penuh');
              this.playSfx('craft_fail');
            }
          }
          this.lastSignature = null;
        }
        return;
      }

      if (code === 'KeyQ') {
        const dropWhole = Boolean(event?.shiftKey);
        if (this.heldItem) {
          const res = dropHeldItem(this.heldItem, dropWhole);
          this.heldItem = res.held;
          if (res.dropped) this.dropItemAtPlayer(res.dropped);
        } else if (this.hoverSlot >= 0) {
          const dropped = dropFromArray(inv.slots, this.hoverSlot, dropWhole);
          if (dropped) this.dropItemAtPlayer(dropped);
        } else if (this.hoverCraftCell >= 0 && grid) {
          const dropped = dropFromArray(grid, this.hoverCraftCell, dropWhole);
          if (dropped) this.dropItemAtPlayer(dropped);
        }
        this.lastSignature = null;
      }
    };
    this.input.keyboard.on('keydown', this.onShortcutKeyDown);

    this.input.on('pointerdown', (pointer) => {
      if (this.guideBookPanel?.isOpen) {
        this.guideBookPanel.handlePointerDown(pointer);
        return;
      }
      if (this.mapPanel?.isOpen) {
        this.mapPanel.handlePointerDown(pointer);
        return;
      }
      if (this.shopPanel?.isOpen) {
        this.shopPanel.handlePointerDown(pointer);
        return;
      }
      if (!this.panelOpen || !this.gameScene || !this.gameScene.inventory) return;
      const br = this.guideBookBtnRect;
      if (
        br &&
        pointer.leftButtonDown() &&
        pointer.x >= br.x &&
        pointer.x < br.x + br.w &&
        pointer.y >= br.y &&
        pointer.y < br.y + br.h
      ) {
        this.guideBookPanel?.open();
        return;
      }
      if (this.activeFurnace && this.furnacePanel) {
        const fHit = this.furnacePanel.hitTest(pointer.x, pointer.y);
        if (fHit) {
          this.handleFurnaceSlotClick(fHit, pointer);
          return;
        }
      }
      const hit = hitTestInventoryAndCrafting(this.combinedLayout, pointer.x, pointer.y);
      const inv = this.gameScene.inventory;
      const grid = this.craftingGridView?.grid;
      const isShift = Boolean(pointer?.event?.shiftKey);
      const nowMs = this.time?.now ?? 0;

      // Click outside panel while holding item -> drop whole stack
      if (hit.area === 'none') {
        if (this.heldItem && (pointer.leftButtonDown() || pointer.rightButtonDown())) {
          const res = dropHeldItem(this.heldItem, true);
          this.heldItem = res.held;
          if (res.dropped) this.dropItemAtPlayer(res.dropped);
          this.lastSignature = null;
        }
        return;
      }

      // Shift+click shortcuts
      if (isShift && pointer.leftButtonDown()) {
        if (hit.area === 'crafting_output' && grid) {
          const res = shiftClickOutputMax(grid, this.activeCraftSize, GRID_RECIPES, inv);
          if (res.ok) {
            this.flashOutputTimer = 0.18;
            this.playSfx('craft_ok');
          } else if (res.reason === 'no_space') {
            this.showFeedback('Tas penuh');
            this.playSfx('craft_fail');
          }
          this.lastSignature = null;
          return;
        }
        if (hit.area === 'inventory' && hit.slot !== -1) {
          if (this.activeFurnace && this.furnacePanel) {
            const fState = this.gameScene.getOrCreateFurnace(this.activeFurnace.col, this.activeFurnace.row);
            const movedRes = shiftMoveToFurnace(inv, hit.slot, fState);
            if (movedRes.moved > 0) {
              this.playSfx('ui_click');
              this.lastSignature = null;
              return;
            }
          }
          const clickedItem = inv.slots[hit.slot];
          if (clickedItem && getEquipSlotForItem(clickedItem.itemId, ITEMS) && this.gameScene.equipment) {
            const res = shiftClickSlot(inv, this.gameScene.equipment, hit.slot);
            if (!res.ok && res.reason === 'inventory_full') {
              this.showFeedback('Tas penuh');
            } else if (res.ok) {
              this.gameScene.syncArmorOverlays?.();
            }
          } else {
            quickMoveSlot(inv, hit.slot, HOTBAR_SIZE);
          }
          this.lastSignature = null;
          return;
        }
        if (hit.area === 'equipment' && hit.equipSlot && this.gameScene.equipment) {
          const res = unequipToInventory(inv, this.gameScene.equipment, hit.equipSlot, ITEMS);
          if (!res.ok && res.reason === 'inventory_full') {
            this.showFeedback('Tas penuh');
          } else if (res.ok) {
            this.gameScene.syncArmorOverlays?.();
          }
          this.lastSignature = null;
          return;
        }
        if (hit.area === 'crafting_grid' && hit.cellIndex !== -1 && grid) {
          quickMoveGridToInventory(grid, hit.cellIndex, inv);
          this.lastSignature = null;
          return;
        }
      }

      // Double-click left collects matching items into held cursor
      const clickIndex = hit.area === 'inventory' ? hit.slot : hit.cellIndex;
      const isDoubleLeft =
        pointer.leftButtonDown() &&
        this.lastClickInfo.area === hit.area &&
        this.lastClickInfo.index === clickIndex &&
        nowMs - this.lastClickInfo.timeMs <= 320;
      this.lastClickInfo = { timeMs: nowMs, area: hit.area, index: clickIndex };

      if (isDoubleLeft && this.heldItem && (hit.area === 'inventory' || hit.area === 'crafting_grid')) {
        this.heldItem = collectMatchingToHeld(inv, grid, this.heldItem);
        this.lastSignature = null;
        return;
      }

      // Arm drag-split / drag-place-1 when starting pointerdown while already holding an item
      if (this.heldItem && (hit.area === 'inventory' || hit.area === 'crafting_grid')) {
        this.pendingDragButton = pointer.rightButtonDown() ? 'right' : 'left';
        this.dragState = null;
        if (pointer.rightButtonDown()) {
          // Right drag immediately places 1 in first slot, then 1 per newly entered slot
          this.dragState = createDragState('right', this.heldItem);
          if (this.dragState) {
            const visitRes = applyDragVisit(this.dragState, hit.area, clickIndex, inv, grid, this.heldItem);
            this.heldItem = visitRes.held;
            if (visitRes.changed) {
              this.lastSignature = null;
              return;
            }
          }
        }
      } else {
        this.pendingDragButton = null;
        this.dragState = null;
      }

      if (hit.area === 'equipment' && hit.equipSlot && this.gameScene.equipment) {
        if (pointer.leftButtonDown()) {
          this.heldItem = clickEquipmentSlot(this.gameScene.equipment, this.heldItem, hit.equipSlot, ITEMS);
          this.gameScene.syncArmorOverlays?.();
          this.lastSignature = null;
        }
        return;
      }

      if (hit.area === 'inventory' && hit.slot !== -1) {
        if (pointer.rightButtonDown()) {
          this.heldItem = rightClickSlot(inv, this.heldItem, hit.slot);
        } else if (pointer.leftButtonDown()) {
          this.heldItem = leftClickSlot(inv, this.heldItem, hit.slot);
        }
        return;
      }

      if (
        (hit.area === 'crafting_grid' || hit.area === 'crafting_output') &&
        this.craftingGridView
      ) {
        const res = this.craftingGridView.handlePointerDown(pointer, this.heldItem);
        if (!res.handled) return;
        this.heldItem = res.heldItem;
        if (res.crafted) {
          this.flashOutputTimer = 0.18;
          this.playSfx('craft_ok');
        } else if (res.reason === 'no_space') {
          this.showFeedback('Tangan penuh');
          this.playSfx('craft_fail');
        } else if (res.reason === 'held_mismatch') {
          this.showFeedback('Item berbeda');
          this.playSfx('craft_fail');
        }
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (this.mapPanel?.isOpen) {
        this.mapPanel.handlePointerMove(pointer);
        return;
      }
      if (!this.panelOpen || !this.gameScene?.inventory || !this.heldItem) return;
      if (!pointer.leftButtonDown() && !pointer.rightButtonDown()) return;

      const hit = hitTestInventoryAndCrafting(this.combinedLayout, pointer.x, pointer.y);
      if (hit.area !== 'inventory' && hit.area !== 'crafting_grid') return;
      const idx = hit.area === 'inventory' ? hit.slot : hit.cellIndex;
      if (idx < 0) return;

      if (!this.dragState && this.pendingDragButton === 'left' && pointer.leftButtonDown()) {
        this.dragState = createDragState('left', this.heldItem);
      }
      if (this.dragState) {
        const res = applyDragVisit(
          this.dragState,
          hit.area,
          idx,
          this.gameScene.inventory,
          this.craftingGridView?.grid,
          this.heldItem
        );
        if (res.changed) {
          this.heldItem = res.held;
          this.lastSignature = null;
        }
      }
    });

    this.input.on('pointerup', () => {
      this.dragState = null;
      this.pendingDragButton = null;
      if (this.mapPanel?.isOpen) {
        this.mapPanel.handlePointerUp();
      }
    });

    this.input.on('wheel', (pointer, _gameObjects, _dx, dy) => {
      if (this.mapPanel?.isOpen) {
        this.mapPanel.handleWheel(pointer, dy);
        return;
      }
      if (this.shopPanel?.isOpen) {
        this.shopPanel.handleWheel(pointer, dy);
      }
    });

    this.lastSignature = null;
    this.drawPanelBackgrounds();
    this.setPanelViewsVisible(false);
    this.refreshHpBar();
    this.lastHpSignature = this.getHpSignature();
    this.refreshUI();

    this.shopOpenedThisFrame = false;
    this.onCoinsChanged = (payload) => this.handleCoinsChanged(payload);
    this.onShopOpen = (payload) => {
      this.shopPanel?.open(payload);
      this.shopOpenedThisFrame = true;
      this.fKey?.reset();
      this.escKey?.reset();
    };
    this.onWorkbenchOpen = (payload) => {
      this.openWorkbench(payload);
    };
    this.onFurnaceOpen = (payload) => {
      this.openFurnace(payload);
    };
    this.onTileBroken = (payload) => {
      if (
        this.panelOpen &&
        this.activeWorkbench &&
        payload?.col === this.activeWorkbench.col &&
        payload?.row === this.activeWorkbench.row
      ) {
        this.closePanel();
      }
      if (
        this.panelOpen &&
        this.activeFurnace &&
        payload?.col === this.activeFurnace.col &&
        payload?.row === this.activeFurnace.row
      ) {
        this.closePanel();
      }
    };
    if (this.gameScene?.events) {
      this.gameScene.events.on('coins-changed', this.onCoinsChanged);
      this.gameScene.events.on('shop-open', this.onShopOpen);
      this.gameScene.events.on('workbench-open', this.onWorkbenchOpen);
      this.gameScene.events.on('furnace-open', this.onFurnaceOpen);
      this.gameScene.events.on('tile-broken', this.onTileBroken);
    }

    this.events.once('shutdown', () => {
      if (this.gameScene?.events && this.onCoinsChanged) {
        this.gameScene.events.off('coins-changed', this.onCoinsChanged);
      }
      if (this.gameScene?.events && this.onShopOpen) {
        this.gameScene.events.off('shop-open', this.onShopOpen);
      }
      if (this.gameScene?.events && this.onWorkbenchOpen) {
        this.gameScene.events.off('workbench-open', this.onWorkbenchOpen);
      }
      if (this.gameScene?.events && this.onFurnaceOpen) {
        this.gameScene.events.off('furnace-open', this.onFurnaceOpen);
      }
      if (this.gameScene?.events && this.onTileBroken) {
        this.gameScene.events.off('tile-broken', this.onTileBroken);
      }
      this.onCoinsChanged = null;
      this.onShopOpen = null;
      this.onWorkbenchOpen = null;
      this.onFurnaceOpen = null;
      this.onTileBroken = null;
      this.activeWorkbench = null;
      this.activeFurnace = null;
      if (this.furnacePanel) {
        this.furnacePanel.destroy();
        this.furnacePanel = null;
      }
      if (this.guideBookPanel) {
        this.guideBookPanel.destroy();
        this.guideBookPanel = null;
      }
      if (this.craftingGridView) {
        this.craftingGridView.destroy();
        this.craftingGridView = null;
      }
      if (this.mapPanel) {
        this.mapPanel.destroy();
        this.mapPanel = null;
      }
      if (this.clockBg) {
        this.clockBg.destroy();
        this.clockBg = null;
      }
      if (this.clockIcon) {
        this.clockIcon.destroy();
        this.clockIcon = null;
      }
      if (this.clockText) {
        this.clockText.destroy();
        this.clockText = null;
      }
      if (this.shopPanel) {
        this.shopPanel.destroy();
        this.shopPanel = null;
      }
      if (this.coinPopTween) {
        this.coinPopTween.stop();
        this.coinPopTween = null;
      }
      if (this.coinPopupPool) {
        for (const entry of this.coinPopupPool) {
          entry.text?.destroy();
        }
        this.coinPopupPool = [];
      }
      this.coinPopupState = createPopupState();
      if (this.input?.keyboard) {
        if (this.onTabKeyDown) {
          this.input.keyboard.off('keydown', this.onTabKeyDown);
          this.onTabKeyDown = null;
        }
        if (this.onEscKeyDown) {
          this.input.keyboard.off('keydown', this.onEscKeyDown);
          this.onEscKeyDown = null;
        }
        if (this.onGuideBookKeyDown) {
          this.input.keyboard.off('keydown', this.onGuideBookKeyDown);
          this.onGuideBookKeyDown = null;
        }
        if (this.onShortcutKeyDown) {
          this.input.keyboard.off('keydown', this.onShortcutKeyDown);
          this.onShortcutKeyDown = null;
        }
        this.input.keyboard.removeCapture([Phaser.Input.Keyboard.KeyCodes.TAB]);
      }
      this.panelOpen = false;
      this.heldItem = null;
      this.hoverSlot = -1;
      this.hoverCraftCell = -1;
      this.hoverCraftOutput = false;
      this.flashOutputTimer = 0;
      this.feedbackTimer = 0;
      this.feedbackTextStr = '';
      this.gameScene = null;
      if (this.input) {
        this.input.enabled = true;
      }
    });
  }

  playSfx(name, opts) {
    const sfx = this.gameScene?.sfx ?? this.registry.get('sfx');
    if (sfx) sfx.play(name, opts);
  }

  dropItemAtPlayer(item) {
    if (!item || !this.gameScene?.player?.body) return;
    const px = this.gameScene.player.body.center.x;
    const py = this.gameScene.player.body.center.y;
    const col = Math.floor(px / TILE_SIZE);
    const row = Math.floor(py / TILE_SIZE);
    this.gameScene.spawnDrop(col, row, item, { pickupDelay: PLAYER_DROP_PICKUP_DELAY });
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
        bgSprite = this.add.image(cx, cy, 'ui_slot', 0).setDisplaySize(rect.w, rect.h).setDepth(baseDepth);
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
    const drawBox = (g, p) => {
      g.clear();
      g.fillStyle(0x16141f, 0.92);
      g.fillRect(p.x, p.y, p.w, p.h);
      g.lineStyle(2, 0x8a8298, 1);
      g.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
    };
    if (this.equipBgGraphics && this.equipmentLayout) {
      drawBox(this.equipBgGraphics, this.equipmentLayout.panel);
    }
    if (this.hasPanelTexture) return;
    drawBox(this.panelBgGraphics, this.panelLayout.panel);
    drawBox(this.craftBgGraphics, this.craftingLayout.panel);
  }

  setPanelViewsVisible(visible) {
    if (this.panelBgImage) this.panelBgImage.setVisible(visible);
    this.panelBgGraphics.setVisible(visible && !this.hasPanelTexture);
    this.panelSlotGraphics.setVisible(visible);
    this.panelTitleText.setVisible(visible);

    this.equipBgGraphics?.setVisible(visible);
    this.equipSlotGraphics?.setVisible(visible);
    this.equipTitleText?.setVisible(visible);
    if (this.equipViews && !visible) {
      for (const ev of this.equipViews) {
        ev.placeholder.setVisible(false);
        ev.icon.setVisible(false);
      }
    }

    const showFurnace = visible && Boolean(this.activeFurnace);
    const showCraft = visible && !showFurnace;
    if (this.craftBgImage) this.craftBgImage.setVisible(visible);
    this.craftBgGraphics.setVisible(visible && !this.hasPanelTexture);
    this.craftTitleText.setVisible(visible);
    this.guideBookBtn?.setVisible(showCraft);
    this.craftingGridView?.setVisible(showCraft);
    if (showFurnace && !this.furnacePanel) {
      this.furnacePanel = new FurnacePanel(this, { panel: this.craftingLayout.panel, baseDepth: 111 });
    }
    this.furnacePanel?.setVisible(showFurnace);

    for (const v of this.panelViews) {
      if (v.bgSprite) v.bgSprite.setVisible(visible);
      if (v.numText) v.numText.setVisible(visible);
      if (!visible) {
        v.icon.setVisible(false);
        v.countText.setVisible(false);
      }
    }

    if (!visible) {
      this.hideTooltip();
      this.feedbackText.setVisible(false);
    }
    this.syncHudVisibility();
  }

  syncHudVisibility() {
    const anyOverlay = Boolean(
      this.panelOpen ||
      this.shopPanel?.isOpen ||
      this.guideBookPanel?.isOpen ||
      this.mapPanel?.isOpen
    );
    this.mapPanel?.setMinimapVisible(!anyOverlay);
    this.gameScene?.hudText?.setVisible(!anyOverlay);
    this.clockBg?.setVisible(!anyOverlay);
    this.clockIcon?.setVisible(!anyOverlay);
    this.clockText?.setVisible(!anyOverlay);
  }

  updateClockHud() {
    if (!this.clockText || !this.gameScene) return;
    const info = this.gameScene.dayTimeInfo ?? getDayTimeInfo(this.gameScene.gameClockMs ?? 0);
    const sig = `${info.dayNumber}|${info.formatted}|${info.phase}`;
    if (sig === this.lastClockSignature) return;
    this.lastClockSignature = sig;

    this.clockText.setText(`${info.dayLabel}  ${info.formatted} (${info.phaseLabel})`);
    let iconFrame = 0;
    let color = '#fff4c8';
    if (info.phase === 'malam') {
      iconFrame = 1;
      color = '#cbe8ff';
    } else if (info.phase === 'fajar' || info.phase === 'senja') {
      iconFrame = 2;
      color = '#ffd296';
    }
    this.clockIcon?.setFrame(iconFrame);
    this.clockText.setColor(color);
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

  handleTogglePanelKey() {
    if (this.shopPanel?.isOpen) {
      if (this.shopOpenedThisFrame) return;
      this.shopPanel.close();
      this.togglePanel();
    } else {
      this.togglePanel();
    }
  }

  repositionPanelViews() {
    if (this.equipmentLayout && this.equipTitleText && this.equipViews) {
      this.equipTitleText.setPosition(
        Math.round(this.equipmentLayout.title.x + this.equipmentLayout.title.w / 2),
        this.equipmentLayout.title.y + 4
      );
      for (let i = 0; i < this.equipViews.length; i += 1) {
        const ev = this.equipViews[i];
        const rect = this.equipmentLayout.slots[i];
        if (!rect) continue;
        ev.rect = rect;
        const cx = Math.round(rect.x + rect.w / 2);
        const cy = Math.round(rect.y + rect.h / 2);
        ev.placeholder.setPosition(cx, cy);
        ev.icon.setPosition(cx, cy);
      }
    }
    const ip = this.panelLayout.panel;
    if (this.panelBgImage) {
      this.panelBgImage.setPosition(ip.x, ip.y).setSize(ip.w, ip.h);
    }
    this.panelTitleText.setPosition(
      Math.round(this.panelLayout.title.x + this.panelLayout.title.w / 2),
      this.panelLayout.title.y + 4
    );

    for (let i = 0; i < this.panelViews.length; i += 1) {
      const v = this.panelViews[i];
      const rect = this.panelLayout.slots[i];
      if (!rect) continue;
      v.rect = rect;
      const cx = Math.round(rect.x + rect.w / 2);
      const cy = Math.round(rect.y + rect.h / 2);
      v.bgSprite?.setPosition(cx, cy).setDisplaySize(rect.w, rect.h);
      v.icon?.setPosition(cx, cy);
      v.numText?.setPosition(rect.x + 3, rect.y + 2);
      v.countText?.setPosition(rect.x + rect.w - 3, rect.y + rect.h - 2);
    }

    const cp = this.craftingLayout.panel;
    if (this.craftBgImage) {
      this.craftBgImage.setPosition(cp.x, cp.y).setSize(cp.w, cp.h);
    }
    this.craftTitleText.setPosition(
      Math.round(this.craftingLayout.title.x + this.craftingLayout.title.w / 2),
      this.craftingLayout.title.y + 4
    );
    this.guideBookBtnRect = { x: cp.x + cp.w - 30, y: cp.y + 10, w: 20, h: 20 };
    if (this.guideBookBtn) {
      if (typeof this.guideBookBtn.setPosition === 'function') {
        this.guideBookBtn.setPosition(this.guideBookBtnRect.x + 10, this.guideBookBtnRect.y + 10);
      }
    }
    this.feedbackText.setPosition(Math.round(cp.x + cp.w / 2), cp.y + cp.h + 4);
    this.drawPanelBackgrounds();
  }

  returnGridItemsToInventoryOrDrop() {
    const inv = this.gameScene?.inventory;
    if (!this.craftingGridView || !inv) return;
    const drops = this.craftingGridView.returnAllToInventory(inv);
    for (const drop of drops) {
      if (!this.gameScene?.player) break;
      const px = this.gameScene.player.body.center.x;
      const py = this.gameScene.player.body.center.y;
      const col = Math.floor(px / TILE_SIZE);
      const row = Math.floor(py / TILE_SIZE);
      this.gameScene.spawnDrop(col, row, drop);
    }
  }

  setCraftingSize(size) {
    if (this.activeCraftSize === size && this.craftingGridView) return;
    this.returnGridItemsToInventoryOrDrop();
    if (this.craftingGridView) {
      this.craftingGridView.destroy();
      this.craftingGridView = null;
    }
    this.activeCraftSize = size;
    this.combinedLayout = getCombinedGridLayout(GAME_WIDTH, GAME_HEIGHT, size);
    this.equipmentLayout = this.combinedLayout.equipment;
    this.panelLayout = this.combinedLayout.inventory;
    this.craftingLayout = this.combinedLayout.crafting;
    this.repositionPanelViews();
    this.craftingGridView = new CraftingGridView(this, {
      size,
      layout: this.craftingLayout.grid,
      recipes: GRID_RECIPES,
      baseDepth: 111,
    });
    this.craftingGridView.setVisible(this.panelOpen);
    this.lastSignature = null;
  }

  openWorkbench(payload) {
    if (!payload || !Number.isInteger(payload.col) || !Number.isInteger(payload.row)) return;
    if (this.mapPanel?.isOpen) this.mapPanel.close();
    if (this.shopPanel?.isOpen) this.shopPanel.close();
    this.activeFurnace = null;
    this.activeWorkbench = { col: payload.col, row: payload.row };
    this.setCraftingSize(3);
    this.craftTitleText.setText('Workbench');
    if (!this.panelOpen) {
      this.panelOpen = true;
      this.setPanelViewsVisible(true);
      this.playSfx('ui_open');
    } else {
      this.setPanelViewsVisible(true);
    }
    this.lastSignature = null;
  }

  openFurnace(payload) {
    if (!payload || !Number.isInteger(payload.col) || !Number.isInteger(payload.row)) return;
    if (this.mapPanel?.isOpen) this.mapPanel.close();
    if (this.shopPanel?.isOpen) this.shopPanel.close();
    if (this.guideBookPanel?.isOpen) this.guideBookPanel.close();
    this.activeWorkbench = null;
    this.activeFurnace = { col: payload.col, row: payload.row };
    this.gameScene?.getOrCreateFurnace?.(payload.col, payload.row);
    this.setCraftingSize(INVENTORY_CRAFT_GRID_SIZE);
    if (this.furnacePanel) {
      this.furnacePanel.destroy();
      this.furnacePanel = null;
    }
    this.furnacePanel = new FurnacePanel(this, { panel: this.craftingLayout.panel, baseDepth: 111 });
    this.craftTitleText.setText('Furnace');
    if (!this.panelOpen) {
      this.panelOpen = true;
      this.playSfx('ui_open');
    }
    this.setPanelViewsVisible(true);
    this.lastSignature = null;
  }

  handleFurnaceSlotClick(hitArea, pointer) {
    if (!this.activeFurnace || !this.gameScene) return;
    const state = this.gameScene.getOrCreateFurnace(this.activeFurnace.col, this.activeFurnace.row);
    if (!state) return;
    const inv = this.gameScene.inventory;
    const isRight = pointer.rightButtonDown();

    if (hitArea === 'furnace_output') {
      if (!state.output || state.output.count <= 0) return;
      const out = state.output;
      if (pointer?.event?.shiftKey && inv) {
        const remaining = addItem(inv, out.itemId, out.count);
        const moved = out.count - remaining;
        if (moved > 0) {
          state.output = remaining > 0 ? { itemId: out.itemId, count: remaining } : null;
          this.playSfx('craft_ok');
        }
      } else if (!this.heldItem) {
        this.heldItem = { itemId: out.itemId, count: out.count };
        state.output = null;
        this.playSfx('ui_click');
      } else if (this.heldItem.itemId === out.itemId) {
        const maxStack = ITEMS[out.itemId]?.maxStack ?? 99;
        const space = Math.max(0, maxStack - this.heldItem.count);
        const take = Math.min(space, out.count);
        if (take > 0) {
          this.heldItem = { itemId: out.itemId, count: this.heldItem.count + take };
          const remain = out.count - take;
          state.output = remain > 0 ? { itemId: out.itemId, count: remain } : null;
          this.playSfx('ui_click');
        }
      }
      this.lastSignature = null;
      return;
    }

    const field = hitArea === 'furnace_input' ? 'input' : 'fuel';
    const tmpInv = { slots: [state[field]] };
    const nextHeld = isRight
      ? rightClickSlot(tmpInv, this.heldItem, 0)
      : leftClickSlot(tmpInv, this.heldItem, 0);
    state[field] = tmpInv.slots[0];
    this.heldItem = nextHeld;
    this.playSfx('ui_click');
    this.lastSignature = null;
  }

  togglePanel() {
    if (this.panelOpen) {
      this.closePanel();
    } else {
      this.activeWorkbench = null;
      this.activeFurnace = null;
      this.setCraftingSize(INVENTORY_CRAFT_GRID_SIZE);
      this.craftTitleText.setText('Crafting');
      this.panelOpen = true;
      this.setPanelViewsVisible(true);
      this.playSfx('ui_open');
    }
  }

  closePanel() {
    if (!this.panelOpen) return;
    if (this.guideBookPanel?.isOpen) {
      this.guideBookPanel.close();
    }
    this.panelOpen = false;
    this.activeWorkbench = null;
    this.activeFurnace = null;
    this.hoverFurnaceArea = null;
    this.playSfx('ui_close');
    this.hoverSlot = -1;
    this.hoverCraftCell = -1;
    this.hoverCraftOutput = false;
    this.flashOutputTimer = 0;
    this.clearFeedback();

    const inv = this.gameScene?.inventory;
    const dropAtPlayer = (item) => {
      if (!item || !this.gameScene?.player) return;
      const px = this.gameScene.player.body.center.x;
      const py = this.gameScene.player.body.center.y;
      const col = Math.floor(px / TILE_SIZE);
      const row = Math.floor(py / TILE_SIZE);
      this.gameScene.spawnDrop(col, row, item);
    };

    if (this.heldItem && inv) {
      const leftover = returnHeldToInventory(inv, this.heldItem);
      this.heldItem = null;
      if (leftover) {
        dropAtPlayer(leftover);
      }
    }

    this.returnGridItemsToInventoryOrDrop();
    this.setPanelViewsVisible(false);
  }

  handleCoinsChanged(payload) {
    if (!this.coinText) return;
    const total = Number.isFinite(payload?.total) ? payload.total : getCoinCount(this.gameScene?.inventory);
    const delta = Number.isFinite(payload?.delta) ? payload.delta : 0;

    if (total !== this.lastCoinDisplayed) {
      this.lastCoinDisplayed = total;
      this.coinText.setText(formatCoins(total, COIN_COMPACT_THRESHOLD));
      this.triggerCoinPop();
    }

    if (delta !== 0 && !this.scene.isPaused('UI') && !this.scene.isPaused('Game')) {
      const res = addPopupDelta(this.coinPopupState, delta, this.time.now, COIN_POPUP_MERGE_MS);
      this.coinPopupState = res.state;
      for (const item of res.flush) {
        this.spawnCoinPopup(item.delta);
      }
    }
    if (this.shopPanel?.isOpen) {
      this.shopPanel.refresh();
    }
  }

  triggerCoinPop() {
    if (!this.coinText) return;
    if (this.coinPopTween) {
      this.coinPopTween.stop();
      this.coinPopTween = null;
    }
    this.coinText.setScale(1);
    const half = Math.max(20, Math.round(COIN_POP_MS / 2));
    this.coinPopTween = this.tweens.add({
      targets: this.coinText,
      scale: COIN_POP_SCALE,
      duration: half,
      yoyo: true,
      ease: 'Quad.Out',
      onComplete: () => {
        if (this.coinText) this.coinText.setScale(1);
        this.coinPopTween = null;
      },
    });
  }

  spawnCoinPopup(delta) {
    if (!this.coinPopupPool || this.coinPopupPool.length === 0 || !this.coinText) return;
    const d = Math.trunc(delta);
    if (d === 0) return;

    let entry = this.coinPopupPool.find((e) => !e.active);
    if (!entry) {
      entry = this.coinPopupPool.reduce((oldest, cur) =>
        cur.startMs < oldest.startMs ? cur : oldest
      );
    }

    const x = Math.round(this.coinText.x + this.coinText.width + 6);
    const y = Math.round(this.coinText.y);
    const sign = d > 0 ? '+' : '-';
    const label = `${sign}${formatCoins(Math.abs(d), COIN_COMPACT_THRESHOLD)}`;
    entry.active = true;
    entry.startMs = this.time.now;
    entry.startX = x;
    entry.startY = y;
    entry.text
      .setText(label)
      .setColor(d > 0 ? '#ffe066' : '#ff6b6b')
      .setPosition(x, y)
      .setAlpha(1)
      .setVisible(true);
  }

  updateCoinPopups() {
    if (!this.coinPopupPool || this.coinPopupPool.length === 0) return;
    const nowMs = this.time.now;
    const flushed = flushDuePopups(this.coinPopupState, nowMs, COIN_POPUP_MERGE_MS);
    this.coinPopupState = flushed.state;
    for (const item of flushed.flush) {
      this.spawnCoinPopup(item.delta);
    }

    for (const entry of this.coinPopupPool) {
      if (!entry.active) continue;
      const age = nowMs - entry.startMs;
      if (age >= COIN_POPUP_LIFETIME_MS) {
        entry.active = false;
        entry.text.setVisible(false);
        continue;
      }
      const t = Math.max(0, Math.min(1, age / COIN_POPUP_LIFETIME_MS));
      entry.text.setPosition(entry.startX, Math.round(entry.startY - COIN_POPUP_RISE_PX * t));
      entry.text.setAlpha(1 - t);
    }
  }

  getHpSignature() {
    const h = this.gameScene?.playerHealth;
    if (!h) return '';
    return `${h.hp}/${h.max}`;
  }

  refreshHpBar() {
    if (!this.hpBarGraphics || !this.hpBarText) return;
    const h = this.gameScene?.playerHealth;
    if (!h) return;

    const r = this.hpBarRect;
    const ratio = getHpRatio(h);
    const level = getHpLevel(ratio);
    const fillColor = HP_BAR_COLORS[level] ?? HP_BAR_COLORS.high;
    const innerX = r.x + 2;
    const innerY = r.y + 2;
    const innerW = r.w - 4;
    const innerH = r.h - 4;
    const fillW = Math.round(innerW * ratio);

    const g = this.hpBarGraphics;
    g.clear();
    g.fillStyle(HP_BAR_COLORS.border, 1);
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle(HP_BAR_COLORS.bg, 1);
    g.fillRect(innerX, innerY, innerW, innerH);
    if (fillW > 0) {
      g.fillStyle(fillColor, 1);
      g.fillRect(innerX, innerY, fillW, innerH);
    }

    this.hpBarText.setText(`HP ${h.hp}/${h.max}`);
  }

  getSignature() {
    if (!this.gameScene || !this.gameScene.inventory) return '';
    const { inventory, selectedSlot } = this.gameScene;
    const heldPart = this.heldItem ? `${this.heldItem.itemId}:${this.heldItem.count}` : '';
    const craftSig = this.panelOpen && !this.activeFurnace && this.craftingGridView
      ? this.craftingGridView.getSignature()
      : '';
    const furnaceSig = this.panelOpen && this.activeFurnace && this.furnacePanel
      ? this.furnacePanel.getSignature(this.gameScene.getOrCreateFurnace(this.activeFurnace.col, this.activeFurnace.row))
      : '';
    const equip = this.gameScene.equipment;
    const equipSig = EQUIPMENT_SLOTS.map((k) => equip?.[k]?.itemId ?? '').join(',');
    const parts = [
      String(this.panelOpen ? 1 : 0),
      String(selectedSlot),
      String(this.hoverSlot),
      String(this.hoverEquipSlot ?? ''),
      String(this.hoverCraftCell),
      String(this.hoverCraftOutput ? 1 : 0),
      String(this.hoverFurnaceArea ?? ''),
      String(this.flashOutputTimer > 0 ? 1 : 0),
      this.feedbackTextStr,
      heldPart,
      craftSig,
      furnaceSig,
      equipSig,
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

    const hg = this.slotGraphics;
    hg.clear();
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      this.renderSlotView(hg, this.hotbarViews[i], inventory.slots[i], i === selectedSlot);
    }
    const activeSlot = inventory.slots[selectedSlot];
    const activeName = activeSlot ? (ITEMS[activeSlot.itemId]?.name ?? activeSlot.itemId) : '';
    this.selectedNameText.setText(activeName);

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

      if (this.equipSlotGraphics && this.equipViews) {
        const eg = this.equipSlotGraphics;
        eg.clear();
        const equip = this.gameScene.equipment || {};
        const totalDef = getTotalDefense(equip, ITEMS);
        this.equipTitleText?.setText(totalDef > 0 ? `DEF+${totalDef}` : 'DEF');
        for (const ev of this.equipViews) {
          const r = ev.rect;
          const isHover = ev.key === this.hoverEquipSlot;
          eg.fillStyle(isHover ? 0x3b354d : 0x262233, 0.96);
          eg.fillRect(r.x, r.y, r.w, r.h);
          eg.lineStyle(isHover ? 2 : 1, isHover ? 0xf8d040 : 0x6e6a7c, 1);
          eg.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
          const entry = equip[ev.key];
          const itemDef = entry ? ITEMS[entry.itemId] : null;
          if (itemDef && this.hasItemsTexture) {
            ev.icon.setTexture('items', itemDef.iconFrame).setVisible(true);
            ev.placeholder.setVisible(false);
          } else {
            ev.icon.setVisible(false);
            ev.placeholder.setVisible(true);
          }
        }
      }

      if (this.activeFurnace && this.furnacePanel) {
        const fState = this.gameScene.getOrCreateFurnace(this.activeFurnace.col, this.activeFurnace.row);
        this.furnacePanel.render(fState, this.hoverFurnaceArea);
      } else {
        this.craftingGridView?.render(
          this.hoverCraftCell,
          this.hoverCraftOutput,
          this.flashOutputTimer > 0
        );
      }

      if (this.feedbackTextStr) {
        this.feedbackText.setText(this.feedbackTextStr).setVisible(true);
      } else {
        this.feedbackText.setVisible(false);
      }
    }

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

    const craftOut = this.panelOpen && this.hoverCraftOutput ? this.craftingGridView?.getOutput() : null;
    const craftCellItem = this.panelOpen && !this.heldItem && this.hoverCraftCell >= 0
      ? this.craftingGridView?.getCellItem(this.hoverCraftCell)
      : null;

    const equipHoverItem = this.panelOpen && !this.heldItem && this.hoverEquipSlot
      ? this.gameScene?.equipment?.[this.hoverEquipSlot]
      : null;

    if (craftOut) {
      this.setTooltipEntries(
        getItemTooltipEntries(craftOut.itemId, craftOut.count, { titleColor: '#fff4c8' })
      );
    } else if (craftCellItem) {
      this.setTooltipEntries(
        getItemTooltipEntries(craftCellItem.itemId, 1, { titleColor: '#ffffff' })
      );
    } else if (equipHoverItem) {
      this.setTooltipEntries(
        getItemTooltipEntries(equipHoverItem.itemId, 1, { titleColor: '#fff4c8' })
      );
    } else if (
      this.panelOpen &&
      !this.heldItem &&
      this.hoverSlot >= 0 &&
      inventory.slots[this.hoverSlot]
    ) {
      const itemId = inventory.slots[this.hoverSlot].itemId;
      this.setTooltipEntries(
        getItemTooltipEntries(itemId, 1, { titleColor: '#ffffff' })
      );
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
    if (this.flashOutputTimer > 0) {
      this.flashOutputTimer = Math.max(0, this.flashOutputTimer - dt);
    }

    this.shopPanel?.update(dt);
    this.guideBookPanel?.update(dt);

    if (Phaser.Input.Keyboard.JustDown(this.mKey)) {
      if (this.mapPanel?.isOpen) {
        this.mapPanel.close();
      } else if (!this.shopPanel?.isOpen && !this.panelOpen) {
        this.mapPanel?.open();
      }
    }

    if (this.shopPanel?.isOpen) {
      if (this.shopOpenedThisFrame) {
        this.shopOpenedThisFrame = false;
      } else if (Phaser.Input.Keyboard.JustDown(this.fKey)) {
        if (this.gameScene) {
          this.gameScene.shopCloseCooldownUntilMs = (this.gameScene.gameClockMs ?? 0) + 200;
        }
        this.shopPanel.close();
      } else if (Phaser.Input.Keyboard.JustDown(this.iKey)) {
        this.handleTogglePanelKey();
      }
    } else if (Phaser.Input.Keyboard.JustDown(this.iKey)) {
      if (this.mapPanel?.isOpen) {
        this.mapPanel.close();
      }
      this.handleTogglePanelKey();
    }

    this.mapPanel?.update(dt);
    this.updateClockHud();
    this.syncHudVisibility();

    if (this.panelOpen && this.activeWorkbench && this.gameScene?.player?.body) {
      const px = this.gameScene.player.body.center.x;
      const py = this.gameScene.player.body.center.y;
      if (
        shouldCloseWorkbench(
          this.gameScene.worldData,
          this.activeWorkbench,
          px,
          py,
          REACH_TILES,
          TILE_SIZE
        )
      ) {
        this.closePanel();
      }
    }

    if (this.panelOpen && this.activeFurnace && this.gameScene?.player?.body) {
      const px = this.gameScene.player.body.center.x;
      const py = this.gameScene.player.body.center.y;
      if (
        shouldCloseFurnace(
          this.gameScene.worldData,
          this.activeFurnace,
          px,
          py,
          REACH_TILES,
          TILE_SIZE
        )
      ) {
        this.closePanel();
      }
    }

    if (this.panelOpen) {
      const pointer = this.input.activePointer;
      const hit = hitTestInventoryAndCrafting(this.combinedLayout, pointer.x, pointer.y);
      this.hoverSlot = hit.area === 'inventory' ? hit.slot : -1;
      this.hoverEquipSlot = hit.area === 'equipment' ? hit.equipSlot : null;
      if (this.activeFurnace && this.furnacePanel) {
        this.hoverFurnaceArea = this.furnacePanel.hitTest(pointer.x, pointer.y);
        this.hoverCraftCell = -1;
        this.hoverCraftOutput = false;
      } else {
        this.hoverFurnaceArea = null;
        this.hoverCraftCell = hit.area === 'crafting_grid' ? hit.cellIndex : -1;
        this.hoverCraftOutput = hit.area === 'crafting_output';
      }
    } else {
      this.hoverSlot = -1;
      this.hoverEquipSlot = null;
      this.hoverCraftCell = -1;
      this.hoverCraftOutput = false;
      this.hoverFurnaceArea = null;
    }

    const hpSig = this.getHpSignature();
    if (hpSig !== this.lastHpSignature) {
      this.lastHpSignature = hpSig;
      this.refreshHpBar();
    }

    const sig = this.getSignature();
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      this.refreshUI();
    }

    this.updateCoinPopups();
    this.updateCursorOverlays();
  }
}

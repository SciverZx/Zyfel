import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { ITEMS } from '../data/items.js';
import { GRID_RECIPES } from '../data/gridRecipes.js';
import { recipeToMatrix } from '../logic/craftingGrid.js';
import {
  SHORTCUT_ENTRIES,
  getSpreadRecipes,
  getRecipeGuideStatus,
  autoFillRecipeIntoGrid,
} from '../logic/guideBook.js';
import { autoFillRecipeMaxIntoGrid } from '../logic/inventoryShortcuts.js';
import { getItemTooltipEntries } from '../logic/itemTooltip.js';

const BOOK_W = 504;
const BOOK_H = 276;
const CARD_W = 214;
const CARD_H = 58;
const CARD_GAP_Y = 6;
const MINI_CELL = 14;
const MINI_GAP = 1;

export default class GuideBookPanel {
  constructor(uiScene, gameScene) {
    this.uiScene = uiScene;
    this.gameScene = gameScene;
    this.recipes = GRID_RECIPES;
    this.isOpen = false;
    this.spreadIndex = 0;
    this.flipTween = null;

    this.bookX = Math.round((GAME_WIDTH - BOOK_W) / 2);
    this.bookY = Math.round((GAME_HEIGHT - BOOK_H) / 2);
    this.centerX = this.bookX + Math.round(BOOK_W / 2);
    this.centerY = this.bookY + Math.round(BOOK_H / 2);

    this.container = uiScene.add.container(this.centerX, this.centerY).setDepth(160).setVisible(false);

    this.dimBg = uiScene.add.graphics().setDepth(159).setVisible(false);
    this.dimBg.fillStyle(0x1a1410, 0.55);
    this.dimBg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    if (uiScene.textures.exists('guide_book_spread')) {
      this.bookBg = uiScene.add.image(0, 0, 'guide_book_spread').setOrigin(0.5, 0.5);
      this.container.add(this.bookBg);
    } else {
      const g = uiScene.add.graphics();
      g.fillStyle(0x7a4a2a, 1).fillRect(-BOOK_W / 2, -BOOK_H / 2, BOOK_W, BOOK_H);
      g.fillStyle(0xf4f0e0, 1).fillRect(-BOOK_W / 2 + 12, -BOOK_H / 2 + 10, BOOK_W - 24, BOOK_H - 26);
      this.bookBg = g;
      this.container.add(g);
    }

    this.headerLeft = uiScene.add.text(-BOOK_W / 2 + 26, -BOOK_H / 2 + 18, 'Panduan Resep', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#4a2e1c',
      fontStyle: 'bold',
    });
    this.headerRight = uiScene.add.text(BOOK_W / 2 - 26, -BOOK_H / 2 + 18, 'Hal 1 / 2', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#7a4a2a',
    }).setOrigin(1, 0);
    this.container.add([this.headerLeft, this.headerRight]);

    this.dynamicGroup = uiScene.add.container(0, 0);
    this.container.add(this.dynamicGroup);

    this.prevRect = { x: this.bookX + 24, y: this.bookY + 234, w: 68, h: 18 };
    this.nextRect = { x: this.bookX + 412, y: this.bookY + 234, w: 68, h: 18 };
    this.closeRect = { x: this.bookX + BOOK_W - 26, y: this.bookY + 10, w: 18, h: 18 };

    this.navGraphics = uiScene.add.graphics();
    this.prevText = uiScene.add.text(
      -BOOK_W / 2 + 58,
      -BOOK_H / 2 + 243,
      '< Prev',
      { fontFamily: 'monospace', fontSize: '9px', color: '#1a1410' }
    ).setOrigin(0.5, 0.5);
    this.nextText = uiScene.add.text(
      BOOK_W / 2 - 58,
      -BOOK_H / 2 + 243,
      'Next >',
      { fontFamily: 'monospace', fontSize: '9px', color: '#1a1410' }
    ).setOrigin(0.5, 0.5);
    this.closeText = uiScene.add.text(
      BOOK_W / 2 - 17,
      -BOOK_H / 2 + 19,
      'X',
      { fontFamily: 'monospace', fontSize: '10px', color: '#f4f0e0', stroke: '#1a1410', strokeThickness: 2 }
    ).setOrigin(0.5, 0.5);
    this.container.add([this.navGraphics, this.prevText, this.nextText, this.closeText]);

    this.cardHitboxes = [];
    this.itemHitboxes = [];
    this.tooltipBg = uiScene.add.graphics().setDepth(170).setVisible(false);
    this.tooltipText = uiScene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#fff4c8',
      stroke: '#14100c',
      strokeThickness: 2,
    }).setDepth(171).setVisible(false);
    this.feedbackText = uiScene.add.text(0, BOOK_H / 2 - 22, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#d84838',
      backgroundColor: '#f4f0e0',
    }).setOrigin(0.5, 0.5).setVisible(false);
    this.container.add(this.feedbackText);
    this.feedbackTimer = 0;
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.feedbackText.setVisible(false);
    this.feedbackTimer = 0;
    this.dimBg.setVisible(true);
    this.container.setVisible(true).setScale(0.92, 0.92);
    this.renderSpread();
    this.uiScene.tweens.add({
      targets: this.container,
      scaleX: 1,
      scaleY: 1,
      duration: 120,
      ease: 'Quad.Out',
    });
    this.uiScene.playSfx?.('ui_open');
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    if (this.flipTween) {
      this.flipTween.stop();
      this.flipTween = null;
    }
    this.dimBg.setVisible(false);
    this.container.setVisible(false).setScale(1, 1);
    this.hideTooltip();
    this.uiScene.playSfx?.('ui_close');
  }

  flipTo(nextIndex) {
    const spread = getSpreadRecipes(this.recipes, nextIndex);
    if (spread.spreadIndex === this.spreadIndex) return;
    this.spreadIndex = spread.spreadIndex;
    this.hideTooltip();
    if (this.flipTween) this.flipTween.stop();
    this.flipTween = this.uiScene.tweens.add({
      targets: this.dynamicGroup,
      scaleX: 0.08,
      duration: 75,
      ease: 'Quad.In',
      onComplete: () => {
        this.renderSpread();
        this.flipTween = this.uiScene.tweens.add({
          targets: this.dynamicGroup,
          scaleX: 1,
          duration: 95,
          ease: 'Quad.Out',
          onComplete: () => {
            this.flipTween = null;
          },
        });
      },
    });
    this.uiScene.playSfx?.('ui_open');
  }

  renderSpread() {
    this.dynamicGroup.removeAll(true);
    this.cardHitboxes = [];
    this.itemHitboxes = [];
    this.hideTooltip();

    const inv = this.gameScene?.inventory ?? null;
    const gridView = this.uiScene?.craftingGridView ?? null;
    const grid = gridView?.grid ?? null;
    const gridSize = this.uiScene?.activeCraftSize ?? 2;

    const spread = getSpreadRecipes(this.recipes, this.spreadIndex);
    this.spreadIndex = spread.spreadIndex;
    this.headerRight.setText(`Hal ${spread.spreadIndex + 1} / ${spread.totalSpreads}`);

    // Draw nav buttons
    const ng = this.navGraphics;
    ng.clear();
    const canPrev = spread.spreadIndex > 0;
    const canNext = spread.spreadIndex < spread.totalSpreads - 1;
    const drawBtn = (lx, ly, w, h, enabled) => {
      ng.fillStyle(enabled ? 0xd8b070 : 0xa8a8b8, 1);
      ng.fillRect(lx, ly, w, h);
      ng.lineStyle(1, 0x4a2e1c, 1);
      ng.strokeRect(lx + 0.5, ly + 0.5, w - 1, h - 1);
    };
    drawBtn(-BOOK_W / 2 + 24, -BOOK_H / 2 + 234, 68, 18, canPrev);
    drawBtn(BOOK_W / 2 - 92, -BOOK_H / 2 + 234, 68, 18, canNext);
    this.prevText.setAlpha(canPrev ? 1 : 0.45);
    this.nextText.setAlpha(canNext ? 1 : 0.45);

    const drawCard = (recipe, localX, localY) => {
      const status = getRecipeGuideStatus(recipe, gridSize, inv, grid);
      const borderCol =
        status.status === 'ok'
          ? 0x4a9a3a
          : status.status === 'missing'
            ? 0xd84838
            : 0xf08838;
      const g = this.uiScene.add.graphics();
      g.fillStyle(0xf4f0e0, 1).fillRect(localX, localY, CARD_W, CARD_H);
      g.lineStyle(1, 0xb07840, 1).strokeRect(localX + 0.5, localY + 0.5, CARD_W - 1, CARD_H - 1);
      g.fillStyle(borderCol, 1).fillRect(localX, localY, 3, CARD_H);

      const mat = recipeToMatrix(recipe);
      const gx0 = localX + 8;
      const gy0 = localY + Math.round((CARD_H - (3 * MINI_CELL + 2 * MINI_GAP)) / 2);
      const hasItemsTex = this.uiScene.textures.exists('items');
      const icons = [];

      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          const cx = gx0 + c * (MINI_CELL + MINI_GAP);
          const cy = gy0 + r * (MINI_CELL + MINI_GAP);
          const itemId = mat && r < mat.height && c < mat.width ? mat.rows[r][c] : null;
          const isMissingItem = Boolean(itemId && status.missing[itemId]);
          g.fillStyle(itemId ? 0xf4f0e0 : 0xd8b070, 1).fillRect(cx, cy, MINI_CELL, MINI_CELL);
          g.lineStyle(1, isMissingItem ? 0xd84838 : (itemId ? 0x4a2e1c : 0xb07840), 1)
            .strokeRect(cx + 0.5, cy + 0.5, MINI_CELL - 1, MINI_CELL - 1);
          if (itemId && ITEMS[itemId]) {
            this.itemHitboxes.push({
              x: this.centerX + cx,
              y: this.centerY + cy,
              w: MINI_CELL,
              h: MINI_CELL,
              itemId,
              label: ITEMS[itemId].name ?? itemId,
              isMissing: isMissingItem,
            });
            if (hasItemsTex) {
              const img = this.uiScene.add
                .image(cx + MINI_CELL / 2, cy + MINI_CELL / 2, 'items', ITEMS[itemId].iconFrame)
                .setDisplaySize(12, 12);
              icons.push(img);
            }
          }
        }
      }

      // Arrow
      const ax = gx0 + 3 * MINI_CELL + 2 * MINI_GAP + 5;
      const ay = localY + Math.round(CARD_H / 2);
      const arrow = this.uiScene.add.text(ax, ay, '→', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#4a2e1c',
      }).setOrigin(0, 0.5);

      // Output slot
      const ox = ax + 15;
      const oy = localY + Math.round((CARD_H - 28) / 2);
      g.fillStyle(0xd8b070, 1).fillRect(ox, oy, 28, 28);
      g.lineStyle(1, 0x4a2e1c, 1).strokeRect(ox + 0.5, oy + 0.5, 27, 27);
      const outDef = ITEMS[recipe.output.itemId];
      this.itemHitboxes.push({
        x: this.centerX + ox,
        y: this.centerY + oy,
        w: 28,
        h: 28,
        itemId: recipe.output.itemId,
        label: (outDef?.name ?? recipe.output.itemId) + (recipe.output.count > 1 ? ` x${recipe.output.count}` : ''),
        isMissing: false,
      });
      if (hasItemsTex && outDef) {
        icons.push(
          this.uiScene.add
            .image(ox + 14, oy + 14, 'items', outDef.iconFrame)
            .setDisplaySize(22, 22)
        );
      }
      if (recipe.output.count > 1) {
        icons.push(
          this.uiScene.add
            .text(ox + 26, oy + 26, `x${recipe.output.count}`, {
              fontFamily: 'monospace',
              fontSize: '8px',
              color: '#1a1410',
              stroke: '#f4f0e0',
              strokeThickness: 2,
            })
            .setOrigin(1, 1)
        );
      }

      const tx = ox + 34;
      const titleText = this.uiScene.add.text(tx, localY + 12, outDef?.name ?? recipe.id, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#1a1410',
        wordWrap: { width: CARD_W - (tx - localX) - 4 },
      });
      const statusColor =
        status.status === 'ok'
          ? '#4a9a3a'
          : status.status === 'missing'
            ? '#d84838'
            : '#f08838';
      const statusText = this.uiScene.add.text(tx, localY + 34, status.label, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: statusColor,
      });

      this.dynamicGroup.add([g, arrow, titleText, statusText, ...icons]);
      this.cardHitboxes.push({
        recipe,
        x: this.centerX + localX,
        y: this.centerY + localY,
        w: CARD_W,
        h: CARD_H,
      });
    };

    const leftX = -BOOK_W / 2 + 24;
    const rightX = -BOOK_W / 2 + 266;
    const startY = -BOOK_H / 2 + 38;

    if (spread.isShortcutsSpread) {
      this.headerLeft.setText('Daftar Shortcut');
      const mid = Math.ceil(SHORTCUT_ENTRIES.length / 2);
      const drawShortcutColumn = (items, colX) => {
        items.forEach((entry, i) => {
          const y = startY + i * 36;
          const kText = this.uiScene.add.text(colX, y, entry.key, {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: '#4a2e1c',
            fontStyle: 'bold',
          });
          const dText = this.uiScene.add.text(colX, y + 12, entry.desc, {
            fontFamily: 'monospace',
            fontSize: '8px',
            color: '#1a1410',
            wordWrap: { width: CARD_W - 6 },
          });
          this.dynamicGroup.add([kText, dText]);
        });
      };
      drawShortcutColumn(SHORTCUT_ENTRIES.slice(0, mid), leftX);
      drawShortcutColumn(SHORTCUT_ENTRIES.slice(mid), rightX);
      return;
    }

    this.headerLeft.setText('Panduan Resep');
    spread.left.forEach((recipe, i) => {
      drawCard(recipe, leftX, startY + i * (CARD_H + CARD_GAP_Y));
    });
    spread.right.forEach((recipe, i) => {
      drawCard(recipe, rightX, startY + i * (CARD_H + CARD_GAP_Y));
    });
  }

  handleKeyDown(event) {
    if (!this.isOpen || event?.repeat) return false;
    const code = event?.code;
    if (code === 'KeyA' || code === 'ArrowLeft') {
      if (event?.preventDefault) event.preventDefault();
      this.flipTo(this.spreadIndex - 1);
      return true;
    }
    if (code === 'KeyD' || code === 'ArrowRight') {
      if (event?.preventDefault) event.preventDefault();
      this.flipTo(this.spreadIndex + 1);
      return true;
    }
    return false;
  }

  handlePointerDown(pointer) {
    if (!this.isOpen) return;
    const x = pointer.x;
    const y = pointer.y;

    const inside = (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

    if (inside(this.closeRect)) {
      this.close();
      return;
    }
    if (inside(this.prevRect)) {
      this.flipTo(this.spreadIndex - 1);
      return;
    }
    if (inside(this.nextRect)) {
      this.flipTo(this.spreadIndex + 1);
      return;
    }

    for (const card of this.cardHitboxes) {
      if (inside(card)) {
        this.onRecipeClick(card.recipe, Boolean(pointer?.event?.shiftKey));
        return;
      }
    }
  }

  onRecipeClick(recipe, fillMax = false) {
    const inv = this.gameScene?.inventory;
    const gridView = this.uiScene?.craftingGridView;
    const gridSize = this.uiScene?.activeCraftSize ?? 2;
    if (!inv || !gridView) return;

    const res = fillMax
      ? autoFillRecipeMaxIntoGrid(recipe, gridView.grid, gridSize, inv)
      : autoFillRecipeIntoGrid(recipe, gridView.grid, gridSize, inv);
    if (res.ok) {
      for (const drop of res.drops) {
        if (!this.gameScene?.player) break;
        const px = this.gameScene.player.body.center.x;
        const py = this.gameScene.player.body.center.y;
        this.gameScene.spawnDrop(Math.floor(px / 32), Math.floor(py / 32), drop);
      }
      this.uiScene.lastSignature = null;
      this.uiScene.playSfx?.('craft_ok');
      this.close();
      return;
    }

    if (res.reason === 'needs_workbench') {
      this.showFeedback('Butuh workbench');
    } else if (res.reason === 'missing') {
      this.showFeedback('Bahan kurang');
    } else {
      this.showFeedback('Tidak bisa diisi');
    }
    this.uiScene.playSfx?.('craft_fail');
  }

  showFeedback(msg) {
    this.feedbackText.setText(msg).setVisible(true);
    this.feedbackTimer = 1.4;
  }

  hideTooltip() {
    this.tooltipBg?.setVisible(false);
    this.tooltipText?.setVisible(false);
  }

  updateTooltip() {
    if (!this.isOpen || !this.tooltipBg || !this.tooltipText) {
      this.hideTooltip();
      return;
    }
    const pointer = this.uiScene?.input?.activePointer;
    if (!pointer) {
      this.hideTooltip();
      return;
    }
    const px = Math.round(pointer.x);
    const py = Math.round(pointer.y);
    let hit = null;
    for (const box of this.itemHitboxes) {
      if (px >= box.x && px < box.x + box.w && py >= box.y && py < box.y + box.h) {
        hit = box;
        break;
      }
    }
    if (!hit) {
      this.hideTooltip();
      return;
    }

    const entries = getItemTooltipEntries(hit.itemId, 1, {
      titleColor: hit.isMissing ? '#ff9c8a' : '#fff4c8',
    });
    if (hit.isMissing) {
      entries[0] = { text: `${hit.label} (kurang)`, color: '#ff9c8a' };
    } else if (hit.label && hit.label !== entries[0].text) {
      entries[0] = { text: hit.label, color: '#fff4c8' };
    }
    const textBody = entries.map((e) => e.text).join('\n');
    this.tooltipText
      .setText(textBody)
      .setColor(hit.isMissing ? '#ff9c8a' : '#fff4c8')
      .setVisible(true);

    const padX = 4;
    const padY = 2;
    const boxW = Math.ceil(this.tooltipText.width) + padX * 2;
    const boxH = Math.ceil(this.tooltipText.height) + padY * 2;
    const tx = Math.max(4, Math.min(px + 10, GAME_WIDTH - boxW - 4));
    const ty = Math.max(4, Math.min(py - boxH - 4, GAME_HEIGHT - boxH - 4));

    this.tooltipBg.clear();
    this.tooltipBg.fillStyle(0x14100c, 0.95);
    this.tooltipBg.fillRect(tx, ty, boxW, boxH);
    this.tooltipBg.lineStyle(1, hit.isMissing ? 0xd84838 : 0x8a8298, 1);
    this.tooltipBg.strokeRect(tx + 0.5, ty + 0.5, boxW - 1, boxH - 1);
    this.tooltipBg.setVisible(true);
    this.tooltipText.setPosition(tx + padX, ty + padY);
  }

  update(dt) {
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.feedbackText.setVisible(false);
      }
    }
    this.updateTooltip();
  }

  destroy() {
    if (this.flipTween) {
      this.flipTween.stop();
      this.flipTween = null;
    }
    this.tooltipBg?.destroy();
    this.tooltipText?.destroy();
    this.dimBg?.destroy();
    this.container?.destroy();
    this.uiScene = null;
    this.gameScene = null;
  }
}

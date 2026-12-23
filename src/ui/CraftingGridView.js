import {
  createCraftingGrid,
  matchRecipe,
} from '../logic/craftingGrid.js';
import {
  getCraftingGridLayout,
  hitTestCraftingGrid,
  leftClickGridCell,
  rightClickGridCell,
  takeGridOutput,
  returnGridToInventory,
} from '../logic/craftingGridUi.js';

export default class CraftingGridView {
  constructor(uiScene, options = {}) {
    this.uiScene = uiScene;
    this.size = options.size ?? 2;
    this.recipes = options.recipes ?? [];
    this.baseDepth = options.baseDepth ?? 111;
    this.layout = options.layout ?? getCraftingGridLayout(options.x ?? 0, options.y ?? 0, this.size);

    this.grid = createCraftingGrid(this.size);
    this.graphics = uiScene.add.graphics().setDepth(this.baseDepth).setVisible(false);

    this.cellViews = uiScene.createSlotViews(this.layout.cells, this.baseDepth, {
      showNumbers: false,
    });
    this.outputViews = uiScene.createSlotViews([this.layout.output], this.baseDepth, {
      showNumbers: false,
    });
    this.outputView = this.outputViews[0];

    const arrow = this.layout.arrow;
    this.arrowText = uiScene.add.text(
      Math.round(arrow.x + arrow.w / 2),
      Math.round(arrow.y + arrow.h / 2),
      '→',
      {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#fff4c8',
        stroke: '#14100c',
        strokeThickness: 3,
      }
    ).setOrigin(0.5, 0.5).setDepth(this.baseDepth + 1).setVisible(false);

    this.setVisible(false);
  }

  getMatchedRecipe() {
    return matchRecipe(this.grid, this.size, this.recipes);
  }

  getOutput() {
    const recipe = this.getMatchedRecipe();
    return recipe ? recipe.output : null;
  }

  getCellItem(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.grid.length) {
      return null;
    }
    return this.grid[index] ?? null;
  }

  hitTest(x, y) {
    return hitTestCraftingGrid(this.layout, x, y);
  }

  handlePointerDown(pointer, heldItem) {
    const hit = this.hitTest(pointer.x, pointer.y);
    if (hit.area === 'grid') {
      if (pointer.rightButtonDown()) {
        return {
          handled: true,
          heldItem: rightClickGridCell(this.grid, heldItem, hit.index),
          crafted: false,
          reason: 'ok',
        };
      }
      if (pointer.leftButtonDown()) {
        return {
          handled: true,
          heldItem: leftClickGridCell(this.grid, heldItem, hit.index),
          crafted: false,
          reason: 'ok',
        };
      }
      return { handled: false, heldItem, crafted: false, reason: 'ignored' };
    }

    if (hit.area === 'output' && (pointer.leftButtonDown() || pointer.rightButtonDown())) {
      const res = takeGridOutput(this.grid, this.size, this.recipes, heldItem);
      return {
        handled: true,
        heldItem: res.held,
        crafted: res.ok,
        reason: res.reason,
        output: res.output,
      };
    }

    return { handled: false, heldItem, crafted: false, reason: 'none' };
  }

  getSignature() {
    const parts = [];
    for (let i = 0; i < this.grid.length; i += 1) {
      const slot = this.grid[i];
      parts.push(slot ? `${slot.itemId}:${slot.count}` : '');
    }
    const out = this.getOutput();
    parts.push(out ? `out:${out.itemId}:${out.count}` : 'out:');
    return parts.join(',');
  }

  render(hoverCell = -1, hoverOutput = false, flashOutput = false) {
    const g = this.graphics;
    g.clear();
    for (let i = 0; i < this.cellViews.length; i += 1) {
      this.uiScene.renderSlotView(
        g,
        this.cellViews[i],
        this.grid[i],
        false,
        i === hoverCell,
        1
      );
    }
    const out = this.getOutput();
    this.uiScene.renderSlotView(g, this.outputView, out, flashOutput, hoverOutput, 1);
  }

  setVisible(visible) {
    this.graphics.setVisible(visible);
    this.arrowText.setVisible(visible);
    for (const v of this.cellViews) {
      if (v.bgSprite) v.bgSprite.setVisible(visible);
      if (!visible) {
        v.icon.setVisible(false);
        v.countText.setVisible(false);
      }
    }
    if (this.outputView?.bgSprite) this.outputView.bgSprite.setVisible(visible);
    if (!visible && this.outputView) {
      this.outputView.icon.setVisible(false);
      this.outputView.countText.setVisible(false);
    }
  }

  returnAllToInventory(inv) {
    return returnGridToInventory(this.grid, inv);
  }

  clear() {
    this.grid = createCraftingGrid(this.size);
  }

  destroy() {
    this.graphics?.destroy();
    this.arrowText?.destroy();
    for (const v of this.cellViews) {
      v.bgSprite?.destroy();
      v.icon?.destroy();
      v.numText?.destroy();
      v.countText?.destroy();
    }
    this.cellViews = [];
    if (this.outputView) {
      this.outputView.bgSprite?.destroy();
      this.outputView.icon?.destroy();
      this.outputView.numText?.destroy();
      this.outputView.countText?.destroy();
      this.outputView = null;
    }
    this.outputViews = [];
    this.uiScene = null;
  }
}

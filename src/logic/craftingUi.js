import {
  INVENTORY_SLOT_SIZE,
  INVENTORY_SLOT_GAP,
  INVENTORY_PANEL_PADDING,
  CRAFT_GRID_COLS,
  CRAFT_GRID_ROWS,
  CRAFT_PANEL_GAP,
} from '../config.js';
import { countItem } from './inventory.js';
import { getMissingIngredients, canCraft } from './crafting.js';
import { getPanelLayout, hitTestPanel } from './inventoryUi.js';

/**
 * Batasi baris scroll daftar resep ke rentang 0..max(0, ceil(recipeCount/cols) - rows).
 */
export function clampScrollRow(scrollRow, recipeCount, cols = CRAFT_GRID_COLS, rows = CRAFT_GRID_ROWS) {
  const safeCount = Math.max(0, recipeCount);
  const totalRows = Math.ceil(safeCount / cols);
  const maxScroll = Math.max(0, totalRows - rows);
  const value = Number.isFinite(scrollRow) ? Math.trunc(scrollRow) : 0;
  return Math.max(0, Math.min(maxScroll, value));
}

/**
 * Hitung tata letak gabungan panel Tas (kiri) dan panel Crafting (kanan),
 * dipusatkan bersama sebagai satu kelompok di layar.
 */
export function getCombinedLayout(viewW, viewH, recipeCount, scrollRow = 0) {
  const baseInv = getPanelLayout(viewW, viewH);
  const cols = CRAFT_GRID_COLS;
  const rows = CRAFT_GRID_ROWS;
  const size = INVENTORY_SLOT_SIZE;
  const gap = INVENTORY_SLOT_GAP;
  const pad = INVENTORY_PANEL_PADDING;
  const titleH = baseInv.title.h;

  const craftGridW = cols * size + (cols - 1) * gap;
  const craftPanelW = craftGridW + pad * 2;
  const craftPanelH = baseInv.panel.h;

  const totalW = baseInv.panel.w + CRAFT_PANEL_GAP + craftPanelW;
  const groupX = Math.round((viewW - totalW) / 2);
  const groupY = baseInv.panel.y;
  const dx = groupX - baseInv.panel.x;

  const inventory = {
    panel: { ...baseInv.panel, x: baseInv.panel.x + dx },
    title: { ...baseInv.title, x: baseInv.title.x + dx },
    slots: baseInv.slots.map((s) => ({ ...s, x: s.x + dx })),
    dividerY: baseInv.dividerY,
  };

  const craftX = groupX + baseInv.panel.w + CRAFT_PANEL_GAP;
  const craftY = groupY;
  const clampedScroll = clampScrollRow(scrollRow, recipeCount, cols, rows);

  const cells = [];
  const startX = craftX + pad;
  const startY = craftY + pad + titleH;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (clampedScroll + r) * cols + c;
      cells.push({
        x: startX + c * (size + gap),
        y: startY + r * (size + gap),
        w: size,
        h: size,
        recipeIndex: idx < recipeCount ? idx : null,
      });
    }
  }

  const crafting = {
    panel: { x: craftX, y: craftY, w: craftPanelW, h: craftPanelH },
    title: { x: craftX + pad, y: craftY + pad, w: craftGridW, h: titleH },
    cells,
  };

  return {
    inventory,
    crafting,
    bounds: { x: groupX, y: groupY, w: totalW, h: craftPanelH },
  };
}

/**
 * Uji titik (x, y) terhadap panel Tas dan panel Crafting.
 */
export function hitTestCombined(layout, x, y) {
  if (!layout || !layout.inventory || !layout.crafting) {
    return { area: 'none', slot: -1, recipeIndex: -1, insidePanel: false };
  }

  const invHit = hitTestPanel(layout.inventory, x, y);
  if (invHit.insidePanel) {
    return {
      area: 'inventory',
      slot: invHit.slot,
      recipeIndex: -1,
      insidePanel: true,
    };
  }

  const cp = layout.crafting.panel;
  if (x >= cp.x && x < cp.x + cp.w && y >= cp.y && y < cp.y + cp.h) {
    for (const cell of layout.crafting.cells) {
      if (x >= cell.x && x < cell.x + cell.w && y >= cell.y && y < cell.y + cell.h) {
        return {
          area: 'crafting',
          slot: -1,
          recipeIndex: cell.recipeIndex !== null ? cell.recipeIndex : -1,
          insidePanel: true,
        };
      }
    }
    return { area: 'crafting', slot: -1, recipeIndex: -1, insidePanel: true };
  }

  return { area: 'none', slot: -1, recipeIndex: -1, insidePanel: false };
}

/**
 * Status ketersediaan resep menggunakan logika di src/logic/crafting.js.
 */
export function getRecipeStatus(inv, recipe) {
  const missing = getMissingIngredients(inv, recipe);
  if (missing.length > 0) {
    return { state: 'missing', missing };
  }
  if (canCraft(inv, recipe)) {
    return { state: 'ok', missing: [] };
  }
  return { state: 'no_space', missing: [] };
}

/**
 * Baris bahan untuk tooltip resep.
 */
export function getIngredientLines(inv, recipe, items) {
  if (!recipe || !Array.isArray(recipe.ingredients)) return [];
  return recipe.ingredients.map((ing) => {
    const have = countItem(inv, ing.itemId);
    const need = ing.count;
    return {
      itemId: ing.itemId,
      name: items[ing.itemId]?.name ?? ing.itemId,
      have,
      need,
      enough: have >= need,
    };
  });
}

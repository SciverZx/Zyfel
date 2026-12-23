import {
  INVENTORY_SLOT_SIZE,
  INVENTORY_SLOT_GAP,
  INVENTORY_PANEL_PADDING,
  CRAFT_PANEL_GAP,
  CRAFT_ARROW_GAP,
  INVENTORY_CRAFT_GRID_SIZE,
} from '../config.js';
import { ITEMS } from '../data/items.js';
import { addItem } from './inventory.js';
import { leftClickSlot, rightClickSlot, getPanelLayout, hitTestPanel, getEquipmentLayout, hitTestEquipment } from './inventoryUi.js';
import { matchRecipe, craftFromGrid } from './craftingGrid.js';

export function leftClickGridCell(grid, held, index) {
  return leftClickSlot({ slots: grid }, held, index);
}

export function rightClickGridCell(grid, held, index) {
  return rightClickSlot({ slots: grid }, held, index);
}

export function takeGridOutput(grid, size, recipes, held) {
  const recipe = matchRecipe(grid, size, recipes);
  if (!recipe || !recipe.output) {
    return { ok: false, reason: 'no_match', recipe: null, held, output: null };
  }

  const output = recipe.output;
  let nextHeld;
  if (!held) {
    nextHeld = { itemId: output.itemId, count: output.count };
  } else if (held.itemId === output.itemId) {
    const maxStack = ITEMS[output.itemId]?.maxStack ?? 1;
    if (held.count + output.count > maxStack) {
      return { ok: false, reason: 'no_space', recipe, held, output: null };
    }
    nextHeld = { itemId: held.itemId, count: held.count + output.count };
  } else {
    return { ok: false, reason: 'held_mismatch', recipe, held, output: null };
  }

  const crafted = craftFromGrid(grid, size, recipes, null);
  if (!crafted.ok) {
    return { ok: false, reason: crafted.reason, recipe: crafted.recipe, held, output: null };
  }

  return {
    ok: true,
    reason: 'ok',
    recipe: crafted.recipe,
    held: nextHeld,
    output: crafted.output,
  };
}

export function returnGridToInventory(grid, inv) {
  const drops = [];
  if (!Array.isArray(grid)) return drops;

  for (let i = 0; i < grid.length; i += 1) {
    const slot = grid[i];
    if (!slot || !slot.itemId || slot.count <= 0) {
      grid[i] = null;
      continue;
    }
    const leftover = inv ? addItem(inv, slot.itemId, slot.count) : slot.count;
    if (leftover > 0) {
      drops.push({ itemId: slot.itemId, count: leftover });
    }
    grid[i] = null;
  }

  return drops;
}

export function getCraftingGridLayout(x, y, size = INVENTORY_CRAFT_GRID_SIZE, opts = {}) {
  const slotSize = opts.slotSize ?? INVENTORY_SLOT_SIZE;
  const gap = opts.gap ?? INVENTORY_SLOT_GAP;
  const arrowGap = opts.arrowGap ?? CRAFT_ARROW_GAP;

  const gridW = size * slotSize + (size - 1) * gap;
  const gridH = size * slotSize + (size - 1) * gap;

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      cells.push({
        x: x + c * (slotSize + gap),
        y: y + r * (slotSize + gap),
        w: slotSize,
        h: slotSize,
        index: r * size + c,
        row: r,
        col: c,
      });
    }
  }

  const outputX = x + gridW + arrowGap;
  const outputY = y + Math.round((gridH - slotSize) / 2);

  return {
    size,
    cells,
    arrow: {
      x: x + gridW,
      y: outputY,
      w: arrowGap,
      h: slotSize,
    },
    output: {
      x: outputX,
      y: outputY,
      w: slotSize,
      h: slotSize,
    },
    bounds: {
      x,
      y,
      w: gridW + arrowGap + slotSize,
      h: gridH,
    },
  };
}

export function hitTestCraftingGrid(gridLayout, x, y) {
  if (!gridLayout || !Array.isArray(gridLayout.cells) || !gridLayout.output) {
    return { area: 'none', index: -1 };
  }

  for (const cell of gridLayout.cells) {
    if (x >= cell.x && x < cell.x + cell.w && y >= cell.y && y < cell.y + cell.h) {
      return { area: 'grid', index: cell.index };
    }
  }

  const out = gridLayout.output;
  if (x >= out.x && x < out.x + out.w && y >= out.y && y < out.y + out.h) {
    return { area: 'output', index: -1 };
  }

  return { area: 'none', index: -1 };
}

export function getCombinedGridLayout(viewW, viewH, gridSize = INVENTORY_CRAFT_GRID_SIZE) {
  const baseInv = getPanelLayout(viewW, viewH);
  const pad = INVENTORY_PANEL_PADDING;
  const titleH = baseInv.title.h;

  const probeGrid = getCraftingGridLayout(0, 0, gridSize);
  const craftInnerW = probeGrid.bounds.w;
  const craftInnerH = probeGrid.bounds.h;
  const craftPanelW = craftInnerW + pad * 2;
  const craftPanelH = Math.max(baseInv.panel.h, pad + titleH + craftInnerH + pad);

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
  const bodyH = craftPanelH - pad * 2 - titleH;
  const gridY = craftY + pad + titleH + Math.round((bodyH - craftInnerH) / 2);
  const grid = getCraftingGridLayout(craftX + pad, gridY, gridSize);

  const crafting = {
    panel: { x: craftX, y: craftY, w: craftPanelW, h: craftPanelH },
    title: { x: craftX + pad, y: craftY + pad, w: craftInnerW, h: titleH },
    grid,
  };

  const equipment = getEquipmentLayout(inventory);

  return {
    equipment,
    inventory,
    crafting,
    bounds: {
      x: equipment.panel.x,
      y: groupY,
      w: (craftX + craftPanelW) - equipment.panel.x,
      h: Math.max(craftPanelH, equipment.panel.h),
    },
  };
}

export function hitTestInventoryAndCrafting(layout, x, y) {
  if (!layout || !layout.inventory || !layout.crafting) {
    return { area: 'none', slot: -1, cellIndex: -1, insidePanel: false };
  }

  if (layout.equipment) {
    const eqHit = hitTestEquipment(layout.equipment, x, y);
    if (eqHit.insidePanel) {
      return {
        area: eqHit.slot ? 'equipment' : 'equipment_panel',
        slot: -1,
        cellIndex: -1,
        equipSlot: eqHit.slot,
        insidePanel: true,
      };
    }
  }

  const invHit = hitTestPanel(layout.inventory, x, y);
  if (invHit.insidePanel) {
    return {
      area: 'inventory',
      slot: invHit.slot,
      cellIndex: -1,
      equipSlot: null,
      insidePanel: true,
    };
  }

  const cp = layout.crafting.panel;
  if (x >= cp.x && x < cp.x + cp.w && y >= cp.y && y < cp.y + cp.h) {
    const gridHit = hitTestCraftingGrid(layout.crafting.grid, x, y);
    if (gridHit.area === 'grid') {
      return {
        area: 'crafting_grid',
        slot: -1,
        cellIndex: gridHit.index,
        insidePanel: true,
      };
    }
    if (gridHit.area === 'output') {
      return {
        area: 'crafting_output',
        slot: -1,
        cellIndex: -1,
        insidePanel: true,
      };
    }
    return { area: 'crafting', slot: -1, cellIndex: -1, insidePanel: true };
  }

  return { area: 'none', slot: -1, cellIndex: -1, insidePanel: false };
}

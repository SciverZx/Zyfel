import { addItem, countItem } from './inventory.js';
import { recipeToMatrix } from './craftingGrid.js';
import { returnGridToInventory } from './craftingGridUi.js';

export const GUIDE_BOOK_PER_SPREAD = 6;
export const GUIDE_BOOK_PER_PAGE = 3;

export const SHORTCUT_ENTRIES = [
  { key: 'Shift + Klik Hasil', desc: 'Craft maks, masuk inventory' },
  { key: 'Shift + Klik Item', desc: 'Pindah cepat hotbar <-> tas / grid' },
  { key: 'Hover + 1-9', desc: 'Tukar dengan slot hotbar / hasil ke slot' },
  { key: 'Tahan Klik Kiri + Geser', desc: 'Bagi rata stack ke kotak' },
  { key: 'Tahan Klik Kanan + Geser', desc: 'Taruh 1 item di tiap kotak' },
  { key: 'Klik Ganda', desc: 'Kumpulkan item sejenis ke kursor' },
  { key: 'Q / Shift + Q', desc: 'Buang 1 item / satu stack' },
  { key: 'Klik Luar Panel', desc: 'Buang item yang sedang dipegang' },
  { key: 'Shift + Klik Resep', desc: 'Isi grid dengan bahan sebanyak mungkin' },
  { key: 'A/D atau Panah', desc: 'Balik halaman Guide Book' },
];

export function getRecipeRequiredSize(recipe) {
  const mat = recipeToMatrix(recipe);
  if (!mat) return 0;
  return Math.max(mat.width, mat.height);
}

export function getRecipeIngredientCounts(recipe) {
  const counts = {};
  const mat = recipeToMatrix(recipe);
  if (!mat) return counts;
  for (let r = 0; r < mat.height; r += 1) {
    for (let c = 0; c < mat.width; c += 1) {
      const itemId = mat.rows[r][c];
      if (!itemId) continue;
      counts[itemId] = (counts[itemId] ?? 0) + 1;
    }
  }
  return counts;
}

export function countAvailableInGrid(grid, itemId) {
  if (!Array.isArray(grid)) return 0;
  let total = 0;
  for (const slot of grid) {
    if (slot && slot.itemId === itemId && slot.count > 0) {
      total += slot.count;
    }
  }
  return total;
}

export function getMissingForRecipe(recipe, inv, grid = null) {
  const needed = getRecipeIngredientCounts(recipe);
  const missing = {};
  for (const [itemId, need] of Object.entries(needed)) {
    const have = (inv ? countItem(inv, itemId) : 0) + (grid ? countAvailableInGrid(grid, itemId) : 0);
    if (have < need) {
      missing[itemId] = need - have;
    }
  }
  return missing;
}

export function getRecipeGuideStatus(recipe, gridSize, inv, grid = null) {
  const reqSize = getRecipeRequiredSize(recipe);
  if (reqSize <= 0) {
    return { status: 'invalid', label: 'Tidak valid', missing: {} };
  }
  if (reqSize > gridSize) {
    return { status: 'needs_workbench', label: 'Butuh workbench', missing: {} };
  }
  const missing = getMissingForRecipe(recipe, inv, grid);
  if (Object.keys(missing).length > 0) {
    return { status: 'missing', label: 'Bahan kurang', missing };
  }
  return { status: 'ok', label: 'Siap diisi', missing: {} };
}

export function getRecipeSpreadCount(recipes, perSpread = GUIDE_BOOK_PER_SPREAD) {
  if (!Array.isArray(recipes) || recipes.length === 0) return 1;
  return Math.max(1, Math.ceil(recipes.length / perSpread));
}

export function getSpreadCount(recipes, perSpread = GUIDE_BOOK_PER_SPREAD) {
  return getRecipeSpreadCount(recipes, perSpread) + 1;
}

export function getSpreadRecipes(recipes, spreadIndex = 0, perSpread = GUIDE_BOOK_PER_SPREAD) {
  const list = Array.isArray(recipes) ? recipes : [];
  const recipeSpreads = getRecipeSpreadCount(list, perSpread);
  const totalSpreads = recipeSpreads + 1;
  const idx = Math.max(0, Math.min(totalSpreads - 1, Math.trunc(spreadIndex)));
  if (idx >= recipeSpreads) {
    return {
      spreadIndex: idx,
      totalSpreads,
      isShortcutsSpread: true,
      left: [],
      right: [],
    };
  }
  const start = idx * perSpread;
  const pageRecipes = list.slice(start, start + perSpread);
  const half = Math.ceil(perSpread / 2);
  return {
    spreadIndex: idx,
    totalSpreads,
    isShortcutsSpread: false,
    left: pageRecipes.slice(0, half),
    right: pageRecipes.slice(half),
  };
}

function takeOneFromInventoryOrPool(inv, pool, itemId) {
  for (let i = 0; i < pool.length; i += 1) {
    const p = pool[i];
    if (p && p.itemId === itemId && p.count > 0) {
      p.count -= 1;
      if (p.count <= 0) pool.splice(i, 1);
      return true;
    }
  }
  if (!inv || !Array.isArray(inv.slots)) return false;
  for (let i = 0; i < inv.slots.length; i += 1) {
    const slot = inv.slots[i];
    if (slot && slot.itemId === itemId && slot.count > 0) {
      const next = slot.count - 1;
      inv.slots[i] = next > 0 ? { itemId: slot.itemId, count: next } : null;
      return true;
    }
  }
  return false;
}

export function autoFillRecipeIntoGrid(recipe, grid, gridSize, inv) {
  const mat = recipeToMatrix(recipe);
  if (!mat || !Array.isArray(grid) || !inv) {
    return { ok: false, reason: 'invalid_recipe', missing: {}, drops: [] };
  }
  if (mat.width > gridSize || mat.height > gridSize) {
    return { ok: false, reason: 'needs_workbench', missing: {}, drops: [] };
  }

  const missing = getMissingForRecipe(recipe, inv, grid);
  if (Object.keys(missing).length > 0) {
    return { ok: false, reason: 'missing', missing, drops: [] };
  }

  // Safely return existing grid items to inventory, keeping any overflow in a pool
  const overflowPool = returnGridToInventory(grid, inv);

  // Fill trimmed pattern starting at top-left (0, 0) of grid
  for (let r = 0; r < mat.height; r += 1) {
    for (let c = 0; c < mat.width; c += 1) {
      const itemId = mat.rows[r][c];
      if (!itemId) continue;
      if (takeOneFromInventoryOrPool(inv, overflowPool, itemId)) {
        grid[r * gridSize + c] = { itemId, count: 1 };
      }
    }
  }

  // Flush any remaining overflow items back into inventory (or return as drops)
  const drops = [];
  for (const item of overflowPool) {
    if (!item || item.count <= 0) continue;
    const leftover = addItem(inv, item.itemId, item.count);
    if (leftover > 0) {
      drops.push({ itemId: item.itemId, count: leftover });
    }
  }

  return { ok: true, reason: 'ok', missing: {}, drops };
}

import { HOTBAR_SIZE } from '../config.js';
import { ITEMS } from '../data/items.js';
import { addItem, canAddItem } from './inventory.js';
import { matchRecipe, craftFromGrid, recipeToMatrix } from './craftingGrid.js';
import { returnGridToInventory } from './craftingGridUi.js';

function getMaxStack(itemId) {
  return ITEMS[itemId]?.maxStack ?? 1;
}

function getTargetArrayAndSlot(inv, grid, area, index) {
  if (area === 'inventory' && inv && Array.isArray(inv.slots) && index >= 0 && index < inv.slots.length) {
    return { arr: inv.slots, slot: inv.slots[index] };
  }
  if (area === 'crafting_grid' && Array.isArray(grid) && index >= 0 && index < grid.length) {
    return { arr: grid, slot: grid[index] };
  }
  return null;
}

export function shiftClickOutputMax(grid, gridSize, recipes, inv, maxIterations = 256) {
  if (!Array.isArray(grid) || !inv) {
    return { ok: false, craftedCount: 0, totalOutputCount: 0, itemId: null, reason: 'invalid' };
  }
  const firstMatch = matchRecipe(grid, gridSize, recipes);
  if (!firstMatch || !firstMatch.output) {
    return { ok: false, craftedCount: 0, totalOutputCount: 0, itemId: null, reason: 'no_match' };
  }

  const targetId = firstMatch.id;
  const outputItemId = firstMatch.output.itemId;
  let craftedCount = 0;
  let totalOutputCount = 0;
  let stopReason = 'done';

  for (let i = 0; i < maxIterations; i += 1) {
    const current = matchRecipe(grid, gridSize, recipes);
    if (!current || current.id !== targetId) {
      stopReason = 'missing';
      break;
    }
    if (!canAddItem(inv, current.output.itemId, current.output.count)) {
      stopReason = 'no_space';
      break;
    }
    const res = craftFromGrid(grid, gridSize, recipes, inv);
    if (!res.ok) {
      stopReason = res.reason;
      break;
    }
    craftedCount += 1;
    totalOutputCount += res.output.count;
  }

  return {
    ok: craftedCount > 0,
    craftedCount,
    totalOutputCount,
    itemId: outputItemId,
    reason: craftedCount > 0 ? 'ok' : stopReason,
  };
}

function moveIntoRange(inv, slotIndex, start, end) {
  const src = inv.slots[slotIndex];
  if (!src || src.count <= 0) return 0;

  const maxStack = getMaxStack(src.itemId);
  let remaining = src.count;

  // Pass 1: merge into existing partial stacks
  for (let i = start; i < end && remaining > 0; i += 1) {
    const dst = inv.slots[i];
    if (dst && dst.itemId === src.itemId && dst.count < maxStack) {
      const add = Math.min(remaining, maxStack - dst.count);
      dst.count += add;
      remaining -= add;
    }
  }

  // Pass 2: fill empty slots
  for (let i = start; i < end && remaining > 0; i += 1) {
    if (!inv.slots[i]) {
      const add = Math.min(remaining, maxStack);
      inv.slots[i] = { itemId: src.itemId, count: add };
      remaining -= add;
    }
  }

  const moved = src.count - remaining;
  inv.slots[slotIndex] = remaining > 0 ? { itemId: src.itemId, count: remaining } : null;
  return moved;
}

export function quickMoveSlot(inv, slotIndex, hotbarSize = HOTBAR_SIZE) {
  if (!inv || !Array.isArray(inv.slots)) return 0;
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= inv.slots.length) return 0;
  if (slotIndex < hotbarSize) {
    return moveIntoRange(inv, slotIndex, hotbarSize, inv.slots.length);
  }
  return moveIntoRange(inv, slotIndex, 0, Math.min(hotbarSize, inv.slots.length));
}

export function quickMoveGridToInventory(grid, cellIndex, inv) {
  if (!Array.isArray(grid) || !inv) return 0;
  if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= grid.length) return 0;
  const src = grid[cellIndex];
  if (!src || src.count <= 0) return 0;

  const leftover = addItem(inv, src.itemId, src.count);
  const moved = src.count - leftover;
  grid[cellIndex] = leftover > 0 ? { itemId: src.itemId, count: leftover } : null;
  return moved;
}

export function swapWithHotbar(inv, slotIndex, hotbarIndex) {
  if (!inv || !Array.isArray(inv.slots)) return false;
  if (
    !Number.isInteger(slotIndex) ||
    !Number.isInteger(hotbarIndex) ||
    slotIndex < 0 ||
    slotIndex >= inv.slots.length ||
    hotbarIndex < 0 ||
    hotbarIndex >= inv.slots.length ||
    slotIndex === hotbarIndex
  ) {
    return false;
  }
  const tmp = inv.slots[slotIndex];
  inv.slots[slotIndex] = inv.slots[hotbarIndex];
  inv.slots[hotbarIndex] = tmp;
  return true;
}

export function swapGridWithHotbar(grid, cellIndex, inv, hotbarIndex) {
  if (!Array.isArray(grid) || !inv || !Array.isArray(inv.slots)) return false;
  if (
    !Number.isInteger(cellIndex) ||
    !Number.isInteger(hotbarIndex) ||
    cellIndex < 0 ||
    cellIndex >= grid.length ||
    hotbarIndex < 0 ||
    hotbarIndex >= inv.slots.length
  ) {
    return false;
  }
  const tmp = grid[cellIndex];
  grid[cellIndex] = inv.slots[hotbarIndex];
  inv.slots[hotbarIndex] = tmp;
  return true;
}

export function craftOutputToHotbar(grid, gridSize, recipes, inv, hotbarIndex) {
  if (!Array.isArray(grid) || !inv || !Array.isArray(inv.slots)) {
    return { ok: false, reason: 'invalid', output: null };
  }
  if (!Number.isInteger(hotbarIndex) || hotbarIndex < 0 || hotbarIndex >= inv.slots.length) {
    return { ok: false, reason: 'invalid', output: null };
  }
  const recipe = matchRecipe(grid, gridSize, recipes);
  if (!recipe || !recipe.output) {
    return { ok: false, reason: 'no_match', output: null };
  }

  const out = recipe.output;
  const maxStack = getMaxStack(out.itemId);
  const dst = inv.slots[hotbarIndex];
  if (dst && (dst.itemId !== out.itemId || dst.count + out.count > maxStack)) {
    return { ok: false, reason: 'no_space', output: null };
  }

  const crafted = craftFromGrid(grid, gridSize, recipes, null);
  if (!crafted.ok) {
    return { ok: false, reason: crafted.reason, output: null };
  }

  inv.slots[hotbarIndex] = dst
    ? { itemId: dst.itemId, count: dst.count + out.count }
    : { itemId: out.itemId, count: out.count };

  return { ok: true, reason: 'ok', output: crafted.output };
}

export function createDragState(button, heldItem) {
  if (!heldItem || !heldItem.itemId || heldItem.count <= 0) return null;
  if (button !== 'left' && button !== 'right') return null;
  return {
    button,
    itemId: heldItem.itemId,
    originalCount: heldItem.count,
    visited: new Set(),
    targets: [],
  };
}

export function applyDragVisit(dragState, area, index, inv, grid, currentHeld) {
  if (!dragState) return { changed: false, held: currentHeld };
  const key = `${area}:${index}`;
  if (dragState.visited.has(key)) {
    return { changed: false, held: currentHeld };
  }

  const resolved = getTargetArrayAndSlot(inv, grid, area, index);
  if (!resolved) return { changed: false, held: currentHeld };
  const { arr, slot } = resolved;
  const maxStack = getMaxStack(dragState.itemId);

  if (slot && (slot.itemId !== dragState.itemId || slot.count >= maxStack)) {
    return { changed: false, held: currentHeld };
  }

  if (dragState.button === 'right') {
    if (!currentHeld || currentHeld.count <= 0) {
      return { changed: false, held: currentHeld };
    }
    dragState.visited.add(key);
    arr[index] = slot
      ? { itemId: dragState.itemId, count: slot.count + 1 }
      : { itemId: dragState.itemId, count: 1 };
    const nextCount = currentHeld.count - 1;
    return {
      changed: true,
      held: nextCount > 0 ? { itemId: dragState.itemId, count: nextCount } : null,
    };
  }

  // Left-drag: split originalCount evenly across all visited targets
  const nextTargetCount = dragState.targets.length + 1;
  const perSlot = Math.floor(dragState.originalCount / nextTargetCount);
  if (perSlot < 1) {
    return { changed: false, held: currentHeld };
  }

  dragState.visited.add(key);
  dragState.targets.push({
    area,
    index,
    initialCount: slot ? slot.count : 0,
  });

  let used = 0;
  for (const t of dragState.targets) {
    const r = getTargetArrayAndSlot(inv, grid, t.area, t.index);
    if (!r) continue;
    const add = Math.min(perSlot, Math.max(0, maxStack - t.initialCount));
    const nextVal = t.initialCount + add;
    r.arr[t.index] = nextVal > 0 ? { itemId: dragState.itemId, count: nextVal } : null;
    used += add;
  }

  const remaining = dragState.originalCount - used;
  return {
    changed: true,
    held: remaining > 0 ? { itemId: dragState.itemId, count: remaining } : null,
  };
}

export function collectMatchingToHeld(inv, grid, heldItem) {
  if (!heldItem || !heldItem.itemId || heldItem.count <= 0) return heldItem;
  const maxStack = getMaxStack(heldItem.itemId);
  if (heldItem.count >= maxStack) return heldItem;

  let count = heldItem.count;
  const itemId = heldItem.itemId;

  const pullPass = (arr, partialOnly) => {
    if (!Array.isArray(arr)) return;
    for (let i = 0; i < arr.length && count < maxStack; i += 1) {
      const slot = arr[i];
      if (!slot || slot.itemId !== itemId || slot.count <= 0) continue;
      if (partialOnly && slot.count >= maxStack) continue;
      const take = Math.min(maxStack - count, slot.count);
      count += take;
      const rest = slot.count - take;
      arr[i] = rest > 0 ? { itemId, count: rest } : null;
    }
  };

  // Pass 1: partial stacks first (Minecraft behavior)
  if (inv?.slots) pullPass(inv.slots, true);
  if (grid) pullPass(grid, true);
  // Pass 2: full stacks if space remains
  if (inv?.slots) pullPass(inv.slots, false);
  if (grid) pullPass(grid, false);

  return { itemId, count };
}

export function dropFromArray(arr, index, dropWholeStack = false) {
  if (!Array.isArray(arr) || !Number.isInteger(index) || index < 0 || index >= arr.length) {
    return null;
  }
  const slot = arr[index];
  if (!slot || slot.count <= 0) return null;

  const dropCount = dropWholeStack ? slot.count : 1;
  const rest = slot.count - dropCount;
  arr[index] = rest > 0 ? { itemId: slot.itemId, count: rest } : null;
  return { itemId: slot.itemId, count: dropCount };
}

export function dropHeldItem(heldItem, dropWholeStack = true) {
  if (!heldItem || !heldItem.itemId || heldItem.count <= 0) {
    return { dropped: null, held: null };
  }
  const dropCount = dropWholeStack ? heldItem.count : 1;
  const rest = heldItem.count - dropCount;
  return {
    dropped: { itemId: heldItem.itemId, count: dropCount },
    held: rest > 0 ? { itemId: heldItem.itemId, count: rest } : null,
  };
}

function countInPoolAndInv(inv, pool, itemId) {
  let total = 0;
  for (const p of pool) {
    if (p && p.itemId === itemId) total += p.count;
  }
  if (inv && Array.isArray(inv.slots)) {
    for (const s of inv.slots) {
      if (s && s.itemId === itemId) total += s.count;
    }
  }
  return total;
}

function takeExactFromPoolOrInv(inv, pool, itemId, amount) {
  let remaining = amount;
  for (let i = 0; i < pool.length && remaining > 0; i += 1) {
    const p = pool[i];
    if (!p || p.itemId !== itemId || p.count <= 0) continue;
    const take = Math.min(remaining, p.count);
    p.count -= take;
    remaining -= take;
    if (p.count <= 0) {
      pool.splice(i, 1);
      i -= 1;
    }
  }
  if (inv && Array.isArray(inv.slots)) {
    for (let i = 0; i < inv.slots.length && remaining > 0; i += 1) {
      const s = inv.slots[i];
      if (!s || s.itemId !== itemId || s.count <= 0) continue;
      const take = Math.min(remaining, s.count);
      const next = s.count - take;
      inv.slots[i] = next > 0 ? { itemId, count: next } : null;
      remaining -= take;
    }
  }
  return amount - remaining;
}

export function autoFillRecipeMaxIntoGrid(recipe, grid, gridSize, inv) {
  const mat = recipeToMatrix(recipe);
  if (!mat || !Array.isArray(grid) || !inv) {
    return { ok: false, reason: 'invalid_recipe', sets: 0, drops: [] };
  }
  if (mat.width > gridSize || mat.height > gridSize) {
    return { ok: false, reason: 'needs_workbench', sets: 0, drops: [] };
  }

  const perCraftCounts = {};
  for (let r = 0; r < mat.height; r += 1) {
    for (let c = 0; c < mat.width; c += 1) {
      const id = mat.rows[r][c];
      if (!id) continue;
      perCraftCounts[id] = (perCraftCounts[id] ?? 0) + 1;
    }
  }

  // Build temporary combined view of pool (grid items) without mutating yet
  const virtualPool = [];
  for (const s of grid) {
    if (s && s.itemId && s.count > 0) virtualPool.push({ itemId: s.itemId, count: s.count });
  }

  let maxSets = Infinity;
  for (const [itemId, needPerSet] of Object.entries(perCraftCounts)) {
    const have = countInPoolAndInv(inv, virtualPool, itemId);
    const possibleByHave = Math.floor(have / needPerSet);
    const possibleByStack = getMaxStack(itemId);
    maxSets = Math.min(maxSets, possibleByHave, possibleByStack);
  }

  if (!Number.isFinite(maxSets) || maxSets < 1) {
    return { ok: false, reason: 'missing', sets: 0, drops: [] };
  }

  const overflowPool = returnGridToInventory(grid, inv);
  for (let r = 0; r < mat.height; r += 1) {
    for (let c = 0; c < mat.width; c += 1) {
      const itemId = mat.rows[r][c];
      if (!itemId) continue;
      const got = takeExactFromPoolOrInv(inv, overflowPool, itemId, maxSets);
      if (got > 0) {
        grid[r * gridSize + c] = { itemId, count: got };
      }
    }
  }

  const drops = [];
  for (const item of overflowPool) {
    if (!item || item.count <= 0) continue;
    const leftover = addItem(inv, item.itemId, item.count);
    if (leftover > 0) {
      drops.push({ itemId: item.itemId, count: leftover });
    }
  }

  return { ok: true, reason: 'ok', sets: maxSets, drops };
}

export function getTotalItemCounts(inv, grid, heldItem = null, extraDrops = []) {
  const totals = {};
  const add = (itemId, count) => {
    if (!itemId || !count) return;
    totals[itemId] = (totals[itemId] ?? 0) + count;
  };
  if (inv && Array.isArray(inv.slots)) {
    for (const s of inv.slots) {
      if (s) add(s.itemId, s.count);
    }
  }
  if (Array.isArray(grid)) {
    for (const s of grid) {
      if (s) add(s.itemId, s.count);
    }
  }
  if (heldItem) add(heldItem.itemId, heldItem.count);
  for (const d of extraDrops) {
    if (d) add(d.itemId, d.count);
  }
  return totals;
}

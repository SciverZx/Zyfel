import { REACH_TILES, TILE_SIZE } from '../config.js';
import { TILES } from '../data/tiles.js';
import { ITEMS } from '../data/items.js';
import { FURNACE_FUELS, FURNACE_RECIPES } from '../data/furnaceRecipes.js';
import { isInReach } from './mining.js';

export const FURNACE_TILE_ID = TILES.furnace.id;

export function furnaceKey(col, row) {
  return `${Math.trunc(col)},${Math.trunc(row)}`;
}

export function isFurnaceTile(tileId) {
  return tileId === FURNACE_TILE_ID;
}

export function canOpenFurnace(
  world,
  col,
  row,
  playerX,
  playerY,
  reachTiles = REACH_TILES,
  tileSize = TILE_SIZE
) {
  if (!world || row < 0 || row >= world.length || !world[row] || col < 0 || col >= world[row].length) {
    return false;
  }
  if (!isFurnaceTile(world[row][col])) {
    return false;
  }
  return isInReach(playerX, playerY, col, row, reachTiles, tileSize);
}

export function shouldCloseFurnace(
  world,
  activeFurnace,
  playerX,
  playerY,
  reachTiles = REACH_TILES,
  tileSize = TILE_SIZE
) {
  if (!activeFurnace) return false;
  return !canOpenFurnace(
    world,
    activeFurnace.col,
    activeFurnace.row,
    playerX,
    playerY,
    reachTiles,
    tileSize
  );
}

export function createFurnaceState() {
  return {
    input: null,
    fuel: null,
    output: null,
    burnTime: 0,
    burnDuration: 0,
    cookProgress: 0,
    cookDuration: 0,
  };
}

function getMaxStack(itemId, items = ITEMS) {
  const stack = items?.[itemId]?.maxStack;
  return Number.isInteger(stack) && stack > 0 ? stack : 99;
}

export function getFurnaceRecipe(itemId, recipes = FURNACE_RECIPES) {
  if (!itemId || !Array.isArray(recipes)) return null;
  return recipes.find((r) => r.inputItemId === itemId) ?? null;
}

export function getFuelBurnTime(itemId, fuels = FURNACE_FUELS) {
  if (!itemId || !fuels || !Object.prototype.hasOwnProperty.call(fuels, itemId)) {
    return 0;
  }
  const time = fuels[itemId]?.burnTimeSec;
  return Number.isFinite(time) && time > 0 ? time : 0;
}

export function canOutputAccept(state, recipe, items = ITEMS) {
  if (!state || !recipe) return false;
  const out = state.output;
  if (!out || out.count <= 0) {
    return recipe.outputCount <= getMaxStack(recipe.outputItemId, items);
  }
  if (out.itemId !== recipe.outputItemId) return false;
  return out.count + recipe.outputCount <= getMaxStack(recipe.outputItemId, items);
}

export function canCookCurrentInput(state, recipes = FURNACE_RECIPES, items = ITEMS) {
  if (!state?.input || state.input.count <= 0) return null;
  const recipe = getFurnaceRecipe(state.input.itemId, recipes);
  if (!recipe) return null;
  if (!canOutputAccept(state, recipe, items)) return null;
  return recipe;
}

export function canStartCooking(state, recipes = FURNACE_RECIPES, fuels = FURNACE_FUELS, items = ITEMS) {
  const recipe = canCookCurrentInput(state, recipes, items);
  if (!recipe) return false;
  if (state.burnTime > 0) return true;
  if (!state.fuel || state.fuel.count <= 0) return false;
  return getFuelBurnTime(state.fuel.itemId, fuels) > 0;
}

function consumeOne(slot) {
  if (!slot || slot.count <= 0) return null;
  if (slot.count === 1) return null;
  return { itemId: slot.itemId, count: slot.count - 1 };
}

export function isFurnaceBurning(state) {
  return Boolean(state && state.burnTime > 0);
}

export function getBurnRatio(state) {
  if (!state || state.burnTime <= 0 || state.burnDuration <= 0) return 0;
  return Math.max(0, Math.min(1, state.burnTime / state.burnDuration));
}

export function getCookRatio(state) {
  if (!state || state.cookProgress <= 0 || state.cookDuration <= 0) return 0;
  return Math.max(0, Math.min(1, state.cookProgress / state.cookDuration));
}

export function stepFurnace(
  state,
  dtSec,
  recipes = FURNACE_RECIPES,
  fuels = FURNACE_FUELS,
  items = ITEMS
) {
  if (!state) return { completedCount: 0, burnedFuelCount: 0, active: false };
  let remaining = Number.isFinite(dtSec) && dtSec > 0 ? dtSec : 0;
  let completedCount = 0;
  let burnedFuelCount = 0;
  let safetySteps = 0;

  while (remaining > 1e-9 && safetySteps < 2000) {
    safetySteps += 1;
    const recipe = canCookCurrentInput(state, recipes, items);

    if (!recipe) {
      state.cookProgress = 0;
      state.cookDuration = 0;
      if (state.burnTime > 0) {
        const burnStep = Math.min(remaining, state.burnTime);
        state.burnTime = Math.max(0, state.burnTime - burnStep);
        if (state.burnTime === 0) state.burnDuration = 0;
        remaining -= burnStep;
      } else {
        break;
      }
      continue;
    }

    if (state.burnTime <= 0) {
      const burnSec = state.fuel ? getFuelBurnTime(state.fuel.itemId, fuels) : 0;
      if (burnSec <= 0) {
        state.cookProgress = 0;
        state.cookDuration = recipe.cookTimeSec;
        break;
      }
      state.fuel = consumeOne(state.fuel);
      state.burnTime = burnSec;
      state.burnDuration = burnSec;
      burnedFuelCount += 1;
    }

    if (state.cookDuration !== recipe.cookTimeSec) {
      state.cookDuration = recipe.cookTimeSec;
      state.cookProgress = Math.min(state.cookProgress, recipe.cookTimeSec);
    }

    const timeToFinishCook = Math.max(0, recipe.cookTimeSec - state.cookProgress);
    const step = Math.min(remaining, state.burnTime, timeToFinishCook);
    state.burnTime = Math.max(0, state.burnTime - step);
    state.cookProgress += step;
    remaining -= step;

    if (state.cookProgress + 1e-9 >= recipe.cookTimeSec) {
      state.input = consumeOne(state.input);
      if (!state.output) {
        state.output = { itemId: recipe.outputItemId, count: recipe.outputCount };
      } else {
        state.output = {
          itemId: state.output.itemId,
          count: state.output.count + recipe.outputCount,
        };
      }
      state.cookProgress = 0;
      state.cookDuration = 0;
      completedCount += 1;
    }

    if (state.burnTime <= 1e-9) {
      state.burnTime = 0;
      state.burnDuration = 0;
    }
  }

  // Jika dtSec === 0, tetap sinkronkan cookDuration bila resep valid.
  if (dtSec <= 0) {
    const recipe = canCookCurrentInput(state, recipes, items);
    if (!recipe) {
      state.cookProgress = 0;
      state.cookDuration = 0;
    } else if (state.cookDuration !== recipe.cookTimeSec) {
      state.cookDuration = recipe.cookTimeSec;
    }
  }

  return {
    completedCount,
    burnedFuelCount,
    active: state.burnTime > 0,
  };
}

export function stepAllFurnaces(
  furnacesMap,
  dtSec,
  recipes = FURNACE_RECIPES,
  fuels = FURNACE_FUELS,
  items = ITEMS
) {
  if (!furnacesMap || !(furnacesMap instanceof Map)) return 0;
  let totalCompleted = 0;
  for (const state of furnacesMap.values()) {
    totalCompleted += stepFurnace(state, dtSec, recipes, fuels, items).completedCount;
  }
  return totalCompleted;
}

export function extractFurnaceContents(state) {
  const drops = [];
  if (!state) return drops;
  for (const key of ['input', 'fuel', 'output']) {
    const stack = state[key];
    if (stack && stack.itemId && Number.isInteger(stack.count) && stack.count > 0) {
      drops.push({ itemId: stack.itemId, count: stack.count });
    }
    state[key] = null;
  }
  state.burnTime = 0;
  state.burnDuration = 0;
  state.cookProgress = 0;
  state.cookDuration = 0;
  return drops;
}

export function findFurnaceTiles(world) {
  const result = [];
  if (!Array.isArray(world)) return result;
  for (let row = 0; row < world.length; row += 1) {
    const line = world[row];
    if (!Array.isArray(line)) continue;
    for (let col = 0; col < line.length; col += 1) {
      if (isFurnaceTile(line[col])) {
        result.push({ col, row });
      }
    }
  }
  return result;
}

function sanitizeStack(stack) {
  if (!stack || typeof stack !== 'object') return null;
  if (typeof stack.itemId !== 'string' || !stack.itemId) return null;
  if (!Number.isInteger(stack.count) || stack.count <= 0) return null;
  return { itemId: stack.itemId, count: stack.count };
}

export function serializeFurnaces(furnacesMap) {
  const entries = {};
  if (!furnacesMap || !(furnacesMap instanceof Map)) {
    return { v: 1, furnaces: entries };
  }
  for (const [key, state] of furnacesMap.entries()) {
    if (!state) continue;
    const input = sanitizeStack(state.input);
    const fuel = sanitizeStack(state.fuel);
    const output = sanitizeStack(state.output);
    const burnTime = Number.isFinite(state.burnTime) && state.burnTime > 0 ? state.burnTime : 0;
    const burnDuration = Number.isFinite(state.burnDuration) && state.burnDuration > 0 ? state.burnDuration : 0;
    const cookProgress = Number.isFinite(state.cookProgress) && state.cookProgress > 0 ? state.cookProgress : 0;
    const cookDuration = Number.isFinite(state.cookDuration) && state.cookDuration > 0 ? state.cookDuration : 0;
    if (!input && !fuel && !output && burnTime === 0 && cookProgress === 0) continue;
    entries[key] = { input, fuel, output, burnTime, burnDuration, cookProgress, cookDuration };
  }
  return { v: 1, furnaces: entries };
}

export function deserializeFurnaces(raw) {
  const map = new Map();
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return map;
    }
  }
  if (!data || typeof data !== 'object' || !data.furnaces || typeof data.furnaces !== 'object') {
    return map;
  }
  for (const [key, entry] of Object.entries(data.furnaces)) {
    if (!entry || typeof entry !== 'object') continue;
    map.set(key, {
      input: sanitizeStack(entry.input),
      fuel: sanitizeStack(entry.fuel),
      output: sanitizeStack(entry.output),
      burnTime: Number.isFinite(entry.burnTime) && entry.burnTime > 0 ? entry.burnTime : 0,
      burnDuration: Number.isFinite(entry.burnDuration) && entry.burnDuration > 0 ? entry.burnDuration : 0,
      cookProgress: Number.isFinite(entry.cookProgress) && entry.cookProgress > 0 ? entry.cookProgress : 0,
      cookDuration: Number.isFinite(entry.cookDuration) && entry.cookDuration > 0 ? entry.cookDuration : 0,
    });
  }
  return map;
}

function moveStackIntoFurnaceSlot(inv, slotIndex, state, field, items = ITEMS) {
  const src = inv?.slots?.[slotIndex];
  if (!src || src.count <= 0) return 0;
  const maxStack = getMaxStack(src.itemId, items);
  const dst = state[field];
  if (!dst || dst.count <= 0) {
    const move = Math.min(maxStack, src.count);
    state[field] = { itemId: src.itemId, count: move };
    inv.slots[slotIndex] = src.count > move ? { itemId: src.itemId, count: src.count - move } : null;
    return move;
  }
  if (dst.itemId !== src.itemId) return 0;
  const space = Math.max(0, maxStack - dst.count);
  const move = Math.min(space, src.count);
  if (move <= 0) return 0;
  state[field] = { itemId: dst.itemId, count: dst.count + move };
  inv.slots[slotIndex] = src.count > move ? { itemId: src.itemId, count: src.count - move } : null;
  return move;
}

export function shiftMoveToFurnace(
  inv,
  slotIndex,
  state,
  recipes = FURNACE_RECIPES,
  fuels = FURNACE_FUELS,
  items = ITEMS
) {
  if (!inv || !Array.isArray(inv.slots) || !state) return { moved: 0, field: null };
  const src = inv.slots[slotIndex];
  if (!src || !src.itemId || src.count <= 0) return { moved: 0, field: null };

  const isInput = Boolean(getFurnaceRecipe(src.itemId, recipes));
  const isFuel = getFuelBurnTime(src.itemId, fuels) > 0;
  const targets = [];
  if (isInput) targets.push('input');
  if (isFuel) targets.push('fuel');

  for (const field of targets) {
    const moved = moveStackIntoFurnaceSlot(inv, slotIndex, state, field, items);
    if (moved > 0) return { moved, field };
  }
  return { moved: 0, field: null };
}

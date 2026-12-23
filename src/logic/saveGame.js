import { WORLD_SEED, WORLD_TILES_W, WORLD_TILES_H, INVENTORY_SIZE, PLAYER_MAX_HP } from '../config.js';
import { ITEMS } from '../data/items.js';
import { generateWorld } from './worldgen.js';
import { serializeInventory, deserializeInventory } from './inventory.js';
import { serializeEquipment, deserializeEquipment } from './equipment.js';
import { serializeMarket, deserializeMarket } from './market.js';
import { serializeCrops, deserializeCrops } from './farming.js';
import { serializeFurnaces, deserializeFurnaces } from './furnace.js';
import { serializeExplored, deserializeExplored } from './map.js';
import { DRILL_MAX_CHARGE, createDrillCharge } from './drill.js';

export const SAVE_VERSION = 1;
export const SAVE_STORAGE_KEY = 'zyfel_save_v1';

export function computeWorldDiffs(baseGrid, currentGrid) {
  if (!Array.isArray(baseGrid) || !Array.isArray(currentGrid)) return [];
  const diffs = [];
  const height = Math.min(baseGrid.length, currentGrid.length);
  for (let y = 0; y < height; y += 1) {
    const baseRow = baseGrid[y];
    const curRow = currentGrid[y];
    if (!Array.isArray(baseRow) || !Array.isArray(curRow)) continue;
    const width = Math.min(baseRow.length, curRow.length);
    for (let x = 0; x < width; x += 1) {
      if (curRow[x] !== baseRow[x]) {
        diffs.push([x, y, curRow[x]]);
      }
    }
  }
  return diffs;
}

export function applyWorldDiffs(baseGrid, diffs) {
  const grid = Array.isArray(baseGrid) ? baseGrid.map((row) => row.slice()) : [];
  if (!Array.isArray(diffs) || grid.length === 0) return grid;
  const height = grid.length;
  const width = grid[0]?.length ?? 0;
  for (const entry of diffs) {
    if (!Array.isArray(entry) || entry.length < 3) continue;
    const [x, y, tileId] = entry;
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(tileId)) continue;
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    grid[y][x] = tileId;
  }
  return grid;
}

function serializeDrillState(drillState) {
  if (!drillState || typeof drillState !== 'object') {
    return createDrillCharge(DRILL_MAX_CHARGE);
  }
  const maxCharge = Number.isFinite(drillState.maxCharge) && drillState.maxCharge > 0
    ? Math.floor(drillState.maxCharge)
    : DRILL_MAX_CHARGE;
  const rawCharge = Number.isFinite(drillState.charge) ? Math.floor(drillState.charge) : maxCharge;
  return {
    charge: Math.max(0, Math.min(maxCharge, rawCharge)),
    maxCharge,
  };
}

export function serializeGameState({
  seed = WORLD_SEED,
  width = WORLD_TILES_W,
  height = WORLD_TILES_H,
  gameClockMs = 0,
  player = null,
  playerHealth = null,
  inventory = null,
  equipment = null,
  marketState = null,
  cropState = null,
  furnaces = null,
  explored = null,
  drillState = null,
  worldData = null,
  baseGrid = null,
  savedAt = Date.now(),
} = {}) {
  const referenceGrid = baseGrid ?? (worldData ? generateWorld(seed, width, height) : null);
  const worldDiffs = referenceGrid && worldData ? computeWorldDiffs(referenceGrid, worldData) : [];
  const maxHp = Number.isFinite(playerHealth?.max) && playerHealth.max > 0 ? playerHealth.max : PLAYER_MAX_HP;
  const hp = Number.isFinite(playerHealth?.hp) ? Math.max(1, Math.min(maxHp, Math.round(playerHealth.hp))) : maxHp;

  return {
    v: SAVE_VERSION,
    savedAt: Number.isFinite(savedAt) ? savedAt : Date.now(),
    seed: Number.isFinite(seed) ? seed : WORLD_SEED,
    width,
    height,
    gameClockMs: Number.isFinite(gameClockMs) && gameClockMs >= 0 ? Math.floor(gameClockMs) : 0,
    player: {
      x: Number.isFinite(player?.x) ? Math.round(player.x) : 0,
      y: Number.isFinite(player?.y) ? Math.round(player.y) : 0,
      hp,
      max: maxHp,
    },
    inventory: serializeInventory(inventory),
    equipment: serializeEquipment(equipment),
    market: serializeMarket(marketState),
    crops: serializeCrops(cropState),
    furnaces: serializeFurnaces(furnaces),
    explored: explored ? serializeExplored(explored) : null,
    drill: serializeDrillState(drillState),
    worldDiffs,
  };
}

export function migrateSaveData(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

  const version = data.v;
  if (version === SAVE_VERSION) return data;

  // Migrasi aman dari save versi lama (v === 0 atau tanpa nomor versi) ke v1
  if (version === 0 || version === undefined) {
    const looksLikeSave = (
      (data.inventory && typeof data.inventory === 'object') ||
      (data.player && typeof data.player === 'object') ||
      Array.isArray(data.worldDiffs)
    );
    if (!looksLikeSave) return null;
    return {
      ...data,
      v: SAVE_VERSION,
      worldDiffs: Array.isArray(data.worldDiffs) ? data.worldDiffs : [],
      equipment: data.equipment && typeof data.equipment === 'object' ? data.equipment : null,
      drill: data.drill && typeof data.drill === 'object' ? data.drill : null,
    };
  }

  // Versi tidak dikenal / lebih baru dari aplikasi
  return null;
}

export function shouldAutosave({
  nowMs = 0,
  lastSaveMs = 0,
  intervalMs = 60000,
  debounceMs = 4000,
  immediate = false,
  blocked = false,
} = {}) {
  if (blocked) return false;
  if (!Number.isFinite(nowMs) || nowMs < 0) return false;
  const prev = Number.isFinite(lastSaveMs) && lastSaveMs >= 0 ? lastSaveMs : 0;
  const elapsed = nowMs - prev;
  if (immediate) {
    return elapsed >= debounceMs;
  }
  return elapsed >= intervalMs;
}

export function deserializeGameState(raw, {
  defaultSeed = WORLD_SEED,
  width = WORLD_TILES_W,
  height = WORLD_TILES_H,
  inventorySize = INVENTORY_SIZE,
  items = ITEMS,
} = {}) {
  const data = migrateSaveData(raw);
  if (!data) return null;

  const seed = Number.isFinite(data.seed) ? data.seed : defaultSeed;
  const w = Number.isInteger(data.width) && data.width > 0 ? data.width : width;
  const h = Number.isInteger(data.height) && data.height > 0 ? data.height : height;
  const baseGrid = generateWorld(seed, w, h);
  const worldData = applyWorldDiffs(baseGrid, data.worldDiffs);

  const maxHp = Number.isFinite(data.player?.max) && data.player.max > 0 ? data.player.max : PLAYER_MAX_HP;
  const hp = Number.isFinite(data.player?.hp) ? Math.max(1, Math.min(maxHp, Math.round(data.player.hp))) : maxHp;

  return {
    v: SAVE_VERSION,
    savedAt: Number.isFinite(data.savedAt) ? data.savedAt : 0,
    seed,
    width: w,
    height: h,
    gameClockMs: Number.isFinite(data.gameClockMs) && data.gameClockMs >= 0 ? Math.floor(data.gameClockMs) : 0,
    player: {
      x: Number.isFinite(data.player?.x) ? data.player.x : null,
      y: Number.isFinite(data.player?.y) ? data.player.y : null,
      hp,
      max: maxHp,
    },
    inventory: deserializeInventory(data.inventory, inventorySize),
    equipment: deserializeEquipment(data.equipment, items),
    marketState: deserializeMarket(data.market),
    cropState: deserializeCrops(data.crops),
    furnaces: deserializeFurnaces(data.furnaces),
    explored: typeof data.explored === 'string' ? deserializeExplored(data.explored, w, h) : null,
    drillState: serializeDrillState(data.drill),
    worldData,
  };
}

export function saveToStorage(payload, storage, key = SAVE_STORAGE_KEY) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    storage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadFromStorage(storage, key = SAVE_STORAGE_KEY) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStorage(storage, key = SAVE_STORAGE_KEY) {
  if (!storage || typeof storage.removeItem !== 'function') return false;
  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

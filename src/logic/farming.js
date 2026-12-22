import { CROPS } from '../data/crops.js';
import { TILE_AIR } from './worldgen.js';

const FARMLAND_TILE_ID = 5;

function isFarmlandTile(tileId, getTileDef) {
  if (tileId === TILE_AIR || tileId === undefined || tileId === null) return false;
  if (typeof getTileDef === 'function') {
    const def = getTileDef(tileId);
    if (def) return def.key === 'farmland' || def.id === FARMLAND_TILE_ID;
  }
  return tileId === FARMLAND_TILE_ID;
}

export function cellKey(col, row) {
  return `${col},${row}`;
}

export function createCropState() {
  return { crops: {} };
}

export function getCropAt(state, col, row) {
  if (!state || !state.crops) return null;
  return state.crops[cellKey(col, row)] ?? null;
}

export function listCrops(state) {
  if (!state || !state.crops) return [];
  const result = [];
  for (const [key, entry] of Object.entries(state.crops)) {
    const parts = key.split(',');
    if (parts.length !== 2) continue;
    const col = Number(parts[0]);
    const row = Number(parts[1]);
    if (!Number.isInteger(col) || !Number.isInteger(row) || !entry) continue;
    result.push({ col, row, cropId: entry.cropId, plantedAtMs: entry.plantedAtMs });
  }
  return result;
}

export function canPlant(world, state, col, row, cropDef, getTileDef) {
  if (!world || world.length === 0 || !world[0]) return false;
  if (!cropDef || !cropDef.id) return false;
  const height = world.length;
  const width = world[0].length;
  if (col < 0 || col >= width || row < 0 || row >= height || row + 1 >= height) return false;
  if (world[row][col] !== TILE_AIR) return false;
  if (!isFarmlandTile(world[row + 1][col], getTileDef)) return false;
  if (getCropAt(state, col, row)) return false;
  return true;
}

export function plantCrop(state, col, row, cropId, nowMs) {
  const prevCrops = state && state.crops ? state.crops : {};
  return {
    crops: {
      ...prevCrops,
      [cellKey(col, row)]: {
        cropId,
        plantedAtMs: nowMs,
      },
    },
  };
}

export function removeCrop(state, col, row) {
  if (!state || !state.crops) return null;
  const key = cellKey(col, row);
  const existing = state.crops[key];
  if (!existing) return null;
  delete state.crops[key];
  return { ...existing };
}

export function getUnsupportedCrops(world, state, getTileDef) {
  if (!world || world.length === 0 || !world[0]) return [];
  const height = world.length;
  const width = world[0].length;
  const unsupported = [];
  for (const crop of listCrops(state)) {
    const { col, row } = crop;
    const inBounds = col >= 0 && col < width && row >= 0 && row < height && row + 1 < height;
    if (!inBounds) {
      unsupported.push(crop);
      continue;
    }
    if (world[row][col] !== TILE_AIR || !isFarmlandTile(world[row + 1][col], getTileDef)) {
      unsupported.push(crop);
    }
  }
  return unsupported;
}

export function getPlantTarget(world, state, col, row, cropDef, getTileDef) {
  if (!world || world.length === 0 || !world[0]) {
    return { col, row, valid: false, reason: 'out_of_world' };
  }
  const height = world.length;
  const width = world[0].length;
  if (col < 0 || col >= width || row < 0 || row >= height) {
    return { col, row, valid: false, reason: 'out_of_world' };
  }

  let targetCol = col;
  let targetRow = row;
  if (isFarmlandTile(world[row][col], getTileDef)) {
    targetRow = row - 1;
  }

  if (targetCol < 0 || targetCol >= width || targetRow < 0 || targetRow >= height || targetRow + 1 >= height) {
    return { col: targetCol, row: targetRow, valid: false, reason: 'out_of_world' };
  }
  if (world[targetRow][targetCol] !== TILE_AIR) {
    return { col: targetCol, row: targetRow, valid: false, reason: 'blocked' };
  }
  if (!isFarmlandTile(world[targetRow + 1][targetCol], getTileDef)) {
    return { col: targetCol, row: targetRow, valid: false, reason: 'not_farmland' };
  }
  if (getCropAt(state, targetCol, targetRow)) {
    return { col: targetCol, row: targetRow, valid: false, reason: 'occupied' };
  }
  if (!cropDef || !cropDef.id) {
    return { col: targetCol, row: targetRow, valid: false, reason: 'blocked' };
  }
  return { col: targetCol, row: targetRow, valid: true, reason: 'ok' };
}

export function serializeCrops(state) {
  const crops = {};
  if (state && state.crops) {
    for (const [key, entry] of Object.entries(state.crops)) {
      if (!entry || typeof entry.cropId !== 'string' || !Number.isFinite(entry.plantedAtMs)) {
        continue;
      }
      crops[key] = {
        cropId: entry.cropId,
        plantedAtMs: entry.plantedAtMs,
      };
    }
  }
  return { crops };
}

export function deserializeCrops(data, validCrops = CROPS) {
  const state = createCropState();
  if (!data || typeof data !== 'object' || !data.crops || typeof data.crops !== 'object') {
    return state;
  }
  for (const [key, entry] of Object.entries(data.crops)) {
    const parts = key.split(',');
    if (parts.length !== 2) continue;
    const col = Number(parts[0]);
    const row = Number(parts[1]);
    if (!Number.isInteger(col) || !Number.isInteger(row) || col < 0 || row < 0) continue;
    if (!entry || typeof entry !== 'object') continue;
    if (typeof entry.cropId !== 'string' || !validCrops || !validCrops[entry.cropId]) continue;
    if (!Number.isFinite(entry.plantedAtMs)) continue;
    state.crops[cellKey(col, row)] = {
      cropId: entry.cropId,
      plantedAtMs: entry.plantedAtMs,
    };
  }
  return state;
}

export function clampClockStep(deltaMs, maxStepMs = 250) {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return 0;
  const max = Number.isFinite(maxStepMs) && maxStepMs > 0 ? maxStepMs : 0;
  return Math.min(deltaMs, max);
}

export function getCropProgress(crop, cropDef, nowMs, speed = 1) {
  if (!crop || !cropDef || !Number.isFinite(crop.plantedAtMs) || !Number.isFinite(nowMs)) {
    return 0;
  }
  const growMs = Number(cropDef.growTimeSec) * 1000;
  if (!Number.isFinite(growMs) || growMs <= 0) return 0;
  const effectiveSpeed = Number.isFinite(speed) && speed > 0 ? speed : 0;
  const elapsed = nowMs - crop.plantedAtMs;
  if (elapsed <= 0) return 0;
  const raw = (elapsed * effectiveSpeed) / growMs;
  if (raw >= 1) return 1;
  return raw <= 0 ? 0 : raw;
}

export function getCropStage(crop, cropDef, nowMs, speed = 1) {
  const stageCount = Number.isInteger(cropDef?.stageCount) && cropDef.stageCount >= 1
    ? cropDef.stageCount
    : 1;
  if (stageCount <= 1) return 0;
  const progress = getCropProgress(crop, cropDef, nowMs, speed);
  if (progress >= 1) return stageCount - 1;
  return Math.floor(progress * (stageCount - 1));
}

export function isCropMature(crop, cropDef, nowMs, speed = 1) {
  return getCropProgress(crop, cropDef, nowMs, speed) >= 1;
}

export function getRemainingSec(crop, cropDef, nowMs, speed = 1) {
  if (!crop || !cropDef) return 0;
  const progress = getCropProgress(crop, cropDef, nowMs, speed);
  if (progress >= 1) return 0;
  const effectiveSpeed = Number.isFinite(speed) && speed > 0 ? speed : 0;
  if (effectiveSpeed <= 0) return Infinity;
  const totalSec = Number(cropDef.growTimeSec) / effectiveSpeed;
  const remaining = totalSec * (1 - progress);
  return remaining <= 0 ? 0 : Math.ceil(remaining);
}

export function diffCropStages(state, cropDefs, previousStages = {}, nowMs = 0, speed = 1) {
  const changes = [];
  const stages = {};
  const prev = previousStages && typeof previousStages === 'object' ? previousStages : {};

  for (const crop of listCrops(state)) {
    const def = cropDefs?.[crop.cropId];
    if (!def) continue;
    const key = cellKey(crop.col, crop.row);
    const stage = getCropStage(crop, def, nowMs, speed);
    const mature = isCropMature(crop, def, nowMs, speed);
    stages[key] = stage;
    if (prev[key] !== stage) {
      changes.push({
        col: crop.col,
        row: crop.row,
        cropId: crop.cropId,
        stage,
        mature,
      });
    }
  }

  return { changes, stages };
}

export function canHarvest(crop, cropDef, nowMs, speed = 1) {
  return isCropMature(crop, cropDef, nowMs, speed);
}

export function getHarvestDrops(cropDef, rng = Math.random) {
  if (!cropDef || typeof cropDef !== 'object' || !cropDef.harvestItem) {
    return [];
  }
  const min = Number.isFinite(cropDef.harvestMin) ? Math.floor(cropDef.harvestMin) : 1;
  const max = Number.isFinite(cropDef.harvestMax) ? Math.floor(cropDef.harvestMax) : min;
  if (min < 1 || max < min) {
    return [];
  }

  const rand = typeof rng === 'function' ? rng : Math.random;
  const rollRange = Math.max(0, Math.min(0.9999999999999999, Number(rand()) || 0));
  const harvestCount = min + Math.floor(rollRange * (max - min + 1));
  const drops = [{ itemId: cropDef.harvestItem, count: harvestCount }];

  const seedChance = Number.isFinite(cropDef.seedReturnChance) ? cropDef.seedReturnChance : 0;
  const seedCount = Number.isFinite(cropDef.seedReturnCount) ? Math.floor(cropDef.seedReturnCount) : 0;
  if (cropDef.seedItem && seedChance > 0 && seedCount > 0) {
    const seedRoll = Number(rand());
    if (Number.isFinite(seedRoll) && seedRoll < seedChance) {
      drops.push({ itemId: cropDef.seedItem, count: seedCount });
    }
  }

  return drops;
}

export function getCropAction(crop, cropDef, nowMs, speed = 1) {
  return canHarvest(crop, cropDef, nowMs, speed) ? 'harvest' : 'uproot';
}

export function getCropActionTime(action, config = {}) {
  if (action === 'harvest') {
    return Number.isFinite(config?.CROP_HARVEST_TIME) ? config.CROP_HARVEST_TIME : 0.15;
  }
  return Number.isFinite(config?.CROP_REMOVE_TIME) ? config.CROP_REMOVE_TIME : 0.25;
}

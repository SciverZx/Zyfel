import { test, expect } from '@playwright/test';
import {
  cellKey,
  createCropState,
  getCropAt,
  listCrops,
  canPlant,
  plantCrop,
  removeCrop,
  getUnsupportedCrops,
  getPlantTarget,
  serializeCrops,
  deserializeCrops,
  clampClockStep,
  getCropProgress,
  getCropStage,
  isCropMature,
  getRemainingSec,
  diffCropStages,
  canHarvest,
  getHarvestDrops,
  getCropAction,
  getCropActionTime,
} from '../src/logic/farming.js';
import { CROPS } from '../src/data/crops.js';
import { ITEMS } from '../src/data/items.js';
import { TILES, TILE_BY_ID } from '../src/data/tiles.js';

const getTileDef = (id) => TILE_BY_ID[id] ?? null;

function makeWorld(w = 10, h = 10, fill = -1) {
  return Array.from({ length: h }, () => new Array(w).fill(fill));
}

test('farming: canPlant validasi lahan, udara, duplikat, dan batas dunia', () => {
  const world = makeWorld(10, 10);
  const state = createCropState();

  world[6][4] = TILES.farmland.id;
  world[6][5] = TILES.dirt.id;
  world[6][6] = TILES.grass.id;
  world[6][7] = TILES.stone.id;

  expect(canPlant(world, state, 4, 5, CROPS.carrot, getTileDef)).toBe(true);
  expect(canPlant(world, state, 5, 5, CROPS.carrot, getTileDef)).toBe(false);
  expect(canPlant(world, state, 6, 5, CROPS.carrot, getTileDef)).toBe(false);
  expect(canPlant(world, state, 7, 5, CROPS.carrot, getTileDef)).toBe(false);

  world[5][4] = TILES.dirt.id;
  expect(canPlant(world, state, 4, 5, CROPS.carrot, getTileDef)).toBe(false);
  world[5][4] = -1;

  const occupied = plantCrop(state, 4, 5, 'carrot', 1000);
  expect(canPlant(world, occupied, 4, 5, CROPS.carrot, getTileDef)).toBe(false);

  expect(canPlant(world, state, 4, 9, CROPS.carrot, getTileDef)).toBe(false);
  expect(canPlant(world, state, -1, 5, CROPS.carrot, getTileDef)).toBe(false);
  expect(canPlant(world, state, 10, 5, CROPS.carrot, getTileDef)).toBe(false);
});

test('farming: getPlantTarget memilih sel di atas farmland atau udara di atas farmland', () => {
  const world = makeWorld(10, 10);
  let state = createCropState();
  world[6][4] = TILES.farmland.id;
  world[6][5] = TILES.dirt.id;

  expect(getPlantTarget(world, state, 4, 6, CROPS.carrot, getTileDef)).toEqual({
    col: 4, row: 5, valid: true, reason: 'ok',
  });
  expect(getPlantTarget(world, state, 4, 5, CROPS.carrot, getTileDef)).toEqual({
    col: 4, row: 5, valid: true, reason: 'ok',
  });

  state = plantCrop(state, 4, 5, 'carrot', 1000);
  expect(getPlantTarget(world, state, 4, 6, CROPS.carrot, getTileDef)).toEqual({
    col: 4, row: 5, valid: false, reason: 'occupied',
  });

  expect(getPlantTarget(world, state, 5, 5, CROPS.carrot, getTileDef)).toEqual({
    col: 5, row: 5, valid: false, reason: 'not_farmland',
  });

  world[5][4] = TILES.stone.id;
  expect(getPlantTarget(world, state, 4, 6, CROPS.carrot, getTileDef)).toEqual({
    col: 4, row: 5, valid: false, reason: 'blocked',
  });

  expect(getPlantTarget(world, state, -1, 5, CROPS.carrot, getTileDef)).toEqual({
    col: -1, row: 5, valid: false, reason: 'out_of_world',
  });
  world[0][2] = TILES.farmland.id;
  expect(getPlantTarget(world, state, 2, 0, CROPS.carrot, getTileDef)).toEqual({
    col: 2, row: -1, valid: false, reason: 'out_of_world',
  });
});

test('farming: plantCrop, getCropAt, listCrops, removeCrop', () => {
  let state = createCropState();
  expect(getCropAt(state, 3, 4)).toBeNull();

  state = plantCrop(state, 3, 4, 'carrot', 12345);
  expect(getCropAt(state, 3, 4)).toEqual({ cropId: 'carrot', plantedAtMs: 12345 });
  expect(cellKey(3, 4)).toBe('3,4');
  expect(listCrops(state)).toEqual([{ col: 3, row: 4, cropId: 'carrot', plantedAtMs: 12345 }]);

  const removed = removeCrop(state, 3, 4);
  expect(removed).toEqual({ cropId: 'carrot', plantedAtMs: 12345 });
  expect(getCropAt(state, 3, 4)).toBeNull();
  expect(removeCrop(state, 3, 4)).toBeNull();
});

test('farming: getUnsupportedCrops menemukan tanaman yang kehilangan farmland', () => {
  const world = makeWorld(10, 10);
  world[6][4] = TILES.farmland.id;
  world[6][5] = TILES.farmland.id;

  let state = createCropState();
  state = plantCrop(state, 4, 5, 'carrot', 100);
  state = plantCrop(state, 5, 5, 'pumpkin', 200);

  expect(getUnsupportedCrops(world, state, getTileDef)).toEqual([]);

  world[6][5] = TILES.dirt.id;
  expect(getUnsupportedCrops(world, state, getTileDef)).toEqual([
    { col: 5, row: 5, cropId: 'pumpkin', plantedAtMs: 200 },
  ]);
});

test('farming: serializeCrops dan deserializeCrops tahan data rusak', () => {
  let state = createCropState();
  state = plantCrop(state, 2, 3, 'carrot', 1000);
  state = plantCrop(state, 4, 5, 'pumpkin', 2000);

  const raw = serializeCrops(state);
  const restored = deserializeCrops(raw);
  expect(restored).toEqual(state);

  const dirty = {
    crops: {
      '2,3': { cropId: 'carrot', plantedAtMs: 1000 },
      '5,5': { cropId: 'unknown_crop', plantedAtMs: 500 },
      'bad': { cropId: 'carrot', plantedAtMs: 500 },
      '6,6': { cropId: 'pumpkin', plantedAtMs: 'not-a-number' },
      '7,7': null,
    },
  };
  expect(deserializeCrops(dirty)).toEqual({
    crops: {
      '2,3': { cropId: 'carrot', plantedAtMs: 1000 },
    },
  });
});

test('data: relasi crop <-> seedItem <-> harvestItem konsisten', () => {
  for (const crop of Object.values(CROPS)) {
    expect(ITEMS[crop.seedItem]).toBeTruthy();
    expect(ITEMS[crop.harvestItem]).toBeTruthy();
    expect(ITEMS[crop.seedItem].plantsCrop).toBe(crop.id);
  }
  for (const item of Object.values(ITEMS)) {
    if (item.plantsCrop) {
      const crop = CROPS[item.plantsCrop];
      expect(crop).toBeTruthy();
      expect(crop.seedItem).toBe(item.id);
    }
  }
});

test('farming D3: clampClockStep membatasi delta negatif dan lonjakan lag', () => {
  expect(clampClockStep(-50, 250)).toBe(0);
  expect(clampClockStep(0, 250)).toBe(0);
  expect(clampClockStep(16.6, 250)).toBeCloseTo(16.6);
  expect(clampClockStep(250, 250)).toBe(250);
  expect(clampClockStep(5000, 250)).toBe(250);
  expect(clampClockStep(NaN, 250)).toBe(0);
});

test('farming D3: getCropProgress menghitung progres 0..1 dan menghormati speed', () => {
  const crop = { cropId: 'carrot', plantedAtMs: 10000 };
  const def = CROPS.carrot;
  expect(getCropProgress(crop, def, 5000)).toBe(0);
  expect(getCropProgress(crop, def, 10000)).toBe(0);
  expect(getCropProgress(crop, def, 10000 + 45000)).toBeCloseTo(0.5);
  expect(getCropProgress(crop, def, 10000 + 90000)).toBe(1);
  expect(getCropProgress(crop, def, 10000 + 200000)).toBe(1);
  expect(getCropProgress(crop, def, 10000 + 22500, 2)).toBeCloseTo(0.5);
  expect(getCropProgress(crop, def, 10000 + 45000, 2)).toBe(1);
});

test('farming D3: getCropStage batas tahap wortel (90s) dan labu (180s)', () => {
  const carrot = { cropId: 'carrot', plantedAtMs: 0 };
  expect(getCropStage(carrot, CROPS.carrot, 0)).toBe(0);
  expect(getCropStage(carrot, CROPS.carrot, 29900)).toBe(0);
  expect(getCropStage(carrot, CROPS.carrot, 30000)).toBe(1);
  expect(getCropStage(carrot, CROPS.carrot, 59900)).toBe(1);
  expect(getCropStage(carrot, CROPS.carrot, 60000)).toBe(2);
  expect(getCropStage(carrot, CROPS.carrot, 89900)).toBe(2);
  expect(getCropStage(carrot, CROPS.carrot, 90000)).toBe(3);
  expect(getCropStage(carrot, CROPS.carrot, 120000)).toBe(3);

  const pumpkin = { cropId: 'pumpkin', plantedAtMs: 0 };
  expect(getCropStage(pumpkin, CROPS.pumpkin, 59900)).toBe(0);
  expect(getCropStage(pumpkin, CROPS.pumpkin, 60000)).toBe(1);
  expect(getCropStage(pumpkin, CROPS.pumpkin, 120000)).toBe(2);
  expect(getCropStage(pumpkin, CROPS.pumpkin, 180000)).toBe(3);
});

test('farming D3: isCropMature dan getRemainingSec', () => {
  const carrot = { cropId: 'carrot', plantedAtMs: 0 };
  expect(isCropMature(carrot, CROPS.carrot, 89999)).toBe(false);
  expect(isCropMature(carrot, CROPS.carrot, 90000)).toBe(true);
  expect(isCropMature(carrot, CROPS.carrot, 100000)).toBe(true);

  expect(getRemainingSec(carrot, CROPS.carrot, 0)).toBe(90);
  expect(getRemainingSec(carrot, CROPS.carrot, 44100)).toBe(46);
  expect(getRemainingSec(carrot, CROPS.carrot, 89500)).toBe(1);
  expect(getRemainingSec(carrot, CROPS.carrot, 90000)).toBe(0);
  expect(getRemainingSec(carrot, CROPS.carrot, 120000)).toBe(0);
  expect(getRemainingSec(carrot, CROPS.carrot, 0, 2)).toBe(45);
});

test('farming D3: diffCropStages melaporkan perubahan sekali dan membersihkan tanaman terhapus', () => {
  let state = createCropState();
  state = plantCrop(state, 4, 5, 'carrot', 0);

  const r1 = diffCropStages(state, CROPS, {}, 0);
  expect(r1.changes).toEqual([{ col: 4, row: 5, cropId: 'carrot', stage: 0, mature: false }]);
  expect(r1.stages).toEqual({ '4,5': 0 });

  const r2 = diffCropStages(state, CROPS, r1.stages, 15000);
  expect(r2.changes).toEqual([]);
  expect(r2.stages).toEqual({ '4,5': 0 });

  const r3 = diffCropStages(state, CROPS, r2.stages, 30000);
  expect(r3.changes).toEqual([{ col: 4, row: 5, cropId: 'carrot', stage: 1, mature: false }]);
  expect(r3.stages).toEqual({ '4,5': 1 });

  const r4 = diffCropStages(state, CROPS, r3.stages, 90000);
  expect(r4.changes).toEqual([{ col: 4, row: 5, cropId: 'carrot', stage: 3, mature: true }]);
  expect(r4.stages).toEqual({ '4,5': 3 });

  const r5 = diffCropStages(state, CROPS, r4.stages, 90000);
  expect(r5.changes).toEqual([]);

  removeCrop(state, 4, 5);
  const r6 = diffCropStages(state, CROPS, r5.stages, 95000);
  expect(r6.changes).toEqual([]);
  expect(r6.stages).toEqual({});
});

test('data D3: growTimeSec > 0, stageCount >= 2, rentang frame tidak tumpang tindih', () => {
  const usedFrames = new Set();
  for (const crop of Object.values(CROPS)) {
    expect(crop.growTimeSec).toBeGreaterThan(0);
    expect(crop.stageCount).toBeGreaterThanOrEqual(2);
    for (let s = 0; s < crop.stageCount; s += 1) {
      const f = crop.frameBase + s;
      expect(usedFrames.has(f)).toBe(false);
      usedFrames.add(f);
    }
  }
});

test('farming D4: canHarvest, getCropAction, dan getCropActionTime', () => {
  const carrot = { cropId: 'carrot', plantedAtMs: 0 };
  const cfg = { CROP_HARVEST_TIME: 0.15, CROP_REMOVE_TIME: 0.25 };

  expect(canHarvest(carrot, CROPS.carrot, 0)).toBe(false);
  expect(canHarvest(carrot, CROPS.carrot, 89999)).toBe(false);
  expect(canHarvest(carrot, CROPS.carrot, 90000)).toBe(true);
  expect(canHarvest(carrot, CROPS.carrot, 45000, 2)).toBe(true);

  expect(getCropAction(carrot, CROPS.carrot, 1000)).toBe('uproot');
  expect(getCropAction(carrot, CROPS.carrot, 90000)).toBe('harvest');

  expect(getCropActionTime('harvest', cfg)).toBe(0.15);
  expect(getCropActionTime('uproot', cfg)).toBe(0.25);
});

test('farming D4: getHarvestDrops deterministik, batas rentang, dan cropDef invalid', () => {
  expect(getHarvestDrops(CROPS.carrot, () => 0)).toEqual([
    { itemId: 'carrot', count: 1 },
    { itemId: 'carrot_seed', count: 1 },
  ]);
  expect(getHarvestDrops(CROPS.carrot, () => 0.999)).toEqual([
    { itemId: 'carrot', count: 2 },
  ]);

  expect(getHarvestDrops(CROPS.pumpkin, () => 0)).toEqual([
    { itemId: 'pumpkin', count: 1 },
    { itemId: 'pumpkin_seed', count: 1 },
  ]);
  expect(getHarvestDrops(CROPS.pumpkin, () => 0.999)).toEqual([
    { itemId: 'pumpkin', count: 1 },
  ]);

  expect(getHarvestDrops(null, () => 0)).toEqual([]);
  expect(getHarvestDrops({}, () => 0)).toEqual([]);
});

test('farming D4: distribusi seedReturnChance dalam 5 poin persentase (1000 sampel)', () => {
  let seed = 123456789;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const samples = 1000;
  for (const crop of Object.values(CROPS)) {
    let returned = 0;
    for (let i = 0; i < samples; i += 1) {
      const drops = getHarvestDrops(crop, rng);
      const harvestDrop = drops.find((d) => d.itemId === crop.harvestItem);
      expect(harvestDrop).toBeTruthy();
      expect(harvestDrop.count).toBeGreaterThanOrEqual(crop.harvestMin);
      expect(harvestDrop.count).toBeLessThanOrEqual(crop.harvestMax);
      if (drops.some((d) => d.itemId === crop.seedItem)) {
        returned += 1;
      }
    }
    const rate = returned / samples;
    expect(Math.abs(rate - crop.seedReturnChance)).toBeLessThanOrEqual(0.05);
  }
});

test('data D4: parameter panen tanaman valid', () => {
  for (const crop of Object.values(CROPS)) {
    expect(crop.harvestMin).toBeGreaterThanOrEqual(1);
    expect(crop.harvestMax).toBeGreaterThanOrEqual(crop.harvestMin);
    expect(crop.seedReturnChance).toBeGreaterThanOrEqual(0);
    expect(crop.seedReturnChance).toBeLessThanOrEqual(1);
    expect(crop.seedReturnCount).toBeGreaterThanOrEqual(1);
  }
});

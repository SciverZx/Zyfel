import assert from 'node:assert/strict';
import { ITEMS } from '../src/data/items.js';
import { WORLD_SEED, WORLD_TILES_W, WORLD_TILES_H } from '../src/config.js';
import { generateWorld, TILE_AIR } from '../src/logic/worldgen.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import { createEquipment, equipFromInventory } from '../src/logic/equipment.js';
import { createMarketState, recordSale, getMultiplier } from '../src/logic/market.js';
import { createCropState, plantCrop } from '../src/logic/farming.js';
import { createFurnaceState } from '../src/logic/furnace.js';
import { createExploredGrid, revealAround, isExplored } from '../src/logic/map.js';
import { createDrillCharge, consumeDrillCharge } from '../src/logic/drill.js';
import {
  SAVE_VERSION,
  SAVE_STORAGE_KEY,
  computeWorldDiffs,
  applyWorldDiffs,
  serializeGameState,
  deserializeGameState,
  saveToStorage,
  loadFromStorage,
  clearStorage,
  migrateSaveData,
  shouldAutosave,
} from '../src/logic/saveGame.js';

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
}

export function runSaveGameTests() {
  const w = WORLD_TILES_W;
  const h = WORLD_TILES_H;
  const baseGrid = generateWorld(WORLD_SEED, w, h);
  const worldData = baseGrid.map((r) => r.slice());

  // Modify a couple tiles (mine one, place red_lantern = 26)
  worldData[45][100] = TILE_AIR;
  worldData[44][101] = 26;

  const diffs = computeWorldDiffs(baseGrid, worldData);
  assert.equal(diffs.length, 2);
  const rebuilt = applyWorldDiffs(baseGrid, diffs);
  assert.equal(rebuilt[45][100], TILE_AIR);
  assert.equal(rebuilt[44][101], 26);

  // Build rich game state
  const inv = createInventory(36);
  addItem(inv, 'helmet_titanium', 1);
  addItem(inv, 'boots_gold', 1);
  addItem(inv, 'damage_pendant', 1);
  addItem(inv, 'diamond', 4);
  const eq = createEquipment();
  equipFromInventory(inv, eq, 0, ITEMS);
  equipFromInventory(inv, eq, 1, ITEMS);
  equipFromInventory(inv, eq, 2, ITEMS);

  let marketState = createMarketState(12000);
  marketState = recordSale(marketState, 'diamond', 3, 12000);

  let cropState = createCropState();
  cropState = plantCrop(cropState, 120, 39, 'carrot', 1000);

  const furnaces = new Map();
  const f = createFurnaceState();
  f.fuel = { itemId: 'coal', count: 3 };
  f.burnTime = 4;
  furnaces.set('125,40', f);

  const explored = createExploredGrid(w, h);
  revealAround(explored, w, h, 128, 40, 4);

  const drillState = consumeDrillCharge(createDrillCharge(100), 35).state;

  const payload = serializeGameState({
    seed: WORLD_SEED,
    width: w,
    height: h,
    gameClockMs: 45678,
    player: { x: 4100, y: 1200 },
    playerHealth: { hp: 82, max: 120 },
    inventory: inv,
    equipment: eq,
    marketState,
    cropState,
    furnaces,
    explored,
    drillState,
    worldData,
    baseGrid,
    savedAt: 1700000000,
  });

  assert.equal(payload.v, SAVE_VERSION);
  assert.equal(payload.worldDiffs.length, 2);

  // Save/load round-trip through mock localStorage
  const storage = createMockStorage();
  assert.equal(saveToStorage(payload, storage, SAVE_STORAGE_KEY), true);
  const raw = loadFromStorage(storage, SAVE_STORAGE_KEY);
  const restored = deserializeGameState(raw, { defaultSeed: WORLD_SEED, width: w, height: h, items: ITEMS });

  assert.ok(restored);
  assert.equal(restored.seed, WORLD_SEED);
  assert.equal(restored.gameClockMs, 45678);
  assert.equal(restored.player.x, 4100);
  assert.equal(restored.player.y, 1200);
  assert.equal(restored.player.hp, 82);
  assert.equal(restored.player.max, 120);
  assert.equal(countItem(restored.inventory, 'diamond'), 4);
  assert.equal(restored.equipment.head?.itemId, 'helmet_titanium');
  assert.equal(restored.equipment.feet?.itemId, 'boots_gold');
  assert.equal(restored.equipment.accessory?.itemId, 'damage_pendant');
  assert.equal(getMultiplier(restored.marketState, 'diamond'), getMultiplier(marketState, 'diamond'));
  assert.ok(restored.cropState.crops['120,39']);
  assert.equal(restored.furnaces.get('125,40')?.fuel?.itemId, 'coal');
  assert.equal(restored.furnaces.get('125,40')?.fuel?.count, 3);
  assert.equal(restored.furnaces.get('125,40')?.burnTime, 4);
  assert.equal(isExplored(restored.explored, w, h, 128, 40), true);
  assert.equal(restored.drillState.charge, 65);
  assert.equal(restored.worldData[45][100], TILE_AIR);
  assert.equal(restored.worldData[44][101], 26);

  // Reject corrupt / wrong version saves
  assert.equal(deserializeGameState('not-json'), null);
  assert.equal(deserializeGameState(null), null);
  assert.equal(deserializeGameState([]), null);
  assert.equal(deserializeGameState({ v: 999 }), null);
  assert.equal(migrateSaveData({ v: 0, foo: 'bar' }), null);

  // Migrate legacy v0 save (tanpa equipment/drill) tanpa crash
  const legacy = {
    v: 0,
    seed: WORLD_SEED,
    width: w,
    height: h,
    player: { x: 100, y: 200, hp: 50, max: 100 },
    worldDiffs: [['bad'], [1, 2, 'x'], [9999, 9999, 1], [100, 45, TILE_AIR]],
  };
  const migrated = deserializeGameState(legacy, { defaultSeed: WORLD_SEED, width: w, height: h, items: ITEMS });
  assert.ok(migrated);
  assert.equal(migrated.v, SAVE_VERSION);
  assert.equal(migrated.worldData[45][100], TILE_AIR);
  assert.equal(migrated.player.hp, 50);

  // Autosave guard checks
  assert.equal(shouldAutosave({ nowMs: 30000, lastSaveMs: 0, intervalMs: 60000 }), false);
  assert.equal(shouldAutosave({ nowMs: 60000, lastSaveMs: 0, intervalMs: 60000 }), true);
  assert.equal(shouldAutosave({ nowMs: 2000, lastSaveMs: 0, debounceMs: 4000, immediate: true }), false);
  assert.equal(shouldAutosave({ nowMs: 4000, lastSaveMs: 0, debounceMs: 4000, immediate: true }), true);
  assert.equal(shouldAutosave({ nowMs: 999999, lastSaveMs: 0, immediate: true, blocked: true }), false);

  assert.equal(clearStorage(storage, SAVE_STORAGE_KEY), true);
  assert.equal(loadFromStorage(storage, SAVE_STORAGE_KEY), null);
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('saveGame.spec.js')) {
  runSaveGameTests();
  console.log('saveGame.spec.js: OK');
}

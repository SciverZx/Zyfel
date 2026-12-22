import { test, expect } from '@playwright/test';
import {
  getPlayerDepthTiles,
  getAllowedKinds,
  countNearby,
  pickKind,
  pickSpawnX,
  findSurfaceSpawnCell,
  findCaveSpawnCell,
  isOutsideView,
  isInNoEnemyZone,
  rectOverlapsSolid,
  shouldDespawn,
  shouldCheckSpawn,
  pickSpawnCandidate,
} from '../src/logic/spawner.js';
import { generateWorld, getSurfaceRows, createRng } from '../src/logic/worldgen.js';
import { TILE_BY_ID, TILES } from '../src/data/tiles.js';
import { ENEMIES } from '../src/data/enemies.js';
import {
  TILE_SIZE,
  WORLD_SEED,
  WORLD_TILES_W,
  WORLD_TILES_H,
  SPAWN_MIN_DIST_PX,
  SPAWN_MAX_DIST_PX,
  SPAWN_VIEW_MARGIN_PX,
  SPAWN_CAP_RADIUS_PX,
  SPAWN_NO_ENEMY_RADIUS_TILES,
  SURFACE_ZONE_MAX_DEPTH_TILES,
  CAVE_ZONE_MIN_DEPTH_TILES,
  BAT_SPAWN_MIN_DEPTH_TILES,
  BAT_OPEN_RADIUS_TILES,
} from '../src/config.js';

const isSolid = (id) => Boolean(TILE_BY_ID[id]?.solid);

const CFG = {
  SPAWN_MIN_DIST_PX,
  SPAWN_MAX_DIST_PX,
  SPAWN_VIEW_MARGIN_PX,
  SPAWN_CAP_RADIUS_PX,
  SPAWN_NO_ENEMY_RADIUS_TILES,
  SURFACE_ZONE_MAX_DEPTH_TILES,
  CAVE_ZONE_MIN_DEPTH_TILES,
  BAT_SPAWN_MIN_DEPTH_TILES,
  BAT_OPEN_RADIUS_TILES,
};

function makeSeqRng(values) {
  let idx = 0;
  return () => {
    const v = values[idx % values.length];
    idx += 1;
    return v;
  };
}

test('spawner: getPlayerDepthTiles', () => {
  const surface = [40, 42, 38];
  expect(getPlayerDepthTiles(40, surface, 0)).toBe(0);
  expect(getPlayerDepthTiles(50, surface, 1)).toBe(8);
  expect(getPlayerDepthTiles(35, surface, 2)).toBe(-3);
  expect(getPlayerDepthTiles(50, surface, -1)).toBe(0);
  expect(getPlayerDepthTiles(50, surface, 99)).toBe(0);
  expect(getPlayerDepthTiles(NaN, surface, 0)).toBe(0);
  expect(getPlayerDepthTiles(50, undefined, 0)).toBe(0);
});

test('spawner: getAllowedKinds sesuai zona dan melewatkan jenis tanpa spawn', () => {
  expect(getAllowedKinds(0, ENEMIES, CFG)).toEqual(['slime']);
  expect(getAllowedKinds(7, ENEMIES, CFG)).toEqual(['slime']);
  expect(getAllowedKinds(8, ENEMIES, CFG)).toEqual(['slime', 'cave_bat']);
  expect(getAllowedKinds(10, ENEMIES, CFG)).toEqual(['slime', 'cave_bat']);
  expect(getAllowedKinds(11, ENEMIES, CFG)).toEqual(['cave_bat']);
  expect(getAllowedKinds(30, ENEMIES, CFG)).toEqual(['cave_bat']);
  expect(getAllowedKinds(0, ENEMIES, CFG)).not.toContain('dummy');
  expect(getAllowedKinds(20, ENEMIES, CFG)).not.toContain('dummy');
  expect(getAllowedKinds(NaN, ENEMIES, CFG)).toEqual([]);
  expect(getAllowedKinds(0, undefined, undefined)).toEqual([]);
});

test('spawner: countNearby hanya menghitung musuh hidup sejenis dalam radius', () => {
  const enemies = [
    { kind: 'slime', x: 100, y: 100, alive: true },
    { kind: 'slime', x: 200, y: 100, alive: true },
    { kind: 'slime', x: 201, y: 100, alive: true },
    { kind: 'slime', x: 100, y: 100, alive: false },
    { kind: 'cave_bat', x: 100, y: 100, alive: true },
  ];
  const snap = JSON.stringify(enemies);
  expect(countNearby(enemies, 'slime', 100, 100, 100)).toBe(2);
  expect(countNearby(enemies, 'cave_bat', 100, 100, 100)).toBe(1);
  expect(countNearby(enemies, 'dummy', 100, 100, 100)).toBe(0);
  expect(countNearby(enemies, 'slime', NaN, 100, 100)).toBe(0);
  expect(countNearby(undefined, 'slime', 0, 0, 100)).toBe(0);
  expect(JSON.stringify(enemies)).toBe(snap);
});

test('spawner: pickKind melewati jenis penuh dan menghormati bobot secara statistik', () => {
  const defs = {
    a: { spawn: { zone: 'surface', cap: 2, weight: 1 } },
    b: { spawn: { zone: 'surface', cap: 5, weight: 3 } },
  };
  expect(pickKind(['a', 'b'], { a: 2, b: 0 }, defs, () => 0)).toBe('b');
  expect(pickKind(['a', 'b'], { a: 2, b: 5 }, defs, () => 0)).toBeNull();
  expect(pickKind([], {}, defs, () => 0)).toBeNull();

  const rng = createRng(42);
  const tally = { a: 0, b: 0 };
  const samples = 2000;
  for (let i = 0; i < samples; i += 1) {
    const picked = pickKind(['a', 'b'], { a: 0, b: 0 }, defs, rng);
    tally[picked] += 1;
  }
  const ratioA = tally.a / samples;
  expect(ratioA).toBeGreaterThan(0.20);
  expect(ratioA).toBeLessThan(0.30);
});

test('spawner: pickSpawnX rentang jarak, kedua sisi, batas dunia, dan null jika mustahil', () => {
  const worldW = 2000;
  const xLeft = pickSpawnX(1000, 300, 500, worldW, makeSeqRng([0.1, 0.5]));
  expect(xLeft).toBeCloseTo(600);
  const xRight = pickSpawnX(1000, 300, 500, worldW, makeSeqRng([0.9, 0.5]));
  expect(xRight).toBeCloseTo(1400);

  const forcedRight = pickSpawnX(150, 300, 300, worldW, makeSeqRng([0.1, 0]));
  expect(forcedRight).toBeCloseTo(450);

  const forcedLeft = pickSpawnX(worldW - 150, 300, 300, worldW, makeSeqRng([0.9, 0]));
  expect(forcedLeft).toBeCloseTo(worldW - 450);

  expect(pickSpawnX(200, 300, 300, 400, () => 0.1)).toBeNull();
  expect(pickSpawnX(NaN, 300, 500, worldW, () => 0.5)).toBeNull();
});

test('spawner: findSurfaceSpawnCell', () => {
  const makeCol = (tiles) => tiles.map((t) => [t]);
  const grassOk = makeCol([-1, -1, -1, 1, 0]);
  expect(findSurfaceSpawnCell(grassOk, 0, isSolid, [TILES.grass.id], 2)).toEqual({ col: 0, row: 2 });

  const nonGrass = makeCol([-1, -1, -1, 2, 2]);
  expect(findSurfaceSpawnCell(nonGrass, 0, isSolid, [TILES.grass.id], 2)).toBeNull();

  const lowCeiling = makeCol([1, -1, 1, 0]);
  expect(findSurfaceSpawnCell(lowCeiling, 0, isSolid, [TILES.grass.id], 2)).toBeNull();

  const underTrunk = makeCol([-1, 6, 6, 1, 0]);
  expect(findSurfaceSpawnCell(underTrunk, 0, isSolid, [TILES.grass.id], 2)).toBeNull();

  const underLeaves = makeCol([-1, 7, -1, 1, 0]);
  expect(findSurfaceSpawnCell(underLeaves, 0, isSolid, [TILES.grass.id], 2)).toBeNull();

  const allAir = makeCol([-1, -1, -1]);
  expect(findSurfaceSpawnCell(allAir, 0, isSolid, [TILES.grass.id], 2)).toBeNull();

  expect(findSurfaceSpawnCell(grassOk, -1, isSolid, [TILES.grass.id], 2)).toBeNull();
  expect(findSurfaceSpawnCell(grassOk, 5, isSolid, [TILES.grass.id], 2)).toBeNull();
});

test('spawner: findCaveSpawnCell', () => {
  const w = 10;
  const h = 30;
  const world = Array.from({ length: h }, () => new Array(w).fill(2));
  const surface = new Array(w).fill(5);
  for (let r = 18; r <= 20; r += 1) {
    for (let c = 4; c <= 6; c += 1) {
      world[r][c] = -1;
    }
  }
  expect(findCaveSpawnCell(world, 5, 19, surface, 10, 1)).toEqual({ col: 5, row: 19 });

  world[18][4] = 2;
  expect(findCaveSpawnCell(world, 5, 19, surface, 10, 1)).toBeNull();
  world[18][4] = -1;

  expect(findCaveSpawnCell(world, 5, 19, surface, 15, 1)).toBeNull();
  expect(findCaveSpawnCell(world, 0, 19, surface, 10, 1)).toBeNull();
  expect(findCaveSpawnCell(world, 5, 19, undefined, 10, 1)).toBeNull();
});

test('spawner: isOutsideView', () => {
  const view = { x: 100, y: 100, w: 200, h: 100 };
  expect(isOutsideView({ x: 120, y: 120, w: 20, h: 20 }, view, 48)).toBe(false);
  expect(isOutsideView({ x: 300, y: 120, w: 20, h: 20 }, view, 48)).toBe(false);
  expect(isOutsideView({ x: 348, y: 120, w: 20, h: 20 }, view, 48)).toBe(true);
  expect(isOutsideView({ x: 32, y: 120, w: 20, h: 20 }, view, 48)).toBe(true);
  expect(isOutsideView({ x: 500, y: 500, w: 20, h: 20 }, view, 48)).toBe(true);
  expect(isOutsideView(undefined, view, 48)).toBe(false);
});

test('spawner: isInNoEnemyZone inklusif', () => {
  expect(isInNoEnemyZone(128, 128, 12)).toBe(true);
  expect(isInNoEnemyZone(140, 128, 12)).toBe(true);
  expect(isInNoEnemyZone(116, 128, 12)).toBe(true);
  expect(isInNoEnemyZone(141, 128, 12)).toBe(false);
  expect(isInNoEnemyZone(NaN, 128, 12)).toBe(false);
});

test('spawner: rectOverlapsSolid', () => {
  const world = [
    [-1, -1, -1],
    [-1, 2, -1],
    [-1, -1, -1],
  ];
  expect(rectOverlapsSolid(world, { x: 4, y: 4, w: 20, h: 20 }, 32, isSolid)).toBe(false);
  expect(rectOverlapsSolid(world, { x: 30, y: 30, w: 10, h: 10 }, 32, isSolid)).toBe(true);
  expect(rectOverlapsSolid(world, { x: -1, y: 0, w: 10, h: 10 }, 32, isSolid)).toBe(true);
  expect(rectOverlapsSolid(world, { x: 90, y: 0, w: 10, h: 10 }, 32, isSolid)).toBe(true);
  expect(rectOverlapsSolid(undefined, { x: 0, y: 0, w: 10, h: 10 }, 32, isSolid)).toBe(true);
});

test('spawner: shouldDespawn dan shouldCheckSpawn', () => {
  expect(shouldDespawn({ distPx: 1200, inView: false, despawnDistPx: 1100 })).toBe(true);
  expect(shouldDespawn({ distPx: 1100, inView: false, despawnDistPx: 1100 })).toBe(false);
  expect(shouldDespawn({ distPx: 1200, inView: true, despawnDistPx: 1100 })).toBe(false);
  expect(shouldDespawn({ distPx: NaN, inView: false, despawnDistPx: 1100 })).toBe(false);

  expect(shouldCheckSpawn(5000, 0, 2000, 8000)).toBe(false);
  expect(shouldCheckSpawn(8000, 6001, 2000, 8000)).toBe(false);
  expect(shouldCheckSpawn(8000, 6000, 2000, 8000)).toBe(true);
  expect(shouldCheckSpawn(9000, 6000, 2000, 8000)).toBe(true);
  expect(shouldCheckSpawn(NaN, 0, 2000, 0)).toBe(false);
});

test('spawner: properti 2000 panggilan pickSpawnCandidate di dunia asli', () => {
  const world = generateWorld(WORLD_SEED, WORLD_TILES_W, WORLD_TILES_H);
  const surfaceRows = getSurfaceRows(WORLD_SEED, WORLD_TILES_W, WORLD_TILES_H);
  const safeCenterCol = Math.floor(WORLD_TILES_W / 2);
  const rng = createRng(999);

  let foundCount = 0;
  for (let i = 0; i < 2000; i += 1) {
    const playerCol = 20 + Math.floor(rng() * (WORLD_TILES_W - 40));
    const isCaveProbe = i % 2 === 1;
    const playerRow = surfaceRows[playerCol] + (isCaveProbe ? 20 : -1);
    const playerX = (playerCol + 0.5) * TILE_SIZE;
    const playerY = (playerRow + 0.5) * TILE_SIZE;
    const viewRect = { x: playerX - 320, y: playerY - 180, w: 640, h: 360 };
    const playerRect = { x: playerX - 8, y: playerY - 25, w: 16, h: 50 };

    const res = pickSpawnCandidate({
      world,
      surfaceRows,
      playerX,
      playerY,
      playerRect,
      enemies: [],
      enemyDefs: ENEMIES,
      cfg: CFG,
      isSolid,
      allowedGroundIds: [TILES.grass.id],
      viewRect,
      safeCenterCol,
      tileSize: TILE_SIZE,
      rng,
    });

    if (res) {
      foundCount += 1;
      const def = ENEMIES[res.kind];
      const rect = {
        x: res.x - def.bodyW / 2,
        y: res.y - def.bodyH / 2,
        w: def.bodyW,
        h: def.bodyH,
      };
      expect(rectOverlapsSolid(world, rect, TILE_SIZE, isSolid)).toBe(false);
      expect(isOutsideView(rect, viewRect, SPAWN_VIEW_MARGIN_PX)).toBe(true);
      const cellCol = Math.floor(res.x / TILE_SIZE);
      expect(isInNoEnemyZone(cellCol, safeCenterCol, SPAWN_NO_ENEMY_RADIUS_TILES)).toBe(false);
      const allowed = getAllowedKinds(playerRow - surfaceRows[playerCol], ENEMIES, CFG);
      expect(allowed).toContain(res.kind);
    }
  }
  expect(foundCount).toBeGreaterThan(0);
});

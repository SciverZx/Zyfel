import { test, expect } from '@playwright/test';
import { canTill, getTillResult, getTillTarget } from '../src/logic/tilling.js';
import { TILES, TILE_BY_ID } from '../src/data/tiles.js';
import { TILE_AIR } from '../src/logic/worldgen.js';

const getTileDef = (id) => TILE_BY_ID[id] ?? null;

function createWorld(w, h, fill = TILE_AIR) {
  return Array.from({ length: h }, () => Array(w).fill(fill));
}

test('tilling: canTill benar untuk dirt/grass terbuka dan false untuk kasus terhalang/batas', () => {
  const world = createWorld(8, 8);
  world[4][3] = TILES.dirt.id;
  world[4][4] = TILES.grass.id;
  world[4][5] = TILES.stone.id;
  world[4][6] = TILES.copper_ore.id;
  world[4][7] = TILES.farmland.id;

  expect(canTill(world, 3, 4, getTileDef)).toBe(true);
  expect(canTill(world, 4, 4, getTileDef)).toBe(true);
  expect(canTill(world, 5, 4, getTileDef)).toBe(false);
  expect(canTill(world, 6, 4, getTileDef)).toBe(false);
  expect(canTill(world, 7, 4, getTileDef)).toBe(false);

  // Terhalang tile solid, batang, atau daun
  world[3][3] = TILES.dirt.id;
  expect(canTill(world, 3, 4, getTileDef)).toBe(false);
  world[3][3] = TILES.trunk.id;
  expect(canTill(world, 3, 4, getTileDef)).toBe(false);
  world[3][3] = TILES.leaves.id;
  expect(canTill(world, 3, 4, getTileDef)).toBe(false);

  // Baris 0, luar dunia, dan baris bawah tak tergali
  world[0][2] = TILES.dirt.id;
  expect(canTill(world, 2, 0, getTileDef)).toBe(false);
  expect(canTill(world, -1, 4, getTileDef)).toBe(false);
  expect(canTill(world, 99, 4, getTileDef)).toBe(false);
  world[7][2] = TILES.dirt.id;
  expect(canTill(world, 2, 7, getTileDef)).toBe(false);
  world[6][2] = TILES.dirt.id;
  expect(canTill(world, 2, 6, getTileDef)).toBe(false);
});

test('tilling: getTillResult dan getTillTarget mengembalikan hasil/reason tepat', () => {
  expect(getTillResult(TILES.dirt.id, getTileDef)).toBe(TILES.farmland.id);
  expect(getTillResult(TILES.grass.id, getTileDef)).toBe(TILES.farmland.id);
  expect(getTillResult(TILES.stone.id, getTileDef)).toBeNull();
  expect(getTillResult(TILES.farmland.id, getTileDef)).toBeNull();

  const world = createWorld(8, 8);
  world[4][3] = TILES.dirt.id;
  world[4][4] = TILES.stone.id;
  world[4][5] = TILES.dirt.id;
  world[3][5] = TILES.leaves.id;

  expect(getTillTarget(world, 3, 4, true, getTileDef)).toEqual({ col: 3, row: 4, valid: true, reason: 'ok' });
  expect(getTillTarget(world, 3, 4, false, getTileDef)).toEqual({ col: 3, row: 4, valid: false, reason: 'out_of_reach' });
  expect(getTillTarget(world, 4, 4, true, getTileDef)).toEqual({ col: 4, row: 4, valid: false, reason: 'not_tillable' });
  expect(getTillTarget(world, 5, 4, true, getTileDef)).toEqual({ col: 5, row: 4, valid: false, reason: 'blocked_above' });
  expect(getTillTarget(world, -1, 4, true, getTileDef)).toEqual({ col: -1, row: 4, valid: false, reason: 'out_of_world' });
  expect(getTillTarget(world, 3, 7, true, getTileDef)).toEqual({ col: 3, row: 7, valid: false, reason: 'out_of_world' });
});

test('tiles data: setiap tillable menunjuk tillTo valid dan bukan tile tillable lain', () => {
  for (const tile of Object.values(TILES)) {
    if (tile.tillable) {
      const target = TILE_BY_ID[tile.tillTo];
      expect(target).toBeTruthy();
      expect(Boolean(target.tillable)).toBe(false);
    }
  }
});

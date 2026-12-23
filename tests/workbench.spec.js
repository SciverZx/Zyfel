import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { TOOLS } from '../src/data/tools.js';
import { MAP_COLORS, REACH_TILES, TILE_SIZE } from '../src/config.js';
import { canMine } from '../src/logic/mining.js';
import { getTileMapColor } from '../src/logic/map.js';
import {
  WORKBENCH_TILE_ID,
  isWorkbenchTile,
  canOpenWorkbench,
  shouldCloseWorkbench,
  findWorkbenchTiles,
} from '../src/logic/workbench.js';

test('workbench: data tile & item konsisten, bisa dibongkar dengan kapak atau tangan', () => {
  expect(TILES.workbench.id).toBe(WORKBENCH_TILE_ID);
  expect(ITEMS.workbench.placesTile).toBe(WORKBENCH_TILE_ID);
  expect(TILES.workbench.drop).toBe('workbench');
  expect(TILES.workbench.solid).toBe(false);
  expect(canMine(WORKBENCH_TILE_ID, TOOLS.axe)).toBe(true);
  expect(canMine(WORKBENCH_TILE_ID, TOOLS.hand)).toBe(true);
  expect(getTileMapColor(WORKBENCH_TILE_ID, 20, 40, MAP_COLORS)).toBe(MAP_COLORS.workbench);
});

test('workbench: buka/tutup otomatis berdasarkan jangkauan dan keberadaan tile', () => {
  const world = Array.from({ length: 10 }, () => Array(10).fill(-1));
  world[5][5] = WORKBENCH_TILE_ID;

  const nearX = (5 + 0.5) * TILE_SIZE;
  const nearY = (5 + 0.5) * TILE_SIZE;
  expect(isWorkbenchTile(world[5][5])).toBe(true);
  expect(canOpenWorkbench(world, 5, 5, nearX, nearY, REACH_TILES, TILE_SIZE)).toBe(true);
  expect(shouldCloseWorkbench(world, { col: 5, row: 5 }, nearX, nearY, REACH_TILES, TILE_SIZE)).toBe(false);

  // Jauh di luar jangkauan -> harus tutup
  const farX = (5 + REACH_TILES + 2) * TILE_SIZE;
  expect(canOpenWorkbench(world, 5, 5, farX, nearY, REACH_TILES, TILE_SIZE)).toBe(false);
  expect(shouldCloseWorkbench(world, { col: 5, row: 5 }, farX, nearY, REACH_TILES, TILE_SIZE)).toBe(true);

  // Workbench hancur -> harus tutup
  world[5][5] = -1;
  expect(shouldCloseWorkbench(world, { col: 5, row: 5 }, nearX, nearY, REACH_TILES, TILE_SIZE)).toBe(true);
});

test('workbench: findWorkbenchTiles menemukan semua tile workbench untuk save/load nanti', () => {
  const world = Array.from({ length: 4 }, () => Array(4).fill(-1));
  world[1][2] = WORKBENCH_TILE_ID;
  world[3][0] = WORKBENCH_TILE_ID;
  expect(findWorkbenchTiles(world)).toEqual([
    { col: 2, row: 1 },
    { col: 0, row: 3 },
  ]);
});

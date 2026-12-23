import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { TOOLS } from '../src/data/tools.js';
import { canMine } from '../src/logic/mining.js';
import {
  MAP_COLORS,
  TIN_MIN_DEPTH,
  TIN_MAX_DEPTH,
  IRON_MIN_DEPTH,
  IRON_MAX_DEPTH,
} from '../src/config.js';
import { getTileMapColor } from '../src/logic/map.js';
import {
  TILE_TIN_ORE,
  TILE_IRON_ORE,
  generateWorld,
  getSurfaceRows,
} from '../src/logic/worldgen.js';

test('tin_ore dan iron_ore: tier tidak buntu, minimap, dan generasi deterministik sesuai dy', () => {
  expect(TILES.tin_ore.id).toBe(TILE_TIN_ORE);
  expect(TILES.iron_ore.id).toBe(TILE_IRON_ORE);
  expect(canMine(TILE_TIN_ORE, TOOLS.pickaxe_wood)).toBe(true);
  expect(canMine(TILE_IRON_ORE, TOOLS.pickaxe_wood)).toBe(false);
  expect(canMine(TILE_IRON_ORE, TOOLS.pickaxe_copper)).toBe(true);
  expect(getTileMapColor(TILE_TIN_ORE, 50, 40)).toBe(MAP_COLORS.tinOre);
  expect(getTileMapColor(TILE_IRON_ORE, 50, 40)).toBe(MAP_COLORS.ironOre);

  const w = 256;
  const h = 128;
  const seed = 1337;
  const surface = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const gridRepeat = generateWorld(seed, w, h);

  let tinCount = 0;
  let ironCount = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      expect(grid[y][x]).toBe(gridRepeat[y][x]);
      const id = grid[y][x];
      if (id === TILE_TIN_ORE) {
        tinCount += 1;
        const dy = y - surface[x];
        expect(dy).toBeGreaterThanOrEqual(TIN_MIN_DEPTH);
        expect(dy).toBeLessThanOrEqual(TIN_MAX_DEPTH);
        expect(y).toBeLessThanOrEqual(h - 3);
      } else if (id === TILE_IRON_ORE) {
        ironCount += 1;
        const dy = y - surface[x];
        expect(dy).toBeGreaterThanOrEqual(IRON_MIN_DEPTH);
        expect(dy).toBeLessThanOrEqual(IRON_MAX_DEPTH);
        expect(y).toBeLessThanOrEqual(h - 3);
      }
    }
  }
  expect(tinCount).toBeGreaterThan(0);
  expect(ironCount).toBeGreaterThan(0);
});

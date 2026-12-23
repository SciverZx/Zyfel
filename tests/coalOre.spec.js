import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { MAP_COLORS, COAL_MIN_DEPTH, COAL_MAX_DEPTH } from '../src/config.js';
import { getTileMapColor } from '../src/logic/map.js';
import {
  TILE_COAL_ORE,
  generateWorld,
  getSurfaceRows,
} from '../src/logic/worldgen.js';

test('coal_ore: tile, minimap color, dan generasi deterministik di dy 10-30', () => {
  expect(TILES.coal_ore.id).toBe(TILE_COAL_ORE);
  expect(TILES.coal_ore.drop).toBe('coal');
  expect(TILES.coal_ore.minTier).toBe(1);
  expect(TILES.coal_ore.hardness).toBe(1.8);
  expect(getTileMapColor(TILE_COAL_ORE, 50, 40)).toBe(MAP_COLORS.coalOre);

  const w = 256;
  const h = 128;
  const seed = 1337;
  const surface = getSurfaceRows(seed, w, h);
  const gridA = generateWorld(seed, w, h);
  const gridB = generateWorld(seed, w, h);

  let coalCount = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      expect(gridA[y][x]).toBe(gridB[y][x]);
      if (gridA[y][x] === TILE_COAL_ORE) {
        coalCount += 1;
        const dy = y - surface[x];
        expect(dy).toBeGreaterThanOrEqual(COAL_MIN_DEPTH);
        expect(dy).toBeLessThanOrEqual(COAL_MAX_DEPTH);
        expect(y).toBeLessThanOrEqual(h - 3);
      }
    }
  }
  expect(coalCount).toBeGreaterThan(0);
});

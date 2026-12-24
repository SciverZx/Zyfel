import assert from 'node:assert/strict';
import {
  LIGHT_MAX,
  LIGHT_PLAYER_LEVEL,
  LIGHT_TORCH_LEVEL,
  LIGHT_RED_LANTERN_LEVEL,
  LIGHT_FURNACE_LIT_LEVEL,
  LIGHT_SURFACE_SUN,
} from '../src/config.js';
import { TILE_AIR } from '../src/logic/worldgen.js';
import {
  createLightGrid,
  computeLightGrid,
  getLightLevel,
  getDarknessAlpha,
  isPositionLit,
  revealLitTiles,
  dimRgb,
} from '../src/logic/lighting.js';
import { createExploredGrid, isExplored } from '../src/logic/map.js';

function makeWorld(w, h, fill = TILE_AIR) {
  return Array.from({ length: h }, () => Array(w).fill(fill));
}

// 1. Permukaan terang, gua dalam hitam total
{
  const w = 16;
  const h = 24;
  const world = makeWorld(w, h, 2); // batu
  for (let y = 0; y < 6; y += 1) {
    for (let x = 0; x < w; x += 1) world[y][x] = TILE_AIR;
  }
  // Gua tertutup jauh di bawah
  for (let x = 4; x <= 10; x += 1) world[18][x] = TILE_AIR;

  const grid = computeLightGrid(world, w, h);
  assert.equal(getLightLevel(grid, w, h, 8, 2), LIGHT_SURFACE_SUN);
  assert.equal(getDarknessAlpha(LIGHT_SURFACE_SUN), 0);
  assert.equal(getLightLevel(grid, w, h, 8, 18), 0);
  assert.equal(getDarknessAlpha(0), 1);
  assert.equal(isPositionLit(grid, w, h, 8 * 32 + 16, 18 * 32 + 16, 32), false);
}

// 2. Cahaya player kecil (~3 tile)
{
  const w = 15;
  const h = 15;
  const world = makeWorld(w, h, 2);
  for (let y = 4; y <= 10; y += 1) {
    for (let x = 4; x <= 10; x += 1) world[y][x] = TILE_AIR;
  }
  const grid = computeLightGrid(world, w, h, { playerCol: 7, playerRow: 7 });
  assert.equal(getLightLevel(grid, w, h, 7, 7), LIGHT_PLAYER_LEVEL);
  assert.ok(getLightLevel(grid, w, h, 9, 7) > 0);
  assert.equal(getLightLevel(grid, w, h, 10, 7), 0);
}

// 3. Obor, lentera merah, furnace menyala vs mati
{
  const w = 24;
  const h = 12;
  const world = makeWorld(w, h, 2);
  for (let x = 1; x < w - 1; x += 1) world[6][x] = TILE_AIR;
  world[6][4] = 10; // torch
  world[6][12] = 26; // red_lantern
  world[6][20] = 9; // furnace

  const furnaces = new Map();
  const gridOff = computeLightGrid(world, w, h, { furnaces });
  assert.equal(getLightLevel(gridOff, w, h, 4, 6), LIGHT_TORCH_LEVEL);
  assert.equal(getLightLevel(gridOff, w, h, 12, 6), LIGHT_RED_LANTERN_LEVEL);
  assert.equal(getLightLevel(gridOff, w, h, 20, 6), 0);

  furnaces.set('20,6', { burnTime: 10 });
  const gridOn = computeLightGrid(world, w, h, { furnaces });
  assert.equal(getLightLevel(gridOn, w, h, 20, 6), LIGHT_FURNACE_LIT_LEVEL);
}

// 4. Cahaya tidak menembus tembok tebal & menggali membuka / memasang menutup
{
  const w = 16;
  const h = 12;
  const world = makeWorld(w, h, 2);
  for (let x = 2; x <= 13; x += 1) world[6][x] = TILE_AIR;
  world[6][3] = 10; // torch
  // Tembok tebal di x=6..8
  world[6][6] = 2;
  world[6][7] = 2;
  world[6][8] = 2;

  const closed = computeLightGrid(world, w, h);
  assert.equal(getLightLevel(closed, w, h, 9, 6), 0);

  // Gali tembok -> cahaya terbuka
  world[6][6] = TILE_AIR;
  world[6][7] = TILE_AIR;
  world[6][8] = TILE_AIR;
  const opened = computeLightGrid(world, w, h);
  assert.ok(getLightLevel(opened, w, h, 9, 6) > 0);
}

// 5. Fog-of-war hanya membuka tile yang benar-benar terkena cahaya + dimRgb
{
  const w = 10;
  const h = 10;
  const light = createLightGrid(w, h);
  const explored = createExploredGrid(w, h);
  light[2 * w + 3] = 5;
  const revealed = revealLitTiles(explored, light, w, h);
  assert.equal(revealed.length, 1);
  assert.equal(isExplored(explored, w, h, 3, 2), true);
  assert.equal(isExplored(explored, w, h, 4, 2), false);

  const dimmed = dimRgb(200, 100, 50, 0.5);
  assert.deepEqual(dimmed, { r: 100, g: 50, b: 25 });
  assert.equal(getDarknessAlpha(LIGHT_MAX), 0);
}

console.log('lighting.spec.js: ALL CHECKS PASSED');

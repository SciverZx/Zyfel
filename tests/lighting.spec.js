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
  shouldDrawDarknessTile,
  sampleSmoothLight,
  ditherValueBayer4x4,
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

// 6. Overlay gelap tidak digambar pada tile non-solid di langit terbuka (batang/daun/udara), tetap digambar di blok solid & gua
{
  assert.equal(shouldDrawDarknessTile(TILE_AIR, TILE_AIR), false);
  assert.equal(shouldDrawDarknessTile(6, TILE_AIR), false); // trunk di langit
  assert.equal(shouldDrawDarknessTile(7, TILE_AIR), false); // leaves di langit
  assert.equal(shouldDrawDarknessTile(10, TILE_AIR), false); // torch di langit
  assert.equal(shouldDrawDarknessTile(1, TILE_AIR), true); // grass solid
  assert.equal(shouldDrawDarknessTile(2, 2), true); // batu bawah tanah
  assert.equal(shouldDrawDarknessTile(TILE_AIR, 0), true); // udara dalam gua ber-wall
}

// 7. Cahaya bulan di permukaan (~50-60%) meresap halus 3-4 blok ke bawah tanah, gua dalam tetap 0
{
  const w = 12;
  const h = 24;
  const world = makeWorld(w, h, 2);
  for (let y = 0; y < 6; y += 1) {
    for (let x = 0; x < w; x += 1) world[y][x] = TILE_AIR;
  }
  world[6][6] = 1; // grass permukaan
  world[18][6] = TILE_AIR; // gua dalam tertutup

  const moonSunLevel = 8; // ~53% dari 15
  const grid = computeLightGrid(world, w, h, { sunLevel: moonSunLevel });
  assert.equal(getLightLevel(grid, w, h, 6, 6), moonSunLevel); // blok permukaan terlihat jelas
  assert.ok(getLightLevel(grid, w, h, 6, 7) > 0 && getLightLevel(grid, w, h, 6, 7) < moonSunLevel);
  assert.ok(getLightLevel(grid, w, h, 6, 8) > 0 && getLightLevel(grid, w, h, 6, 8) < getLightLevel(grid, w, h, 6, 7));
  assert.ok(getLightLevel(grid, w, h, 6, 9) > 0 && getLightLevel(grid, w, h, 6, 9) < getLightLevel(grid, w, h, 6, 8));
  assert.equal(getLightLevel(grid, w, h, 6, 10), 0); // 4 blok di bawah permukaan sudah gelap
  assert.equal(getLightLevel(grid, w, h, 6, 18), 0); // gua dalam tetap gelap total

  // Sampling halus bilinear antar tile tidak loncat patah
  const midSample = sampleSmoothLight(grid, w, h, 6 * 32 + 16, 6 * 32 + 32, 32);
  assert.ok(midSample > getLightLevel(grid, w, h, 6, 7) && midSample < getLightLevel(grid, w, h, 6, 6));

  // Extra light (Portal Surga) menerangi sekitarnya
  const portalGrid = computeLightGrid(world, w, h, {
    sunLevel: moonSunLevel,
    extraLights: [{ col: 6, row: 18, level: 13 }],
  });
  assert.equal(getLightLevel(portalGrid, w, h, 6, 18), 13);

  // Ordered dithering Bayer 4x4 menghasilkan nilai 0..1 terkuantisasi
  const d0 = ditherValueBayer4x4(0.5, 0, 0, 8);
  const d1 = ditherValueBayer4x4(0.5, 1, 1, 8);
  assert.ok(d0 >= 0 && d0 <= 1 && d1 >= 0 && d1 <= 1);
  assert.equal(ditherValueBayer4x4(0, 2, 3, 8), 0);
  assert.equal(ditherValueBayer4x4(1, 2, 3, 8), 1);
}

console.log('lighting.spec.js: ALL CHECKS PASSED');

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  createExploredGrid,
  isExplored,
  revealAround,
  hexToRgb,
  getTileMapColor,
  getMinimapLayout,
  getMinimapCrop,
  getMinimapState,
  getMapImageTransform,
  getBigMapLayout,
  clampZoom,
  clampMapCenter,
  zoomAroundPoint,
  panMap,
  worldTileToScreen,
  screenToWorldTile,
  tileToMinimapScreen,
  serializeExplored,
  deserializeExplored,
} from '../src/logic/map.js';
import { MAP_COLORS } from '../src/config.js';
import { TILE_AIR } from '../src/logic/worldgen.js';

const PALETTE_PATH = fileURLToPath(new URL('../palette.hex', import.meta.url));
const PALETTE_SET = new Set(
  fs.readFileSync(PALETTE_PATH, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase())
    .filter(Boolean)
    .map((hex) => `#${hex}`)
);

test.describe('map logic', () => {
  test('semua warna MAP_COLORS berasal dari palette.hex', () => {
    for (const [key, hex] of Object.entries(MAP_COLORS)) {
      expect(PALETTE_SET.has(hex.toLowerCase()), `${key} (${hex}) harus ada di palette.hex`).toBe(true);
    }
  });

  test('revealAround membuka area melingkar, membatasi tepi, dan idempoten', () => {
    const grid = createExploredGrid(10, 10);
    expect(isExplored(grid, 10, 10, 0, 0)).toBe(false);

    const first = revealAround(grid, 10, 10, 0, 0, 2);
    expect(first.length).toBeGreaterThan(0);
    expect(isExplored(grid, 10, 10, 0, 0)).toBe(true);
    expect(isExplored(grid, 10, 10, 2, 0)).toBe(true);
    expect(isExplored(grid, 10, 10, 5, 5)).toBe(false);

    // Panggilan kedua di posisi sama tidak mengembalikan sel baru
    const second = revealAround(grid, 10, 10, 0, 0, 2);
    expect(second.length).toBe(0);
  });

  test('getTileMapColor membedakan langit dan udara gua serta semua tile', () => {
    expect(getTileMapColor(TILE_AIR, 10, 40)).toBe(MAP_COLORS.sky);
    expect(getTileMapColor(TILE_AIR, 45, 40)).toBe(MAP_COLORS.caveAir);
    expect(getTileMapColor(0, 42, 40)).toBe(MAP_COLORS.dirt);
    expect(getTileMapColor(1, 40, 40)).toBe(MAP_COLORS.grass);
    expect(getTileMapColor(2, 60, 40)).toBe(MAP_COLORS.stone);
    expect(getTileMapColor(3, 60, 40)).toBe(MAP_COLORS.copperOre);
    expect(getTileMapColor(4, 39, 40)).toBe(MAP_COLORS.woodBlock);
    expect(getTileMapColor(5, 40, 40)).toBe(MAP_COLORS.farmland);
    expect(getTileMapColor(6, 36, 40)).toBe(MAP_COLORS.trunk);
    expect(getTileMapColor(7, 34, 40)).toBe(MAP_COLORS.leaves);
  });

  test('hexToRgb mengonversi warna hex dengan benar', () => {
    expect(hexToRgb('#58a8e8')).toEqual({ r: 88, g: 168, b: 232 });
    expect(hexToRgb('#1a1410')).toEqual({ r: 26, g: 20, b: 16 });
  });

  test('getMinimapLayout berada di pojok kanan atas dan tidak tumpang tindih HUD kiri', () => {
    const r = getMinimapLayout(640, 360, { width: 104, height: 68, marginX: 8, marginY: 8 });
    expect(r).toEqual({ x: 528, y: 8, w: 104, h: 68 });
    expect(r.x).toBeGreaterThan(200);
    expect(r.y + r.h).toBeLessThan(300);
  });

  test('getMinimapCrop memusatkan dan menjepit di tepi dunia', () => {
    expect(getMinimapCrop(100, 50, 256, 128, 52, 34)).toEqual({ x: 74, y: 33, w: 52, h: 34 });
    expect(getMinimapCrop(0, 0, 256, 128, 52, 34)).toEqual({ x: 0, y: 0, w: 52, h: 34 });
    expect(getMinimapCrop(255, 127, 256, 128, 52, 34)).toEqual({ x: 204, y: 94, w: 52, h: 34 });
  });

  test('clampZoom, zoomAroundPoint, dan panMap menjaga batas dunia dan jangkar kursor', () => {
    const vp = getBigMapLayout(640, 360, 48, 36).viewport;
    expect(clampZoom(0.2, 1, 8)).toBe(1);
    expect(clampZoom(20, 1, 8)).toBe(8);

    const state = { zoom: 4, centerX: 128, centerY: 64 };
    const pointerX = vp.x + vp.w / 2 + 40;
    const pointerY = vp.y + vp.h / 2 - 20;
    const before = screenToWorldTile(pointerX, pointerY, state, vp);
    const zoomed = zoomAroundPoint(state, 1.5, pointerX, pointerY, vp, 256, 128, 1, 8);
    expect(zoomed.zoom).toBe(6);
    const after = screenToWorldTile(pointerX, pointerY, zoomed, vp);
    expect(Math.abs(after.col - before.col)).toBeLessThan(0.01);
    expect(Math.abs(after.row - before.row)).toBeLessThan(0.01);

    const panned = panMap(zoomed, 30, -15, vp, 256, 128);
    expect(panned.centerX).toBeLessThan(zoomed.centerX);
    expect(panned.centerY).toBeGreaterThan(zoomed.centerY);

    const clamped = clampMapCenter(-50, 500, 4, vp.w, vp.h, 256, 128);
    expect(clamped.centerX).toBeGreaterThanOrEqual(0);
    expect(clamped.centerY).toBeLessThanOrEqual(128);
  });

  test('konversi koordinat bolak-balik peta besar dan minimap akurat', () => {
    const vp = { x: 56, y: 58, w: 528, h: 248 };
    const state = { zoom: 2, centerX: 128, centerY: 64 };
    const s = worldTileToScreen(140, 70, state, vp);
    const back = screenToWorldTile(s.x, s.y, state, vp);
    expect(back.col).toBeCloseTo(140, 5);
    expect(back.row).toBeCloseTo(70, 5);

    const ms = tileToMinimapScreen(10, 10, { x: 0, y: 0, w: 52, h: 34 }, { x: 528, y: 8, w: 104, h: 68 });
    expect(ms.x).toBeCloseTo(528 + 10.5 * 2, 5);
    expect(ms.y).toBeCloseTo(8 + 10.5 * 2, 5);
  });

  test('posisi penanda player di minimap jatuh tepat di tile yang sama pada gambar terrain', () => {
    const rect = getMinimapLayout(640, 360, { width: 104, height: 68, marginX: 8, marginY: 8 });
    const worldW = 256;
    const worldH = 128;
    const viewW = 52;
    const viewH = 34;

    const samples = [
      { col: 128, row: 40, expectCentered: true },
      { col: 200, row: 60, expectCentered: true },
      { col: 0, row: 40, expectCentered: false },
      { col: 255, row: 40, expectCentered: false },
      { col: 128, row: 0, expectCentered: false },
      { col: 128, row: 127, expectCentered: false },
    ];

    for (const sample of samples) {
      const state = getMinimapState(sample.col, sample.row, rect, worldW, worldH, viewW, viewH);
      const tf = getMapImageTransform(state, rect, worldW, worldH);
      const marker = worldTileToScreen(sample.col + 0.5, sample.row + 0.5, state, rect);

      // Posisi tile pada gambar terrain (origin tengah)
      const imgLeft = tf.x - tf.w / 2;
      const imgTop = tf.y - tf.h / 2;
      const terrainTileX = imgLeft + (sample.col + 0.5) * state.zoom;
      const terrainTileY = imgTop + (sample.row + 0.5) * state.zoom;

      expect(marker.x).toBeCloseTo(terrainTileX, 5);
      expect(marker.y).toBeCloseTo(terrainTileY, 5);

      if (sample.expectCentered) {
        expect(marker.x).toBeCloseTo(rect.x + rect.w / 2, 5);
        expect(marker.y).toBeCloseTo(rect.y + rect.h / 2, 5);
      }
      expect(marker.x).toBeGreaterThanOrEqual(rect.x);
      expect(marker.x).toBeLessThanOrEqual(rect.x + rect.w);
      expect(marker.y).toBeGreaterThanOrEqual(rect.y);
      expect(marker.y).toBeLessThanOrEqual(rect.y + rect.h);
    }
  });

  test('serializeExplored dan deserializeExplored bolak-balik identik', () => {
    const grid = createExploredGrid(8, 6);
    revealAround(grid, 8, 6, 3, 2, 1);
    const raw = serializeExplored(grid);
    const restored = deserializeExplored(raw, 8, 6);
    expect(Array.from(restored)).toEqual(Array.from(grid));
  });
});

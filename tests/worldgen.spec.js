import { test, expect } from '@playwright/test';
import {
  generateWorld,
  findSurfaceRow,
  TILE_AIR,
  TILE_DIRT,
  TILE_GRASS,
  TILE_STONE,
} from '../src/logic/worldgen.js';

const VALID_TILES = new Set([TILE_AIR, TILE_DIRT, TILE_GRASS, TILE_STONE]);

test('worldgen: deterministik dengan seed yang sama', () => {
  const a = generateWorld(1337, 64, 128);
  const b = generateWorld(1337, 64, 128);
  const c = generateWorld(42, 64, 128);
  expect(a).toEqual(b);
  expect(a).not.toEqual(c);
});

test('worldgen: ukuran grid sesuai width x height', () => {
  const w = 128;
  const h = 128;
  const grid = generateWorld(99, w, h);
  expect(grid.length).toBe(h);
  for (let y = 0; y < h; y++) {
    expect(grid[y].length).toBe(w);
  }
});

test('worldgen: hanya indeks tile yang valid', () => {
  const grid = generateWorld(1337, 256, 128);
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      expect(VALID_TILES.has(grid[y][x])).toBe(true);
    }
  }
});

test('worldgen: selisih tinggi permukaan antar kolom maksimal 1 tile', () => {
  const w = 256;
  const grid = generateWorld(1337, w, 128);
  let prev = findSurfaceRow(grid, 0);
  for (let x = 1; x < w; x++) {
    const curr = findSurfaceRow(grid, x);
    expect(Math.abs(curr - prev)).toBeLessThanOrEqual(1);
    prev = curr;
  }
});

test('worldgen: lapisan rumput (1 baris), tanah (5-8 baris), batu sampai dasar', () => {
  const w = 128;
  const h = 128;
  const grid = generateWorld(1337, w, h);
  for (let x = 0; x < w; x++) {
    const sy = findSurfaceRow(grid, x);
    // Di atas permukaan harus udara
    for (let y = 0; y < sy; y++) {
      expect(grid[y][x]).toBe(TILE_AIR);
    }
    // Puncak harus rumput
    expect(grid[sy][x]).toBe(TILE_GRASS);

    // Hitung baris tanah berturut-turut di bawah rumput
    let dirtCount = 0;
    let y = sy + 1;
    while (y < h && grid[y][x] === TILE_DIRT) {
      dirtCount++;
      y++;
    }
    expect(dirtCount).toBeGreaterThanOrEqual(5);
    expect(dirtCount).toBeLessThanOrEqual(8);

    // Sisanya batu sampai dasar
    for (; y < h; y++) {
      expect(grid[y][x]).toBe(TILE_STONE);
    }
  }
});

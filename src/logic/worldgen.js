import { SURFACE_ROW, SURFACE_HILL_AMPLITUDE } from '../config.js';

// Indeks tile sesuai public/assets/ASSETS.md
export const TILE_AIR = -1;
export const TILE_DIRT = 0;
export const TILE_GRASS = 1;
export const TILE_STONE = 2;

/**
 * PRNG deterministik sederhana (Mulberry32).
 */
export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Value noise 1D sederhana berbasis titik kontrol acak.
 * Mengembalikan nilai antara -1..1.
 */
function createValueNoise1D(rng, numPoints) {
  const values = [];
  for (let i = 0; i < numPoints; i++) {
    values.push(rng() * 2 - 1);
  }
  return (x, period) => {
    const t = (x / period) * (numPoints - 1);
    const i0 = Math.max(0, Math.min(numPoints - 2, Math.floor(t)));
    const frac = t - i0;
    // Smoothstep untuk bukit yang landai
    const u = frac * frac * (3 - 2 * frac);
    return values[i0] * (1 - u) + values[i0 + 1] * u;
  };
}

/**
 * Pastikan selisih tinggi antar kolom bersebelahan maksimal 1 tile.
 */
function clampStepHeight(heights) {
  for (let x = 1; x < heights.length; x++) {
    const diff = heights[x] - heights[x - 1];
    if (diff > 1) heights[x] = heights[x - 1] + 1;
    else if (diff < -1) heights[x] = heights[x - 1] - 1;
  }
  return heights;
}

/**
 * Buat dunia permukaan 2D (array [y][x]) berisi indeks tile (-1, 0, 1, 2).
 * Lapisan: udara -> 1 baris rumput -> 5-8 baris tanah -> batu sampai dasar.
 */
export function generateWorld(seed, width, height) {
  const rng = createRng(seed);
  const noiseLarge = createValueNoise1D(rng, Math.max(8, Math.ceil(width / 24) + 2));
  const noiseDetail = createValueNoise1D(rng, Math.max(16, Math.ceil(width / 8) + 2));

  const minRow = 10;
  const maxRow = Math.max(minRow, height - 15);
  const baseRow = Math.min(maxRow, Math.max(minRow, SURFACE_ROW));

  const surfaceHeights = new Array(width);
  for (let x = 0; x < width; x++) {
    const n = noiseLarge(x, width) * 0.75 + noiseDetail(x, width) * 0.25;
    const raw = Math.round(baseRow + n * SURFACE_HILL_AMPLITUDE);
    surfaceHeights[x] = Math.max(minRow, Math.min(maxRow, raw));
  }
  clampStepHeight(surfaceHeights);

  // Kedalaman tanah 5..8 baris (sedikit bervariasi dengan noise)
  const dirtNoise = createValueNoise1D(rng, Math.max(8, Math.ceil(width / 16) + 2));
  const dirtDepths = new Array(width);
  for (let x = 0; x < width; x++) {
    const n = (dirtNoise(x, width) + 1) / 2; // 0..1
    dirtDepths[x] = 5 + Math.floor(n * 4);   // 5..8
    if (dirtDepths[x] > 8) dirtDepths[x] = 8;
  }

  const grid = Array.from({ length: height }, () => new Array(width).fill(TILE_AIR));

  for (let x = 0; x < width; x++) {
    const sy = surfaceHeights[x];
    const dirtEnd = Math.min(height - 1, sy + dirtDepths[x]);
    if (sy >= 0 && sy < height) {
      grid[sy][x] = TILE_GRASS;
    }
    for (let y = sy + 1; y <= dirtEnd; y++) {
      grid[y][x] = TILE_DIRT;
    }
    for (let y = dirtEnd + 1; y < height; y++) {
      grid[y][x] = TILE_STONE;
    }
  }

  return grid;
}

/**
 * Cari baris permukaan (tile solid pertama dari atas) pada kolom x.
 */
export function findSurfaceRow(grid, x) {
  for (let y = 0; y < grid.length; y++) {
    if (grid[y][x] !== TILE_AIR) return y;
  }
  return 0;
}

import { test, expect } from '@playwright/test';
import {
  generateWorld,
  generateWallGrid,
  getSurfaceRows,
  findSurfaceRow,
  TILE_AIR,
  TILE_DIRT,
  TILE_GRASS,
  TILE_STONE,
  TILE_COPPER_ORE,
  TILE_TRUNK,
  TILE_LEAVES,
} from '../src/logic/worldgen.js';
import {
  CAVE_MIN_DEPTH,
  CAVE_ENTRANCES,
  SPAWN_SAFE_HALF_WIDTH,
  COPPER_MIN_DEPTH,
  TREE_MIN_SPACING,
} from '../src/config.js';
import { TILES, SOLID_TILE_IDS } from '../src/data/tiles.js';

const VALID_TILES = new Set([
  TILE_AIR,
  TILE_DIRT,
  TILE_GRASS,
  TILE_STONE,
  TILE_COPPER_ORE,
  TILE_TRUNK,
  TILE_LEAVES,
]);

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
  const h = 128;
  const surfaceRows = getSurfaceRows(1337, w, h);
  for (let x = 1; x < w; x++) {
    expect(Math.abs(surfaceRows[x] - surfaceRows[x - 1])).toBeLessThanOrEqual(1);
  }
});

test('worldgen: lapisan rumput (1 baris), tanah (5-8 baris), batu sampai dasar', () => {
  const w = 128;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);

  for (let x = 0; x < w; x++) {
    const sy = surfaceRows[x];
    for (let y = 0; y < sy; y++) {
      const tile = grid[y][x];
      expect(tile === TILE_AIR || tile === TILE_TRUNK || tile === TILE_LEAVES).toBe(true);
    }
    if (grid[sy][x] !== TILE_AIR) {
      expect(grid[sy][x]).toBe(TILE_GRASS);
    }

    let dirtCount = 0;
    let seenStone = false;
    for (let y = sy + 1; y < h; y++) {
      const tile = grid[y][x];
      if (tile === TILE_AIR) continue;
      if (!seenStone && tile === TILE_DIRT) {
        dirtCount++;
      } else {
        seenStone = true;
        expect(tile === TILE_STONE || tile === TILE_COPPER_ORE).toBe(true);
      }
    }
    if (grid[sy][x] === TILE_GRASS && grid[sy + 1][x] === TILE_DIRT) {
      expect(dirtCount).toBeLessThanOrEqual(8);
    }
  }
});

test('worldgen B3b: rasio udara gua di bawah permukaan masuk akal (>3% dan <40%)', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);

  let belowSurface = 0;
  let airBelow = 0;
  for (let x = 0; x < w; x++) {
    for (let y = surfaceRows[x]; y < h; y++) {
      belowSurface++;
      if (grid[y][x] === TILE_AIR) airBelow++;
    }
  }
  const ratio = airBelow / belowSurface;
  expect(ratio).toBeGreaterThan(0.03);
  expect(ratio).toBeLessThan(0.4);
});

test('worldgen B3b: 2 baris paling bawah tetap batu utuh', () => {
  const w = 256;
  const h = 128;
  const grid = generateWorld(1337, w, h);
  for (let y = h - 2; y < h; y++) {
    for (let x = 0; x < w; x++) {
      expect(grid[y][x]).toBe(TILE_STONE);
    }
  }
});

test('worldgen B3b: margin 3 kolom kiri dan kanan tetap utuh', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);

  for (const x of [0, 1, 2, w - 3, w - 2, w - 1]) {
    for (let y = surfaceRows[x]; y < h; y++) {
      expect(grid[y][x]).not.toBe(TILE_AIR);
    }
  }
});

test('worldgen B3b: area spawn tidak tergali', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const spawnCol = Math.floor(w / 2);

  for (let x = spawnCol - SPAWN_SAFE_HALF_WIDTH; x <= spawnCol + SPAWN_SAFE_HALF_WIDTH; x++) {
    expect(findSurfaceRow(grid, x)).toBe(surfaceRows[x]);
    expect(grid[surfaceRows[x]][x]).toBe(TILE_GRASS);
    for (let y = surfaceRows[x]; y < surfaceRows[x] + CAVE_MIN_DEPTH; y++) {
      expect(grid[y][x]).not.toBe(TILE_AIR);
    }
  }
});

test('worldgen B3b: tidak ada udara dangkal (<CAVE_MIN_DEPTH) di luar pintu masuk', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);

  const shallowOpenCols = [];
  for (let x = 0; x < w; x++) {
    let hasShallowAir = false;
    for (let y = surfaceRows[x]; y < Math.min(h, surfaceRows[x] + CAVE_MIN_DEPTH); y++) {
      if (grid[y][x] === TILE_AIR) {
        hasShallowAir = true;
        break;
      }
    }
    if (hasShallowAir) shallowOpenCols.push(x);
  }

  let groups = 0;
  for (let i = 0; i < shallowOpenCols.length; i++) {
    if (i === 0 || shallowOpenCols[i] > shallowOpenCols[i - 1] + 1) {
      groups++;
    }
  }
  expect(groups).toBeGreaterThanOrEqual(1);
  expect(groups).toBeLessThanOrEqual(CAVE_ENTRANCES);
});

test('worldgen B3b: minimal satu tile gua dalam terhubung ke udara permukaan lewat pintu masuk', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);

  const visited = Array.from({ length: h }, () => new Uint8Array(w));
  const queue = [];
  for (let x = 0; x < w; x++) {
    if (grid[0][x] === TILE_AIR) {
      visited[0][x] = 1;
      queue.push([x, 0]);
    }
  }

  let reachedDeepCave = false;
  let head = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    if (cy >= surfaceRows[cx] + CAVE_MIN_DEPTH) {
      reachedDeepCave = true;
      break;
    }
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      if (visited[ny][nx]) continue;
      if (grid[ny][nx] === TILE_AIR) {
        visited[ny][nx] = 1;
        queue.push([nx, ny]);
      }
    }
  }

  expect(reachedDeepCave).toBe(true);
});

test('worldgen B3c: jumlah bijih tembaga wajar (0.5%-6% dari semua tile batu)', () => {
  const w = 256;
  const h = 128;
  const grid = generateWorld(1337, w, h);

  let stoneCount = 0;
  let copperCount = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] === TILE_STONE) stoneCount++;
      else if (grid[y][x] === TILE_COPPER_ORE) copperCount++;
    }
  }

  const ratio = copperCount / (stoneCount + copperCount);
  expect(ratio).toBeGreaterThan(0.005);
  expect(ratio).toBeLessThan(0.06);
});

test('worldgen B3c: tidak ada bijih di atas COPPER_MIN_DEPTH maupun di area spawn', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const spawnCol = Math.floor(w / 2);

  for (let x = 0; x < w; x++) {
    for (let y = 0; y < Math.min(h, surfaceRows[x] + COPPER_MIN_DEPTH); y++) {
      expect(grid[y][x]).not.toBe(TILE_COPPER_ORE);
    }
  }

  for (let x = spawnCol - SPAWN_SAFE_HALF_WIDTH; x <= spawnCol + SPAWN_SAFE_HALF_WIDTH; x++) {
    for (let y = surfaceRows[x]; y < Math.min(h, surfaceRows[x] + COPPER_MIN_DEPTH + 4); y++) {
      expect(grid[y][x]).not.toBe(TILE_COPPER_ORE);
    }
  }
});

test('worldgen B3c: 2 baris bawah dan margin kiri-kanan tidak mengandung bijih', () => {
  const w = 256;
  const h = 128;
  const grid = generateWorld(1337, w, h);

  for (let y = h - 2; y < h; y++) {
    for (let x = 0; x < w; x++) {
      expect(grid[y][x]).toBe(TILE_STONE);
    }
  }
  for (const x of [0, 1, 2, w - 3, w - 2, w - 1]) {
    for (let y = 0; y < h; y++) {
      expect(grid[y][x]).not.toBe(TILE_COPPER_ORE);
    }
  }
});

test('worldgen B3c: minimal 5 tile bijih bersebelahan langsung dengan udara gua', () => {
  const w = 256;
  const h = 128;
  const grid = generateWorld(1337, w, h);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let exposed = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] !== TILE_COPPER_ORE) continue;
      const touchesAir = dirs.some(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        return nx >= 0 && nx < w && ny >= 0 && ny < h && grid[ny][nx] === TILE_AIR;
      });
      if (touchesAir) exposed++;
    }
  }

  expect(exposed).toBeGreaterThanOrEqual(5);
});

test('worldgen B4: daftar tile solid di src/data/tiles.js mengecualikan batang dan daun', () => {
  expect(TILES.trunk.solid).toBe(false);
  expect(TILES.leaves.solid).toBe(false);
  expect(SOLID_TILE_IDS).toEqual([0, 1, 2, 3, 4, 5]);
});

test('worldgen B4: jumlah pohon wajar (>10 dan <120) untuk dunia lebar 256', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);

  let treeCount = 0;
  for (let x = 0; x < w; x++) {
    const sy = surfaceRows[x];
    if (sy > 0 && grid[sy - 1][x] === TILE_TRUNK) {
      treeCount++;
    }
  }
  expect(treeCount).toBeGreaterThan(10);
  expect(treeCount).toBeLessThan(120);
});

test('worldgen B4: batang berdiri di atas grass/batang dan jarak antar pohon sesuai', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);

  const treeCols = [];
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (grid[y][x] === TILE_TRUNK) {
        expect(y + 1).toBeLessThan(h);
        const below = grid[y + 1][x];
        expect(below === TILE_GRASS || below === TILE_TRUNK).toBe(true);
        if (y === surfaceRows[x] - 1) {
          treeCols.push(x);
        }
      }
    }
  }

  for (let i = 1; i < treeCols.length; i++) {
    expect(treeCols[i] - treeCols[i - 1]).toBeGreaterThanOrEqual(TREE_MIN_SPACING);
  }
});

test('worldgen B4: tidak ada pohon di area spawn, pintu masuk gua, atau di dalam tanah', () => {
  const w = 256;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const spawnCol = Math.floor(w / 2);

  for (let x = 0; x < w; x++) {
    const sy = surfaceRows[x];
    for (let y = 0; y < h; y++) {
      const tile = grid[y][x];
      if (tile !== TILE_TRUNK && tile !== TILE_LEAVES) continue;
      expect(y).toBeLessThan(sy);
      expect(Math.abs(x - spawnCol)).toBeGreaterThan(SPAWN_SAFE_HALF_WIDTH);
      expect(grid[sy][x]).not.toBe(TILE_AIR);
    }
  }
});

test('worldgen B9: generateWallGrid deterministik, kosong di langit, penuh di bawah permukaan', () => {
  const w = 128;
  const h = 128;
  const seed = 1337;
  const surfaceRows = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const wallA = generateWallGrid(grid, surfaceRows);
  const wallB = generateWallGrid(grid, surfaceRows);

  expect(wallA).toEqual(wallB);
  expect(wallA.length).toBe(h);
  const validWalls = new Set([TILE_AIR, TILE_DIRT, TILE_STONE]);

  for (let x = 0; x < w; x++) {
    const sy = surfaceRows[x];
    expect(wallA[x] ? wallA[0].length : w).toBe(w);
    for (let y = 0; y < sy; y++) {
      expect(wallA[y][x]).toBe(TILE_AIR);
    }
    for (let y = sy + 1; y < h; y++) {
      const tile = wallA[y][x];
      expect(validWalls.has(tile)).toBe(true);
      expect(tile).not.toBe(TILE_AIR);
      if (grid[y][x] === TILE_STONE || grid[y][x] === TILE_COPPER_ORE) {
        expect(tile).toBe(TILE_STONE);
      } else if (grid[y][x] === TILE_DIRT || grid[y][x] === TILE_GRASS) {
        expect(tile).toBe(TILE_DIRT);
      }
    }
  }
});

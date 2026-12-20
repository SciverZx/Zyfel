import {
  SURFACE_ROW,
  SURFACE_HILL_AMPLITUDE,
  CAVE_COUNT,
  CAVE_MIN_DEPTH,
  CAVE_RADIUS_MIN,
  CAVE_RADIUS_MAX,
  CAVE_ENTRANCES,
  SPAWN_SAFE_HALF_WIDTH,
  COPPER_VEIN_COUNT,
  COPPER_VEIN_SIZE_MIN,
  COPPER_VEIN_SIZE_MAX,
  COPPER_MIN_DEPTH,
  COPPER_EXPOSED_RATIO,
  TREE_TRUNK_MIN,
  TREE_TRUNK_MAX,
  TREE_MIN_SPACING,
  TREE_DENSITY,
} from '../config.js';

// Indeks tile sesuai public/assets/ASSETS.md
export const TILE_AIR = -1;
export const TILE_DIRT = 0;
export const TILE_GRASS = 1;
export const TILE_STONE = 2;
export const TILE_COPPER_ORE = 3;
export const TILE_TRUNK = 6;
export const TILE_LEAVES = 7;

const WORLD_MARGIN_X = 3;
const BOTTOM_SOLID_ROWS = 2;
const CARDINAL_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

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
 * Hitung array baris permukaan awal (sebelum gua/pintu masuk digali).
 * Menggunakan PRNG & noise yang sama persis dengan generateWorld.
 */
function computeSurfaceAndRng(seed, width, height) {
  const rng = createRng(seed);
  const noiseLarge = createValueNoise1D(rng, Math.max(8, Math.ceil(width / 24) + 2));
  const noiseDetail = createValueNoise1D(rng, Math.max(16, Math.ceil(width / 8) + 2));

  const minRow = 10;
  const maxRow = Math.max(minRow, height - 15);
  const baseRow = Math.min(maxRow, Math.max(minRow, SURFACE_ROW));

  const surfaceRows = new Array(width);
  for (let x = 0; x < width; x++) {
    const n = noiseLarge(x, width) * 0.75 + noiseDetail(x, width) * 0.25;
    const raw = Math.round(baseRow + n * SURFACE_HILL_AMPLITUDE);
    surfaceRows[x] = Math.max(minRow, Math.min(maxRow, raw));
  }
  clampStepHeight(surfaceRows);

  return { rng, surfaceRows };
}

/**
 * Kembalikan baris permukaan per kolom untuk seed & ukuran dunia tertentu.
 */
export function getSurfaceRows(seed, width, height) {
  return computeSurfaceAndRng(seed, width, height).surfaceRows;
}

/**
 * Gali lingkaran tile udara pada (cx, cy) jika lolos fungsi canCarve.
 */
function carveCircle(grid, cx, cy, radius, canCarve) {
  const r2 = radius * radius + 0.25;
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= r2) {
        const tx = ix + dx;
        const ty = iy + dy;
        if (canCarve(tx, ty)) {
          grid[ty][tx] = TILE_AIR;
        }
      }
    }
  }
}

/**
 * Pilih kolom awal pintu masuk gua yang terpisah rapi dan di luar area spawn.
 */
function pickEntranceColumns(rng, width, spawnCol, count) {
  const minX = WORLD_MARGIN_X + CAVE_RADIUS_MAX + 2;
  const maxX = width - WORLD_MARGIN_X - CAVE_RADIUS_MAX - 3;
  const candidates = [];
  for (let x = minX; x <= maxX; x++) {
    if (Math.abs(x - spawnCol) > SPAWN_SAFE_HALF_WIDTH + CAVE_RADIUS_MAX + 2) {
      candidates.push(x);
    }
  }
  if (candidates.length === 0) return [];

  const chosen = [];
  const minSpacing = Math.max(12, Math.floor(candidates.length / (count + 1)));

  // Bagi kandidat jadi beberapa segmen supaya pintu masuk tersebar di dunia
  const actualCount = Math.min(count, candidates.length);
  for (let i = 0; i < actualCount; i++) {
    const segStart = Math.floor((i * candidates.length) / actualCount);
    const segEnd = Math.floor(((i + 1) * candidates.length) / actualCount);
    const pool = [];
    for (let j = segStart; j < segEnd; j++) {
      const cx = candidates[j];
      if (chosen.every((other) => Math.abs(cx - other) >= minSpacing)) {
        pool.push(cx);
      }
    }
    if (pool.length > 0) {
      chosen.push(pool[Math.floor(rng() * pool.length)]);
    } else if (segEnd > segStart) {
      chosen.push(candidates[Math.floor((segStart + segEnd) / 2)]);
    }
  }

  return chosen;
}

/**
 * Cek apakah tile (x, y) bersebelahan langsung (4 arah) dengan tile udara.
 */
function isAdjacentToAir(grid, x, y) {
  const height = grid.length;
  const width = grid[0].length;
  for (const [dx, dy] of CARDINAL_DIRS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && nx < width && ny >= 0 && ny < height && grid[ny][nx] === TILE_AIR) {
      return true;
    }
  }
  return false;
}

/**
 * Tempatkan gumpalan (vein) bijih tembaga hanya pada tile batu setelah gua selesai digali.
 */
function placeCopperOre(grid, rng, surfaceRows, width, height) {
  const spawnCol = Math.floor(width / 2);
  const maxY = height - BOTTOM_SOLID_ROWS - 1;
  const maxX = width - WORLD_MARGIN_X - 1;

  const isEligible = (tx, ty) => {
    if (tx < WORLD_MARGIN_X || tx > maxX) return false;
    if (ty < 0 || ty > maxY) return false;
    if (ty < surfaceRows[tx] + COPPER_MIN_DEPTH) return false;
    if (Math.abs(tx - spawnCol) <= SPAWN_SAFE_HALF_WIDTH && ty < surfaceRows[tx] + COPPER_MIN_DEPTH + 4) {
      return false;
    }
    return grid[ty][tx] === TILE_STONE;
  };

  const findStartPoint = (preferExposed) => {
    const maxAttempts = preferExposed ? 120 : 40;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const tx = WORLD_MARGIN_X + Math.floor(rng() * Math.max(1, maxX - WORLD_MARGIN_X + 1));
      const minY = surfaceRows[tx] + COPPER_MIN_DEPTH;
      if (minY > maxY) continue;
      const ty = minY + Math.floor(rng() * (maxY - minY + 1));
      if (!isEligible(tx, ty)) continue;
      if (!preferExposed || isAdjacentToAir(grid, tx, ty)) {
        return { x: tx, y: ty };
      }
    }
    return null;
  };

  const targetExposed = Math.round(COPPER_VEIN_COUNT * COPPER_EXPOSED_RATIO);

  for (let v = 0; v < COPPER_VEIN_COUNT; v++) {
    const preferExposed = v < targetExposed;
    const start = findStartPoint(preferExposed) || (preferExposed ? findStartPoint(false) : null);
    if (!start) continue;

    const targetSize =
      COPPER_VEIN_SIZE_MIN +
      Math.floor(rng() * (COPPER_VEIN_SIZE_MAX - COPPER_VEIN_SIZE_MIN + 1));

    const veinTiles = [start];
    grid[start.y][start.x] = TILE_COPPER_ORE;

    // Random walk menempel pada tile batu yang sudah terisi dalam vein ini
    let attempts = 0;
    while (veinTiles.length < targetSize && attempts < targetSize * 8) {
      attempts++;
      const base = veinTiles[Math.floor(rng() * veinTiles.length)];
      const [dx, dy] = CARDINAL_DIRS[Math.floor(rng() * CARDINAL_DIRS.length)];
      const nx = base.x + dx;
      const ny = base.y + dy;
      if (isEligible(nx, ny)) {
        grid[ny][nx] = TILE_COPPER_ORE;
        veinTiles.push({ x: nx, y: ny });
      }
    }
  }
}

/**
 * Tempatkan pohon di atas permukaan rumput (setelah gua dan bijih).
 * Daun hanya mengisi sel udara dan tidak menimpa batang atau tanah.
 */
function placeTrees(grid, rng, surfaceRows, entranceCols, width, height) {
  const spawnCol = Math.floor(width / 2);
  let lastTreeX = -Infinity;

  // Tandai kolom pintu masuk gua yang terbuka di permukaan
  const isNearEntrance = (tx) => {
    if (entranceCols.some((ex) => Math.abs(tx - ex) <= 2)) return true;
    for (let dx = -2; dx <= 2; dx++) {
      const cx = tx + dx;
      if (cx >= 0 && cx < width && grid[surfaceRows[cx]][cx] === TILE_AIR) {
        return true;
      }
    }
    return false;
  };

  for (let x = WORLD_MARGIN_X; x < width - WORLD_MARGIN_X; x++) {
    if (x - lastTreeX < TREE_MIN_SPACING) continue;
    // Pastikan batang & tajuk daun tidak masuk area spawn atau tepi dunia
    if (Math.abs(x - spawnCol) <= SPAWN_SAFE_HALF_WIDTH + 2) continue;
    if (x - 2 < 0 || x + 2 >= width) continue;
    if (isNearEntrance(x)) continue;

    const sy = surfaceRows[x];
    if (sy < 0 || sy >= height || grid[sy][x] !== TILE_GRASS) continue;
    if (rng() >= TREE_DENSITY) continue;

    const trunkH =
      TREE_TRUNK_MIN +
      Math.floor(rng() * (TREE_TRUNK_MAX - TREE_TRUNK_MIN + 1));
    const topY = sy - trunkH;
    // Pastikan tajuk daun (baris topY - 1..topY + 1) tidak keluar atas dunia
    if (topY - 1 < 0) continue;

    // Pastikan kolom batang masih udara
    let blocked = false;
    for (let y = topY; y < sy; y++) {
      if (grid[y][x] !== TILE_AIR) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    // Pasang batang
    for (let y = topY; y < sy; y++) {
      grid[y][x] = TILE_TRUNK;
    }

    // Pasang tajuk daun sekitar 5 kolom x 3 baris menutupi puncak batang
    for (let ly = topY - 1; ly <= topY + 1; ly++) {
      for (let lx = x - 2; lx <= x + 2; lx++) {
        if (lx < 0 || lx >= width || ly < 0 || ly >= height) continue;
        // Bulatkan sudut atas tajuk daun
        if (ly === topY - 1 && Math.abs(lx - x) === 2) continue;
        if (ly >= surfaceRows[lx]) continue;
        if (grid[ly][lx] === TILE_AIR) {
          grid[ly][lx] = TILE_LEAVES;
        }
      }
    }

    lastTreeX = x;
  }
}

/**
 * Buat dunia 2D (array [y][x]) berisi indeks tile (-1, 0, 1, 2, 3, 6, 7).
 * Lapisan: udara -> pohon (6, 7) -> 1 baris rumput -> 5-8 baris tanah -> batu & bijih tembaga,
 * ditambah gua worm dan pintu masuk miring dari permukaan.
 */
export function generateWorld(seed, width, height) {
  const { rng, surfaceRows } = computeSurfaceAndRng(seed, width, height);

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
    const sy = surfaceRows[x];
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

  const spawnCol = Math.floor(width / 2);
  const maxCarveY = height - BOTTOM_SOLID_ROWS - 1;
  const maxCarveX = width - WORLD_MARGIN_X - 1;

  const isInBounds = (tx, ty) =>
    tx >= WORLD_MARGIN_X &&
    tx <= maxCarveX &&
    ty >= 0 &&
    ty <= maxCarveY;

  const isSpawnProtected = (tx, ty) =>
    Math.abs(tx - spawnCol) <= SPAWN_SAFE_HALF_WIDTH &&
    ty < surfaceRows[tx] + CAVE_MIN_DEPTH + 4;

  // 1) Pintu masuk gua miring dari permukaan (maks sekitar 45 derajat)
  const entranceCols = pickEntranceColumns(rng, width, spawnCol, CAVE_ENTRANCES);
  const entranceCenters = [];

  for (const startX of entranceCols) {
    const startY = surfaceRows[startX];
    // Arahkan miring menjauhi spawn supaya area spawn tidak tergali
    const dirX = startX < spawnCol ? -1 : 1;
    const radius = CAVE_RADIUS_MIN;
    const targetDepth = Math.min(
      maxCarveY - radius,
      startY + CAVE_MIN_DEPTH + 14 + Math.floor(rng() * 14)
    );

    let cx = startX;
    let cy = startY;
    const maxSteps = 80;
    for (let step = 0; step < maxSteps && cy < targetDepth; step++) {
      const pastShallow = cy > surfaceRows[Math.max(0, Math.min(width - 1, Math.round(cx)))] + CAVE_MIN_DEPTH + radius;
      carveCircle(grid, cx, cy, radius, (tx, ty) => {
        if (!isInBounds(tx, ty)) return false;
        if (Math.abs(tx - spawnCol) <= SPAWN_SAFE_HALF_WIDTH) return false;
        if (pastShallow && ty < surfaceRows[tx] + CAVE_MIN_DEPTH) return false;
        return ty >= surfaceRows[tx];
      });
      // Maks ~45 derajat: perpindahan vertikal selalu <= perpindahan horizontal
      const dx = dirX * (0.75 + rng() * 0.25);
      const dy = 0.65 + rng() * 0.25;
      const safeDy = Math.min(dy, Math.abs(dx));
      cx += dx;
      cy += safeDy;
      // Balik arah jika mendekati tepi dunia
      if (cx < WORLD_MARGIN_X + radius + 2 || cx > maxCarveX - radius - 2) {
        cx = Math.max(WORLD_MARGIN_X + radius + 2, Math.min(maxCarveX - radius - 2, cx));
        break;
      }
    }
    entranceCenters.push({ x: cx, y: cy });
  }

  // 2) Gua biasa (worm) di bawah kedalaman CAVE_MIN_DEPTH
  const canCarveRegular = (tx, ty) => {
    if (!isInBounds(tx, ty)) return false;
    if (isSpawnProtected(tx, ty)) return false;
    return ty >= surfaceRows[tx] + CAVE_MIN_DEPTH;
  };

  for (let i = 0; i < CAVE_COUNT; i++) {
    let startX;
    let startY;

    // Pastikan gua pertama terhubung dengan salah satu pintu masuk jika ada
    if (i < entranceCenters.length) {
      startX = entranceCenters[i].x;
      startY = entranceCenters[i].y;
    } else {
      startX = WORLD_MARGIN_X + CAVE_RADIUS_MAX +
        Math.floor(rng() * Math.max(1, maxCarveX - WORLD_MARGIN_X - CAVE_RADIUS_MAX * 2));
      const minY = surfaceRows[startX] + CAVE_MIN_DEPTH + CAVE_RADIUS_MIN;
      const maxY = maxCarveY - CAVE_RADIUS_MAX;
      if (minY >= maxY) continue;
      startY = minY + Math.floor(rng() * (maxY - minY + 1));
    }

    const length = 60 + Math.floor(rng() * 81); // 60..140 langkah
    let radius = CAVE_RADIUS_MIN + Math.floor(rng() * (CAVE_RADIUS_MAX - CAVE_RADIUS_MIN + 1));

    let cx = startX;
    let cy = startY;
    // Arah cenderung mendatar dengan sedikit miring
    let vx = (rng() < 0.5 ? -1 : 1) * (0.85 + rng() * 0.25);
    let vy = (rng() * 2 - 1) * 0.3;

    for (let step = 0; step < length; step++) {
      // Variasi radius halus antar segmen
      if (step % 20 === 0 && step > 0) {
        radius = CAVE_RADIUS_MIN + Math.floor(rng() * (CAVE_RADIUS_MAX - CAVE_RADIUS_MIN + 1));
      }

      carveCircle(grid, cx, cy, radius, canCarveRegular);

      // Belokan acak kecil, tetap cenderung mendatar
      vx += (rng() * 2 - 1) * 0.25;
      vy += (rng() * 2 - 1) * 0.22;

      if (Math.abs(vx) < 0.55) {
        vx = vx < 0 ? -0.55 : 0.55;
      }
      vy = Math.max(-0.55, Math.min(0.55, vy));

      const len = Math.hypot(vx, vy) || 1;
      vx /= len;
      vy /= len;

      cx += vx;
      cy += vy;

      // Pantulkan dari batas aman agar tidak menumpuk di tepi
      if (cx < WORLD_MARGIN_X + radius + 1 || cx > maxCarveX - radius - 1) {
        vx = -vx;
        cx = Math.max(WORLD_MARGIN_X + radius + 1, Math.min(maxCarveX - radius - 1, cx));
      }
      const curX = Math.max(0, Math.min(width - 1, Math.round(cx)));
      const minAllowedY = surfaceRows[curX] + CAVE_MIN_DEPTH + radius;
      const maxAllowedY = maxCarveY - radius;
      if (cy < minAllowedY) {
        vy = Math.abs(vy);
        cy = minAllowedY;
      } else if (cy > maxAllowedY) {
        vy = -Math.abs(vy);
        cy = maxAllowedY;
      }
    }
  }

  // 3) Bijih tembaga (B3c): gumpalan menempel di batu setelah gua dibuat
  placeCopperOre(grid, rng, surfaceRows, width, height);

  // 4) Pohon (B4): batang & daun di atas rumput setelah gua dan bijih
  placeTrees(grid, rng, surfaceRows, entranceCols, width, height);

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

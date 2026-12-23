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
  WALL_DIRT_DEPTH,
  COAL_VEIN_COUNT,
  COAL_VEIN_SIZE_MIN,
  COAL_VEIN_SIZE_MAX,
  COAL_MIN_DEPTH,
  COAL_MAX_DEPTH,
  COAL_EXPOSED_RATIO,
  TIN_VEIN_COUNT,
  TIN_VEIN_SIZE_MIN,
  TIN_VEIN_SIZE_MAX,
  TIN_MIN_DEPTH,
  TIN_MAX_DEPTH,
  TIN_EXPOSED_RATIO,
  IRON_VEIN_COUNT,
  IRON_VEIN_SIZE_MIN,
  IRON_VEIN_SIZE_MAX,
  IRON_MIN_DEPTH,
  IRON_MAX_DEPTH,
  IRON_EXPOSED_RATIO,
  SULFUR_VEIN_COUNT,
  SULFUR_VEIN_SIZE_MIN,
  SULFUR_VEIN_SIZE_MAX,
  SULFUR_MIN_DEPTH,
  SULFUR_MAX_DEPTH,
  SULFUR_EXPOSED_RATIO,
  QUARTZ_VEIN_COUNT,
  QUARTZ_VEIN_SIZE_MIN,
  QUARTZ_VEIN_SIZE_MAX,
  QUARTZ_MIN_DEPTH,
  QUARTZ_MAX_DEPTH,
  QUARTZ_EXPOSED_RATIO,
  SILVER_VEIN_COUNT,
  SILVER_VEIN_SIZE_MIN,
  SILVER_VEIN_SIZE_MAX,
  SILVER_MIN_DEPTH,
  SILVER_MAX_DEPTH,
  SILVER_EXPOSED_RATIO,
  GOLD_VEIN_COUNT,
  GOLD_VEIN_SIZE_MIN,
  GOLD_VEIN_SIZE_MAX,
  GOLD_MIN_DEPTH,
  GOLD_MAX_DEPTH,
  GOLD_EXPOSED_RATIO,
  LAPIS_VEIN_COUNT,
  LAPIS_VEIN_SIZE_MIN,
  LAPIS_VEIN_SIZE_MAX,
  LAPIS_MIN_DEPTH,
  LAPIS_MAX_DEPTH,
  LAPIS_EXPOSED_RATIO,
  RUBY_VEIN_COUNT,
  RUBY_VEIN_SIZE_MIN,
  RUBY_VEIN_SIZE_MAX,
  RUBY_MIN_DEPTH,
  RUBY_MAX_DEPTH,
  RUBY_EXPOSED_RATIO,
  DIAMOND_VEIN_COUNT,
  DIAMOND_VEIN_SIZE_MIN,
  DIAMOND_VEIN_SIZE_MAX,
  DIAMOND_MIN_DEPTH,
  DIAMOND_MAX_DEPTH,
  DIAMOND_EXPOSED_RATIO,
  TITANIUM_VEIN_COUNT,
  TITANIUM_VEIN_SIZE_MIN,
  TITANIUM_VEIN_SIZE_MAX,
  TITANIUM_MIN_DEPTH,
  TITANIUM_MAX_DEPTH,
  TITANIUM_EXPOSED_RATIO,
} from '../config.js';

export const TILE_AIR = -1;
export const TILE_DIRT = 0;
export const TILE_GRASS = 1;
export const TILE_STONE = 2;
export const TILE_COPPER_ORE = 3;
export const TILE_TRUNK = 6;
export const TILE_LEAVES = 7;
export const TILE_COAL_ORE = 15;
export const TILE_TIN_ORE = 16;
export const TILE_IRON_ORE = 17;
export const TILE_SULFUR_ORE = 18;
export const TILE_QUARTZ_ORE = 19;
export const TILE_SILVER_ORE = 20;
export const TILE_GOLD_ORE = 21;
export const TILE_LAPIS_ORE = 22;
export const TILE_RUBY_ORE = 23;
export const TILE_DIAMOND_ORE = 24;
export const TILE_TITANIUM_ORE = 25;

const COAL_SEED_SALT = 0x51a7c0a1;
const TIN_SEED_SALT = 0x7147e001;
const IRON_SEED_SALT = 0x1204b002;
const SULFUR_SEED_SALT = 0x501f0203;
const QUARTZ_SEED_SALT = 0x90a27004;
const SILVER_SEED_SALT = 0x5110e005;
const GOLD_SEED_SALT = 0x601d0006;
const LAPIS_SEED_SALT = 0x1a915007;
const RUBY_SEED_SALT = 0x20b90008;
const DIAMOND_SEED_SALT = 0xd1a30009;
const TITANIUM_SEED_SALT = 0x717a000a;

const WORLD_MARGIN_X = 3;
const BOTTOM_SOLID_ROWS = 2;
const CARDINAL_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createValueNoise1D(rng, numPoints) {
  const values = [];
  for (let i = 0; i < numPoints; i++) {
    values.push(rng() * 2 - 1);
  }
  return (x, period) => {
    const t = (x / period) * (numPoints - 1);
    const i0 = Math.max(0, Math.min(numPoints - 2, Math.floor(t)));
    const frac = t - i0;
    const u = frac * frac * (3 - 2 * frac);
    return values[i0] * (1 - u) + values[i0 + 1] * u;
  };
}

function clampStepHeight(heights) {
  for (let x = 1; x < heights.length; x++) {
    const diff = heights[x] - heights[x - 1];
    if (diff > 1) heights[x] = heights[x - 1] + 1;
    else if (diff < -1) heights[x] = heights[x - 1] - 1;
  }
  return heights;
}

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

export function getSurfaceRows(seed, width, height) {
  return computeSurfaceAndRng(seed, width, height).surfaceRows;
}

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

function placeCoalOre(grid, rng, surfaceRows, width, height) {
  const spawnCol = Math.floor(width / 2);
  const maxY = height - BOTTOM_SOLID_ROWS - 1;
  const maxX = width - WORLD_MARGIN_X - 1;

  const isEligible = (tx, ty) => {
    if (tx < WORLD_MARGIN_X || tx > maxX) return false;
    if (ty < 0 || ty > maxY) return false;
    const dy = ty - surfaceRows[tx];
    if (dy < COAL_MIN_DEPTH || dy > COAL_MAX_DEPTH) return false;
    if (Math.abs(tx - spawnCol) <= SPAWN_SAFE_HALF_WIDTH && dy < COAL_MIN_DEPTH + 4) {
      return false;
    }
    return grid[ty][tx] === TILE_STONE;
  };

  const findStartPoint = (preferExposed) => {
    const maxAttempts = preferExposed ? 120 : 40;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const tx = WORLD_MARGIN_X + Math.floor(rng() * Math.max(1, maxX - WORLD_MARGIN_X + 1));
      const minY = surfaceRows[tx] + COAL_MIN_DEPTH;
      const capY = Math.min(maxY, surfaceRows[tx] + COAL_MAX_DEPTH);
      if (minY > capY) continue;
      const ty = minY + Math.floor(rng() * (capY - minY + 1));
      if (!isEligible(tx, ty)) continue;
      if (!preferExposed || isAdjacentToAir(grid, tx, ty)) {
        return { x: tx, y: ty };
      }
    }
    return null;
  };

  const targetExposed = Math.round(COAL_VEIN_COUNT * COAL_EXPOSED_RATIO);
  for (let v = 0; v < COAL_VEIN_COUNT; v++) {
    const preferExposed = v < targetExposed;
    const start = findStartPoint(preferExposed) || (preferExposed ? findStartPoint(false) : null);
    if (!start) continue;

    const targetSize =
      COAL_VEIN_SIZE_MIN +
      Math.floor(rng() * (COAL_VEIN_SIZE_MAX - COAL_VEIN_SIZE_MIN + 1));

    const veinTiles = [start];
    grid[start.y][start.x] = TILE_COAL_ORE;

    let attempts = 0;
    while (veinTiles.length < targetSize && attempts < targetSize * 8) {
      attempts++;
      const base = veinTiles[Math.floor(rng() * veinTiles.length)];
      const [dx, dy] = CARDINAL_DIRS[Math.floor(rng() * CARDINAL_DIRS.length)];
      const nx = base.x + dx;
      const ny = base.y + dy;
      if (isEligible(nx, ny)) {
        grid[ny][nx] = TILE_COAL_ORE;
        veinTiles.push({ x: nx, y: ny });
      }
    }
  }
}

function placeLayeredOre(grid, rng, surfaceRows, width, height, {
  tileId,
  veinCount,
  sizeMin,
  sizeMax,
  minDepth,
  maxDepth,
  exposedRatio,
}) {
  const spawnCol = Math.floor(width / 2);
  const maxY = height - BOTTOM_SOLID_ROWS - 1;
  const maxX = width - WORLD_MARGIN_X - 1;

  const isEligible = (tx, ty) => {
    if (tx < WORLD_MARGIN_X || tx > maxX) return false;
    if (ty < 0 || ty > maxY) return false;
    const dy = ty - surfaceRows[tx];
    if (dy < minDepth || dy > maxDepth) return false;
    if (Math.abs(tx - spawnCol) <= SPAWN_SAFE_HALF_WIDTH && dy < minDepth + 4) {
      return false;
    }
    return grid[ty][tx] === TILE_STONE;
  };

  const findStartPoint = (preferExposed) => {
    const maxAttempts = preferExposed ? 120 : 40;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const tx = WORLD_MARGIN_X + Math.floor(rng() * Math.max(1, maxX - WORLD_MARGIN_X + 1));
      const minY = surfaceRows[tx] + minDepth;
      const capY = Math.min(maxY, surfaceRows[tx] + maxDepth);
      if (minY > capY) continue;
      const ty = minY + Math.floor(rng() * (capY - minY + 1));
      if (!isEligible(tx, ty)) continue;
      if (!preferExposed || isAdjacentToAir(grid, tx, ty)) {
        return { x: tx, y: ty };
      }
    }
    return null;
  };

  const targetExposed = Math.round(veinCount * exposedRatio);
  for (let v = 0; v < veinCount; v++) {
    const preferExposed = v < targetExposed;
    const start = findStartPoint(preferExposed) || (preferExposed ? findStartPoint(false) : null);
    if (!start) continue;

    const targetSize = sizeMin + Math.floor(rng() * (sizeMax - sizeMin + 1));
    const veinTiles = [start];
    grid[start.y][start.x] = tileId;

    let attempts = 0;
    while (veinTiles.length < targetSize && attempts < targetSize * 8) {
      attempts++;
      const base = veinTiles[Math.floor(rng() * veinTiles.length)];
      const [dx, dy] = CARDINAL_DIRS[Math.floor(rng() * CARDINAL_DIRS.length)];
      const nx = base.x + dx;
      const ny = base.y + dy;
      if (isEligible(nx, ny)) {
        grid[ny][nx] = tileId;
        veinTiles.push({ x: nx, y: ny });
      }
    }
  }
}

function placeTrees(grid, rng, surfaceRows, entranceCols, width, height) {
  const spawnCol = Math.floor(width / 2);
  let lastTreeX = -Infinity;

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
    if (topY - 1 < 0) continue;

    let blocked = false;
    for (let y = topY; y < sy; y++) {
      if (grid[y][x] !== TILE_AIR) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    for (let y = topY; y < sy; y++) {
      grid[y][x] = TILE_TRUNK;
    }

    for (let ly = topY - 1; ly <= topY + 1; ly++) {
      for (let lx = x - 2; lx <= x + 2; lx++) {
        if (lx < 0 || lx >= width || ly < 0 || ly >= height) continue;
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

export function generateWorld(seed, width, height) {
  const { rng, surfaceRows } = computeSurfaceAndRng(seed, width, height);

  const dirtNoise = createValueNoise1D(rng, Math.max(8, Math.ceil(width / 16) + 2));
  const dirtDepths = new Array(width);
  for (let x = 0; x < width; x++) {
    const n = (dirtNoise(x, width) + 1) / 2;
    dirtDepths[x] = 5 + Math.floor(n * 4);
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

  const entranceCols = pickEntranceColumns(rng, width, spawnCol, CAVE_ENTRANCES);
  const entranceCenters = [];

  for (const startX of entranceCols) {
    const startY = surfaceRows[startX];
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
      const dx = dirX * (0.75 + rng() * 0.25);
      const dy = 0.65 + rng() * 0.25;
      const safeDy = Math.min(dy, Math.abs(dx));
      cx += dx;
      cy += safeDy;
      if (cx < WORLD_MARGIN_X + radius + 2 || cx > maxCarveX - radius - 2) {
        cx = Math.max(WORLD_MARGIN_X + radius + 2, Math.min(maxCarveX - radius - 2, cx));
        break;
      }
    }
    entranceCenters.push({ x: cx, y: cy });
  }

  const canCarveRegular = (tx, ty) => {
    if (!isInBounds(tx, ty)) return false;
    if (isSpawnProtected(tx, ty)) return false;
    return ty >= surfaceRows[tx] + CAVE_MIN_DEPTH;
  };

  for (let i = 0; i < CAVE_COUNT; i++) {
    let startX;
    let startY;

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

    const length = 60 + Math.floor(rng() * 81);
    let radius = CAVE_RADIUS_MIN + Math.floor(rng() * (CAVE_RADIUS_MAX - CAVE_RADIUS_MIN + 1));

    let cx = startX;
    let cy = startY;
    let vx = (rng() < 0.5 ? -1 : 1) * (0.85 + rng() * 0.25);
    let vy = (rng() * 2 - 1) * 0.3;

    for (let step = 0; step < length; step++) {
      if (step % 20 === 0 && step > 0) {
        radius = CAVE_RADIUS_MIN + Math.floor(rng() * (CAVE_RADIUS_MAX - CAVE_RADIUS_MIN + 1));
      }

      carveCircle(grid, cx, cy, radius, canCarveRegular);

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

  placeCopperOre(grid, rng, surfaceRows, width, height);

  placeTrees(grid, rng, surfaceRows, entranceCols, width, height);

  // Separate derived PRNG keeps all existing non-coal tiles identical per seed
  placeCoalOre(grid, createRng((seed >>> 0) ^ COAL_SEED_SALT), surfaceRows, width, height);
  placeLayeredOre(grid, createRng((seed >>> 0) ^ TIN_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_TIN_ORE,
    veinCount: TIN_VEIN_COUNT,
    sizeMin: TIN_VEIN_SIZE_MIN,
    sizeMax: TIN_VEIN_SIZE_MAX,
    minDepth: TIN_MIN_DEPTH,
    maxDepth: TIN_MAX_DEPTH,
    exposedRatio: TIN_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ IRON_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_IRON_ORE,
    veinCount: IRON_VEIN_COUNT,
    sizeMin: IRON_VEIN_SIZE_MIN,
    sizeMax: IRON_VEIN_SIZE_MAX,
    minDepth: IRON_MIN_DEPTH,
    maxDepth: IRON_MAX_DEPTH,
    exposedRatio: IRON_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ SULFUR_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_SULFUR_ORE,
    veinCount: SULFUR_VEIN_COUNT,
    sizeMin: SULFUR_VEIN_SIZE_MIN,
    sizeMax: SULFUR_VEIN_SIZE_MAX,
    minDepth: SULFUR_MIN_DEPTH,
    maxDepth: SULFUR_MAX_DEPTH,
    exposedRatio: SULFUR_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ QUARTZ_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_QUARTZ_ORE,
    veinCount: QUARTZ_VEIN_COUNT,
    sizeMin: QUARTZ_VEIN_SIZE_MIN,
    sizeMax: QUARTZ_VEIN_SIZE_MAX,
    minDepth: QUARTZ_MIN_DEPTH,
    maxDepth: QUARTZ_MAX_DEPTH,
    exposedRatio: QUARTZ_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ SILVER_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_SILVER_ORE,
    veinCount: SILVER_VEIN_COUNT,
    sizeMin: SILVER_VEIN_SIZE_MIN,
    sizeMax: SILVER_VEIN_SIZE_MAX,
    minDepth: SILVER_MIN_DEPTH,
    maxDepth: SILVER_MAX_DEPTH,
    exposedRatio: SILVER_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ GOLD_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_GOLD_ORE,
    veinCount: GOLD_VEIN_COUNT,
    sizeMin: GOLD_VEIN_SIZE_MIN,
    sizeMax: GOLD_VEIN_SIZE_MAX,
    minDepth: GOLD_MIN_DEPTH,
    maxDepth: GOLD_MAX_DEPTH,
    exposedRatio: GOLD_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ LAPIS_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_LAPIS_ORE,
    veinCount: LAPIS_VEIN_COUNT,
    sizeMin: LAPIS_VEIN_SIZE_MIN,
    sizeMax: LAPIS_VEIN_SIZE_MAX,
    minDepth: LAPIS_MIN_DEPTH,
    maxDepth: LAPIS_MAX_DEPTH,
    exposedRatio: LAPIS_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ RUBY_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_RUBY_ORE,
    veinCount: RUBY_VEIN_COUNT,
    sizeMin: RUBY_VEIN_SIZE_MIN,
    sizeMax: RUBY_VEIN_SIZE_MAX,
    minDepth: RUBY_MIN_DEPTH,
    maxDepth: RUBY_MAX_DEPTH,
    exposedRatio: RUBY_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ DIAMOND_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_DIAMOND_ORE,
    veinCount: DIAMOND_VEIN_COUNT,
    sizeMin: DIAMOND_VEIN_SIZE_MIN,
    sizeMax: DIAMOND_VEIN_SIZE_MAX,
    minDepth: DIAMOND_MIN_DEPTH,
    maxDepth: DIAMOND_MAX_DEPTH,
    exposedRatio: DIAMOND_EXPOSED_RATIO,
  });
  placeLayeredOre(grid, createRng((seed >>> 0) ^ TITANIUM_SEED_SALT), surfaceRows, width, height, {
    tileId: TILE_TITANIUM_ORE,
    veinCount: TITANIUM_VEIN_COUNT,
    sizeMin: TITANIUM_VEIN_SIZE_MIN,
    sizeMax: TITANIUM_VEIN_SIZE_MAX,
    minDepth: TITANIUM_MIN_DEPTH,
    maxDepth: TITANIUM_MAX_DEPTH,
    exposedRatio: TITANIUM_EXPOSED_RATIO,
  });

  return grid;
}

export function generateWallGrid(grid, surfaceRows, dirtDepth = WALL_DIRT_DEPTH) {
  const height = grid.length;
  const width = height > 0 ? grid[0].length : 0;
  const wallGrid = Array.from({ length: height }, () => new Array(width).fill(TILE_AIR));

  for (let x = 0; x < width; x++) {
    const sy = surfaceRows[x];
    for (let y = sy; y < height; y++) {
      if (y < 0) continue;
      const fg = grid[y][x];
      if (y === sy) {
        wallGrid[y][x] = fg === TILE_AIR ? TILE_AIR : TILE_DIRT;
      } else if (
        fg === TILE_STONE ||
        fg === TILE_COPPER_ORE ||
        fg === TILE_COAL_ORE ||
        fg === TILE_TIN_ORE ||
        fg === TILE_IRON_ORE ||
        fg === TILE_SULFUR_ORE ||
        fg === TILE_QUARTZ_ORE ||
        fg === TILE_SILVER_ORE ||
        fg === TILE_GOLD_ORE ||
        fg === TILE_LAPIS_ORE ||
        fg === TILE_RUBY_ORE ||
        fg === TILE_DIAMOND_ORE ||
        fg === TILE_TITANIUM_ORE
      ) {
        wallGrid[y][x] = TILE_STONE;
      } else if (fg === TILE_DIRT || fg === TILE_GRASS) {
        wallGrid[y][x] = TILE_DIRT;
      } else {
        wallGrid[y][x] = y <= sy + dirtDepth ? TILE_DIRT : TILE_STONE;
      }
    }
  }

  return wallGrid;
}

export function findSurfaceRow(grid, x) {
  for (let y = 0; y < grid.length; y++) {
    if (grid[y][x] !== TILE_AIR) return y;
  }
  return 0;
}

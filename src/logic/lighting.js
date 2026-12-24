import {
  LIGHT_MAX,
  LIGHT_PLAYER_LEVEL,
  LIGHT_TORCH_LEVEL,
  LIGHT_RED_LANTERN_LEVEL,
  LIGHT_FURNACE_LIT_LEVEL,
  LIGHT_AIR_DECAY,
  LIGHT_SOLID_DECAY,
  LIGHT_SURFACE_SUN,
  LIGHT_ENTITY_VISIBLE_MIN,
  MAP_DIM_FACTOR,
  TILE_SIZE,
} from '../config.js';
import { TILE_BY_ID } from '../data/tiles.js';
import { TILE_AIR } from './worldgen.js';

export function createLightGrid(width, height) {
  const w = Math.max(0, Math.floor(width));
  const h = Math.max(0, Math.floor(height));
  return new Uint8Array(w * h);
}

export function isOpaqueTile(tileId) {
  if (tileId === null || tileId === undefined || tileId === TILE_AIR || tileId < 0) {
    return false;
  }
  return Boolean(TILE_BY_ID[tileId]?.solid);
}

export function isLitFurnaceAt(furnaces, col, row) {
  if (!furnaces) return false;
  const key = `${col},${row}`;
  const state = typeof furnaces.get === 'function' ? furnaces.get(key) : furnaces[key];
  return Boolean(state && Number.isFinite(state.burnTime) && state.burnTime > 0);
}

export function getFurnaceLitSignature(furnaces) {
  if (!furnaces) return '';
  const keys = [];
  if (typeof furnaces.entries === 'function') {
    for (const [key, state] of furnaces.entries()) {
      if (state && state.burnTime > 0) keys.push(key);
    }
  }
  keys.sort();
  return keys.join('|');
}

export function getTileEmission(tileId, col, row, furnaces) {
  if (tileId === 10) return LIGHT_TORCH_LEVEL;
  if (tileId === 26) return LIGHT_RED_LANTERN_LEVEL;
  if (tileId === 9 && isLitFurnaceAt(furnaces, col, row)) return LIGHT_FURNACE_LIT_LEVEL;
  return 0;
}

export function computeLightGrid(world, width, height, opts = {}) {
  const w = Math.max(0, Math.floor(width));
  const h = Math.max(0, Math.floor(height));
  const out = opts.out && opts.out.length === w * h ? opts.out : createLightGrid(w, h);
  if (!world || w <= 0 || h <= 0) return out;

  const bounds = opts.activeBounds ?? { minX: 0, maxX: w - 1, minY: 0, maxY: h - 1 };
  const minX = Math.max(0, Math.floor(bounds.minX));
  const maxX = Math.min(w - 1, Math.floor(bounds.maxX));
  const minY = Math.max(0, Math.floor(bounds.minY));
  const maxY = Math.min(h - 1, Math.floor(bounds.maxY));

  for (let y = minY; y <= maxY; y += 1) {
    const rowOff = y * w;
    for (let x = minX; x <= maxX; x += 1) {
      out[rowOff + x] = 0;
    }
  }

  const queueX = [];
  const queueY = [];
  const enqueue = (x, y, level) => {
    if (x < minX || x > maxX || y < minY || y > maxY) return;
    const idx = y * w + x;
    if (level > out[idx]) {
      out[idx] = Math.min(LIGHT_MAX, level);
      queueX.push(x);
      queueY.push(y);
    }
  };

  // 1. Cahaya langit / matahari dari atas turun sampai blok solid pertama (masuk lewat mulut gua)
  const sunLevel = opts.sunLevel ?? LIGHT_SURFACE_SUN;
  for (let x = minX; x <= maxX; x += 1) {
    for (let y = 0; y < h; y += 1) {
      const tileId = world[y]?.[x];
      if (isOpaqueTile(tileId)) {
        break;
      }
      if (y >= minY && y <= maxY) {
        enqueue(x, y, sunLevel);
      }
    }
  }

  // 2. Sumber cahaya tile: obor, lentera merah, furnace menyala
  const furnaces = opts.furnaces ?? null;
  for (let y = minY; y <= maxY; y += 1) {
    const rowArr = world[y];
    if (!rowArr) continue;
    for (let x = minX; x <= maxX; x += 1) {
      const emit = getTileEmission(rowArr[x], x, y, furnaces);
      if (emit > 0) {
        enqueue(x, y, emit);
      }
    }
  }

  // 3. Cahaya kecil di sekitar player (~3 tile)
  if (Number.isFinite(opts.playerCol) && Number.isFinite(opts.playerRow)) {
    enqueue(Math.floor(opts.playerCol), Math.floor(opts.playerRow), opts.playerLevel ?? LIGHT_PLAYER_LEVEL);
  }

  // 4. Propagasi BFS 4-arah dengan pelemahan udara vs tembok solid
  const airDecay = opts.airDecay ?? LIGHT_AIR_DECAY;
  const solidDecay = opts.solidDecay ?? LIGHT_SOLID_DECAY;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queueX.length) {
    const cx = queueX[head];
    const cy = queueY[head];
    head += 1;
    const curLevel = out[cy * w + cx];
    if (curLevel <= 1) continue;

    for (let d = 0; d < 4; d += 1) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
      const nTile = world[ny]?.[nx];
      const decay = isOpaqueTile(nTile) ? solidDecay : airDecay;
      const nextLevel = curLevel - decay;
      if (nextLevel <= 0) continue;
      const nIdx = ny * w + nx;
      if (nextLevel > out[nIdx]) {
        out[nIdx] = nextLevel;
        queueX.push(nx);
        queueY.push(ny);
      }
    }
  }

  return out;
}

export function getLightLevel(lightGrid, width, height, col, row) {
  if (!lightGrid || col < 0 || col >= width || row < 0 || row >= height) return 0;
  return lightGrid[row * width + col] ?? 0;
}

export function getDarknessAlpha(level, maxLight = LIGHT_MAX) {
  if (!Number.isFinite(level) || level <= 0) return 1;
  if (level >= maxLight) return 0;
  return Math.max(0, Math.min(1, 1 - level / maxLight));
}

export function isPositionLit(
  lightGrid,
  width,
  height,
  worldX,
  worldY,
  tileSize = TILE_SIZE,
  minLevel = LIGHT_ENTITY_VISIBLE_MIN
) {
  const col = Math.floor(worldX / tileSize);
  const row = Math.floor(worldY / tileSize);
  return getLightLevel(lightGrid, width, height, col, row) >= minLevel;
}

export function revealLitTiles(explored, lightGrid, width, height, bounds = null, minLevel = 1) {
  const revealed = [];
  if (!explored || !lightGrid || width <= 0 || height <= 0) return revealed;
  const minX = bounds ? Math.max(0, Math.floor(bounds.minX)) : 0;
  const maxX = bounds ? Math.min(width - 1, Math.floor(bounds.maxX)) : width - 1;
  const minY = bounds ? Math.max(0, Math.floor(bounds.minY)) : 0;
  const maxY = bounds ? Math.min(height - 1, Math.floor(bounds.maxY)) : height - 1;

  for (let y = minY; y <= maxY; y += 1) {
    const rowOff = y * width;
    for (let x = minX; x <= maxX; x += 1) {
      const idx = rowOff + x;
      if (lightGrid[idx] >= minLevel && explored[idx] === 0) {
        explored[idx] = 1;
        revealed.push({ col: x, row: y });
      }
    }
  }
  return revealed;
}

export function dimRgb(r, g, b, factor = MAP_DIM_FACTOR) {
  const f = Math.max(0, Math.min(1, factor));
  return {
    r: Math.round(r * f),
    g: Math.round(g * f),
    b: Math.round(b * f),
  };
}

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
  LIGHT_DITHER_LEVELS,
  MAP_DIM_FACTOR,
  TILE_SIZE,
} from '../config.js';
import { TILE_BY_ID } from '../data/tiles.js';
import { TILE_AIR } from './worldgen.js';

// Matriks ordered dithering Bayer 4x4 (dinormalisasi ke 0..15/16)
export const BAYER_4X4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
];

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

/**
 * Overlay gelap hanya boleh digambar pada sel yang berisi blok solid atau
 * memiliki wall latar (bawah tanah / gua). Sel non-solid di langit terbuka
 * (udara, batang pohon, daun, pagar, obor di permukaan) tidak digambar overlay
 * gelap agar langit siang/malam di sekitar pohon tetap bersih tanpa kotak.
 */
export function shouldDrawDarknessTile(tileId, wallTileId) {
  const hasWall =
    wallTileId !== null &&
    wallTileId !== undefined &&
    wallTileId !== TILE_AIR &&
    wallTileId >= 0;
  return isOpaqueTile(tileId) || hasWall;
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
    const clamped = Math.min(LIGHT_MAX, Math.max(0, Math.round(level)));
    if (clamped <= 0) return;
    const idx = y * w + x;
    if (clamped > out[idx]) {
      out[idx] = clamped;
      queueX.push(x);
      queueY.push(y);
    }
  };

  // 1. Cahaya langit (matahari / bulan) turun dari atas sampai permukaan,
  //    lalu meresap halus 3-4 blok ke bawah tanah sebelum memudar gelap di kedalaman.
  const sunLevel = opts.sunLevel ?? LIGHT_SURFACE_SUN;
  const skyPenetrationDepth = opts.skyPenetrationDepth ?? 4;
  for (let x = minX; x <= maxX; x += 1) {
    let surfaceRow = -1;
    for (let y = 0; y < h; y += 1) {
      const tileId = world[y]?.[x];
      if (isOpaqueTile(tileId)) {
        surfaceRow = y;
        break;
      }
      if (y >= minY && y <= maxY) {
        enqueue(x, y, sunLevel);
      }
    }
    if (surfaceRow >= 0 && sunLevel > 0) {
      // Blok permukaan (depth=0) mendapat cahaya langit penuh (siang 100%, malam ~56% cahaya bulan),
      // lalu memudar bertahap 3-4 blok ke bawah tanah.
      for (let d = 0; d < skyPenetrationDepth; d += 1) {
        const ty = surfaceRow + d;
        if (ty >= h) break;
        const tileId = world[ty]?.[x];
        if (d > 0 && !isOpaqueTile(tileId)) break;
        const frac = 1 - d / skyPenetrationDepth;
        const level = Math.round(sunLevel * frac);
        if (ty >= minY && ty <= maxY && level > 0) {
          enqueue(x, ty, level);
        }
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

  // 3. Sumber cahaya tambahan (mis. Portal Surga)
  if (Array.isArray(opts.extraLights)) {
    for (const light of opts.extraLights) {
      if (!light) continue;
      if (Number.isFinite(light.col) && Number.isFinite(light.row) && Number.isFinite(light.level)) {
        enqueue(Math.floor(light.col), Math.floor(light.row), light.level);
      }
    }
  }

  // 4. Cahaya kecil lembut di sekitar player
  if (Number.isFinite(opts.playerCol) && Number.isFinite(opts.playerRow)) {
    enqueue(Math.floor(opts.playerCol), Math.floor(opts.playerRow), opts.playerLevel ?? LIGHT_PLAYER_LEVEL);
  }

  // 5. Propagasi BFS 4-arah dengan pelemahan udara vs tembok solid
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

/**
 * Sampling cahaya halus (interpolasi bilinear) pada koordinat dunia piksel (worldX, worldY)
 * menggunakan pusat setiap tile (col + 0.5, row + 0.5) sehingga tidak ada garis batas antar tile.
 */
export function sampleSmoothLight(lightGrid, width, height, worldX, worldY, tileSize = TILE_SIZE) {
  if (!lightGrid || width <= 0 || height <= 0) return 0;
  const fx = worldX / tileSize - 0.5;
  const fy = worldY / tileSize - 0.5;
  const c0 = Math.max(0, Math.min(width - 1, Math.floor(fx)));
  const r0 = Math.max(0, Math.min(height - 1, Math.floor(fy)));
  const c1 = Math.max(0, Math.min(width - 1, c0 + 1));
  const r1 = Math.max(0, Math.min(height - 1, r0 + 1));
  const tx = Math.max(0, Math.min(1, fx - Math.floor(fx)));
  const ty = Math.max(0, Math.min(1, fy - Math.floor(fy)));

  const v00 = lightGrid[r0 * width + c0] ?? 0;
  const v10 = lightGrid[r0 * width + c1] ?? 0;
  const v01 = lightGrid[r1 * width + c0] ?? 0;
  const v11 = lightGrid[r1 * width + c1] ?? 0;

  const top = v00 + (v10 - v00) * tx;
  const bot = v01 + (v11 - v01) * tx;
  return top + (bot - top) * ty;
}

/**
 * Kuantisasi nilai 0..1 dengan ordered dithering Bayer 4x4 pada koordinat sel dunia
 * agar gradasi gelap/terang tetap terasa pixel art (tanpa blur dan tanpa berkedip saat kamera bergerak).
 */
export function ditherValueBayer4x4(value01, cellX, cellY, levels = LIGHT_DITHER_LEVELS) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value01) ? value01 : 0));
  if (clamped <= 0) return 0;
  if (clamped >= 1) return 1;
  const safeLevels = Math.max(1, Math.floor(levels));
  const scaled = clamped * safeLevels;
  const base = Math.floor(scaled);
  const frac = scaled - base;
  const bx = ((cellX % 4) + 4) % 4;
  const by = ((cellY % 4) + 4) % 4;
  const threshold = BAYER_4X4[(by << 2) | bx];
  const step = Math.min(safeLevels, base + (frac > threshold ? 1 : 0));
  return step / safeLevels;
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

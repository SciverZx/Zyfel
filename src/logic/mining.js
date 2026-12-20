import { TILE_BY_ID } from '../data/tiles.js';
import { TOOLS } from '../data/tools.js';
import { REACH_TILES, TILE_SIZE, UNBREAKABLE_BOTTOM_ROWS } from '../config.js';

/**
 * Konversi koordinat dunia (piksel) ke koordinat grid tile { col, row }.
 */
export function getTileAtPoint(worldX, worldY, tileSize = TILE_SIZE) {
  return {
    col: Math.floor(worldX / tileSize),
    row: Math.floor(worldY / tileSize),
  };
}

/**
 * Cek apakah pusat tile (tileCol, tileRow) berada dalam jangkauan REACH_TILES * tileSize
 * dari pusat player (playerX, playerY).
 */
export function isInReach(
  playerX,
  playerY,
  tileCol,
  tileRow,
  reachTiles = REACH_TILES,
  tileSize = TILE_SIZE
) {
  const tileCenterX = (tileCol + 0.5) * tileSize;
  const tileCenterY = (tileRow + 0.5) * tileSize;
  const dist = Math.hypot(tileCenterX - playerX, tileCenterY - playerY);
  return dist <= reachTiles * tileSize;
}

/**
 * Cek apakah baris tile termasuk baris dasar dunia yang tidak bisa dihancurkan.
 */
export function isUnbreakableRow(tileY, worldHeight, unbreakableBottomRows = UNBREAKABLE_BOTTOM_ROWS) {
  return tileY < 0 || tileY >= worldHeight || tileY >= worldHeight - unbreakableBottomRows;
}

/**
 * Tentukan alat efektif berdasarkan kecocokan properti `kind`.
 * Jika tileDef.kind === 'any' atau tool.kind === tileDef.kind, pakai alat itu apa adanya;
 * selain itu gunakan tangan kosong (tier 0, power 0.5).
 */
export function getEffectiveTool(tool, tileDef) {
  const current = tool ?? TOOLS.hand;
  if (!tileDef) return TOOLS.hand;
  if (current.kind === 'hoe' && !tileDef.tillable) return TOOLS.hand;
  if (tileDef.kind === 'any' || (current.kind && current.kind === tileDef.kind)) {
    return current;
  }
  return TOOLS.hand;
}

/**
 * Cek apakah tile tertentu bisa digali dengan alat yang diberikan.
 */
export function canMine(tileId, tool, tileY = null, worldHeight = null) {
  const tile = TILE_BY_ID[tileId];
  if (!tile || !tile.minable) return false;
  if (tileY !== null && worldHeight !== null && isUnbreakableRow(tileY, worldHeight)) {
    return false;
  }
  const effectiveTool = getEffectiveTool(tool, tile);
  const tier = effectiveTool.tier ?? 0;
  return tier >= tile.minTier;
}

/**
 * Hitung waktu gali (detik) dengan rumus hardness / power.
 * Mengembalikan Infinity jika tile tidak dapat digali dengan alat tersebut.
 */
export function getMineTime(tileId, tool) {
  if (!canMine(tileId, tool)) return Infinity;
  const tile = TILE_BY_ID[tileId];
  const effectiveTool = getEffectiveTool(tool, tile);
  const power = effectiveTool.power ?? 0.5;
  if (power <= 0) return Infinity;
  return tile.hardness / power;
}

/**
 * Buat state progres penggalian satu tile.
 */
export function createMiningState() {
  return {
    targetX: -1,
    targetY: -1,
    progress: 0,
  };
}

/**
 * Reset progres penggalian (misalnya saat target berubah atau tombol dilepas).
 */
export function resetMiningState(state) {
  state.targetX = -1;
  state.targetY = -1;
  state.progress = 0;
  return state;
}

/**
 * Tambah progres kerusakan berdasarkan delta waktu (detik).
 * Mengembalikan { broken, progress, ratio, mineable }.
 */
export function advanceMining(state, targetX, targetY, tileId, tool, dt, worldHeight = null) {
  if (targetX < 0 || targetY < 0 || !canMine(tileId, tool, targetY, worldHeight)) {
    resetMiningState(state);
    return { broken: false, progress: 0, ratio: 0, mineable: false };
  }

  if (state.targetX !== targetX || state.targetY !== targetY) {
    state.targetX = targetX;
    state.targetY = targetY;
    state.progress = 0;
  }

  const duration = getMineTime(tileId, tool);
  state.progress += Math.max(0, dt);

  if (state.progress >= duration) {
    resetMiningState(state);
    return { broken: true, progress: duration, ratio: 1, mineable: true };
  }

  return {
    broken: false,
    progress: state.progress,
    ratio: duration > 0 ? Math.min(1, state.progress / duration) : 1,
    mineable: true,
  };
}

import { TILE_BY_ID } from '../data/tiles.js';
import { REACH_TILES, UNBREAKABLE_BOTTOM_ROWS } from '../config.js';

const TILE_AIR = -1;

/**
 * Cek apakah baris tile termasuk baris dasar dunia yang tidak bisa dihancurkan.
 */
export function isUnbreakableRow(tileY, worldHeight, unbreakableBottomRows = UNBREAKABLE_BOTTOM_ROWS) {
  return tileY < 0 || tileY >= worldHeight || tileY >= worldHeight - unbreakableBottomRows;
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
  const tier = tool?.tier ?? 0;
  return tier >= tile.minTier;
}

/**
 * Hitung waktu gali (detik) dengan rumus hardness / power.
 * Mengembalikan Infinity jika tile tidak dapat digali dengan alat tersebut.
 */
export function getMineTime(tileId, tool) {
  if (!canMine(tileId, tool)) return Infinity;
  const tile = TILE_BY_ID[tileId];
  const power = tool?.power ?? 0.5;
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

/**
 * Pindai satu garis dari (startX, startY) sepanjang arah (dx, dy) maksimal reachTiles.
 * Udara dilewati; tile non-udara pertama yang ditemui menjadi kandidat (meski tidak minable).
 */
function scanDirection(worldData, startX, startY, dx, dy, reachTiles) {
  const height = worldData.length;
  const width = worldData[0].length;
  for (let dist = 1; dist <= reachTiles; dist++) {
    const tx = startX + dx * dist;
    const ty = startY + dy * dist;
    if (tx < 0 || tx >= width || ty < 0 || ty >= height) break;
    const tileId = worldData[ty][tx];
    if (tileId === TILE_AIR) continue;
    return { x: tx, y: ty, tileId, dist };
  }
  return null;
}

/**
 * Cari target tile terdekat sepanjang arah bidikan dalam REACH_TILES dari player.
 * Untuk arah horizontal, periksa baris kepala dan kaki; jika jarak sama, pilih baris kaki.
 * Tile udara dilewati; jika tile pertama yang ditemui tidak minable, return tile tsb (untuk tanda merah).
 */
export function findMineTarget(
  worldData,
  playerTileX,
  headTileY,
  footTileY,
  aimX,
  aimY,
  reachTiles = REACH_TILES
) {
  if (aimY < 0) {
    return scanDirection(worldData, playerTileX, headTileY, 0, -1, reachTiles);
  }
  if (aimY > 0) {
    return scanDirection(worldData, playerTileX, footTileY, 0, 1, reachTiles);
  }
  if (aimX !== 0) {
    const footHit = scanDirection(worldData, playerTileX, footTileY, aimX, 0, reachTiles);
    const headHit = scanDirection(worldData, playerTileX, headTileY, aimX, 0, reachTiles);
    if (!footHit) return headHit;
    if (!headHit) return footHit;
    return footHit.dist <= headHit.dist ? footHit : headHit;
  }
  return null;
}

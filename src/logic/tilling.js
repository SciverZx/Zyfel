import { UNBREAKABLE_BOTTOM_ROWS } from '../config.js';
import { TILE_AIR } from './worldgen.js';

/**
 * Cek apakah tile di (col, row) dapat dicangkul menjadi lahan olahan.
 */
export function canTill(world, col, row, getTileDef, unbreakableBottomRows = UNBREAKABLE_BOTTOM_ROWS) {
  const height = world.length;
  const width = height > 0 ? world[0].length : 0;
  if (col < 0 || col >= width || row < 0 || row >= height) return false;
  if (row >= height - unbreakableBottomRows) return false;
  if (row === 0) return false;

  const def = getTileDef(world[row][col]);
  if (!def || !def.tillable) return false;

  return world[row - 1][col] === TILE_AIR;
}

/**
 * Kembalikan id tile hasil mencangkul (tillTo), atau null jika tidak tillable.
 */
export function getTillResult(tileId, getTileDef) {
  const def = getTileDef(tileId);
  if (!def || !def.tillable || def.tillTo === undefined || def.tillTo === null) {
    return null;
  }
  return def.tillTo;
}

/**
 * Evaluasi target mencangkul dengan alasan spesifik.
 * reason: 'ok' | 'out_of_reach' | 'not_tillable' | 'blocked_above' | 'out_of_world'
 */
export function getTillTarget(
  world,
  col,
  row,
  reachOk,
  getTileDef,
  unbreakableBottomRows = UNBREAKABLE_BOTTOM_ROWS
) {
  const height = world.length;
  const width = height > 0 ? world[0].length : 0;
  if (col < 0 || col >= width || row < 0 || row >= height || row >= height - unbreakableBottomRows) {
    return { col, row, valid: false, reason: 'out_of_world' };
  }
  if (!reachOk) {
    return { col, row, valid: false, reason: 'out_of_reach' };
  }
  const def = getTileDef(world[row][col]);
  if (!def || !def.tillable) {
    return { col, row, valid: false, reason: 'not_tillable' };
  }
  if (row === 0 || world[row - 1][col] !== TILE_AIR) {
    return { col, row, valid: false, reason: 'blocked_above' };
  }
  return { col, row, valid: true, reason: 'ok' };
}

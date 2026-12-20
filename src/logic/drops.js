import { TILE_BY_ID } from '../data/tiles.js';

/**
 * Kembalikan { itemId, count } yang jatuh dari sebuah tile, atau null jika tidak ada drop.
 */
export function getDropForTile(tileId) {
  const tile = TILE_BY_ID[tileId];
  if (!tile || !tile.drop) return null;
  return { itemId: tile.drop, count: 1 };
}

/**
 * Cek apakah jarak drop { x, y } ke player { x, y } berada dalam radius tertentu.
 */
export function isInRange(drop, player, radius) {
  const dx = player.x - drop.x;
  const dy = player.y - drop.y;
  return Math.hypot(dx, dy) <= radius;
}

/**
 * Hitung vektor kecepatan { vx, vy } dari drop menuju player dengan besar speed.
 */
export function getMagnetVelocity(drop, player, speed) {
  const dx = player.x - drop.x;
  const dy = player.y - drop.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return { vx: 0, vy: 0 };
  return {
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
  };
}

/**
 * Cek apakah drop sudah melewati batas umur (lifetime) dan harus dihapus.
 */
export function shouldDespawn(ageSeconds, lifetime) {
  return ageSeconds >= lifetime;
}

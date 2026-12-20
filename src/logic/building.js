import { TILE_SIZE } from '../config.js';

const TILE_AIR = -1;
const CARDINAL_DIRS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

/**
 * Cek apakah dua kotak AABB { x, y, w, h } saling tumpang tindih.
 * Hanya menyentuh tepi (tanpa overlap area) dianggap false agar pillar jump tetap bisa.
 */
export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Cek apakah blok bisa dipasang di (col, row):
 * (a) di dalam batas dunia,
 * (b) tile target adalah udara (-1),
 * (c) minimal satu dari 4 tetangga bukan udara (tidak melayang),
 * (d) kotak tile tidak tumpang tindih dengan salah satu rect di rectsToAvoid.
 */
export function canPlace(world, col, row, rectsToAvoid = [], tileSize = TILE_SIZE) {
  if (!world || world.length === 0 || !world[0]) return false;
  const height = world.length;
  const width = world[0].length;

  // (a) Dalam dunia
  if (col < 0 || col >= width || row < 0 || row >= height) return false;

  // (b) Tile target harus udara
  if (world[row][col] !== TILE_AIR) return false;

  // (c) Minimal 1 tetangga non-udara
  const hasNeighbor = CARDINAL_DIRS.some(([dx, dy]) => {
    const nx = col + dx;
    const ny = row + dy;
    if (nx < 0 || nx >= width || ny < 0 || ny >= height) return false;
    return world[ny][nx] !== TILE_AIR;
  });
  if (!hasNeighbor) return false;

  // (d) Tidak tumpang tindih dengan kotak yang dihindari (player/musuh/NPC)
  const tileRect = {
    x: col * tileSize,
    y: row * tileSize,
    w: tileSize,
    h: tileSize,
  };
  for (const rect of rectsToAvoid) {
    if (rectsOverlap(tileRect, rect)) return false;
  }

  return true;
}

import { TILE_SIZE } from '../config.js';

const TILE_AIR = -1;
const CARDINAL_DIRS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

export function rectsOverlap(a, b) {
  if (!a || !b || a.w <= 0 || a.h <= 0 || b.w <= 0 || b.h <= 0) {
    return false;
  }
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function canPlace(world, col, row, rectsToAvoid = [], tileSize = TILE_SIZE, isBlocked = null) {
  if (!world || world.length === 0 || !world[0]) return false;
  const height = world.length;
  const width = world[0].length;

  if (col < 0 || col >= width || row < 0 || row >= height) return false;

  if (world[row][col] !== TILE_AIR) return false;

  if (typeof isBlocked === 'function' && isBlocked(col, row)) return false;
  if (isBlocked instanceof Set && isBlocked.has(`${col},${row}`)) return false;

  const hasNeighbor = CARDINAL_DIRS.some(([dx, dy]) => {
    const nx = col + dx;
    const ny = row + dy;
    if (nx < 0 || nx >= width || ny < 0 || ny >= height) return false;
    return world[ny][nx] !== TILE_AIR;
  });
  if (!hasNeighbor) return false;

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

import { REACH_TILES, TILE_SIZE } from '../config.js';
import { TILES } from '../data/tiles.js';
import { isInReach } from './mining.js';

export const WORKBENCH_TILE_ID = TILES.workbench.id;

export function isWorkbenchTile(tileId) {
  return tileId === WORKBENCH_TILE_ID;
}

export function canOpenWorkbench(
  world,
  col,
  row,
  playerX,
  playerY,
  reachTiles = REACH_TILES,
  tileSize = TILE_SIZE
) {
  if (!world || row < 0 || row >= world.length || !world[row] || col < 0 || col >= world[row].length) {
    return false;
  }
  if (!isWorkbenchTile(world[row][col])) {
    return false;
  }
  return isInReach(playerX, playerY, col, row, reachTiles, tileSize);
}

export function shouldCloseWorkbench(
  world,
  activeWorkbench,
  playerX,
  playerY,
  reachTiles = REACH_TILES,
  tileSize = TILE_SIZE
) {
  if (!activeWorkbench) return false;
  return !canOpenWorkbench(
    world,
    activeWorkbench.col,
    activeWorkbench.row,
    playerX,
    playerY,
    reachTiles,
    tileSize
  );
}

export function findWorkbenchTiles(world) {
  const result = [];
  if (!Array.isArray(world)) return result;
  for (let row = 0; row < world.length; row += 1) {
    const line = world[row];
    if (!Array.isArray(line)) continue;
    for (let col = 0; col < line.length; col += 1) {
      if (isWorkbenchTile(line[col])) {
        result.push({ col, row });
      }
    }
  }
  return result;
}

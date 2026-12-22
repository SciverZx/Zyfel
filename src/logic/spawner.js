import { TILE_SIZE } from '../config.js';
import { rectsOverlap } from './building.js';

const AIR_TILE_ID = -1;
const DEFAULT_MARGIN_TILES = 3;

function readRect(rect) {
  if (!rect || typeof rect !== 'object') return null;
  const x = rect.x;
  const y = rect.y;
  const w = Number.isFinite(rect.w) ? rect.w : rect.width;
  const h = Number.isFinite(rect.h) ? rect.h : rect.height;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) {
    return null;
  }
  return { x, y, w, h };
}

function toGroundSet(allowedGroundIds) {
  if (allowedGroundIds instanceof Set) return allowedGroundIds;
  if (Array.isArray(allowedGroundIds)) return new Set(allowedGroundIds);
  return new Set();
}

export function getPlayerDepthTiles(playerRow, surfaceRows, col) {
  if (!Number.isFinite(playerRow) || !Array.isArray(surfaceRows) || !Number.isFinite(col)) {
    return 0;
  }
  const c = Math.floor(col);
  if (c < 0 || c >= surfaceRows.length) return 0;
  const surfaceRow = surfaceRows[c];
  if (!Number.isFinite(surfaceRow)) return 0;
  return playerRow - surfaceRow;
}

export function getAllowedKinds(depthTiles, enemyDefs, cfg) {
  if (!Number.isFinite(depthTiles) || !enemyDefs || typeof enemyDefs !== 'object' || !cfg || typeof cfg !== 'object') {
    return [];
  }
  const maxSurface = cfg.SURFACE_ZONE_MAX_DEPTH_TILES;
  const minCave = cfg.CAVE_ZONE_MIN_DEPTH_TILES;
  const allowed = [];

  for (const [kind, def] of Object.entries(enemyDefs)) {
    const spawn = def?.spawn;
    if (!spawn || typeof spawn !== 'object') continue;
    if (spawn.zone === 'surface' && Number.isFinite(maxSurface) && depthTiles <= maxSurface) {
      allowed.push(kind);
    } else if (spawn.zone === 'cave' && Number.isFinite(minCave) && depthTiles >= minCave) {
      allowed.push(kind);
    }
  }
  return allowed;
}

export function countNearby(enemies, kind, px, py, radiusPx) {
  if (!Array.isArray(enemies) || typeof kind !== 'string') return 0;
  if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(radiusPx) || radiusPx < 0) {
    return 0;
  }
  let count = 0;
  for (const enemy of enemies) {
    if (!enemy || enemy.alive !== true || enemy.kind !== kind) continue;
    if (!Number.isFinite(enemy.x) || !Number.isFinite(enemy.y)) continue;
    if (Math.hypot(enemy.x - px, enemy.y - py) <= radiusPx) {
      count += 1;
    }
  }
  return count;
}

export function pickKind(allowedKinds, counts, enemyDefs, rng = Math.random) {
  if (!Array.isArray(allowedKinds) || allowedKinds.length === 0 || !enemyDefs || typeof enemyDefs !== 'object') {
    return null;
  }
  const safeCounts = counts && typeof counts === 'object' ? counts : {};
  const randFn = typeof rng === 'function' ? rng : Math.random;

  const eligible = [];
  let totalWeight = 0;

  for (const kind of allowedKinds) {
    const spawn = enemyDefs[kind]?.spawn;
    if (!spawn || typeof spawn !== 'object') continue;
    const cap = spawn.cap;
    const weight = spawn.weight;
    if (!Number.isFinite(cap) || cap <= 0) continue;
    if (!Number.isFinite(weight) || weight <= 0) continue;
    const current = Number.isFinite(safeCounts[kind]) ? safeCounts[kind] : 0;
    if (current >= cap) continue;
    eligible.push({ kind, weight });
    totalWeight += weight;
  }

  if (eligible.length === 0 || totalWeight <= 0) return null;

  const roll = randFn();
  const safeRoll = Number.isFinite(roll) ? Math.max(0, Math.min(0.999999999, roll)) : 0;
  let target = safeRoll * totalWeight;
  for (const entry of eligible) {
    target -= entry.weight;
    if (target < 0) return entry.kind;
  }
  return eligible[eligible.length - 1].kind;
}

export function pickSpawnX(
  playerX,
  minDist,
  maxDist,
  worldWidthPx,
  rng = Math.random,
  marginPx = DEFAULT_MARGIN_TILES * TILE_SIZE
) {
  if (
    !Number.isFinite(playerX) ||
    !Number.isFinite(minDist) ||
    !Number.isFinite(maxDist) ||
    !Number.isFinite(worldWidthPx) ||
    !Number.isFinite(marginPx)
  ) {
    return null;
  }
  if (minDist < 0 || maxDist < minDist || marginPx < 0) return null;
  const minX = marginPx;
  const maxX = worldWidthPx - marginPx;
  if (minX > maxX) return null;

  const randFn = typeof rng === 'function' ? rng : Math.random;
  const sideRoll = randFn();
  const distRoll = randFn();
  const safeDistRoll = Number.isFinite(distRoll) ? Math.max(0, Math.min(1, distRoll)) : 0;
  const side = Number.isFinite(sideRoll) && sideRoll < 0.5 ? -1 : 1;
  const dist = minDist + safeDistRoll * (maxDist - minDist);

  const firstX = playerX + side * dist;
  if (firstX >= minX && firstX <= maxX) {
    return firstX;
  }
  const secondX = playerX - side * dist;
  if (secondX >= minX && secondX <= maxX) {
    return secondX;
  }
  return null;
}

export function findSurfaceSpawnCell(world, col, isSolid, allowedGroundIds, aboveAirTiles = 2) {
  if (!Array.isArray(world) || world.length === 0 || !Array.isArray(world[0])) return null;
  if (!Number.isInteger(col) || col < 0 || col >= world[0].length) return null;
  if (typeof isSolid !== 'function') return null;
  if (!Number.isInteger(aboveAirTiles) || aboveAirTiles < 1) return null;

  const allowedSet = toGroundSet(allowedGroundIds);
  if (allowedSet.size === 0) return null;

  for (let row = 0; row < world.length; row += 1) {
    const rowArr = world[row];
    if (!Array.isArray(rowArr)) return null;
    const tileId = rowArr[col];
    if (isSolid(tileId)) {
      if (!allowedSet.has(tileId)) return null;
      const spawnRow = row - 1;
      for (let k = 1; k <= aboveAirTiles; k += 1) {
        const checkRow = row - k;
        if (checkRow < 0 || !Array.isArray(world[checkRow]) || world[checkRow][col] !== AIR_TILE_ID) {
          return null;
        }
      }
      return { col, row: spawnRow };
    }
  }
  return null;
}

export function findCaveSpawnCell(world, col, row, surfaceRows, minDepthTiles, openRadius) {
  if (!Array.isArray(world) || world.length === 0 || !Array.isArray(world[0])) return null;
  if (!Array.isArray(surfaceRows)) return null;
  if (!Number.isInteger(col) || !Number.isInteger(row)) return null;
  if (!Number.isFinite(minDepthTiles) || !Number.isInteger(openRadius) || openRadius < 0) return null;

  const height = world.length;
  const width = world[0].length;
  if (col < 0 || col >= width || row < 0 || row >= height) return null;
  if (col >= surfaceRows.length || !Number.isFinite(surfaceRows[col])) return null;
  if (row - surfaceRows[col] < minDepthTiles) return null;

  for (let dy = -openRadius; dy <= openRadius; dy += 1) {
    for (let dx = -openRadius; dx <= openRadius; dx += 1) {
      const c = col + dx;
      const r = row + dy;
      if (c < 0 || c >= width || r < 0 || r >= height) return null;
      if (!Array.isArray(world[r]) || world[r][c] !== AIR_TILE_ID) return null;
    }
  }

  return { col, row };
}

export function isOutsideView(rect, viewRect, marginPx = 0) {
  const r = readRect(rect);
  const v = readRect(viewRect);
  if (!r || !v || !Number.isFinite(marginPx) || marginPx < 0) return false;

  const vx = v.x - marginPx;
  const vy = v.y - marginPx;
  const vx2 = v.x + v.w + marginPx;
  const vy2 = v.y + v.h + marginPx;

  const overlaps =
    r.x < vx2 &&
    r.x + r.w > vx &&
    r.y < vy2 &&
    r.y + r.h > vy;

  return !overlaps;
}

export function isInNoEnemyZone(cellCol, safeCenterCol, radiusTiles) {
  if (!Number.isFinite(cellCol) || !Number.isFinite(safeCenterCol) || !Number.isFinite(radiusTiles) || radiusTiles < 0) {
    return false;
  }
  return Math.abs(cellCol - safeCenterCol) <= radiusTiles;
}

export function rectOverlapsSolid(world, rect, tileSize, isSolid) {
  if (!Array.isArray(world) || world.length === 0 || !Array.isArray(world[0])) return true;
  const r = readRect(rect);
  if (!r || !Number.isFinite(tileSize) || tileSize <= 0 || typeof isSolid !== 'function') {
    return true;
  }
  if (r.w <= 0 || r.h <= 0) return true;

  const height = world.length;
  const width = world[0].length;
  const worldW = width * tileSize;
  const worldH = height * tileSize;

  if (r.x < 0 || r.y < 0 || r.x + r.w > worldW || r.y + r.h > worldH) {
    return true;
  }

  const eps = 1e-9;
  const minCol = Math.floor(r.x / tileSize);
  const maxCol = Math.floor((r.x + r.w - eps) / tileSize);
  const minRow = Math.floor(r.y / tileSize);
  const maxRow = Math.floor((r.y + r.h - eps) / tileSize);

  for (let row = minRow; row <= maxRow; row += 1) {
    if (row < 0 || row >= height || !Array.isArray(world[row])) return true;
    for (let col = minCol; col <= maxCol; col += 1) {
      if (col < 0 || col >= width) return true;
      if (isSolid(world[row][col])) return true;
    }
  }
  return false;
}

export function shouldDespawn({ distPx, inView, despawnDistPx } = {}) {
  if (!Number.isFinite(distPx) || !Number.isFinite(despawnDistPx)) return false;
  return distPx > despawnDistPx && inView === false;
}

export function shouldCheckSpawn(nowMs, lastCheckMs, intervalMs, graceUntilMs) {
  if (
    !Number.isFinite(nowMs) ||
    !Number.isFinite(lastCheckMs) ||
    !Number.isFinite(intervalMs) ||
    !Number.isFinite(graceUntilMs) ||
    intervalMs <= 0
  ) {
    return false;
  }
  if (nowMs < graceUntilMs) return false;
  return nowMs - lastCheckMs >= intervalMs;
}

export function pickSpawnCandidate({
  world,
  surfaceRows,
  playerX,
  playerY,
  playerRect = null,
  enemies = [],
  enemyDefs,
  cfg,
  isSolid,
  allowedGroundIds = [1],
  viewRect,
  safeCenterCol,
  tileSize = TILE_SIZE,
  rng = Math.random,
} = {}) {
  if (!Array.isArray(world) || world.length === 0 || !Array.isArray(world[0])) return null;
  if (!Array.isArray(surfaceRows) || !enemyDefs || !cfg || typeof isSolid !== 'function') return null;
  if (!Number.isFinite(playerX) || !Number.isFinite(playerY) || !Number.isFinite(tileSize) || tileSize <= 0) {
    return null;
  }

  const randFn = typeof rng === 'function' ? rng : Math.random;
  const height = world.length;
  const width = world[0].length;
  const worldWidthPx = width * tileSize;

  const playerCol = Math.floor(playerX / tileSize);
  const playerRow = Math.floor(playerY / tileSize);
  const depthTiles = getPlayerDepthTiles(playerRow, surfaceRows, playerCol);
  const allowedKinds = getAllowedKinds(depthTiles, enemyDefs, cfg);
  if (allowedKinds.length === 0) return null;

  const capRadius = Number.isFinite(cfg.SPAWN_CAP_RADIUS_PX) ? cfg.SPAWN_CAP_RADIUS_PX : 0;
  const counts = {};
  for (const kind of allowedKinds) {
    counts[kind] = countNearby(enemies, kind, playerX, playerY, capRadius);
  }

  const kind = pickKind(allowedKinds, counts, enemyDefs, randFn);
  if (!kind) return null;

  const def = enemyDefs[kind];
  const zone = def?.spawn?.zone;
  const bodyW = Number.isFinite(def?.bodyW) ? def.bodyW : tileSize;
  const bodyH = Number.isFinite(def?.bodyH) ? def.bodyH : tileSize;

  const x = pickSpawnX(
    playerX,
    cfg.SPAWN_MIN_DIST_PX,
    cfg.SPAWN_MAX_DIST_PX,
    worldWidthPx,
    randFn,
    DEFAULT_MARGIN_TILES * tileSize
  );
  if (x === null) return null;

  const col = Math.floor(x / tileSize);
  if (isInNoEnemyZone(col, safeCenterCol, cfg.SPAWN_NO_ENEMY_RADIUS_TILES)) {
    return null;
  }

  let cell = null;
  if (zone === 'surface') {
    cell = findSurfaceSpawnCell(world, col, isSolid, allowedGroundIds, 2);
  } else if (zone === 'cave') {
    const maxDist = Number.isFinite(cfg.SPAWN_MAX_DIST_PX) ? cfg.SPAWN_MAX_DIST_PX : 0;
    const minRow = Math.max(0, Math.floor((playerY - maxDist) / tileSize));
    const maxRow = Math.min(height - 1, Math.floor((playerY + maxDist) / tileSize));
    if (minRow > maxRow) return null;
    const rowRoll = randFn();
    const safeRowRoll = Number.isFinite(rowRoll) ? Math.max(0, Math.min(0.999999999, rowRoll)) : 0;
    const row = minRow + Math.floor(safeRowRoll * (maxRow - minRow + 1));
    cell = findCaveSpawnCell(
      world,
      col,
      row,
      surfaceRows,
      cfg.BAT_SPAWN_MIN_DEPTH_TILES,
      cfg.BAT_OPEN_RADIUS_TILES
    );
  }

  if (!cell) return null;

  const spawnX = (cell.col + 0.5) * tileSize;
  const spawnY = (cell.row + 0.5) * tileSize;
  const enemyRect = {
    x: spawnX - bodyW / 2,
    y: spawnY - bodyH / 2,
    w: bodyW,
    h: bodyH,
  };

  if (viewRect && !isOutsideView(enemyRect, viewRect, cfg.SPAWN_VIEW_MARGIN_PX ?? 0)) {
    return null;
  }
  if (rectOverlapsSolid(world, enemyRect, tileSize, isSolid)) {
    return null;
  }
  if (playerRect && rectsOverlap(enemyRect, playerRect)) {
    return null;
  }

  return { kind, x: spawnX, y: spawnY };
}

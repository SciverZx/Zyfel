import { createRng } from './worldgen.js';

export function getFellResult(world, col, row, isTrunk, isLeaf, supportRadius = 2) {
  const height = world.length;
  const width = height > 0 ? world[0].length : 0;

  if (row < 0 || row >= height || col < 0 || col >= width) {
    return { trunks: [], leaves: [] };
  }
  if (!isTrunk(world[row][col])) {
    return { trunks: [], leaves: [] };
  }

  const trunks = [];
  const removedTrunkKeys = new Set();

  let topRow = row;
  for (let r = row; r >= 0; r -= 1) {
    if (!isTrunk(world[r][col])) break;
    trunks.push({ col, row: r });
    removedTrunkKeys.add(`${col},${r}`);
    topRow = r;
  }

  const minCol = Math.max(0, col - supportRadius);
  const maxCol = Math.min(width - 1, col + supportRadius);
  const minRow = Math.max(0, topRow - supportRadius);
  const maxRow = Math.min(height - 1, row + supportRadius);

  const leaves = [];
  for (let r = minRow; r <= maxRow; r += 1) {
    for (let c = minCol; c <= maxCol; c += 1) {
      if (!isLeaf(world[r][c])) continue;

      let supported = false;
      const sMinR = Math.max(0, r - supportRadius);
      const sMaxR = Math.min(height - 1, r + supportRadius);
      const sMinC = Math.max(0, c - supportRadius);
      const sMaxC = Math.min(width - 1, c + supportRadius);

      for (let sr = sMinR; sr <= sMaxR && !supported; sr += 1) {
        for (let sc = sMinC; sc <= sMaxC; sc += 1) {
          if (removedTrunkKeys.has(`${sc},${sr}`)) continue;
          if (isTrunk(world[sr][sc])) {
            supported = true;
            break;
          }
        }
      }

      if (!supported) {
        leaves.push({ col: c, row: r });
      }
    }
  }

  return { trunks, leaves };
}

export const TRUNK_BASE_FRAMES = {
  both: 0,
  left: 1,
  right: 2,
  none: 3,
};

export function getTrunkBaseFrame(variant) {
  return TRUNK_BASE_FRAMES[variant] ?? TRUNK_BASE_FRAMES.both;
}

export function getTrunkBaseVariant(world, col, row, isSolid) {
  if (!Array.isArray(world) || world.length === 0 || typeof isSolid !== 'function') {
    return 'none';
  }
  const height = world.length;
  const width = world[0]?.length ?? 0;
  if (!Number.isInteger(col) || !Number.isInteger(row)) return 'none';
  if (row < 0 || row >= height || col < 0 || col >= width) return 'none';

  const belowRow = row + 1;
  const leftCol = col - 1;
  const rightCol = col + 1;

  const hasLeft =
    leftCol >= 0 &&
    belowRow < height &&
    Boolean(isSolid(world[belowRow][leftCol])) &&
    !isSolid(world[row][leftCol]);

  const hasRight =
    rightCol < width &&
    belowRow < height &&
    Boolean(isSolid(world[belowRow][rightCol])) &&
    !isSolid(world[row][rightCol]);

  if (hasLeft && hasRight) return 'both';
  if (hasLeft) return 'left';
  if (hasRight) return 'right';
  return 'none';
}

export function buildTreeTrunkLayout({
  trunkCol,
  baseRow,
  topRow,
  seed = 1337,
  tileSize = 32,
  baseVariant = 'both',
} = {}) {
  if (!Number.isInteger(trunkCol) || !Number.isInteger(baseRow) || !Number.isInteger(topRow)) {
    return [];
  }
  if (baseRow < topRow) {
    return [];
  }

  const treeSeed = (
    (seed >>> 0) ^
    Math.imul(trunkCol + 23, 73856093) ^
    Math.imul(baseRow + 41, 83492791)
  ) >>> 0;
  const rng = createRng(treeSeed);
  const cx = trunkCol * tileSize + tileSize / 2;
  const segments = [];

  let prevMidFrame = -1;
  let midCooldown = 0;
  for (let row = baseRow; row >= topRow; row -= 1) {
    if (row === baseRow) {
      const normalizedVariant = Object.prototype.hasOwnProperty.call(TRUNK_BASE_FRAMES, baseVariant)
        ? baseVariant
        : 'both';
      segments.push({
        id: `${trunkCol},${row}:base`,
        part: 'base',
        variant: normalizedVariant,
        frame: getTrunkBaseFrame(normalizedVariant),
        col: trunkCol,
        row,
        x: cx,
        y: row * tileSize,
        originX: 0.5,
        originY: 0,
        flipX: false,
      });
    } else if (row === topRow) {
      segments.push({
        id: `${trunkCol},${row}:top`,
        part: 'top',
        frame: 0,
        col: trunkCol,
        row,
        x: cx,
        y: (row + 1) * tileSize,
        originX: 0.5,
        originY: 1,
        flipX: false,
      });
    } else {
      const roll = rng();
      let frame = 0;
      if (midCooldown > 0) {
        midCooldown -= 1;
      } else if (roll >= 0.88 && prevMidFrame !== 2) {
        frame = 2; // rare branch stub
        midCooldown = 1;
      } else if (roll >= 0.72 && prevMidFrame !== 1) {
        frame = 1; // rare knot
        midCooldown = 1;
      }
      prevMidFrame = frame;
      segments.push({
        id: `${trunkCol},${row}:mid`,
        part: 'mid',
        frame,
        col: trunkCol,
        row,
        x: cx,
        y: row * tileSize,
        originX: 0.5,
        originY: 0,
        flipX: false,
      });
    }
  }

  return segments;
}

export function getOrphanedTrunkEntries(entries, world, isTrunk) {
  if (!Array.isArray(entries) || !Array.isArray(world) || typeof isTrunk !== 'function') {
    return [];
  }
  return entries.filter((entry) => !isTrunk(world[entry.row]?.[entry.col]));
}

export function getFellDirection(chopperX, treeX) {
  if (!Number.isFinite(chopperX) || !Number.isFinite(treeX)) return 1;
  return chopperX <= treeX ? 1 : -1;
}

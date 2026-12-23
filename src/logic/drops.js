import { TILE_BY_ID } from '../data/tiles.js';

export function getDropForTile(tileId) {
  const tile = TILE_BY_ID[tileId];
  if (!tile || !tile.drop) return null;
  return { itemId: tile.drop, count: 1 };
}

export function getBonusDrops(tileDef, rng = Math.random, context = null) {
  if (!tileDef || !Array.isArray(tileDef.bonusDrops) || tileDef.bonusDrops.length === 0) {
    return [];
  }
  const results = [];
  for (const entry of tileDef.bonusDrops) {
    if (!entry || !entry.itemId) continue;
    if (Number.isFinite(entry.minDepth)) {
      const depth = context && Number.isFinite(context.depthFromSurface)
        ? context.depthFromSurface
        : null;
      if (depth === null || depth < entry.minDepth) continue;
    }
    const chance = Number(entry.chance ?? 0);
    const count = Number(entry.count ?? 1);
    if (chance > 0 && count > 0 && rng() < chance) {
      results.push({ itemId: entry.itemId, count });
    }
  }
  return results;
}

export function isInRange(drop, player, radius) {
  const dx = player.x - drop.x;
  const dy = player.y - drop.y;
  return Math.hypot(dx, dy) <= radius;
}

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

export function shouldDespawn(ageSeconds, lifetime) {
  return ageSeconds >= lifetime;
}

export function getEnemyDrops(dropTable, rng = Math.random) {
  if (!Array.isArray(dropTable) || dropTable.length === 0) {
    return [];
  }
  const randFn = typeof rng === 'function' ? rng : Math.random;
  const results = [];

  for (const entry of dropTable) {
    if (!entry || typeof entry.itemId !== 'string' || entry.itemId.length === 0) continue;
    const chance = entry.chance;
    const min = entry.min;
    const max = entry.max;
    if (!Number.isFinite(chance) || chance < 0 || chance > 1) continue;
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min) continue;

    if (chance > 0) {
      const roll = randFn();
      if (Number.isFinite(roll) && roll < chance) {
        const countRoll = randFn();
        const safeCountRoll = Number.isFinite(countRoll)
          ? Math.max(0, Math.min(0.999999999, countRoll))
          : 0;
        const count = min + Math.floor(safeCountRoll * (max - min + 1));
        results.push({ itemId: entry.itemId, count });
      }
    }
  }
  return results;
}

export function validateDropTable(dropTable, items) {
  if (dropTable === undefined || dropTable === null) return [];
  if (!Array.isArray(dropTable)) {
    return ['Tabel drop harus berupa array'];
  }
  const errors = [];
  const itemMap = items && typeof items === 'object' ? items : {};

  dropTable.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(`Entri drop [${idx}] tidak valid`);
      return;
    }
    if (typeof entry.itemId !== 'string' || entry.itemId.length === 0) {
      errors.push(`Entri drop [${idx}]: itemId harus berupa string tidak kosong`);
    } else if (!Object.prototype.hasOwnProperty.call(itemMap, entry.itemId)) {
      errors.push(`Entri drop [${idx}]: itemId '${entry.itemId}' tidak ditemukan di items`);
    }
    if (!Number.isFinite(entry.chance) || entry.chance < 0 || entry.chance > 1) {
      errors.push(`Entri drop [${idx}]: chance harus angka dalam rentang 0..1`);
    }
    if (!Number.isInteger(entry.min) || entry.min < 1) {
      errors.push(`Entri drop [${idx}]: min harus bilangan bulat >= 1`);
    }
    if (!Number.isInteger(entry.max) || (Number.isInteger(entry.min) && entry.max < entry.min)) {
      errors.push(`Entri drop [${idx}]: max harus bilangan bulat >= min`);
    }
  });

  return errors;
}

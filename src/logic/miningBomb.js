export const BOMB_FUSE_MS = 1200;
export const BOMB_RADIUS_TILES = 2;
export const BOMB_DAMAGE = 25;

const PROTECTED_TILE_KEYS = new Set(['workbench', 'furnace']);

export function createThrownBomb({
  tx,
  ty,
  nowMs = 0,
  pickaxeTier = 0,
  fuseMs = BOMB_FUSE_MS,
  radius = BOMB_RADIUS_TILES,
  damage = BOMB_DAMAGE,
}) {
  return {
    tx: Math.floor(tx),
    ty: Math.floor(ty),
    detonateAtMs: nowMs + Math.max(0, fuseMs),
    pickaxeTier: Number.isFinite(pickaxeTier) ? pickaxeTier : 0,
    radius: Number.isFinite(radius) && radius >= 0 ? radius : BOMB_RADIUS_TILES,
    damage: Number.isFinite(damage) && damage >= 0 ? damage : BOMB_DAMAGE,
  };
}

export function isBombReady(bomb, nowMs) {
  if (!bomb || !Number.isFinite(nowMs)) return false;
  return nowMs >= bomb.detonateAtMs;
}

export function canBombBreakTile(tileDef, pickaxeTier = 0) {
  if (!tileDef || !tileDef.minable) return false;
  if (PROTECTED_TILE_KEYS.has(tileDef.key)) return false;
  const minTier = Number.isFinite(tileDef.minTier) ? tileDef.minTier : 0;
  return pickaxeTier >= minTier;
}

export function getBlastTileCoords(centerTx, centerTy, radius = BOMB_RADIUS_TILES) {
  const r = Math.max(0, Math.floor(radius));
  const rSq = r * r;
  const coords = [];
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      if (dx * dx + dy * dy <= rSq) {
        coords.push({ tx: centerTx + dx, ty: centerTy + dy });
      }
    }
  }
  return coords;
}

export function resolveBombExplosion(bomb, { getTileDef, entities = [] } = {}) {
  const brokenTiles = [];
  if (typeof getTileDef === 'function') {
    for (const { tx, ty } of getBlastTileCoords(bomb.tx, bomb.ty, bomb.radius)) {
      const tileDef = getTileDef(tx, ty);
      if (canBombBreakTile(tileDef, bomb.pickaxeTier)) {
        brokenTiles.push({ tx, ty, drop: tileDef.drop ?? null });
      }
    }
  }

  const damagedEntities = [];
  const rSq = bomb.radius * bomb.radius;
  for (const entity of entities) {
    if (!entity || !Number.isFinite(entity.tx) || !Number.isFinite(entity.ty)) continue;
    const dx = entity.tx - bomb.tx;
    const dy = entity.ty - bomb.ty;
    if (dx * dx + dy * dy <= rSq) {
      damagedEntities.push({
        id: entity.id,
        damage: bomb.damage,
        distTiles: Math.sqrt(dx * dx + dy * dy),
      });
    }
  }

  return {
    centerTx: bomb.tx,
    centerTy: bomb.ty,
    brokenTiles,
    damagedEntities,
  };
}

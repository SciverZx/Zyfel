export const GRAPPLE_MAX_RANGE_TILES = 8;
export const GRAPPLE_COOLDOWN_MS = 600;

export function canFireGrapple(lastFiredAtMs, nowMs, cooldownMs = GRAPPLE_COOLDOWN_MS) {
  if (!Number.isFinite(nowMs)) return false;
  if (!Number.isFinite(lastFiredAtMs) || lastFiredAtMs < 0) return true;
  return nowMs - lastFiredAtMs >= cooldownMs;
}

export function findGrappleTarget({
  originTx,
  originTy,
  dirX,
  dirY,
  isSolidTile,
  maxRangeTiles = GRAPPLE_MAX_RANGE_TILES,
  stepTiles = 0.25,
}) {
  const len = Math.hypot(dirX, dirY);
  if (len <= 0 || typeof isSolidTile !== 'function') {
    return { hit: false, tx: null, ty: null, distanceTiles: 0 };
  }
  const nx = dirX / len;
  const ny = dirY / len;
  const safeRange = Math.max(0, maxRangeTiles);
  const safeStep = Math.max(0.05, stepTiles);

  for (let d = safeStep; d <= safeRange; d += safeStep) {
    const tx = Math.floor(originTx + nx * d);
    const ty = Math.floor(originTy + ny * d);
    if (isSolidTile(tx, ty)) {
      return { hit: true, tx, ty, distanceTiles: d };
    }
  }
  return { hit: false, tx: null, ty: null, distanceTiles: safeRange };
}

export function getGrapplePullVelocity({ originTx, originTy, targetTx, targetTy, speed = 12 }) {
  const dx = targetTx - originTx;
  const dy = targetTy - originTy;
  const len = Math.hypot(dx, dy);
  if (len <= 0 || !Number.isFinite(speed) || speed <= 0) {
    return { vx: 0, vy: 0 };
  }
  return {
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
  };
}

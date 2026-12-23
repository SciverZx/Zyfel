/**
 * Pure player movement helpers (no Phaser dependency):
 * - Smooth horizontal acceleration / deceleration
 * - Corner nudge when jumping against a ceiling edge
 */

export function stepHorizontalVelocity({
  currentVx = 0,
  targetVx = 0,
  dtSec = 0,
  onGround = true,
  groundAccel = 1400,
  groundDecel = 1800,
  airAccel = 900,
  airDecel = 600,
}) {
  if (!Number.isFinite(dtSec) || dtSec <= 0) {
    return currentVx;
  }
  const accelerating = targetVx !== 0 && (currentVx === 0 || Math.sign(targetVx) === Math.sign(currentVx));
  const rate = onGround
    ? (accelerating ? groundAccel : groundDecel)
    : (accelerating ? airAccel : airDecel);

  const maxDelta = rate * dtSec;
  const diff = targetVx - currentVx;
  if (Math.abs(diff) <= maxDelta) {
    return targetVx;
  }
  return currentVx + Math.sign(diff) * maxDelta;
}

/**
 * Checks if a jumping player barely clipped the left or right corner of a solid ceiling tile.
 * Returns a horizontal nudge in pixels (positive = right, negative = left), or 0 if no nudge applies.
 */
export function computeCeilingCornerNudge({
  bodyX,
  bodyY,
  bodyW,
  tileSize,
  maxNudgePx = 6,
  isSolidAt,
}) {
  if (typeof isSolidAt !== 'function' || !Number.isFinite(tileSize) || tileSize <= 0) {
    return 0;
  }
  const checkRow = Math.floor((bodyY - 1) / tileSize);
  const leftCol = Math.floor(bodyX / tileSize);
  const rightCol = Math.floor((bodyX + bodyW - 0.001) / tileSize);
  if (leftCol === rightCol) {
    return 0;
  }

  const leftBlocked = Boolean(isSolidAt(leftCol, checkRow));
  const rightBlocked = Boolean(isSolidAt(rightCol, checkRow));

  if (leftBlocked && !rightBlocked) {
    const overlapPx = (leftCol + 1) * tileSize - bodyX;
    if (overlapPx > 0 && overlapPx <= maxNudgePx) {
      return overlapPx;
    }
  } else if (rightBlocked && !leftBlocked) {
    const overlapPx = bodyX + bodyW - rightCol * tileSize;
    if (overlapPx > 0 && overlapPx <= maxNudgePx) {
      return -overlapPx;
    }
  }
  return 0;
}

export function createFallState() {
  return {
    active: false,
    peakY: null,
  };
}

export function resetFallState(state) {
  if (!state) return createFallState();
  state.active = false;
  state.peakY = null;
  return state;
}

export function calculateFallDamage(
  fallDistPx,
  { tileSize = 32, safeTiles = 6, damagePerTile = 8 } = {}
) {
  if (
    !Number.isFinite(fallDistPx) ||
    fallDistPx <= 0 ||
    !Number.isFinite(tileSize) ||
    tileSize <= 0 ||
    !Number.isFinite(safeTiles) ||
    !Number.isFinite(damagePerTile) ||
    damagePerTile <= 0
  ) {
    return 0;
  }
  const fallTiles = fallDistPx / tileSize;
  const excess = fallTiles - safeTiles;
  if (excess <= 1e-6) return 0;
  return Math.ceil(excess - 1e-6) * damagePerTile;
}

export function stepFallTracker(
  state,
  {
    feetY,
    onGround = false,
    inLeaves = false,
    tileSize = 32,
    safeTiles = 6,
    damagePerTile = 8,
  } = {}
) {
  if (!state) state = createFallState();
  if (!Number.isFinite(feetY)) {
    return { state, damage: 0, landed: false, fallTiles: 0 };
  }

  if (inLeaves) {
    resetFallState(state);
    return { state, damage: 0, landed: false, fallTiles: 0 };
  }

  if (onGround) {
    if (state.active && Number.isFinite(state.peakY)) {
      const fallDistPx = Math.max(0, feetY - state.peakY);
      const fallTiles = tileSize > 0 ? fallDistPx / tileSize : 0;
      const damage = calculateFallDamage(fallDistPx, { tileSize, safeTiles, damagePerTile });
      resetFallState(state);
      return { state, damage, landed: true, fallTiles };
    }
    resetFallState(state);
    return { state, damage: 0, landed: false, fallTiles: 0 };
  }

  if (!state.active || !Number.isFinite(state.peakY)) {
    state.active = true;
    state.peakY = feetY;
  } else if (feetY < state.peakY) {
    state.peakY = feetY;
  }

  return { state, damage: 0, landed: false, fallTiles: 0 };
}

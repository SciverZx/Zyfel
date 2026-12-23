import { stepFallTracker, resetFallState } from './fallDamage.js';

export function createWallSlideState() {
  return {
    active: false,
    wallDir: 0, // -1 left wall, 1 right wall, 0 none
  };
}

export function resetWallSlideState(state) {
  if (!state) return createWallSlideState();
  state.active = false;
  state.wallDir = 0;
  return state;
}

export function canStartOrContinueWallSlide({
  onGround = false,
  velY = 0,
  crouchHeld = false,
  moveDir = 0,
  touchingLeft = false,
  touchingRight = false,
  inLeaves = false,
} = {}) {
  if (onGround || crouchHeld || inLeaves) return 0;
  if (!Number.isFinite(velY) || velY <= 0) return 0;
  if (moveDir < 0 && touchingLeft) return -1;
  if (moveDir > 0 && touchingRight) return 1;
  return 0;
}

export function getWallSlideMaxFallSpeed(baseMaxFallSpeed, factor = 0.2) {
  if (!Number.isFinite(baseMaxFallSpeed) || baseMaxFallSpeed <= 0) return 0;
  const safeFactor = Number.isFinite(factor) && factor >= 0 ? Math.min(1, factor) : 0.2;
  return baseMaxFallSpeed * safeFactor;
}

export function stepWallSlide({
  wallState,
  fallState,
  onGround = false,
  velY = 0,
  crouchHeld = false,
  moveDir = 0,
  touchingLeft = false,
  touchingRight = false,
  inLeaves = false,
  feetY = 0,
  tileSize = 32,
  safeTiles = 6,
  damagePerTile = 8,
  baseMaxFallSpeed = 450,
  slideSpeedFactor = 0.2,
} = {}) {
  if (!wallState) wallState = createWallSlideState();
  const prevActive = Boolean(wallState.active);
  const nextWallDir = canStartOrContinueWallSlide({
    onGround,
    velY,
    crouchHeld,
    moveDir,
    touchingLeft,
    touchingRight,
    inLeaves,
  });

  if (nextWallDir !== 0) {
    let grabDamage = 0;
    let grabbed = false;
    let fallTiles = 0;

    if (!prevActive) {
      // Starting grip: compute fall damage from peak to grip point
      grabbed = true;
      const grabRes = stepFallTracker(fallState, {
        feetY,
        onGround: true,
        inLeaves,
        tileSize,
        safeTiles,
        damagePerTile,
      });
      grabDamage = grabRes.damage;
      fallTiles = grabRes.fallTiles;
    }

    // While sliding down the wall, fall tracker stays reset
    resetFallState(fallState);
    wallState.active = true;
    wallState.wallDir = nextWallDir;

    const maxSlideVy = getWallSlideMaxFallSpeed(baseMaxFallSpeed, slideSpeedFactor);
    return {
      wallState,
      fallState,
      active: true,
      wallDir: nextWallDir,
      grabbed,
      released: false,
      grabDamage,
      landDamage: 0,
      fallTiles,
      clampedVelY: Math.min(velY, maxSlideVy),
    };
  }

  // Not wall sliding
  const released = prevActive;
  wallState.active = false;
  wallState.wallDir = 0;

  if (released && !onGround) {
    // Release mid-air: start a fresh fall count from the release point
    resetFallState(fallState);
  }

  const fallRes = stepFallTracker(fallState, {
    feetY,
    onGround,
    inLeaves,
    tileSize,
    safeTiles,
    damagePerTile,
  });

  return {
    wallState,
    fallState,
    active: false,
    wallDir: 0,
    grabbed: false,
    released,
    grabDamage: 0,
    landDamage: fallRes.damage,
    fallTiles: fallRes.fallTiles,
    clampedVelY: velY,
  };
}

export function getWallSlideSpriteCenterX({
  bodyLeft = 0,
  bodyRight = 0,
  wallDir = 1,
  frameW = 32,
  contactX = 25,
} = {}) {
  const halfW = frameW / 2;
  if (wallDir < 0) {
    // flipX=true: pixel `contactX` mirrors to `frameW - 1 - contactX`, aligned flush to bodyLeft
    const mirroredLeftEdge = frameW - 1 - contactX;
    return bodyLeft - mirroredLeftEdge + halfW;
  }
  // flipX=false: rightmost opaque pixel `contactX` sits flush at bodyRight - 1
  return bodyRight - (contactX + 1) + halfW;
}

export function getWallSlideDustPoint({
  bodyLeft = 0,
  bodyRight = 0,
  spriteTopY = 0,
  wallDir = 1,
  footY = 50,
} = {}) {
  return {
    x: wallDir < 0 ? bodyLeft : bodyRight,
    y: spriteTopY + footY,
  };
}

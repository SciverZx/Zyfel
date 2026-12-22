const STAND_EPS = 0.5;

export function canStand(world, feetCenterX, feetBottomY, standW, standH, tileSize, isSolid) {
  if (!world || world.length === 0 || !world[0]) return false;
  const height = world.length;
  const width = world[0].length;

  const minX = feetCenterX - standW / 2 + STAND_EPS;
  const maxX = feetCenterX + standW / 2 - STAND_EPS;
  const minY = feetBottomY - standH + STAND_EPS;
  const maxY = feetBottomY - STAND_EPS;

  const colStart = Math.floor(minX / tileSize);
  const colEnd = Math.floor(maxX / tileSize);
  const rowStart = Math.floor(minY / tileSize);
  const rowEnd = Math.floor(maxY / tileSize);

  for (let row = rowStart; row <= rowEnd; row++) {
    for (let col = colStart; col <= colEnd; col++) {
      if (col < 0 || col >= width || row < 0 || row >= height) {
        return false;
      }
      if (isSolid(world[row][col])) {
        return false;
      }
    }
  }

  return true;
}

export function nextStance({ stance, onGround, crouchHeld, canStand: standAllowed }) {
  if (stance === 'stand') {
    return onGround && crouchHeld ? 'crouch' : 'stand';
  }
  if (stance === 'crouch') {
    return !crouchHeld && standAllowed ? 'stand' : 'crouch';
  }
  return 'stand';
}

export function getMoveSpeed(stance, baseSpeed, crawlFactor) {
  return stance === 'crouch' ? baseSpeed * crawlFactor : baseSpeed;
}

export function canJump(stance, onGround) {
  return stance === 'stand' && Boolean(onGround);
}

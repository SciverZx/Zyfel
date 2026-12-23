import {
  TILE_SIZE,
  MERCHANT_OFFSET_TILES_X,
  MERCHANT_HEIGHT,
  MERCHANT_BODY_W,
  MERCHANT_BODY_H,
  MERCHANT_BODY_OFFSET_Y,
  MERCHANT_INTERACT_RANGE_PX,
} from '../config.js';
import { findSurfaceRow } from './worldgen.js';

export function findMerchantSpawnPos({
  world,
  spawnCol,
  offsetTilesX = MERCHANT_OFFSET_TILES_X,
  tileSize = TILE_SIZE,
  bodyH = MERCHANT_BODY_H,
  bodyOffsetY = MERCHANT_BODY_OFFSET_Y,
  height = MERCHANT_HEIGHT,
  findSurfaceRowFn = findSurfaceRow,
} = {}) {
  if (!world || world.length === 0 || !world[0]) {
    return { col: 0, row: 0, x: 0, y: 0 };
  }
  const width = world[0].length;
  const rawCol = Math.floor((Number.isFinite(spawnCol) ? spawnCol : Math.floor(width / 2)) + offsetTilesX);
  const col = Math.max(1, Math.min(width - 2, rawCol));
  const surfaceRow = findSurfaceRowFn(world, col);
  const x = col * tileSize + tileSize / 2;
  const y = surfaceRow * tileSize - (bodyOffsetY + bodyH - height / 2);
  return { col, row: surfaceRow, x, y };
}

export function isPlayerNearMerchant(playerRect, merchantRect, rangePx = MERCHANT_INTERACT_RANGE_PX) {
  if (!playerRect || !merchantRect) return false;
  if (!Number.isFinite(rangePx) || rangePx < 0) return false;
  const px = playerRect.x + playerRect.w / 2;
  const py = playerRect.y + playerRect.h / 2;
  const mx = merchantRect.x + merchantRect.w / 2;
  const my = merchantRect.y + merchantRect.h / 2;
  if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(mx) || !Number.isFinite(my)) {
    return false;
  }
  const dx = px - mx;
  const dy = py - my;
  return dx * dx + dy * dy <= rangePx * rangePx;
}

export function canInteractWithMerchant({
  near = false,
  isDead = false,
  panelOpen = false,
  isDeadFlow = false,
} = {}) {
  return Boolean(near) && !isDead && !panelOpen && !isDeadFlow;
}

export function getMerchantAvoidRects(merchant) {
  if (!merchant || merchant.destroyed || typeof merchant.getRect !== 'function') {
    return [];
  }
  const rect = merchant.getRect();
  if (!rect || !Number.isFinite(rect.w) || !Number.isFinite(rect.h) || rect.w <= 0 || rect.h <= 0) {
    return [];
  }
  return [rect];
}

export function getMerchantBodyBounds() {
  return { w: MERCHANT_BODY_W, h: MERCHANT_BODY_H };
}

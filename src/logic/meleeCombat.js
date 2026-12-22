import { rectsOverlap } from './building.js';
import { getAttackDamage } from './combat.js';
import {
  HAND_DAMAGE,
  HAND_REACH_PX,
  HAND_HIT_HEIGHT_PX,
  HAND_KNOCKBACK,
} from '../config.js';

export { rectsOverlap };

const HITBOX_VERTICAL_MARGIN_PX = 8;

export function getAttackHitbox({ bodyRect, facing = 1, reachPx = 0, hitHeightPx = 0 }) {
  if (!bodyRect) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }
  const w = Number.isFinite(reachPx) && reachPx > 0 ? reachPx : 0;
  const maxH = bodyRect.h + HITBOX_VERTICAL_MARGIN_PX * 2;
  const rawH = Number.isFinite(hitHeightPx) && hitHeightPx > 0 ? hitHeightPx : 0;
  const h = Math.min(rawH, Math.max(0, maxH));
  const centerY = bodyRect.y + bodyRect.h / 2;
  const y = centerY - h / 2;
  const x = facing < 0 ? bodyRect.x - w : bodyRect.x + bodyRect.w;
  return { x, y, w, h };
}

export function createSwingHitTracker() {
  return {
    swingId: 0,
    hitBySwing: new Map(),
  };
}

export function startSwing(tracker) {
  if (!tracker) return tracker;
  tracker.swingId += 1;
  tracker.hitBySwing.clear();
  return tracker;
}

export function canHit(tracker, enemyId) {
  if (!tracker || enemyId === undefined || enemyId === null) return false;
  return tracker.hitBySwing.get(enemyId) !== tracker.swingId;
}

export function markHit(tracker, enemyId) {
  if (!tracker || enemyId === undefined || enemyId === null) return tracker;
  tracker.hitBySwing.set(enemyId, tracker.swingId);
  return tracker;
}

export function selectHits({ hitbox, enemies, tracker, maxTargets = 3 }) {
  if (!hitbox || !Array.isArray(enemies) || enemies.length === 0 || maxTargets <= 0) {
    return [];
  }
  const hcx = hitbox.x + hitbox.w / 2;
  const hcy = hitbox.y + hitbox.h / 2;

  const hits = [];
  for (const enemy of enemies) {
    if (!enemy || !enemy.alive || !enemy.rect) continue;
    if (tracker && !canHit(tracker, enemy.id)) continue;
    if (!rectsOverlap(hitbox, enemy.rect)) continue;
    const ecx = enemy.rect.x + enemy.rect.w / 2;
    const ecy = enemy.rect.y + enemy.rect.h / 2;
    const dx = ecx - hcx;
    const dy = ecy - hcy;
    hits.push({ enemy, distSq: dx * dx + dy * dy });
  }

  hits.sort((a, b) => a.distSq - b.distSq);
  return hits.slice(0, maxTargets).map((entry) => entry.enemy);
}

export function getEnemyKnockback({
  enemyX,
  playerX,
  speed = 0,
  speedY = 0,
  fallbackDir = 1,
  knockbackResist = 1,
}) {
  const diff = Number.isFinite(enemyX) && Number.isFinite(playerX) ? enemyX - playerX : 0;
  let dir;
  if (diff > 0) {
    dir = 1;
  } else if (diff < 0) {
    dir = -1;
  } else {
    dir = fallbackDir < 0 ? -1 : 1;
  }
  const resist = Number.isFinite(knockbackResist)
    ? Math.max(0, Math.min(1, knockbackResist))
    : 1;
  const rawVx = dir * (Number.isFinite(speed) ? speed : 0) * resist;
  const rawVy = -(Number.isFinite(speedY) ? speedY : 0) * resist;
  return {
    vx: rawVx === 0 ? 0 : rawVx,
    vy: rawVy === 0 ? 0 : rawVy,
  };
}

export function formatDamageText(amount, { crit = false } = {}) {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '';
  }
  const val = Math.max(1, Math.round(amount));
  return crit ? `${val}` : `${val}`;
}

export function getAttackProfile(itemId, items, config = {}) {
  const handDamage = config.HAND_DAMAGE ?? HAND_DAMAGE;
  const handReachPx = config.HAND_REACH_PX ?? HAND_REACH_PX;
  const handHitHeightPx = config.HAND_HIT_HEIGHT_PX ?? HAND_HIT_HEIGHT_PX;
  const handKnockback = config.HAND_KNOCKBACK ?? HAND_KNOCKBACK;

  const def = itemId && items ? items[itemId] : null;
  const hasWeaponDamage = Boolean(def && Number.isFinite(def.damage) && def.damage > 0);
  if (!hasWeaponDamage) {
    return {
      damage: handDamage,
      reachPx: handReachPx,
      hitHeightPx: handHitHeightPx,
      knockback: handKnockback,
    };
  }

  return {
    damage: getAttackDamage(itemId, items, handDamage),
    reachPx: Number.isFinite(def.reachPx) && def.reachPx > 0 ? def.reachPx : handReachPx,
    hitHeightPx: Number.isFinite(def.hitHeightPx) && def.hitHeightPx > 0 ? def.hitHeightPx : handHitHeightPx,
    knockback: Number.isFinite(def.knockback) && def.knockback >= 0 ? def.knockback : handKnockback,
  };
}

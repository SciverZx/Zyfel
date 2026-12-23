import { countItem, removeItem } from './inventory.js';

const DEFAULT_ENEMY_NAMES = {
  slime: 'Slime',
  cave_bat: 'Kelelawar Gua',
};

export function getDeathPenalty(coinCount, rate) {
  if (!Number.isFinite(coinCount) || !Number.isFinite(rate)) return 0;
  if (coinCount <= 0 || rate <= 0) return 0;
  const safeCount = Math.floor(coinCount);
  if (safeCount <= 0) return 0;
  const loss = Math.floor(safeCount * rate);
  return Math.max(0, Math.min(safeCount, loss));
}

export function applyDeathPenalty(inv, coinItemId, rate) {
  if (!inv || !Array.isArray(inv.slots) || typeof coinItemId !== 'string' || coinItemId.length === 0) {
    return { lost: 0, remaining: 0 };
  }
  const current = countItem(inv, coinItemId);
  const lost = getDeathPenalty(current, rate);
  if (lost <= 0) {
    return { lost: 0, remaining: current };
  }
  removeItem(inv, coinItemId, lost);
  return { lost, remaining: current - lost };
}

export function getEnemiesToClear(enemies, center, radiusPx) {
  if (
    !Array.isArray(enemies) ||
    !center ||
    !Number.isFinite(center.x) ||
    !Number.isFinite(center.y) ||
    !Number.isFinite(radiusPx) ||
    radiusPx < 0
  ) {
    return [];
  }
  const ids = [];
  for (const enemy of enemies) {
    if (!enemy || enemy.alive !== true) continue;
    if (enemy.kind === 'dummy' || enemy.noAutoDespawn === true) continue;
    if (!Number.isFinite(enemy.x) || !Number.isFinite(enemy.y)) continue;
    if (Math.hypot(enemy.x - center.x, enemy.y - center.y) <= radiusPx) {
      ids.push(enemy.id);
    }
  }
  return ids;
}

export function formatKilledBy(kind, names = DEFAULT_ENEMY_NAMES) {
  if (kind === 'fall') {
    return 'Mati karena jatuh';
  }
  if (
    typeof kind === 'string' &&
    names &&
    typeof names === 'object' &&
    Object.prototype.hasOwnProperty.call(names, kind) &&
    typeof names[kind] === 'string' &&
    names[kind].length > 0
  ) {
    return `Dikalahkan oleh ${names[kind]}`;
  }
  return 'Kamu pingsan';
}

export function formatCoinLoss(lost) {
  if (Number.isFinite(lost) && lost > 0) {
    return `Kehilangan ${Math.floor(lost)} koin`;
  }
  return 'Tidak ada koin yang hilang';
}

export function canAcceptGameOverInput(nowMs, shownAtMs, delayMs) {
  if (!Number.isFinite(nowMs) || !Number.isFinite(shownAtMs) || !Number.isFinite(delayMs)) {
    return false;
  }
  return nowMs - shownAtMs >= delayMs;
}

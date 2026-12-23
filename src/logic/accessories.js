export const BASE_REGEN_DELAY_MS = 6000;
export const BASE_REGEN_PER_SEC = 2;
export const REGEN_CHARM_DELAY_MS = 3500;
export const REGEN_CHARM_PER_SEC = 3;
export const MERCHANT_RING_SELL_BONUS = 0.15;
export const DAMAGE_PENDANT_BONUS = 0.25;

export function hasEquippedAccessory(equipped, itemId) {
  if (!equipped || !itemId) return false;
  if (equipped instanceof Set) return equipped.has(itemId);
  if (Array.isArray(equipped)) return equipped.includes(itemId);
  if (typeof equipped === 'object') return Object.values(equipped).includes(itemId);
  return false;
}

export function getMeleeDamageMultiplier(equipped = []) {
  return hasEquippedAccessory(equipped, 'damage_pendant')
    ? 1 + DAMAGE_PENDANT_BONUS
    : 1;
}

export function getRegenConfig(equipped = []) {
  if (hasEquippedAccessory(equipped, 'regen_charm')) {
    return {
      delayMs: REGEN_CHARM_DELAY_MS,
      perSec: REGEN_CHARM_PER_SEC,
    };
  }
  return {
    delayMs: BASE_REGEN_DELAY_MS,
    perSec: BASE_REGEN_PER_SEC,
  };
}

export function getMerchantSellPrice(baseSellPrice, buyPrice = null, equipped = []) {
  if (!Number.isFinite(baseSellPrice) || baseSellPrice <= 0) return null;
  const hasRing = hasEquippedAccessory(equipped, 'merchant_ring');
  const raw = hasRing
    ? Math.max(1, Math.round(baseSellPrice * (1 + MERCHANT_RING_SELL_BONUS)))
    : Math.max(1, Math.round(baseSellPrice));
  if (Number.isFinite(buyPrice) && buyPrice > 0) {
    return Math.min(raw, Math.max(1, Math.floor(buyPrice) - 1));
  }
  return raw;
}

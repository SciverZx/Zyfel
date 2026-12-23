export const BASE_REGEN_DELAY_MS = 6000;
export const BASE_REGEN_PER_SEC = 2;
export const REGEN_CHARM_DELAY_MS = 3500;
export const REGEN_CHARM_PER_SEC = 3;

export function hasEquippedAccessory(equipped, itemId) {
  if (!equipped || !itemId) return false;
  if (equipped instanceof Set) return equipped.has(itemId);
  if (Array.isArray(equipped)) return equipped.includes(itemId);
  if (typeof equipped === 'object') return Object.values(equipped).includes(itemId);
  return false;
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

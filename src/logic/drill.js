export const DRILL_MAX_CHARGE = 100;
export const DRILL_COAL_CHARGE = 25;

export function createDrillCharge(maxCharge = DRILL_MAX_CHARGE) {
  const safeMax = Number.isFinite(maxCharge) && maxCharge > 0 ? Math.floor(maxCharge) : DRILL_MAX_CHARGE;
  return { charge: safeMax, maxCharge: safeMax };
}

export function consumeDrillCharge(state, amount = 1) {
  if (!state || !Number.isFinite(amount) || amount <= 0) {
    return { state, ok: false };
  }
  const current = Number.isFinite(state.charge) ? state.charge : 0;
  if (current <= 0) {
    return { state: { ...state, charge: 0 }, ok: false };
  }
  return {
    state: { ...state, charge: Math.max(0, current - amount) },
    ok: true,
  };
}

export function rechargeDrillWithCoal(state, coalCount = 1, chargePerCoal = DRILL_COAL_CHARGE) {
  if (!state || !Number.isInteger(coalCount) || coalCount <= 0) {
    return { state, usedCoal: 0, gained: 0 };
  }
  const maxCharge = Number.isFinite(state.maxCharge) && state.maxCharge > 0 ? state.maxCharge : DRILL_MAX_CHARGE;
  const current = Number.isFinite(state.charge) ? state.charge : 0;
  if (current >= maxCharge) {
    return { state, usedCoal: 0, gained: 0 };
  }
  const needed = maxCharge - current;
  const usedCoal = Math.min(coalCount, Math.ceil(needed / chargePerCoal));
  const nextCharge = Math.min(maxCharge, current + usedCoal * chargePerCoal);
  return {
    state: { ...state, charge: nextCharge, maxCharge },
    usedCoal,
    gained: nextCharge - current,
  };
}

export function getEffectiveDrillPower(tool, state) {
  if (!tool) return 0;
  if (!tool.usesCharge) return tool.power;
  if (!state || !Number.isFinite(state.charge) || state.charge <= 0) return 0;
  return tool.power;
}

export const FERTILIZER_TIME_CUT_RATIO = 0.4;

export function canApplyFertilizer(crop, nowMs) {
  if (!crop || crop.fertilized) return false;
  if (!Number.isFinite(nowMs)) return false;
  if (!Number.isFinite(crop.plantedAtMs) || !Number.isFinite(crop.growDurationMs)) return false;
  const readyAtMs = crop.plantedAtMs + crop.growDurationMs;
  return nowMs < readyAtMs;
}

export function applyFertilizer(crop, nowMs, ratio = FERTILIZER_TIME_CUT_RATIO) {
  if (!canApplyFertilizer(crop, nowMs)) {
    return { applied: false, crop, savedMs: 0 };
  }
  const safeRatio = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : FERTILIZER_TIME_CUT_RATIO;
  const readyAtMs = crop.plantedAtMs + crop.growDurationMs;
  const remainingMs = readyAtMs - nowMs;
  const savedMs = Math.round(remainingMs * safeRatio);
  const nextGrowDurationMs = Math.max(nowMs - crop.plantedAtMs, crop.growDurationMs - savedMs);

  return {
    applied: true,
    crop: {
      ...crop,
      growDurationMs: nextGrowDurationMs,
      fertilized: true,
    },
    savedMs,
  };
}

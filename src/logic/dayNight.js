import {
  DAY_CYCLE_DURATION_SEC,
  DAY_START_HOUR,
  DAY_SUN_MIN_LIGHT,
  LIGHT_SURFACE_SUN,
} from '../config.js';

const MINUTES_PER_DAY = 24 * 60;

const SKY_KEYFRAMES = [
  // [hour, top, upperMid, lowerMid, horizon, cloudTint]
  { hour: 0.0, top: 0x070818, upper: 0x0f122e, lower: 0x1a1c46, horizon: 0x262458, cloud: 0x383e6e },
  { hour: 4.5, top: 0x0c0f28, upper: 0x1b1e46, lower: 0x352b5e, horizon: 0x5c3e6e, cloud: 0x62507c },
  { hour: 5.5, top: 0x2c2e68, upper: 0x704a78, lower: 0xd87a68, horizon: 0xf8c472, cloud: 0xf8d2a0 },
  { hour: 7.0, top: 0x367cd6, upper: 0x5aa6ee, lower: 0x8ed0ff, horizon: 0xd8f0ff, cloud: 0xffffff },
  { hour: 12.0, top: 0x2466c8, upper: 0x4292e8, lower: 0x78c4fa, horizon: 0xbce6ff, cloud: 0xffffff },
  { hour: 15.5, top: 0x2e72cc, upper: 0x529ce4, lower: 0x90c8f4, horizon: 0xebe4c8, cloud: 0xfff8e6 },
  { hour: 17.5, top: 0x2e2860, upper: 0x7e3e6e, lower: 0xe06c48, horizon: 0xf8b858, cloud: 0xffba82 },
  { hour: 19.0, top: 0x0c102a, upper: 0x161a3e, lower: 0x242656, horizon: 0x34346a, cloud: 0x4a5080 },
  { hour: 21.0, top: 0x070818, upper: 0x0f122e, lower: 0x1a1c46, horizon: 0x262458, cloud: 0x383e6e },
  { hour: 24.0, top: 0x070818, upper: 0x0f122e, lower: 0x1a1c46, horizon: 0x262458, cloud: 0x383e6e },
];

export function lerpColorInt(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return (r << 16) | (g << 8) | b;
}

export function formatClockAMPM(hour24, minute) {
  const h24 = ((Math.floor(hour24) % 24) + 24) % 24;
  const min = ((Math.floor(minute) % 60) + 60) % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const hh = String(h12).padStart(2, '0');
  const mm = String(min).padStart(2, '0');
  return {
    hour12: h12,
    minute: min,
    period,
    formatted: `${hh}:${mm} ${period}`,
  };
}

export function getPhaseForHour(hour24Float) {
  const h = ((hour24Float % 24) + 24) % 24;
  if (h >= 5 && h < 7) return { phase: 'fajar', phaseLabel: 'Fajar' };
  if (h >= 7 && h < 11) return { phase: 'pagi', phaseLabel: 'Pagi' };
  if (h >= 11 && h < 15) return { phase: 'siang', phaseLabel: 'Siang' };
  if (h >= 15 && h < 17) return { phase: 'sore', phaseLabel: 'Sore' };
  if (h >= 17 && h < 19) return { phase: 'senja', phaseLabel: 'Senja' };
  return { phase: 'malam', phaseLabel: 'Malam' };
}

export function computeSurfaceSunLevel(
  hour24Float,
  maxLight = LIGHT_SURFACE_SUN,
  minLight = DAY_SUN_MIN_LIGHT
) {
  const h = ((hour24Float % 24) + 24) % 24;
  let dayFactor = 0;
  if (h >= 7 && h <= 17) {
    dayFactor = 1;
  } else if (h >= 5 && h < 7) {
    dayFactor = (h - 5) / 2;
  } else if (h > 17 && h <= 19.5) {
    dayFactor = 1 - (h - 17) / 2.5;
  } else {
    dayFactor = 0;
  }
  const clamped = Math.max(0, Math.min(1, dayFactor));
  return Math.round(minLight + (maxLight - minLight) * clamped);
}

export function getNightFactor(hour24Float) {
  const h = ((hour24Float % 24) + 24) % 24;
  if (h >= 19.5 || h <= 4.5) return 1;
  if (h > 17.5 && h < 19.5) return (h - 17.5) / 2;
  if (h > 4.5 && h < 6.5) return 1 - (h - 4.5) / 2;
  return 0;
}

export function getSkyPaletteForTime(hour24Float) {
  const h = ((hour24Float % 24) + 24) % 24;
  let a = SKY_KEYFRAMES[0];
  let b = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
  for (let i = 0; i < SKY_KEYFRAMES.length - 1; i += 1) {
    if (h >= SKY_KEYFRAMES[i].hour && h <= SKY_KEYFRAMES[i + 1].hour) {
      a = SKY_KEYFRAMES[i];
      b = SKY_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.hour - a.hour);
  const t = Math.max(0, Math.min(1, (h - a.hour) / span));
  return {
    top: lerpColorInt(a.top, b.top, t),
    upper: lerpColorInt(a.upper, b.upper, t),
    lower: lerpColorInt(a.lower, b.lower, t),
    horizon: lerpColorInt(a.horizon, b.horizon, t),
    cloud: lerpColorInt(a.cloud, b.cloud, t),
  };
}

/**
 * Hitung progres busur matahari (0..1 saat terlihat 05:30-18:30, selain itu -1)
 * dan bulan (0..1 saat terlihat 18:30-05:30, selain itu -1).
 */
export function getCelestialProgress(hour24Float) {
  const h = ((hour24Float % 24) + 24) % 24;

  // Matahari terbit 05:30, terbenam 18:30 (durasi 13 jam)
  let sunProgress = -1;
  if (h >= 5.5 && h <= 18.5) {
    sunProgress = (h - 5.5) / 13.0;
  }

  // Bulan terbit 18:30, terbenam 05:30 (durasi 11 jam)
  let moonProgress = -1;
  if (h >= 18.5) {
    moonProgress = (h - 18.5) / 11.0;
  } else if (h <= 5.5) {
    moonProgress = (h + 5.5) / 11.0;
  }

  return { sunProgress, moonProgress };
}

export function getCelestialArcPosition(progress, screenW = 640, horizonY = 232, arcHeight = 178) {
  if (!Number.isFinite(progress) || progress < 0 || progress > 1) {
    return { visible: false, x: -64, y: horizonY + 48 };
  }
  const marginX = 48;
  const x = Math.round(marginX + (screenW - marginX * 2) * progress);
  const y = Math.round(horizonY - Math.sin(progress * Math.PI) * arcHeight);
  return { visible: true, x, y };
}

/**
 * Konversi gameClockMs (ms sejak game dimulai) menjadi info waktu siang-malam lengkap.
 */
export function getDayTimeInfo(gameClockMs = 0, {
  cycleDurationSec = DAY_CYCLE_DURATION_SEC,
  startHour = DAY_START_HOUR,
  minSunLight = DAY_SUN_MIN_LIGHT,
  maxSunLight = LIGHT_SURFACE_SUN,
} = {}) {
  const safeMs = Number.isFinite(gameClockMs) && gameClockMs > 0 ? gameClockMs : 0;
  const safeCycleMs = Math.max(1000, cycleDurationSec * 1000);
  const startOffsetMs = ((startHour % 24) / 24) * safeCycleMs;
  const absoluteMs = safeMs + startOffsetMs;

  const dayNumber = Math.floor(absoluteMs / safeCycleMs) + 1;
  const dayFraction = (absoluteMs % safeCycleMs) / safeCycleMs;
  const hour24Float = dayFraction * 24;
  const totalMinutes = Math.floor(dayFraction * MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hour24 = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;

  const clock = formatClockAMPM(hour24, minute);
  const { phase, phaseLabel } = getPhaseForHour(hour24Float);
  const sunLevel = computeSurfaceSunLevel(hour24Float, maxSunLight, minSunLight);
  const nightFactor = getNightFactor(hour24Float);
  const { sunProgress, moonProgress } = getCelestialProgress(hour24Float);

  return {
    dayNumber,
    dayLabel: `Hari ${dayNumber}`,
    totalMinutes,
    hour24,
    hour24Float,
    hour12: clock.hour12,
    minute: clock.minute,
    period: clock.period,
    formatted: clock.formatted,
    phase,
    phaseLabel,
    normalizedDay: dayFraction,
    sunLevel,
    nightFactor,
    starAlpha: nightFactor,
    auroraAlpha: nightFactor * 0.72,
    isNight: nightFactor >= 0.45,
    sunProgress,
    moonProgress,
  };
}

/**
 * Hitung delta ms yang harus ditambahkan ke gameClockMs (atau offset jam) agar menuju jam tertentu.
 */
export function getClockMsForHour(targetHour24, {
  dayNumber = 1,
  cycleDurationSec = DAY_CYCLE_DURATION_SEC,
  startHour = DAY_START_HOUR,
} = {}) {
  const safeCycleMs = Math.max(1000, cycleDurationSec * 1000);
  const h = ((targetHour24 % 24) + 24) % 24;
  const targetAbsMs = (Math.max(1, dayNumber) - 1) * safeCycleMs + (h / 24) * safeCycleMs;
  const startOffsetMs = ((startHour % 24) / 24) * safeCycleMs;
  return Math.max(0, Math.round(targetAbsMs - startOffsetMs));
}

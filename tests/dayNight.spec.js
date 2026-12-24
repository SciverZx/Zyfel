import { test, expect } from '@playwright/test';
import {
  formatClockAMPM,
  getPhaseForHour,
  computeSurfaceSunLevel,
  getDayTimeInfo,
  getCelestialArcPosition,
  getSkyPaletteForTime,
  getClockMsForHour,
} from '../src/logic/dayNight.js';
import { DAY_START_HOUR, DAY_SUN_MIN_LIGHT, LIGHT_SURFACE_SUN } from '../src/config.js';

test('formatClockAMPM menghasilkan format 12 jam AM/PM yang benar', () => {
  expect(formatClockAMPM(0, 0).formatted).toBe('12:00 AM');
  expect(formatClockAMPM(6, 30).formatted).toBe('06:30 AM');
  expect(formatClockAMPM(11, 59).formatted).toBe('11:59 AM');
  expect(formatClockAMPM(12, 0).formatted).toBe('12:00 PM');
  expect(formatClockAMPM(17, 45).formatted).toBe('05:45 PM');
  expect(formatClockAMPM(23, 15).formatted).toBe('11:15 PM');
});

test('getDayTimeInfo dan getPhaseForHour menghitung fase, cahaya matahari, matahari & bulan', () => {
  const start = getDayTimeInfo(0);
  expect(start.dayNumber).toBe(1);
  expect(start.hour24).toBe(DAY_START_HOUR);
  expect(start.period).toBe('AM');
  expect(start.sunLevel).toBe(LIGHT_SURFACE_SUN);
  expect(start.sunProgress).toBeGreaterThanOrEqual(0);
  expect(start.moonProgress).toBe(-1);

  expect(getPhaseForHour(5.5).phase).toBe('fajar');
  expect(getPhaseForHour(9).phase).toBe('pagi');
  expect(getPhaseForHour(13).phase).toBe('siang');
  expect(getPhaseForHour(16).phase).toBe('sore');
  expect(getPhaseForHour(18).phase).toBe('senja');
  expect(getPhaseForHour(22).phase).toBe('malam');

  expect(computeSurfaceSunLevel(12)).toBe(LIGHT_SURFACE_SUN);
  expect(computeSurfaceSunLevel(22)).toBe(DAY_SUN_MIN_LIGHT);
  expect(computeSurfaceSunLevel(18)).toBeGreaterThan(DAY_SUN_MIN_LIGHT);
  expect(computeSurfaceSunLevel(18)).toBeLessThan(LIGHT_SURFACE_SUN);

  const noonPos = getCelestialArcPosition(0.5, 640, 240, 180);
  expect(noonPos.visible).toBe(true);
  expect(noonPos.x).toBe(320);
  expect(noonPos.y).toBe(60);

  const hiddenPos = getCelestialArcPosition(-1, 640, 240, 180);
  expect(hiddenPos.visible).toBe(false);

  const palDay = getSkyPaletteForTime(12);
  const palNight = getSkyPaletteForTime(23);
  expect(palDay.top).not.toBe(palNight.top);

  const nightMs = getClockMsForHour(22);
  const nightInfo = getDayTimeInfo(nightMs);
  expect(nightInfo.hour24).toBe(22);
  expect(nightInfo.period).toBe('PM');
  expect(nightInfo.isNight).toBe(true);
  expect(nightInfo.moonProgress).toBeGreaterThanOrEqual(0);
  expect(nightInfo.sunProgress).toBe(-1);
});

test('Sistem waktu AM/PM, langit siang/senja/malam, matahari, bulan, dan komet malam berjalan di browser', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto('/');
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Title'), null, { timeout: 10000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(400);

  // 1. Pagi (07:00 AM): matahari tampak, bulan & nebula tersembunyi, HUD AM tampil
  const morning = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('Game');
    const ui = window.__game.scene.getScene('UI');
    return {
      clockText: ui.clockText?.text ?? '',
      sunVisible: gs.skyRenderer?.sunSprite?.visible,
      moonVisible: gs.skyRenderer?.moonSprite?.visible,
      nebulaVisible: gs.skyRenderer?.nebulaImage?.visible,
      sunLevel: gs.dayTimeInfo?.sunLevel,
    };
  });
  expect(morning.clockText).toContain('AM');
  expect(morning.sunVisible).toBe(true);
  expect(morning.moonVisible).toBe(false);
  expect(morning.nebulaVisible).toBe(false);
  expect(morning.sunLevel).toBe(LIGHT_SURFACE_SUN);

  // 2. Siang / Senja (05:45 PM): format PM tampil
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('Game');
    gs.setTimeOfDay(17.75);
  });
  await page.waitForTimeout(250);
  const dusk = await page.evaluate(() => {
    const ui = window.__game.scene.getScene('UI');
    const gs = window.__game.scene.getScene('Game');
    return {
      clockText: ui.clockText?.text ?? '',
      phase: gs.dayTimeInfo?.phase,
    };
  });
  expect(dusk.clockText).toContain('05:45 PM');
  expect(dusk.phase).toBe('senja');

  // 3. Malam (10:30 PM): bulan tampak, matahari hilang, nebula + aurora + bintang + komet aktif!
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('Game');
    gs.setTimeOfDay(22.5);
    gs.skyRenderer?.spawnComet();
  });
  await page.waitForTimeout(350);

  const night = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('Game');
    const ui = window.__game.scene.getScene('UI');
    const activeComets = gs.skyRenderer?.cometPool?.filter((c) => c.active).length ?? 0;
    const visibleStars = gs.skyRenderer?.stars?.filter((s) => s.sprite.visible).length ?? 0;
    return {
      clockText: ui.clockText?.text ?? '',
      sunVisible: gs.skyRenderer?.sunSprite?.visible,
      moonVisible: gs.skyRenderer?.moonSprite?.visible,
      nebulaVisible: gs.skyRenderer?.nebulaImage?.visible,
      auroraVisible: gs.skyRenderer?.auroraImage?.visible,
      visibleStars,
      activeComets,
      sunLevel: gs.dayTimeInfo?.sunLevel,
    };
  });
  expect(night.clockText).toContain('10:30 PM');
  expect(night.sunVisible).toBe(false);
  expect(night.moonVisible).toBe(true);
  expect(night.nebulaVisible).toBe(true);
  expect(night.auroraVisible).toBe(true);
  expect(night.visibleStars).toBeGreaterThan(20);
  expect(night.activeComets).toBeGreaterThanOrEqual(1);
  expect(night.sunLevel).toBe(DAY_SUN_MIN_LIGHT);

  expect(errors).toEqual([]);
});

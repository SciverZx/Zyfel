import { test, expect } from '@playwright/test';

// Smoke test: game terbuka, tidak ada error di console, scene Game aktif.
test('game boots tanpa error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Title'), null, { timeout: 10000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Game'), null, { timeout: 10000 });
  await page.waitForTimeout(1000);

  expect(errors).toEqual([]);
});

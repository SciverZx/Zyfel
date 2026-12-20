import { test, expect } from '@playwright/test';

// Smoke test: game terbuka, tidak ada error di console, scene Game & UI aktif, panel bisa dibuka/tutup.
test('game boots tanpa error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Title'), null, { timeout: 10000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(1000);

  // Buka panel (Tab), tunggu 500 ms, tutup panel (Tab)
  await page.keyboard.press('Tab');
  await page.waitForTimeout(500);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150);

  // Pilih slot 1, lompat (Spasi), tahan klik kiri di area dunia selama 500 ms, lalu lepas
  await page.keyboard.press('1');
  await page.keyboard.press('Space');
  const box = await page.locator('canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.45);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(500);
    await page.mouse.up({ button: 'left' });
  }
  await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyM');

  expect(errors).toEqual([]);
});

test('editor anchor terbuka tanpa error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/?anchors');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('AnchorEditor'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(1000);

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);

  expect(errors).toEqual([]);
});

test('halaman uji sfx terbuka tanpa error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/?sfx');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('SfxTest'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(400);

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);

  expect(errors).toEqual([]);
});

test('aksi cangkul/klik kiri tidak menyebabkan error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Title'), null, { timeout: 10000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(500);

  // Pilih slot hoe jika tersedia di hotbar, atau fallback ke slot 1
  const hoeSlot = await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    const idx = gameScene.inventory?.slots?.findIndex((s) => s && s.itemId === 'hoe');
    return idx !== undefined && idx >= 0 && idx < 9 ? idx : 0;
  });
  await page.keyboard.press(String(hoeSlot + 1));

  const box = await page.locator('canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.62);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(500);
    await page.mouse.up({ button: 'left' });
  }

  expect(errors).toEqual([]);
});

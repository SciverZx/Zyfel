import { test, expect } from '@playwright/test';
import {
  isPortalSpotValid,
  findPortalSpawnSpot,
  computePortalProximity,
} from '../src/logic/heavenPortal.js';
import { HEAVEN_PORTAL_PARTICLE_POOL_SIZE } from '../src/config.js';

function makeFlatWorld(w, h, floorRow) {
  return Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, () => (r >= floorRow ? 1 : -1))
  );
}

test('logika findPortalSpawnSpot menemukan tanah datar ~3 tile di depan pemain', () => {
  const world = makeFlatWorld(30, 16, 10);
  const isSolid = (id) => id >= 0;

  const rightSpot = findPortalSpawnSpot({
    world,
    playerCol: 10,
    playerFootRow: 10,
    facingDir: 1,
    isSolidTile: isSolid,
  });
  expect(rightSpot).not.toBeNull();
  expect(rightSpot.leftCol).toBe(13);
  expect(rightSpot.floorRow).toBe(10);

  const leftSpot = findPortalSpawnSpot({
    world,
    playerCol: 15,
    playerFootRow: 10,
    facingDir: -1,
    isSolidTile: isSolid,
  });
  expect(leftSpot).not.toBeNull();
  expect(leftSpot.leftCol).toBe(11);
  expect(leftSpot.floorRow).toBe(10);
});

test('logika findPortalSpawnSpot mencari tanah kosong terdekat saat posisi terhalang blok', () => {
  const world = makeFlatWorld(30, 16, 10);
  const isSolid = (id) => id >= 0;

  // Halangi kolom 13 dan 14 tepat di atas lantai
  world[9][13] = 2;
  world[8][13] = 2;
  world[9][14] = 2;

  expect(isPortalSpotValid(world, 13, 10, isSolid)).toBe(false);

  const spot = findPortalSpawnSpot({
    world,
    playerCol: 10,
    playerFootRow: 10,
    facingDir: 1,
    isSolidTile: isSolid,
  });
  expect(spot).not.toBeNull();
  expect(isPortalSpotValid(world, spot.leftCol, spot.floorRow, isSolid)).toBe(true);
  expect(spot.leftCol).not.toBe(13);
});

test('logika computePortalProximity menghitung status aktif, interaksi, dan audio', () => {
  const near = computePortalProximity({
    playerX: 100,
    playerY: 100,
    portalCenterX: 120,
    portalCenterY: 100,
  });
  expect(near.isActive).toBe(true);
  expect(near.canInteract).toBe(true);
  expect(near.audioGain).toBeGreaterThan(0.7);
  expect(near.glowOnPlayer).toBeGreaterThan(0.7);

  const far = computePortalProximity({
    playerX: 100,
    playerY: 100,
    portalCenterX: 600,
    portalCenterY: 100,
  });
  expect(far.isActive).toBe(false);
  expect(far.canInteract).toBe(false);
  expect(far.audioGain).toBe(0);
  expect(far.glowOnPlayer).toBe(0);
});

test('Portal Surga: spawn berkali-kali dengan P, masuk & kembali berkali-kali tanpa bug', async ({ page }) => {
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

  // Cek teks kontrol di layar mencakup "P portal"
  const hudText = await page.evaluate(() => window.__game.scene.getScene('Game').hudText?.text ?? '');
  expect(hudText).toContain('P portal');

  // Rekam state awal (HP, koin, inventory, dan satu sampel tile dunia asal)
  const before = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('Game');
    gs.earnCoins?.(25);
    return {
      hp: gs.playerHealth.hp,
      coins: gs.inventory.slots.reduce((sum, s) => sum + (s?.itemId === 'coin' ? s.count : 0), 0),
      itemCount: gs.inventory.slots.filter(Boolean).length,
      sampleTile: gs.worldData[50][128],
    };
  });

  // Tekan P pertama kali -> portal muncul dengan animasi spawning
  await page.keyboard.down('KeyP');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyP');
  await page.waitForTimeout(250);
  const afterFirstP = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('Game');
    return {
      hasPortal: Boolean(gs.heavenPortal && !gs.heavenPortal.destroyed),
      state: gs.heavenPortal?.state,
      poolLen: gs.heavenPortal?.particlePool?.length ?? 0,
      toast: gs.muteToastText?.text ?? '',
      dim: gs.dimension,
      keyPExists: Boolean(gs.keys?.P),
    };
  });
  expect(afterFirstP).toMatchObject({ hasPortal: true, state: 'spawning', poolLen: HEAVEN_PORTAL_PARTICLE_POOL_SIZE });

  // Tekan P kedua kali -> portal lama buyar, hanya 1 portal aktif di dunia asal
  await page.keyboard.press('KeyP', { delay: 80 });
  await page.waitForTimeout(1800);
  const afterSecondP = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('Game');
    return {
      hasPortal: Boolean(gs.heavenPortal && !gs.heavenPortal.destroyed),
      state: gs.heavenPortal?.state,
      dispersingLeft: gs.dispersingPortals.length,
    };
  });
  expect(afterSecondP.hasPortal).toBe(true);
  expect(['idle', 'active']).toContain(afterSecondP.state);
  expect(afterSecondP.dispersingLeft).toBe(0);

  // Lakukan 2 siklus penuh: masuk Surga -> kembali ke Dunia Asal
  for (let cycle = 0; cycle < 2; cycle += 1) {
    // Dekatkan player ke portal dunia asal
    await page.evaluate(() => {
      const gs = window.__game.scene.getScene('Game');
      gs.player.setPosition(gs.heavenPortal.x, gs.heavenPortal.y - 32);
      gs.player.setVelocity(0, 0);
    });
    await page.waitForTimeout(200);

    const promptCheck = await page.evaluate(() => {
      const gs = window.__game.scene.getScene('Game');
      return {
        state: gs.heavenPortal.state,
        promptVisible: gs.heavenPortal.promptText?.visible,
        promptText: gs.heavenPortal.promptText?.text,
      };
    });
    expect(promptCheck.state).toBe('active');
    expect(promptCheck.promptVisible).toBe(true);
    expect(promptCheck.promptText).toBe('[E] Masuk ke Surga');

    // Tekan E untuk masuk ke Dimensi Surga
    await page.keyboard.press('KeyE', { delay: 80 });
    await page.waitForFunction(
      () => {
        const gs = window.__game.scene.getScene('Game');
        return gs.dimension === 'heaven' && !gs.portalTransition;
      },
      null,
      { timeout: 6000 }
    );

    const inHeaven = await page.evaluate(() => {
      const gs = window.__game.scene.getScene('Game');
      return {
        dimension: gs.dimension,
        hp: gs.playerHealth.hp,
        coins: gs.inventory.slots.reduce((sum, s) => sum + (s?.itemId === 'coin' ? s.count : 0), 0),
        itemCount: gs.inventory.slots.filter(Boolean).length,
        hasReturnPortal: Boolean(gs.heavenReturnPortal && !gs.heavenReturnPortal.destroyed),
        returnPoolLen: gs.heavenReturnPortal?.particlePool?.length ?? 0,
      };
    });
    expect(inHeaven.dimension).toBe('heaven');
    expect(inHeaven.hp).toBe(before.hp);
    expect(inHeaven.coins).toBe(before.coins);
    expect(inHeaven.itemCount).toBe(before.itemCount);
    expect(inHeaven.hasReturnPortal).toBe(true);
    expect(inHeaven.returnPoolLen).toBe(HEAVEN_PORTAL_PARTICLE_POOL_SIZE);

    // Uji tombol mute (N) ikut mematikan suara tanpa error
    await page.keyboard.press('KeyN', { delay: 80 });
    await page.waitForTimeout(100);
    await page.keyboard.press('KeyN', { delay: 80 });

    // Dekatkan player ke portal balik di Surga
    await page.evaluate(() => {
      const gs = window.__game.scene.getScene('Game');
      gs.player.setPosition(gs.heavenReturnPortal.x, gs.heavenReturnPortal.y - 32);
      gs.player.setVelocity(0, 0);
    });
    await page.waitForTimeout(200);

    // Tekan E untuk kembali ke dunia asal
    await page.keyboard.press('KeyE', { delay: 80 });
    await page.waitForFunction(
      () => {
        const gs = window.__game.scene.getScene('Game');
        return gs.dimension === 'overworld' && !gs.portalTransition;
      },
      null,
      { timeout: 6000 }
    );

    const backHome = await page.evaluate(() => {
      const gs = window.__game.scene.getScene('Game');
      return {
        dimension: gs.dimension,
        hp: gs.playerHealth.hp,
        coins: gs.inventory.slots.reduce((sum, s) => sum + (s?.itemId === 'coin' ? s.count : 0), 0),
        itemCount: gs.inventory.slots.filter(Boolean).length,
        sampleTile: gs.worldData[50][128],
        portalStillThere: Boolean(gs.heavenPortal && !gs.heavenPortal.destroyed && gs.heavenPortal.visible),
      };
    });
    expect(backHome.dimension).toBe('overworld');
    expect(backHome.hp).toBe(before.hp);
    expect(backHome.coins).toBe(before.coins);
    expect(backHome.itemCount).toBe(before.itemCount);
    expect(backHome.sampleTile).toBe(before.sampleTile);
    expect(backHome.portalStillThere).toBe(true);
  }

  expect(errors).toEqual([]);
});

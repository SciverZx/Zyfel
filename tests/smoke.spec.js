import { test, expect } from '@playwright/test';
import { ENEMIES } from '../src/data/enemies.js';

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

  await page.keyboard.press('Tab');
  await page.waitForTimeout(500);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150);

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

  await page.keyboard.press('1');
  if (box) {
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(500);
    await page.mouse.up({ button: 'left' });
    await page.keyboard.press('Space');
    await page.waitForTimeout(1000);
  }

  if (box) {
    await page.keyboard.down('KeyS');
    await page.keyboard.down('KeyA');
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyA');
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.55);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(500);
    await page.mouse.up({ button: 'left' });
    await page.keyboard.up('KeyS');
  }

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

test('serangan melee pemain berjalan tanpa error (E2)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  await page.keyboard.press('1');
  const box = await page.locator('canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(600);
    await page.mouse.up({ button: 'left' });
  }
  await page.keyboard.press('Space');
  await page.waitForTimeout(1000);

  expect(errors).toEqual([]);
});

test('klik singkat berulang memicu ayunan tanpa error (E2b)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  await page.keyboard.press('1');
  const box = await page.locator('canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    for (let i = 0; i < 3; i += 1) {
      await page.mouse.down({ button: 'left' });
      await page.waitForTimeout(50);
      await page.mouse.up({ button: 'left' });
      await page.waitForTimeout(400);
    }
  }
  await page.waitForTimeout(1000);

  expect(errors).toEqual([]);
});

test('slime dan klik singkat berjalan tanpa error (E3)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    if (gameScene && typeof gameScene.spawnEnemy === 'function' && gameScene.player?.body) {
      gameScene.spawnEnemy('slime', gameScene.player.body.center.x + 48, gameScene.player.body.center.y);
    }
  });

  await page.keyboard.press('1');
  const box = await page.locator('canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    for (let i = 0; i < 2; i += 1) {
      await page.mouse.down({ button: 'left' });
      await page.waitForTimeout(50);
      await page.mouse.up({ button: 'left' });
      await page.waitForTimeout(300);
    }
  }
  await page.waitForTimeout(1000);

  expect(errors).toEqual([]);
});

test('musuh berjalan tanpa error (E3b)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    const px = gameScene.player?.body?.center?.x ?? 0;
    const py = gameScene.player?.body?.center?.y ?? 0;
    gameScene.spawnEnemy('slime', px + 48, py);
    gameScene.spawnEnemy('slime', px - 48, py);
    gameScene.spawnEnemy('dummy', px + 80, py);
  });

  await page.waitForTimeout(3000);

  const box = await page.locator('canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    for (let i = 0; i < 2; i += 1) {
      await page.mouse.down({ button: 'left' });
      await page.waitForTimeout(50);
      await page.mouse.up({ button: 'left' });
      await page.waitForTimeout(350);
    }
  }

  expect(errors).toEqual([]);
});

test('tombol debug N memunculkan slime tanpa error (E3b)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  const box = await page.locator('canvas').boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.45);
  }
  await page.keyboard.press('KeyN');
  await page.waitForTimeout(500);

  expect(errors).toEqual([]);
});

test('siklus hidup musuh lengkap (E3c)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  const enemyKinds = Object.keys(ENEMIES);
  expect(enemyKinds.length).toBeGreaterThan(0);
  expect(enemyKinds).toContain('cave_bat');

  const spawnedCount = await page.evaluate((kinds) => {
    const gameScene = window.__game.scene.getScene('Game');
    const px = gameScene.player?.body?.center?.x ?? 0;
    const py = gameScene.player?.body?.center?.y ?? 0;
    let count = 0;
    kinds.forEach((kind, idx) => {
      const offsetX = idx % 2 === 0 ? 48 + idx * 24 : -(48 + idx * 24);
      const spawned = gameScene.spawnEnemy(kind, px + offsetX, py);
      if (spawned) count += 1;
    });
    return count;
  }, enemyKinds);
  expect(spawnedCount).toBe(enemyKinds.length);

  await page.waitForTimeout(2000);

  const killedCount = await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    let killed = 0;
    for (const enemy of [...gameScene.enemies.values()]) {
      const amount = (enemy.def?.hp ?? 100) + 10;
      const res = enemy.takeHit({
        amount,
        knockbackVx: 0,
        knockbackVy: 0,
        nowMs: gameScene.gameClockMs,
      });
      if (res.killed) {
        killed += 1;
        enemy.die(gameScene.gameClockMs);
      }
    }
    return killed;
  });
  expect(killedCount).toBe(enemyKinds.length);

  await page.waitForTimeout(1000);
  const remainingAfterKill = await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    return gameScene.enemies ? gameScene.enemies.size : -1;
  });
  expect(remainingAfterKill).toBe(0);

  const respawnedCount = await page.evaluate((kinds) => {
    const gameScene = window.__game.scene.getScene('Game');
    const px = gameScene.player?.body?.center?.x ?? 0;
    const py = gameScene.player?.body?.center?.y ?? 0;
    let count = 0;
    kinds.forEach((kind, idx) => {
      const spawned = gameScene.spawnEnemy(kind, px + 64 + idx * 32, py);
      if (spawned) count += 1;
    });
    return count;
  }, enemyKinds);
  expect(respawnedCount).toBe(enemyKinds.length);

  await page.keyboard.down('KeyB');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyB');
  await page.waitForTimeout(300);
  const remainingAfterB = await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    return gameScene.enemies ? gameScene.enemies.size : -1;
  });
  expect(remainingAfterB).toBe(0);

  expect(errors).toEqual([]);
});

test('kelelawar dan slime bersamaan berjalan tanpa error (E4)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    const px = gameScene.player?.body?.center?.x ?? 0;
    const py = gameScene.player?.body?.center?.y ?? 0;
    gameScene.spawnEnemy('cave_bat', px + 56, py - 48);
    gameScene.spawnEnemy('slime', px - 48, py);
  });

  const box = await page.locator('canvas').boundingBox();
  await page.waitForTimeout(2000);
  if (box) {
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    for (let i = 0; i < 2; i += 1) {
      await page.mouse.down({ button: 'left' });
      await page.waitForTimeout(50);
      await page.mouse.up({ button: 'left' });
      await page.waitForTimeout(350);
    }
  }
  await page.waitForTimeout(1200);

  expect(errors).toEqual([]);
});

test('spawner dan loot musuh berjalan tanpa error (E5)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  const spawnResult = await page.evaluate(() => {
    const scene = window.__game.scene.getScene('Game');
    const view = scene.cameras.main.worldView;
    const margin = 48;
    const safeCol = scene.spawnSafeCol;
    const safeRadius = 12;

    for (let i = 0; i < 40; i += 1) {
      scene.debugSpawnTick({ ignoreGrace: true, forceChance: true });
    }

    const spawned = [...scene.enemies.values()].map((e) => {
      const r = e.getRect();
      const overlapsView =
        r.x < view.x + view.width + margin &&
        r.x + r.w > view.x - margin &&
        r.y < view.y + view.height + margin &&
        r.y + r.h > view.y - margin;
      const cellCol = Math.floor(e.getCenterX() / 32);
      const inSafe = Math.abs(cellCol - safeCol) <= safeRadius;
      return { kind: e.kind, overlapsView, inSafe };
    });

    return {
      count: spawned.length,
      nonSlimes: spawned.filter((s) => s.kind !== 'slime').length,
      insideView: spawned.filter((s) => s.overlapsView).length,
      inSafeZone: spawned.filter((s) => s.inSafe).length,
    };
  });

  expect(spawnResult.count).toBeGreaterThan(0);
  expect(spawnResult.count).toBeLessThanOrEqual(4);
  expect(spawnResult.nonSlimes).toBe(0);
  expect(spawnResult.insideView).toBe(0);
  expect(spawnResult.inSafeZone).toBe(0);

  const despawnResult = await page.evaluate(() => {
    const scene = window.__game.scene.getScene('Game');
    const dropsBefore = scene.drops.length;
    const enemiesBefore = scene.enemies.size;
    scene.player.setPosition(100, scene.player.y);
    scene.cameras.main.centerOn(100, scene.player.y);
    scene.debugDespawnTick();
    return {
      enemiesBefore,
      enemiesAfter: scene.enemies.size,
      dropsBefore,
      dropsAfter: scene.drops.length,
    };
  });

  expect(despawnResult.enemiesAfter).toBeLessThan(despawnResult.enemiesBefore);
  expect(despawnResult.dropsAfter).toBe(despawnResult.dropsBefore);

  const dropKinds = Object.entries(ENEMIES)
    .filter(([, def]) => Array.isArray(def.drops) && def.drops.length > 0)
    .map(([kind]) => kind);
  expect(dropKinds.length).toBeGreaterThan(0);

  for (const kind of dropKinds) {
    const killResult = await page.evaluate((targetKind) => {
      const scene = window.__game.scene.getScene('Game');
      scene.clearAllEnemies();
      for (const d of scene.drops) {
        d.bodyObj.destroy();
        d.visual.destroy();
      }
      scene.drops = [];

      const killedEvents = [];
      const onKill = (p) => killedEvents.push(p);
      scene.events.on('enemy-killed', onKill);

      const px = scene.player.body.center.x;
      const py = scene.player.body.center.y;
      const origRandom = Math.random;
      Math.random = () => 0.0;
      const enemy = scene.spawnEnemy(targetKind, px + 80, py);
      if (enemy) {
        const res = enemy.takeHit({
          amount: enemy.def.hp + 10,
          knockbackVx: 0,
          knockbackVy: 0,
          nowMs: scene.gameClockMs,
        });
        if (res.killed) {
          enemy.die(scene.gameClockMs);
        }
        enemy.die(scene.gameClockMs);
      }
      Math.random = origRandom;
      scene.events.off('enemy-killed', onKill);

      return {
        killedEventsCount: killedEvents.length,
        drops: scene.drops.map((d) => ({ itemId: d.itemId, count: d.count })),
      };
    }, kind);

    expect(killResult.killedEventsCount).toBe(1);
    const expectedDrop = ENEMIES[kind].drops[0];
    const matching = killResult.drops.find((d) => d.itemId === expectedDrop.itemId);
    expect(matching).toBeTruthy();
    expect(matching.count).toBeGreaterThanOrEqual(expectedDrop.min);
    expect(matching.count).toBeLessThanOrEqual(expectedDrop.max);
  }

  await page.waitForTimeout(400);
  expect(errors).toEqual([]);
});

test('kematian, game over, respawn (E6)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    gameScene.inventory.slots.fill(null);
    gameScene.inventory.slots[0] = { itemId: 'coin', count: 100 };
    gameScene.inventory.slots[1] = { itemId: 'gel', count: 20 };
    const px = gameScene.player.body.center.x;
    const py = gameScene.player.body.center.y;
    gameScene.spawnEnemy('slime', px + 100, py);
    gameScene.damagePlayer(999, px + 32, { sourceKind: 'slime' });
  });

  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('GameOver'),
    null,
    { timeout: 5000 }
  );

  const stateAtOverlay = await page.evaluate(() => {
    const g = window.__game;
    const gameScene = g.scene.getScene('Game');
    const coins = gameScene.inventory.slots
      .filter((s) => s && s.itemId === 'coin')
      .reduce((acc, s) => acc + s.count, 0);
    const gel = gameScene.inventory.slots
      .filter((s) => s && s.itemId === 'gel')
      .reduce((acc, s) => acc + s.count, 0);
    return {
      gamePaused: g.scene.isPaused('Game'),
      uiPaused: g.scene.isPaused('UI'),
      clockAtPause: gameScene.gameClockMs,
      coins,
      gel,
    };
  });

  expect(stateAtOverlay.gamePaused).toBe(true);
  expect(stateAtOverlay.uiPaused).toBe(true);
  expect(stateAtOverlay.coins).toBe(80);
  expect(stateAtOverlay.gel).toBe(20);

  await page.waitForTimeout(1000);
  const clockAfterWait = await page.evaluate(() => window.__game.scene.getScene('Game').gameClockMs);
  expect(clockAfterWait).toBe(stateAtOverlay.clockAtPause);

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && !window.__game.scene.isActive('GameOver') && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 5000 }
  );
  await page.waitForTimeout(300);

  const afterRespawn = await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    const spawnDist = Math.hypot(
      gameScene.player.x - gameScene.spawnX,
      gameScene.player.y - gameScene.spawnY
    );
    const nearbyLiveEnemies = [...gameScene.enemies.values()].filter((e) => {
      if (!e.alive || e.kind === 'dummy' || e.noAutoDespawn) return false;
      return Math.hypot(e.getCenterX() - gameScene.spawnX, e.getCenterY() - gameScene.spawnY) <= 480;
    }).length;
    return {
      hp: gameScene.health.hp,
      maxHp: gameScene.health.maxHp,
      spawnDist,
      nearbyLiveEnemies,
      clockResumed: gameScene.gameClockMs > gameScene.gameOverAtMs,
    };
  });

  expect(afterRespawn.hp).toBe(afterRespawn.maxHp);
  expect(afterRespawn.spawnDist).toBeLessThan(64);
  expect(afterRespawn.nearbyLiveEnemies).toBe(0);
  expect(afterRespawn.clockResumed).toBe(true);

  await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    gameScene.health.invulnUntilMs = 0;
    gameScene.damagePlayer(999, gameScene.player.body.center.x, { sourceKind: 'slime' });
  });
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('GameOver'), null, { timeout: 5000 });
  await page.waitForTimeout(700);

  const secondDeath = await page.evaluate(() => {
    const g = window.__game;
    const gameScene = g.scene.getScene('Game');
    const coins = gameScene.inventory.slots
      .filter((s) => s && s.itemId === 'coin')
      .reduce((acc, s) => acc + s.count, 0);
    const gameOverCount = g.scene.scenes.filter((s) => s.scene.key === 'GameOver').length;
    return { coins, gameOverCount };
  });
  expect(secondDeath.coins).toBe(64);
  expect(secondDeath.gameOverCount).toBe(1);

  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game && !window.__game.scene.isActive('GameOver'), null, { timeout: 5000 });

  expect(errors).toEqual([]);
});

test('menu utama setelah mati (E6)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    const gameScene = window.__game.scene.getScene('Game');
    gameScene.inventory.slots[0] = { itemId: 'coin', count: 55 };
    gameScene.damagePlayer(999, gameScene.player.body.center.x, { sourceKind: 'slime' });
  });

  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('GameOver'), null, { timeout: 5000 });
  await page.waitForTimeout(700);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Title') && !window.__game.scene.isActive('Game') && !window.__game.scene.isActive('UI'),
    null,
    { timeout: 5000 }
  );

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(400);

  const freshState = await page.evaluate(() => {
    const g = window.__game;
    const gameScene = g.scene.getScene('Game');
    const gameCount = g.scene.scenes.filter((s) => s.scene.key === 'Game').length;
    const uiCount = g.scene.scenes.filter((s) => s.scene.key === 'UI').length;
    return {
      gameCount,
      uiCount,
      hp: gameScene.health.hp,
      maxHp: gameScene.health.maxHp,
      isDeadFlow: gameScene.isDeadFlow,
    };
  });

  expect(freshState.gameCount).toBe(1);
  expect(freshState.uiCount).toBe(1);
  expect(freshState.hp).toBe(freshState.maxHp);
  expect(freshState.isDeadFlow).toBe(false);

  expect(errors).toEqual([]);
});

test('HUD koin dan popup (F1)', async ({ page }) => {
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
  await page.waitForTimeout(400);

  const initialText = await page.evaluate(() => window.__game.scene.getScene('UI').coinText.text);
  expect(initialText).toBe('0');

  await page.evaluate(() => {
    window.__game.scene.getScene('Game').earnCoins(1234);
  });
  await page.waitForTimeout(600);
  const afterEarn = await page.evaluate(() => ({
    text: window.__game.scene.getScene('UI').coinText.text,
    count: window.__game.scene.getScene('Game').inventory.slots
      .filter((s) => s && s.itemId === 'coin')
      .reduce((acc, s) => acc + s.count, 0),
  }));
  expect(afterEarn.text).toBe('1.234');
  expect(afterEarn.count).toBe(1234);

  const spendOk = await page.evaluate(() => window.__game.scene.getScene('Game').spendCoins(34));
  expect(spendOk).toEqual({ ok: true, spent: 34 });
  await page.waitForTimeout(200);
  const textAfterSpend = await page.evaluate(() => window.__game.scene.getScene('UI').coinText.text);
  expect(textAfterSpend).toBe('1.200');

  const spendFail = await page.evaluate(() => window.__game.scene.getScene('Game').spendCoins(999999));
  expect(spendFail).toEqual({ ok: false, spent: 0 });
  await page.waitForTimeout(100);
  const textAfterFail = await page.evaluate(() => window.__game.scene.getScene('UI').coinText.text);
  expect(textAfterFail).toBe('1.200');

  const overflowResult = await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    const dropsBefore = g.drops.length;
    g.inventory.slots.fill({ itemId: 'stone', count: 1 });
    g.inventory.slots[0] = { itemId: 'coin', count: 9990 };
    g.syncCoinBaseline();
    const res = g.earnCoins(25);
    const coinDrops = g.drops.slice(dropsBefore).filter((d) => d.itemId === 'coin');
    return {
      res,
      coinDropCount: coinDrops.reduce((acc, d) => acc + d.count, 0),
    };
  });
  expect(overflowResult.res).toEqual({ added: 9, remainder: 16 });
  expect(overflowResult.coinDropCount).toBe(16);

  await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    g.inventory.slots.fill(null);
    g.inventory.slots[0] = { itemId: 'coin', count: 100 };
    g.syncCoinBaseline();
    g.damagePlayer(999, g.player.body.center.x, { sourceKind: 'slime' });
  });
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('GameOver'), null, { timeout: 5000 });
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && !window.__game.scene.isActive('GameOver') && window.__game.scene.isActive('Game'),
    null,
    { timeout: 5000 }
  );
  await page.waitForTimeout(300);

  const afterRespawn = await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    const ui = window.__game.scene.getScene('UI');
    const coins = g.inventory.slots
      .filter((s) => s && s.itemId === 'coin')
      .reduce((acc, s) => acc + s.count, 0);
    const activePopups = (ui.coinPopupPool ?? []).filter((e) => e.active).length;
    return { coins, activePopups };
  });
  expect(afterRespawn.coins).toBe(80);
  expect(afterRespawn.activePopups).toBe(0);

  await page.evaluate(() => {
    window.__game.scene.getScene('Game').returnToTitle();
  });
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Title'), null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(300);

  const listenerCountCheck = await page.evaluate(async () => {
    const g = window.__game.scene.getScene('Game');
    const ui = window.__game.scene.getScene('UI');
    let changes = 0;
    const origSetText = ui.coinText.setText.bind(ui.coinText);
    ui.coinText.setText = (val) => {
      changes += 1;
      return origSetText(val);
    };
    g.earnCoins(10);
    await new Promise((r) => setTimeout(r, 150));
    ui.coinText.setText = origSetText;
    return { changes, text: ui.coinText.text };
  });
  expect(listenerCountCheck.changes).toBe(1);
  expect(listenerCountCheck.text).toBe('10');

  expect(errors).toEqual([]);
});

test('NPC Pedagang, interaksi F, dan siklus hidup (F2)', async ({ page }) => {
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
  await page.waitForTimeout(300);

  const initial = await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    const m = g.merchant;
    return {
      exists: Boolean(m && !m.destroyed),
      rect: m?.getRect?.() ?? null,
      inEnemies: g.enemies ? [...g.enemies.values()].includes(m) : false,
      promptVisibleFar: Boolean(m?.promptText?.visible),
      playerX: g.player.x,
    };
  });
  expect(initial.exists).toBe(true);
  expect(initial.rect).not.toBeNull();
  expect(initial.inEnemies).toBe(false);
  expect(initial.promptVisibleFar).toBe(false);

  const interactResult = await page.evaluate(async () => {
    const g = window.__game.scene.getScene('Game');
    const m = g.merchant;
    let openCount = 0;
    let lastPayload = null;
    const onOpen = (payload) => {
      openCount += 1;
      lastPayload = payload;
    };
    g.events.on('shop-open', onOpen);

    g.player.setPosition(m.getCenterX() - 12, m.sprite.y);
    g.player.setVelocity(0, 0);
    await new Promise((r) => setTimeout(r, 150));
    const promptNear = Boolean(m.promptText?.visible);
    return { promptNear, merchantX: m.getCenterX(), openCount, lastPayload };
  });
  expect(interactResult.promptNear).toBe(true);

  const fResult = await page.evaluate(async () => {
    const g = window.__game.scene.getScene('Game');
    const events = [];
    const onOpen = (p) => events.push(p);
    g.events.on('shop-open', onOpen);
    window.__f2Events = events;
    window.__f2Cleanup = () => g.events.off('shop-open', onOpen);
    return true;
  });
  expect(fResult).toBe(true);
  await page.keyboard.press('f');
  await page.waitForTimeout(150);
  const fEvents = await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    const count = (window.__f2Events ?? []).length;
    window.__f2Cleanup?.();
    delete window.__f2Events;
    delete window.__f2Cleanup;
    return { count, merchantDestroyed: g.merchant.destroyed };
  });
  expect(fEvents.count).toBeGreaterThanOrEqual(1);
  expect(fEvents.merchantDestroyed).toBe(false);

  const attackAndPlaceResult = await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    const m = g.merchant;
    const res = g.performMeleeHitCheck?.({ itemId: 'sword_copper', facing: 1 });
    return {
      hitCount: res?.hitCount ?? 0,
      merchantStillAlive: Boolean(m && !m.destroyed),
    };
  });
  expect(attackAndPlaceResult.merchantStillAlive).toBe(true);

  await page.evaluate(() => {
    window.__game.scene.getScene('Game').returnToTitle();
  });
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Title'), null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(300);

  const afterRestart = await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    return {
      exists: Boolean(g.merchant && !g.merchant.destroyed),
      rect: g.merchant?.getRect?.() ?? null,
    };
  });
  expect(afterRestart.exists).toBe(true);
  expect(afterRestart.rect).not.toBeNull();

  expect(errors).toEqual([]);
});

test('beli Zyfel Core di toko -> WinScene -> kembali ke Title -> mulai bersih (F5/F6)', async ({ page }) => {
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
  await page.waitForTimeout(300);

  // Beri 1.000 koin lalu buka toko dan beli Zyfel Core
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    const ui = window.__game.scene.getScene('UI');
    g.earnCoins(1000);
    g.checkCoinChange();
    g.events.emit('shop-open', { merchantId: 'merchant_1', name: 'Pedagang', x: 0, y: 0 });
    ui.shopPanel.executeAction('zyfel_core');
  });

  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Win'), null, { timeout: 5000 });
  const winState = await page.evaluate(() => ({
    winActive: window.__game.scene.isActive('Win'),
    gamePaused: window.__game.scene.isPaused('Game'),
    uiPaused: window.__game.scene.isPaused('UI'),
  }));
  expect(winState).toEqual({ winActive: true, gamePaused: true, uiPaused: true });

  // Tunggu delay input WinScene lalu kembali ke Title
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game && window.__game.scene.isActive('Title'), null, { timeout: 5000 });

  // Mulai game baru dan pastikan state bersih
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => window.__game && window.__game.scene.isActive('Game') && window.__game.scene.isActive('UI'),
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(300);

  const freshState = await page.evaluate(() => {
    const g = window.__game.scene.getScene('Game');
    const ui = window.__game.scene.getScene('UI');
    const coreCount = g.inventory.slots
      .filter((s) => s && s.itemId === 'zyfel_core')
      .reduce((acc, s) => acc + s.count, 0);
    const coinCount = g.inventory.slots
      .filter((s) => s && s.itemId === 'coin')
      .reduce((acc, s) => acc + s.count, 0);
    return {
      winActive: window.__game.scene.isActive('Win'),
      shopOpen: Boolean(ui.shopPanel?.isOpen),
      panelOpen: Boolean(ui.panelOpen),
      coreCount,
      coinCount,
    };
  });
  expect(freshState).toEqual({
    winActive: false,
    shopOpen: false,
    panelOpen: false,
    coreCount: 0,
    coinCount: 0,
  });

  expect(errors).toEqual([]);
});

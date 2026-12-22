import { test, expect } from '@playwright/test';
import {
  rollRange,
  isPlayerInAggro,
  createSlimeBrain,
  stepSlimeBrain,
  normalize2,
  steerToward,
  createBatBrain,
  stepBatBrain,
} from '../src/logic/enemyAI.js';
import { ENEMIES } from '../src/data/enemies.js';
import * as CONFIG from '../src/config.js';

const BAT_CFG = {
  BAT_AGGRO_RANGE_PX: CONFIG.BAT_AGGRO_RANGE_PX,
  BAT_LOSE_RANGE_PX: CONFIG.BAT_LOSE_RANGE_PX,
  BAT_CHASE_SPEED: CONFIG.BAT_CHASE_SPEED,
  BAT_RETREAT_SPEED: CONFIG.BAT_RETREAT_SPEED,
  BAT_RETREAT_SEC: CONFIG.BAT_RETREAT_SEC,
  BAT_WOBBLE_AMP: CONFIG.BAT_WOBBLE_AMP,
  BAT_WOBBLE_FREQ: CONFIG.BAT_WOBBLE_FREQ,
  BAT_IDLE_DRIFT: CONFIG.BAT_IDLE_DRIFT,
  BAT_IDLE_BOB: CONFIG.BAT_IDLE_BOB,
};

const CFG = {
  SLIME_AGGRO_RANGE_PX: CONFIG.SLIME_AGGRO_RANGE_PX,
  SLIME_AGGRO_Y_PX: CONFIG.SLIME_AGGRO_Y_PX,
  SLIME_HOP_VX: CONFIG.SLIME_HOP_VX,
  SLIME_HOP_VY: CONFIG.SLIME_HOP_VY,
  SLIME_HOP_VY_BIG: CONFIG.SLIME_HOP_VY_BIG,
  SLIME_WANDER_VX: CONFIG.SLIME_WANDER_VX,
  SLIME_WANDER_VY: CONFIG.SLIME_WANDER_VY,
  SLIME_WANDER_CHANCE: CONFIG.SLIME_WANDER_CHANCE,
  SLIME_WAIT_AGGRO_MIN: CONFIG.SLIME_WAIT_AGGRO_MIN,
  SLIME_WAIT_AGGRO_MAX: CONFIG.SLIME_WAIT_AGGRO_MAX,
  SLIME_WAIT_IDLE_MIN: CONFIG.SLIME_WAIT_IDLE_MIN,
  SLIME_WAIT_IDLE_MAX: CONFIG.SLIME_WAIT_IDLE_MAX,
  SLIME_LAND_TIME: CONFIG.SLIME_LAND_TIME,
};

test('enemyAI: rollRange menghormati batas bawah, atas, dan menukar min > max', () => {
  expect(rollRange(1, 5, () => 0)).toBeCloseTo(1);
  expect(rollRange(1, 5, () => 0.999)).toBeCloseTo(4.996);
  expect(rollRange(5, 1, () => 0)).toBeCloseTo(1);
  expect(rollRange(5, 1, () => 1)).toBeCloseTo(5);
});

test('enemyAI: isPlayerInAggro inklusif di batas dan menolak di luar sumbu x/y', () => {
  expect(isPlayerInAggro({ dx: 0, dy: 0 }, 224, 160)).toBe(true);
  expect(isPlayerInAggro({ dx: 224, dy: 160 }, 224, 160)).toBe(true);
  expect(isPlayerInAggro({ dx: -224, dy: -160 }, 224, 160)).toBe(true);
  expect(isPlayerInAggro({ dx: 225, dy: 0 }, 224, 160)).toBe(false);
  expect(isPlayerInAggro({ dx: 0, dy: 161 }, 224, 160)).toBe(false);
  expect(isPlayerInAggro({ dx: NaN, dy: 0 }, 224, 160)).toBe(false);
  expect(isPlayerInAggro(undefined, 224, 160)).toBe(false);
});

test('enemyAI: stepSlimeBrain udara, staggered, agro kiri/kanan, blockedFront, dan dx=0', () => {
  const base = { facing: 1, waitSec: 0.1, landSec: 0, wasOnGround: true };
  const snap = { ...base };

  const air = stepSlimeBrain(base, { dtSec: 0.2, onGround: false, staggered: false, dxToPlayer: 50, dyToPlayer: 0 }, CFG, () => 0.5);
  expect(air.action).toBeNull();
  expect(air.anim).toBe('jump');
  expect(base).toEqual(snap);

  const stag = stepSlimeBrain(base, { dtSec: 0.2, onGround: true, staggered: true, dxToPlayer: 50, dyToPlayer: 0 }, CFG, () => 0.5);
  expect(stag.action).toBeNull();
  expect(stag.anim).toBe('idle');
  expect(stag.brain.waitSec).toBe(0.1);

  const hopR = stepSlimeBrain(base, { dtSec: 0.1, onGround: true, staggered: false, dxToPlayer: 100, dyToPlayer: 0, blockedFront: false }, CFG, () => 0.5);
  expect(hopR.action).toEqual({ type: 'hop', vx: CFG.SLIME_HOP_VX, vy: -CFG.SLIME_HOP_VY, facing: 1 });

  const hopL = stepSlimeBrain(base, { dtSec: 0.1, onGround: true, staggered: false, dxToPlayer: -100, dyToPlayer: 0, blockedFront: true }, CFG, () => 0.5);
  expect(hopL.action).toEqual({ type: 'hop', vx: -CFG.SLIME_HOP_VX, vy: -CFG.SLIME_HOP_VY_BIG, facing: -1 });
  expect(hopL.brain.facing).toBe(-1);

  const facingLeft = { ...base, facing: -1 };
  const hopSame = stepSlimeBrain(facingLeft, { dtSec: 0.1, onGround: true, staggered: false, dxToPlayer: 0, dyToPlayer: 0 }, CFG, () => 0.5);
  expect(hopSame.action.facing).toBe(-1);
  expect(hopSame.action.vx).toBe(-CFG.SLIME_HOP_VX);
});

test('enemyAI: wander di luar jangkauan, landing squash, input invalid, dan batas dt', () => {
  const ready = { facing: 1, waitSec: 0.05, landSec: 0, wasOnGround: true };

  const wCalls = [0.5, 0.1, 0.8];
  let wi = 0;
  const wHop = stepSlimeBrain(ready, { dtSec: 0.1, onGround: true, staggered: false, dxToPlayer: 999, dyToPlayer: 0 }, CFG, () => wCalls[wi++ % wCalls.length]);
  expect(wHop.action).toEqual({ type: 'hop', vx: CFG.SLIME_WANDER_VX, vy: -CFG.SLIME_WANDER_VY, facing: 1 });

  const noHop = stepSlimeBrain(ready, { dtSec: 0.1, onGround: true, staggered: false, dxToPlayer: 999, dyToPlayer: 0 }, CFG, () => 0.9);
  expect(noHop.action).toBeNull();

  const airborne = { facing: 1, waitSec: 0, landSec: 0, wasOnGround: false };
  const land1 = stepSlimeBrain(airborne, { dtSec: 0.05, onGround: true, staggered: false, dxToPlayer: 50, dyToPlayer: 0 }, CFG, () => 0.5);
  expect(land1.anim).toBe('land');
  expect(land1.action).toBeNull();
  expect(land1.brain.landSec).toBeCloseTo(CFG.SLIME_LAND_TIME - 0.05);
  const land2 = stepSlimeBrain(land1.brain, { dtSec: 0.2, onGround: true, staggered: false, dxToPlayer: 50, dyToPlayer: 0 }, CFG, () => 0.5);
  expect(land2.anim).toBe('land');
  expect(land2.brain.landSec).toBe(0);
  const land3 = stepSlimeBrain(land2.brain, { dtSec: 0.01, onGround: true, staggered: false, dxToPlayer: 50, dyToPlayer: 0 }, CFG, () => 0.5);
  expect(land3.anim).toBe('idle');

  expect(() => stepSlimeBrain(ready, { dtSec: NaN, onGround: true, dxToPlayer: undefined, dyToPlayer: NaN }, CFG, () => 0.5)).not.toThrow();

  const slowWait = { facing: 1, waitSec: 1.0, landSec: 0, wasOnGround: true };
  const clamped = stepSlimeBrain(slowWait, { dtSec: 10, onGround: true, staggered: false, dxToPlayer: 999, dyToPlayer: 0 }, CFG, () => 0.5);
  expect(clamped.brain.waitSec).toBeCloseTo(0.75);
});

test('enemyAI: simulasi 5000 langkah tidak pernah hop di udara atau dobel tanpa mendarat', () => {
  let rng = 12345;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };
  let brain = createSlimeBrain(rand, CFG);
  let onGround = true;
  let airTime = 0;
  let hopsSinceLand = 0;

  for (let i = 0; i < 5000; i += 1) {
    const dt = 0.016 + rand() * 0.02;
    if (!onGround) {
      airTime -= dt;
      if (airTime <= 0) {
        onGround = true;
        hopsSinceLand = 0;
      }
    }
    const res = stepSlimeBrain(
      brain,
      {
        dtSec: dt,
        onGround,
        staggered: false,
        dxToPlayer: (rand() * 2 - 1) * 300,
        dyToPlayer: (rand() * 2 - 1) * 100,
        blockedFront: rand() < 0.2,
      },
      CFG,
      rand
    );
    brain = res.brain;
    if (res.action && res.action.type === 'hop') {
      expect(onGround).toBe(true);
      hopsSinceLand += 1;
      expect(hopsSinceLand).toBe(1);
      onGround = false;
      airTime = 0.4;
    }
  }
});

test('data E3: entri slime di enemies.js valid dan hitbox menempel di dasar 32x32', () => {
  const s = ENEMIES.slime;
  expect(s.hp).toBe(20);
  expect(s.contactDamage).toBe(8);
  expect(s.texture).toBe('slime');
  expect(s.bodyOffsetX).toBeGreaterThanOrEqual(0);
  expect(s.bodyOffsetY).toBeGreaterThanOrEqual(0);
  expect(s.bodyOffsetX + s.bodyW).toBeLessThanOrEqual(32);
  expect(s.bodyOffsetY + s.bodyH).toBeLessThanOrEqual(32);
  expect(s.bodyOffsetY + s.bodyH).toBeGreaterThanOrEqual(30);
  expect(s.bodyOffsetY + s.bodyH).toBeLessThanOrEqual(32);
});

test('enemyAI E4: normalize2 dan steerToward akurat, aman, tanpa overshoot', () => {
  const n1 = normalize2(3, 4);
  expect(n1.x).toBeCloseTo(0.6);
  expect(n1.y).toBeCloseTo(0.8);
  expect(Math.hypot(n1.x, n1.y)).toBeCloseTo(1);

  const n2 = normalize2(-10, 0);
  expect(n2).toEqual({ x: -1, y: 0 });
  expect(normalize2(0, 0)).toEqual({ x: 0, y: 0 });
  expect(normalize2(NaN, 5)).toEqual({ x: 0, y: 0 });

  expect(steerToward(0, 100, 200, 0.1)).toBeCloseTo(20);
  expect(steerToward(95, 100, 200, 0.1)).toBe(100);
  expect(steerToward(100, 100, 200, 0.1)).toBe(100);
  expect(steerToward(0, 1000, 200, 10)).toBeCloseTo(50);
  expect(steerToward(0, -100, 200, 0.1)).toBeCloseTo(-20);
});

test('enemyAI E4: stepBatBrain idle, aggro, histeresis, arah 4 kuadran, dan immutability', () => {
  const b0 = createBatBrain(() => 0);
  const snap0 = { ...b0 };

  const far = stepBatBrain(b0, { dtSec: 0.1, timeSec: 1.0, dx: 400, dy: 0 }, BAT_CFG);
  expect(far.state).toBe('idle');
  expect(far.events.aggroStarted).toBe(false);
  expect(Math.abs(far.desiredVx)).toBeLessThanOrEqual(BAT_CFG.BAT_IDLE_DRIFT + 1e-6);
  expect(Math.abs(far.desiredVy)).toBeLessThanOrEqual(BAT_CFG.BAT_IDLE_BOB + 1e-6);
  expect(b0).toEqual(snap0);

  const aggro = stepBatBrain(b0, { dtSec: 0.1, timeSec: 0, dx: BAT_CFG.BAT_AGGRO_RANGE_PX, dy: 0 }, BAT_CFG);
  expect(aggro.state).toBe('chase');
  expect(aggro.events.aggroStarted).toBe(true);
  expect(aggro.facing).toBe(1);

  const chase2 = stepBatBrain(aggro.brain, { dtSec: 0.1, timeSec: 0.1, dx: 250, dy: 0 }, BAT_CFG);
  expect(chase2.state).toBe('chase');
  expect(chase2.events.aggroStarted).toBe(false);

  const lost = stepBatBrain(chase2.brain, { dtSec: 0.1, timeSec: 0.2, dx: BAT_CFG.BAT_LOSE_RANGE_PX + 1, dy: 0 }, BAT_CFG);
  expect(lost.state).toBe('idle');
  expect(lost.brain.aggroAnnounced).toBe(false);

  const dirs = [
    { dx: 100, dy: 0, sx: 1, sy: 0 },
    { dx: -100, dy: 0, sx: -1, sy: 0 },
    { dx: 0, dy: 100, sx: 0, sy: 1 },
    { dx: 0, dy: -100, sx: 0, sy: -1 },
  ];
  for (const d of dirs) {
    const r = stepBatBrain(
      { ...b0, state: 'chase', aggroAnnounced: true },
      { dtSec: 0.05, timeSec: 0, dx: d.dx, dy: d.dy },
      BAT_CFG
    );
    expect(Math.sign(r.desiredVx)).toBe(d.sx);
    expect(Math.sign(r.desiredVy)).toBe(d.sy);
    expect(Math.hypot(r.desiredVx, r.desiredVy)).toBeCloseTo(BAT_CFG.BAT_CHASE_SPEED, 3);
  }
});

test('enemyAI E4: stepBatBrain retreat, staggered, blocked, dan input invalid', () => {
  const chasing = { state: 'chase', retreatSec: 0, phase: 0, facing: 1, aggroAnnounced: true };

  const ret = stepBatBrain(chasing, { dtSec: 0.1, timeSec: 0, dx: 80, dy: 0, justHitPlayer: true }, BAT_CFG);
  expect(ret.state).toBe('retreat');
  expect(ret.desiredVx).toBeLessThan(0);
  expect(ret.desiredVy).toBeLessThan(0);
  expect(ret.facing).toBe(-1);
  expect(ret.brain.retreatSec).toBeCloseTo(BAT_CFG.BAT_RETREAT_SEC - 0.1);

  const stag = stepBatBrain(ret.brain, { dtSec: 0.25, timeSec: 0.1, dx: 80, dy: 0, staggered: true }, BAT_CFG);
  expect(stag.desiredVx).toBe(0);
  expect(stag.desiredVy).toBe(0);
  expect(stag.state).toBe('retreat');
  expect(stag.brain.retreatSec).toBeCloseTo(ret.brain.retreatSec);

  const retEnd = stepBatBrain(
    { ...ret.brain, retreatSec: 0.1 },
    { dtSec: 0.2, timeSec: 0.5, dx: 200, dy: 0 },
    BAT_CFG
  );
  expect(retEnd.state).toBe('chase');

  const retFar = stepBatBrain(
    { ...ret.brain, retreatSec: 0.1 },
    { dtSec: 0.2, timeSec: 0.5, dx: 500, dy: 0 },
    BAT_CFG
  );
  expect(retFar.state).toBe('idle');

  const blkR = stepBatBrain(chasing, { dtSec: 0.05, timeSec: 0, dx: 100, dy: 20, blocked: { right: true } }, BAT_CFG);
  expect(blkR.desiredVx).toBe(0);
  expect(blkR.desiredVy).toBeGreaterThan(0);

  const blkU = stepBatBrain(chasing, { dtSec: 0.05, timeSec: 0, dx: 0, dy: -100, blocked: { up: true } }, BAT_CFG);
  expect(blkU.desiredVy).toBeGreaterThanOrEqual(0);
  const blkD = stepBatBrain(chasing, { dtSec: 0.05, timeSec: 0, dx: 0, dy: 100, blocked: { down: true } }, BAT_CFG);
  expect(blkD.desiredVy).toBeLessThanOrEqual(0);

  expect(() => stepBatBrain(chasing, { dtSec: NaN, timeSec: undefined, dx: NaN, dy: undefined }, BAT_CFG)).not.toThrow();
  expect(() => stepBatBrain(chasing, { dtSec: 0.05, timeSec: 0, dx: 0, dy: 0 }, BAT_CFG)).not.toThrow();
});

test('enemyAI E4: simulasi 5000 langkah bat tanpa NaN dan magnitudo terkendali', () => {
  let rng = 98765;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };
  let brain = createBatBrain(rand);
  let t = 0;
  const maxMag = Math.max(BAT_CFG.BAT_RETREAT_SPEED, BAT_CFG.BAT_CHASE_SPEED) + BAT_CFG.BAT_WOBBLE_AMP;

  for (let i = 0; i < 5000; i += 1) {
    const dt = 0.016 + rand() * 0.04;
    t += dt;
    const res = stepBatBrain(
      brain,
      {
        dtSec: dt,
        timeSec: t,
        dx: (rand() * 2 - 1) * 400,
        dy: (rand() * 2 - 1) * 400,
        staggered: rand() < 0.05,
        justHitPlayer: rand() < 0.03,
      },
      BAT_CFG
    );
    brain = res.brain;
    expect(Number.isFinite(res.desiredVx)).toBe(true);
    expect(Number.isFinite(res.desiredVy)).toBe(true);
    expect(Math.hypot(res.desiredVx, res.desiredVy)).toBeLessThanOrEqual(maxMag + 1e-4);
  }
});

test('data E4: entri cave_bat di enemies.js valid dan hitbox sesuai catatan S5', () => {
  const b = ENEMIES.cave_bat;
  expect(b.hp).toBe(12);
  expect(b.contactDamage).toBe(6);
  expect(b.texture).toBe('cave_bat');
  expect(b.flying).toBe(true);
  expect(b.bodyOffsetX).toBeGreaterThanOrEqual(0);
  expect(b.bodyOffsetY).toBeGreaterThanOrEqual(0);
  expect(b.bodyOffsetX + b.bodyW).toBeLessThanOrEqual(32);
  expect(b.bodyOffsetY + b.bodyH).toBeLessThanOrEqual(32);
  expect(b.bodyW).toBeLessThanOrEqual(8);
  expect(b.bodyH).toBeLessThanOrEqual(15);
});

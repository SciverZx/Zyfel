import { test, expect } from '@playwright/test';
import { stepHorizontalVelocity, computeCeilingCornerNudge } from '../src/logic/movement.js';

test('movement B1: akselerasi dan deselerasi halus di tanah dan udara', () => {
  const dt = 0.05;
  // Accelerating from rest on ground
  const v1 = stepHorizontalVelocity({ currentVx: 0, targetVx: 140, dtSec: dt, onGround: true });
  expect(v1).toBeGreaterThan(0);
  expect(v1).toBeLessThan(140);
  expect(v1).toBeCloseTo(70);

  // Reaches target without overshooting
  const v2 = stepHorizontalVelocity({ currentVx: 120, targetVx: 140, dtSec: dt, onGround: true });
  expect(v2).toBe(140);

  // Decelerating to 0 on ground is faster than in air
  const gStop = stepHorizontalVelocity({ currentVx: 140, targetVx: 0, dtSec: dt, onGround: true });
  const aStop = stepHorizontalVelocity({ currentVx: 140, targetVx: 0, dtSec: dt, onGround: false });
  expect(gStop).toBeLessThan(aStop);
  expect(gStop).toBeGreaterThan(0);

  // Zero dt returns current velocity unchanged
  expect(stepHorizontalVelocity({ currentVx: 55, targetVx: 140, dtSec: 0, onGround: true })).toBe(55);
});

test('movement B1: corner nudge menggeser player saat menyenggol sudut plafon tipis', () => {
  const tileSize = 32;
  // Only tile (col=1, row=0) is solid
  const isSolidAt = (col, row) => col === 1 && row === 0;

  // Player barely clips right side of col 1 (left side of body at x=60, overlap with col 1 is 4px)
  const nudgeRight = computeCeilingCornerNudge({
    bodyX: 60,
    bodyY: 32,
    bodyW: 16,
    tileSize,
    maxNudgePx: 6,
    isSolidAt,
  });
  expect(nudgeRight).toBe(4);

  // Player barely clips left side of col 1 (body right edge at 36, overlap is 4px)
  const nudgeLeft = computeCeilingCornerNudge({
    bodyX: 20,
    bodyY: 32,
    bodyW: 16,
    tileSize,
    maxNudgePx: 6,
    isSolidAt,
  });
  expect(nudgeLeft).toBe(-4);

  // Overlap too big (> maxNudgePx) -> no nudge
  const noNudge = computeCeilingCornerNudge({
    bodyX: 26,
    bodyY: 32,
    bodyW: 16,
    tileSize,
    maxNudgePx: 6,
    isSolidAt,
  });
  expect(noNudge).toBe(0);

  // Both columns blocked -> no nudge
  expect(
    computeCeilingCornerNudge({
      bodyX: 26,
      bodyY: 32,
      bodyW: 16,
      tileSize,
      maxNudgePx: 6,
      isSolidAt: () => true,
    })
  ).toBe(0);
});

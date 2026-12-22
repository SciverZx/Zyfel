
const MAX_AI_DT_SEC = 0.25;

export function rollRange(min, max, rng = Math.random) {
  const a = Number.isFinite(min) ? min : 0;
  const b = Number.isFinite(max) ? max : a;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const raw = typeof rng === 'function' ? rng() : Math.random();
  const r = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
  return lo + (hi - lo) * r;
}

export function isPlayerInAggro({ dx, dy } = {}, rangeX = 0, rangeY = 0) {
  if (
    !Number.isFinite(dx) ||
    !Number.isFinite(dy) ||
    !Number.isFinite(rangeX) ||
    !Number.isFinite(rangeY)
  ) {
    return false;
  }
  return Math.abs(dx) <= rangeX && Math.abs(dy) <= rangeY;
}

export function createSlimeBrain(rng = Math.random, cfg = {}) {
  const minIdle = cfg.SLIME_WAIT_IDLE_MIN ?? 1.2;
  const maxIdle = cfg.SLIME_WAIT_IDLE_MAX ?? 2.4;
  return {
    facing: 1,
    waitSec: rollRange(minIdle, maxIdle, rng),
    landSec: 0,
    wasOnGround: true,
  };
}

export function stepSlimeBrain(brain, input = {}, cfg = {}, rng = Math.random) {
  const safeBrain = brain ?? createSlimeBrain(rng, cfg);
  const dt = Number.isFinite(input?.dtSec) && input.dtSec > 0
    ? Math.min(input.dtSec, MAX_AI_DT_SEC)
    : 0;
  const onGround = Boolean(input?.onGround);
  const staggered = Boolean(input?.staggered);
  const dx = input?.dxToPlayer;
  const dy = input?.dyToPlayer;
  const blockedFront = Boolean(input?.blockedFront);

  const aggroRangeX = cfg.SLIME_AGGRO_RANGE_PX ?? 224;
  const aggroRangeY = cfg.SLIME_AGGRO_Y_PX ?? 160;
  const hopVx = cfg.SLIME_HOP_VX ?? 90;
  const hopVy = cfg.SLIME_HOP_VY ?? 280;
  const hopVyBig = cfg.SLIME_HOP_VY_BIG ?? 340;
  const wanderVx = cfg.SLIME_WANDER_VX ?? 40;
  const wanderVy = cfg.SLIME_WANDER_VY ?? 220;
  const wanderChance = cfg.SLIME_WANDER_CHANCE ?? 0.4;
  const waitAggroMin = cfg.SLIME_WAIT_AGGRO_MIN ?? 0.5;
  const waitAggroMax = cfg.SLIME_WAIT_AGGRO_MAX ?? 0.9;
  const waitIdleMin = cfg.SLIME_WAIT_IDLE_MIN ?? 1.2;
  const waitIdleMax = cfg.SLIME_WAIT_IDLE_MAX ?? 2.4;
  const landTime = cfg.SLIME_LAND_TIME ?? 0.15;

  const inAggro = isPlayerInAggro({ dx, dy }, aggroRangeX, aggroRangeY);
  const next = {
    facing: safeBrain.facing < 0 ? -1 : 1,
    waitSec: Number.isFinite(safeBrain.waitSec) ? safeBrain.waitSec : 0,
    landSec: Number.isFinite(safeBrain.landSec) ? Math.max(0, safeBrain.landSec) : 0,
    wasOnGround: onGround,
  };

  if (!safeBrain.wasOnGround && onGround) {
    next.landSec = landTime;
    next.waitSec = inAggro
      ? rollRange(waitAggroMin, waitAggroMax, rng)
      : rollRange(waitIdleMin, waitIdleMax, rng);
  }

  if (!onGround) {
    return { brain: next, action: null, anim: 'jump' };
  }

  if (staggered) {
    return { brain: next, action: null, anim: 'idle' };
  }

  if (next.landSec > 0) {
    next.landSec = Math.max(0, next.landSec - dt);
    return { brain: next, action: null, anim: 'land' };
  }

  next.waitSec = Math.max(0, next.waitSec - dt);
  if (next.waitSec <= 0) {
    if (inAggro) {
      const dir = dx > 0 ? 1 : (dx < 0 ? -1 : next.facing);
      const vy = -(blockedFront ? hopVyBig : hopVy);
      next.facing = dir;
      next.waitSec = rollRange(waitAggroMin, waitAggroMax, rng);
      return {
        brain: next,
        action: { type: 'hop', vx: dir * hopVx, vy, facing: dir },
        anim: 'idle',
      };
    }

    next.waitSec = rollRange(waitIdleMin, waitIdleMax, rng);
    const r = typeof rng === 'function' ? rng() : Math.random();
    if (r < wanderChance) {
      const rDir = typeof rng === 'function' ? rng() : Math.random();
      const dir = rDir < 0.5 ? -1 : 1;
      next.facing = dir;
      return {
        brain: next,
        action: { type: 'hop', vx: dir * wanderVx, vy: -wanderVy, facing: dir },
        anim: 'idle',
      };
    }
  }

  return { brain: next, action: null, anim: 'idle' };
}

export function normalize2(dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
    return { x: 0, y: 0 };
  }
  const len = Math.hypot(dx, dy);
  if (len <= 1e-8) {
    return { x: 0, y: 0 };
  }
  return { x: dx / len, y: dy / len };
}

export function steerToward(current, desired, accel, dtSec) {
  const cur = Number.isFinite(current) ? current : 0;
  const tgt = Number.isFinite(desired) ? desired : cur;
  const acc = Number.isFinite(accel) && accel > 0 ? accel : 0;
  const dt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, MAX_AI_DT_SEC) : 0;
  const maxStep = acc * dt;
  const diff = tgt - cur;
  if (Math.abs(diff) <= maxStep) {
    return tgt;
  }
  return cur + Math.sign(diff) * maxStep;
}

export function createBatBrain(rng = Math.random) {
  const raw = typeof rng === 'function' ? rng() : Math.random();
  const r = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
  return {
    state: 'idle',
    retreatSec: 0,
    phase: r * Math.PI * 2,
    facing: 1,
    aggroAnnounced: false,
  };
}

export function stepBatBrain(brain, input = {}, cfg = {}) {
  const safeBrain = brain ?? createBatBrain();
  const dt = Number.isFinite(input?.dtSec) && input.dtSec > 0
    ? Math.min(input.dtSec, MAX_AI_DT_SEC)
    : 0;
  const timeSec = Number.isFinite(input?.timeSec) ? input.timeSec : 0;
  const dx = input?.dx;
  const dy = input?.dy;
  const hasPlayer = Number.isFinite(dx) && Number.isFinite(dy);
  const dist = hasPlayer ? Math.hypot(dx, dy) : Infinity;

  const staggered = Boolean(input?.staggered);
  const justHitPlayer = Boolean(input?.justHitPlayer);
  const blocked = {
    left: Boolean(input?.blocked?.left),
    right: Boolean(input?.blocked?.right),
    up: Boolean(input?.blocked?.up),
    down: Boolean(input?.blocked?.down),
  };

  const aggroRange = cfg.BAT_AGGRO_RANGE_PX ?? 192;
  const loseRange = cfg.BAT_LOSE_RANGE_PX ?? 320;
  const chaseSpeed = cfg.BAT_CHASE_SPEED ?? 110;
  const retreatSpeed = cfg.BAT_RETREAT_SPEED ?? 130;
  const retreatDuration = cfg.BAT_RETREAT_SEC ?? 1.0;
  const wobbleAmp = cfg.BAT_WOBBLE_AMP ?? 60;
  const wobbleFreq = cfg.BAT_WOBBLE_FREQ ?? 4.0;
  const idleDrift = cfg.BAT_IDLE_DRIFT ?? 14;
  const idleBob = cfg.BAT_IDLE_BOB ?? 12;

  const next = {
    state: safeBrain.state === 'chase' || safeBrain.state === 'retreat' ? safeBrain.state : 'idle',
    retreatSec: Number.isFinite(safeBrain.retreatSec) ? Math.max(0, safeBrain.retreatSec) : 0,
    phase: Number.isFinite(safeBrain.phase) ? safeBrain.phase : 0,
    facing: safeBrain.facing < 0 ? -1 : 1,
    aggroAnnounced: Boolean(safeBrain.aggroAnnounced),
  };

  let aggroStarted = false;

  if (staggered) {
    return {
      brain: next,
      desiredVx: 0,
      desiredVy: 0,
      state: next.state,
      facing: next.facing,
      events: { aggroStarted: false },
    };
  }

  if (justHitPlayer) {
    next.state = 'retreat';
    next.retreatSec = retreatDuration;
  }

  const idleVx = () => Math.sin(timeSec * 0.5 + next.phase) * idleDrift;
  const idleVy = () => Math.sin(timeSec * 1.6 + next.phase) * idleBob;

  let desiredVx = 0;
  let desiredVy = 0;

  if (next.state === 'idle') {
    desiredVx = idleVx();
    desiredVy = idleVy();
    if (hasPlayer && dist <= aggroRange) {
      next.state = 'chase';
      if (!next.aggroAnnounced) {
        aggroStarted = true;
        next.aggroAnnounced = true;
      }
    }
  } else if (next.state === 'chase') {
    if (!hasPlayer || dist > loseRange) {
      next.state = 'idle';
      next.aggroAnnounced = false;
      desiredVx = idleVx();
      desiredVy = idleVy();
    } else {
      const dir = normalize2(dx, dy);
      const wobble = Math.sin(timeSec * wobbleFreq + next.phase) * wobbleAmp;
      desiredVx = dir.x * chaseSpeed + (-dir.y) * wobble;
      desiredVy = dir.y * chaseSpeed + dir.x * wobble;
    }
  } else if (next.state === 'retreat') {
    const away = hasPlayer ? normalize2(-dx, -dy) : { x: -next.facing, y: 0 };
    const rDir = normalize2(away.x, away.y - 0.4);
    desiredVx = rDir.x * retreatSpeed;
    desiredVy = rDir.y * retreatSpeed;
    next.retreatSec = Math.max(0, next.retreatSec - dt);
    if (next.retreatSec <= 0) {
      if (hasPlayer && dist <= loseRange) {
        next.state = 'chase';
      } else {
        next.state = 'idle';
        next.aggroAnnounced = false;
      }
    }
  }

  if ((blocked.left && desiredVx < 0) || (blocked.right && desiredVx > 0)) {
    desiredVx = 0;
    const pushDir = hasPlayer && dy > 1e-3 ? 1 : -1;
    desiredVy += pushDir * chaseSpeed;
  }
  if (blocked.up && desiredVy < 0) {
    desiredVy = 0;
  }
  if (blocked.down && desiredVy > 0) {
    desiredVy = 0;
  }

  if (Math.abs(desiredVx) > 5) {
    next.facing = desiredVx > 0 ? 1 : -1;
  }

  return {
    brain: next,
    desiredVx,
    desiredVy,
    state: next.state,
    facing: next.facing,
    events: { aggroStarted },
  };
}

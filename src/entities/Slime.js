import Enemy from './Enemy.js';
import { createSlimeBrain, stepSlimeBrain } from '../logic/enemyAI.js';
import {
  SLIME_AGGRO_RANGE_PX,
  SLIME_AGGRO_Y_PX,
  SLIME_HOP_VX,
  SLIME_HOP_VY,
  SLIME_HOP_VY_BIG,
  SLIME_WANDER_VX,
  SLIME_WANDER_VY,
  SLIME_WANDER_CHANCE,
  SLIME_WAIT_AGGRO_MIN,
  SLIME_WAIT_AGGRO_MAX,
  SLIME_WAIT_IDLE_MIN,
  SLIME_WAIT_IDLE_MAX,
  SLIME_LAND_TIME,
  SLIME_GROUND_DRAG,
} from '../config.js';

const SLIME_AI_CFG = {
  SLIME_AGGRO_RANGE_PX,
  SLIME_AGGRO_Y_PX,
  SLIME_HOP_VX,
  SLIME_HOP_VY,
  SLIME_HOP_VY_BIG,
  SLIME_WANDER_VX,
  SLIME_WANDER_VY,
  SLIME_WANDER_CHANCE,
  SLIME_WAIT_AGGRO_MIN,
  SLIME_WAIT_AGGRO_MAX,
  SLIME_WAIT_IDLE_MIN,
  SLIME_WAIT_IDLE_MAX,
  SLIME_LAND_TIME,
};

function ensureSlimeAnimations(scene) {
  if (!scene?.anims || !scene.textures?.exists('slime')) return false;
  if (!scene.anims.exists('slime_idle')) {
    scene.anims.create({
      key: 'slime_idle',
      frames: scene.anims.generateFrameNumbers('slime', { start: 0, end: 1 }),
      frameRate: 3,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('slime_jump')) {
    scene.anims.create({
      key: 'slime_jump',
      frames: [{ key: 'slime', frame: 2 }],
      frameRate: 1,
      repeat: 0,
    });
  }
  if (!scene.anims.exists('slime_land')) {
    scene.anims.create({
      key: 'slime_land',
      frames: [{ key: 'slime', frame: 3 }],
      frameRate: 1,
      repeat: 0,
    });
  }
  return true;
}

export default class Slime extends Enemy {
  constructor(scene, opts) {
    super(scene, opts);
    this.hasSlimeTexture = ensureSlimeAnimations(scene);
    this.brain = createSlimeBrain(Math.random, SLIME_AI_CFG);
    if (this.hasSlimeTexture && this.sprite) {
      this.sprite.setFrame(0);
      this.sprite.play('slime_idle');
    }
  }

  update(dtSecOrNowMs, ctx = null) {
    if (this.destroyed) return;
    const isCtxCall = ctx !== null && typeof ctx === 'object';
    const nowMs = isCtxCall ? (ctx.nowMs ?? this.scene?.gameClockMs ?? 0) : dtSecOrNowMs;
    const dtSec = isCtxCall ? dtSecOrNowMs : 0;

    super.update(nowMs);
    if (this.destroyed || this.dying || !this.sprite?.body) return;

    const body = this.sprite.body;
    const onGround = Boolean(body.blocked.down);
    const wasOnGround = this.brain.wasOnGround;
    const staggered = this.isStaggered;

    const facingNow = this.brain.facing < 0 ? -1 : 1;
    const blockedFront = facingNow > 0 ? Boolean(body.blocked.right) : Boolean(body.blocked.left);

    const playerBody = ctx?.playerBody ?? null;
    const dxToPlayer = playerBody
      ? (playerBody.x + playerBody.w / 2) - body.center.x
      : NaN;
    const dyToPlayer = playerBody
      ? (playerBody.y + playerBody.h / 2) - body.center.y
      : NaN;

    const rng = typeof ctx?.rng === 'function' ? ctx.rng : Math.random;
    const res = stepSlimeBrain(
      this.brain,
      { dtSec, onGround, staggered, dxToPlayer, dyToPlayer, blockedFront },
      SLIME_AI_CFG,
      rng
    );
    this.brain = res.brain;

    if (!wasOnGround && onGround) {
      this.scene?.events?.emit('enemy-land', {
        id: this.id,
        kind: this.kind,
        x: body.center.x,
        y: body.center.y,
      });
    }

    body.setDragX(onGround && !staggered ? SLIME_GROUND_DRAG : 0);

    if (res.action && res.action.type === 'hop') {
      body.setVelocity(res.action.vx, res.action.vy);
      this.sprite.setFlipX(res.action.facing < 0);
      this.scene?.events?.emit('enemy-hop', {
        id: this.id,
        kind: this.kind,
        x: body.center.x,
        y: body.center.y,
      });
    }

    if (this.hasSlimeTexture) {
      const animKey =
        res.anim === 'jump'
          ? 'slime_jump'
          : (res.anim === 'land' ? 'slime_land' : 'slime_idle');
      if (this.sprite.anims.currentAnim?.key !== animKey) {
        this.sprite.play(animKey, true);
      }
    }
  }
}

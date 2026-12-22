import Enemy from './Enemy.js';
import { createBatBrain, stepBatBrain, steerToward } from '../logic/enemyAI.js';
import {
  BAT_AGGRO_RANGE_PX,
  BAT_LOSE_RANGE_PX,
  BAT_CHASE_SPEED,
  BAT_RETREAT_SPEED,
  BAT_ACCEL,
  BAT_AIR_DRAG,
  BAT_RETREAT_SEC,
  BAT_WOBBLE_AMP,
  BAT_WOBBLE_FREQ,
  BAT_IDLE_DRIFT,
  BAT_IDLE_BOB,
  BAT_FLAP_FPS,
  BAT_FLAP_SOUND_INTERVAL_MS,
} from '../config.js';

const BAT_AI_CFG = {
  BAT_AGGRO_RANGE_PX,
  BAT_LOSE_RANGE_PX,
  BAT_CHASE_SPEED,
  BAT_RETREAT_SPEED,
  BAT_RETREAT_SEC,
  BAT_WOBBLE_AMP,
  BAT_WOBBLE_FREQ,
  BAT_IDLE_DRIFT,
  BAT_IDLE_BOB,
};

function ensureBatAnimations(scene) {
  if (!scene?.anims || !scene.textures?.exists('cave_bat')) return false;
  if (!scene.anims.exists('bat_fly')) {
    scene.anims.create({
      key: 'bat_fly',
      frames: scene.anims.generateFrameNumbers('cave_bat', { start: 0, end: 3 }),
      frameRate: BAT_FLAP_FPS,
      repeat: -1,
    });
  }
  return true;
}

export default class CaveBat extends Enemy {
  constructor(scene, opts) {
    super(scene, opts);
    this.hasBatTexture = ensureBatAnimations(scene);
    this.brain = createBatBrain(Math.random);
    this.justHitPlayer = false;
    this.nextFlapSoundMs = 0;

    if (this.sprite?.body) {
      this.sprite.body.setAllowGravity(false);
      this.sprite.body.setDrag(0, 0);
    }

    if (this.hasBatTexture && this.sprite) {
      this.sprite.setFrame(0);
      this.sprite.play('bat_fly');
    }
  }

  onHitPlayer() {
    this.justHitPlayer = true;
  }

  update(dtSecOrNowMs, ctx = null) {
    if (this.destroyed) return;
    const isCtxCall = ctx !== null && typeof ctx === 'object';
    const nowMs = isCtxCall ? (ctx.nowMs ?? this.scene?.gameClockMs ?? 0) : dtSecOrNowMs;
    const dtSec = isCtxCall ? dtSecOrNowMs : 0;
    const timeSec = isCtxCall && Number.isFinite(ctx.timeSec) ? ctx.timeSec : nowMs / 1000;

    super.update(nowMs);
    if (this.destroyed || this.dying || !this.sprite?.body) return;

    const body = this.sprite.body;
    const staggered = this.isStaggered;
    const playerBody = ctx?.playerBody ?? null;
    const dx = playerBody
      ? (playerBody.x + playerBody.w / 2) - body.center.x
      : NaN;
    const dy = playerBody
      ? (playerBody.y + playerBody.h / 2) - body.center.y
      : NaN;

    const blocked = {
      left: Boolean(body.blocked.left),
      right: Boolean(body.blocked.right),
      up: Boolean(body.blocked.up),
      down: Boolean(body.blocked.down),
    };

    const hitFlag = this.justHitPlayer;
    if (!staggered) {
      this.justHitPlayer = false;
    }

    const res = stepBatBrain(
      this.brain,
      {
        dtSec,
        timeSec,
        dx,
        dy,
        blocked,
        staggered,
        justHitPlayer: hitFlag,
      },
      BAT_AI_CFG
    );
    this.brain = res.brain;

    if (staggered) {
      body.setDrag(BAT_AIR_DRAG, BAT_AIR_DRAG);
    } else {
      body.setDrag(0, 0);
      const nextVx = steerToward(body.velocity.x, res.desiredVx, BAT_ACCEL, dtSec);
      const nextVy = steerToward(body.velocity.y, res.desiredVy, BAT_ACCEL, dtSec);
      body.setVelocity(nextVx, nextVy);
    }

    this.sprite.setFlipX(res.facing < 0);

    if (res.events?.aggroStarted) {
      this.scene?.events?.emit('enemy-aggro', {
        id: this.id,
        kind: this.kind,
        x: body.center.x,
        y: body.center.y,
      });
    }

    if ((res.state === 'chase' || res.state === 'retreat') && nowMs >= this.nextFlapSoundMs) {
      this.nextFlapSoundMs = nowMs + BAT_FLAP_SOUND_INTERVAL_MS;
      this.scene?.events?.emit('enemy-flap', {
        id: this.id,
        kind: this.kind,
        x: body.center.x,
        y: body.center.y,
      });
    }
  }
}

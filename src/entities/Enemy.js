import { createHealth, applyDamage, isDead } from '../logic/combat.js';
import {
  ENEMY_HIT_INVULN_MS,
  ENEMY_FLASH_MS,
  ENEMY_DEATH_FADE_MS,
} from '../config.js';

export default class Enemy {
  constructor(scene, { id, kind, def, x, y, onDestroyed = null }) {
    this.scene = scene;
    this.id = id;
    this.kind = kind;
    this.def = def;
    this.onDestroyed = onDestroyed;

    this.health = createHealth(def.hp);
    this.alive = true;
    this.dying = false;
    this.destroyed = false;
    this.flashUntilMs = 0;
    this.staggerUntilMs = 0;
    this.deathStartMs = 0;

    const textureKey = scene.textures?.exists(def.texture) ? def.texture : 'enemy';
    this.sprite = scene.physics.add.sprite(x, y, textureKey);
    this.sprite.setDepth(2);
    this.sprite.setCollideWorldBounds(true);
    if (this.sprite.body) {
      const bw = def.bodyW ?? 32;
      const bh = def.bodyH ?? 32;
      this.sprite.body.setSize(bw, bh);
      if (Number.isFinite(def.bodyOffsetX) && Number.isFinite(def.bodyOffsetY)) {
        this.sprite.body.setOffset(def.bodyOffsetX, def.bodyOffsetY);
      }
      this.sprite.body.setDragX(400);
    }
    this.sprite.setData('enemyId', id);
  }

  get isStaggered() {
    return this.scene && this.scene.gameClockMs < this.staggerUntilMs;
  }

  getRect() {
    const body = this.sprite?.body;
    if (!body) return null;
    return {
      x: body.x,
      y: body.y,
      w: body.width,
      h: body.height,
    };
  }

  getCenterX() {
    return this.sprite?.body ? this.sprite.body.center.x : (this.sprite?.x ?? 0);
  }

  getCenterY() {
    return this.sprite?.body ? this.sprite.body.center.y : (this.sprite?.y ?? 0);
  }

  isAlive() {
    return !this.destroyed && !this.dying && this.alive && !isDead(this.health);
  }

  takeHit({ amount, knockbackVx = 0, knockbackVy = 0, nowMs }) {
    if (!this.isAlive()) {
      return { health: this.health, dealt: 0, killed: false, blocked: true };
    }

    const result = applyDamage(this.health, amount, nowMs, {
      invulnMs: ENEMY_HIT_INVULN_MS,
    });
    if (result.blocked) {
      return result;
    }

    const staggerMs = Number.isFinite(this.def?.staggerMs) ? this.def.staggerMs : ENEMY_FLASH_MS;
    this.health = result.health;
    this.flashUntilMs = nowMs + ENEMY_FLASH_MS;
    this.staggerUntilMs = nowMs + staggerMs;

    if (this.sprite) {
      this.sprite.setTintFill(0xffffff);
      if (this.sprite.body) {
        this.sprite.body.setVelocity(knockbackVx, knockbackVy);
      }
    }

    if (result.killed) {
      this.alive = false;
    }

    return result;
  }

  onHitPlayer() {
  }

  die(nowMs) {
    if (this.destroyed || this.dying) return;
    this.alive = false;
    this.dying = true;
    this.deathStartMs = nowMs;

    const x = this.getCenterX();
    const y = this.getCenterY();

    if (this.sprite?.body) {
      this.sprite.body.setVelocity(0, 0);
      this.sprite.body.setAllowGravity(false);
      this.sprite.body.enable = false;
    }

    this.scene?.events?.emit('enemy-killed', {
      id: this.id,
      kind: this.kind,
      x,
      y,
    });

    if (ENEMY_DEATH_FADE_MS <= 0) {
      this.destroy();
    }
  }

  update(nowMs) {
    if (this.destroyed) return;

    if (this.sprite) {
      if (nowMs < this.flashUntilMs) {
        this.sprite.setTintFill(0xffffff);
      } else if (this.sprite.isTinted) {
        this.sprite.clearTint();
      }
    }

    if (this.dying) {
      const elapsed = nowMs - this.deathStartMs;
      const alpha = Math.max(0, 1 - elapsed / ENEMY_DEATH_FADE_MS);
      if (this.sprite) {
        this.sprite.setAlpha(alpha);
      }
      if (elapsed >= ENEMY_DEATH_FADE_MS) {
        this.destroy();
      }
      return;
    }

    if (isDead(this.health) && !this.dying) {
      this.die(nowMs);
    }
  }

  despawn() {
    if (this.destroyed) return;
    const id = this.id;
    const kind = this.kind;
    this.alive = false;
    this.dying = false;
    this.scene?.events?.emit('enemy-despawned', { id, kind });
    this.destroy();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.alive = false;
    if (this.sprite) {
      this.sprite.destroy();
      this.sprite = null;
    }
    if (typeof this.onDestroyed === 'function') {
      const cb = this.onDestroyed;
      this.onDestroyed = null;
      cb(this.id);
    }
  }
}

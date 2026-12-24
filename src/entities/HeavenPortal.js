import {
  HEAVEN_PORTAL_WIDTH_PX,
  HEAVEN_PORTAL_HEIGHT_PX,
  HEAVEN_PORTAL_SPAWN_DURATION_SEC,
  HEAVEN_PORTAL_DISPERSE_DURATION_SEC,
  HEAVEN_PORTAL_IDLE_FPS,
  HEAVEN_PORTAL_ACTIVE_FPS,
  HEAVEN_PORTAL_PARTICLE_POOL_SIZE,
} from '../config.js';
import { ensureHeavenPortalTextures } from '../graphics/heavenPortalSprites.js';

function easeOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) ** 3;
}

export default class HeavenPortal {
  constructor(scene, {
    x = 0,
    y = 0,
    promptLabel = '[E] Masuk ke Surga',
    skipSpawnAnim = false,
  } = {}) {
    this.scene = scene;
    this.x = Math.round(x);
    this.y = Math.round(y);
    this.centerX = this.x;
    this.centerY = Math.round(this.y - HEAVEN_PORTAL_HEIGHT_PX * 0.48);
    this.promptLabel = promptLabel;
    this.destroyed = false;
    this.visible = true;

    ensureHeavenPortalTextures(scene);
    this.ensureAnimations();

    // State machine: 'spawning' | 'idle' | 'active' | 'dispersing'
    this.state = skipSpawnAnim ? 'idle' : 'spawning';
    this.stateTime = 0;
    this.elapsed = 0;
    this.onDisperseDone = null;

    // 1. Stepped pixel ambient glow + ground glow
    this.glowSprite = scene.add
      .image(this.centerX, this.centerY, 'heaven_portal_glow')
      .setDepth(0.8)
      .setAlpha(skipSpawnAnim ? 0.65 : 0);

    this.groundGlowSprite = scene.add
      .image(this.x, this.y - 2, 'heaven_portal_ground_glow')
      .setDepth(0.9)
      .setAlpha(skipSpawnAnim ? 0.75 : 0);

    // Subtle glow illuminating nearby player
    this.playerGlowSprite = scene.add
      .image(this.centerX, this.centerY, 'heaven_portal_glow')
      .setScale(0.55)
      .setDepth(2.3)
      .setAlpha(0)
      .setVisible(false);

    // 2. Swirling vortex center (positioned inside arch doorway)
    this.vortexSprite = scene.add
      .sprite(this.centerX, Math.round(this.y - 40), 'heaven_portal_vortex', 0)
      .setDepth(1.1)
      .setScale(skipSpawnAnim ? 1 : 0.05)
      .setAlpha(skipSpawnAnim ? 1 : 0);

    // 3. Arched cloud gate (origin bottom-center so it sits flush on ground)
    this.archSprite = scene.add
      .sprite(this.x, this.y, 'heaven_portal_arch', 0)
      .setOrigin(0.5, 1)
      .setDepth(1.3)
      .setAlpha(skipSpawnAnim ? 1 : 0);

    this.archSprite.play('heaven-portal-arch-idle');
    this.vortexSprite.play('heaven-portal-vortex-idle');

    // 4. Gathering / dispersing cloud puffs (reused pool of 6)
    this.gatherOffsets = [
      { startX: -72, startY: -16, endX: -20, endY: -16 },
      { startX: 72, startY: -16, endX: 20, endY: -16 },
      { startX: -84, startY: -48, endX: -22, endY: -46 },
      { startX: 84, startY: -48, endX: 22, endY: -46 },
      { startX: -60, startY: -84, endX: -12, endY: -78 },
      { startX: 60, startY: -84, endX: 12, endY: -78 },
    ];
    this.gatherClouds = this.gatherOffsets.map((cfg) =>
      scene.add
        .image(this.x + cfg.startX, this.y + cfg.startY, 'heaven_portal_cloud_puff')
        .setDepth(1.5)
        .setVisible(!skipSpawnAnim)
        .setAlpha(skipSpawnAnim ? 0 : 0.9)
    );

    // 5. Fixed-size object pool for portal particles (cloud wisps, gold sparkles, white feathers)
    this.particlePool = [];
    this.particleCursor = 0;
    for (let i = 0; i < HEAVEN_PORTAL_PARTICLE_POOL_SIZE; i += 1) {
      const sprite = scene.add
        .sprite(0, 0, 'heaven_portal_particles', 0)
        .setDepth(3.2)
        .setVisible(false);
      this.particlePool.push({
        sprite,
        active: false,
        kind: 'wisp', // 'wisp' | 'sparkle' | 'feather' | 'burst'
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        phase: 0,
        age: 0,
        lifetime: 1,
      });
    }

    this.wispTimer = 0;
    this.sparkleTimer = 0;
    this.featherTimer = 0;

    // 6. Interaction prompt text above arch
    this.promptText = scene.add
      .text(this.x, Math.round(this.y - HEAVEN_PORTAL_HEIGHT_PX - 8), this.promptLabel, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fff8dc',
        backgroundColor: '#1a1410',
        padding: { left: 4, right: 4, top: 2, bottom: 2 },
        stroke: '#1a1410',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 1)
      .setDepth(22)
      .setVisible(false);
  }

  ensureAnimations() {
    const anims = this.scene?.anims;
    if (!anims) return;
    if (!anims.exists('heaven-portal-arch-idle')) {
      anims.create({
        key: 'heaven-portal-arch-idle',
        frames: anims.generateFrameNumbers('heaven_portal_arch', { start: 0, end: 7 }),
        frameRate: HEAVEN_PORTAL_IDLE_FPS,
        repeat: -1,
      });
    }
    if (!anims.exists('heaven-portal-vortex-idle')) {
      anims.create({
        key: 'heaven-portal-vortex-idle',
        frames: anims.generateFrameNumbers('heaven_portal_vortex', { start: 0, end: 7 }),
        frameRate: HEAVEN_PORTAL_IDLE_FPS,
        repeat: -1,
      });
    }
    if (!anims.exists('heaven-portal-vortex-active')) {
      anims.create({
        key: 'heaven-portal-vortex-active',
        frames: anims.generateFrameNumbers('heaven_portal_vortex_active', { start: 0, end: 7 }),
        frameRate: HEAVEN_PORTAL_ACTIVE_FPS,
        repeat: -1,
      });
    }
  }

  isReady() {
    return !this.destroyed && (this.state === 'idle' || this.state === 'active');
  }

  getCenter() {
    return { x: this.centerX, y: this.centerY };
  }

  getWidth() {
    return HEAVEN_PORTAL_WIDTH_PX;
  }

  getHeight() {
    return HEAVEN_PORTAL_HEIGHT_PX;
  }

  acquireParticle() {
    if (!this.particlePool || this.particlePool.length === 0) return null;
    const len = this.particlePool.length;
    for (let i = 0; i < len; i += 1) {
      const idx = (this.particleCursor + i) % len;
      if (!this.particlePool[idx].active) {
        this.particleCursor = (idx + 1) % len;
        return this.particlePool[idx];
      }
    }
    const recycled = this.particlePool[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % len;
    return recycled;
  }

  spawnParticle(kind) {
    if (!this.visible || this.destroyed) return;
    const p = this.acquireParticle();
    if (!p) return;

    p.active = true;
    p.kind = kind;
    p.age = 0;
    p.phase = Math.random() * Math.PI * 2;

    if (kind === 'wisp') {
      p.x = this.x + (Math.random() - 0.5) * 60;
      p.y = this.y - 6 - Math.random() * 24;
      p.vx = (Math.random() - 0.5) * 10;
      p.vy = -(16 + Math.random() * 16);
      p.lifetime = 1.1 + Math.random() * 0.7;
      p.sprite.setFrame(0);
    } else if (kind === 'sparkle') {
      p.x = this.centerX + (Math.random() - 0.5) * 66;
      p.y = this.centerY + (Math.random() - 0.5) * 76;
      p.vx = (Math.random() - 0.5) * 8;
      p.vy = -(6 + Math.random() * 10);
      p.lifetime = 0.65 + Math.random() * 0.65;
      p.sprite.setFrame(Math.random() < 0.45 ? 2 : 1);
    } else if (kind === 'feather') {
      p.x = this.x + (Math.random() - 0.5) * 70;
      p.y = this.y - HEAVEN_PORTAL_HEIGHT_PX - 8 - Math.random() * 14;
      p.vx = (Math.random() - 0.5) * 8;
      p.vy = 14 + Math.random() * 10;
      p.lifetime = 2.4 + Math.random() * 1.1;
      p.sprite.setFrame(3);
    }

    p.sprite.setPosition(Math.round(p.x), Math.round(p.y));
    p.sprite.setAlpha(1);
    p.sprite.setVisible(true);
  }

  triggerEnterBurst() {
    if (this.destroyed || !this.visible) return;
    for (let i = 0; i < 20; i += 1) {
      const p = this.acquireParticle();
      if (!p) break;
      const angle = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const speed = 55 + Math.random() * 95;
      p.active = true;
      p.kind = 'burst';
      p.x = this.centerX;
      p.y = this.centerY;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.phase = Math.random() * Math.PI * 2;
      p.age = 0;
      p.lifetime = 0.45 + Math.random() * 0.35;
      p.sprite.setFrame(i % 3 === 0 ? 0 : (i % 2 === 0 ? 2 : 1));
      p.sprite.setPosition(Math.round(p.x), Math.round(p.y));
      p.sprite.setAlpha(1);
      p.sprite.setVisible(true);
    }
  }

  disperse(onComplete = null) {
    if (this.destroyed || this.state === 'dispersing') return;
    this.state = 'dispersing';
    this.stateTime = 0;
    this.onDisperseDone = onComplete;
    this.promptText?.setVisible(false);
    this.playerGlowSprite?.setVisible(false);
    for (let i = 0; i < this.gatherClouds.length; i += 1) {
      const cfg = this.gatherOffsets[i];
      this.gatherClouds[i]
        .setPosition(Math.round(this.x + cfg.endX), Math.round(this.y + cfg.endY))
        .setAlpha(0.95)
        .setVisible(this.visible);
    }
  }

  resetParticles() {
    if (!this.particlePool) return;
    for (const p of this.particlePool) {
      p.active = false;
      p.sprite?.setVisible(false);
    }
  }

  setVisible(visible) {
    this.visible = Boolean(visible);
    if (this.destroyed) return;
    this.glowSprite?.setVisible(this.visible);
    this.groundGlowSprite?.setVisible(this.visible);
    this.vortexSprite?.setVisible(this.visible);
    this.archSprite?.setVisible(this.visible);
    if (!this.visible) {
      this.promptText?.setVisible(false);
      this.playerGlowSprite?.setVisible(false);
      for (const c of this.gatherClouds) c.setVisible(false);
      this.resetParticles();
    } else if (this.state === 'spawning' || this.state === 'dispersing') {
      for (const c of this.gatherClouds) c.setVisible(true);
    }
  }

  updateParticles(dt, suctionActive) {
    for (const p of this.particlePool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.lifetime) {
        p.active = false;
        p.sprite.setVisible(false);
        continue;
      }

      const lifeRatio = p.age / p.lifetime;

      if (suctionActive && p.kind !== 'burst') {
        // Pull particles gently toward the vortex center when portal is active
        const dx = this.centerX - p.x;
        const dy = this.centerY - p.y;
        const dist = Math.max(8, Math.hypot(dx, dy));
        const pull = 125;
        p.vx += (dx / dist) * pull * dt;
        p.vy += (dy / dist) * pull * dt;
        // Clamp speed and despawn if sucked right into the core
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (dist < 10) {
          p.active = false;
          p.sprite.setVisible(false);
          continue;
        }
      }

      if (p.kind === 'feather') {
        const swayVx = Math.sin(p.age * 3.8 + p.phase) * 20;
        p.x += (p.vx + swayVx) * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'burst') {
        p.vx *= Math.max(0.85, 1 - dt * 3.2);
        p.vy *= Math.max(0.85, 1 - dt * 3.2);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      p.sprite.setPosition(Math.round(p.x), Math.round(p.y));

      if (p.kind === 'sparkle') {
        const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(p.age * 11 + p.phase));
        const fade = lifeRatio > 0.7 ? (1 - lifeRatio) / 0.3 : 1;
        p.sprite.setAlpha(Math.max(0, twinkle * fade));
      } else {
        const fadeIn = lifeRatio < 0.15 ? lifeRatio / 0.15 : 1;
        const fadeOut = lifeRatio > 0.65 ? (1 - lifeRatio) / 0.35 : 1;
        p.sprite.setAlpha(Math.max(0, Math.min(1, fadeIn * fadeOut)));
      }
    }
  }

  update(dt, {
    isActive = false,
    canInteract = false,
    glowOnPlayer = 0,
    playerX = 0,
    playerY = 0,
  } = {}) {
    if (this.destroyed) return;
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
    this.elapsed += safeDt;
    this.stateTime += safeDt;

    if (!this.visible) return;

    if (this.state === 'spawning') {
      const total = HEAVEN_PORTAL_SPAWN_DURATION_SEC;
      const t = Math.min(1, this.stateTime / total);

      // Phase 1 (0..0.62): clouds gather from sides to form the arch
      const gatherT = easeOutCubic(Math.min(1, t / 0.62));
      for (let i = 0; i < this.gatherClouds.length; i += 1) {
        const cfg = this.gatherOffsets[i];
        const cx = this.x + cfg.startX + (cfg.endX - cfg.startX) * gatherT;
        const cy = this.y + cfg.startY + (cfg.endY - cfg.startY) * gatherT;
        const cloudAlpha = t < 0.62 ? 0.95 : Math.max(0, 1 - (t - 0.62) / 0.3);
        this.gatherClouds[i]
          .setPosition(Math.round(cx), Math.round(cy))
          .setAlpha(cloudAlpha)
          .setVisible(cloudAlpha > 0.02);
      }

      // Arch solidifies as clouds meet (0.35..0.72)
      const archT = easeOutCubic(Math.max(0, Math.min(1, (t - 0.35) / 0.37)));
      this.archSprite.setAlpha(archT);

      // Phase 2 (0.58..1.0): vortex opens and glow blooms
      const vortexT = easeOutCubic(Math.max(0, Math.min(1, (t - 0.58) / 0.42)));
      this.vortexSprite.setScale(0.05 + 0.95 * vortexT).setAlpha(vortexT);
      this.glowSprite.setAlpha(0.65 * vortexT);
      this.groundGlowSprite.setAlpha(0.75 * vortexT);

      // Subtle rising wisps during spawn
      this.wispTimer += safeDt;
      if (this.wispTimer >= 0.14) {
        this.wispTimer = 0;
        this.spawnParticle('wisp');
        if (t > 0.55) this.spawnParticle('sparkle');
      }

      if (t >= 1) {
        this.state = 'idle';
        this.stateTime = 0;
        this.archSprite.setAlpha(1);
        this.vortexSprite.setScale(1).setAlpha(1);
        for (const c of this.gatherClouds) c.setVisible(false);
      }

      this.promptText.setVisible(false);
      this.playerGlowSprite.setVisible(false);
      this.updateParticles(safeDt, false);
      return;
    }

    if (this.state === 'dispersing') {
      const total = HEAVEN_PORTAL_DISPERSE_DURATION_SEC;
      const t = Math.min(1, this.stateTime / total);
      const ease = easeOutCubic(t);

      this.archSprite.setAlpha(Math.max(0, 1 - ease * 1.4));
      this.vortexSprite.setScale(Math.max(0.05, 1 - ease)).setAlpha(Math.max(0, 1 - ease * 1.5));
      this.glowSprite.setAlpha(Math.max(0, 0.65 * (1 - ease)));
      this.groundGlowSprite.setAlpha(Math.max(0, 0.75 * (1 - ease)));

      for (let i = 0; i < this.gatherClouds.length; i += 1) {
        const cfg = this.gatherOffsets[i];
        const cx = this.x + cfg.endX + (cfg.startX - cfg.endX) * 0.85 * ease;
        const cy = this.y + cfg.endY - 14 * ease;
        this.gatherClouds[i]
          .setPosition(Math.round(cx), Math.round(cy))
          .setAlpha(Math.max(0, 0.95 * (1 - ease)))
          .setVisible(true);
      }

      this.updateParticles(safeDt, false);

      if (t >= 1) {
        const cb = this.onDisperseDone;
        this.onDisperseDone = null;
        this.destroy();
        if (typeof cb === 'function') cb();
      }
      return;
    }

    // Idle <-> Active transition
    const nextState = isActive ? 'active' : 'idle';
    if (nextState !== this.state) {
      this.state = nextState;
      if (this.state === 'active') {
        this.vortexSprite.play('heaven-portal-vortex-active', true);
      } else {
        this.vortexSprite.play('heaven-portal-vortex-idle', true);
      }
    }

    // Gentle stepped glow pulse
    const pulse = Math.sin(this.elapsed * (isActive ? 5.2 : 2.6)) * 0.08;
    const baseGlow = isActive ? 0.92 : 0.65;
    const baseGround = isActive ? 0.95 : 0.72;
    this.glowSprite.setAlpha(Math.max(0.2, Math.min(1, baseGlow + pulse)));
    this.groundGlowSprite.setAlpha(Math.max(0.2, Math.min(1, baseGround + pulse)));

    // Illuminate nearby player gently
    if (glowOnPlayer > 0.03) {
      this.playerGlowSprite
        .setPosition(Math.round(playerX), Math.round(playerY))
        .setAlpha(Math.min(0.45, glowOnPlayer * 0.42))
        .setVisible(true);
    } else {
      this.playerGlowSprite.setVisible(false);
    }

    // Prompt visibility + subtle 1px bob
    if (canInteract) {
      const bob = Math.round(Math.sin(this.elapsed * 4) * 1.5);
      this.promptText
        .setPosition(this.x, Math.round(this.y - HEAVEN_PORTAL_HEIGHT_PX - 8 + bob))
        .setVisible(true);
    } else {
      this.promptText.setVisible(false);
    }

    // Spawn ambient pooled particles
    this.wispTimer += safeDt;
    if (this.wispTimer >= (isActive ? 0.14 : 0.28)) {
      this.wispTimer = 0;
      this.spawnParticle('wisp');
    }

    this.sparkleTimer += safeDt;
    if (this.sparkleTimer >= (isActive ? 0.1 : 0.24)) {
      this.sparkleTimer = 0;
      this.spawnParticle('sparkle');
    }

    this.featherTimer += safeDt;
    if (this.featherTimer >= 1.35) {
      this.featherTimer = 0;
      this.spawnParticle('feather');
    }

    this.updateParticles(safeDt, isActive);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.glowSprite?.destroy();
    this.glowSprite = null;
    this.groundGlowSprite?.destroy();
    this.groundGlowSprite = null;
    this.playerGlowSprite?.destroy();
    this.playerGlowSprite = null;
    this.vortexSprite?.destroy();
    this.vortexSprite = null;
    this.archSprite?.destroy();
    this.archSprite = null;
    this.promptText?.destroy();
    this.promptText = null;
    if (this.gatherClouds) {
      for (const c of this.gatherClouds) c?.destroy();
      this.gatherClouds = [];
    }
    if (this.particlePool) {
      for (const p of this.particlePool) p.sprite?.destroy();
      this.particlePool = [];
    }
    this.scene = null;
  }
}

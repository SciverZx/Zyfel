import {
  GAME_WIDTH,
  GAME_HEIGHT,
  SKY_STAR_COUNT,
  SKY_CLOUD_COUNT,
  SKY_COMET_POOL_SIZE,
  SKY_COMET_TRAIL_POOL_SIZE,
  SKY_COMET_MIN_INTERVAL_SEC,
  SKY_COMET_MAX_INTERVAL_SEC,
} from '../config.js';
import {
  lerpColorInt,
  getSkyPaletteForTime,
  getCelestialArcPosition,
} from '../logic/dayNight.js';
import { ensureSkyTextures } from './skySprites.js';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export default class SkyRenderer {
  constructor(scene) {
    this.scene = scene;
    this.destroyed = false;
    this.visible = true;
    this.elapsed = 0;
    this.lastPaletteSig = '';
    this.wasNight = false;

    ensureSkyTextures(scene);

    // 1. Pixel-stepped sky gradient backdrop (behind everything)
    this.skyGraphics = scene.add.graphics().setScrollFactor(0).setDepth(-10);

    // 2. Milky Way nebula & star clusters (visible at night)
    this.nebulaImage = scene.add
      .image(0, 0, 'sky_night_nebula')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-9)
      .setAlpha(0)
      .setVisible(false);

    // 3. Soft shimmering cyan aurora curtains (visible at night)
    this.auroraImage = scene.add
      .image(0, 8, 'sky_night_aurora')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-8.5)
      .setAlpha(0)
      .setVisible(false);

    // 4. Deterministic twinkling pixel stars
    const rng = makeRng(90210);
    this.stars = [];
    for (let i = 0; i < SKY_STAR_COUNT; i += 1) {
      const x = Math.round(8 + rng() * (GAME_WIDTH - 16));
      const y = Math.round(6 + rng() * 218);
      const frame = rng() < 0.55 ? 0 : (rng() < 0.78 ? 1 : (rng() < 0.9 ? 2 : 3));
      const sprite = scene.add
        .sprite(x, y, 'sky_star_sprites', frame)
        .setScrollFactor(0)
        .setDepth(-8)
        .setAlpha(0)
        .setVisible(false);
      this.stars.push({
        sprite,
        phase: rng() * Math.PI * 2,
        speed: 1.4 + rng() * 3.0,
        baseAlpha: 0.55 + rng() * 0.45,
      });
    }

    // 5. Night comet pool + stardust trail pool
    this.cometPool = [];
    for (let i = 0; i < SKY_COMET_POOL_SIZE; i += 1) {
      const sprite = scene.add
        .image(-100, -100, 'sky_comet')
        .setScrollFactor(0)
        .setDepth(-7.5)
        .setVisible(false);
      this.cometPool.push({
        sprite,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        age: 0,
        lifetime: 2,
        trailTimer: 0,
        flipX: false,
      });
    }

    this.trailPool = [];
    this.trailCursor = 0;
    for (let i = 0; i < SKY_COMET_TRAIL_POOL_SIZE; i += 1) {
      const sprite = scene.add
        .sprite(-100, -100, 'sky_star_sprites', 1)
        .setScrollFactor(0)
        .setDepth(-7.6)
        .setVisible(false);
      this.trailPool.push({
        sprite,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        age: 0,
        lifetime: 0.6,
      });
    }
    this.cometTimer = 1.4;

    // 6. Sun & Moon sprites
    this.sunSprite = scene.add
      .image(-64, -64, 'sky_sun')
      .setScrollFactor(0)
      .setDepth(-7)
      .setVisible(false);

    this.moonSprite = scene.add
      .image(-64, -64, 'sky_moon')
      .setScrollFactor(0)
      .setDepth(-7)
      .setVisible(false);

    // 7. Drifting pixel clouds tinted by time of day
    this.clouds = [];
    const cloudSeeds = [
      { x: 64, y: 46, frame: 0, speed: 5.5, scale: 1.0 },
      { x: 210, y: 78, frame: 1, speed: 4.0, scale: 1.0 },
      { x: 356, y: 38, frame: 2, speed: 6.5, scale: 1.0 },
      { x: 486, y: 92, frame: 0, speed: 3.6, scale: 1.0 },
      { x: 580, y: 58, frame: 1, speed: 5.0, scale: 1.0 },
      { x: 140, y: 122, frame: 2, speed: 3.2, scale: 1.0 },
    ];
    for (let i = 0; i < SKY_CLOUD_COUNT; i += 1) {
      const cfg = cloudSeeds[i % cloudSeeds.length];
      const sprite = scene.add
        .sprite(cfg.x, cfg.y, 'sky_cloud_day', cfg.frame)
        .setScrollFactor(0)
        .setDepth(-6)
        .setAlpha(0.82);
      this.clouds.push({
        sprite,
        x: cfg.x,
        y: cfg.y,
        speed: cfg.speed,
      });
    }
  }

  redrawSkyBands(palette) {
    const sig = `${palette.top},${palette.upper},${palette.lower},${palette.horizon}`;
    if (sig === this.lastPaletteSig) return;
    this.lastPaletteSig = sig;

    const g = this.skyGraphics;
    g.clear();
    const bands = 12;
    const bandH = Math.ceil(GAME_HEIGHT / bands);

    for (let i = 0; i < bands; i += 1) {
      const frac = i / (bands - 1);
      let color = palette.top;
      if (frac < 0.33) {
        color = lerpColorInt(palette.top, palette.upper, frac / 0.33);
      } else if (frac < 0.66) {
        color = lerpColorInt(palette.upper, palette.lower, (frac - 0.33) / 0.33);
      } else {
        color = lerpColorInt(palette.lower, palette.horizon, (frac - 0.66) / 0.34);
      }
      g.fillStyle(color, 1);
      g.fillRect(0, i * bandH, GAME_WIDTH, bandH + 1);
    }
  }

  spawnTrailParticle(x, y, vx, vy) {
    if (!this.trailPool || this.trailPool.length === 0) return;
    let entry = null;
    for (let i = 0; i < this.trailPool.length; i += 1) {
      const idx = (this.trailCursor + i) % this.trailPool.length;
      if (!this.trailPool[idx].active) {
        entry = this.trailPool[idx];
        this.trailCursor = (idx + 1) % this.trailPool.length;
        break;
      }
    }
    if (!entry) {
      entry = this.trailPool[this.trailCursor];
      this.trailCursor = (this.trailCursor + 1) % this.trailPool.length;
    }
    entry.active = true;
    entry.x = x;
    entry.y = y;
    entry.vx = vx;
    entry.vy = vy;
    entry.age = 0;
    entry.lifetime = 0.45 + Math.random() * 0.4;
    entry.sprite.setFrame(Math.random() < 0.5 ? 1 : 2);
    entry.sprite.setPosition(Math.round(x), Math.round(y));
    entry.sprite.setAlpha(0.95);
    entry.sprite.setVisible(this.visible);
  }

  spawnComet() {
    if (this.destroyed || !this.visible) return null;
    const slot = this.cometPool.find((c) => !c.active);
    if (!slot) return null;

    const goRight = Math.random() < 0.6;
    const speed = 175 + Math.random() * 65;
    // Angle matches pre-drawn 52x28 diagonal comet (~26 degrees downward)
    const dirX = goRight ? 1 : -1;
    const startX = goRight
      ? Math.round(40 + Math.random() * (GAME_WIDTH * 0.45))
      : Math.round(GAME_WIDTH * 0.55 + Math.random() * (GAME_WIDTH * 0.4));
    const startY = Math.round(10 + Math.random() * 65);

    slot.active = true;
    slot.x = startX;
    slot.y = startY;
    slot.vx = dirX * speed;
    slot.vy = speed * 0.48;
    slot.age = 0;
    slot.lifetime = 1.45 + Math.random() * 0.85;
    slot.trailTimer = 0;
    slot.flipX = !goRight;

    slot.sprite
      .setFlipX(slot.flipX)
      .setPosition(Math.round(slot.x), Math.round(slot.y))
      .setAlpha(0)
      .setVisible(this.visible);
    return slot;
  }

  updateComets(dt, nightFactor) {
    const canSpawn = this.visible && nightFactor >= 0.45;
    if (canSpawn) {
      if (!this.wasNight) {
        // Trigger a comet soon after nightfall so the player notices it right away
        this.cometTimer = Math.min(this.cometTimer, 1.2);
      }
      this.cometTimer -= dt;
      if (this.cometTimer <= 0) {
        this.spawnComet();
        this.cometTimer = SKY_COMET_MIN_INTERVAL_SEC +
          Math.random() * (SKY_COMET_MAX_INTERVAL_SEC - SKY_COMET_MIN_INTERVAL_SEC);
      }
    }
    this.wasNight = canSpawn;

    for (const c of this.cometPool) {
      if (!c.active) continue;
      c.age += dt;
      if (c.age >= c.lifetime || c.x < -80 || c.x > GAME_WIDTH + 80 || c.y > GAME_HEIGHT) {
        c.active = false;
        c.sprite.setVisible(false);
        continue;
      }

      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const ratio = c.age / c.lifetime;
      const fadeIn = ratio < 0.14 ? ratio / 0.14 : 1;
      const fadeOut = ratio > 0.72 ? (1 - ratio) / 0.28 : 1;
      const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut * Math.max(0.25, nightFactor)));

      c.sprite.setPosition(Math.round(c.x), Math.round(c.y));
      c.sprite.setAlpha(alpha);
      c.sprite.setVisible(this.visible && alpha > 0.02);

      // Emit sparkling stardust behind comet head
      c.trailTimer += dt;
      if (c.trailTimer >= 0.055 && alpha > 0.3) {
        c.trailTimer = 0;
        const headOffsetX = c.flipX ? -14 : 14;
        this.spawnTrailParticle(
          c.x + headOffsetX + (Math.random() - 0.5) * 6,
          c.y + 4 + (Math.random() - 0.5) * 5,
          -c.vx * 0.08 + (Math.random() - 0.5) * 10,
          -c.vy * 0.08 + (Math.random() - 0.5) * 8
        );
      }
    }

    for (const p of this.trailPool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.lifetime) {
        p.active = false;
        p.sprite.setVisible(false);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = Math.max(0, 1 - p.age / p.lifetime);
      p.sprite.setPosition(Math.round(p.x), Math.round(p.y));
      p.sprite.setAlpha(alpha);
      p.sprite.setVisible(this.visible && alpha > 0.02);
    }
  }

  setVisible(visible) {
    this.visible = Boolean(visible);
    if (this.destroyed) return;
    this.skyGraphics?.setVisible(this.visible);
    if (!this.visible) {
      this.nebulaImage?.setVisible(false);
      this.auroraImage?.setVisible(false);
      this.sunSprite?.setVisible(false);
      this.moonSprite?.setVisible(false);
      for (const s of this.stars) s.sprite.setVisible(false);
      for (const c of this.clouds) c.sprite.setVisible(false);
      for (const cm of this.cometPool) {
        cm.active = false;
        cm.sprite.setVisible(false);
      }
      for (const tp of this.trailPool) {
        tp.active = false;
        tp.sprite.setVisible(false);
      }
    }
  }

  update(dt, timeInfo) {
    if (this.destroyed || !this.visible || !timeInfo) return;
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
    this.elapsed += safeDt;

    // 1. Update stepped sky gradient bands
    const palette = getSkyPaletteForTime(timeInfo.hour24Float);
    this.redrawSkyBands(palette);

    // 2. Milky Way nebula
    const nebulaAlpha = Math.max(0, Math.min(1, timeInfo.nightFactor * 0.92));
    if (nebulaAlpha > 0.02) {
      this.nebulaImage.setAlpha(nebulaAlpha).setVisible(true);
    } else {
      this.nebulaImage.setVisible(false);
    }

    // 3. Shimmering cyan aurora curtains
    const auroraBase = Math.max(0, Math.min(1, timeInfo.auroraAlpha));
    if (auroraBase > 0.02) {
      const shimmer = 0.72 + 0.28 * Math.sin(this.elapsed * 0.85);
      const driftX = Math.round(Math.sin(this.elapsed * 0.22) * 8);
      this.auroraImage
        .setPosition(driftX, 8)
        .setAlpha(auroraBase * shimmer)
        .setVisible(true);
    } else {
      this.auroraImage.setVisible(false);
    }

    // 4. Twinkling stars
    const starBase = Math.max(0, Math.min(1, timeInfo.starAlpha));
    for (const s of this.stars) {
      if (starBase <= 0.02) {
        if (s.sprite.visible) s.sprite.setVisible(false);
        continue;
      }
      const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
      s.sprite.setAlpha(starBase * s.baseAlpha * twinkle).setVisible(true);
    }

    // 5. Night comets + stardust trails
    this.updateComets(safeDt, timeInfo.nightFactor);

    // 6. Sun & Moon arcs
    const sunPos = getCelestialArcPosition(timeInfo.sunProgress, GAME_WIDTH, 240, 188);
    if (sunPos.visible) {
      this.sunSprite.setPosition(sunPos.x, sunPos.y).setVisible(true);
      const nearHorizon = timeInfo.sunProgress < 0.15 || timeInfo.sunProgress > 0.85;
      if (nearHorizon) {
        this.sunSprite.setTint(0xffc684);
      } else {
        this.sunSprite.clearTint();
      }
    } else {
      this.sunSprite.setVisible(false);
    }

    const moonPos = getCelestialArcPosition(timeInfo.moonProgress, GAME_WIDTH, 232, 178);
    if (moonPos.visible) {
      this.moonSprite
        .setPosition(moonPos.x, moonPos.y)
        .setAlpha(Math.max(0.35, Math.min(1, 0.35 + timeInfo.nightFactor * 0.65)))
        .setVisible(true);
    } else {
      this.moonSprite.setVisible(false);
    }

    // 7. Drifting clouds tinted for current time of day
    const cloudAlpha = Math.max(0.28, 0.84 - timeInfo.nightFactor * 0.48);
    for (const c of this.clouds) {
      c.x += c.speed * safeDt;
      if (c.x > GAME_WIDTH + 48) c.x = -48;
      c.sprite
        .setPosition(Math.round(c.x), Math.round(c.y))
        .setTint(palette.cloud)
        .setAlpha(cloudAlpha)
        .setVisible(true);
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.skyGraphics?.destroy();
    this.skyGraphics = null;
    this.nebulaImage?.destroy();
    this.nebulaImage = null;
    this.auroraImage?.destroy();
    this.auroraImage = null;
    this.sunSprite?.destroy();
    this.sunSprite = null;
    this.moonSprite?.destroy();
    this.moonSprite = null;
    for (const s of this.stars ?? []) s.sprite?.destroy();
    this.stars = [];
    for (const c of this.clouds ?? []) c.sprite?.destroy();
    this.clouds = [];
    for (const cm of this.cometPool ?? []) cm.sprite?.destroy();
    this.cometPool = [];
    for (const tp of this.trailPool ?? []) tp.sprite?.destroy();
    this.trailPool = [];
    this.scene = null;
  }
}

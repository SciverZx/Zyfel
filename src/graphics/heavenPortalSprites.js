import Phaser from 'phaser';
import { TILE_SIZE, HEAVEN_PORTAL_WIDTH_PX, HEAVEN_PORTAL_HEIGHT_PX } from '../config.js';

const PAL = {
  white: '#ffffff',
  cloudHi: '#f5f8ff',
  cloudMid: '#dceeff',
  skyPale: '#a8d8ff',
  skyDeep: '#74b6ee',
  lavLight: '#e2d8fc',
  lavMid: '#bfaee8',
  lavOutline: '#6b7aa8',
  goldHi: '#fff9de',
  goldMid: '#ffe28a',
  goldDeep: '#f2be38',
};

function makeCanvasTexture(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  drawFn(ctx, w, h);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function makeSpriteSheetFromCanvas(scene, key, frameW, frameH, frameCount, drawFrameFn) {
  if (scene.textures.exists(key)) return;
  const totalW = frameW * frameCount;
  const totalH = frameH;
  const tex = scene.textures.createCanvas(key, totalW, totalH);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, totalW, totalH);

  for (let f = 0; f < frameCount; f += 1) {
    ctx.save();
    ctx.translate(f * frameW, 0);
    drawFrameFn(ctx, f, frameW, frameH);
    ctx.restore();
  }

  tex.refresh();
  for (let f = 0; f < frameCount; f += 1) {
    tex.add(f, 0, f * frameW, 0, frameW, frameH);
  }
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
}

function fillPixelCircle(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const r2 = r * r;
  const x0 = Math.floor(cx - r);
  const x1 = Math.ceil(cx + r);
  const y0 = Math.floor(cy - r);
  const y1 = Math.ceil(cy + r);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function drawArchFrame(ctx, frameIdx, w, h) {
  // 8-frame smooth breathing phase
  const phase = (frameIdx / 8) * Math.PI * 2;
  const breatheX = Math.round(Math.sin(phase) * 1);
  const breatheY = Math.round(Math.cos(phase) * 1);

  // Cloud puffs arranged in an arched gate (64x96)
  // [cx, cy, r, swaySignX, swaySignY]
  const puffs = [
    // Left base & pillar
    [13, 86, 10, -1, 0],
    [10, 74, 9, -1, 0],
    [11, 61, 9, -1, 0],
    [10, 48, 9, -1, -1],
    [13, 35, 9, -1, -1],
    // Right base & pillar
    [51, 86, 10, 1, 0],
    [54, 74, 9, 1, 0],
    [53, 61, 9, 1, 0],
    [54, 48, 9, 1, -1],
    [51, 35, 9, 1, -1],
    // Upper arch curve
    [18, 24, 9, -1, -1],
    [25, 16, 9, 0, -1],
    [32, 13, 10, 0, -1],
    [39, 16, 9, 0, -1],
    [46, 24, 9, 1, -1],
    // Base cloud pedestals
    [21, 90, 7, 0, 0],
    [43, 90, 7, 0, 0],
    [32, 92, 6, 0, 0],
  ];

  // 1. Soft lavender-blue pixel outline
  for (const [cx, cy, r, sx, sy] of puffs) {
    const ox = sx !== 0 ? breatheX * sx : 0;
    const oy = sy !== 0 ? breatheY * sy : 0;
    fillPixelCircle(ctx, cx + ox, cy + oy, r + 1, PAL.lavOutline);
  }

  // 2. Lavender underside shadow
  for (const [cx, cy, r, sx, sy] of puffs) {
    const ox = sx !== 0 ? breatheX * sx : 0;
    const oy = sy !== 0 ? breatheY * sy : 0;
    fillPixelCircle(ctx, cx + ox, cy + oy, r, PAL.lavMid);
  }

  // 3. Pale sky blue body shifted slightly up
  for (const [cx, cy, r, sx, sy] of puffs) {
    const ox = sx !== 0 ? breatheX * sx : 0;
    const oy = sy !== 0 ? breatheY * sy : 0;
    fillPixelCircle(ctx, cx + ox, cy + oy - 1, Math.max(2, r - 1), PAL.skyPale);
  }

  // 4. Crisp cloud white upper volume
  for (const [cx, cy, r, sx, sy] of puffs) {
    const ox = sx !== 0 ? breatheX * sx : 0;
    const oy = sy !== 0 ? breatheY * sy : 0;
    fillPixelCircle(ctx, cx + ox, cy + oy - 2, Math.max(2, r - 2), PAL.cloudHi);
  }

  // 5. Pure white top highlights
  for (const [cx, cy, r, sx, sy] of puffs) {
    const ox = sx !== 0 ? breatheX * sx : 0;
    const oy = sy !== 0 ? breatheY * sy : 0;
    fillPixelCircle(ctx, cx + ox - 1, cy + oy - 3, Math.max(1, r - 4), PAL.white);
  }

  // 6. Carve out the arched doorway opening cleanly
  ctx.globalCompositeOperation = 'destination-out';
  for (let y = 24; y < 88; y += 1) {
    for (let x = 16; x < 48; x += 1) {
      if (y >= 40) {
        // Rectangular lower doorway (32px wide)
        if (x >= 18 && x < 46) {
          ctx.fillRect(x, y, 1, 1);
        }
      } else {
        // Semicircular arch top centered at (32, 40) with rx=14, ry=16
        const dx = (x - 31.5) / 14;
        const dy = (y - 40) / 16;
        if (dx * dx + dy * dy <= 1) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  // 7. Golden cream inner rim highlight along the arch opening
  for (let y = 23; y < 88; y += 1) {
    for (let x = 16; x < 48; x += 1) {
      let isRim = false;
      if (y >= 40) {
        if (x === 17 || x === 46) isRim = true;
      } else {
        const dx = (x - 31.5) / 14.8;
        const dy = (y - 40) / 16.8;
        const dInner = ((x - 31.5) / 13.7) ** 2 + ((y - 40) / 15.7) ** 2;
        if (dx * dx + dy * dy <= 1 && dInner > 1) isRim = true;
      }
      if (isRim) {
        const shimmer = ((x + y + frameIdx * 2) % 6) < 2;
        px(ctx, x, y, shimmer ? PAL.goldHi : PAL.goldMid);
      }
    }
  }

  // 8. Small golden crown emblem at top of arch + twinkling stars
  const crownY = 7 + breatheY;
  ctx.fillStyle = PAL.goldDeep;
  ctx.fillRect(30, crownY, 4, 4);
  ctx.fillStyle = PAL.goldHi;
  ctx.fillRect(31, crownY - 1, 2, 6);
  ctx.fillRect(29, crownY + 1, 6, 2);

  // Twinkling pixel glints on cloud puffs
  const glints = [
    [12, 34], [52, 34], [10, 62], [54, 62], [22, 16], [42, 16],
  ];
  for (let i = 0; i < glints.length; i += 1) {
    if ((frameIdx + i * 2) % 8 < 2) {
      const [gx, gy] = glints[i];
      px(ctx, gx, gy, PAL.goldHi);
      px(ctx, gx - 1, gy, PAL.goldMid);
      px(ctx, gx + 1, gy, PAL.goldMid);
      px(ctx, gx, gy - 1, PAL.goldMid);
      px(ctx, gx, gy + 1, PAL.goldMid);
    }
  }

  // Clip bottom cleanly to ground row (h = 96)
  ctx.clearRect(0, h - 1, w, 1);
}

function drawVortexFrame(ctx, frameIdx, w, h, bright = false) {
  const cx = w / 2;
  const cy = h / 2 + 2;
  const rot = (frameIdx / 8) * Math.PI * 2;
  const pulse = 0.92 + 0.08 * Math.sin((frameIdx / 8) * Math.PI * 2);

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      // Arch-shaped mask matching doorway opening
      let inside = false;
      let edgeDist = 0;
      if (y >= 18) {
        const dx = Math.abs(x - cx + 0.5) / 14.5;
        const dy = Math.max(0, (y - (h - 6)) / 6);
        const d = Math.max(dx, dy);
        if (d <= 1) {
          inside = true;
          edgeDist = 1 - d;
        }
      } else {
        const dx = (x - cx + 0.5) / 14.5;
        const dy = (y - 18) / 16.5;
        const d = Math.hypot(dx, dy);
        if (d <= 1) {
          inside = true;
          edgeDist = 1 - d;
        }
      }
      if (!inside) continue;

      const rx = (x - cx + 0.5) / 14.5;
      const ry = (y - cy) / 26;
      const r = Math.hypot(rx, ry);
      const ang = Math.atan2(ry, rx);

      // 3-arm pixel spiral
      const spiral = Math.sin(ang * 3 - r * 7.5 + rot);
      const ring = Math.sin(r * 10 - rot * 2);
      const val = (spiral * 0.65 + ring * 0.35) * pulse;

      let color = PAL.skyDeep;
      if (r < (bright ? 0.28 : 0.2)) {
        color = PAL.white;
      } else if (r < (bright ? 0.48 : 0.36)) {
        color = val > -0.1 ? PAL.goldHi : PAL.goldMid;
      } else if (val > (bright ? 0.15 : 0.35)) {
        color = bright ? PAL.goldHi : PAL.goldMid;
      } else if (val > -0.1) {
        color = bright ? PAL.cloudHi : PAL.skyPale;
      } else if (val > -0.45) {
        color = bright ? PAL.skyPale : PAL.lavLight;
      } else {
        color = bright ? PAL.lavLight : PAL.lavMid;
      }

      // Soft pixel dither at outer border
      if (edgeDist < 0.1 && ((x + y + frameIdx) % 2 === 0)) {
        continue;
      }
      px(ctx, x, y, color);
    }
  }
}

function drawCloudPuff(ctx, w, h) {
  const puffs = [
    [10, 14, 7],
    [16, 11, 8],
    [22, 14, 7],
    [16, 16, 6],
  ];
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy, r + 1, PAL.lavOutline);
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy, r, PAL.lavLight);
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy - 1, r - 1, PAL.skyPale);
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy - 2, Math.max(2, r - 2), PAL.white);
  // Clip within canvas
  ctx.clearRect(0, 0, w, 1);
  ctx.clearRect(0, h - 1, w, 1);
}

function drawSteppedGlow(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.min(w, h) / 2 - 2;
  // Stepped pixel rings (no blur!)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const dx = x - cx;
      const dy = (y - cy) * 0.9;
      const d = Math.hypot(dx, dy) / maxR;
      if (d > 1) continue;
      // Bayer-like 2x2 pixel dither between discrete rings
      const dither = ((x & 1) + ((y & 1) << 1)) / 4;
      if (d < 0.32) {
        ctx.fillStyle = 'rgba(255, 249, 222, 0.36)';
        ctx.fillRect(x, y, 1, 1);
      } else if (d < 0.58) {
        if (d < 0.52 || dither < 0.5) {
          ctx.fillStyle = 'rgba(255, 232, 158, 0.24)';
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (d < 0.82) {
        if (d < 0.74 || dither < 0.5) {
          ctx.fillStyle = 'rgba(168, 216, 255, 0.14)';
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (dither < 0.25) {
        ctx.fillStyle = 'rgba(226, 216, 252, 0.09)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function drawGroundGlow(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const dx = (x - cx) / (w / 2 - 2);
      const dy = (y - cy) / (h / 2 - 1);
      const d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const dither = ((x + y) & 1) === 0;
      if (d < 0.42) {
        ctx.fillStyle = 'rgba(255, 249, 222, 0.42)';
        ctx.fillRect(x, y, 1, 1);
      } else if (d < 0.72) {
        ctx.fillStyle = 'rgba(255, 226, 138, 0.24)';
        ctx.fillRect(x, y, 1, 1);
      } else if (dither) {
        ctx.fillStyle = 'rgba(168, 216, 255, 0.16)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function drawParticleFrame(ctx, frameIdx) {
  if (frameIdx === 0) {
    // Cloud wisp (5x4)
    ctx.fillStyle = PAL.skyPale;
    ctx.fillRect(1, 3, 5, 2);
    ctx.fillStyle = PAL.white;
    ctx.fillRect(2, 2, 3, 2);
    ctx.fillRect(1, 3, 4, 1);
  } else if (frameIdx === 1) {
    // Small gold sparkle (5x5 cross)
    ctx.fillStyle = PAL.goldDeep;
    ctx.fillRect(3, 1, 1, 5);
    ctx.fillRect(1, 3, 5, 1);
    ctx.fillStyle = PAL.goldHi;
    ctx.fillRect(3, 2, 1, 3);
    ctx.fillRect(2, 3, 3, 1);
    px(ctx, 3, 3, PAL.white);
  } else if (frameIdx === 2) {
    // Bright gold diamond sparkle (7x7)
    ctx.fillStyle = PAL.goldMid;
    ctx.fillRect(3, 0, 1, 7);
    ctx.fillRect(0, 3, 7, 1);
    ctx.fillStyle = PAL.goldHi;
    ctx.fillRect(2, 2, 3, 3);
    px(ctx, 3, 3, PAL.white);
  } else {
    // White pixel feather (7x5 curved)
    px(ctx, 1, 4, PAL.goldMid);
    px(ctx, 2, 3, PAL.lavLight);
    px(ctx, 3, 3, PAL.skyPale);
    px(ctx, 4, 2, PAL.skyPale);
    px(ctx, 5, 2, PAL.lavLight);
    ctx.fillStyle = PAL.white;
    ctx.fillRect(2, 2, 3, 1);
    ctx.fillRect(3, 1, 3, 1);
    px(ctx, 6, 1, PAL.cloudHi);
  }
}

function drawCloudTile(ctx, w, h) {
  // Base cloud body
  ctx.fillStyle = PAL.lavMid;
  ctx.fillRect(0, 12, w, h - 12);
  ctx.fillStyle = PAL.skyPale;
  ctx.fillRect(0, 6, w, h - 10);
  ctx.fillStyle = PAL.cloudMid;
  ctx.fillRect(0, 4, w, 12);

  // Scalloped puffy top crest
  const tops = [
    [4, 5, 5],
    [12, 4, 6],
    [20, 5, 5],
    [28, 4, 5],
  ];
  for (const [cx, cy, r] of tops) fillPixelCircle(ctx, cx, cy, r, PAL.cloudHi);
  for (const [cx, cy, r] of tops) fillPixelCircle(ctx, cx, cy - 1, Math.max(2, r - 2), PAL.white);

  // Subtle golden top glint pixels
  ctx.fillStyle = PAL.goldHi;
  ctx.fillRect(10, 0, 4, 1);
  ctx.fillRect(26, 0, 3, 1);

  // Bottom lavender puff shadows
  const bottoms = [
    [6, 26, 5],
    [16, 27, 6],
    [26, 26, 5],
  ];
  for (const [cx, cy, r] of bottoms) fillPixelCircle(ctx, cx, cy, r, PAL.lavLight);
  ctx.fillStyle = PAL.lavOutline;
  ctx.fillRect(0, h - 1, w, 1);
}

function drawBgCloud(ctx, w, h) {
  const puffs = [
    [14, 15, 7],
    [24, 11, 9],
    [35, 10, 10],
    [46, 13, 8],
    [53, 16, 6],
  ];
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy, r, PAL.cloudMid);
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy - 1, Math.max(2, r - 1), PAL.cloudHi);
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy - 2, Math.max(1, r - 3), PAL.white);
  ctx.clearRect(0, h - 2, w, 2);
}

/**
 * Buat seluruh tekstur pixel art Portal Surga & dimensi surga secara prosedural.
 * Aman dipanggil berkali-kali (skip jika tekstur sudah ada).
 */
export function ensureHeavenPortalTextures(scene) {
  if (!scene?.textures) return;

  makeSpriteSheetFromCanvas(
    scene,
    'heaven_portal_arch',
    HEAVEN_PORTAL_WIDTH_PX,
    HEAVEN_PORTAL_HEIGHT_PX,
    8,
    drawArchFrame
  );

  makeSpriteSheetFromCanvas(
    scene,
    'heaven_portal_vortex',
    40,
    64,
    8,
    (ctx, f, w, h) => drawVortexFrame(ctx, f, w, h, false)
  );

  makeSpriteSheetFromCanvas(
    scene,
    'heaven_portal_vortex_active',
    40,
    64,
    8,
    (ctx, f, w, h) => drawVortexFrame(ctx, f, w, h, true)
  );

  makeCanvasTexture(scene, 'heaven_portal_cloud_puff', 32, 24, drawCloudPuff);
  makeCanvasTexture(scene, 'heaven_portal_glow', 128, 128, drawSteppedGlow);
  makeCanvasTexture(scene, 'heaven_portal_ground_glow', 96, 20, drawGroundGlow);

  makeSpriteSheetFromCanvas(
    scene,
    'heaven_portal_particles',
    8,
    8,
    4,
    (ctx, f) => drawParticleFrame(ctx, f)
  );

  makeCanvasTexture(scene, 'heaven_cloud_tile', TILE_SIZE, TILE_SIZE, drawCloudTile);
  makeCanvasTexture(scene, 'heaven_bg_cloud', 64, 24, drawBgCloud);
}

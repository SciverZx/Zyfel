import Phaser from 'phaser';
import { GAME_WIDTH } from '../config.js';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  drawFn(ctx, w, h);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function makeSheet(scene, key, frameW, frameH, count, drawFrameFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, frameW * count, frameH);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, frameW * count, frameH);
  for (let f = 0; f < count; f += 1) {
    ctx.save();
    ctx.translate(f * frameW, 0);
    drawFrameFn(ctx, f, frameW, frameH);
    ctx.restore();
  }
  tex.refresh();
  for (let f = 0; f < count; f += 1) {
    tex.add(f, 0, f * frameW, 0, frameW, frameH);
  }
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function fillPixelCircle(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y += 1) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function drawSun(ctx, w, h) {
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);

  // Stepped pixel solar glow halo (no blur)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const d = Math.hypot(x - cx, y - cy);
      const dither = ((x & 1) + ((y & 1) << 1)) / 4;
      if (d <= 22 && d > 17 && dither < 0.25) {
        ctx.fillStyle = 'rgba(255, 224, 120, 0.22)';
        ctx.fillRect(x, y, 1, 1);
      } else if (d <= 17 && d > 13 && (d < 15.5 || dither < 0.5)) {
        ctx.fillStyle = 'rgba(255, 236, 150, 0.34)';
        ctx.fillRect(x, y, 1, 1);
      } else if (d <= 13 && d > 10) {
        ctx.fillStyle = 'rgba(255, 248, 200, 0.55)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Crisp pixel sun rays (cardinal + diagonal tips)
  ctx.fillStyle = '#ffe27a';
  ctx.fillRect(cx - 1, cy - 16, 2, 4);
  ctx.fillRect(cx - 1, cy + 12, 2, 4);
  ctx.fillRect(cx - 16, cy - 1, 4, 2);
  ctx.fillRect(cx + 12, cy - 1, 4, 2);

  // Sun disc layers
  fillPixelCircle(ctx, cx, cy, 10, '#f8b838');
  fillPixelCircle(ctx, cx, cy, 9, '#ffe26a');
  fillPixelCircle(ctx, cx - 1, cy - 1, 7, '#fff6b8');
  fillPixelCircle(ctx, cx - 2, cy - 2, 4, '#ffffff');
}

function drawMoon(ctx, w, h) {
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);

  // Luminous cool icy-blue & violet stepped halo (inspired by reference image 1)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const d = Math.hypot(x - cx, y - cy);
      const dither = ((x & 1) + ((y & 1) << 1)) / 4;
      if (d <= 21 && d > 15 && dither < 0.3) {
        ctx.fillStyle = 'rgba(130, 168, 255, 0.22)';
        ctx.fillRect(x, y, 1, 1);
      } else if (d <= 15 && d > 11 && (d < 13.5 || dither < 0.5)) {
        ctx.fillStyle = 'rgba(176, 224, 255, 0.36)';
        ctx.fillRect(x, y, 1, 1);
      } else if (d <= 11 && d > 8.5) {
        ctx.fillStyle = 'rgba(225, 244, 255, 0.56)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Radiant crescent-glow moon disc
  for (let y = cy - 9; y <= cy + 9; y += 1) {
    for (let x = cx - 9; x <= cx + 9; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d > 8.5) continue;
      // Offset inner shadow circle to give a glowing crescent silhouette like reference 1
      const shadowD = Math.hypot(dx + 1.5, dy - 3.6);
      if (shadowD < 6.8) {
        ctx.fillStyle = shadowD < 5.2 ? '#4d67a8' : '#78a2de';
      } else if (dy < -1 || d > 6.6) {
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = '#d4eeff';
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Tiny subtle crater pixels
  ctx.fillStyle = '#a8d4f8';
  ctx.fillRect(cx - 4, cy - 3, 2, 2);
  ctx.fillRect(cx + 3, cy - 4, 2, 1);
}

function drawNightNebula(ctx, w, h) {
  // Milky Way & starry purple-blue nebula sweeping across the sky (reference image 1)
  const rng = makeRng(20261224);

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      // Diagonal sinuous galaxy spine sweeping from bottom-left/center up to upper-right + left wing
      const nx = x / w;
      const ny = y / h;

      const spineMain = 0.62 - nx * 0.42 + Math.sin(nx * Math.PI * 3.1 + 0.5) * 0.11;
      const distMain = Math.abs(ny - spineMain);

      const spineLeft = 0.22 + nx * 0.52 + Math.cos(nx * Math.PI * 4) * 0.06;
      const distLeft = nx < 0.34 ? Math.abs(ny - spineLeft) : 1;

      const d = Math.min(distMain, distLeft);
      if (d > 0.28) continue;

      // Procedural wispy cloud noise via layered sines
      const n1 = Math.sin(x * 0.032 + y * 0.025) * Math.cos(x * 0.017 - y * 0.041);
      const n2 = Math.sin(x * 0.075 - y * 0.06) * 0.5 + 0.5;
      const intensity = Math.max(0, 1 - d / 0.26) * (0.55 + 0.45 * (n1 * 0.5 + 0.5)) * (0.65 + 0.35 * n2);

      // Bayer-style 2x2 pixel threshold for crisp retro pixel dithering
      const bayer = (((x >> 1) & 1) + (((y >> 1) & 1) << 1)) / 4;
      if (intensity < 0.14 + bayer * 0.12) continue;

      if (intensity > 0.72) {
        ctx.fillStyle = 'rgba(225, 244, 255, 0.62)';
      } else if (intensity > 0.52) {
        ctx.fillStyle = 'rgba(130, 186, 255, 0.48)';
      } else if (intensity > 0.34) {
        ctx.fillStyle = 'rgba(128, 92, 232, 0.38)';
      } else {
        ctx.fillStyle = 'rgba(82, 52, 178, 0.28)';
      }
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Dense sparkling star dust along the Milky Way band
  for (let i = 0; i < 420; i += 1) {
    const x = Math.floor(rng() * w);
    const nx = x / w;
    const useLeft = rng() < 0.25 && nx < 0.32;
    const spine = useLeft
      ? 0.22 + nx * 0.52 + Math.cos(nx * Math.PI * 4) * 0.06
      : 0.62 - nx * 0.42 + Math.sin(nx * Math.PI * 3.1 + 0.5) * 0.11;
    const spread = (rng() - 0.5) * 0.34 * (rng() < 0.6 ? 0.5 : 1);
    const y = Math.floor((spine + spread) * h);
    if (y < 2 || y >= h - 4) continue;

    const r = rng();
    if (r > 0.88) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = 'rgba(160, 215, 255, 0.7)';
      ctx.fillRect(x - 1, y, 1, 1);
      ctx.fillRect(x + 2, y, 1, 1);
      ctx.fillRect(x, y - 1, 1, 1);
      ctx.fillRect(x, y + 2, 1, 1);
    } else if (r > 0.45) {
      ctx.fillStyle = r > 0.7 ? '#d8eeff' : '#9cc6ff';
      ctx.fillRect(x, y, 1, 1);
    } else {
      ctx.fillStyle = '#c8a8ff';
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawNightAurora(ctx, w, h) {
  // Sweeping cyan/sky-blue vertical aurora light curtains (reference image 2)
  for (let x = 0; x < w; x += 2) {
    const nx = x / w;
    // Two gentle ribbon curves across the sky
    const wave1 = 0.42 + Math.sin(nx * Math.PI * 2.1 + 0.4) * 0.16 + nx * 0.12;
    const wave2 = 0.66 + Math.cos(nx * Math.PI * 1.8 - 0.5) * 0.12 - nx * 0.08;
    const curtainStrength = 0.55 + 0.45 * Math.sin(x * 0.095) * Math.cos(x * 0.037);

    for (let y = 8; y < h - 4; y += 2) {
      const ny = y / h;
      // Vertical rays rise upward from each ribbon base
      const d1 = wave1 - ny;
      const d2 = wave2 - ny;

      let val = 0;
      if (d1 >= -0.04 && d1 <= 0.42) {
        const core = d1 < 0 ? 1 + d1 / 0.04 : 1 - d1 / 0.42;
        val = Math.max(val, core * core * curtainStrength);
      }
      if (d2 >= -0.04 && d2 <= 0.36) {
        const core = d2 < 0 ? 1 + d2 / 0.04 : 1 - d2 / 0.36;
        val = Math.max(val, core * core * (0.7 * curtainStrength));
      }

      if (val < 0.16) continue;
      const dither = (((x >> 1) + (y >> 1)) & 1) === 0;
      if (val < 0.28 && !dither) continue;

      if (val > 0.62) {
        ctx.fillStyle = 'rgba(190, 245, 255, 0.44)';
      } else if (val > 0.38) {
        ctx.fillStyle = 'rgba(110, 214, 255, 0.32)';
      } else {
        ctx.fillStyle = 'rgba(76, 162, 242, 0.20)';
      }
      ctx.fillRect(x, y, 2, 2);
    }
  }
}

function drawStarFrame(ctx, frameIdx) {
  if (frameIdx === 0) {
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(2, 2, 1, 1);
  } else if (frameIdx === 1) {
    ctx.fillStyle = '#90c8ff';
    ctx.fillRect(2, 1, 1, 3);
    ctx.fillRect(1, 2, 3, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 2, 1, 1);
  } else if (frameIdx === 2) {
    ctx.fillStyle = '#b49cff';
    ctx.fillRect(2, 0, 1, 5);
    ctx.fillRect(0, 2, 5, 1);
    ctx.fillStyle = '#a8e2ff';
    ctx.fillRect(2, 1, 1, 3);
    ctx.fillRect(1, 2, 3, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 2, 1, 1);
  } else {
    ctx.fillStyle = '#ffe08a';
    ctx.fillRect(2, 0, 1, 5);
    ctx.fillRect(0, 2, 5, 1);
    ctx.fillStyle = '#fff9de';
    ctx.fillRect(2, 1, 1, 3);
    ctx.fillRect(1, 2, 3, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 2, 1, 1);
  }
}

function drawComet(ctx, w, h) {
  // Pre-angled pixel-art comet moving down-right: head at (w-7, h-7), tail trailing up-left to (2, 3)
  const hx = w - 8;
  const hy = h - 7;
  const tx = 2;
  const ty = 3;

  // Long tapered stardust tail
  const steps = 46;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps; // 0 = head, 1 = tail tip
    const px = Math.round(hx + (tx - hx) * t);
    const py = Math.round(hy + (ty - hy) * t);
    const halfWidth = Math.max(0, Math.round((1 - t) * 3.2));

    for (let oy = -halfWidth; oy <= halfWidth; oy += 1) {
      const distRatio = halfWidth > 0 ? Math.abs(oy) / halfWidth : 0;
      if (t > 0.65 && ((px + py + oy) & 1) === 0) continue;
      if (t < 0.25 && distRatio < 0.5) {
        ctx.fillStyle = '#ffffff';
      } else if (t < 0.48 && distRatio < 0.7) {
        ctx.fillStyle = '#bceeff';
      } else if (t < 0.75) {
        ctx.fillStyle = distRatio > 0.6 ? 'rgba(164, 138, 255, 0.65)' : 'rgba(104, 184, 255, 0.8)';
      } else {
        ctx.fillStyle = 'rgba(132, 174, 255, 0.45)';
      }
      ctx.fillRect(px, py + oy, 1, 1);
    }
  }

  // Twinkling pixel stardust flecks off the tail
  const flecks = [
    [14, 5], [22, 12], [28, 8], [33, 16], [19, 10], [37, 11],
  ];
  for (let i = 0; i < flecks.length; i += 1) {
    const [fx, fy] = flecks[i];
    ctx.fillStyle = i % 2 === 0 ? '#d8f4ff' : '#c8b2ff';
    ctx.fillRect(fx, fy, 1, 1);
  }

  // Radiant blazing comet head + cross flare
  fillPixelCircle(ctx, hx, hy, 5, 'rgba(120, 206, 255, 0.38)');
  fillPixelCircle(ctx, hx, hy, 3, '#9ce8ff');
  fillPixelCircle(ctx, hx, hy, 2, '#ffffff');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(hx - 5, hy, 11, 1);
  ctx.fillRect(hx, hy - 5, 1, 11);
}

function drawDayCloudFrame(ctx, frameIdx, w, h) {
  // Drawn in crisp neutral white/light-gray so Phaser setTint() shifts smoothly by time of day
  const variants = [
    [[14, 15, 7], [24, 11, 9], [35, 10, 10], [46, 13, 8], [54, 16, 6]],
    [[18, 15, 7], [28, 11, 9], [39, 13, 8], [48, 16, 6]],
    [[20, 15, 6], [30, 12, 8], [41, 15, 6]],
  ];
  const puffs = variants[frameIdx % variants.length];
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy, r, '#c8d4e8');
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy - 1, Math.max(2, r - 1), '#e6eef8');
  for (const [cx, cy, r] of puffs) fillPixelCircle(ctx, cx, cy - 2, Math.max(1, r - 3), '#ffffff');
  ctx.clearRect(0, h - 2, w, 2);
}

function drawHudClockIconFrame(ctx, frameIdx) {
  if (frameIdx === 0) {
    // Sun icon (12x12)
    ctx.fillStyle = '#f8b838';
    ctx.fillRect(5, 1, 2, 2);
    ctx.fillRect(5, 9, 2, 2);
    ctx.fillRect(1, 5, 2, 2);
    ctx.fillRect(9, 5, 2, 2);
    fillPixelCircle(ctx, 5.5, 5.5, 3, '#ffe26a');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, 4, 2, 2);
  } else if (frameIdx === 1) {
    // Crescent moon + star icon (12x12)
    fillPixelCircle(ctx, 5, 6, 4, '#cbe8ff');
    ctx.globalCompositeOperation = 'destination-out';
    fillPixelCircle(ctx, 7.2, 4.8, 3.2, '#000000');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 4, 2, 2);
    ctx.fillStyle = '#fff0a8';
    ctx.fillRect(9, 2, 1, 3);
    ctx.fillRect(8, 3, 3, 1);
  } else {
    // Dawn/Dusk horizon sun icon (12x12)
    fillPixelCircle(ctx, 6, 7, 3.5, '#ff9852');
    ctx.fillStyle = '#ffe082';
    ctx.fillRect(5, 5, 2, 2);
    ctx.fillStyle = '#5c4b82';
    ctx.fillRect(1, 8, 10, 3);
    ctx.fillStyle = '#f8c472';
    ctx.fillRect(2, 8, 8, 1);
  }
}

export function ensureSkyTextures(scene) {
  if (!scene?.textures) return;
  makeCanvas(scene, 'sky_sun', 48, 48, drawSun);
  makeCanvas(scene, 'sky_moon', 44, 44, drawMoon);
  makeCanvas(scene, 'sky_night_nebula', GAME_WIDTH, 240, drawNightNebula);
  makeCanvas(scene, 'sky_night_aurora', GAME_WIDTH, 176, drawNightAurora);
  makeSheet(scene, 'sky_star_sprites', 5, 5, 4, drawStarFrame);
  makeCanvas(scene, 'sky_comet', 52, 28, drawComet);
  makeSheet(scene, 'sky_cloud_day', 64, 24, 3, drawDayCloudFrame);
  makeSheet(scene, 'hud_clock_icons', 12, 12, 3, drawHudClockIconFrame);
}

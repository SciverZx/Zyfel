import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  TILE_SIZE,
  LIGHT_MAX,
  LIGHTMAP_CELL_PX,
  LIGHT_DITHER_LEVELS,
  LIGHT_MOON_TINT_RGB,
  LIGHT_CAVE_DARK_RGB,
} from '../config.js';
import {
  BAYER_4X4,
  shouldDrawDarknessTile,
} from '../logic/lighting.js';
import { TILE_AIR } from '../logic/worldgen.js';

const DARK_TEX_KEY = 'zyfel_lightmap_dark';
const GLOW_TEX_KEY = 'zyfel_lightmap_glow';

export default class LightMapRenderer {
  constructor(scene) {
    this.scene = scene;
    this.destroyed = false;
    this.visible = true;

    this.cellPx = Math.max(1, Math.min(2, Math.floor(LIGHTMAP_CELL_PX)));
    this.gridW = Math.ceil(GAME_WIDTH / this.cellPx);
    this.gridH = Math.ceil(GAME_HEIGHT / this.cellPx);

    if (scene.textures.exists(DARK_TEX_KEY)) scene.textures.remove(DARK_TEX_KEY);
    if (scene.textures.exists(GLOW_TEX_KEY)) scene.textures.remove(GLOW_TEX_KEY);

    this.darkTex = scene.textures.createCanvas(DARK_TEX_KEY, this.gridW, this.gridH);
    this.darkCtx = this.darkTex.getContext();
    this.darkCtx.imageSmoothingEnabled = false;
    this.darkImageData = this.darkCtx.createImageData(this.gridW, this.gridH);
    this.darkTex.setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.glowTex = scene.textures.createCanvas(GLOW_TEX_KEY, this.gridW, this.gridH);
    this.glowCtx = this.glowTex.getContext();
    this.glowCtx.imageSmoothingEnabled = false;
    this.glowImageData = this.glowCtx.createImageData(this.gridW, this.gridH);
    this.glowTex.setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.glowImage = scene.add
      .image(0, 0, GLOW_TEX_KEY)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setScale(this.cellPx)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(49);

    this.darkImage = scene.add
      .image(0, 0, DARK_TEX_KEY)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setScale(this.cellPx)
      .setDepth(50);
  }

  setVisible(show) {
    this.visible = Boolean(show);
    if (this.destroyed) return;
    this.darkImage?.setVisible(this.visible);
    this.glowImage?.setVisible(this.visible);
  }

  clear() {
    if (this.destroyed) return;
    this.darkImageData.data.fill(0);
    this.darkCtx.putImageData(this.darkImageData, 0, 0);
    this.darkTex.refresh();
    this.glowImageData.data.fill(0);
    this.glowCtx.putImageData(this.glowImageData, 0, 0);
    this.glowTex.refresh();
  }

  /**
   * Render ulang lightmap 2x2 pixel-art hanya saat dipanggil (ketika blok, sumber cahaya,
   * waktu, atau posisi kamera/pemain berubah).
   */
  render({
    camX,
    camY,
    worldData,
    wallData,
    lightGrid,
    worldW,
    worldH,
    nightFactor = 0,
    pointLights = [],
  }) {
    if (this.destroyed || !this.visible || !lightGrid || !worldData) return;

    const cellPx = this.cellPx;
    const halfCell = cellPx * 0.5;
    const gridW = this.gridW;
    const gridH = this.gridH;
    const invTile = 1 / TILE_SIZE;
    const invLightMax = 1 / LIGHT_MAX;
    const levels = Math.max(2, LIGHT_DITHER_LEVELS);
    const invLevels = 1 / levels;

    const darkData = this.darkImageData.data;
    const glowData = this.glowImageData.data;

    // Filter hanya sumber cahaya titik yang bersinggungan dengan area kamera
    const camRight = camX + GAME_WIDTH;
    const camBottom = camY + GAME_HEIGHT;
    const activeLights = [];
    for (let i = 0; i < pointLights.length; i += 1) {
      const l = pointLights[i];
      if (!l || l.radius <= 0) continue;
      if (
        l.x + l.radius < camX ||
        l.x - l.radius > camRight ||
        l.y + l.radius < camY ||
        l.y - l.radius > camBottom
      ) {
        continue;
      }
      activeLights.push({
        x: l.x,
        y: l.y,
        radius: l.radius,
        r2: l.radius * l.radius,
        invR: 1 / l.radius,
        boost: l.boost ?? 0,
        glowIntensity: l.glowIntensity ?? 0,
        r: l.rgb?.[0] ?? 255,
        g: l.rgb?.[1] ?? 240,
        b: l.rgb?.[2] ?? 210,
        affectSky: Boolean(l.affectSky),
      });
    }
    const lightCount = activeLights.length;
    let hasAnyGlow = false;

    const moonR = LIGHT_MOON_TINT_RGB[0];
    const moonG = LIGHT_MOON_TINT_RGB[1];
    const moonB = LIGHT_MOON_TINT_RGB[2];
    const caveR = LIGHT_CAVE_DARK_RGB[0];
    const caveG = LIGHT_CAVE_DARK_RGB[1];
    const caveB = LIGHT_CAVE_DARK_RGB[2];

    const nf = Math.max(0, Math.min(1, nightFactor));
    const maxW = worldW - 1;
    const maxH = worldH - 1;

    for (let cy = 0; cy < gridH; cy += 1) {
      const wy = camY + cy * cellPx + halfCell;
      const row = Math.floor(wy * invTile);
      const bayerRowOff = (((Math.floor(wy / cellPx) % 4) + 4) % 4) << 2;

      // Koordinat bilinear vertikal
      const fy = wy * invTile - 0.5;
      const fyFloor = Math.floor(fy);
      const r0 = fyFloor < 0 ? 0 : (fyFloor > maxH ? maxH : fyFloor);
      const r1 = r0 + 1 > maxH ? maxH : r0 + 1;
      const ty = fy - fyFloor;
      const clampedTy = ty < 0 ? 0 : (ty > 1 ? 1 : ty);
      const row0Off = r0 * worldW;
      const row1Off = r1 * worldW;
      const worldRow = row >= 0 && row < worldH ? worldData[row] : null;
      const wallRow = row >= 0 && row < worldH && wallData ? wallData[row] : null;
      const pixelRowOff = cy * gridW;

      for (let cx = 0; cx < gridW; cx += 1) {
        const wx = camX + cx * cellPx + halfCell;
        const col = Math.floor(wx * invTile);
        const outOff = (pixelRowOff + cx) << 2;

        const tileId = worldRow && col >= 0 && col < worldW ? worldRow[col] : TILE_AIR;
        const wallId = wallRow && col >= 0 && col < worldW ? wallRow[col] : TILE_AIR;
        const drawDark = shouldDrawDarknessTile(tileId, wallId);

        const bayerX = ((Math.floor(wx / cellPx) % 4) + 4) % 4;
        const threshold = BAYER_4X4[bayerRowOff | bayerX];

        // Hitung sampling cahaya halus (bilinear dari grid cahaya BFS)
        const fx = wx * invTile - 0.5;
        const fxFloor = Math.floor(fx);
        const c0 = fxFloor < 0 ? 0 : (fxFloor > maxW ? maxW : fxFloor);
        const c1 = c0 + 1 > maxW ? maxW : c0 + 1;
        const tx = fx - fxFloor;
        const clampedTx = tx < 0 ? 0 : (tx > 1 ? 1 : tx);

        const v00 = lightGrid[row0Off + c0];
        const v10 = lightGrid[row0Off + c1];
        const v01 = lightGrid[row1Off + c0];
        const v11 = lightGrid[row1Off + c1];
        const top = v00 + (v10 - v00) * clampedTx;
        const bot = v01 + (v11 - v01) * clampedTx;
        let smoothLight = top + (bot - top) * clampedTy;

        // Kontribusi sumber cahaya titik (Pemain, Furnace, Portal, Obor, Lentera)
        let glowR = 0;
        let glowG = 0;
        let glowB = 0;
        let glowAlpha = 0;

        if (lightCount > 0) {
          for (let i = 0; i < lightCount; i += 1) {
            const l = activeLights[i];
            const dx = wx - l.x;
            const dy = wy - l.y;
            const d2 = dx * dx + dy * dy;
            if (d2 >= l.r2) continue;

            // Pastikan cahaya titik tidak menembus tembok batu tebal (pakai BFS light sebagai gate)
            const occlusion = smoothLight > 0.35 ? 1 : Math.max(0, smoothLight / 0.35);
            if (occlusion <= 0.01 && d2 > TILE_SIZE * TILE_SIZE) continue;

            const fall = 1 - Math.sqrt(d2) * l.invR;
            const smoothFall = fall * fall * (d2 <= TILE_SIZE * TILE_SIZE ? 1 : occlusion);
            if (smoothFall <= 0.005) continue;

            if (l.boost > 0) {
              const boosted = l.boost * smoothFall;
              if (boosted > smoothLight) {
                smoothLight = boosted;
              } else {
                smoothLight = Math.min(LIGHT_MAX, smoothLight + boosted * 0.28);
              }
            }

            if (l.glowIntensity > 0 && (drawDark || l.affectSky)) {
              const contrib = smoothFall * l.glowIntensity;
              glowR += l.r * contrib;
              glowG += l.g * contrib;
              glowB += l.b * contrib;
              glowAlpha += contrib;
            }
          }
        }

        // 1. Tulis overlay gelap dengan ordered dithering Bayer 4x4 (hanya non-langit-terbuka)
        if (!drawDark) {
          darkData[outOff + 3] = 0;
        } else {
          const brightness = smoothLight >= LIGHT_MAX ? 1 : (smoothLight <= 0 ? 0 : smoothLight * invLightMax);
          const rawDarkness = 1 - brightness;
          if (rawDarkness <= 0.005) {
            darkData[outOff + 3] = 0;
          } else {
            const scaled = rawDarkness * levels;
            const base = Math.floor(scaled);
            const frac = scaled - base;
            const step = base + (frac > threshold ? 1 : 0);
            const qAlpha = step >= levels ? 1 : step * invLevels;

            if (qAlpha <= 0) {
              darkData[outOff + 3] = 0;
            } else {
              // Rona kebiruan cahaya bulan di area permukaan malam, makin gelap di gua dalam
              const moonMix = nf * Math.min(1, brightness * 2.2);
              darkData[outOff] = Math.round(caveR + (moonR - caveR) * moonMix);
              darkData[outOff + 1] = Math.round(caveG + (moonG - caveG) * moonMix);
              darkData[outOff + 2] = Math.round(caveB + (moonB - caveB) * moonMix);
              darkData[outOff + 3] = Math.round(qAlpha * 255);
            }
          }
        }

        // 2. Tulis overlay cahaya berwarna (Furnace, Portal, Obor, Lentera, Pemain) dengan Bayer 4x4
        if (glowAlpha > 0.03) {
          const clampedGlow = glowAlpha > 0.65 ? 0.65 : glowAlpha;
          const gLevels = 6;
          const gScaled = clampedGlow * gLevels;
          const gBase = Math.floor(gScaled);
          const gFrac = gScaled - gBase;
          const gStep = gBase + (gFrac > threshold ? 1 : 0);
          const finalGlowA = gStep / gLevels;

          if (finalGlowA > 0) {
            hasAnyGlow = true;
            const invA = 1 / glowAlpha;
            glowData[outOff] = Math.min(255, Math.round(glowR * invA));
            glowData[outOff + 1] = Math.min(255, Math.round(glowG * invA));
            glowData[outOff + 2] = Math.min(255, Math.round(glowB * invA));
            glowData[outOff + 3] = Math.round(finalGlowA * 255);
          } else {
            glowData[outOff + 3] = 0;
          }
        } else {
          glowData[outOff + 3] = 0;
        }
      }
    }

    this.darkCtx.putImageData(this.darkImageData, 0, 0);
    this.darkTex.refresh();

    this.glowImage.setVisible(this.visible && hasAnyGlow);
    if (hasAnyGlow) {
      this.glowCtx.putImageData(this.glowImageData, 0, 0);
      this.glowTex.refresh();
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.darkImage?.destroy();
    this.darkImage = null;
    this.glowImage?.destroy();
    this.glowImage = null;
    if (this.scene?.textures) {
      if (this.scene.textures.exists(DARK_TEX_KEY)) this.scene.textures.remove(DARK_TEX_KEY);
      if (this.scene.textures.exists(GLOW_TEX_KEY)) this.scene.textures.remove(GLOW_TEX_KEY);
    }
    this.darkTex = null;
    this.glowTex = null;
    this.scene = null;
  }
}

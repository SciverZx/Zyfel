import {
  GAME_WIDTH,
  GAME_HEIGHT,
  TILE_SIZE,
  WORLD_TILES_W,
  WORLD_TILES_H,
  MINIMAP_WIDTH_PX,
  MINIMAP_HEIGHT_PX,
  MINIMAP_MARGIN_X,
  MINIMAP_MARGIN_Y,
  MINIMAP_VIEW_TILES_W,
  MINIMAP_VIEW_TILES_H,
  MAP_PANEL_MARGIN_X,
  MAP_PANEL_MARGIN_Y,
  MAP_DEFAULT_ZOOM,
  MAP_MIN_ZOOM,
  MAP_MAX_ZOOM,
  MAP_ZOOM_STEP,
  MAP_COLORS,
} from '../config.js';
import {
  createExploredGrid,
  isExplored,
  hexToRgb,
  getTileMapColor,
  getMinimapLayout,
  getMinimapState,
  getMapImageTransform,
  getBigMapLayout,
  clampMapCenter,
  zoomAroundPoint,
  panMap,
  worldTileToScreen,
} from '../logic/map.js';
import { getLightLevel, revealLitTiles, dimRgb } from '../logic/lighting.js';

const MAP_TEXTURE_KEY = 'world_map_canvas';

function colorToInt(hex) {
  return parseInt(String(hex).replace('#', ''), 16);
}

export default class MapPanel {
  constructor(uiScene, gameScene) {
    this.uiScene = uiScene;
    this.gameScene = gameScene;
    this.worldW = WORLD_TILES_W;
    this.worldH = WORLD_TILES_H;

    this.explored = (this.gameScene?.explored && this.gameScene.explored.length === this.worldW * this.worldH)
      ? this.gameScene.explored
      : createExploredGrid(this.worldW, this.worldH);
    if (this.gameScene) {
      this.gameScene.explored = this.explored;
    }
    this.fogRgb = { r: 0, g: 0, b: 0 };
    this.playerColorInt = colorToInt(MAP_COLORS.player);
    this.merchantColorInt = colorToInt(MAP_COLORS.merchant);
    this.borderColorInt = colorToInt(MAP_COLORS.border);
    this.borderDarkInt = colorToInt(MAP_COLORS.borderDark);
    this.fogColorInt = 0x000000;

    this.isOpen = false;
    this.dragging = false;
    this.lastDragX = 0;
    this.lastDragY = 0;
    this.lastPlayerCol = -1;
    this.lastPlayerRow = -1;
    this.textureDirty = false;

    this.minimapRect = getMinimapLayout(GAME_WIDTH, GAME_HEIGHT, {
      width: MINIMAP_WIDTH_PX,
      height: MINIMAP_HEIGHT_PX,
      marginX: MINIMAP_MARGIN_X,
      marginY: MINIMAP_MARGIN_Y,
    });
    this.minimapState = getMinimapState(
      this.worldW / 2,
      this.worldH / 2,
      this.minimapRect,
      this.worldW,
      this.worldH,
      MINIMAP_VIEW_TILES_W,
      MINIMAP_VIEW_TILES_H
    );

    this.bigLayout = getBigMapLayout(GAME_WIDTH, GAME_HEIGHT, MAP_PANEL_MARGIN_X, MAP_PANEL_MARGIN_Y);
    this.mapState = {
      zoom: MAP_DEFAULT_ZOOM,
      centerX: this.worldW / 2,
      centerY: this.worldH / 2,
    };

    if (uiScene.textures.exists(MAP_TEXTURE_KEY)) {
      uiScene.textures.remove(MAP_TEXTURE_KEY);
    }
    this.mapTexture = uiScene.textures.createCanvas(MAP_TEXTURE_KEY, this.worldW, this.worldH);
    this.mapCtx = this.mapTexture.getContext();
    this.imageData = this.mapCtx.createImageData(this.worldW, this.worldH);
    this.fillFogBuffer();

    // Minimap UI (pojok kanan atas) — pakai GeometryMask & koordinat yang sama dengan peta besar
    this.minimapFrame = uiScene.add.graphics().setDepth(99);
    this.drawMinimapFrame();

    this.minimapMaskGraphics = uiScene.make.graphics({ add: false });
    this.minimapMaskGraphics.fillStyle(0xffffff);
    this.minimapMaskGraphics.fillRect(
      this.minimapRect.x,
      this.minimapRect.y,
      this.minimapRect.w,
      this.minimapRect.h
    );
    this.minimapMask = this.minimapMaskGraphics.createGeometryMask();

    this.minimapImage = uiScene.add
      .image(
        this.minimapRect.x + this.minimapRect.w / 2,
        this.minimapRect.y + this.minimapRect.h / 2,
        MAP_TEXTURE_KEY
      )
      .setOrigin(0.5, 0.5)
      .setDepth(100)
      .setMask(this.minimapMask);

    this.minimapMarkers = uiScene.add
      .graphics()
      .setDepth(101)
      .setMask(this.minimapMask);

    // Peta besar overlay (tekan M)
    this.backdrop = uiScene.add.graphics().setDepth(115).setVisible(false);
    this.panelBg = uiScene.add.graphics().setDepth(116).setVisible(false);
    this.drawBigMapStatic();

    this.maskGraphics = uiScene.make.graphics({ add: false });
    const vp = this.bigLayout.viewport;
    this.maskGraphics.fillStyle(0xffffff);
    this.maskGraphics.fillRect(vp.x, vp.y, vp.w, vp.h);
    this.viewportMask = this.maskGraphics.createGeometryMask();

    this.bigMapImage = uiScene.add
      .image(vp.x + vp.w / 2, vp.y + vp.h / 2, MAP_TEXTURE_KEY)
      .setOrigin(0.5, 0.5)
      .setDepth(117)
      .setVisible(false)
      .setMask(this.viewportMask);

    this.bigMapMarkers = uiScene.add
      .graphics()
      .setDepth(118)
      .setVisible(false)
      .setMask(this.viewportMask);

    this.titleText = uiScene.add
      .text(this.bigLayout.titlePos.x, this.bigLayout.titlePos.y, 'Peta Dunia', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f4f0e0',
        stroke: '#1a1410',
        strokeThickness: 2,
      })
      .setDepth(119)
      .setVisible(false);

    this.zoomText = uiScene.add
      .text(this.bigLayout.zoomPos.x, this.bigLayout.zoomPos.y, '2.0x', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f8d040',
        stroke: '#1a1410',
        strokeThickness: 2,
      })
      .setOrigin(1, 0)
      .setDepth(119)
      .setVisible(false);

    this.hintText = uiScene.add
      .text(this.bigLayout.hintPos.x, this.bigLayout.hintPos.y, 'Scroll: Zoom  |  Drag: Geser  |  M / Esc: Tutup', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#a8a8b8',
        stroke: '#1a1410',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 1)
      .setDepth(119)
      .setVisible(false);

    this.onTileChanged = (payload) => this.handleTileChanged(payload);
    this.onLightingUpdated = (payload) => this.handleLightingUpdated(payload);
    if (this.gameScene?.events) {
      this.gameScene.events.on('tile-changed', this.onTileChanged);
      this.gameScene.events.on('lighting-updated', this.onLightingUpdated);
    }

    if (this.gameScene?.lightGrid && this.gameScene?.lastLightBounds) {
      this.handleLightingUpdated({
        bounds: this.gameScene.lastLightBounds,
        lightGrid: this.gameScene.lightGrid,
      });
    } else {
      this.revealAllExploredDimmed();
    }
    this.flushTexture();
    this.refreshMinimap();
  }

  setMinimapVisible(visible) {
    const show = Boolean(visible);
    this.minimapFrame?.setVisible(show);
    this.minimapImage?.setVisible(show);
    this.minimapMarkers?.setVisible(show);
  }

  fillFogBuffer() {
    const data = this.imageData.data;
    const { r, g, b } = this.fogRgb;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
    this.textureDirty = true;
  }

  writeTilePixel(col, row, tileId, dimmed = false) {
    if (col < 0 || col >= this.worldW || row < 0 || row >= this.worldH) return;
    const surfaceRow = this.gameScene?.surfaceRows?.[col] ?? Math.floor(this.worldH / 3);
    const hex = getTileMapColor(tileId, row, surfaceRow, MAP_COLORS);
    const base = hexToRgb(hex);
    const { r, g, b } = dimmed ? dimRgb(base.r, base.g, base.b) : base;
    const idx = (row * this.worldW + col) * 4;
    const data = this.imageData.data;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = 255;
    this.textureDirty = true;
  }

  revealAllExploredDimmed() {
    const world = this.gameScene?.worldData;
    if (!world || !this.explored) return;
    for (let row = 0; row < this.worldH; row += 1) {
      for (let col = 0; col < this.worldW; col += 1) {
        if (isExplored(this.explored, this.worldW, this.worldH, col, row)) {
          this.writeTilePixel(col, row, world[row][col], true);
        }
      }
    }
  }

  handleLightingUpdated(payload) {
    const world = this.gameScene?.worldData;
    const lightGrid = payload?.lightGrid ?? this.gameScene?.lightGrid;
    const bounds = payload?.bounds ?? this.gameScene?.lastLightBounds;
    if (!world || !lightGrid || !bounds) return;

    revealLitTiles(this.explored, lightGrid, this.worldW, this.worldH, bounds, 1);

    const minX = Math.max(0, Math.floor(bounds.minX));
    const maxX = Math.min(this.worldW - 1, Math.floor(bounds.maxX));
    const minY = Math.max(0, Math.floor(bounds.minY));
    const maxY = Math.min(this.worldH - 1, Math.floor(bounds.maxY));
    for (let row = minY; row <= maxY; row += 1) {
      for (let col = minX; col <= maxX; col += 1) {
        if (!isExplored(this.explored, this.worldW, this.worldH, col, row)) continue;
        const lit = getLightLevel(lightGrid, this.worldW, this.worldH, col, row) >= 1;
        this.writeTilePixel(col, row, world[row][col], !lit);
      }
    }
  }

  flushTexture() {
    if (!this.textureDirty || !this.mapTexture) return;
    this.mapCtx.putImageData(this.imageData, 0, 0);
    this.mapTexture.refresh();
    this.textureDirty = false;
  }

  handleTileChanged(payload) {
    if (!payload) return;
    const { col, row, tileId } = payload;
    if (!isExplored(this.explored, this.worldW, this.worldH, col, row)) return;
    const lit = this.gameScene?.lightGrid
      ? getLightLevel(this.gameScene.lightGrid, this.worldW, this.worldH, col, row) >= 1
      : false;
    this.writeTilePixel(col, row, tileId, !lit);
  }

  drawMinimapFrame() {
    const r = this.minimapRect;
    const g = this.minimapFrame;
    g.clear();
    // Latar solid agar terrain/daun di belakang minimap tidak tembus
    g.fillStyle(this.fogColorInt, 1);
    g.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
    g.lineStyle(2, this.borderDarkInt, 1);
    g.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
    g.lineStyle(1, this.borderColorInt, 1);
    g.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
  }

  drawBigMapStatic() {
    const p = this.bigLayout.panel;
    const vp = this.bigLayout.viewport;
    this.backdrop.clear();
    this.backdrop.fillStyle(this.borderDarkInt, 0.72);
    this.backdrop.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.panelBg.clear();
    this.panelBg.fillStyle(this.fogColorInt, 0.96);
    this.panelBg.fillRect(p.x, p.y, p.w, p.h);
    this.panelBg.lineStyle(2, this.borderColorInt, 1);
    this.panelBg.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
    this.panelBg.lineStyle(1, this.borderColorInt, 0.7);
    this.panelBg.strokeRect(vp.x - 1, vp.y - 1, vp.w + 2, vp.h + 2);
  }

  getPlayerTile() {
    const body = this.gameScene?.player?.body;
    if (!body) return null;
    return {
      col: Math.max(0, Math.min(this.worldW - 1, Math.floor(body.center.x / TILE_SIZE))),
      row: Math.max(0, Math.min(this.worldH - 1, Math.floor(body.center.y / TILE_SIZE))),
    };
  }

  getMerchantTile() {
    const merchant = this.gameScene?.merchant;
    if (!merchant || merchant.destroyed || typeof merchant.getRect !== 'function') return null;
    const rect = merchant.getRect();
    if (!rect) return null;
    return {
      col: Math.max(0, Math.min(this.worldW - 1, Math.floor((rect.x + rect.w / 2) / TILE_SIZE))),
      row: Math.max(0, Math.min(this.worldH - 1, Math.floor((rect.y + rect.h / 2) / TILE_SIZE))),
    };
  }

  revealAtPlayer(force = false) {
    const pt = this.getPlayerTile();
    if (!pt || !this.gameScene?.worldData) return;
    if (!force && pt.col === this.lastPlayerCol && pt.row === this.lastPlayerRow) return;

    this.lastPlayerCol = pt.col;
    this.lastPlayerRow = pt.row;

    if (this.gameScene?.lightGrid && this.gameScene?.lastLightBounds) {
      this.handleLightingUpdated({
        bounds: this.gameScene.lastLightBounds,
        lightGrid: this.gameScene.lightGrid,
      });
    }
  }

  refreshMinimap() {
    const pt = this.getPlayerTile();
    if (!pt) return;
    const r = this.minimapRect;
    this.minimapState = getMinimapState(
      pt.col,
      pt.row,
      r,
      this.worldW,
      this.worldH,
      MINIMAP_VIEW_TILES_W,
      MINIMAP_VIEW_TILES_H
    );

    const tf = getMapImageTransform(this.minimapState, r, this.worldW, this.worldH);
    this.minimapImage.setDisplaySize(tf.w, tf.h);
    this.minimapImage.setPosition(Math.round(tf.x), Math.round(tf.y));

    const g = this.minimapMarkers;
    g.clear();

    const mt = this.getMerchantTile();
    if (mt && isExplored(this.explored, this.worldW, this.worldH, mt.col, mt.row)) {
      const ms = worldTileToScreen(mt.col + 0.5, mt.row + 0.5, this.minimapState, r);
      g.fillStyle(this.borderDarkInt, 1);
      g.fillRect(Math.round(ms.x) - 2, Math.round(ms.y) - 2, 5, 5);
      g.fillStyle(this.merchantColorInt, 1);
      g.fillRect(Math.round(ms.x) - 1, Math.round(ms.y) - 1, 3, 3);
    }

    const ps = worldTileToScreen(pt.col + 0.5, pt.row + 0.5, this.minimapState, r);
    g.fillStyle(this.borderDarkInt, 1);
    g.fillRect(Math.round(ps.x) - 2, Math.round(ps.y) - 2, 5, 5);
    g.fillStyle(this.playerColorInt, 1);
    g.fillRect(Math.round(ps.x) - 1, Math.round(ps.y) - 1, 3, 3);
  }

  refreshBigMap() {
    if (!this.isOpen) return;
    const vp = this.bigLayout.viewport;
    const tf = getMapImageTransform(this.mapState, vp, this.worldW, this.worldH);

    this.bigMapImage.setDisplaySize(tf.w, tf.h);
    this.bigMapImage.setPosition(Math.round(tf.x), Math.round(tf.y));
    this.zoomText.setText(`${this.mapState.zoom.toFixed(1)}x`);

    const g = this.bigMapMarkers;
    g.clear();
    const markerSize = Math.max(4, Math.min(8, Math.round(this.mapState.zoom * 1.5)));
    const half = Math.floor(markerSize / 2);

    const mt = this.getMerchantTile();
    if (mt && isExplored(this.explored, this.worldW, this.worldH, mt.col, mt.row)) {
      const ms = worldTileToScreen(mt.col + 0.5, mt.row + 0.5, this.mapState, vp);
      g.fillStyle(this.borderDarkInt, 1);
      g.fillRect(Math.round(ms.x) - half - 1, Math.round(ms.y) - half - 1, markerSize + 2, markerSize + 2);
      g.fillStyle(this.merchantColorInt, 1);
      g.fillRect(Math.round(ms.x) - half, Math.round(ms.y) - half, markerSize, markerSize);
    }

    const pt = this.getPlayerTile();
    if (pt) {
      const ps = worldTileToScreen(pt.col + 0.5, pt.row + 0.5, this.mapState, vp);
      g.fillStyle(this.borderDarkInt, 1);
      g.fillRect(Math.round(ps.x) - half - 1, Math.round(ps.y) - half - 1, markerSize + 2, markerSize + 2);
      g.fillStyle(this.playerColorInt, 1);
      g.fillRect(Math.round(ps.x) - half, Math.round(ps.y) - half, markerSize, markerSize);
    }
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.dragging = false;

    const pt = this.getPlayerTile();
    const vp = this.bigLayout.viewport;
    const targetX = pt ? pt.col + 0.5 : this.worldW / 2;
    const targetY = pt ? pt.row + 0.5 : this.worldH / 2;
    const clamped = clampMapCenter(targetX, targetY, this.mapState.zoom, vp.w, vp.h, this.worldW, this.worldH);
    this.mapState.centerX = clamped.centerX;
    this.mapState.centerY = clamped.centerY;

    this.setBigMapVisible(true);
    this.revealAtPlayer(false);
    this.flushTexture();
    this.refreshBigMap();
    this.uiScene.playSfx?.('ui_open');
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.dragging = false;
    this.setBigMapVisible(false);
    this.uiScene.playSfx?.('ui_close');
  }

  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  setBigMapVisible(visible) {
    this.backdrop.setVisible(visible);
    this.panelBg.setVisible(visible);
    this.bigMapImage.setVisible(visible);
    this.bigMapMarkers.setVisible(visible);
    this.titleText.setVisible(visible);
    this.zoomText.setVisible(visible);
    this.hintText.setVisible(visible);
  }

  isInsideViewport(x, y) {
    const vp = this.bigLayout.viewport;
    return x >= vp.x && x < vp.x + vp.w && y >= vp.y && y < vp.y + vp.h;
  }

  handlePointerDown(pointer) {
    if (!this.isOpen || !pointer) return;
    if (pointer.leftButtonDown() && this.isInsideViewport(pointer.x, pointer.y)) {
      this.dragging = true;
      this.lastDragX = pointer.x;
      this.lastDragY = pointer.y;
    }
  }

  handlePointerMove(pointer) {
    if (!this.isOpen || !this.dragging || !pointer) return;
    if (!pointer.isDown) {
      this.dragging = false;
      return;
    }
    const dx = pointer.x - this.lastDragX;
    const dy = pointer.y - this.lastDragY;
    this.lastDragX = pointer.x;
    this.lastDragY = pointer.y;
    if (dx === 0 && dy === 0) return;

    this.mapState = panMap(this.mapState, dx, dy, this.bigLayout.viewport, this.worldW, this.worldH);
    this.refreshBigMap();
  }

  handlePointerUp() {
    this.dragging = false;
  }

  handleWheel(pointer, dy) {
    if (!this.isOpen || dy === 0) return;
    const factor = dy < 0 ? MAP_ZOOM_STEP : 1 / MAP_ZOOM_STEP;
    const px = this.isInsideViewport(pointer.x, pointer.y)
      ? pointer.x
      : this.bigLayout.viewport.x + this.bigLayout.viewport.w / 2;
    const py = this.isInsideViewport(pointer.x, pointer.y)
      ? pointer.y
      : this.bigLayout.viewport.y + this.bigLayout.viewport.h / 2;

    this.mapState = zoomAroundPoint(
      this.mapState,
      factor,
      px,
      py,
      this.bigLayout.viewport,
      this.worldW,
      this.worldH,
      MAP_MIN_ZOOM,
      MAP_MAX_ZOOM
    );
    this.refreshBigMap();
  }

  update() {
    if (this.gameScene?.dimension === 'heaven') return;
    this.revealAtPlayer(false);
    this.flushTexture();
    this.refreshMinimap();
    if (this.isOpen) {
      this.refreshBigMap();
    }
  }

  destroy() {
    if (this.gameScene?.events && this.onTileChanged) {
      this.gameScene.events.off('tile-changed', this.onTileChanged);
    }
    this.onTileChanged = null;
    if (this.gameScene?.events && this.onLightingUpdated) {
      this.gameScene.events.off('lighting-updated', this.onLightingUpdated);
    }
    this.onLightingUpdated = null;
    this.minimapFrame?.destroy();
    this.minimapImage?.destroy();
    this.minimapMarkers?.destroy();
    this.minimapMaskGraphics?.destroy();
    this.minimapMask?.destroy();
    this.backdrop?.destroy();
    this.panelBg?.destroy();
    this.bigMapImage?.destroy();
    this.bigMapMarkers?.destroy();
    this.titleText?.destroy();
    this.zoomText?.destroy();
    this.hintText?.destroy();
    this.maskGraphics?.destroy();
    this.viewportMask?.destroy();
    if (this.uiScene?.textures?.exists(MAP_TEXTURE_KEY)) {
      this.uiScene.textures.remove(MAP_TEXTURE_KEY);
    }
    this.mapTexture = null;
    this.mapCtx = null;
    this.imageData = null;
  }
}

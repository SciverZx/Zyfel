import {
  MAP_COLORS,
  MINIMAP_WIDTH_PX,
  MINIMAP_HEIGHT_PX,
  MINIMAP_MARGIN_X,
  MINIMAP_MARGIN_Y,
  MAP_PANEL_MARGIN_X,
  MAP_PANEL_MARGIN_Y,
  MAP_MIN_ZOOM,
  MAP_MAX_ZOOM,
} from '../config.js';
import { TILE_AIR } from './worldgen.js';

export function createExploredGrid(width, height) {
  const w = Math.max(0, Math.floor(width));
  const h = Math.max(0, Math.floor(height));
  return new Uint8Array(w * h);
}

export function isExplored(explored, width, height, col, row) {
  if (!explored || col < 0 || col >= width || row < 0 || row >= height) {
    return false;
  }
  return explored[row * width + col] === 1;
}

export function revealAround(explored, width, height, centerCol, centerRow, radius) {
  const revealed = [];
  if (!explored || width <= 0 || height <= 0 || radius < 0) {
    return revealed;
  }
  const cx = Math.floor(centerCol);
  const cy = Math.floor(centerRow);
  const r = Math.floor(radius);
  const r2 = r * r + 0.5;
  const minX = Math.max(0, cx - r);
  const maxX = Math.min(width - 1, cx + r);
  const minY = Math.max(0, cy - r);
  const maxY = Math.min(height - 1, cy + r);

  for (let row = minY; row <= maxY; row += 1) {
    const dy = row - cy;
    const rowOffset = row * width;
    for (let col = minX; col <= maxX; col += 1) {
      const dx = col - cx;
      if (dx * dx + dy * dy <= r2) {
        const idx = rowOffset + col;
        if (explored[idx] === 0) {
          explored[idx] = 1;
          revealed.push({ col, row });
        }
      }
    }
  }
  return revealed;
}

export function hexToRgb(hex) {
  const clean = String(hex ?? '#000000').replace('#', '');
  const value = parseInt(clean, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

export function getTileMapColor(tileId, row, surfaceRow, colors = MAP_COLORS) {
  if (tileId === TILE_AIR || tileId === null || tileId === undefined) {
    return row < surfaceRow ? colors.sky : colors.caveAir;
  }
  switch (tileId) {
    case 0: return colors.dirt;
    case 1: return colors.grass;
    case 2: return colors.stone;
    case 3: return colors.copperOre;
    case 4: return colors.woodBlock;
    case 5: return colors.farmland;
    case 6: return colors.trunk;
    case 7: return colors.leaves;
    case 8: return colors.workbench;
    case 9: return colors.furnace;
    case 10: return colors.torch;
    case 15: return colors.coalOre;
    case 16: return colors.tinOre;
    case 17: return colors.ironOre;
    case 18: return colors.sulfurOre;
    case 19: return colors.quartzOre;
    case 20: return colors.silverOre;
    case 21: return colors.goldOre;
    case 22: return colors.lapisOre;
    case 23: return colors.rubyOre;
    case 24: return colors.diamondOre;
    case 25: return colors.titaniumOre;
    case 26: return colors.redLantern;
    default: return colors.stone;
  }
}

export function getMinimapLayout(
  gameWidth,
  _gameHeight,
  {
    width = MINIMAP_WIDTH_PX,
    height = MINIMAP_HEIGHT_PX,
    marginX = MINIMAP_MARGIN_X,
    marginY = MINIMAP_MARGIN_Y,
  } = {}
) {
  return {
    x: Math.round(gameWidth - width - marginX),
    y: Math.round(marginY),
    w: Math.round(width),
    h: Math.round(height),
  };
}

export function getMinimapCrop(playerCol, playerRow, worldW, worldH, viewW, viewH) {
  const clampedViewW = Math.min(viewW, worldW);
  const clampedViewH = Math.min(viewH, worldH);
  const maxX = Math.max(0, worldW - clampedViewW);
  const maxY = Math.max(0, worldH - clampedViewH);
  const rawX = Math.round(playerCol - clampedViewW / 2);
  const rawY = Math.round(playerRow - clampedViewH / 2);
  return {
    x: Math.max(0, Math.min(maxX, rawX)),
    y: Math.max(0, Math.min(maxY, rawY)),
    w: clampedViewW,
    h: clampedViewH,
  };
}

export function getBigMapLayout(
  gameWidth,
  gameHeight,
  marginX = MAP_PANEL_MARGIN_X,
  marginY = MAP_PANEL_MARGIN_Y
) {
  const panelX = Math.round(marginX);
  const panelY = Math.round(marginY);
  const panelW = Math.round(gameWidth - marginX * 2);
  const panelH = Math.round(gameHeight - marginY * 2);
  const headerH = 22;
  const footerH = 18;
  const padX = 8;
  return {
    panel: { x: panelX, y: panelY, w: panelW, h: panelH },
    viewport: {
      x: panelX + padX,
      y: panelY + headerH,
      w: panelW - padX * 2,
      h: panelH - headerH - footerH,
    },
    titlePos: { x: panelX + padX, y: panelY + 5 },
    zoomPos: { x: panelX + panelW - padX, y: panelY + 5 },
    hintPos: { x: Math.round(panelX + panelW / 2), y: panelY + panelH - 5 },
  };
}

export function clampZoom(zoom, minZoom = MAP_MIN_ZOOM, maxZoom = MAP_MAX_ZOOM) {
  if (!Number.isFinite(zoom)) return minZoom;
  return Math.max(minZoom, Math.min(maxZoom, zoom));
}

export function clampMapCenter(centerX, centerY, zoom, viewportW, viewportH, worldW, worldH) {
  const halfViewTilesX = viewportW / (2 * zoom);
  const halfViewTilesY = viewportH / (2 * zoom);

  let nextX = centerX;
  if (worldW * zoom <= viewportW) {
    nextX = worldW / 2;
  } else {
    nextX = Math.max(halfViewTilesX, Math.min(worldW - halfViewTilesX, centerX));
  }

  let nextY = centerY;
  if (worldH * zoom <= viewportH) {
    nextY = worldH / 2;
  } else {
    nextY = Math.max(halfViewTilesY, Math.min(worldH - halfViewTilesY, centerY));
  }

  return { centerX: nextX, centerY: nextY };
}

export function screenToWorldTile(screenX, screenY, state, viewport) {
  const dx = screenX - (viewport.x + viewport.w / 2);
  const dy = screenY - (viewport.y + viewport.h / 2);
  return {
    col: state.centerX + dx / state.zoom,
    row: state.centerY + dy / state.zoom,
  };
}

export function worldTileToScreen(col, row, state, viewport) {
  return {
    x: viewport.x + viewport.w / 2 + (col - state.centerX) * state.zoom,
    y: viewport.y + viewport.h / 2 + (row - state.centerY) * state.zoom,
  };
}

export function zoomAroundPoint(
  state,
  factor,
  pointerX,
  pointerY,
  viewport,
  worldW,
  worldH,
  minZoom = MAP_MIN_ZOOM,
  maxZoom = MAP_MAX_ZOOM
) {
  const nextZoom = clampZoom(state.zoom * factor, minZoom, maxZoom);
  if (nextZoom === state.zoom) {
    const clamped = clampMapCenter(state.centerX, state.centerY, state.zoom, viewport.w, viewport.h, worldW, worldH);
    return { zoom: state.zoom, centerX: clamped.centerX, centerY: clamped.centerY };
  }
  const focus = screenToWorldTile(pointerX, pointerY, state, viewport);
  const dx = pointerX - (viewport.x + viewport.w / 2);
  const dy = pointerY - (viewport.y + viewport.h / 2);
  const rawCenterX = focus.col - dx / nextZoom;
  const rawCenterY = focus.row - dy / nextZoom;
  const clamped = clampMapCenter(rawCenterX, rawCenterY, nextZoom, viewport.w, viewport.h, worldW, worldH);
  return {
    zoom: nextZoom,
    centerX: clamped.centerX,
    centerY: clamped.centerY,
  };
}

export function panMap(state, deltaScreenX, deltaScreenY, viewport, worldW, worldH) {
  const rawCenterX = state.centerX - deltaScreenX / state.zoom;
  const rawCenterY = state.centerY - deltaScreenY / state.zoom;
  const clamped = clampMapCenter(rawCenterX, rawCenterY, state.zoom, viewport.w, viewport.h, worldW, worldH);
  return {
    zoom: state.zoom,
    centerX: clamped.centerX,
    centerY: clamped.centerY,
  };
}

export function getMapImageTransform(state, viewport, worldW, worldH) {
  return {
    x: viewport.x + viewport.w / 2 + (worldW / 2 - state.centerX) * state.zoom,
    y: viewport.y + viewport.h / 2 + (worldH / 2 - state.centerY) * state.zoom,
    w: worldW * state.zoom,
    h: worldH * state.zoom,
  };
}

export function getMinimapState(playerCol, playerRow, minimapRect, worldW, worldH, viewW, viewH) {
  const zoomX = minimapRect.w / Math.min(viewW, worldW);
  const zoomY = minimapRect.h / Math.min(viewH, worldH);
  const zoom = Math.max(zoomX, zoomY);
  const clamped = clampMapCenter(
    playerCol + 0.5,
    playerRow + 0.5,
    zoom,
    minimapRect.w,
    minimapRect.h,
    worldW,
    worldH
  );
  return {
    zoom,
    centerX: clamped.centerX,
    centerY: clamped.centerY,
  };
}

export function tileToMinimapScreen(col, row, crop, minimapRect) {
  const scaleX = minimapRect.w / crop.w;
  const scaleY = minimapRect.h / crop.h;
  return {
    x: minimapRect.x + (col - crop.x + 0.5) * scaleX,
    y: minimapRect.y + (row - crop.y + 0.5) * scaleY,
  };
}

export function serializeExplored(explored) {
  if (!explored || explored.length === 0) return '';
  let bits = '';
  for (let i = 0; i < explored.length; i += 1) {
    bits += explored[i] === 1 ? '1' : '0';
  }
  return bits;
}

export function deserializeExplored(data, width, height) {
  const grid = createExploredGrid(width, height);
  if (typeof data !== 'string') return grid;
  const limit = Math.min(grid.length, data.length);
  for (let i = 0; i < limit; i += 1) {
    if (data[i] === '1') {
      grid[i] = 1;
    }
  }
  return grid;
}

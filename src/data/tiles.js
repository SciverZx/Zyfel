// Definisi tile dunia Zyfel. Indeks sesuai public/assets/ASSETS.md (tiles/tileset.png).
export const TILES = {
  dirt: { id: 0, key: 'dirt', solid: true, minable: true, hardness: 0.6, minTier: 0 },
  grass: { id: 1, key: 'grass', solid: true, minable: true, hardness: 0.6, minTier: 0 },
  stone: { id: 2, key: 'stone', solid: true, minable: true, hardness: 1.6, minTier: 1 },
  copper_ore: { id: 3, key: 'copper_ore', solid: true, minable: true, hardness: 2.2, minTier: 1 },
  wood_block: { id: 4, key: 'wood_block', solid: true, minable: true, hardness: 0.8, minTier: 0 },
  farmland: { id: 5, key: 'farmland', solid: true, minable: true, hardness: 0.6, minTier: 0 },
  trunk: { id: 6, key: 'trunk', solid: false, minable: false, hardness: 0, minTier: 0 },
  leaves: { id: 7, key: 'leaves', solid: false, minable: false, hardness: 0, minTier: 0 },
};

// Lookup cepat definisi tile berdasarkan indeks numerik.
export const TILE_BY_ID = Object.fromEntries(
  Object.values(TILES).map((tile) => [tile.id, tile])
);

// Daftar indeks tile yang memiliki collision di tilemap foreground.
export const SOLID_TILE_IDS = Object.values(TILES)
  .filter((tile) => tile.solid)
  .map((tile) => tile.id);

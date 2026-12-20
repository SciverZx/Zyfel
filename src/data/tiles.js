// Definisi tile dunia Zyfel. Indeks sesuai public/assets/ASSETS.md (tiles/tileset.png).
export const TILES = {
  dirt: { id: 0, key: 'dirt', solid: true },
  grass: { id: 1, key: 'grass', solid: true },
  stone: { id: 2, key: 'stone', solid: true },
  copper_ore: { id: 3, key: 'copper_ore', solid: true },
  wood_block: { id: 4, key: 'wood_block', solid: true },
  farmland: { id: 5, key: 'farmland', solid: true },
  trunk: { id: 6, key: 'trunk', solid: false },
  leaves: { id: 7, key: 'leaves', solid: false },
};

// Daftar indeks tile yang memiliki collision di tilemap foreground.
export const SOLID_TILE_IDS = Object.values(TILES)
  .filter((tile) => tile.solid)
  .map((tile) => tile.id);

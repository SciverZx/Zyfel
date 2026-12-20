// Satu tempat untuk semua angka penting. Ubah di sini, jangan hardcode di scene.

// Layar (resolusi internal, diskalakan ke jendela dengan pixelArt)
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

// Tile & ukuran entitas (piksel)
export const TILE_SIZE = 32;
export const PLAYER_W = 32;          // 1 tile lebar (frame spritesheet)
export const PLAYER_H = 64;          // 2 tile tinggi (frame spritesheet)
export const PLAYER_BODY_W = 16;     // lebar hitbox tubuh asli (tanpa tangan/syal)
export const PLAYER_BODY_H = 51;     // tinggi hitbox tubuh asli dari pengukuran player.png (baris 13..63)
export const PLAYER_BODY_OFFSET_X = 7;  // offset X saat menghadap kanan (flipX = false)
export const PLAYER_BODY_OFFSET_Y = 13; // offset Y agar kaki tepat di baris bawah frame (13 + 51 = 64)
export const CROUCH_BODY_W = 28;        // lebar terukur frame crawl (x=2..29, dibatasi maks 28)
export const CROUCH_BODY_H = 28;        // tinggi hitbox jongkok (dibatasi maks 28 agar muat lorong 1 tile)
export const CROUCH_BODY_OFFSET_X = 2;  // offset X saat menghadap kanan (flipX = false), x=2..29
export const CROUCH_BODY_OFFSET_Y = (PLAYER_BODY_OFFSET_Y + PLAYER_BODY_H) - CROUCH_BODY_H; // dasar tetap di y=64 (36 + 28 = 64)

// Debug
export const DEBUG_PHYSICS = false;  // true = tampilkan kotak hitbox fisika Arcade

// Dunia (dalam tile)
export const WORLD_TILES_W = 256;
export const WORLD_TILES_H = 128;

// Fisika & gerak (side-view)
export const GRAVITY_Y = 900;
export const PLAYER_SPEED = 140;   // px/detik
export const CRAWL_SPEED_FACTOR = 0.45; // faktor kecepatan gerak saat crawl (jongkok)
export const PLAYER_JUMP = 380;    // kecepatan lompat awal (sekitar 2,5 tile)
export const JUMP_ANIM_MIN_TIME = 0.18; // durasi minimum animasi lompat saat terhalang plafon
export const REACH_TILES = 3;      // jangkauan gali/pasang
export const CAMERA_LERP = 0.1;    // nilai lerp lama (dipertahankan untuk kompatibilitas)
export const SMOOTH_CAMERA_LERP = 1; // default 1 (tanpa lag/jitter); turunkan mis. 0.15 jika ingin halus

// Generator dunia (B3a)
export const WORLD_SEED = 1337;
export const SURFACE_ROW = 40;
export const SURFACE_HILL_AMPLITUDE = 8;

// Gua (B3b)
export const CAVE_COUNT = 14;
export const CAVE_MIN_DEPTH = 10;
export const CAVE_RADIUS_MIN = 2;
export const CAVE_RADIUS_MAX = 3;
export const CAVE_ENTRANCES = 3;
export const SPAWN_SAFE_HALF_WIDTH = 8;

// Bijih tembaga (B3c)
export const COPPER_VEIN_COUNT = 90;
export const COPPER_VEIN_SIZE_MIN = 4;
export const COPPER_VEIN_SIZE_MAX = 9;
export const COPPER_MIN_DEPTH = 12;
export const COPPER_EXPOSED_RATIO = 0.3;

// Pohon (B4)
export const TREE_TRUNK_MIN = 4;
export const TREE_TRUNK_MAX = 7;
export const TREE_MIN_SPACING = 4;
export const TREE_DENSITY = 0.12;
export const TREE_LEAF_SUPPORT_RADIUS = 2;

// Menggali (B6)
export const UNBREAKABLE_BOTTOM_ROWS = 2; // 2 baris paling bawah tidak bisa digali

// Memasang blok (B7)
export const PLACE_COOLDOWN = 0.12; // detik jeda saat menahan klik kanan

// Drop item (B8)
export const DROP_PICKUP_RADIUS = 32;  // ~1 tile
export const DROP_MAGNET_RADIUS = 80;  // ~2,5 tile
export const DROP_MAGNET_SPEED = 220;  // px/detik
export const DROP_PICKUP_DELAY = 0.4;  // detik setelah muncul
export const DROP_LIFETIME = 300;      // detik sebelum despawn
export const MAX_DROPS = 150;
export const DROP_ICON_SCALE = 0.5;    // ikon 32px tampil 16px

// Inventory (C1)
export const INVENTORY_SIZE = 36; // slot 0-8 = hotbar, 9-35 = tas utama
export const HOTBAR_SIZE = 9;
// SEMENTARA untuk uji, dirapikan di task I2 (balancing)
export const STARTING_ITEMS = [
  { itemId: 'pickaxe_wood', count: 1 },
  { itemId: 'pickaxe_copper', count: 1 },
  { itemId: 'wood', count: 30 },
  { itemId: 'copper_ore', count: 20 },
  { itemId: 'stone', count: 10 },
];

// Hotbar (C2) & Inventory panel (C3)
export const HOTBAR_SLOT_SIZE = 40;
export const HOTBAR_SLOT_GAP = 2;
export const HOTBAR_BOTTOM_MARGIN = 6;
export const INVENTORY_SLOT_SIZE = 40;
export const INVENTORY_SLOT_GAP = 2;
export const INVENTORY_PANEL_PADDING = 12;

// Panel crafting (C5)
export const CRAFT_GRID_COLS = 2;
export const CRAFT_GRID_ROWS = 4;
export const CRAFT_PANEL_GAP = 8;
export const CRAFT_FEEDBACK_TIME = 1.2;
export const CRAFT_DIM_ALPHA = 0.35;

// Item di tangan (C6b)
export const HAND_FALLBACK_ANCHOR = { x: 22, y: 38, angle: -10 };
export const SWING_IMPACT_FRAME = 12;
export const HELD_BLOCK_SCALE = 0.5;
export const HELD_TOOL_SCALE = 1.0;
export const PLACE_POKE_TIME = 0.15;
export const DEBUG_USE_ANCHOR_DRAFT = false;
export const HELD_FLOAT_AMPLITUDE_PX = 2;
export const HELD_FLOAT_PERIOD = 1.8;
export const HELD_FLOAT_ANGLE_DEG = 3;
export const HELD_FLOAT_BLEND_TIME = 0.15;

// SFX sintetis (C6c)
export const SFX_MASTER_VOLUME = 0.5;
export const SFX_MAX_VOICES = 16;
export const SFX_LAND_MIN_SPEED = 260;
export const SFX_LAND_MAX_SPEED = 650;
export const SFX_STEP_DISTANCE_PX = 28;
export const SFX_PICKUP_CHAIN_MS = 350;
export const SFX_PICKUP_MAX_STEP = 6;
export const SFX_THROTTLE_MS = {
  hit_dirt: 60,
  hit_stone: 60,
  hit_ore: 60,
  hit_wood: 60,
  step_dirt: 90,
  step_stone: 90,
  step_wood: 90,
  pickup: 30,
  swing: 120,
};

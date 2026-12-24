
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

export const TILE_SIZE = 32;
export const PLAYER_W = 32;
export const PLAYER_H = 64;
export const PLAYER_BODY_W = 16;
export const PLAYER_BODY_H = 51;
export const PLAYER_BODY_OFFSET_X = 7;
export const PLAYER_BODY_OFFSET_Y = 13;
export const CROUCH_BODY_W = 28;
export const CROUCH_BODY_H = 28;
export const CROUCH_BODY_OFFSET_X = 2;
export const CROUCH_BODY_OFFSET_Y = (PLAYER_BODY_OFFSET_Y + PLAYER_BODY_H) - CROUCH_BODY_H;

export const DEBUG_PHYSICS = false;

export const WORLD_TILES_W = 256;
export const WORLD_TILES_H = 128;

export const GRAVITY_Y = 900;
export const PLAYER_SPEED = 140;
export const PLAYER_GROUND_ACCEL = 1400;
export const PLAYER_GROUND_DECEL = 1800;
export const PLAYER_AIR_ACCEL = 900;
export const PLAYER_AIR_DECEL = 600;
export const PLAYER_CORNER_NUDGE_PX = 6;
export const CRAWL_SPEED_FACTOR = 0.45;
export const PLAYER_JUMP = 380;
export const JUMP_ANIM_MIN_TIME = 0.18;
export const FALL_SAFE_TILES = 6;
export const FALL_DAMAGE_PER_TILE = 8;
export const WALL_SLIDE_FALL_FACTOR = 0.2;
export const WALL_SLIDE_ANIM_FPS = 4;
export const WALL_SLIDE_CONTACT_X = 25;
export const WALL_SLIDE_DUST_FOOT_Y = 50;
export const WALL_SLIDE_DUST_INTERVAL_SEC = 0.12;
export const WALL_SLIDE_DUST_COUNT = 2;
export const WALL_SLIDE_SFX_INTERVAL_SEC = 0.18;
export const REACH_TILES = 3;
export const CAMERA_LERP = 0.1;
export const SMOOTH_CAMERA_LERP = 1;

export const WORLD_SEED = 1337;
export const SURFACE_ROW = 40;
export const SURFACE_HILL_AMPLITUDE = 8;
export const WALL_LAYER_TINT = 0x5c5c6b;
export const WALL_DIRT_DEPTH = 7;

export const CAVE_COUNT = 14;
export const CAVE_MIN_DEPTH = 10;
export const CAVE_RADIUS_MIN = 2;
export const CAVE_RADIUS_MAX = 3;
export const CAVE_ENTRANCES = 3;
export const SPAWN_SAFE_HALF_WIDTH = 8;

export const COPPER_VEIN_COUNT = 90;
export const COPPER_VEIN_SIZE_MIN = 4;
export const COPPER_VEIN_SIZE_MAX = 9;
export const COPPER_MIN_DEPTH = 12;
export const COPPER_EXPOSED_RATIO = 0.3;

export const TREE_TRUNK_MIN = 4;
export const TREE_TRUNK_MAX = 7;
export const TREE_MIN_SPACING = 4;
export const TREE_DENSITY = 0.12;
export const TREE_LEAF_SUPPORT_RADIUS = 2;

export const UNBREAKABLE_BOTTOM_ROWS = 2;

export const PLACE_COOLDOWN = 0.12;

export const DROP_PICKUP_RADIUS = 32;
export const DROP_MAGNET_RADIUS = 80;
export const DROP_MAGNET_SPEED = 220;
export const DROP_PICKUP_DELAY = 0.4;
export const PLAYER_DROP_PICKUP_DELAY = 1.2;
export const DROP_LIFETIME = 300;
export const MAX_DROPS = 150;
export const DROP_ICON_SCALE = 0.5;

export const INVENTORY_SIZE = 36;
export const HOTBAR_SIZE = 9;
export const STARTING_ITEMS = [
  { itemId: 'sword_copper', count: 1 },
  { itemId: 'pickaxe_copper', count: 1 },
  { itemId: 'wood', count: 30 },
  { itemId: 'copper_ore', count: 20 },
  { itemId: 'stone', count: 10 },
  { itemId: 'carrot_seed', count: 10 },
  { itemId: 'furnace', count: 1 },
  { itemId: 'coal', count: 20 },
];

export const HOTBAR_SLOT_SIZE = 40;
export const HOTBAR_SLOT_GAP = 2;
export const HOTBAR_BOTTOM_MARGIN = 6;
export const INVENTORY_SLOT_SIZE = 40;
export const INVENTORY_SLOT_GAP = 2;
export const INVENTORY_PANEL_PADDING = 12;

export const INVENTORY_CRAFT_GRID_SIZE = 2;
export const CRAFT_PANEL_GAP = 8;
export const CRAFT_ARROW_GAP = 24;
export const CRAFT_FEEDBACK_TIME = 1.2;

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
export const CROUCH_SWING_START_DEG = -45;
export const CROUCH_SWING_END_DEG = 60;
export const CROUCH_SWING_THRUST_PX = 5;
export const SWING_IMPACT_AT = 0.5;
export const SWING_INPUT_BUFFER_MS = 120;
export const CROUCH_SWING_IMPACT_AT = SWING_IMPACT_AT;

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
  wall_slide: 140,
  pickup: 30,
  swing: 120,
  slime_hop: 80,
  slime_land: 80,
  bat_flap: 120,
  bat_screech: 300,
  coin: 120,
  coin_spend: 120,
};

export const COIN_ITEM_ID = 'coin';
export const COIN_HUD_X = 8;
export const COIN_HUD_Y = 24;
export const COIN_ICON_SCALE = 0.5;
export const COIN_POP_SCALE = 1.25;
export const COIN_POP_MS = 150;
export const COIN_POPUP_MERGE_MS = 400;
export const COIN_POPUP_LIFETIME_MS = 900;
export const COIN_POPUP_RISE_PX = 18;
export const COIN_POPUP_POOL = 6;
export const COIN_SOUND_THROTTLE_MS = 120;
export const COIN_COMPACT_THRESHOLD = 1000000;

export const GRASS_SEED_CHANCE = 0.12;
export const PUMPKIN_SEED_CAVE_CHANCE = 0.04;
export const SEED_CAVE_MIN_DEPTH = 8;
export const CROP_REMOVE_TIME = 0.25;
export const CROP_HARVEST_TIME = 0.15;
export const CROP_GROW_SPEED = 1;
export const GAME_CLOCK_MAX_STEP_MS = 250;
export const CROP_CHECK_INTERVAL_MS = 500;
export const DEBUG_TIME_SKIP_SEC = 30;
export const CROP_SINK_PX = 0;

export const PLAYER_MAX_HP = 100;
export const PLAYER_DEFENSE = 0;
export const PLAYER_INVULN_MS = 800;
export const PLAYER_KNOCKBACK_X = 160;
export const PLAYER_KNOCKBACK_Y = 180;
export const HURT_CONTROL_LOCK_MS = 150;
export const PLAYER_HURT_ANIM_MS = 250;
export const PLAYER_HURT_TINT_MS = 120;
export const PLAYER_BLINK_PERIOD_MS = 80;
export const PLAYER_REGEN_DELAY_MS = 6000;
export const PLAYER_REGEN_PER_SEC = 2;
export const DEATH_COIN_LOSS_RATE = 0.2;
export const GAMEOVER_DELAY_MS = 1200;
export const GAMEOVER_INPUT_DELAY_MS = 600;
export const RESPAWN_INVULN_MS = 2000;
export const RESPAWN_CLEAR_RADIUS_PX = 480;
export const HAND_DAMAGE = 1;
export const HAND_REACH_PX = 24;
export const HAND_HIT_HEIGHT_PX = 40;
export const HAND_KNOCKBACK = 70;
export const HP_BAR_COLORS = {
  border: 0x1a1410,
  bg: 0x3a3a50,
  high: 0x4a9a3a,
  mid: 0xf8d040,
  low: 0xd84838,
};

export const ENEMY_HIT_INVULN_MS = 250;
export const ENEMY_KNOCKBACK_Y = 120;
export const ENEMY_FLASH_MS = 120;
export const ENEMY_DEATH_FADE_MS = 250;
export const MAX_ENEMIES = 40;
export const DAMAGE_TEXT_MAX = 12;
export const DAMAGE_TEXT_LIFETIME_MS = 700;
export const DAMAGE_TEXT_RISE_PX = 22;
export const DUMMY_HP = 60;
export const DUMMY_SPAWN_OFFSET_PX = 64;

export const SLIME_HP = 20;
export const SLIME_CONTACT_DAMAGE = 8;
export const SLIME_BODY_W = 27;
export const SLIME_BODY_H = 17;
export const SLIME_BODY_OFFSET_X = 2;
export const SLIME_BODY_OFFSET_Y = 15;
export const SLIME_AGGRO_RANGE_PX = 224;
export const SLIME_AGGRO_Y_PX = 160;
export const SLIME_HOP_VX = 90;
export const SLIME_HOP_VY = 280;
export const SLIME_HOP_VY_BIG = 340;
export const SLIME_WANDER_VX = 40;
export const SLIME_WANDER_VY = 220;
export const SLIME_WANDER_CHANCE = 0.4;
export const SLIME_WAIT_AGGRO_MIN = 0.5;
export const SLIME_WAIT_AGGRO_MAX = 0.9;
export const SLIME_WAIT_IDLE_MIN = 1.2;
export const SLIME_WAIT_IDLE_MAX = 2.4;
export const SLIME_LAND_TIME = 0.15;
export const SLIME_STAGGER_MS = 250;
export const SLIME_GROUND_DRAG = 700;
export const SFX_ENEMY_HEAR_RANGE_PX = 400;

export const BAT_HP = 12;
export const BAT_CONTACT_DAMAGE = 6;
export const BAT_BODY_W = 8;
export const BAT_BODY_H = 13;
export const BAT_BODY_OFFSET_X = 12;
export const BAT_BODY_OFFSET_Y = 9;
export const BAT_AGGRO_RANGE_PX = 192;
export const BAT_LOSE_RANGE_PX = 320;
export const BAT_CHASE_SPEED = 110;
export const BAT_RETREAT_SPEED = 130;
export const BAT_ACCEL = 600;
export const BAT_AIR_DRAG = 400;
export const BAT_RETREAT_SEC = 1.0;
export const BAT_WOBBLE_AMP = 60;
export const BAT_WOBBLE_FREQ = 4.0;
export const BAT_IDLE_DRIFT = 14;
export const BAT_IDLE_BOB = 12;
export const BAT_STAGGER_MS = 200;
export const BAT_FLAP_FPS = 10;
export const BAT_FLAP_SOUND_INTERVAL_MS = 380;
export const BAT_SOUND_RANGE_PX = 400;

export const SPAWNER_ENABLED = true;
export const SPAWN_CHECK_INTERVAL_MS = 2000;
export const SPAWN_GRACE_MS = 8000;
export const SPAWN_RESPAWN_GRACE_MS = 3000;
export const DESPAWN_CHECK_INTERVAL_MS = 1000;
export const SPAWN_ATTEMPTS = 8;
export const SPAWN_CHANCE = 0.6;
export const SPAWN_MIN_DIST_PX = 360;
export const SPAWN_MAX_DIST_PX = 640;
export const SPAWN_VIEW_MARGIN_PX = 48;
export const SPAWN_CAP_RADIUS_PX = 1000;
export const DESPAWN_DIST_PX = 1100;
export const SPAWN_NO_ENEMY_RADIUS_TILES = 12;
export const SURFACE_ZONE_MAX_DEPTH_TILES = 10;
export const CAVE_ZONE_MIN_DEPTH_TILES = 8;
export const BAT_SPAWN_MIN_DEPTH_TILES = 10;
export const BAT_OPEN_RADIUS_TILES = 1;
export const SPAWN_DROP_TOSS_VX = 60;
export const SPAWN_DROP_TOSS_VY = 160;

export const MERCHANT_OFFSET_TILES_X = 3;
export const MERCHANT_WIDTH = 32;
export const MERCHANT_HEIGHT = 64;

export const MARKET_MIN_MULT = 0.6;
export const MARKET_MAX_MULT = 1.4;
export const MARKET_BASE_MULT = 1.0;
export const MARKET_SELL_IMPACT = 0.03;
export const MARKET_RECOVERY_PER_MIN = 0.01;
export const MARKET_SPREAD = 0.3;
export const ZYFEL_CORE_ITEM_ID = 'zyfel_core';
export const ZYFEL_CORE_PRICE = 3000;
export const MERCHANT_BODY_W = 24;
export const MERCHANT_BODY_H = 56;
export const MERCHANT_BODY_OFFSET_X = 4;
export const MERCHANT_BODY_OFFSET_Y = 8;
export const MERCHANT_INTERACT_RANGE_PX = 64;

export const AUTOSAVE_INTERVAL_MS = 60000;
export const AUTOSAVE_DEBOUNCE_MS = 4000;

export const DUST_POOL_SIZE = 48;
export const DUST_HIT_COUNT = 4;
export const DUST_BREAK_COUNT = 10;
export const DUST_SIZE_PX = 3;
export const DUST_GRAVITY_Y = 480;
export const DUST_LIFETIME_SEC = 0.45;
export const DUST_SPEED_X_MIN = 25;
export const DUST_SPEED_X_MAX = 90;
export const DUST_SPEED_Y_MIN = 60;
export const DUST_SPEED_Y_MAX = 150;
export const DUST_COLORS = {
  dirt: [0x7a4a2a, 0xb07840, 0x4a2e1c],
  stone: [0x6a6a80, 0xa8a8b8, 0x3a3a50],
  ore: [0xf08838, 0x6a6a80, 0xf8d040],
  wood: [0x7a4a2a, 0xb07840, 0x2e5c2a],
};

export const LEAF_MOVE_FACTOR = 0.75;
export const LEAF_JUMP_FACTOR = 0.85;
export const LEAF_FALL_FACTOR = 0.6;
export const LEAF_BASE_MAX_FALL_SPEED = 450;
export const LEAF_NEAR_ALPHA = 0.45;
export const LEAF_ALPHA_SPEED = 8;
export const LEAF_RUSTLE_ANGLE_DEG = 5;
export const LEAF_RUSTLE_SHIFT_PX = 2;
export const LEAF_RUSTLE_DECAY = 5;
export const LEAF_RUSTLE_FREQ = 24;

export const TREE_FALL_DURATION_MS = 420;
export const TREE_FALL_ANGLE_DEG = 68;
export const TREE_FELL_SHAKE_MS = 140;
export const TREE_FELL_SHAKE_INTENSITY = 0.004;
export const TREE_WOOD_CHIPS_PER_TILE = 5;
export const TREE_LEAF_PARTICLES_PER_TILE = 4;
export const TREE_LEAF_PARTICLE_COLORS = [0x2e5c2a, 0x4a9a3a, 0xa0d848];
export const LEAF_PARTICLE_POOL_SIZE = 48;
export const LEAF_PARTICLE_W = 4;
export const LEAF_PARTICLE_H = 3;
export const LEAF_PARTICLE_LIFETIME_SEC = 1.1;
export const LEAF_PARTICLE_GRAVITY_Y = 75;
export const LEAF_PARTICLE_MAX_FALL_VY = 55;
export const LEAF_PARTICLE_SWAY_AMP = 28;
export const LEAF_PARTICLE_SWAY_FREQ = 7;

export const MAP_EXPLORE_RADIUS_TILES = 12;
export const MINIMAP_WIDTH_PX = 104;
export const MINIMAP_HEIGHT_PX = 68;
export const MINIMAP_MARGIN_X = 8;
export const MINIMAP_MARGIN_Y = 8;
export const MINIMAP_VIEW_TILES_W = 52;
export const MINIMAP_VIEW_TILES_H = 34;
export const MAP_PANEL_MARGIN_X = 48;
export const MAP_PANEL_MARGIN_Y = 36;
export const MAP_DEFAULT_ZOOM = 2;
export const MAP_MIN_ZOOM = 1;
export const MAP_MAX_ZOOM = 8;
export const MAP_ZOOM_STEP = 1.25;
export const MAP_COLORS = {
  fog: '#1a1410',
  sky: '#58a8e8',
  caveAir: '#3a3a50',
  dirt: '#7a4a2a',
  grass: '#4a9a3a',
  stone: '#6a6a80',
  copperOre: '#f08838',
  woodBlock: '#b07840',
  farmland: '#d8b070',
  trunk: '#b07840',
  leaves: '#2e5c2a',
  workbench: '#f08838',
  furnace: '#d84838',
  torch: '#f8d040',
  coalOre: '#1a1410',
  tinOre: '#d8b070',
  ironOre: '#a8a8b8',
  sulfurOre: '#f8d040',
  quartzOre: '#f4f0e0',
  silverOre: '#a8a8b8',
  goldOre: '#f8d040',
  lapisOre: '#58a8e8',
  rubyOre: '#d84838',
  diamondOre: '#58a8e8',
  titaniumOre: '#f4f0e0',
  redLantern: '#d84838',
  player: '#f4f0e0',
  merchant: '#f8d040',
  border: '#a8a8b8',
  borderDark: '#1a1410',
};

export const COAL_VEIN_COUNT = 110;
export const COAL_VEIN_SIZE_MIN = 5;
export const COAL_VEIN_SIZE_MAX = 10;
export const COAL_MIN_DEPTH = 10;
export const COAL_MAX_DEPTH = 30;
export const COAL_EXPOSED_RATIO = 0.4;

export const TIN_VEIN_COUNT = 70;
export const TIN_VEIN_SIZE_MIN = 4;
export const TIN_VEIN_SIZE_MAX = 8;
export const TIN_MIN_DEPTH = 14;
export const TIN_MAX_DEPTH = 34;
export const TIN_EXPOSED_RATIO = 0.3;

export const IRON_VEIN_COUNT = 60;
export const IRON_VEIN_SIZE_MIN = 4;
export const IRON_VEIN_SIZE_MAX = 8;
export const IRON_MIN_DEPTH = 26;
export const IRON_MAX_DEPTH = 50;
export const IRON_EXPOSED_RATIO = 0.25;

export const SULFUR_VEIN_COUNT = 48;
export const SULFUR_VEIN_SIZE_MIN = 3;
export const SULFUR_VEIN_SIZE_MAX = 7;
export const SULFUR_MIN_DEPTH = 28;
export const SULFUR_MAX_DEPTH = 52;
export const SULFUR_EXPOSED_RATIO = 0.25;

export const QUARTZ_VEIN_COUNT = 42;
export const QUARTZ_VEIN_SIZE_MIN = 3;
export const QUARTZ_VEIN_SIZE_MAX = 6;
export const QUARTZ_MIN_DEPTH = 30;
export const QUARTZ_MAX_DEPTH = 54;
export const QUARTZ_EXPOSED_RATIO = 0.3;

export const SILVER_VEIN_COUNT = 34;
export const SILVER_VEIN_SIZE_MIN = 3;
export const SILVER_VEIN_SIZE_MAX = 6;
export const SILVER_MIN_DEPTH = 44;
export const SILVER_MAX_DEPTH = 66;
export const SILVER_EXPOSED_RATIO = 0.2;

export const GOLD_VEIN_COUNT = 30;
export const GOLD_VEIN_SIZE_MIN = 3;
export const GOLD_VEIN_SIZE_MAX = 6;
export const GOLD_MIN_DEPTH = 46;
export const GOLD_MAX_DEPTH = 68;
export const GOLD_EXPOSED_RATIO = 0.2;

export const LAPIS_VEIN_COUNT = 26;
export const LAPIS_VEIN_SIZE_MIN = 2;
export const LAPIS_VEIN_SIZE_MAX = 5;
export const LAPIS_MIN_DEPTH = 48;
export const LAPIS_MAX_DEPTH = 70;
export const LAPIS_EXPOSED_RATIO = 0.25;

export const RUBY_VEIN_COUNT = 18;
export const RUBY_VEIN_SIZE_MIN = 2;
export const RUBY_VEIN_SIZE_MAX = 4;
export const RUBY_MIN_DEPTH = 60;
export const RUBY_MAX_DEPTH = 76;
export const RUBY_EXPOSED_RATIO = 0.15;

export const DIAMOND_VEIN_COUNT = 14;
export const DIAMOND_VEIN_SIZE_MIN = 1;
export const DIAMOND_VEIN_SIZE_MAX = 3;
export const DIAMOND_MIN_DEPTH = 62;
export const DIAMOND_MAX_DEPTH = 78;
export const DIAMOND_EXPOSED_RATIO = 0.15;

export const TITANIUM_VEIN_COUNT = 10;
export const TITANIUM_VEIN_SIZE_MIN = 2;
export const TITANIUM_VEIN_SIZE_MAX = 3;
export const TITANIUM_MIN_DEPTH = 70;
export const TITANIUM_MAX_DEPTH = 84;
export const TITANIUM_EXPOSED_RATIO = 0.1;

export const LIGHT_MAX = 15;
export const LIGHT_PLAYER_LEVEL = 6;
export const LIGHT_TORCH_LEVEL = 14;
export const LIGHT_RED_LANTERN_LEVEL = 15;
export const LIGHT_FURNACE_LIT_LEVEL = 12;
export const LIGHT_PORTAL_LEVEL = 13;
export const LIGHT_AIR_DECAY = 2;
export const LIGHT_SOLID_DECAY = 4;
export const LIGHT_SKY_SOLID_DECAY = 3;
export const LIGHT_SURFACE_SUN = 15;
export const LIGHT_ENTITY_VISIBLE_MIN = 2;
export const LIGHT_COMPUTE_PAD_TILES = 16;
export const MAP_DIM_FACTOR = 0.38;

// Pengaturan gradasi lightmap & kecerahan malam (bisa diubah sesuai selera)
export const LIGHTMAP_CELL_PX = 2;
export const LIGHT_DITHER_LEVELS = 8;
export const LIGHT_NIGHT_SURFACE_BRIGHTNESS = 0.56; // Kecerahan permukaan malam (0.50 - 0.60 dari siang)
export const LIGHT_MOON_TINT_RGB = [14, 28, 72];     // Rona kebiruan bayangan malam di permukaan
export const LIGHT_CAVE_DARK_RGB = [4, 6, 14];       // Warna gelap pekat di gua dalam
export const LIGHT_PLAYER_RADIUS_PX = 84;
export const LIGHT_PLAYER_GLOW_INTENSITY = 0.22;
export const LIGHT_PLAYER_GLOW_RGB = [255, 240, 210];
export const LIGHT_FURNACE_RADIUS_PX = 152;
export const LIGHT_FURNACE_GLOW_INTENSITY = 0.30;
export const LIGHT_FURNACE_GLOW_RGB = [255, 144, 48];
export const LIGHT_PORTAL_RADIUS_PX = 160;
export const LIGHT_PORTAL_GLOW_INTENSITY = 0.22;
export const LIGHT_PORTAL_GLOW_RGB = [180, 224, 255];
export const LIGHT_TORCH_RADIUS_PX = 160;
export const LIGHT_TORCH_GLOW_INTENSITY = 0.26;
export const LIGHT_TORCH_GLOW_RGB = [255, 198, 96];
export const LIGHT_RED_LANTERN_RADIUS_PX = 192;
export const LIGHT_RED_LANTERN_GLOW_INTENSITY = 0.28;
export const LIGHT_RED_LANTERN_GLOW_RGB = [255, 96, 84];

export const HEAVEN_PORTAL_WIDTH_TILES = 2;
export const HEAVEN_PORTAL_HEIGHT_TILES = 3;
export const HEAVEN_PORTAL_WIDTH_PX = HEAVEN_PORTAL_WIDTH_TILES * TILE_SIZE;
export const HEAVEN_PORTAL_HEIGHT_PX = HEAVEN_PORTAL_HEIGHT_TILES * TILE_SIZE;
export const HEAVEN_PORTAL_SPAWN_OFFSET_TILES = 3;
export const HEAVEN_PORTAL_SEARCH_RADIUS_X = 8;
export const HEAVEN_PORTAL_SEARCH_RADIUS_Y = 8;
export const HEAVEN_PORTAL_SPAWN_DURATION_SEC = 1.5;
export const HEAVEN_PORTAL_DISPERSE_DURATION_SEC = 0.45;
export const HEAVEN_PORTAL_IDLE_FPS = 6;
export const HEAVEN_PORTAL_ACTIVE_FPS = 12;
export const HEAVEN_PORTAL_ACTIVE_RANGE_PX = 140;
export const HEAVEN_PORTAL_INTERACT_RANGE_PX = 58;
export const HEAVEN_PORTAL_AUDIO_RANGE_PX = 340;
export const HEAVEN_PORTAL_PARTICLE_POOL_SIZE = 44;
export const HEAVEN_PORTAL_ENTER_PULL_SEC = 0.55;
export const HEAVEN_PORTAL_ENTER_FLASH_SEC = 0.35;
export const HEAVEN_PORTAL_ENTER_FADE_IN_SEC = 0.45;
export const HEAVEN_WORLD_TILES_W = 24;
export const HEAVEN_WORLD_TILES_H = 12;
export const HEAVEN_FLOOR_ROW = 9;
export const HEAVEN_SKY_COLOR = '#9ed8ff';
export const OVERWORLD_SKY_COLOR = '#1a1c2c';

export const DAY_CYCLE_DURATION_SEC = 720;
export const DAY_START_HOUR = 7;
export const DAY_SUN_MIN_LIGHT = Math.round(LIGHT_SURFACE_SUN * LIGHT_NIGHT_SURFACE_BRIGHTNESS);
export const SKY_STAR_COUNT = 52;
export const SKY_CLOUD_COUNT = 6;
export const SKY_COMET_POOL_SIZE = 2;
export const SKY_COMET_TRAIL_POOL_SIZE = 28;
export const SKY_COMET_MIN_INTERVAL_SEC = 4.0;
export const SKY_COMET_MAX_INTERVAL_SEC = 8.5;

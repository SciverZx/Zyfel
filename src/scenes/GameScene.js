import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT,
  TILE_SIZE,
  WORLD_TILES_W, WORLD_TILES_H,
  WORLD_SEED,
  AUTOSAVE_INTERVAL_MS,
  AUTOSAVE_DEBOUNCE_MS,
  WALL_LAYER_TINT,
  TREE_LEAF_SUPPORT_RADIUS,
  DUST_POOL_SIZE,
  DUST_HIT_COUNT,
  DUST_BREAK_COUNT,
  DUST_SIZE_PX,
  DUST_GRAVITY_Y,
  DUST_LIFETIME_SEC,
  DUST_SPEED_X_MIN,
  DUST_SPEED_X_MAX,
  DUST_SPEED_Y_MIN,
  DUST_SPEED_Y_MAX,
  DUST_COLORS,
  LEAF_MOVE_FACTOR,
  LEAF_JUMP_FACTOR,
  LEAF_FALL_FACTOR,
  LEAF_BASE_MAX_FALL_SPEED,
  LEAF_NEAR_ALPHA,
  LEAF_ALPHA_SPEED,
  LEAF_RUSTLE_ANGLE_DEG,
  LEAF_RUSTLE_SHIFT_PX,
  LEAF_RUSTLE_DECAY,
  LEAF_RUSTLE_FREQ,
  PLAYER_SPEED,
  PLAYER_GROUND_ACCEL,
  PLAYER_GROUND_DECEL,
  PLAYER_AIR_ACCEL,
  PLAYER_AIR_DECEL,
  PLAYER_CORNER_NUDGE_PX,
  CRAWL_SPEED_FACTOR, PLAYER_JUMP, PLAYER_W, PLAYER_H,
  PLAYER_BODY_W, PLAYER_BODY_H, PLAYER_BODY_OFFSET_X, PLAYER_BODY_OFFSET_Y,
  CROUCH_BODY_W, CROUCH_BODY_H, CROUCH_BODY_OFFSET_X, CROUCH_BODY_OFFSET_Y,
  DEBUG_PHYSICS,
  JUMP_ANIM_MIN_TIME,
  FALL_SAFE_TILES,
  FALL_DAMAGE_PER_TILE,
  WALL_SLIDE_FALL_FACTOR,
  WALL_SLIDE_ANIM_FPS,
  WALL_SLIDE_CONTACT_X,
  WALL_SLIDE_DUST_FOOT_Y,
  WALL_SLIDE_DUST_INTERVAL_SEC,
  WALL_SLIDE_DUST_COUNT,
  WALL_SLIDE_SFX_INTERVAL_SEC,
  GRAVITY_Y, SMOOTH_CAMERA_LERP,
  REACH_TILES,
  PLACE_COOLDOWN,
  DROP_PICKUP_RADIUS,
  DROP_MAGNET_RADIUS,
  DROP_MAGNET_SPEED,
  DROP_PICKUP_DELAY,
  DROP_LIFETIME,
  MAX_DROPS,
  DROP_ICON_SCALE,
  INVENTORY_SIZE,
  HOTBAR_SIZE,
  STARTING_ITEMS,
  HAND_FALLBACK_ANCHOR,
  SWING_IMPACT_AT,
  SWING_INPUT_BUFFER_MS,
  HELD_BLOCK_SCALE,
  HELD_TOOL_SCALE,
  PLACE_POKE_TIME,
  DEBUG_USE_ANCHOR_DRAFT,
  HELD_FLOAT_AMPLITUDE_PX,
  HELD_FLOAT_PERIOD,
  HELD_FLOAT_ANGLE_DEG,
  HELD_FLOAT_BLEND_TIME,
  CROUCH_SWING_START_DEG,
  CROUCH_SWING_END_DEG,
  CROUCH_SWING_THRUST_PX,
  SFX_STEP_DISTANCE_PX,
  SFX_PICKUP_CHAIN_MS,
  SFX_PICKUP_MAX_STEP,
  CROP_REMOVE_TIME,
  CROP_HARVEST_TIME,
  CROP_GROW_SPEED,
  GAME_CLOCK_MAX_STEP_MS,
  CROP_CHECK_INTERVAL_MS,
  DEBUG_TIME_SKIP_SEC,
  CROP_SINK_PX,
  PLAYER_MAX_HP,
  PLAYER_DEFENSE,
  PLAYER_INVULN_MS,
  PLAYER_KNOCKBACK_X,
  PLAYER_KNOCKBACK_Y,
  HURT_CONTROL_LOCK_MS,
  PLAYER_HURT_ANIM_MS,
  PLAYER_HURT_TINT_MS,
  PLAYER_BLINK_PERIOD_MS,
  PLAYER_REGEN_DELAY_MS,
  PLAYER_REGEN_PER_SEC,
  COIN_ITEM_ID,
  COIN_SOUND_THROTTLE_MS,
  DEATH_COIN_LOSS_RATE,
  GAMEOVER_DELAY_MS,
  RESPAWN_INVULN_MS,
  RESPAWN_CLEAR_RADIUS_PX,
  HAND_DAMAGE,
  HAND_REACH_PX,
  HAND_HIT_HEIGHT_PX,
  HAND_KNOCKBACK,
  ENEMY_KNOCKBACK_Y,
  MAX_ENEMIES,
  DAMAGE_TEXT_MAX,
  DAMAGE_TEXT_LIFETIME_MS,
  DAMAGE_TEXT_RISE_PX,
  DUMMY_SPAWN_OFFSET_PX,
  SFX_ENEMY_HEAR_RANGE_PX,
  BAT_SOUND_RANGE_PX,
  SPAWNER_ENABLED,
  SPAWN_CHECK_INTERVAL_MS,
  SPAWN_GRACE_MS,
  SPAWN_RESPAWN_GRACE_MS,
  DESPAWN_CHECK_INTERVAL_MS,
  SPAWN_ATTEMPTS,
  SPAWN_CHANCE,
  SPAWN_MIN_DIST_PX,
  SPAWN_MAX_DIST_PX,
  SPAWN_VIEW_MARGIN_PX,
  SPAWN_CAP_RADIUS_PX,
  DESPAWN_DIST_PX,
  SPAWN_NO_ENEMY_RADIUS_TILES,
  SURFACE_ZONE_MAX_DEPTH_TILES,
  CAVE_ZONE_MIN_DEPTH_TILES,
  BAT_SPAWN_MIN_DEPTH_TILES,
  BAT_OPEN_RADIUS_TILES,
  SPAWN_DROP_TOSS_VX,
  SPAWN_DROP_TOSS_VY,
  MERCHANT_OFFSET_TILES_X,
  MERCHANT_HEIGHT,
  MERCHANT_BODY_H,
  MERCHANT_BODY_OFFSET_Y,
  MERCHANT_INTERACT_RANGE_PX,
  TREE_FALL_DURATION_MS,
  TREE_FALL_ANGLE_DEG,
  TREE_FELL_SHAKE_MS,
  TREE_FELL_SHAKE_INTENSITY,
  TREE_WOOD_CHIPS_PER_TILE,
  TREE_LEAF_PARTICLES_PER_TILE,
  TREE_LEAF_PARTICLE_COLORS,
  LEAF_PARTICLE_POOL_SIZE,
  LEAF_PARTICLE_W,
  LEAF_PARTICLE_H,
  LEAF_PARTICLE_LIFETIME_SEC,
  LEAF_PARTICLE_GRAVITY_Y,
  LEAF_PARTICLE_MAX_FALL_VY,
  LEAF_PARTICLE_SWAY_AMP,
  LEAF_PARTICLE_SWAY_FREQ,
  MINIMAP_MARGIN_Y,
  MINIMAP_HEIGHT_PX,
  LIGHT_COMPUTE_PAD_TILES,
  LIGHT_ENTITY_VISIBLE_MIN,
  LIGHT_PLAYER_LEVEL,
  LIGHT_TORCH_LEVEL,
  LIGHT_RED_LANTERN_LEVEL,
  LIGHT_FURNACE_LIT_LEVEL,
  LIGHT_PORTAL_LEVEL,
  LIGHT_PLAYER_RADIUS_PX,
  LIGHT_PLAYER_GLOW_INTENSITY,
  LIGHT_PLAYER_GLOW_RGB,
  LIGHT_FURNACE_RADIUS_PX,
  LIGHT_FURNACE_GLOW_INTENSITY,
  LIGHT_FURNACE_GLOW_RGB,
  LIGHT_PORTAL_RADIUS_PX,
  LIGHT_PORTAL_GLOW_INTENSITY,
  LIGHT_PORTAL_GLOW_RGB,
  LIGHT_TORCH_RADIUS_PX,
  LIGHT_TORCH_GLOW_INTENSITY,
  LIGHT_TORCH_GLOW_RGB,
  LIGHT_RED_LANTERN_RADIUS_PX,
  LIGHT_RED_LANTERN_GLOW_INTENSITY,
  LIGHT_RED_LANTERN_GLOW_RGB,
  HEAVEN_PORTAL_ENTER_PULL_SEC,
  HEAVEN_PORTAL_ENTER_FLASH_SEC,
  HEAVEN_PORTAL_ENTER_FADE_IN_SEC,
  HEAVEN_WORLD_TILES_W,
  HEAVEN_WORLD_TILES_H,
  HEAVEN_FLOOR_ROW,
  HEAVEN_SKY_COLOR,
  OVERWORLD_SKY_COLOR,
} from '../config.js';
import {
  createLightGrid,
  computeLightGrid,
  getLightLevel,
  getFurnaceLitSignature,
  isPositionLit,
} from '../logic/lighting.js';
import LightMapRenderer from '../graphics/LightMapRenderer.js';
import { createSfx } from '../audio/sfx.js';
import {
  getTileMaterial,
  getHitSoundName,
  getBreakSoundName,
  getStepSoundName,
  pickPitch,
  getStepInterval,
  stepAccumulator,
  getLandVolume,
  getPickupPitchStep,
  getDistanceVolume,
} from '../logic/sfxLogic.js';
import {
  generateWorld,
  generateWallGrid,
  getSurfaceRows,
  findSurfaceRow,
  TILE_AIR,
} from '../logic/worldgen.js';
import { stepHorizontalVelocity, computeCeilingCornerNudge } from '../logic/movement.js';
import {
  furnaceKey,
  createFurnaceState,
  stepAllFurnaces,
  extractFurnaceContents,
} from '../logic/furnace.js';
import { TILES, SOLID_TILE_IDS, TILE_BY_ID } from '../data/tiles.js';
import { TOOLS, getToolByItemId } from '../data/tools.js';
import { ITEMS } from '../data/items.js';
import { CROPS } from '../data/crops.js';
import { ENEMIES } from '../data/enemies.js';
import Enemy from '../entities/Enemy.js';
import Slime from '../entities/Slime.js';
import CaveBat from '../entities/CaveBat.js';
import Merchant from '../entities/Merchant.js';
import HeavenPortal from '../entities/HeavenPortal.js';
import { findPortalSpawnSpot, computePortalProximity } from '../logic/heavenPortal.js';
import { ensureHeavenPortalTextures } from '../graphics/heavenPortalSprites.js';
import SkyRenderer from '../graphics/SkyRenderer.js';
import { getDayTimeInfo, getClockMsForHour, lerpColorInt } from '../logic/dayNight.js';
import handAnchorsDefault from '../data/handAnchors.json';
import { GRID_RECIPES } from '../data/gridRecipes.js';
import { validateGridRecipes } from '../logic/craftingGrid.js';
import {
  getTileAtPoint,
  isInReach,
  canMine,
  createMiningState,
  resetMiningState,
  advanceMining,
} from '../logic/mining.js';
import { canPlace, rectsOverlap } from '../logic/building.js';
import { canStand, nextStance, getMoveSpeed, canJump } from '../logic/crouch.js';
import { createFallState, resetFallState } from '../logic/fallDamage.js';
import {
  createWallSlideState,
  resetWallSlideState,
  stepWallSlide,
  getWallSlideSpriteCenterX,
  getWallSlideDustPoint,
} from '../logic/wallSlide.js';
import {
  getFellResult,
  getFellDirection,
  buildTreeTrunkLayout,
  getTrunkBaseVariant,
  getTrunkBaseFrame,
} from '../logic/trees.js';
import {
  isBodyInLeaves,
  getLeafMovementFactors,
  shouldTriggerLeafRustle,
  getLeafTargetAlpha,
  buildTreeCanopyLayout,
} from '../logic/leaves.js';
import { getTillResult, getTillTarget } from '../logic/tilling.js';
import {
  cellKey,
  createCropState,
  getCropAt,
  plantCrop,
  removeCrop,
  getPlantTarget,
  clampClockStep,
  getCropStage,
  isCropMature,
  getRemainingSec,
  diffCropStages,
  canHarvest,
  getHarvestDrops,
  getCropAction,
  getCropActionTime,
} from '../logic/farming.js';
import {
  createHealth,
  isDead,
  calculateDamage,
  applyDamage,
  heal,
  stepRegen,
  getKnockback,
  isBlinkVisible,
} from '../logic/combat.js';
import {
  getAimDirection,
  getAttackHitbox,
  createSwingHitTracker,
  startSwing,
  markHit,
  selectHits,
  getEnemyKnockback,
  formatDamageText,
  getAttackProfile,
} from '../logic/meleeCombat.js';
import {
  DEFAULT_SWING_TIME,
  getEffectiveSwingTime,
  shouldSwing,
  getAnchor,
  getHeldTransform,
  validateAnchors,
  getFloatOffset,
  isFloatIdle,
  stepFloatWeight,
  shouldShowHeld,
  getCrouchSwingTransform,
  createSwingState,
  stepSwingState,
  didCrossImpact,
} from '../logic/heldItem.js';
import {
  getDropForTile,
  getBonusDrops,
  getEnemyDrops,
  validateDropTable,
  isInRange,
  getMagnetVelocity,
  shouldDespawn,
} from '../logic/drops.js';
import {
  shouldCheckSpawn,
  shouldDespawn as shouldEnemyDespawn,
  isOutsideView,
  pickSpawnCandidate,
} from '../logic/spawner.js';
import {
  applyDeathPenalty,
  getEnemiesToClear,
  formatKilledBy,
  formatCoinLoss,
} from '../logic/death.js';
import {
  getCoinCount,
  earnCoins as earnCoinsLogic,
  spendCoins as spendCoinsLogic,
  diffCoins,
} from '../logic/coins.js';
import {
  createInventory,
  addItem,
  canAddItem,
  countItem,
  removeFromSlot,
} from '../logic/inventory.js';
import { isConsumable, applyConsumable } from '../logic/consumables.js';
import { createThrownBomb, isBombReady, resolveBombExplosion } from '../logic/miningBomb.js';
import { applyFertilizer } from '../logic/fertilizer.js';
import { getRegenConfig } from '../logic/accessories.js';
import {
  createEquipment,
  getTotalDefense,
  getEquippedItemIds,
  getArmorSetForSlot,
  serializeEquipment,
  deserializeEquipment,
} from '../logic/equipment.js';
import {
  serializeGameState,
  deserializeGameState,
  saveToStorage,
  loadFromStorage,
  shouldAutosave,
} from '../logic/saveGame.js';
import { canFireGrapple, findGrappleTarget, getGrapplePullVelocity } from '../logic/grapplingHook.js';
import {
  cycleSlot,
  slotFromKeyNumber,
  getHotbarLayout,
  hitTestHotbar,
} from '../logic/hotbar.js';
import { hitTestInventoryAndCrafting } from '../logic/craftingGridUi.js';
import {
  findMerchantSpawnPos,
  isPlayerNearMerchant,
  canInteractWithMerchant,
  getMerchantAvoidRects,
} from '../logic/merchant.js';
import { createMarketState } from '../logic/market.js';

export default class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    const worldW = WORLD_TILES_W * TILE_SIZE;
    const worldH = WORLD_TILES_H * TILE_SIZE;
    this.physics.world.gravity.y = GRAVITY_Y;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    this.input.mouse.disableContextMenu();

    this.worldData = generateWorld(WORLD_SEED, WORLD_TILES_W, WORLD_TILES_H);
    this.surfaceRows = getSurfaceRows(WORLD_SEED, WORLD_TILES_W, WORLD_TILES_H);
    this.wallData = generateWallGrid(this.worldData, this.surfaceRows);
    this.wallMap = this.make.tilemap({
      data: this.wallData,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const wallTileset = this.wallMap.addTilesetImage('tileset', 'tileset', TILE_SIZE, TILE_SIZE, 0, 0);
    this.wallLayer = this.wallMap.createLayer(0, wallTileset, 0, 0);
    this.wallLayer.setDepth(-1);
    if (typeof this.wallLayer.setTint === 'function') {
      this.wallLayer.setTint(WALL_LAYER_TINT);
    }

    this.map = this.make.tilemap({
      data: this.worldData,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const tileset = this.map.addTilesetImage('tileset', 'tileset', TILE_SIZE, TILE_SIZE, 0, 0);
    this.groundLayer = this.map.createLayer(0, tileset, 0, 0);
    this.groundLayer.setCollision(SOLID_TILE_IDS);
    this.groundLayer.setDepth(0);

    this.cropState = createCropState();
    this.cropSprites = new Map();
    this.cropRemoveState = { col: -1, row: -1, progress: 0 };
    this.gameClockMs = 0;
    this.cropCheckAccMs = 0;
    this.cropPreviousStages = {};
    this.lastCropHoverText = '';

    const spawnCol = Math.floor(WORLD_TILES_W / 2);
    const surfaceRow = findSurfaceRow(this.worldData, spawnCol);
    const spawnX = spawnCol * TILE_SIZE + TILE_SIZE / 2;
    const spawnY = surfaceRow * TILE_SIZE - (PLAYER_BODY_OFFSET_Y + PLAYER_BODY_H - PLAYER_H / 2);

    this.spawnSafeCol = spawnCol;
    this.spawnPoint = { x: spawnX, y: spawnY };
    this.playerHealth = createHealth(PLAYER_MAX_HP);
    this.hurtControlLockUntilMs = 0;
    this.hurtAnimUntilMs = 0;
    this.hurtTintUntilMs = 0;
    this.isDeadFlow = false;
    this.gameOverAtMs = null;
    this.lastDamageSource = null;
    this.fallState = createFallState();
    this.wallSlideState = createWallSlideState();
    this.wallSlideDustTimer = 0;
    this.wallSlideSfxTimer = 0;

    this.player = this.physics.add.sprite(spawnX, spawnY, 'player');
    this.player.setDepth(2);
    this.player.body.setSize(PLAYER_BODY_W, PLAYER_BODY_H);
    this.player.body.setOffset(PLAYER_BODY_OFFSET_X, PLAYER_BODY_OFFSET_Y);
    this.player.setCollideWorldBounds(true);
    this.playerGroundCollider = this.physics.add.collider(this.player, this.groundLayer);

    this.wallSlideSprite = this.add.sprite(spawnX, spawnY, 'player_wall_slide', 0)
      .setDepth(this.player.depth)
      .setVisible(false);

    this.armorOverlays = {
      head: this.add.sprite(spawnX, spawnY, 'armor_bronze_head_player', 0).setDepth(this.player.depth + 0.1).setVisible(false),
      body: this.add.sprite(spawnX, spawnY, 'armor_bronze_body_player', 0).setDepth(this.player.depth + 0.08).setVisible(false),
      legs: this.add.sprite(spawnX, spawnY, 'armor_bronze_legs_player', 0).setDepth(this.player.depth + 0.06).setVisible(false),
      feet: this.add.sprite(spawnX, spawnY, 'armor_bronze_feet_player', 0).setDepth(this.player.depth + 0.07).setVisible(false),
    };

    const merchantPos = findMerchantSpawnPos({
      world: this.worldData,
      spawnCol,
      offsetTilesX: MERCHANT_OFFSET_TILES_X,
      tileSize: TILE_SIZE,
      bodyH: MERCHANT_BODY_H,
      bodyOffsetY: MERCHANT_BODY_OFFSET_Y,
      height: MERCHANT_HEIGHT,
      findSurfaceRowFn: findSurfaceRow,
    });
    this.merchant = new Merchant(this, {
      id: 'merchant_1',
      name: 'Pedagang',
      x: merchantPos.x,
      y: merchantPos.y,
    });
    this.merchantNear = false;
    this.marketState = createMarketState(this.gameClockMs);
    this.shopCloseCooldownUntilMs = 0;

    this.dropsGroup = this.physics.add.group();
    this.physics.add.collider(this.dropsGroup, this.groundLayer);
    this.drops = [];
    this.furnaces = new Map();
    this.lightGrid = createLightGrid(WORLD_TILES_W, WORLD_TILES_H);
    this.lightMapRenderer = new LightMapRenderer(this);
    this.lightDirty = true;
    this.lastLightPlayerKey = '';
    this.lastLightCamKey = '';
    this.lastLightFurnaceKey = '';
    this.lastLightPortalKey = '';
    this.lastLightSunLevel = -1;
    this.lastLightRenderKey = '';
    this.lastLightBounds = null;
    this.activeBombs = [];
    this.consumableRegenBonus = null;
    this.lastGrappleMs = -Infinity;

    this.enemies = new Map();
    this.nextEnemyId = 1;
    this.enemiesGroup = this.physics.add.group();
    this.physics.add.collider(this.enemiesGroup, this.groundLayer);
    this.spawnerEnabled = SPAWNER_ENABLED;
    this.spawnGraceUntilMs = this.gameClockMs + SPAWN_GRACE_MS;
    this.lastSpawnCheckMs = 0;
    this.lastDespawnCheckMs = 0;
    this.swingTracker = createSwingHitTracker();
    this.damageTextPool = [];
    this.damageTextIndex = 0;
    for (let i = 0; i < DAMAGE_TEXT_MAX; i += 1) {
      const txt = this.add.text(0, 0, '', {
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#1a1410',
        strokeThickness: 3,
      }).setOrigin(0.5, 1).setDepth(24).setVisible(false);
      this.damageTextPool.push({
        text: txt,
        active: false,
        startTimeMs: 0,
        startX: 0,
        startY: 0,
      });
    }
    this.attackDebugGraphics = this.add.graphics().setDepth(15);
    this.attackDebugRect = null;
    this.attackDebugUntilMs = 0;

    for (const err of validateGridRecipes(GRID_RECIPES, ITEMS)) {
      console.error(`[Recipes] ${err}`);
    }
    for (const [kind, def] of Object.entries(ENEMIES)) {
      for (const err of validateDropTable(def.drops, ITEMS)) {
        console.error(`[Enemies:${kind}] ${err}`);
      }
    }

    this.inventory = createInventory(INVENTORY_SIZE);
    this.equipment = createEquipment();
    for (const entry of STARTING_ITEMS) {
      if (entry && entry.itemId && entry.count > 0) {
        addItem(this.inventory, entry.itemId, entry.count);
      }
    }
    this.lastCoinCount = getCoinCount(this.inventory);
    this.lastCoinSoundMs = -Infinity;
    this.coinDebugMsg = '';
    this.selectedSlot = 0;
    this.hotbarLayout = getHotbarLayout(GAME_WIDTH, GAME_HEIGHT);

    this.sfx = createSfx(this.game);
    this.registry.set('sfx', this.sfx);
    this.lastPickupMs = null;
    this.pickupPitchStep = 0;
    this.prevOnGround = false;
    this.prevVelY = 0;
    this.stepAcc = 0;
    this.prevPlayerX = spawnX;
    this.muteToastTimer = 0;

    this.scene.launch('UI', { game: this });
    this.events.on('swing-start', (p) => {
      startSwing(this.swingTracker);
      if (p?.style === 'tool' || p?.style === 'weapon') {
        this.sfx?.play('swing', { pitch: pickPitch(Math.random, 1, 0.08) });
      }
    });
    this.events.on('swing-impact', (p) => {
      const { hitCount } = this.performMeleeHitCheck(p);
      if (p?.itemId === 'hoe') {
        const pointer = this.input.activePointer;
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const { col, row } = getTileAtPoint(worldPoint.x, worldPoint.y, TILE_SIZE);
        const inReach =
          col >= 0 && col < WORLD_TILES_W && row >= 0 && row < WORLD_TILES_H &&
          isInReach(this.player.body.center.x, this.player.body.center.y, col, row, REACH_TILES, TILE_SIZE);
        const target = getTillTarget(
          this.worldData,
          col,
          row,
          inReach,
          (id) => TILE_BY_ID[id] ?? null
        );
        if (target.valid) {
          const nextTileId = getTillResult(this.worldData[row][col], (id) => TILE_BY_ID[id] ?? null);
          if (nextTileId !== null) {
            this.setTile(col, row, nextTileId);
            this.events.emit('tile-tilled', { col, row });
            return;
          }
        }
      }
      if (hitCount > 0 || !p?.hasTarget) return;
      const mat = getTileMaterial(p.tileId);
      const name = getHitSoundName(mat);
      if (name) {
        this.sfx?.play(name, { pitch: pickPitch(Math.random, 1, 0.08) });
      }
      if (this.miningState && this.miningState.col >= 0 && this.miningState.row >= 0) {
        this.spawnDustBurst(
          this.miningState.col * TILE_SIZE + TILE_SIZE / 2,
          this.miningState.row * TILE_SIZE + TILE_SIZE / 2,
          p.tileId,
          DUST_HIT_COUNT
        );
      }
    });
    this.events.on('enemy-killed', (p) => {
      this.sfx?.play('enemy_die', { pitch: pickPitch(Math.random, 1, 0.08) });
      const kind = p?.kind;
      const def = kind ? ENEMIES[kind] : null;
      if (def?.drops) {
        const dropList = getEnemyDrops(def.drops, Math.random);
        for (const dropInfo of dropList) {
          this.spawnDropAt(p.x, p.y, dropInfo, {
            vx: (Math.random() * 2 - 1) * SPAWN_DROP_TOSS_VX,
            vy: -SPAWN_DROP_TOSS_VY * (0.85 + Math.random() * 0.3),
          });
        }
      }
    });
    this.events.on('enemy-hop', (p) => {
      if (!this.player?.body) return;
      const dist = Math.hypot((p?.x ?? 0) - this.player.body.center.x, (p?.y ?? 0) - this.player.body.center.y);
      const vol = getDistanceVolume(dist, SFX_ENEMY_HEAR_RANGE_PX);
      if (vol > 0.01) {
        this.sfx?.play('slime_hop', { volume: vol, pitch: pickPitch(Math.random, 1, 0.08) });
      }
    });
    this.events.on('enemy-land', (p) => {
      if (!this.player?.body) return;
      const dist = Math.hypot((p?.x ?? 0) - this.player.body.center.x, (p?.y ?? 0) - this.player.body.center.y);
      const vol = getDistanceVolume(dist, SFX_ENEMY_HEAR_RANGE_PX);
      if (vol > 0.01) {
        this.sfx?.play('slime_land', { volume: vol, pitch: pickPitch(Math.random, 1, 0.08) });
      }
    });
    this.events.on('enemy-aggro', (p) => {
      if (p?.kind !== 'cave_bat' || !this.player?.body) return;
      const dist = Math.hypot((p?.x ?? 0) - this.player.body.center.x, (p?.y ?? 0) - this.player.body.center.y);
      const vol = getDistanceVolume(dist, BAT_SOUND_RANGE_PX);
      if (vol > 0.01) {
        this.sfx?.play('bat_screech', { volume: vol, pitch: pickPitch(Math.random, 1, 0.08) });
      }
    });
    this.events.on('enemy-flap', (p) => {
      if (p?.kind !== 'cave_bat' || !this.player?.body) return;
      const dist = Math.hypot((p?.x ?? 0) - this.player.body.center.x, (p?.y ?? 0) - this.player.body.center.y);
      const vol = getDistanceVolume(dist, BAT_SOUND_RANGE_PX);
      if (vol > 0.01) {
        this.sfx?.play('bat_flap', { volume: vol, pitch: pickPitch(Math.random, 1, 0.1) });
      }
    });
    this.events.on('tile-tilled', () => {
      this.sfx?.play('till', { pitch: pickPitch(Math.random, 1, 0.08) });
    });
    this.events.on('tile-broken', (p) => {
      const mat = getTileMaterial(p?.tileId);
      const name = getBreakSoundName(mat);
      if (name) {
        this.sfx?.play(name, { pitch: pickPitch(Math.random, 1, 0.06) });
      }
      if (typeof p?.col === 'number' && typeof p?.row === 'number') {
        if (p.tileId === TILES.furnace.id && this.furnaces) {
          const key = furnaceKey(p.col, p.row);
          const state = this.furnaces.get(key);
          if (state) {
            const contents = extractFurnaceContents(state);
            this.furnaces.delete(key);
            for (const item of contents) {
              this.spawnDrop(p.col, p.row, item);
            }
          }
        }
        this.spawnDustBurst(
          p.col * TILE_SIZE + TILE_SIZE / 2,
          p.row * TILE_SIZE + TILE_SIZE / 2,
          p.tileId,
          DUST_BREAK_COUNT
        );
      }
    });
    this.events.on('place-poke', () => {
      this.sfx?.play('place', { pitch: pickPitch(Math.random, 1, 0.06) });
    });
    this.events.on('crop-planted', () => {
      this.sfx?.play('plant', { pitch: pickPitch(Math.random, 1, 0.08) });
    });
    this.events.on('crop-harvested', () => {
      this.sfx?.play('harvest', { pitch: pickPitch(Math.random, 1, 0.08) });
    });
    this.events.on('crop-removed', () => {
      this.sfx?.play('break_dirt', { volume: 0.45, pitch: pickPitch(Math.random, 1.15, 0.08) });
    });
    this.events.on('player-hurt', () => {
      this.sfx?.play('hurt', { pitch: pickPitch(Math.random, 1, 0.08) });
    });
    this.events.on('player-died', () => {
      this.sfx?.play('death', { pitch: pickPitch(Math.random, 1, 0.05) });
    });
    this.events.on('coins-changed', ({ delta }) => {
      if (!this.sfx) return;
      const nowMs = this.gameClockMs;
      if (nowMs - this.lastCoinSoundMs < COIN_SOUND_THROTTLE_MS) return;
      this.lastCoinSoundMs = nowMs;
      if (delta > 0) {
        this.sfx.play('coin', { pitch: pickPitch(Math.random, 1, 0.03) });
      } else if (delta < 0) {
        this.sfx.play('coin_spend', { pitch: pickPitch(Math.random, 1, 0.03) });
      }
    });

    this.lastAutosaveMs = this.gameClockMs || 0;
    this._beforeUnloadHandler = () => {
      this.requestAutosave({ immediate: true, ignoreDebounce: true });
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('beforeunload', this._beforeUnloadHandler);
    }
    this.events.once('shutdown', () => {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function' && this._beforeUnloadHandler) {
        window.removeEventListener('beforeunload', this._beforeUnloadHandler);
        this._beforeUnloadHandler = null;
      }
      if (this.scene.isActive('GameOver')) {
        this.scene.stop('GameOver');
      }
      if (this.scene.isActive('UI') || this.scene.isPaused('UI')) {
        this.scene.stop('UI');
      }
      if (this.input) {
        this.input.enabled = true;
      }
      this.isDeadFlow = false;
      this.gameOverAtMs = null;
      this.lastDamageSource = null;
      this.lastSpawnCheckMs = 0;
      this.lastDespawnCheckMs = 0;
      this.spawnGraceUntilMs = 0;
      if (this.drops) {
        for (const d of this.drops) {
          d.bodyObj?.destroy();
          d.visual?.destroy();
        }
        this.drops = [];
      }
      if (this.enemies) {
        for (const enemy of [...this.enemies.values()]) {
          enemy.destroy();
        }
        this.enemies.clear();
      }
      if (this.merchant) {
        this.merchant.destroy();
        this.merchant = null;
      }
      this.merchantNear = false;
      if (this.targetOverlay) {
        this.targetOverlay.destroy();
        this.targetOverlay = null;
      }
      if (this.hudText) {
        this.hudText.destroy();
        this.hudText = null;
      }
      if (this.stanceDebugText) {
        this.stanceDebugText.destroy();
        this.stanceDebugText = null;
      }
      if (this.muteToastText) {
        this.muteToastText.destroy();
        this.muteToastText = null;
      }
      this.events.off('swing-start');
      this.events.off('swing-impact');
      this.events.off('enemy-killed');
      this.events.off('enemy-hop');
      this.events.off('enemy-land');
      this.events.off('enemy-aggro');
      this.events.off('enemy-flap');
      this.events.off('tile-tilled');
      this.events.off('tile-broken');
      this.events.off('place-poke');
      this.events.off('crop-planted');
      this.events.off('crop-harvested');
      this.events.off('crop-removed');
      this.events.off('player-hurt');
      this.events.off('player-died');
      this.events.off('coins-changed');
      if (this.damageTextPool) {
        for (const entry of this.damageTextPool) {
          entry.text?.destroy();
        }
        this.damageTextPool = [];
      }
      if (this.dustPool) {
        for (const entry of this.dustPool) {
          entry.rect?.destroy();
        }
        this.dustPool = [];
      }
      if (this.leafParticlePool) {
        for (const entry of this.leafParticlePool) {
          entry.rect?.destroy();
        }
        this.leafParticlePool = [];
      }
      if (this.canopySprites) {
        for (const entry of this.canopySprites) {
          entry.sprite?.destroy();
        }
        this.canopySprites = [];
      }
      if (this.trunkSprites) {
        for (const entry of this.trunkSprites) {
          entry.sprite?.destroy();
        }
        this.trunkSprites = [];
        this.trunkSpriteMap?.clear();
      }
      if (this.attackDebugGraphics) {
        this.attackDebugGraphics.destroy();
        this.attackDebugGraphics = null;
      }
      if (this.cropSprites) {
        for (const sprite of this.cropSprites.values()) {
          sprite.destroy();
        }
        this.cropSprites.clear();
      }
      this.cropPreviousStages = {};
      if (this.cropHoverText) {
        this.cropHoverText.destroy();
        this.cropHoverText = null;
      }
      if (this.heldItemImage) {
        this.heldItemImage.destroy();
        this.heldItemImage = null;
      }
      this.destroyHeavenPortalResources();
      if (this.lightMapRenderer) {
        this.lightMapRenderer.destroy();
        this.lightMapRenderer = null;
      }
      if (this.skyRenderer) {
        this.skyRenderer.destroy();
        this.skyRenderer = null;
      }
      if (this.sfx) {
        this.sfx.destroy();
        this.sfx = null;
      }
      this.registry.remove('sfx');
    });

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.startFollow(this.player, true, SMOOTH_CAMERA_LERP, SMOOTH_CAMERA_LERP);

    this.createPlayerAnimations();
    this.player.play('player-idle');

    this.handAnchors = this.loadHandAnchors();

    this.swingState = createSwingState();
    this.swingItemId = null;
    this.swingImpactEmitted = false;
    this.swingBufferUntilMs = 0;
    this.swingLastResult = { started: false, completed: false, progress: 0, prevProgress: 0 };
    this.pokeTimer = 0;
    this.floatTime = 0;
    this.floatWeight = 0;
    this.heldItemFrame = -1;
    this.heldItemImage = this.textures.exists('items')
      ? this.add.image(0, 0, 'items', 0).setDepth(this.player.depth + 1).setVisible(false)
      : null;

    this.stance = 'stand';
    this.placeCooldown = 0;
    this.jumpAnimTimer = 0;
    this.miningState = createMiningState();
    this.targetOverlay = this.add.graphics().setDepth(10);
    this.initDustPool();
    this.initLeafParticlePool();
    this.initTreeTrunks();
    this.initTreeCanopies();
    this.prevLeftDown = false;

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,E,F,G,P,Z,X,V,B,N,L,C,T,K,U,J,F5,F9');
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.numKeys = [
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FIVE),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SIX),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SEVEN),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.EIGHT),
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NINE),
    ];

    this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
      if (dy === 0) return;
      const uiScene = this.scene.get('UI');
      if (uiScene && (uiScene.panelOpen || uiScene.shopPanel?.isOpen || uiScene.mapPanel?.isOpen)) {
        return;
      }
      const step = dy > 0 ? 1 : -1;
      this.selectHotbarSlot(cycleSlot(this.selectedSlot, step, HOTBAR_SIZE));
    });

    this.hudText = this.add.text(6, 46, 'A/D gerak, W/Spasi lompat, 1-9/Scroll hotbar\nKlik kiri gali, Klik kanan pasang, M peta, N mute, P portal', {
      fontSize: '11px', color: '#f4f0e0', stroke: '#1a1410', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(20);

    this.stanceDebugText = this.add.text(6, 80, 'stance: stand', {
      fontSize: '11px', color: '#80f8a0', stroke: '#1a1410', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(20).setVisible(DEBUG_PHYSICS);

    this.cropHoverText = this.add.text(0, 0, '', {
      fontSize: '10px', color: '#fff8dc', stroke: '#1a1410', strokeThickness: 3, align: 'center',
    }).setOrigin(0.5, 1).setDepth(22).setVisible(false);

    this.muteToastText = this.add.text(GAME_WIDTH - 8, MINIMAP_MARGIN_Y + MINIMAP_HEIGHT_PX + 6, '', {
      fontSize: '11px', color: '#fff4c8', stroke: '#1a1410', strokeThickness: 3,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(25).setVisible(false);

    this.syncCropStages();

    this.timeOffsetMs = 0;
    this.dayTimeInfo = getDayTimeInfo(this.gameClockMs + this.timeOffsetMs);
    this.skyRenderer = new SkyRenderer(this);
    this.skyRenderer.update(0, this.dayTimeInfo);

    this.dimension = 'overworld';
    this.heavenPortal = null;
    this.dispersingPortals = [];
    this.heavenReturnPortal = null;
    this.heavenArea = null;
    this.overworldReturnPos = null;
    this.portalTransition = null;
    this.portalWhiteFlash = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xffffff, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(95)
      .setAlpha(0)
      .setVisible(false);
  }

  getActiveAccessoryIds() {
    const equipped = getEquippedItemIds(this.equipment);
    if (countItem(this.inventory, 'regen_charm') > 0 && !equipped.includes('regen_charm')) {
      equipped.push('regen_charm');
    }
    if (countItem(this.inventory, 'merchant_ring') > 0 && !equipped.includes('merchant_ring')) {
      equipped.push('merchant_ring');
    }
    return equipped;
  }

  saveEquipmentData() {
    return serializeEquipment(this.equipment);
  }

  loadEquipmentData(data) {
    this.equipment = deserializeEquipment(data, ITEMS);
    this.syncArmorOverlays();
  }

  saveGameData() {
    return serializeGameState({
      seed: WORLD_SEED,
      width: WORLD_TILES_W,
      height: WORLD_TILES_H,
      gameClockMs: this.gameClockMs,
      player: this.dimension === 'heaven' && this.overworldReturnPos
        ? { x: this.overworldReturnPos.x, y: this.overworldReturnPos.y }
        : (this.player ? { x: this.player.x, y: this.player.y } : null),
      playerHealth: this.playerHealth,
      inventory: this.inventory,
      equipment: this.equipment,
      marketState: this.marketState,
      cropState: this.cropState,
      furnaces: this.furnaces,
      explored: this.explored,
      drillState: this.drillState,
      worldData: this.worldData,
    });
  }

  loadGameData(raw) {
    const state = deserializeGameState(raw, {
      defaultSeed: WORLD_SEED,
      width: WORLD_TILES_W,
      height: WORLD_TILES_H,
      items: ITEMS,
    });
    if (!state) return false;
    this.gameClockMs = state.gameClockMs;
    this.inventory = state.inventory;
    this.equipment = state.equipment;
    this.marketState = state.marketState;
    this.cropState = state.cropState;
    this.furnaces = state.furnaces;
    if (state.explored) this.explored = state.explored;
    if (state.drillState) this.drillState = state.drillState;
    if (this.playerHealth) {
      this.playerHealth = {
        ...this.playerHealth,
        hp: state.player.hp,
        max: state.player.max,
      };
    }
    if (this.player && Number.isFinite(state.player.x) && Number.isFinite(state.player.y)) {
      this.player.setPosition(state.player.x, state.player.y);
      this.player.body?.setVelocity?.(0, 0);
    }
    if (state.worldData && this.groundLayer) {
      this.worldData = state.worldData;
      for (let y = 0; y < state.height; y += 1) {
        for (let x = 0; x < state.width; x += 1) {
          this.groundLayer.putTileAt(state.worldData[y][x], x, y);
        }
      }
    }
    this.syncCoinBaseline?.();
    this.syncCropStages?.();
    this.syncArmorOverlays();
    this.lightDirty = true;
    this.lastAutosaveMs = this.gameClockMs || 0;
    return true;
  }

  saveToLocalStorage() {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const ok = saveToStorage(this.saveGameData(), window.localStorage);
    if (ok) this.lastAutosaveMs = this.gameClockMs || 0;
    return ok;
  }

  requestAutosave({ immediate = false, ignoreDebounce = false } = {}) {
    const blocked = Boolean(this.isDeadFlow) || this.scene.isActive('GameOver');
    if (blocked) return false;
    if (!ignoreDebounce) {
      const due = shouldAutosave({
        nowMs: this.gameClockMs || 0,
        lastSaveMs: this.lastAutosaveMs || 0,
        intervalMs: AUTOSAVE_INTERVAL_MS,
        debounceMs: AUTOSAVE_DEBOUNCE_MS,
        immediate,
        blocked,
      });
      if (!due) return false;
    }
    return this.saveToLocalStorage();
  }

  loadFromLocalStorage() {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = loadFromStorage(window.localStorage);
    return raw ? this.loadGameData(raw) : false;
  }

  syncArmorOverlays() {
    if (!this.armorOverlays || !this.player) return;
    const isWallSlide = Boolean(this.wallSlideSprite?.visible);
    const active = isWallSlide ? this.wallSlideSprite : this.player;
    const texKey = active.texture?.key || 'player';
    let poseKind = 'player';
    if (texKey === 'player_crouch') {
      poseKind = 'crouch';
    } else if (texKey === 'player_wall_slide') {
      poseKind = 'wall_slide';
    }
    const frameIndex = Number(active.frame?.name ?? 0);
    const isHurtTint = this.gameClockMs < this.hurtTintUntilMs;

    for (const slot of ['head', 'body', 'legs', 'feet']) {
      const ov = this.armorOverlays[slot];
      if (!ov) continue;
      const armorSet = getArmorSetForSlot(this.equipment, slot, ITEMS);
      if (!armorSet || (!this.player.visible && !isWallSlide)) {
        ov.setVisible(false);
        continue;
      }
      const key = `armor_${armorSet}_${slot}_${poseKind}`;
      if (this.textures.exists(key)) {
        if (ov.texture?.key !== key) {
          ov.setTexture(key, frameIndex);
        } else {
          ov.setFrame(frameIndex);
        }
        ov.setPosition(active.x, active.y);
        ov.setFlipX(active.flipX);
        ov.setAlpha(active.alpha);
        if (isHurtTint) {
          ov.setTint(0xd84838);
        } else {
          ov.clearTint();
        }
        ov.setVisible(true);
      } else {
        ov.setVisible(false);
      }
    }
  }

  damagePlayer(amount, sourceX = undefined, opts = {}) {
    const ignoreDefense = Boolean(opts.ignoreDefense) || opts.sourceKind === 'fall';
    const totalDefense = ignoreDefense ? 0 : PLAYER_DEFENSE + getTotalDefense(this.equipment, ITEMS);
    const dealtBase = calculateDamage(amount, totalDefense);
    const invulnMs = opts.invulnMs ?? PLAYER_INVULN_MS;
    const result = applyDamage(this.playerHealth, dealtBase, this.gameClockMs, { invulnMs });
    if (result.blocked) {
      return result;
    }

    this.lastDamageSource = { kind: typeof opts.sourceKind === 'string' ? opts.sourceKind : null };
    this.playerHealth = result.health;
    if (!opts.noKnockback) {
      this.stopWallSlideVisual();
      const fallbackDir = this.player?.flipX ? 1 : -1;
      const kb = getKnockback({
        sourceX: Number.isFinite(sourceX) ? sourceX : this.player.body.center.x,
        targetX: this.player.body.center.x,
        speedX: PLAYER_KNOCKBACK_X,
        speedY: PLAYER_KNOCKBACK_Y,
        fallbackDir,
      });
      this.player.setVelocity(kb.vx, kb.vy);
      this.hurtControlLockUntilMs = this.gameClockMs + HURT_CONTROL_LOCK_MS;
    }
    this.hurtAnimUntilMs = this.gameClockMs + PLAYER_HURT_ANIM_MS;
    this.hurtTintUntilMs = this.gameClockMs + PLAYER_HURT_TINT_MS;
    this.player.setTint(0xd84838);

    if (result.killed) {
      this.stopWallSlideVisual();
      if (!this.isDeadFlow) {
        this.isDeadFlow = true;
        this.gameOverAtMs = this.gameClockMs + GAMEOVER_DELAY_MS;
        this.spawnerEnabled = false;
        this.swingState = createSwingState();
        this.swingItemId = null;
        this.swingImpactEmitted = false;
        this.swingBufferUntilMs = 0;
        startSwing(this.swingTracker);
        resetMiningState(this.miningState);
        this.resetCropRemoveState();
        this.targetOverlay?.clear();
        const uiScene = this.scene.get('UI');
        if (uiScene && uiScene.panelOpen && typeof uiScene.closePanel === 'function') {
          uiScene.closePanel();
        }
        this.events.emit('player-died', { hp: 0, sourceX, sourceKind: this.lastDamageSource.kind });
      }
    } else {
      this.events.emit('player-hurt', { amount: result.dealt, hp: result.health.hp, sourceX });
    }

    return result;
  }

  openGameOverOverlay() {
    if (this.scene.isActive('GameOver')) return;
    const penalty = applyDeathPenalty(this.inventory, COIN_ITEM_ID, DEATH_COIN_LOSS_RATE);
    this.syncCoinBaseline();
    const killedByText = formatKilledBy(this.lastDamageSource?.kind ?? null);
    const coinLossText = formatCoinLoss(penalty.lost);

    if (this.input) {
      this.input.enabled = false;
    }
    const uiScene = this.scene.get('UI');
    if (uiScene?.input) {
      uiScene.input.enabled = false;
    }
    if (this.scene.isActive('UI')) {
      this.scene.pause('UI');
    }
    this.scene.pause('Game');
    this.scene.launch('GameOver', {
      lost: penalty.lost,
      remaining: penalty.remaining,
      killedByText,
      coinLossText,
      gameScene: this,
    });
  }

  respawnPlayer() {
    if (this.scene.isActive('GameOver')) {
      this.scene.stop('GameOver');
    }
    if (this.scene.isPaused('Game')) {
      this.scene.resume('Game');
    }
    if (this.scene.isPaused('UI')) {
      this.scene.resume('UI');
    }
    if (this.input) {
      this.input.enabled = true;
    }
    const uiScene = this.scene.get('UI');
    if (uiScene?.input) {
      uiScene.input.enabled = true;
    }
    this.isDeadFlow = false;
    this.gameOverAtMs = null;
    this.lastDamageSource = null;
    this.hurtControlLockUntilMs = 0;
    this.hurtAnimUntilMs = 0;
    this.hurtTintUntilMs = 0;
    const fresh = createHealth(PLAYER_MAX_HP);
    this.playerHealth = {
      ...fresh,
      invulnUntilMs: this.gameClockMs + RESPAWN_INVULN_MS,
    };
    this.stance = 'stand';
    this.jumpAnimTimer = 0;
    this.player.setPosition(this.spawnPoint.x, this.spawnPoint.y);
    this.player.setVelocity(0, 0);
    this.player.clearTint();
    this.player.setAlpha(1);
    this.applyPlayerHitbox(this.stance, this.player.flipX);
    this.cameras.main.centerOn(this.spawnPoint.x, this.spawnPoint.y);
    this.prevPlayerX = this.spawnPoint.x;
    this.prevOnGround = false;
    this.prevVelY = 0;
    this.stepAcc = 0;
    resetFallState(this.fallState);
    this.stopWallSlideVisual();
    resetMiningState(this.miningState);
    this.resetCropRemoveState();
    this.targetOverlay?.clear();

    if (this.enemies) {
      const list = [];
      for (const enemy of this.enemies.values()) {
        list.push({
          id: enemy.id,
          kind: enemy.kind,
          x: enemy.getCenterX(),
          y: enemy.getCenterY(),
          alive: enemy.isAlive(),
          noAutoDespawn: Boolean(enemy.def?.noAutoDespawn),
        });
      }
      const idsToClear = getEnemiesToClear(list, this.spawnPoint, RESPAWN_CLEAR_RADIUS_PX);
      for (const id of idsToClear) {
        const enemy = this.enemies.get(id);
        if (enemy && !enemy.destroyed) {
          enemy.despawn();
        }
      }
    }

    this.syncCoinBaseline();
    this.spawnerEnabled = SPAWNER_ENABLED;
    this.spawnGraceUntilMs = this.gameClockMs + SPAWN_RESPAWN_GRACE_MS;
    this.lastSpawnCheckMs = this.gameClockMs;
    this.requestAutosave({ immediate: true, ignoreDebounce: true });
    this.events.emit('player-respawned', { x: this.spawnPoint.x, y: this.spawnPoint.y });
  }

  openWinScreen() {
    if (this.scene.isActive('Win')) return;
    const uiScene = this.scene.get('UI');
    if (uiScene) {
      if (uiScene.shopPanel?.isOpen) {
        uiScene.shopPanel.close();
      }
      if (uiScene.panelOpen && typeof uiScene.closePanel === 'function') {
        uiScene.closePanel();
      }
      if (uiScene.input) uiScene.input.enabled = false;
    }
    this.scene.pause('Game');
    if (this.scene.isActive('UI')) {
      this.scene.pause('UI');
    }
    this.scene.launch('Win', {
      gameScene: this,
      elapsedSec: Math.round((this.gameClockMs ?? 0) / 1000),
      coins: getCoinCount(this.inventory),
    });
  }

  openPauseMenu() {
    if (
      this.isDeadFlow ||
      this.scene.isActive('Pause') ||
      this.scene.isActive('GameOver') ||
      this.scene.isActive('Win')
    ) {
      return;
    }
    const uiScene = this.scene.get('UI');
    if (uiScene && (uiScene.panelOpen || uiScene.shopPanel?.isOpen || uiScene.mapPanel?.isOpen)) {
      return;
    }
    if (uiScene?.input) uiScene.input.enabled = false;
    if (this.input) this.input.enabled = false;
    this.escKey?.reset();
    this.sfx?.play('ui_open');
    this.scene.pause('Game');
    if (this.scene.isActive('UI')) {
      this.scene.pause('UI');
    }
    this.scene.launch('Pause', { gameScene: this });
  }

  resumeFromPause() {
    if (this.scene.isActive('Pause')) {
      this.scene.stop('Pause');
    }
    if (this.scene.isPaused('Game')) {
      this.scene.resume('Game');
    }
    if (this.scene.isPaused('UI')) {
      this.scene.resume('UI');
    }
    const uiScene = this.scene.get('UI');
    if (uiScene?.input) uiScene.input.enabled = true;
    if (this.input) this.input.enabled = true;
    this.escKey?.reset();
    uiScene?.escKey?.reset();
    this.sfx?.play('ui_close');
  }

  returnToTitle() {
    this.requestAutosave({ immediate: true, ignoreDebounce: true });
    if (this.scene.isActive('Pause') || this.scene.isPaused('Pause')) {
      this.scene.stop('Pause');
    }
    if (this.scene.isActive('GameOver')) {
      this.scene.stop('GameOver');
    }
    if (this.scene.isActive('Win')) {
      this.scene.stop('Win');
    }
    if (this.scene.isActive('UI') || this.scene.isPaused('UI')) {
      this.scene.stop('UI');
    }
    this.scene.stop('Game');
    this.scene.start('Title');
  }

  selectHotbarSlot(slotIndex) {
    if (slotIndex === this.selectedSlot) return;
    this.selectedSlot = slotIndex;
    resetMiningState(this.miningState);
    this.resetCropRemoveState();
    if (this.sfx) this.sfx.play('ui_tick');
  }

  isHoldingItem() {
    const uiScene = this.scene.get('UI');
    return Boolean(uiScene && uiScene.heldItem);
  }

  isPointerOverUI(pointer) {
    const b = this.hotbarLayout.bounds;
    if (pointer.x >= b.x && pointer.x < b.x + b.w && pointer.y >= b.y && pointer.y < b.y + b.h) {
      return true;
    }
    if (hitTestHotbar(this.hotbarLayout, pointer.x, pointer.y) !== -1) {
      return true;
    }
    const uiScene = this.scene.get('UI');
    if (uiScene?.shopPanel?.isOpen || uiScene?.mapPanel?.isOpen || uiScene?.guideBookPanel?.isOpen) {
      return true;
    }
    if (uiScene && uiScene.panelOpen && uiScene.combinedLayout) {
      return hitTestInventoryAndCrafting(uiScene.combinedLayout, pointer.x, pointer.y).insidePanel;
    }
    return false;
  }

  syncCoinBaseline() {
    this.lastCoinCount = getCoinCount(this.inventory);
  }

  earnCoins(amount) {
    const res = earnCoinsLogic(this.inventory, amount);
    if (res.remainder > 0 && this.player?.body) {
      this.spawnDropAt(
        this.player.body.center.x,
        this.player.body.center.y,
        { itemId: COIN_ITEM_ID, count: res.remainder },
        {
          vx: (Math.random() * 2 - 1) * SPAWN_DROP_TOSS_VX,
          vy: -SPAWN_DROP_TOSS_VY,
        }
      );
    }
    return res;
  }

  spendCoins(price) {
    return spendCoinsLogic(this.inventory, price);
  }

  checkCoinChange() {
    const current = getCoinCount(this.inventory);
    if (current !== this.lastCoinCount) {
      const delta = diffCoins(this.lastCoinCount, current);
      this.lastCoinCount = current;
      this.events.emit('coins-changed', { delta, total: current });
    }
  }

  spawnDrop(col, row, dropInfo, opts = {}) {
    const x = (col + 0.5) * TILE_SIZE;
    const y = (row + 0.5) * TILE_SIZE;
    this.spawnDropAt(x, y, dropInfo, opts);
  }

  spawnDropAt(x, y, dropInfo, opts = {}) {
    const itemDef = ITEMS[dropInfo.itemId];
    if (!itemDef) return;

    while (this.drops.length >= MAX_DROPS) {
      const oldest = this.drops.shift();
      oldest.bodyObj.destroy();
      oldest.visual.destroy();
    }

    const size = Math.round(TILE_SIZE * DROP_ICON_SCALE);

    const bodyObj = this.add.zone(x, y, size, size);
    this.physics.add.existing(bodyObj);
    this.dropsGroup.add(bodyObj);
    bodyObj.body.setCollideWorldBounds(true);
    bodyObj.body.setBounce(0.25);
    bodyObj.body.setDragX(120);
    const vx = Number.isFinite(opts.vx) ? opts.vx : (Math.random() - 0.5) * 90;
    const vy = Number.isFinite(opts.vy) ? opts.vy : (-160 - Math.random() * 60);
    bodyObj.body.setVelocity(vx, vy);

    let visual;
    if (this.textures.exists('items')) {
      visual = this.add.image(Math.round(x), Math.round(y), 'items', itemDef.iconFrame);
    } else {
      visual = this.add.image(Math.round(x), Math.round(y), 'tile');
    }
    visual.setScale(DROP_ICON_SCALE);
    visual.setDepth(5);

    this.drops.push({
      bodyObj,
      visual,
      itemId: dropInfo.itemId,
      count: dropInfo.count,
      age: 0,
      pickupDelay: Number.isFinite(opts.pickupDelay) ? opts.pickupDelay : DROP_PICKUP_DELAY,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  updateDrops(time, dt) {
    const playerPos = {
      x: this.player.body.center.x,
      y: this.player.body.center.y,
    };

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const drop = this.drops[i];
      const { bodyObj, visual } = drop;
      drop.age += dt;

      if (shouldDespawn(drop.age, DROP_LIFETIME)) {
        bodyObj.destroy();
        visual.destroy();
        this.drops.splice(i, 1);
        continue;
      }

      const canFitAtLeastOne = canAddItem(this.inventory, drop.itemId, 1);
      const dropPos = { x: bodyObj.x, y: bodyObj.y };

      let isMagnetized = false;
      const dropDelay = drop.pickupDelay ?? DROP_PICKUP_DELAY;
      if (drop.age >= dropDelay && canFitAtLeastOne) {
        if (isInRange(dropPos, playerPos, DROP_PICKUP_RADIUS)) {
          if (canAddItem(this.inventory, drop.itemId, drop.count)) {
            addItem(this.inventory, drop.itemId, drop.count);
            if (drop.itemId !== COIN_ITEM_ID) {
              this.playPickupSfx();
            }
            bodyObj.destroy();
            visual.destroy();
            this.drops.splice(i, 1);
            continue;
          }
          const remaining = addItem(this.inventory, drop.itemId, drop.count);
          if (remaining < drop.count) {
            drop.count = remaining;
            if (drop.itemId !== COIN_ITEM_ID) {
              this.playPickupSfx();
            }
          }
        } else if (isInRange(dropPos, playerPos, DROP_MAGNET_RADIUS)) {
          const { vx, vy } = getMagnetVelocity(dropPos, playerPos, DROP_MAGNET_SPEED);
          bodyObj.body.setAllowGravity(false);
          bodyObj.body.setVelocity(vx, vy);
          isMagnetized = true;
        }
      }

      if (!isMagnetized && !bodyObj.body.allowGravity) {
        bodyObj.body.setAllowGravity(true);
      }

      let bobPx = 0;
      if (!isMagnetized && bodyObj.body.blocked.down && Math.abs(bodyObj.body.velocity.x) < 10) {
        bobPx = Math.round(Math.sin(time * 0.005 + drop.bobPhase) * 2) - 2;
      }
      visual.setPosition(Math.round(bodyObj.x), Math.round(bodyObj.y) + bobPx);
    }
  }

  createPlayerAnimations() {
    if (!this.anims.exists('player-idle')) {
      this.anims.create({
        key: 'player-idle',
        frames: this.anims.generateFrameNumbers('player', { start: 0, end: 1 }),
        frameRate: 4,
        repeat: -1,
      });
    }
    if (!this.anims.exists('player-walk')) {
      this.anims.create({
        key: 'player-walk',
        frames: this.anims.generateFrameNumbers('player', { start: 2, end: 7 }),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (!this.anims.exists('player-jump')) {
      this.anims.create({
        key: 'player-jump',
        frames: [{ key: 'player', frame: 8 }],
        frameRate: 1,
        repeat: 0,
      });
    }
    if (!this.anims.exists('player-fall')) {
      this.anims.create({
        key: 'player-fall',
        frames: [{ key: 'player', frame: 9 }],
        frameRate: 1,
        repeat: 0,
      });
    }
    if (!this.anims.exists('crouch_idle')) {
      this.anims.create({
        key: 'crouch_idle',
        frames: this.anims.generateFrameNumbers('player_crouch', { start: 0, end: 1 }),
        frameRate: 3,
        repeat: -1,
      });
    }
    if (!this.anims.exists('crawl')) {
      this.anims.create({
        key: 'crawl',
        frames: this.anims.generateFrameNumbers('player_crouch', { start: 2, end: 7 }),
        frameRate: 8,
        repeat: -1,
      });
    }
    if (!this.anims.exists('attack')) {
      this.anims.create({
        key: 'attack',
        frames: this.anims.generateFrameNumbers('player', { start: 10, end: 13 }),
        frameRate: 10,
        repeat: 0,
      });
    }
    if (!this.anims.exists('player-wall-slide')) {
      this.anims.create({
        key: 'player-wall-slide',
        frames: this.anims.generateFrameNumbers('player_wall_slide', { start: 0, end: 1 }),
        frameRate: WALL_SLIDE_ANIM_FPS,
        repeat: -1,
      });
    }
  }

  loadHandAnchors() {
    if (DEBUG_USE_ANCHOR_DRAFT) {
      try {
        const raw = window.localStorage.getItem('zyfel_anchor_draft');
        if (raw) {
          const parsed = JSON.parse(raw);
          const errs = validateAnchors(parsed, { player: 15, player_crouch: 8 });
          if (errs.length === 0) return parsed;
        }
      } catch {
      }
    }
    return handAnchorsDefault;
  }

  getHitboxMetrics(stance = this.stance) {
    if (stance === 'crouch') {
      return {
        w: CROUCH_BODY_W,
        h: CROUCH_BODY_H,
        offsetX: CROUCH_BODY_OFFSET_X,
        offsetY: CROUCH_BODY_OFFSET_Y,
      };
    }
    return {
      w: PLAYER_BODY_W,
      h: PLAYER_BODY_H,
      offsetX: PLAYER_BODY_OFFSET_X,
      offsetY: PLAYER_BODY_OFFSET_Y,
    };
  }

  applyPlayerHitbox(stance = this.stance, faceLeft = this.player.flipX) {
    const { w, h, offsetX, offsetY } = this.getHitboxMetrics(stance);
    const finalOffsetX = faceLeft ? PLAYER_W - w - offsetX : offsetX;
    this.player.body.setSize(w, h, false);
    this.player.body.setOffset(finalOffsetX, offsetY);
  }

  setPlayerFacing(faceLeft) {
    if (faceLeft === this.player.flipX) return;
    this.player.setFlipX(faceLeft);
    this.applyPlayerHitbox(this.stance, faceLeft);
  }

  drawTargetOverlay(col, row, inBounds, isAir, canAct, ratio) {
    const g = this.targetOverlay;
    g.clear();
    if (!inBounds) return;

    const px = col * TILE_SIZE;
    const py = row * TILE_SIZE;

    if (!canAct) {
      g.lineStyle(2, 0xe04848, 0.9);
      g.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      g.fillStyle(0xe04848, 0.16);
      g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      return;
    }

    if (isAir) {
      g.lineStyle(1, 0x48e070, 0.95);
      g.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      g.fillStyle(0x48e070, 0.12);
      g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      return;
    }

    g.lineStyle(1, 0xf8f0a0, 0.95);
    g.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

    if (ratio > 0) {
      g.fillStyle(0x1a1410, 0.15 + ratio * 0.45);
      g.fillRect(px, py, TILE_SIZE, TILE_SIZE);

      g.lineStyle(2, 0x1a1410, 0.4 + ratio * 0.55);
      g.beginPath();
      g.moveTo(px + 16, py + 16);
      g.lineTo(px + 16 - 10 * ratio, py + 16 - 8 * ratio);
      if (ratio > 0.25) {
        g.moveTo(px + 16, py + 16);
        g.lineTo(px + 16 + 11 * ratio, py + 16 - 10 * ratio);
      }
      if (ratio > 0.5) {
        g.moveTo(px + 16, py + 16);
        g.lineTo(px + 16 + 9 * ratio, py + 16 + 12 * ratio);
      }
      if (ratio > 0.75) {
        g.moveTo(px + 16, py + 16);
        g.lineTo(px + 16 - 12 * ratio, py + 16 + 10 * ratio);
      }
      g.strokePath();
    }
  }

  collectVisiblePointLights(visMinX, visMaxX, visMinY, visMaxY, pCol, pRow, nightFactor) {
    const lights = [];

    // 1. Pemain memberi cahaya kecil lembut (lebih terasa saat malam / di gua gelap)
    if (this.player?.body) {
      const playerTileLight = getLightLevel(this.lightGrid, WORLD_TILES_W, WORLD_TILES_H, pCol, pRow);
      const dimFactor = playerTileLight < 12 ? 1 : Math.max(0, nightFactor);
      lights.push({
        x: this.player.body.center.x,
        y: this.player.body.center.y,
        radius: LIGHT_PLAYER_RADIUS_PX,
        boost: LIGHT_PLAYER_LEVEL,
        glowIntensity: LIGHT_PLAYER_GLOW_INTENSITY * dimFactor,
        rgb: LIGHT_PLAYER_GLOW_RGB,
        affectSky: false,
      });
    }

    // 2. Furnace menyala, obor, lentera merah di area kamera + margin
    const pad = 6;
    const minX = Math.max(0, visMinX - pad);
    const maxX = Math.min(WORLD_TILES_W - 1, visMaxX + pad);
    const minY = Math.max(0, visMinY - pad);
    const maxY = Math.min(WORLD_TILES_H - 1, visMaxY + pad);

    // Skala glow berwarna di permukaan siang agar tidak terlalu silau (penuh saat malam / di dalam gua)
    const surfaceGlowScale = 0.3 + 0.7 * nightFactor;
    const isUndergroundCell = (col, row) => (this.wallData?.[row]?.[col] ?? TILE_AIR) !== TILE_AIR;

    for (let row = minY; row <= maxY; row += 1) {
      const rowArr = this.worldData[row];
      if (!rowArr) continue;
      for (let col = minX; col <= maxX; col += 1) {
        const tid = rowArr[col];
        if (tid === 10) {
          const scale = isUndergroundCell(col, row) ? 1 : surfaceGlowScale;
          lights.push({
            x: col * TILE_SIZE + TILE_SIZE / 2,
            y: row * TILE_SIZE + TILE_SIZE / 2,
            radius: LIGHT_TORCH_RADIUS_PX,
            boost: LIGHT_TORCH_LEVEL,
            glowIntensity: LIGHT_TORCH_GLOW_INTENSITY * scale,
            rgb: LIGHT_TORCH_GLOW_RGB,
            affectSky: false,
          });
        } else if (tid === 26) {
          const scale = isUndergroundCell(col, row) ? 1 : surfaceGlowScale;
          lights.push({
            x: col * TILE_SIZE + TILE_SIZE / 2,
            y: row * TILE_SIZE + TILE_SIZE / 2,
            radius: LIGHT_RED_LANTERN_RADIUS_PX,
            boost: LIGHT_RED_LANTERN_LEVEL,
            glowIntensity: LIGHT_RED_LANTERN_GLOW_INTENSITY * scale,
            rgb: LIGHT_RED_LANTERN_GLOW_RGB,
            affectSky: false,
          });
        } else if (tid === 9 && this.furnaces) {
          const state = this.furnaces.get(`${col},${row}`);
          if (state && state.burnTime > 0) {
            const scale = isUndergroundCell(col, row) ? 1 : surfaceGlowScale;
            lights.push({
              x: col * TILE_SIZE + TILE_SIZE / 2,
              y: row * TILE_SIZE + TILE_SIZE / 2,
              radius: LIGHT_FURNACE_RADIUS_PX,
              boost: LIGHT_FURNACE_LIT_LEVEL,
              glowIntensity: LIGHT_FURNACE_GLOW_INTENSITY * scale,
              rgb: LIGHT_FURNACE_GLOW_RGB,
              affectSky: false,
            });
          }
        }
      }
    }

    // 3. Portal Surga memberi cahaya surgawi sendiri ( menerangi tanah/blok sekitarnya )
    if (this.heavenPortal && !this.heavenPortal.destroyed && this.heavenPortal.visible && this.heavenPortal.isReady()) {
      const center = this.heavenPortal.getCenter();
      const pColPortal = Math.floor(center.x / TILE_SIZE);
      const pRowPortal = Math.floor(center.y / TILE_SIZE);
      const scale = isUndergroundCell(pColPortal, pRowPortal) ? 1 : surfaceGlowScale;
      lights.push({
        x: center.x,
        y: center.y,
        radius: LIGHT_PORTAL_RADIUS_PX,
        boost: LIGHT_PORTAL_LEVEL,
        glowIntensity: LIGHT_PORTAL_GLOW_INTENSITY * scale,
        rgb: LIGHT_PORTAL_GLOW_RGB,
        affectSky: false,
      });
    }

    return lights;
  }

  updateLighting() {
    if (this.dimension === 'heaven') {
      if (this.lightMapRenderer) {
        this.lightMapRenderer.setVisible(false);
      }
      return;
    }
    if (!this.worldData || !this.lightGrid || !this.lightMapRenderer || !this.player?.body) return;
    const cam = this.cameras?.main;
    if (!cam) return;

    this.lightMapRenderer.setVisible(true);

    const pCol = Math.max(0, Math.min(WORLD_TILES_W - 1, Math.floor(this.player.body.center.x / TILE_SIZE)));
    const pRow = Math.max(0, Math.min(WORLD_TILES_H - 1, Math.floor(this.player.body.center.y / TILE_SIZE)));
    const playerKey = `${pCol},${pRow}`;

    const view = cam.worldView;
    const visMinX = Math.max(0, Math.floor(view.x / TILE_SIZE) - 1);
    const visMaxX = Math.min(WORLD_TILES_W - 1, Math.ceil((view.x + view.width) / TILE_SIZE) + 1);
    const visMinY = Math.max(0, Math.floor(view.y / TILE_SIZE) - 1);
    const visMaxY = Math.min(WORLD_TILES_H - 1, Math.ceil((view.y + view.height) / TILE_SIZE) + 1);
    const camKey = `${visMinX},${visMinY},${visMaxX},${visMaxY}`;

    const furnaceKey = getFurnaceLitSignature(this.furnaces);
    const sunLevel = this.dayTimeInfo?.sunLevel ?? 15;
    const nightFactor = this.dayTimeInfo?.nightFactor ?? 0;
    const portalReady = Boolean(
      this.heavenPortal && !this.heavenPortal.destroyed && this.heavenPortal.visible && this.heavenPortal.isReady()
    );
    const portalKey = portalReady ? `${this.heavenPortal.x},${this.heavenPortal.y}` : '';

    const gridDirty =
      this.lightDirty ||
      playerKey !== this.lastLightPlayerKey ||
      camKey !== this.lastLightCamKey ||
      furnaceKey !== this.lastLightFurnaceKey ||
      portalKey !== this.lastLightPortalKey ||
      sunLevel !== this.lastLightSunLevel;

    if (gridDirty) {
      this.lightDirty = false;
      this.lastLightPlayerKey = playerKey;
      this.lastLightCamKey = camKey;
      this.lastLightFurnaceKey = furnaceKey;
      this.lastLightPortalKey = portalKey;
      this.lastLightSunLevel = sunLevel;

      const pad = LIGHT_COMPUTE_PAD_TILES;
      const bounds = {
        minX: Math.max(0, visMinX - pad),
        maxX: Math.min(WORLD_TILES_W - 1, visMaxX + pad),
        minY: Math.max(0, visMinY - pad),
        maxY: Math.min(WORLD_TILES_H - 1, visMaxY + pad),
      };
      this.lastLightBounds = bounds;

      const extraLights = [];
      if (portalReady) {
        const c = this.heavenPortal.getCenter();
        extraLights.push({
          col: Math.floor(c.x / TILE_SIZE),
          row: Math.floor(c.y / TILE_SIZE),
          level: LIGHT_PORTAL_LEVEL,
        });
      }

      computeLightGrid(this.worldData, WORLD_TILES_W, WORLD_TILES_H, {
        playerCol: pCol,
        playerRow: pRow,
        furnaces: this.furnaces,
        extraLights,
        sunLevel,
        activeBounds: bounds,
        out: this.lightGrid,
      });

      this.syncTreeLightingTint();
      this.events.emit('lighting-updated', { bounds, lightGrid: this.lightGrid });
    }

    // Lightmap 2x2 piksel hanya dirender ulang saat grid, kamera (>=2px), pemain (>=2px), atau malam berubah
    const camX = Math.floor(view.x);
    const camY = Math.floor(view.y);
    const nfBucket = Math.round(nightFactor * 20);
    const renderKey = `${Math.floor(camX / 2)},${Math.floor(camY / 2)},${Math.floor(this.player.body.center.x / 2)},${Math.floor(this.player.body.center.y / 2)},${nfBucket}`;

    if (gridDirty || renderKey !== this.lastLightRenderKey) {
      this.lastLightRenderKey = renderKey;
      const pointLights = this.collectVisiblePointLights(visMinX, visMaxX, visMinY, visMaxY, pCol, pRow, nightFactor);
      this.lightMapRenderer.render({
        camX,
        camY,
        worldData: this.worldData,
        wallData: this.wallData,
        lightGrid: this.lightGrid,
        worldW: WORLD_TILES_W,
        worldH: WORLD_TILES_H,
        nightFactor,
        pointLights,
      });
    }

    this.syncEntityVisibilityToLight();
  }

  syncTreeLightingTint() {
    const nightFactor = this.dayTimeInfo?.nightFactor ?? 0;
    const useTint = nightFactor > 0.02;
    const tintColor = useTint ? lerpColorInt(0xffffff, 0x7c86a8, nightFactor) : 0xffffff;
    if (this.trunkSprites) {
      for (const entry of this.trunkSprites) {
        if (!entry?.sprite) continue;
        if (useTint) entry.sprite.setTint(tintColor);
        else entry.sprite.clearTint();
      }
    }
    if (this.canopySprites) {
      for (const entry of this.canopySprites) {
        if (!entry?.sprite) continue;
        if (useTint) entry.sprite.setTint(tintColor);
        else entry.sprite.clearTint();
      }
    }
  }

  syncEntityVisibilityToLight() {
    if (!this.lightGrid) return;
    if (this.enemies) {
      for (const enemy of this.enemies.values()) {
        if (!enemy || enemy.destroyed || !enemy.sprite) continue;
        const body = enemy.sprite.body;
        const wx = body ? body.center.x : enemy.sprite.x;
        const wy = body ? body.center.y : enemy.sprite.y;
        const lit = isPositionLit(this.lightGrid, WORLD_TILES_W, WORLD_TILES_H, wx, wy, TILE_SIZE, LIGHT_ENTITY_VISIBLE_MIN);
        enemy.sprite.setVisible(lit);
      }
    }
    if (this.drops) {
      for (const drop of this.drops) {
        if (!drop || !drop.sprite) continue;
        const lit = isPositionLit(
          this.lightGrid,
          WORLD_TILES_W,
          WORLD_TILES_H,
          drop.sprite.x,
          drop.sprite.y,
          TILE_SIZE,
          LIGHT_ENTITY_VISIBLE_MIN
        );
        drop.sprite.setVisible(lit);
      }
    }
  }

  update(time, delta) {
    const { cursors: c, keys: k, player } = this;
    const dt = Math.min(0.1, delta / 1000);
    const clockStepMs = clampClockStep(delta, GAME_CLOCK_MAX_STEP_MS);
    this.gameClockMs += clockStepMs;
    this.dayTimeInfo = getDayTimeInfo(this.gameClockMs + (this.timeOffsetMs || 0));
    if (this.skyRenderer && this.dimension === 'overworld') {
      this.skyRenderer.update(dt, this.dayTimeInfo);
    }
    this.requestAutosave({ immediate: false });
    if (this.furnaces && this.furnaces.size > 0) {
      stepAllFurnaces(this.furnaces, clockStepMs / 1000);
    }
    this.updateLighting();
    this.stepActiveBombs();
    this.cropCheckAccMs += clockStepMs;
    if (this.cropCheckAccMs >= CROP_CHECK_INTERVAL_MS) {
      this.cropCheckAccMs %= CROP_CHECK_INTERVAL_MS;
      this.syncCropStages();
    }
    if (DEBUG_PHYSICS && Phaser.Input.Keyboard.JustDown(k.G)) {
      const speed = CROP_GROW_SPEED > 0 ? CROP_GROW_SPEED : 1;
      this.gameClockMs += (DEBUG_TIME_SKIP_SEC * 1000) / speed;
      this.syncCropStages();
    }
    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.jumpAnimTimer = Math.max(0, this.jumpAnimTimer - dt);

    if (this.portalTransition) {
      this.updatePortalTransition(dt);
      this.updateHeavenAtmosphere(dt);
      return;
    }

    if (DEBUG_PHYSICS) {
      if (Phaser.Input.Keyboard.JustDown(k.Z)) {
        this.damagePlayer(10, player.body.center.x - 16);
      }
      if (Phaser.Input.Keyboard.JustDown(k.K)) {
        this.damagePlayer(PLAYER_MAX_HP * 2, player.body.center.x);
      }
      if (Phaser.Input.Keyboard.JustDown(k.X)) {
        this.playerHealth = heal(this.playerHealth, 25);
      }
      if (Phaser.Input.Keyboard.JustDown(k.V)) {
        const facing = player.flipX ? -1 : 1;
        this.spawnEnemy('dummy', player.body.center.x + facing * DUMMY_SPAWN_OFFSET_PX, player.body.center.y);
      }
      if (Phaser.Input.Keyboard.JustDown(k.L)) {
        const ptr = this.input.activePointer;
        const wx = ptr?.worldX;
        const wy = ptr?.worldY;
        const col = Number.isFinite(wx) ? Math.floor(wx / TILE_SIZE) : -1;
        const row = Number.isFinite(wy) ? Math.floor(wy / TILE_SIZE) : -1;
        const cursorIsAir =
          row >= 0 && row < WORLD_TILES_H && col >= 0 && col < WORLD_TILES_W && this.worldData[row][col] === TILE_AIR;
        if (cursorIsAir) {
          this.spawnEnemy('slime', wx, wy);
        } else {
          const facing = player.flipX ? -1 : 1;
          this.spawnEnemy('slime', player.body.center.x + facing * DUMMY_SPAWN_OFFSET_PX, player.body.center.y);
        }
      }
      if (Phaser.Input.Keyboard.JustDown(k.B)) {
        this.clearAllEnemies();
      }
      if (Phaser.Input.Keyboard.JustDown(k.T)) {
        this.spawnerEnabled = !this.spawnerEnabled;
      }
      if (Phaser.Input.Keyboard.JustDown(k.U)) {
        this.earnCoins(50);
        this.coinDebugMsg = '';
      }
      if (Phaser.Input.Keyboard.JustDown(k.J)) {
        const spendRes = this.spendCoins(30);
        this.coinDebugMsg = spendRes.ok ? '' : ' (kurang)';
      }
      if (Phaser.Input.Keyboard.JustDown(k.C)) {
        const ptr = this.input.activePointer;
        const wx = ptr?.worldX;
        const wy = ptr?.worldY;
        const col = Number.isFinite(wx) ? Math.floor(wx / TILE_SIZE) : -1;
        const row = Number.isFinite(wy) ? Math.floor(wy / TILE_SIZE) : -1;
        const cursorIsAir =
          row >= 0 && row < WORLD_TILES_H && col >= 0 && col < WORLD_TILES_W && this.worldData[row][col] === TILE_AIR;
        if (cursorIsAir) {
          this.spawnEnemy('cave_bat', wx, wy);
        } else {
          const facing = player.flipX ? -1 : 1;
          this.spawnEnemy(
            'cave_bat',
            player.body.center.x + facing * DUMMY_SPAWN_OFFSET_PX,
            player.body.center.y - TILE_SIZE * 3
          );
        }
      }
    }

    this.checkCoinChange();

    const baseRegen = getRegenConfig(this.getActiveAccessoryIds());
    let regenDelayMs = baseRegen.delayMs;
    let regenPerSec = baseRegen.perSec;
    if (this.consumableRegenBonus) {
      if (this.gameClockMs < this.consumableRegenBonus.untilMs) {
        regenDelayMs = 0;
        regenPerSec += this.consumableRegenBonus.perSec;
      } else {
        this.consumableRegenBonus = null;
      }
    }
    const nextHealth = stepRegen(this.playerHealth, this.gameClockMs, dt, {
      delayMs: regenDelayMs,
      perSec: regenPerSec,
    });
    if (nextHealth !== this.playerHealth) {
      this.playerHealth = nextHealth;
    }

    if (this.gameClockMs < this.hurtTintUntilMs) {
      player.setTint(0xd84838);
    } else if (player.isTinted) {
      player.clearTint();
    }

    const blinkVisible = isBlinkVisible(
      this.gameClockMs,
      this.playerHealth.invulnUntilMs,
      PLAYER_BLINK_PERIOD_MS
    );
    const targetAlpha = isDead(this.playerHealth) ? 1 : (blinkVisible ? 1 : 0.35);
    if (player.alpha !== targetAlpha) {
      player.setAlpha(targetAlpha);
    }

    if (isDead(this.playerHealth)) {
      player.setVelocityX(0);
      this.swingState = createSwingState();
      this.swingItemId = null;
      this.swingImpactEmitted = false;
      this.swingBufferUntilMs = 0;
      this.swingLastResult = { started: false, completed: false, progress: 0, prevProgress: 0 };
      this.pokeTimer = 0;
      resetMiningState(this.miningState);
      this.resetCropRemoveState();
      this.targetOverlay.clear();
      this.updateCropHoverLabel(true, true, false, -1, -1, null);
      this.merchant?.update({ canShowPrompt: false });
      this.merchantNear = false;
      if (this.heldItemImage) {
        this.heldItemImage.setVisible(false);
      }
      if (this.stance !== 'crouch') {
        player.anims.stop();
        player.setTexture('player', 14);
      }
      if (this.gameOverAtMs !== null && this.gameClockMs >= this.gameOverAtMs) {
        this.gameOverAtMs = null;
        this.openGameOverOverlay();
        return;
      }
      this.updateDrops(time, dt);
      this.updateEnemies(dt);
      this.updateDamageTexts();
      this.updateDustParticles(dt);
      this.updateLeafParticles(dt);
      this.updateAttackDebugOverlay();
      if (DEBUG_PHYSICS && this.stanceDebugText) {
        const invulnRem = Math.max(0, (this.playerHealth.invulnUntilMs - this.gameClockMs) / 1000).toFixed(1);
        this.stanceDebugText.setText(
          `stance: ${this.stance}\nhp: ${this.playerHealth.hp}/${this.playerHealth.max} invuln: ${invulnRem}s\n${this.formatEnemyDebugText()}`
        );
      }
      return;
    }

    const uiForKeys = this.scene.get('UI');
    const uiBlocksHotbarKeys = Boolean(
      uiForKeys &&
      (uiForKeys.panelOpen ||
        uiForKeys.guideBookPanel?.isOpen ||
        uiForKeys.shopPanel?.isOpen ||
        uiForKeys.mapPanel?.isOpen)
    );
    if (!uiBlocksHotbarKeys) {
      for (let i = 0; i < this.numKeys.length; i++) {
        if (Phaser.Input.Keyboard.JustDown(this.numKeys[i])) {
          const idx = slotFromKeyNumber(i + 1);
          if (idx !== null) this.selectHotbarSlot(idx);
        }
      }
    }

    const onGround = player.body.blocked.down;
    const guideBookOpen = Boolean(this.scene.get('UI')?.guideBookPanel?.isOpen);
    const crouchHeld = !guideBookOpen && (c.down.isDown || k.S.isDown);
    const isTileSolid = (id) => Boolean(TILE_BY_ID[id]?.solid);
    const standAllowed = this.dimension === 'heaven'
      ? true
      : canStand(
        this.worldData,
        player.body.center.x,
        player.body.bottom,
        PLAYER_BODY_W,
        PLAYER_BODY_H,
        TILE_SIZE,
        isTileSolid
      );
    const next = nextStance({
      stance: this.stance,
      onGround,
      crouchHeld,
      canStand: standAllowed,
    });
    if (next !== this.stance) {
      this.stance = next;
      if (this.stance === 'crouch') {
        this.jumpAnimTimer = 0;
      }
      this.applyPlayerHitbox(this.stance, player.flipX);
    }
    if (DEBUG_PHYSICS && this.stanceDebugText) {
      this.stanceDebugText.setText(`stance: ${this.stance}`);
    }

    const hurtLocked = this.gameClockMs < this.hurtControlLockUntilMs;
    const controlLocked = hurtLocked || guideBookOpen;
    const dir = controlLocked
      ? 0
      : (c.right.isDown || k.D.isDown ? 1 : 0) - (c.left.isDown || k.A.isDown ? 1 : 0);
    const inLeavesNow = this.isPlayerInLeaves();
    const leafFactors = getLeafMovementFactors({
      inLeaves: inLeavesNow,
      moveFactor: LEAF_MOVE_FACTOR,
      jumpFactor: LEAF_JUMP_FACTOR,
      fallFactor: LEAF_FALL_FACTOR,
    });
    const moveSpeed = getMoveSpeed(this.stance, PLAYER_SPEED, CRAWL_SPEED_FACTOR) * leafFactors.move;
    if (guideBookOpen && !hurtLocked) {
      player.setVelocityX(0);
    } else if (!controlLocked) {
      const nextVx = stepHorizontalVelocity({
        currentVx: player.body.velocity.x,
        targetVx: dir * moveSpeed,
        dtSec: dt,
        onGround,
        groundAccel: PLAYER_GROUND_ACCEL,
        groundDecel: PLAYER_GROUND_DECEL,
        airAccel: PLAYER_AIR_ACCEL,
        airDecel: PLAYER_AIR_DECEL,
      });
      player.setVelocityX(nextVx);
    }

    if (player.body.velocity.y < 0 && player.body.blocked.up) {
      const nudge = computeCeilingCornerNudge({
        bodyX: player.body.x,
        bodyY: player.body.y,
        bodyW: player.body.width,
        tileSize: TILE_SIZE,
        maxNudgePx: PLAYER_CORNER_NUDGE_PX,
        isSolidAt: (col, row) => {
          if (this.dimension === 'heaven') {
            return row >= HEAVEN_FLOOR_ROW;
          }
          if (col < 0 || col >= WORLD_TILES_W || row < 0 || row >= WORLD_TILES_H) return true;
          return isTileSolid(this.worldData[row][col]);
        },
      });
      if (nudge !== 0) {
        player.x += nudge;
      }
    }

    const pointer = this.input.activePointer;
    const worldPoint = pointer.positionToCamera(this.cameras.main);
    const leftDown = pointer.leftButtonDown();
    const rightDown = pointer.rightButtonDown();
    const leftJustDown = leftDown && !this.prevLeftDown;
    this.prevLeftDown = leftDown;

    const overUI = this.isPointerOverUI(pointer);
    const holdingItem = this.isHoldingItem();

    if (leftJustDown && overUI && !holdingItem) {
      const hitIdx = hitTestHotbar(this.hotbarLayout, pointer.x, pointer.y);
      if (hitIdx !== -1) {
        this.selectHotbarSlot(hitIdx);
      }
    }

    if (!overUI && !holdingItem && (leftDown || rightDown)) {
      this.setPlayerFacing(worldPoint.x < player.body.center.x);
    } else if (dir !== 0) {
      this.setPlayerFacing(dir < 0);
    }

    if (this.muteToastTimer > 0) {
      this.muteToastTimer = Math.max(0, this.muteToastTimer - dt);
      if (this.muteToastTimer === 0 && this.muteToastText) {
        this.muteToastText.setVisible(false);
      }
    }
    if (Phaser.Input.Keyboard.JustDown(k.N) && this.sfx) {
      const nextMuted = !this.sfx.isMuted();
      this.sfx.setMuted(nextMuted);
      if (this.muteToastText) {
        this.muteToastText.setText(`Suara: ${nextMuted ? 'mati' : 'nyala'}`).setVisible(true);
        this.muteToastTimer = 1.2;
      }
    }
    if (k.F5 && Phaser.Input.Keyboard.JustDown(k.F5)) {
      const ok = this.saveToLocalStorage();
      if (this.muteToastText) {
        this.muteToastText.setText(ok ? 'Game tersimpan' : 'Gagal menyimpan').setVisible(true);
        this.muteToastTimer = 1.4;
      }
    }
    if (k.F9 && Phaser.Input.Keyboard.JustDown(k.F9)) {
      const ok = this.loadFromLocalStorage();
      if (this.muteToastText) {
        this.muteToastText.setText(ok ? 'Game dimuat' : 'Save belum ada').setVisible(true);
        this.muteToastTimer = 1.4;
      }
    }

    if (k.P && Phaser.Input.Keyboard.JustDown(k.P) && !uiBlocksHotbarKeys) {
      this.spawnHeavenPortal();
    }
    this.updateHeavenPortal(dt, uiBlocksHotbarKeys);
    this.updateHeavenAtmosphere(dt);

    if (this.dimension === 'overworld' && this.merchant && !this.merchant.destroyed) {
      const uiSceneForMerchant = this.scene.get('UI');
      const playerRectForMerchant = {
        x: player.body.x,
        y: player.body.y,
        w: player.body.width,
        h: player.body.height,
      };
      this.merchantNear = isPlayerNearMerchant(
        playerRectForMerchant,
        this.merchant.getRect(),
        MERCHANT_INTERACT_RANGE_PX
      );
      const canInteractMerchant = canInteractWithMerchant({
        near: this.merchantNear,
        isDead: isDead(this.playerHealth),
        panelOpen: Boolean(
          uiSceneForMerchant?.panelOpen ||
          uiSceneForMerchant?.shopPanel?.isOpen ||
          uiSceneForMerchant?.mapPanel?.isOpen ||
          this.gameClockMs < this.shopCloseCooldownUntilMs
        ),
        isDeadFlow: this.isDeadFlow,
      });
      this.merchant.update({
        canShowPrompt: canInteractMerchant,
        playerCenterX: player.body.center.x,
      });
      const fJustDown = Phaser.Input.Keyboard.JustDown(k.F);
      if (canInteractMerchant && fJustDown) {
        this.sfx?.play('ui_open');
        this.merchant.interact();
      }
    }

    const crouchHeldForWall = k.S.isDown || c.down.isDown;
    const wallSlideRes = stepWallSlide({
      wallState: this.wallSlideState,
      fallState: this.fallState,
      onGround,
      velY: player.body.velocity.y,
      crouchHeld: crouchHeldForWall,
      moveDir: controlLocked ? 0 : dir,
      touchingLeft: Boolean(player.body.blocked.left),
      touchingRight: Boolean(player.body.blocked.right),
      inLeaves: inLeavesNow,
      feetY: player.body.bottom,
      tileSize: TILE_SIZE,
      safeTiles: FALL_SAFE_TILES,
      damagePerTile: FALL_DAMAGE_PER_TILE,
      baseMaxFallSpeed: LEAF_BASE_MAX_FALL_SPEED,
      slideSpeedFactor: WALL_SLIDE_FALL_FACTOR,
    });
    if (wallSlideRes.grabDamage > 0) {
      this.damagePlayer(wallSlideRes.grabDamage, player.body.center.x, {
        sourceKind: 'fall',
        ignoreDefense: true,
        noKnockback: true,
      });
    } else if (wallSlideRes.landDamage > 0) {
      this.damagePlayer(wallSlideRes.landDamage, player.body.center.x, {
        sourceKind: 'fall',
        ignoreDefense: true,
        noKnockback: true,
      });
    }

    const wallSlideActive = wallSlideRes.active && !this.isDeadFlow && this.gameClockMs >= this.hurtAnimUntilMs;
    if (wallSlideActive) {
      if (player.body.velocity.y > wallSlideRes.clampedVelY) {
        player.setVelocityY(wallSlideRes.clampedVelY);
      }
      this.setPlayerFacing(wallSlideRes.wallDir < 0);
      this.jumpAnimTimer = 0;

      if (this.wallSlideSprite) {
        const wsCenterX = getWallSlideSpriteCenterX({
          bodyLeft: player.body.left,
          bodyRight: player.body.right,
          wallDir: wallSlideRes.wallDir,
          frameW: PLAYER_W,
          contactX: WALL_SLIDE_CONTACT_X,
        });
        this.wallSlideSprite.setPosition(wsCenterX, player.y);
        this.wallSlideSprite.setFlipX(wallSlideRes.wallDir < 0);
        this.wallSlideSprite.setAlpha(player.alpha);
        if (this.gameClockMs < this.hurtTintUntilMs) {
          this.wallSlideSprite.setTint(0xd84838);
        } else {
          this.wallSlideSprite.clearTint();
        }
        this.wallSlideSprite.setVisible(true);
        this.wallSlideSprite.anims.play('player-wall-slide', true);
        player.setVisible(false);
      }

      const dustPoint = getWallSlideDustPoint({
        bodyLeft: player.body.left,
        bodyRight: player.body.right,
        spriteTopY: player.y - PLAYER_H / 2,
        wallDir: wallSlideRes.wallDir,
        footY: WALL_SLIDE_DUST_FOOT_Y,
      });
      this.wallSlideDustTimer -= dt;
      if (this.wallSlideDustTimer <= 0) {
        const wallTileId = this.getWallContactTileId(wallSlideRes.wallDir, dustPoint.y);
        this.spawnWallSlideDust(dustPoint.x, dustPoint.y, wallTileId, wallSlideRes.wallDir);
        this.wallSlideDustTimer = WALL_SLIDE_DUST_INTERVAL_SEC;
      }

      this.wallSlideSfxTimer -= dt;
      if (this.wallSlideSfxTimer <= 0 && this.sfx) {
        this.sfx.play('wall_slide', { volume: 0.75, pitch: pickPitch(Math.random, 1, 0.08) });
        this.wallSlideSfxTimer = WALL_SLIDE_SFX_INTERVAL_SEC;
      }
    } else {
      if (this.wallSlideSprite?.visible) {
        this.wallSlideSprite.setVisible(false);
      }
      if (!player.visible) {
        player.setVisible(true);
      }
      this.wallSlideDustTimer = 0;
      this.wallSlideSfxTimer = 0;
    }

    this.syncArmorOverlays();

    if (!this.prevOnGround && onGround && this.sfx) {
      const vol = getLandVolume(this.prevVelY);
      if (vol > 0) {
        this.sfx.play('land', { volume: vol, pitch: pickPitch(Math.random, 1, 0.06) });
      }
    }

    if (onGround && Math.abs(player.body.velocity.x) > 1 && this.sfx) {
      const dx = player.body.center.x - this.prevPlayerX;
      const interval = getStepInterval({ stance: this.stance, baseDistancePx: SFX_STEP_DISTANCE_PX });
      const res = stepAccumulator(this.stepAcc, dx, interval);
      this.stepAcc = res.acc;
      if (res.stepped) {
        const footCol = Math.floor(player.body.center.x / TILE_SIZE);
        const footRow = Math.floor((player.body.bottom + 2) / TILE_SIZE);
        const footTileId =
          footCol >= 0 && footCol < WORLD_TILES_W && footRow >= 0 && footRow < WORLD_TILES_H
            ? this.worldData[footRow][footCol]
            : -1;
        const stepName = getStepSoundName(getTileMaterial(footTileId));
        const stepVol = this.stance === 'crouch' ? 0.5 : 0.9;
        this.sfx.play(stepName, { volume: stepVol, pitch: pickPitch(Math.random, 1, 0.1) });
      }
    } else if (!onGround) {
      this.stepAcc = 0;
    }

    this.prevOnGround = onGround;
    this.prevVelY = player.body.velocity.y;
    this.prevPlayerX = player.body.center.x;

    const wantJump = c.up.isDown || k.W.isDown || k.SPACE.isDown;
    if (!controlLocked && wantJump && canJump(this.stance, onGround)) {
      player.setVelocityY(-PLAYER_JUMP * leafFactors.jump);
      this.jumpAnimTimer = JUMP_ANIM_MIN_TIME;
      this.sfx?.play('jump', { pitch: pickPitch(Math.random, 1, 0.05) });
    }

    const uiScene = this.scene.get('UI');
    const panelOpen = Boolean(uiScene && (uiScene.panelOpen || uiScene.shopPanel?.isOpen || uiScene.mapPanel?.isOpen));
    const equippedSlot = this.inventory.slots[this.selectedSlot];
    const equippedItemId = equippedSlot?.itemId ?? null;
    const equippedItemDef = equippedItemId ? ITEMS[equippedItemId] : null;
    const isCrouch = this.stance === 'crouch';

    const rawWantSwing = shouldSwing({
      style: equippedItemDef?.heldStyle ?? null,
      leftDown,
      overUI,
      panelOpen,
      holdingItem,
    });
    if (leftJustDown && rawWantSwing && this.swingState.active) {
      this.swingBufferUntilMs = this.gameClockMs + SWING_INPUT_BUFFER_MS;
    } else if (this.swingBufferUntilMs > 0 && this.gameClockMs > this.swingBufferUntilMs) {
      this.swingBufferUntilMs = 0;
    }
    const bufferValid = this.swingBufferUntilMs > 0 && this.gameClockMs <= this.swingBufferUntilMs;
    const canChain = shouldSwing({
      style: equippedItemDef?.heldStyle ?? null,
      leftDown: leftDown || bufferValid,
      overUI,
      panelOpen,
      holdingItem,
    });
    const wantSwing = this.swingState.active ? canChain : rawWantSwing;

    const lockedItemDef = this.swingState.active && this.swingItemId ? ITEMS[this.swingItemId] : equippedItemDef;
    const activeSwingTime = getEffectiveSwingTime(lockedItemDef, DEFAULT_SWING_TIME);
    const stepRes = stepSwingState(this.swingState, {
      wantSwing,
      dtSec: dt,
      swingTime: activeSwingTime,
    });
    this.swingState = stepRes.state;
    this.swingLastResult = stepRes;

    const swingVisualActive = this.swingState.active || stepRes.completed;
    let activeItemDef = lockedItemDef;
    if (stepRes.started) {
      this.swingItemId = equippedItemId;
      activeItemDef = equippedItemDef;
      if (bufferValid) {
        this.swingBufferUntilMs = 0;
      }
    } else if (!this.swingState.active) {
      this.swingItemId = null;
    }

    const swinging = swingVisualActive;
    this.pokeTimer = Math.max(0, this.pokeTimer - dt);

    const idle = isFloatIdle({
      onGround,
      speedX: player.body.velocity.x,
      swinging,
      poking: this.pokeTimer > 0,
      jumpAnimActive: this.jumpAnimTimer > 0,
    });
    this.floatWeight = stepFloatWeight(this.floatWeight, idle, dt, HELD_FLOAT_BLEND_TIME);
    if (this.floatWeight > 0) {
      this.floatTime += dt;
    } else {
      this.floatTime = 0;
    }
    if (DEBUG_PHYSICS && this.stanceDebugText) {
      const cropCount = Object.keys(this.cropState?.crops ?? {}).length;
      const clockSec = (this.gameClockMs / 1000).toFixed(1);
      const invulnRem = Math.max(0, (this.playerHealth.invulnUntilMs - this.gameClockMs) / 1000).toFixed(1);
      const swingLabel = this.swingState.active ? 'active' : 'idle';
      this.stanceDebugText.setText(
        `stance: ${this.stance}\nhp: ${this.playerHealth.hp}/${this.playerHealth.max} invuln: ${invulnRem}s\ncoins: ${getCoinCount(this.inventory)}${this.coinDebugMsg}\n${this.formatEnemyDebugText()}\n${this.formatSpawnerDebugText()}\nswing: ${swingLabel} progress ${stepRes.progress.toFixed(2)} cycle ${this.swingState.cycle}\nfloat: weight ${this.floatWeight.toFixed(2)}\nclock: ${clockSec}s | crops: ${cropCount}`
      );
    }

    if (!isCrouch && this.gameClockMs < this.hurtAnimUntilMs) {
      player.anims.stop();
      player.setTexture('player', 14);
    } else if (this.swingState.active && !isCrouch) {
      const animSwingTime = getEffectiveSwingTime(activeItemDef, DEFAULT_SWING_TIME);
      const attackAnim = this.anims.get('attack');
      if (attackAnim) {
        attackAnim.frameRate = 4 / animSwingTime;
      }
      if (stepRes.started) {
        player.anims.stop();
        player.anims.play('attack', false);
      } else if (player.anims.currentAnim?.key !== 'attack') {
        player.anims.play('attack', false);
      }
    } else if (!isCrouch && this.pokeTimer > 0) {
      const pokeProgress = Math.max(0, Math.min(1, 1 - this.pokeTimer / PLACE_POKE_TIME));
      const pokeFrame = 10 + Math.min(2, Math.floor(pokeProgress * 3));
      player.anims.stop();
      player.setTexture('player', pokeFrame);
    } else if (isCrouch) {
      this.jumpAnimTimer = 0;
      if (onGround && dir !== 0) {
        player.anims.play('crawl', true);
      } else {
        player.anims.play('crouch_idle', true);
      }
    } else if (this.jumpAnimTimer > 0) {
      player.anims.play('player-jump', true);
    } else if (!onGround) {
      player.anims.play(player.body.velocity.y < 0 ? 'player-jump' : 'player-fall', true);
    } else if (dir !== 0) {
      player.anims.play('player-walk', true);
    } else {
      player.anims.play('player-idle', true);
    }

    const expectedBox = this.getHitboxMetrics(this.stance);
    const expectedOffsetX = player.flipX ? PLAYER_W - expectedBox.w - expectedBox.offsetX : expectedBox.offsetX;
    if (
      player.body.width !== expectedBox.w ||
      player.body.height !== expectedBox.h ||
      player.body.offset.x !== expectedOffsetX ||
      player.body.offset.y !== expectedBox.offsetY
    ) {
      this.applyPlayerHitbox(this.stance, player.flipX);
    }

    if (this.dimension === 'overworld') {
      this.updateDrops(time, dt);
      this.updateEnemies(dt);
      if (this.spawnerEnabled && shouldCheckSpawn(this.gameClockMs, this.lastSpawnCheckMs, SPAWN_CHECK_INTERVAL_MS, this.spawnGraceUntilMs)) {
        this.lastSpawnCheckMs = this.gameClockMs;
        this.runSpawnCheck({ ignoreGrace: false, forceChance: false });
      }
      if (this.gameClockMs - this.lastDespawnCheckMs >= DESPAWN_CHECK_INTERVAL_MS) {
        this.lastDespawnCheckMs = this.gameClockMs;
        this.runDespawnCheck();
      }
      this.updateTreeCanopies(dt);
    }
    this.updateDamageTexts();
    this.updateDustParticles(dt);
    this.updateLeafParticles(dt);
    this.updateAttackDebugOverlay();

    let hasValidDigTarget = false;

    if (this.dimension === 'heaven' || overUI || holdingItem) {
      resetMiningState(this.miningState);
      this.resetCropRemoveState();
      this.targetOverlay.clear();
      this.updateCropHoverLabel(true, true, false, -1, -1, null);
      this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, hasValidDigTarget, TILE_AIR);
      this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
      return;
    }

    const { col, row } = getTileAtPoint(worldPoint.x, worldPoint.y, TILE_SIZE);
    const inBounds = col >= 0 && col < WORLD_TILES_W && row >= 0 && row < WORLD_TILES_H;
    const tileId = inBounds ? this.worldData[row][col] : TILE_AIR;
    const isAir = tileId === TILE_AIR;
    const inReach =
      inBounds && isInReach(player.body.center.x, player.body.center.y, col, row, REACH_TILES, TILE_SIZE);
    const seedCropId = equippedItemDef?.plantsCrop ?? null;
    const seedCropDef = seedCropId ? CROPS[seedCropId] : null;
    const cropHere = isAir && inBounds ? getCropAt(this.cropState, col, row) : null;
    this.updateCropHoverLabel(overUI, holdingItem, inBounds, col, row, cropHere);

    if (isAir) {
      resetMiningState(this.miningState);

      if (cropHere && inReach && leftDown) {
        const cropDef = CROPS[cropHere.cropId];
        const action = cropDef
          ? getCropAction(cropHere, cropDef, this.gameClockMs, CROP_GROW_SPEED)
          : 'uproot';
        const actionTime = getCropActionTime(action, { CROP_HARVEST_TIME, CROP_REMOVE_TIME });
        const mature = action === 'harvest';
        if (this.cropRemoveState.col !== col || this.cropRemoveState.row !== row) {
          this.cropRemoveState.col = col;
          this.cropRemoveState.row = row;
          this.cropRemoveState.progress = 0;
        }
        this.cropRemoveState.progress += dt;
        const ratio = Math.min(1, this.cropRemoveState.progress / actionTime);
        if (this.cropRemoveState.progress >= actionTime) {
          if (action === 'harvest') {
            this.harvestCrop(col, row);
          } else {
            this.uprootCrop(col, row, true);
          }
          this.resetCropRemoveState();
          this.updateCropHoverLabel(overUI, holdingItem, inBounds, col, row, null);
          this.drawTargetOverlay(col, row, true, true, false, 0);
        } else {
          this.drawTargetOverlay(col, row, true, mature, true, ratio);
        }
        this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, hasValidDigTarget, TILE_AIR);
        this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
        return;
      }

      this.resetCropRemoveState();

      if (seedCropDef) {
        this.handleSeedInteraction(col, row, inBounds, rightDown, equippedSlot, seedCropDef);
        this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, hasValidDigTarget, TILE_AIR);
        this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
        return;
      }

      if (cropHere && inReach) {
        const cropDef = CROPS[cropHere.cropId];
        const mature = cropDef ? isCropMature(cropHere, cropDef, this.gameClockMs, CROP_GROW_SPEED) : false;
        this.drawTargetOverlay(col, row, true, mature, true, 0);
        this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, hasValidDigTarget, TILE_AIR);
        this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
        return;
      }

      const playerRect = {
        x: player.body.x,
        y: player.body.y,
        w: player.body.width,
        h: player.body.height,
      };
      const placeTileId =
        equippedItemDef && equippedItemDef.placesTile !== undefined
          ? equippedItemDef.placesTile
          : null;
      const isCropBlocked = (c, r) => Boolean(getCropAt(this.cropState, c, r));
      const canPlaceNow =
        inBounds &&
        inReach &&
        placeTileId !== null &&
        equippedSlot.count >= 1 &&
        canPlace(this.worldData, col, row, [playerRect, ...getMerchantAvoidRects(this.merchant)], TILE_SIZE, isCropBlocked);

      if (rightDown && canPlaceNow && this.placeCooldown <= 0) {
        this.setTile(col, row, placeTileId);
        removeFromSlot(this.inventory, this.selectedSlot, 1);
        this.placeCooldown = PLACE_COOLDOWN;
        this.pokeTimer = PLACE_POKE_TIME;
        this.events.emit('place-poke');
        this.drawTargetOverlay(col, row, true, false, false, 0);
      } else {
        this.drawTargetOverlay(col, row, inBounds, true, canPlaceNow, 0);
      }
      this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, hasValidDigTarget, TILE_AIR);
      this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
      return;
    }

    this.resetCropRemoveState();

    if (rightDown && inBounds && inReach && tileId === TILES.workbench.id) {
      resetMiningState(this.miningState);
      if (this.placeCooldown <= 0) {
        this.placeCooldown = PLACE_COOLDOWN;
        this.events.emit('workbench-open', { col, row });
      }
      this.drawTargetOverlay(col, row, true, true, true, 0);
      this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, false, tileId);
      this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
      return;
    }

    if (rightDown && inBounds && inReach && tileId === TILES.furnace.id) {
      resetMiningState(this.miningState);
      if (this.placeCooldown <= 0) {
        this.placeCooldown = PLACE_COOLDOWN;
        this.events.emit('furnace-open', { col, row });
      }
      this.drawTargetOverlay(col, row, true, true, true, 0);
      this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, false, tileId);
      this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
      return;
    }

    if (rightDown && this.placeCooldown <= 0 && this.tryUseSpecialItem(equippedItemId, col, row, inBounds)) {
      resetMiningState(this.miningState);
      this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, false, tileId);
      this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
      return;
    }

    if (seedCropDef) {
      resetMiningState(this.miningState);
      this.handleSeedInteraction(col, row, inBounds, rightDown, equippedSlot, seedCropDef);
      this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, false, tileId);
      this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
      return;
    }

    if (equippedItemId === 'hoe') {
      const tillTarget = getTillTarget(
        this.worldData,
        col,
        row,
        inReach,
        (id) => TILE_BY_ID[id] ?? null
      );
      const tileDef = TILE_BY_ID[tileId] ?? null;
      if (
        tillTarget.reason === 'ok' ||
        tillTarget.reason === 'blocked_above' ||
        (tillTarget.reason === 'out_of_reach' && tileDef?.tillable)
      ) {
        resetMiningState(this.miningState);
        this.drawTargetOverlay(col, row, inBounds, false, tillTarget.valid, 0);
        this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, false, tileId);
        this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
        return;
      }
    }

    const tool = getToolByItemId(equippedItemId) ?? TOOLS.hand;
    const mineable = inBounds && canMine(tileId, tool, row, WORLD_TILES_H);
    const canDigNow = inBounds && inReach && mineable;
    hasValidDigTarget = canDigNow;

    if (leftDown && canDigNow) {
      const result = advanceMining(
        this.miningState,
        col,
        row,
        tileId,
        tool,
        dt,
        WORLD_TILES_H
      );
      if (result.broken) {
        if (tileId === TILES.trunk.id) {
          const fell = getFellResult(
            this.worldData,
            col,
            row,
            (id) => id === TILES.trunk.id,
            (id) => id === TILES.leaves.id,
            TREE_LEAF_SUPPORT_RADIUS
          );
          const treeCenterX = col * TILE_SIZE + TILE_SIZE / 2;
          const fallDir = getFellDirection(this.player?.x ?? treeCenterX, treeCenterX);
          for (const t of fell.trunks) {
            this.removeTile(t.col, t.row, false, false);
            this.spawnDrop(t.col, t.row, { itemId: 'wood', count: 1 });
          }
          for (const l of fell.leaves) {
            this.removeTile(l.col, l.row, false, false);
          }
          if (fell.trunks.length > 0) {
            this.spawnTreeFellEffect(fell, fallDir);
            this.syncTreeTrunks();
            this.events.emit('tile-broken', { tileId: TILES.trunk.id, col, row });
          }
        } else {
          const dropInfo = getDropForTile(tileId);
          const surfaceRowAtCol = this.surfaceRows?.[col] ?? row;
          const bonusDrops = getBonusDrops(TILE_BY_ID[tileId], Math.random, {
            depthFromSurface: row - surfaceRowAtCol,
          });
          this.removeTile(col, row, true);
          if (dropInfo) {
            this.spawnDrop(col, row, dropInfo);
          }
          for (const bonus of bonusDrops) {
            this.spawnDrop(col, row, bonus);
          }
        }
        this.drawTargetOverlay(col, row, true, true, false, 0);
      } else {
        this.drawTargetOverlay(col, row, true, false, true, result.ratio);
      }
    } else {
      resetMiningState(this.miningState);
      this.drawTargetOverlay(col, row, inBounds, false, canDigNow, 0);
    }

    this.emitSwingEvents(lockedItemDef, activeItemDef, stepRes, hasValidDigTarget, tileId);
    this.updateHeldItem(this.swingState.active ? activeItemDef : equippedItemDef, swinging, isCrouch, stepRes.progress);
  }

  emitSwingEvents(prevItemDef, nextItemDef, stepRes, hasTarget, tileId) {
    if (!stepRes) return;
    const { started, completed, progress, prevProgress } = stepRes;
    const wrapped = started && completed;
    const prevId = prevItemDef?.id ?? null;
    const prevStyle = prevItemDef?.heldStyle ?? 'hand';
    const nextId = nextItemDef?.id ?? null;
    const nextStyle = nextItemDef?.heldStyle ?? 'hand';

    if (wrapped) {
      if (!this.swingImpactEmitted && didCrossImpact(prevProgress, progress, SWING_IMPACT_AT, { wrapped: true })) {
        this.swingImpactEmitted = true;
        this.events.emit('swing-impact', {
          itemId: prevId,
          style: prevStyle,
          hasTarget,
          tileId,
        });
      }
      this.swingImpactEmitted = false;
      this.events.emit('swing-start', {
        itemId: nextId,
        style: nextStyle,
      });
      return;
    }

    if (started) {
      this.swingImpactEmitted = false;
      this.events.emit('swing-start', {
        itemId: nextId,
        style: nextStyle,
      });
    }

    if (
      !this.swingImpactEmitted &&
      (this.swingState.active || completed) &&
      didCrossImpact(prevProgress, progress, SWING_IMPACT_AT, { wrapped: false })
    ) {
      this.swingImpactEmitted = true;
      this.events.emit('swing-impact', {
        itemId: prevId,
        style: prevStyle,
        hasTarget,
        tileId,
      });
    }
  }

  updateHeldItem(itemDef, swinging, isCrouch, swingProgress = 0) {
    if (!this.heldItemImage) return;
    if (!itemDef || this.wallSlideState?.active) {
      this.heldItemImage.setVisible(false);
      return;
    }

    const sheetKey = this.player.texture?.key ?? 'player';
    const rawFrame = this.player.frame?.name;
    const frameIdx = Number.isNaN(Number(rawFrame)) ? 0 : Number(rawFrame);
    const baseAnchor = getAnchor(this.handAnchors, sheetKey, frameIdx, HAND_FALLBACK_ANCHOR);
    const poking = this.pokeTimer > 0;

    if (!shouldShowHeld({ anchor: baseAnchor, swinging, poking })) {
      this.heldItemImage.setVisible(false);
      return;
    }

    const anchor = { ...baseAnchor };

    this.heldItemImage.setAlpha(this.player.alpha);
    if (itemDef.iconFrame !== this.heldItemFrame) {
      this.heldItemImage.setFrame(itemDef.iconFrame);
      this.heldItemFrame = itemDef.iconFrame;
    }

    const facing = this.player.flipX ? -1 : 1;
    const topLeft = this.player.getTopLeft();
    const isToolOrWeapon = itemDef.heldStyle === 'tool' || itemDef.heldStyle === 'weapon';
    const scale = isToolOrWeapon ? HELD_TOOL_SCALE : HELD_BLOCK_SCALE;
    const t = getHeldTransform({
      frameLeft: topLeft.x,
      frameTop: topLeft.y,
      frameW: PLAYER_W,
      anchor,
      facing,
      grip: itemDef.grip ?? { x: 0.5, y: 0.5 },
    });

    const floatOffset = this.floatWeight > 0
      ? getFloatOffset(
          this.floatTime,
          HELD_FLOAT_AMPLITUDE_PX,
          HELD_FLOAT_PERIOD,
          HELD_FLOAT_ANGLE_DEG
        )
      : { dy: 0, dAngle: 0 };
    const floatDy = Math.round(floatOffset.dy * this.floatWeight);
    const floatAngle = (facing < 0 ? -floatOffset.dAngle : floatOffset.dAngle) * this.floatWeight;

    let crouchDx = 0;
    let crouchDy = 0;
    let crouchAngle = 0;
    if (isCrouch && (swinging || poking)) {
      const actionProgress = swinging
        ? swingProgress
        : Math.max(0, Math.min(1, 1 - this.pokeTimer / PLACE_POKE_TIME));
      const cSwing = getCrouchSwingTransform({
        progress: actionProgress,
        facing,
        startDeg: CROUCH_SWING_START_DEG,
        endDeg: CROUCH_SWING_END_DEG,
        thrustPx: CROUCH_SWING_THRUST_PX,
      });
      crouchDx = cSwing.dx;
      crouchDy = cSwing.dy;
      crouchAngle = cSwing.dAngleDeg;
    }

    this.heldItemImage.setVisible(true);
    this.heldItemImage.setOrigin(t.originX, t.originY);
    this.heldItemImage.setFlipX(t.flipX);
    this.heldItemImage.setScale(scale);
    this.heldItemImage.setAngle(t.angleDeg + crouchAngle + floatAngle);
    this.heldItemImage.setPosition(Math.round(t.x + crouchDx), Math.round(t.y + crouchDy) + floatDy);
    this.heldItemImage.setDepth(this.player.depth + 1);
  }

  playPickupSfx() {
    if (!this.sfx) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const diff = this.lastPickupMs === null ? null : nowMs - this.lastPickupMs;
    this.pickupPitchStep = getPickupPitchStep(
      diff,
      this.pickupPitchStep,
      SFX_PICKUP_MAX_STEP,
      SFX_PICKUP_CHAIN_MS
    );
    this.lastPickupMs = nowMs;
    const chainRatio = Math.pow(1.06, this.pickupPitchStep);
    this.sfx.play('pickup', { pitch: pickPitch(Math.random, chainRatio, 0.03) });
  }

  resetCropRemoveState() {
    if (!this.cropRemoveState) {
      this.cropRemoveState = { col: -1, row: -1, progress: 0 };
      return;
    }
    this.cropRemoveState.col = -1;
    this.cropRemoveState.row = -1;
    this.cropRemoveState.progress = 0;
  }

  getCropTexture(cropId, stage = 0) {
    const cropDef = CROPS[cropId];
    if (this.textures.exists('crops') && cropDef) {
      return { key: 'crops', frame: cropDef.frameBase + stage };
    }
    return { key: `crop_ph_${cropId}_${stage}`, frame: 0 };
  }

  createCropSprite(col, row, cropId, stage = 0) {
    const key = cellKey(col, row);
    this.destroyCropSprite(col, row);
    const tex = this.getCropTexture(cropId, stage);
    const x = Math.round((col + 0.5) * TILE_SIZE);
    const y = Math.round((row + 1) * TILE_SIZE) + CROP_SINK_PX;
    const sprite = this.add.image(x, y, tex.key, tex.frame);
    sprite.setOrigin(0.5, 1);
    sprite.setDepth(1);
    this.cropSprites.set(key, sprite);
    return sprite;
  }

  syncCropStages() {
    if (!this.cropState || !this.cropSprites) return;
    const { changes, stages } = diffCropStages(
      this.cropState,
      CROPS,
      this.cropPreviousStages,
      this.gameClockMs,
      CROP_GROW_SPEED
    );
    this.cropPreviousStages = stages;
    for (const change of changes) {
      const key = cellKey(change.col, change.row);
      const existing = this.cropSprites.get(key);
      const tex = this.getCropTexture(change.cropId, change.stage);
      if (existing) {
        existing.setTexture(tex.key, tex.frame);
      } else {
        this.createCropSprite(change.col, change.row, change.cropId, change.stage);
      }
    }
  }

  updateCropHoverLabel(overUI, holdingItem, inBounds, col, row, crop) {
    if (!this.cropHoverText) return;
    if (overUI || holdingItem || !inBounds || !crop) {
      if (this.cropHoverText.visible) {
        this.cropHoverText.setVisible(false);
      }
      return;
    }
    const cropDef = CROPS[crop.cropId];
    if (!cropDef) {
      this.cropHoverText.setVisible(false);
      return;
    }
    const name = ITEMS[cropDef.harvestItem]?.name ?? crop.cropId;
    const mature = isCropMature(crop, cropDef, this.gameClockMs, CROP_GROW_SPEED);
    let label;
    if (mature) {
      label = `${name} - siap panen\nklik kiri: panen`;
    } else {
      const stage = getCropStage(crop, cropDef, this.gameClockMs, CROP_GROW_SPEED);
      const remSec = getRemainingSec(crop, cropDef, this.gameClockMs, CROP_GROW_SPEED);
      label = `${name} - tahap ${stage + 1}/${cropDef.stageCount}\nmatang dalam ${remSec} dtk | klik kiri: cabut`;
    }
    if (label !== this.lastCropHoverText) {
      this.cropHoverText.setText(label);
      this.lastCropHoverText = label;
    }
    const x = Math.round((col + 0.5) * TILE_SIZE);
    const y = Math.round(row * TILE_SIZE - 4);
    this.cropHoverText.setPosition(x, y);
    if (!this.cropHoverText.visible) {
      this.cropHoverText.setVisible(true);
    }
  }

  destroyCropSprite(col, row) {
    if (!this.cropSprites) return;
    const key = cellKey(col, row);
    const existing = this.cropSprites.get(key);
    if (existing) {
      existing.destroy();
      this.cropSprites.delete(key);
    }
  }

  harvestCrop(col, row) {
    const existing = getCropAt(this.cropState, col, row);
    if (!existing) return null;
    const cropDef = CROPS[existing.cropId];
    if (!cropDef || !canHarvest(existing, cropDef, this.gameClockMs, CROP_GROW_SPEED)) {
      return null;
    }
    const removed = removeCrop(this.cropState, col, row);
    if (!removed) return null;
    if (this.cropPreviousStages) {
      delete this.cropPreviousStages[cellKey(col, row)];
    }
    this.destroyCropSprite(col, row);
    const drops = getHarvestDrops(cropDef, Math.random);
    for (const drop of drops) {
      this.spawnDrop(col, row, drop);
    }
    this.events.emit('crop-harvested', { col, row, cropId: removed.cropId });
    return removed;
  }

  uprootCrop(col, row, emitEvent = true) {
    const removed = removeCrop(this.cropState, col, row);
    if (!removed) return null;
    if (this.cropPreviousStages) {
      delete this.cropPreviousStages[cellKey(col, row)];
    }
    this.destroyCropSprite(col, row);
    const cropDef = CROPS[removed.cropId];
    if (cropDef?.seedItem) {
      this.spawnDrop(col, row, { itemId: cropDef.seedItem, count: 1 });
    }
    if (emitEvent) {
      this.events.emit('crop-removed', { col, row, cropId: removed.cropId });
    }
    return removed;
  }

  checkUnsupportedCropsAt(col, row) {
    if (!this.cropState) return;
    const tileId = this.worldData[row][col];
    if (getCropAt(this.cropState, col, row) && tileId !== TILE_AIR) {
      this.uprootCrop(col, row, true);
    }
    if (row > 0 && getCropAt(this.cropState, col, row - 1) && tileId !== TILES.farmland.id) {
      this.uprootCrop(col, row - 1, true);
    }
  }

  handleSeedInteraction(col, row, inBounds, rightDown, equippedSlot, cropDef) {
    const target = getPlantTarget(
      this.worldData,
      this.cropState,
      col,
      row,
      cropDef,
      (id) => TILE_BY_ID[id] ?? null
    );
    const targetInBounds =
      target.col >= 0 && target.col < WORLD_TILES_W && target.row >= 0 && target.row < WORLD_TILES_H;
    const targetInReach =
      targetInBounds &&
      isInReach(this.player.body.center.x, this.player.body.center.y, target.col, target.row, REACH_TILES, TILE_SIZE);
    const canPlantNow = target.valid && targetInReach && equippedSlot && equippedSlot.count >= 1;

    if (rightDown && canPlantNow && this.placeCooldown <= 0) {
      this.cropState = plantCrop(this.cropState, target.col, target.row, cropDef.id, this.gameClockMs);
      this.createCropSprite(target.col, target.row, cropDef.id, 0);
      this.syncCropStages();
      removeFromSlot(this.inventory, this.selectedSlot, 1);
      this.placeCooldown = PLACE_COOLDOWN;
      this.pokeTimer = PLACE_POKE_TIME;
      this.events.emit('place-poke');
      this.events.emit('crop-planted', { col: target.col, row: target.row, cropId: cropDef.id });
      this.drawTargetOverlay(target.col, target.row, true, true, false, 0);
      return;
    }

    const drawCol = targetInBounds ? target.col : col;
    const drawRow = targetInBounds ? target.row : row;
    this.drawTargetOverlay(drawCol, drawRow, targetInBounds || inBounds, true, canPlantNow, 0);
  }

  setTile(col, row, tileId) {
    this.worldData[row][col] = tileId;
    if (tileId === TILE_AIR) {
      this.groundLayer.removeTileAt(col, row);
    } else {
      const placedTile = this.groundLayer.putTileAt(tileId, col, row);
      if (placedTile) {
        placedTile.setCollision(Boolean(TILE_BY_ID[tileId]?.solid));
        if (tileId === TILES.leaves.id) {
          placedTile.setAlpha(0);
        }
      }
    }
    this.checkUnsupportedCropsAt(col, row);
    this.updateTreeRootsAround(col, row);
    this.lightDirty = true;
    this.events.emit('tile-changed', { col, row, tileId });
  }

  getOrCreateFurnace(col, row) {
    if (!this.furnaces) this.furnaces = new Map();
    const key = furnaceKey(col, row);
    let state = this.furnaces.get(key);
    if (!state) {
      state = createFurnaceState();
      this.furnaces.set(key, state);
    }
    return state;
  }

  isNearTorch(col, row) {
    if (!this.worldData) return false;
    const sources = [
      { id: TILES.torch?.id, radius: TILES.torch?.safeRadiusTiles ?? 0 },
      { id: TILES.red_lantern?.id, radius: TILES.red_lantern?.safeRadiusTiles ?? 0 },
    ].filter((s) => s.id !== undefined && s.radius > 0);
    if (sources.length === 0) return false;
    const maxRadius = Math.max(...sources.map((s) => s.radius));
    const minY = Math.max(0, row - maxRadius);
    const maxY = Math.min(WORLD_TILES_H - 1, row + maxRadius);
    const minX = Math.max(0, col - maxRadius);
    const maxX = Math.min(WORLD_TILES_W - 1, col + maxRadius);
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const tileId = this.worldData[y]?.[x];
        const src = sources.find((s) => s.id === tileId);
        if (!src) continue;
        const dx = x - col;
        const dy = y - row;
        if (dx * dx + dy * dy <= src.radius * src.radius) {
          return true;
        }
      }
    }
    return false;
  }

  getBestPickaxeTier() {
    let best = TOOLS.hand?.tier ?? 0;
    for (const slot of this.inventory?.slots ?? []) {
      if (!slot || !slot.itemId) continue;
      const tool = getToolByItemId(slot.itemId);
      if (tool && tool.kind === 'pickaxe' && (tool.tier ?? 0) > best) {
        best = tool.tier;
      }
    }
    return best;
  }

  tryUseSpecialItem(equippedItemId, col, row, inBounds) {
    if (!equippedItemId || !this.player?.body) return false;

    // 1. Consumables (canned_food, golden_carrot, silver_bandage, carrot_soup)
    if (isConsumable(equippedItemId)) {
      const res = applyConsumable(this.playerHealth, equippedItemId, this.gameClockMs);
      if (!res.consumed) return false;
      this.playerHealth = res.health;
      if (res.regenBonus) {
        this.consumableRegenBonus = res.regenBonus;
      }
      removeFromSlot(this.inventory, this.selectedSlot, 1);
      this.placeCooldown = PLACE_COOLDOWN;
      this.events.emit('inventory-changed', this.inventory);
      return true;
    }

    // 2. Fertilizer on planted crop
    if (equippedItemId === 'fertilizer' && inBounds && this.cropState?.crops) {
      let targetRow = row;
      let crop = getCropAt(this.cropState, col, targetRow);
      if (!crop && row > 0) {
        targetRow = row - 1;
        crop = getCropAt(this.cropState, col, targetRow);
      }
      if (!crop) return false;
      const res = applyFertilizer(crop, this.gameClockMs);
      if (!res.applied) return false;
      this.cropState.crops[`${col},${targetRow}`] = res.crop;
      removeFromSlot(this.inventory, this.selectedSlot, 1);
      this.placeCooldown = PLACE_COOLDOWN;
      this.syncCropStages();
      this.events.emit('inventory-changed', this.inventory);
      return true;
    }

    // 3. Mining bomb
    if (equippedItemId === 'mining_bomb' && inBounds) {
      const bomb = createThrownBomb({
        tx: col,
        ty: row,
        nowMs: this.gameClockMs,
        pickaxeTier: this.getBestPickaxeTier(),
      });
      const marker = this.add.circle(
        col * TILE_SIZE + TILE_SIZE / 2,
        row * TILE_SIZE + TILE_SIZE / 2,
        6,
        0x1a1410
      ).setStrokeStyle(1, 0xf8d040).setDepth(this.player.depth + 1);
      if (!this.activeBombs) this.activeBombs = [];
      this.activeBombs.push({ bomb, marker });
      removeFromSlot(this.inventory, this.selectedSlot, 1);
      this.placeCooldown = PLACE_COOLDOWN;
      this.events.emit('inventory-changed', this.inventory);
      return true;
    }

    // 4. Grappling hook
    if (equippedItemId === 'grappling_hook') {
      if (!canFireGrapple(this.lastGrappleMs, this.gameClockMs)) return false;
      const originTx = this.player.body.center.x / TILE_SIZE;
      const originTy = this.player.body.center.y / TILE_SIZE;
      const target = findGrappleTarget({
        originTx,
        originTy,
        dirX: (col + 0.5) - originTx,
        dirY: (row + 0.5) - originTy,
        isSolidTile: (tx, ty) => {
          const id = this.worldData?.[ty]?.[tx];
          return Boolean(id !== undefined && TILE_BY_ID[id]?.solid);
        },
      });
      if (!target.hit) return false;
      const vel = getGrapplePullVelocity({
        originTx,
        originTy,
        targetTx: target.tx + 0.5,
        targetTy: target.ty + 0.5,
        speed: 420,
      });
      this.lastGrappleMs = this.gameClockMs;
      this.player.setVelocity(vel.vx, vel.vy);
      this.placeCooldown = PLACE_COOLDOWN;
      return true;
    }

    return false;
  }

  stepActiveBombs() {
    if (!this.activeBombs || this.activeBombs.length === 0) return;
    for (let i = this.activeBombs.length - 1; i >= 0; i -= 1) {
      const entry = this.activeBombs[i];
      if (!isBombReady(entry.bomb, this.gameClockMs)) continue;
      this.activeBombs.splice(i, 1);
      entry.marker?.destroy();

      const entities = [];
      for (const enemy of this.enemies ?? []) {
        if (!enemy || enemy.destroyed || !enemy.isAlive()) continue;
        entities.push({
          id: enemy.id,
          tx: enemy.getCenterX() / TILE_SIZE,
          ty: enemy.getCenterY() / TILE_SIZE,
          enemy,
        });
      }

      const res = resolveBombExplosion(entry.bomb, {
        getTileDef: (tx, ty) => {
          const id = this.worldData?.[ty]?.[tx];
          return id !== undefined ? TILE_BY_ID[id] ?? null : null;
        },
        entities,
      });

      for (const t of res.brokenTiles) {
        const oldId = this.worldData?.[t.ty]?.[t.tx];
        if (oldId === undefined || oldId === TILE_AIR) continue;
        this.removeTile(t.tx, t.ty, true);
        if (t.drop) {
          this.spawnDrop(t.tx, t.ty, { itemId: t.drop, count: 1 });
        }
        this.spawnDustBurst(
          t.tx * TILE_SIZE + TILE_SIZE / 2,
          t.ty * TILE_SIZE + TILE_SIZE / 2,
          oldId,
          3
        );
      }

      const byId = new Map(entities.map((e) => [e.id, e.enemy]));
      for (const hit of res.damagedEntities) {
        const enemy = byId.get(hit.id);
        if (!enemy || enemy.destroyed) continue;
        const ex = enemy.getCenterX();
        const ey = enemy.getCenterY();
        const dmgRes = enemy.takeHit({
          amount: hit.damage,
          knockbackVx: ex >= (entry.bomb.tx + 0.5) * TILE_SIZE ? 140 : -140,
          knockbackVy: -120,
          nowMs: this.gameClockMs,
        });
        if (!dmgRes.blocked) {
          const textY = enemy.sprite?.body ? enemy.sprite.body.y - 4 : ey - 16;
          this.spawnDamageText(ex, textY, dmgRes.dealt);
          if (dmgRes.killed) enemy.die(this.gameClockMs);
        }
      }
      this.cameras?.main?.shake?.(120, 0.008);
    }
  }

  removeTile(col, row, emitBreak = true, syncCanopy = true) {
    const tileId = this.worldData[row][col];
    this.setTile(col, row, TILE_AIR);
    if (syncCanopy && (tileId === TILES.leaves.id || tileId === TILES.trunk.id)) {
      this.syncTreeTrunks();
      this.syncTreeCanopies();
    }
    if (emitBreak && tileId !== TILE_AIR) {
      this.events.emit('tile-broken', { tileId, col, row });
    }
  }

  spawnEnemy(kind, x, y) {
    const def = ENEMIES[kind];
    if (!def || !this.enemies || this.enemies.size >= MAX_ENEMIES) {
      return null;
    }
    const id = this.nextEnemyId;
    this.nextEnemyId += 1;
    const EnemyClass = kind === 'slime' ? Slime : (kind === 'cave_bat' ? CaveBat : Enemy);
    const enemy = new EnemyClass(this, {
      id,
      kind,
      def,
      x,
      y,
      onDestroyed: (destroyedId) => {
        this.enemies?.delete(destroyedId);
      },
    });
    this.enemiesGroup.add(enemy.sprite);
    this.enemies.set(id, enemy);
    return enemy;
  }

  clearEnemiesByKind(kind) {
    if (!this.enemies) return;
    for (const enemy of [...this.enemies.values()]) {
      if (enemy.kind === kind) {
        enemy.destroy();
      }
    }
  }

  clearAllEnemies() {
    if (!this.enemies) return;
    for (const enemy of [...this.enemies.values()]) {
      enemy.destroy();
    }
  }

  formatEnemyDebugText() {
    if (!this.enemies || this.enemies.size === 0) return 'enemies: 0';
    const counts = new Map();
    for (const enemy of this.enemies.values()) {
      counts.set(enemy.kind, (counts.get(enemy.kind) ?? 0) + 1);
    }
    const parts = [...counts.entries()].map(([kind, count]) => `${kind}:${count}`);
    return `enemies: ${this.enemies.size} (${parts.join(' ')})`;
  }

  getSpawnerConfig() {
    return {
      SPAWN_MIN_DIST_PX,
      SPAWN_MAX_DIST_PX,
      SPAWN_VIEW_MARGIN_PX,
      SPAWN_CAP_RADIUS_PX,
      SPAWN_NO_ENEMY_RADIUS_TILES,
      SURFACE_ZONE_MAX_DEPTH_TILES,
      CAVE_ZONE_MIN_DEPTH_TILES,
      BAT_SPAWN_MIN_DEPTH_TILES,
      BAT_OPEN_RADIUS_TILES,
    };
  }

  formatSpawnerDebugText() {
    const state = this.spawnerEnabled ? 'on' : 'off';
    const nextMs = Math.max(0, Math.round(SPAWN_CHECK_INTERVAL_MS - (this.gameClockMs - this.lastSpawnCheckMs)));
    const graceMs = Math.max(0, Math.round(this.spawnGraceUntilMs - this.gameClockMs));
    return `spawner: ${state}  next: ${nextMs} ms  grace: ${graceMs} ms`;
  }

  runSpawnCheck({ ignoreGrace = false, forceChance = false, rng = Math.random } = {}) {
    if (!this.player?.body || isDead(this.playerHealth)) return null;
    if (!this.enemies || this.enemies.size >= MAX_ENEMIES) return null;
    if (!ignoreGrace && !shouldCheckSpawn(this.gameClockMs, this.lastSpawnCheckMs, SPAWN_CHECK_INTERVAL_MS, this.spawnGraceUntilMs)) {
      return null;
    }
    const randFn = typeof rng === 'function' ? rng : Math.random;
    if (!forceChance && randFn() >= SPAWN_CHANCE) return null;

    const isTileSolid = (id) => Boolean(TILE_BY_ID[id]?.solid);
    const enemyList = [];
    for (const enemy of this.enemies.values()) {
      enemyList.push({
        kind: enemy.kind,
        x: enemy.getCenterX(),
        y: enemy.getCenterY(),
        alive: enemy.isAlive(),
      });
    }
    const camView = this.cameras?.main?.worldView;
    const viewRect = camView
      ? { x: camView.x, y: camView.y, w: camView.width, h: camView.height }
      : null;
    const playerRect = {
      x: this.player.body.x,
      y: this.player.body.y,
      w: this.player.body.width,
      h: this.player.body.height,
    };
    const cfg = this.getSpawnerConfig();

    for (let i = 0; i < SPAWN_ATTEMPTS; i += 1) {
      const candidate = pickSpawnCandidate({
        world: this.worldData,
        surfaceRows: this.surfaceRows,
        playerX: this.player.body.center.x,
        playerY: this.player.body.center.y,
        playerRect,
        enemies: enemyList,
        enemyDefs: ENEMIES,
        cfg,
        isSolid: isTileSolid,
        allowedGroundIds: [TILES.grass.id],
        viewRect,
        safeCenterCol: this.spawnSafeCol,
        tileSize: TILE_SIZE,
        rng: randFn,
      });
      if (candidate) {
        const cx = Math.floor(candidate.x / TILE_SIZE);
        const cy = Math.floor(candidate.y / TILE_SIZE);
        if (this.isNearTorch(cx, cy)) continue;
        return this.spawnEnemy(candidate.kind, candidate.x, candidate.y);
      }
    }
    return null;
  }

  runDespawnCheck() {
    if (!this.player?.body || !this.enemies) return 0;
    const px = this.player.body.center.x;
    const py = this.player.body.center.y;
    const camView = this.cameras?.main?.worldView;
    const viewRect = camView
      ? { x: camView.x, y: camView.y, w: camView.width, h: camView.height }
      : null;
    let despawned = 0;
    for (const enemy of [...this.enemies.values()]) {
      if (enemy.destroyed || enemy.dying) continue;
      if (!enemy.def?.spawn) continue;
      const distPx = Math.hypot(enemy.getCenterX() - px, enemy.getCenterY() - py);
      const rect = enemy.getRect();
      const inView = viewRect && rect ? !isOutsideView(rect, viewRect, 0) : false;
      if (shouldEnemyDespawn({ distPx, inView, despawnDistPx: DESPAWN_DIST_PX })) {
        enemy.despawn();
        despawned += 1;
      }
    }
    return despawned;
  }

  debugSpawnTick(opts = {}) {
    return this.runSpawnCheck({
      ignoreGrace: opts.ignoreGrace ?? true,
      forceChance: opts.forceChance ?? true,
      rng: opts.rng ?? Math.random,
    });
  }

  debugDespawnTick() {
    return this.runDespawnCheck();
  }

  performMeleeHitCheck(payload) {
    if (
      !this.enemies ||
      !this.player?.body ||
      isDead(this.playerHealth) ||
      (payload?.style !== 'tool' && payload?.style !== 'weapon')
    ) {
      return { hitCount: 0, killedAny: false };
    }

    const itemId = payload?.itemId ?? this.inventory.slots[this.selectedSlot]?.itemId ?? null;
    const profile = getAttackProfile(itemId, ITEMS, {
      HAND_DAMAGE,
      HAND_REACH_PX,
      HAND_HIT_HEIGHT_PX,
      HAND_KNOCKBACK,
    });
    const facing = this.player.flipX ? -1 : 1;
    const bodyRect = {
      x: this.player.body.x,
      y: this.player.body.y,
      w: this.player.body.width,
      h: this.player.body.height,
    };
    const pointer = this.input?.activePointer;
    const worldPoint = pointer && this.cameras?.main
      ? this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      : null;
    const aimDir = getAimDirection({
      anchorX: bodyRect.x + bodyRect.w / 2,
      anchorY: bodyRect.y + bodyRect.h / 2,
      targetX: worldPoint?.x,
      targetY: worldPoint?.y,
      fallbackFacing: facing,
    });
    const hitbox = getAttackHitbox({
      bodyRect,
      facing,
      aimDir,
      reachPx: profile.reachPx,
      hitHeightPx: profile.hitHeightPx,
    });

    if (DEBUG_PHYSICS) {
      this.attackDebugRect = hitbox;
      this.attackDebugUntilMs = this.gameClockMs + 120;
    }

    const candidates = [];
    for (const enemy of this.enemies.values()) {
      const rect = enemy.getRect();
      if (!rect) continue;
      candidates.push({ id: enemy.id, rect, alive: enemy.isAlive(), enemy });
    }

    const hits = selectHits({
      hitbox,
      enemies: candidates,
      tracker: this.swingTracker,
    });

    let hitCount = 0;
    let killedAny = false;
    const playerX = this.player.body.center.x;

    for (const hit of hits) {
      const enemy = hit.enemy;
      if (!enemy || enemy.destroyed) continue;
      const ex = enemy.getCenterX();
      const ey = enemy.getCenterY();
      const kb = getEnemyKnockback({
        enemyX: ex,
        playerX,
        speed: profile.knockback,
        speedY: ENEMY_KNOCKBACK_Y,
        fallbackDir: facing,
        knockbackResist: enemy.def.knockbackResist ?? 1,
      });
      const res = enemy.takeHit({
        amount: profile.damage,
        knockbackVx: kb.vx,
        knockbackVy: kb.vy,
        nowMs: this.gameClockMs,
      });
      if (res.blocked) continue;

      markHit(this.swingTracker, enemy.id);
      hitCount += 1;
      this.events.emit('enemy-hit', { id: enemy.id, amount: res.dealt, x: ex, y: ey });
      const textY = enemy.sprite?.body ? enemy.sprite.body.y - 4 : ey - 16;
      this.spawnDamageText(ex, textY, res.dealt);

      if (res.killed) {
        killedAny = true;
        enemy.die(this.gameClockMs);
      }
    }

    if (hitCount > 0 && !killedAny) {
      this.sfx?.play('hit_enemy', { pitch: pickPitch(Math.random, 1, 0.08) });
    }

    return { hitCount, killedAny };
  }

  spawnDamageText(x, y, amount) {
    if (!this.damageTextPool || this.damageTextPool.length === 0) return;
    const formatted = formatDamageText(amount);
    if (!formatted) return;

    const entry = this.damageTextPool[this.damageTextIndex];
    this.damageTextIndex = (this.damageTextIndex + 1) % this.damageTextPool.length;

    entry.active = true;
    entry.startTimeMs = this.gameClockMs;
    entry.startX = Math.round(x);
    entry.startY = Math.round(y);
    entry.text.setText(formatted);
    entry.text.setPosition(entry.startX, entry.startY);
    entry.text.setAlpha(1);
    entry.text.setVisible(true);
  }

  updateDamageTexts() {
    if (!this.damageTextPool) return;
    for (const entry of this.damageTextPool) {
      if (!entry.active) continue;
      const elapsed = this.gameClockMs - entry.startTimeMs;
      const progress = elapsed / DAMAGE_TEXT_LIFETIME_MS;
      if (progress >= 1) {
        entry.active = false;
        entry.text.setVisible(false);
        continue;
      }
      entry.text.setPosition(entry.startX, Math.round(entry.startY - DAMAGE_TEXT_RISE_PX * progress));
      entry.text.setAlpha(Math.max(0, 1 - progress));
    }
  }

  initDustPool() {
    this.dustPool = [];
    this.dustPoolCursor = 0;
    for (let i = 0; i < DUST_POOL_SIZE; i += 1) {
      const rect = this.add.rectangle(0, 0, DUST_SIZE_PX, DUST_SIZE_PX, 0x7a4a2a, 1)
        .setDepth(9)
        .setVisible(false);
      this.dustPool.push({
        rect,
        active: false,
        vx: 0,
        vy: 0,
        age: 0,
        lifetime: DUST_LIFETIME_SEC,
      });
    }
  }

  spawnDustBurst(x, y, tileId, count) {
    if (!this.dustPool || this.dustPool.length === 0 || count <= 0) return;
    const mat = getTileMaterial(tileId);
    const palette = DUST_COLORS[mat] ?? DUST_COLORS.dirt;
    for (let i = 0; i < count; i += 1) {
      let entry = null;
      for (let j = 0; j < this.dustPool.length; j += 1) {
        const idx = (this.dustPoolCursor + j) % this.dustPool.length;
        if (!this.dustPool[idx].active) {
          entry = this.dustPool[idx];
          this.dustPoolCursor = (idx + 1) % this.dustPool.length;
          break;
        }
      }
      if (!entry) {
        entry = this.dustPool[this.dustPoolCursor];
        this.dustPoolCursor = (this.dustPoolCursor + 1) % this.dustPool.length;
      }
      const dirX = Math.random() < 0.5 ? -1 : 1;
      const speedX = DUST_SPEED_X_MIN + Math.random() * (DUST_SPEED_X_MAX - DUST_SPEED_X_MIN);
      const speedY = DUST_SPEED_Y_MIN + Math.random() * (DUST_SPEED_Y_MAX - DUST_SPEED_Y_MIN);
      const color = palette[Math.floor(Math.random() * palette.length)];
      const offsetX = (Math.random() - 0.5) * (TILE_SIZE * 0.6);
      const offsetY = (Math.random() - 0.5) * (TILE_SIZE * 0.6);
      entry.active = true;
      entry.vx = dirX * speedX;
      entry.vy = -speedY;
      entry.age = 0;
      entry.lifetime = DUST_LIFETIME_SEC * (0.7 + Math.random() * 0.5);
      entry.rect.setFillStyle(color, 1);
      entry.rect.setPosition(Math.round(x + offsetX), Math.round(y + offsetY));
      entry.rect.setAlpha(1);
      entry.rect.setVisible(true);
    }
  }

  stopWallSlideVisual() {
    resetWallSlideState(this.wallSlideState);
    this.wallSlideDustTimer = 0;
    this.wallSlideSfxTimer = 0;
    if (this.wallSlideSprite) {
      this.wallSlideSprite.setVisible(false);
      this.wallSlideSprite.clearTint();
    }
    if (this.player) {
      this.player.setVisible(true);
    }
  }

  getWallContactTileId(wallDir, contactY) {
    if (!this.player?.body || !this.worldData) return -1;
    const probeX = wallDir < 0 ? this.player.body.left - 2 : this.player.body.right + 2;
    const col = Math.floor(probeX / TILE_SIZE);
    const row = Math.floor(contactY / TILE_SIZE);
    if (col < 0 || col >= WORLD_TILES_W || row < 0 || row >= WORLD_TILES_H) return -1;
    return this.worldData[row][col];
  }

  spawnWallSlideDust(x, y, tileId, wallDir) {
    if (!this.dustPool || this.dustPool.length === 0) return;
    const mat = getTileMaterial(tileId);
    const palette = DUST_COLORS[mat] ?? DUST_COLORS.stone;
    const awayDir = wallDir < 0 ? 1 : -1;
    for (let i = 0; i < WALL_SLIDE_DUST_COUNT; i += 1) {
      let entry = null;
      for (let j = 0; j < this.dustPool.length; j += 1) {
        const idx = (this.dustPoolCursor + j) % this.dustPool.length;
        if (!this.dustPool[idx].active) {
          entry = this.dustPool[idx];
          this.dustPoolCursor = (idx + 1) % this.dustPool.length;
          break;
        }
      }
      if (!entry) {
        entry = this.dustPool[this.dustPoolCursor];
        this.dustPoolCursor = (this.dustPoolCursor + 1) % this.dustPool.length;
      }
      const color = palette[Math.floor(Math.random() * palette.length)];
      entry.active = true;
      entry.vx = awayDir * (18 + Math.random() * 28);
      entry.vy = -(20 + Math.random() * 35);
      entry.age = 0;
      entry.lifetime = DUST_LIFETIME_SEC * (0.45 + Math.random() * 0.35);
      entry.rect.setFillStyle(color, 1);
      entry.rect.setPosition(Math.round(x + awayDir * Math.random() * 2), Math.round(y + (Math.random() - 0.5) * 4));
      entry.rect.setAlpha(1);
      entry.rect.setVisible(true);
    }
  }

  updateDustParticles(dtSec = 0) {
    if (!this.dustPool) return;
    const safeDt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, 0.1) : 0;
    if (safeDt <= 0) return;
    for (const entry of this.dustPool) {
      if (!entry.active) continue;
      entry.age += safeDt;
      if (entry.age >= entry.lifetime) {
        entry.active = false;
        entry.rect.setVisible(false);
        continue;
      }
      entry.vy += DUST_GRAVITY_Y * safeDt;
      entry.rect.x += entry.vx * safeDt;
      entry.rect.y += entry.vy * safeDt;
      const ratio = 1 - entry.age / entry.lifetime;
      entry.rect.setAlpha(Math.max(0, ratio));
    }
  }
  initLeafParticlePool() {
    this.leafParticlePool = [];
    this.leafParticleCursor = 0;
    for (let i = 0; i < LEAF_PARTICLE_POOL_SIZE; i += 1) {
      const rect = this.add.rectangle(0, 0, LEAF_PARTICLE_W, LEAF_PARTICLE_H, TREE_LEAF_PARTICLE_COLORS[0], 1)
        .setDepth(9)
        .setVisible(false);
      this.leafParticlePool.push({
        rect,
        active: false,
        baseX: 0,
        vx: 0,
        vy: 0,
        phase: 0,
        spin: 0,
        age: 0,
        lifetime: LEAF_PARTICLE_LIFETIME_SEC,
      });
    }
  }

  spawnLeafParticles(x, y, count) {
    if (!this.leafParticlePool || this.leafParticlePool.length === 0 || count <= 0) return;
    for (let i = 0; i < count; i += 1) {
      let entry = null;
      for (let j = 0; j < this.leafParticlePool.length; j += 1) {
        const idx = (this.leafParticleCursor + j) % this.leafParticlePool.length;
        if (!this.leafParticlePool[idx].active) {
          entry = this.leafParticlePool[idx];
          this.leafParticleCursor = (idx + 1) % this.leafParticlePool.length;
          break;
        }
      }
      if (!entry) {
        entry = this.leafParticlePool[this.leafParticleCursor];
        this.leafParticleCursor = (this.leafParticleCursor + 1) % this.leafParticlePool.length;
      }
      const color = TREE_LEAF_PARTICLE_COLORS[Math.floor(Math.random() * TREE_LEAF_PARTICLE_COLORS.length)];
      const ox = (Math.random() - 0.5) * TILE_SIZE;
      const oy = (Math.random() - 0.5) * TILE_SIZE;
      entry.active = true;
      entry.baseX = x + ox;
      entry.vx = (Math.random() - 0.5) * 32;
      entry.vy = -25 - Math.random() * 35;
      entry.phase = Math.random() * Math.PI * 2;
      entry.spin = (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 140);
      entry.age = 0;
      entry.lifetime = LEAF_PARTICLE_LIFETIME_SEC * (0.75 + Math.random() * 0.5);
      entry.rect.setFillStyle(color, 1);
      entry.rect.setPosition(Math.round(entry.baseX), Math.round(y + oy));
      entry.rect.setAngle(Math.random() * 360);
      entry.rect.setAlpha(1);
      entry.rect.setVisible(true);
    }
  }

  updateLeafParticles(dtSec = 0) {
    if (!this.leafParticlePool) return;
    const safeDt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, 0.1) : 0;
    if (safeDt <= 0) return;
    for (const entry of this.leafParticlePool) {
      if (!entry.active) continue;
      entry.age += safeDt;
      if (entry.age >= entry.lifetime) {
        entry.active = false;
        entry.rect.setVisible(false);
        continue;
      }
      entry.baseX += entry.vx * safeDt;
      entry.vy = Math.min(LEAF_PARTICLE_MAX_FALL_VY, entry.vy + LEAF_PARTICLE_GRAVITY_Y * safeDt);
      const swayX = Math.sin(entry.age * LEAF_PARTICLE_SWAY_FREQ + entry.phase) * LEAF_PARTICLE_SWAY_AMP;
      entry.rect.x = entry.baseX + swayX * Math.min(1, entry.age * 2);
      entry.rect.y += entry.vy * safeDt;
      entry.rect.angle += entry.spin * safeDt;
      const remain = 1 - entry.age / entry.lifetime;
      entry.rect.setAlpha(remain < 0.35 ? Math.max(0, remain / 0.35) : 1);
    }
  }

  spawnTreeFellEffect(fell, fallDir = 1) {
    const trunks = fell?.trunks ?? [];
    const leaves = fell?.leaves ?? [];
    if (trunks.length === 0) return;

    // Subtle camera punch on tree break
    this.cameras?.main?.shake?.(TREE_FELL_SHAKE_MS, TREE_FELL_SHAKE_INTENSITY);

    // Wood chip bursts along every felled trunk tile
    let maxRow = -Infinity;
    let trunkCol = trunks[0].col;
    for (const t of trunks) {
      const wx = t.col * TILE_SIZE + TILE_SIZE / 2;
      const wy = t.row * TILE_SIZE + TILE_SIZE / 2;
      this.spawnDustBurst(wx, wy, TILES.trunk.id, TREE_WOOD_CHIPS_PER_TILE);
      if (t.row > maxRow) {
        maxRow = t.row;
        trunkCol = t.col;
      }
    }

    // Fluttering leaf particle bursts across removed leaves
    for (const l of leaves) {
      const wx = l.col * TILE_SIZE + TILE_SIZE / 2;
      const wy = l.row * TILE_SIZE + TILE_SIZE / 2;
      this.spawnLeafParticles(wx, wy, TREE_LEAF_PARTICLES_PER_TILE);
    }

    // Falling visual trunk proxy pivoted at bottom-most felled tile
    const pivotX = trunkCol * TILE_SIZE + TILE_SIZE / 2;
    const pivotY = (maxRow + 1) * TILE_SIZE;
    const fallContainer = this.add.container(pivotX, pivotY).setDepth(3);
    for (const t of trunks) {
      const localX = (t.col - trunkCol) * TILE_SIZE;
      const entry = this.trunkSpriteMap?.get(`${t.col},${t.row}`);
      if (entry) {
        const texKey = entry.part === 'base' ? 'trunk_base' : entry.part === 'top' ? 'trunk_top' : 'trunk_mid';
        const localY = entry.originY === 1
          ? (t.row - maxRow) * TILE_SIZE
          : (t.row - maxRow - 1) * TILE_SIZE;
        const seg = this.add.image(localX, localY, texKey, entry.part === 'top' ? undefined : entry.frame).setOrigin(entry.originX, entry.originY).setFlipX(entry.flipX);
        fallContainer.add(seg);
      } else {
        const localY = (t.row - maxRow - 1) * TILE_SIZE + TILE_SIZE / 2;
        const seg = this.add.image(localX, localY, 'tileset', TILES.trunk.id);
        fallContainer.add(seg);
      }
    }
    this.tweens.add({
      targets: fallContainer,
      angle: fallDir * TREE_FALL_ANGLE_DEG,
      x: pivotX + fallDir * 10,
      y: pivotY + 6,
      alpha: 0,
      duration: TREE_FALL_DURATION_MS,
      ease: 'Quad.easeIn',
      onComplete: () => fallContainer.destroy(),
    });

    // Detach only unsupported canopy clumps (never touches neighboring trees)
    if (this.canopySprites && this.worldData) {
      const trunkId = TILES.trunk.id;
      const leafId = TILES.leaves.id;
      for (let i = this.canopySprites.length - 1; i >= 0; i -= 1) {
        const entry = this.canopySprites[i];
        const hasTrunk = this.worldData[entry.row]?.[entry.col] === trunkId;
        let hasLeaf = false;
        if (hasTrunk) {
          for (let dy = -1; dy <= 1 && !hasLeaf; dy += 1) {
            for (let dx = -2; dx <= 2; dx += 1) {
              if (this.worldData[entry.row + dy]?.[entry.col + dx] === leafId) {
                hasLeaf = true;
                break;
              }
            }
          }
        }
        if (!hasTrunk && !hasLeaf) {
          this.canopySprites.splice(i, 1);
          const sprite = entry.sprite;
          if (sprite) {
            this.tweens.add({
              targets: sprite,
              x: sprite.x + fallDir * (26 + Math.random() * 14),
              y: sprite.y + 34 + Math.random() * 12,
              angle: fallDir * (22 + Math.random() * 18),
              alpha: 0,
              duration: TREE_FALL_DURATION_MS,
              ease: 'Quad.easeIn',
              onComplete: () => sprite.destroy(),
            });
          }
        }
      }
    }
  }

  updateEnemies(dtSec = 0) {
    if (!this.enemies) return;
    const safeDt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, 0.25) : 0;
    const player = this.player;
    const playerBody = player?.body
      ? { x: player.body.x, y: player.body.y, w: player.body.width, h: player.body.height }
      : null;
    const playerAlive = !isDead(this.playerHealth);

    const targetBody = playerAlive ? playerBody : null;
    const timeSec = this.gameClockMs / 1000;

    for (const enemy of [...this.enemies.values()]) {
      if (enemy instanceof Slime || enemy instanceof CaveBat) {
        enemy.update(safeDt, { playerBody: targetBody, nowMs: this.gameClockMs, timeSec, rng: Math.random });
      } else {
        enemy.update(this.gameClockMs);
      }

      if (
        playerAlive &&
        playerBody &&
        !enemy.destroyed &&
        !enemy.dying &&
        enemy.isAlive() &&
        !enemy.isStaggered &&
        (enemy.def?.contactDamage ?? 0) > 0
      ) {
        const er = enemy.getRect();
        if (er && rectsOverlap(er, playerBody)) {
          const dmgRes = this.damagePlayer(enemy.def.contactDamage, enemy.getCenterX(), { sourceKind: enemy.kind });
          if (dmgRes && dmgRes.dealt > 0) {
            enemy.onHitPlayer();
          }
        }
      }
    }
  }

  updateAttackDebugOverlay() {
    if (!this.attackDebugGraphics) return;
    this.attackDebugGraphics.clear();
    if (!DEBUG_PHYSICS || !this.attackDebugRect || this.gameClockMs >= this.attackDebugUntilMs) {
      return;
    }
    const r = this.attackDebugRect;
    this.attackDebugGraphics.fillStyle(0xf8e840, 0.25);
    this.attackDebugGraphics.fillRect(r.x, r.y, r.w, r.h);
    this.attackDebugGraphics.lineStyle(1, 0xf8e840, 0.9);
    this.attackDebugGraphics.strokeRect(r.x, r.y, r.w, r.h);
  }

  initTreeTrunks() {
    this.trunkSprites = [];
    this.trunkSpriteMap = new Map();
    if (!this.worldData || !this.groundLayer) return;
    const hasBase = this.textures?.exists('trunk_base');
    const hasMid = this.textures?.exists('trunk_mid');
    const hasTop = this.textures?.exists('trunk_top');
    if (!hasBase || !hasMid || !hasTop) return;
    const trunkId = TILES.trunk.id;

    for (let col = 0; col < WORLD_TILES_W; col += 1) {
      let row = WORLD_TILES_H - 1;
      while (row >= 0) {
        if (this.worldData[row][col] !== trunkId) {
          row -= 1;
          continue;
        }
        const baseRow = row;
        while (row >= 0 && this.worldData[row][col] === trunkId) {
          row -= 1;
        }
        const topRow = row + 1;
        for (let r = baseRow; r >= topRow; r -= 1) {
          const tile = this.groundLayer.getTileAt(col, r);
          if (tile) tile.setAlpha(0);
        }
        const isSolid = (id) => Boolean(TILE_BY_ID[id]?.solid);
        const baseVariant = getTrunkBaseVariant(this.worldData, col, baseRow, isSolid);
        const layout = buildTreeTrunkLayout({
          trunkCol: col,
          baseRow,
          topRow,
          seed: WORLD_SEED,
          tileSize: TILE_SIZE,
          baseVariant,
        });
        for (const seg of layout) {
          const texKey = seg.part === 'base' ? 'trunk_base' : seg.part === 'top' ? 'trunk_top' : 'trunk_mid';
          const frame = seg.part === 'top' ? undefined : seg.frame;
          const sprite = this.add.image(seg.x, seg.y, texKey, frame).setOrigin(seg.originX, seg.originY).setFlipX(seg.flipX).setDepth(this.player.depth - 1);
          const entry = {
            sprite,
            col: seg.col,
            row: seg.row,
            part: seg.part,
            variant: seg.variant,
            frame: seg.frame,
            originX: seg.originX,
            originY: seg.originY,
            flipX: seg.flipX,
          };
          this.trunkSprites.push(entry);
          this.trunkSpriteMap.set(`${seg.col},${seg.row}`, entry);
        }
      }
    }
  }

  updateTreeRootsAround(col, row) {
    if (!this.trunkSpriteMap || !this.worldData) return;
    const isSolid = (id) => Boolean(TILE_BY_ID[id]?.solid);
    const candidates = [
      [col + 1, row],
      [col - 1, row],
      [col + 1, row - 1],
      [col - 1, row - 1],
    ];
    for (const [bc, br] of candidates) {
      const entry = this.trunkSpriteMap.get(`${bc},${br}`);
      if (!entry || entry.part !== 'base') continue;
      const variant = getTrunkBaseVariant(this.worldData, bc, br, isSolid);
      const frame = getTrunkBaseFrame(variant);
      if (entry.frame !== frame) {
        entry.frame = frame;
        entry.variant = variant;
        entry.sprite?.setFrame(frame);
      }
    }
  }

  syncTreeTrunks() {
    if (!this.trunkSprites || !this.worldData) return;
    const trunkId = TILES.trunk.id;
    for (let i = this.trunkSprites.length - 1; i >= 0; i -= 1) {
      const entry = this.trunkSprites[i];
      if (this.worldData[entry.row]?.[entry.col] !== trunkId) {
        entry.sprite?.destroy();
        this.trunkSpriteMap?.delete(`${entry.col},${entry.row}`);
        this.trunkSprites.splice(i, 1);
      }
    }
  }

  initTreeCanopies() {
    this.canopySprites = [];
    if (!this.worldData || !this.groundLayer) return;
    const hasLarge = this.textures?.exists('leaf_clump_large');
    const hasSmall = this.textures?.exists('leaf_clump_small');
    const hasAny = hasLarge && hasSmall;
    const leafId = TILES.leaves.id;
    const trunkId = TILES.trunk.id;

    for (let row = 0; row < WORLD_TILES_H; row += 1) {
      for (let col = 0; col < WORLD_TILES_W; col += 1) {
        const id = this.worldData[row][col];
        if (id === leafId && hasAny) {
          const tile = this.groundLayer.getTileAt(col, row);
          if (tile) tile.setAlpha(0);
        }
        if (hasAny && id === trunkId && (row === 0 || this.worldData[row - 1][col] !== trunkId)) {
          const layout = buildTreeCanopyLayout({
            trunkCol: col,
            topRow: row,
            seed: WORLD_SEED,
            tileSize: TILE_SIZE,
          });
          for (const spec of layout) {
            const texKey = spec.kind === 'large' ? 'leaf_clump_large' : 'leaf_clump_small';
            const halfW = spec.kind === 'large' ? 36 : 20;
            const halfH = spec.kind === 'large' ? 36 : 20;
            const sprite = this.add.image(spec.x, spec.y, texKey, spec.frame)
              .setFlipX(spec.flipX)
              .setDepth(this.player.depth + 2);
            this.canopySprites.push({
              sprite,
              col,
              row,
              baseX: spec.x,
              baseY: spec.y,
              halfW,
              halfH,
              wasInside: false,
              rustle: 0,
              phase: spec.phase,
            });
          }
        }
      }
    }
  }

  syncTreeCanopies() {
    if (!this.canopySprites || !this.worldData) return;
    const trunkId = TILES.trunk.id;
    const leafId = TILES.leaves.id;
    for (let i = this.canopySprites.length - 1; i >= 0; i -= 1) {
      const entry = this.canopySprites[i];
      const hasTrunk = this.worldData[entry.row]?.[entry.col] === trunkId;
      let hasLeaf = false;
      if (hasTrunk) {
        for (let dy = -1; dy <= 1 && !hasLeaf; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            const rr = entry.row + dy;
            const cc = entry.col + dx;
            if (this.worldData[rr]?.[cc] === leafId) {
              hasLeaf = true;
              break;
            }
          }
        }
      }
      if (!hasTrunk && !hasLeaf) {
        entry.sprite?.destroy();
        this.canopySprites.splice(i, 1);
      }
    }
  }

  isPlayerInLeaves() {
    if (this.dimension === 'heaven') return false;
    const body = this.player?.body;
    if (!body || !this.worldData) return false;
    return isBodyInLeaves(
      this.worldData,
      { x: body.x, y: body.y, w: body.width, h: body.height },
      TILES.leaves.id,
      TILE_SIZE
    );
  }

  updateTreeCanopies(dtSec = 0) {
    const body = this.player?.body;
    const safeDt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, 0.1) : 0;
    const inLeaves = this.isPlayerInLeaves();
    const maxFallSpeed = LEAF_BASE_MAX_FALL_SPEED * LEAF_FALL_FACTOR;
    if (inLeaves && body && body.velocity.y > maxFallSpeed) {
      this.player.setVelocityY(maxFallSpeed);
    }
    if (!this.canopySprites || this.canopySprites.length === 0) return;
    const moving = Boolean(body && (Math.abs(body.velocity.x) > 5 || Math.abs(body.velocity.y) > 5));
    const pcx = body ? body.center.x : 0;
    const pcy = body ? body.center.y : 0;
    const prx = body ? body.width / 2 : 0;
    const pry = body ? body.height / 2 : 0;
    const timeSec = this.gameClockMs / 1000;
    const alphaStep = Math.min(1, LEAF_ALPHA_SPEED * safeDt);

    for (const entry of this.canopySprites) {
      const isInside = Boolean(
        body &&
        Math.abs(pcx - entry.baseX) < entry.halfW + prx &&
        Math.abs(pcy - entry.baseY) < entry.halfH + pry
      );
      if (shouldTriggerLeafRustle({ wasInside: entry.wasInside, isInside, isMoving: moving })) {
        entry.rustle = 1;
      }
      entry.wasInside = isInside;

      const targetAlpha = getLeafTargetAlpha(isInside, LEAF_NEAR_ALPHA);
      if (Math.abs(entry.sprite.alpha - targetAlpha) > 0.01) {
        entry.sprite.alpha += (targetAlpha - entry.sprite.alpha) * alphaStep;
      } else if (entry.sprite.alpha !== targetAlpha) {
        entry.sprite.alpha = targetAlpha;
      }

      if (entry.rustle > 0.001) {
        entry.rustle = Math.max(0, entry.rustle - LEAF_RUSTLE_DECAY * safeDt);
        const wave = Math.sin(timeSec * LEAF_RUSTLE_FREQ + entry.phase);
        entry.sprite.x = entry.baseX + wave * LEAF_RUSTLE_SHIFT_PX * entry.rustle;
        entry.sprite.angle = wave * LEAF_RUSTLE_ANGLE_DEG * entry.rustle;
      } else if (entry.sprite.x !== entry.baseX || entry.sprite.angle !== 0) {
        entry.sprite.x = entry.baseX;
        entry.sprite.angle = 0;
      }
    }
  }

  // ===========================================================================
  // PORTAL SURGA & DIMENSI SURGA
  // ===========================================================================

  /**
   * Fungsi terpisah untuk memunculkan Portal Surga di dunia asal.
   * Sengaja dipisah supaya mudah dipicu oleh item, quest, atau bos nanti.
   */
  spawnHeavenPortal({ col = null, row = null } = {}) {
    if (!this.player?.body || !this.worldData) return null;
    if (this.portalTransition) return null;

    if (this.dimension !== 'overworld') {
      if (this.muteToastText) {
        this.muteToastText.setText('Portal hanya bisa dibuat di dunia asal').setVisible(true);
        this.muteToastTimer = 1.6;
      }
      return null;
    }

    const isSolidTile = (id) => Boolean(TILE_BY_ID[id]?.solid);
    let spot = null;

    if (Number.isInteger(col) && Number.isInteger(row)) {
      spot = {
        leftCol: col,
        floorRow: row,
        x: Math.round((col + 1) * TILE_SIZE),
        y: Math.round(row * TILE_SIZE),
      };
    } else {
      const playerCol = Math.floor(this.player.body.center.x / TILE_SIZE);
      const playerFootRow = Math.floor((this.player.body.bottom + 2) / TILE_SIZE);
      const facingDir = this.player.flipX ? -1 : 1;
      spot = findPortalSpawnSpot({
        world: this.worldData,
        playerCol,
        playerFootRow,
        facingDir,
        isSolidTile,
      });
    }

    if (!spot) {
      if (this.muteToastText) {
        this.muteToastText.setText('Tidak ada tanah kosong di dekat sini').setVisible(true);
        this.muteToastTimer = 1.6;
      }
      return null;
    }

    // Di dunia asal hanya boleh ada 1 portal: portal lama buyar jadi awan
    if (this.heavenPortal && !this.heavenPortal.destroyed) {
      const oldPortal = this.heavenPortal;
      this.heavenPortal = null;
      this.dispersingPortals.push(oldPortal);
      oldPortal.disperse();
    }

    this.heavenPortal = new HeavenPortal(this, {
      x: spot.x,
      y: spot.y,
      promptLabel: '[E] Masuk ke Surga',
      skipSpawnAnim: false,
    });
    this.sfx?.play('portal_spawn');
    return this.heavenPortal;
  }

  ensureHeavenArea() {
    if (this.heavenArea) return this.heavenArea;
    ensureHeavenPortalTextures(this);

    const areaW = HEAVEN_WORLD_TILES_W * TILE_SIZE;
    const areaH = HEAVEN_WORLD_TILES_H * TILE_SIZE;

    // Langit cerah bertingkat pixel-crisp (tanpa blur)
    const skyBg = this.add.graphics().setDepth(-3).setVisible(false);
    const bands = [
      { y: 0, h: 96, color: 0x7ac4ff },
      { y: 96, h: 96, color: 0x9ed8ff },
      { y: 192, h: 96, color: 0xc8ebff },
      { y: 288, h: areaH - 288, color: 0xebf6ff },
    ];
    for (const b of bands) {
      skyBg.fillStyle(b.color, 1).fillRect(0, b.y, areaW, b.h);
    }
    // Berkas cahaya matahari lembut dari atas
    skyBg.fillStyle(0xfff9de, 0.22);
    skyBg.fillRect(Math.round(areaW * 0.2), 0, 56, areaH);
    skyBg.fillRect(Math.round(areaW * 0.5) - 44, 0, 88, areaH);
    skyBg.fillRect(Math.round(areaW * 0.78), 0, 48, areaH);

    // Awan latar yang melayang pelan
    const bgClouds = [];
    const cloudConfigs = [
      { x: 90, y: 74, speed: 6, scale: 1.5, alpha: 0.75 },
      { x: 280, y: 112, speed: 4.5, scale: 1.2, alpha: 0.7 },
      { x: 470, y: 66, speed: 7, scale: 1.6, alpha: 0.8 },
      { x: 640, y: 128, speed: 5, scale: 1.3, alpha: 0.65 },
      { x: 180, y: 188, speed: 3.5, scale: 1.1, alpha: 0.6 },
      { x: 560, y: 196, speed: 4, scale: 1.2, alpha: 0.6 },
    ];
    for (const cfg of cloudConfigs) {
      const img = this.add
        .image(cfg.x, cfg.y, 'heaven_bg_cloud')
        .setScale(cfg.scale)
        .setAlpha(cfg.alpha)
        .setDepth(-2)
        .setVisible(false);
      bgClouds.push({ sprite: img, baseX: cfg.x, y: cfg.y, speed: cfg.speed });
    }

    // Lantai awan solid (StaticGroup)
    const floorGroup = this.physics.add.staticGroup();
    const floorSprites = [];
    const floorTopY = HEAVEN_FLOOR_ROW * TILE_SIZE;
    for (let col = 0; col < HEAVEN_WORLD_TILES_W; col += 1) {
      for (let row = HEAVEN_FLOOR_ROW; row < HEAVEN_WORLD_TILES_H; row += 1) {
        const tx = col * TILE_SIZE + TILE_SIZE / 2;
        const ty = row * TILE_SIZE + TILE_SIZE / 2;
        const tile = floorGroup.create(tx, ty, 'heaven_cloud_tile');
        tile.setDepth(0).setVisible(false);
        tile.refreshBody();
        floorSprites.push(tile);
      }
    }

    const floorCollider = this.physics.add.collider(this.player, floorGroup);
    floorCollider.active = false;

    // Portal balik ke dunia asal di tengah area surga
    const returnPortalX = Math.round((HEAVEN_WORLD_TILES_W / 2) * TILE_SIZE);
    this.heavenReturnPortal = new HeavenPortal(this, {
      x: returnPortalX,
      y: floorTopY,
      promptLabel: '[E] Kembali ke Dunia',
      skipSpawnAnim: true,
    });
    this.heavenReturnPortal.setVisible(false);

    // Teks judul kecil dimensi surga
    const titleBanner = this.add
      .text(returnPortalX, 42, 'DIMENSI SURGA', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fff9de',
        stroke: '#6b7aa8',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(18)
      .setVisible(false);

    this.heavenArea = {
      width: areaW,
      height: areaH,
      floorTopY,
      returnPortalX,
      skyBg,
      bgClouds,
      floorGroup,
      floorSprites,
      floorCollider,
      titleBanner,
    };
    return this.heavenArea;
  }

  setOverworldVisible(visible) {
    const show = Boolean(visible);
    this.skyRenderer?.setVisible(show);
    this.wallLayer?.setVisible(show);
    this.groundLayer?.setVisible(show);
    if (this.playerGroundCollider) {
      this.playerGroundCollider.active = show;
    }
    if (this.lightMapRenderer) {
      this.lightMapRenderer.setVisible(show);
    }
    if (this.merchant && !this.merchant.destroyed) {
      this.merchant.sprite?.setVisible(show);
      this.merchant.nameText?.setVisible(show);
      this.merchant.fallbackRect?.setVisible(show);
      if (!show) this.merchant.setPromptVisible(false);
    }
    if (this.enemies) {
      for (const enemy of this.enemies.values()) {
        if (!enemy || enemy.destroyed) continue;
        enemy.sprite?.setVisible(show);
        if (enemy.sprite?.body) enemy.sprite.body.enable = show;
      }
    }
    if (this.drops) {
      for (const d of this.drops) {
        d.visual?.setVisible(show);
        if (d.bodyObj?.body) d.bodyObj.body.enable = show;
      }
    }
    if (this.cropSprites) {
      for (const sprite of this.cropSprites.values()) {
        sprite.setVisible(show);
      }
    }
    if (this.canopySprites) {
      for (const entry of this.canopySprites) {
        entry.sprite?.setVisible(show);
      }
    }
    if (this.trunkSprites) {
      for (const entry of this.trunkSprites) {
        entry.sprite?.setVisible(show);
      }
    }
    if (this.heavenPortal && !this.heavenPortal.destroyed) {
      this.heavenPortal.setVisible(show);
    }
    if (!show) {
      this.targetOverlay?.clear();
      this.cropHoverText?.setVisible(false);
    }
  }

  setHeavenVisible(visible) {
    if (!this.heavenArea) return;
    const show = Boolean(visible);
    this.heavenArea.skyBg.setVisible(show);
    this.heavenArea.titleBanner.setVisible(show);
    for (const c of this.heavenArea.bgClouds) {
      c.sprite.setVisible(show);
    }
    for (const t of this.heavenArea.floorSprites) {
      t.setVisible(show);
      if (t.body) t.body.enable = show;
    }
    this.heavenArea.floorCollider.active = show;
    if (this.heavenReturnPortal && !this.heavenReturnPortal.destroyed) {
      this.heavenReturnPortal.setVisible(show);
    }
  }

  applyDimensionSwitch(targetDimension) {
    const feetOffset = PLAYER_BODY_OFFSET_Y + PLAYER_BODY_H - PLAYER_H / 2;

    if (targetDimension === 'heaven') {
      const area = this.ensureHeavenArea();
      // Simpan posisi portal dunia asal agar kembali tepat ke tempat asal
      if (this.heavenPortal && !this.heavenPortal.destroyed) {
        this.overworldReturnPos = {
          x: this.heavenPortal.x,
          y: Math.round(this.heavenPortal.y - feetOffset),
        };
      } else {
        this.overworldReturnPos = {
          x: Math.round(this.player.x),
          y: Math.round(this.player.y),
        };
      }

      this.dimension = 'heaven';
      this.setOverworldVisible(false);
      this.setHeavenVisible(true);

      this.physics.world.setBounds(0, 0, area.width, area.height);
      this.cameras.main.setBounds(0, 0, area.width, area.height);
      this.cameras.main.setBackgroundColor(HEAVEN_SKY_COLOR);

      // Tempatkan pemain sedikit di kanan portal balik di atas lantai awan
      const spawnX = Math.round(area.returnPortalX + TILE_SIZE * 2);
      const spawnY = Math.round(area.floorTopY - feetOffset);
      this.player.setPosition(spawnX, spawnY);
      this.player.setVelocity(0, 0);
      this.cameras.main.centerOn(spawnX, spawnY);
    } else {
      this.dimension = 'overworld';
      this.setHeavenVisible(false);
      this.setOverworldVisible(true);

      const worldW = WORLD_TILES_W * TILE_SIZE;
      const worldH = WORLD_TILES_H * TILE_SIZE;
      this.physics.world.setBounds(0, 0, worldW, worldH);
      this.cameras.main.setBounds(0, 0, worldW, worldH);
      this.cameras.main.setBackgroundColor(OVERWORLD_SKY_COLOR);

      const ret = this.overworldReturnPos ?? this.spawnPoint;
      this.player.setPosition(Math.round(ret.x), Math.round(ret.y));
      this.player.setVelocity(0, 0);
      this.cameras.main.centerOn(Math.round(ret.x), Math.round(ret.y));
      this.lightDirty = true;
    }

    resetFallState(this.fallState);
    this.stopWallSlideVisual();
    this.syncArmorOverlays();
  }

  startPortalTransition(targetDimension, sourcePortal) {
    if (this.portalTransition || !sourcePortal || !this.player?.body) return;

    const center = sourcePortal.getCenter();
    this.sfx?.setPortalHum(0);
    this.sfx?.play('portal_enter');
    sourcePortal.triggerEnterBurst();
    sourcePortal.promptText?.setVisible(false);

    this.player.body.setAllowGravity(false);
    this.player.setVelocity(0, 0);
    this.stopWallSlideVisual();
    if (this.heldItemImage) this.heldItemImage.setVisible(false);

    this.portalTransition = {
      phase: 'pull',
      timer: 0,
      targetDimension,
      sourcePortal,
      startX: this.player.x,
      startY: this.player.y,
      targetX: center.x,
      targetY: center.y,
    };
  }

  updatePortalTransition(dt) {
    const tr = this.portalTransition;
    if (!tr || !this.player) return;

    tr.timer += dt;

    if (tr.sourcePortal && !tr.sourcePortal.destroyed) {
      tr.sourcePortal.update(dt, { isActive: true, canInteract: false, glowOnPlayer: 0 });
    }

    if (tr.phase === 'pull') {
      const t = Math.min(1, tr.timer / HEAVEN_PORTAL_ENTER_PULL_SEC);
      const ease = t * t;
      const nx = tr.startX + (tr.targetX - tr.startX) * ease;
      const ny = tr.startY + (tr.targetY - tr.startY) * ease;
      const scale = Math.max(0.12, 1 - 0.88 * ease);

      this.player.setPosition(Math.round(nx), Math.round(ny));
      this.player.setScale(scale);
      this.player.setAlpha(Math.max(0.15, 1 - 0.85 * ease));
      this.syncArmorOverlays();
      for (const ov of Object.values(this.armorOverlays ?? {})) {
        if (ov?.visible) ov.setScale(scale);
      }

      if (t >= 1) {
        tr.phase = 'flash';
        tr.timer = 0;
        this.portalWhiteFlash?.setVisible(true).setAlpha(0);
      }
      return;
    }

    if (tr.phase === 'flash') {
      const t = Math.min(1, tr.timer / HEAVEN_PORTAL_ENTER_FLASH_SEC);
      this.portalWhiteFlash?.setAlpha(t);
      if (t >= 1) {
        this.applyDimensionSwitch(tr.targetDimension);
        this.player.setScale(1).setAlpha(1);
        this.player.body.setAllowGravity(true);
        for (const ov of Object.values(this.armorOverlays ?? {})) {
          if (ov) ov.setScale(1);
        }
        this.syncArmorOverlays();
        tr.phase = 'fadeIn';
        tr.timer = 0;
      }
      return;
    }

    if (tr.phase === 'fadeIn') {
      const t = Math.min(1, tr.timer / HEAVEN_PORTAL_ENTER_FADE_IN_SEC);
      this.portalWhiteFlash?.setAlpha(Math.max(0, 1 - t));
      const activePortal = this.dimension === 'heaven' ? this.heavenReturnPortal : this.heavenPortal;
      if (activePortal && !activePortal.destroyed) {
        activePortal.update(dt, { isActive: false, canInteract: false, glowOnPlayer: 0 });
      }
      if (t >= 1) {
        this.portalWhiteFlash?.setAlpha(0).setVisible(false);
        this.portalTransition = null;
      }
    }
  }

  updateHeavenPortal(dt, uiOpen = false) {
    if (this.dispersingPortals && this.dispersingPortals.length > 0) {
      for (let i = this.dispersingPortals.length - 1; i >= 0; i -= 1) {
        const dp = this.dispersingPortals[i];
        if (!dp || dp.destroyed) {
          this.dispersingPortals.splice(i, 1);
          continue;
        }
        dp.update(dt, {});
        if (dp.destroyed) {
          this.dispersingPortals.splice(i, 1);
        }
      }
    }

    const activePortal = this.dimension === 'heaven' ? this.heavenReturnPortal : this.heavenPortal;
    if (!activePortal || activePortal.destroyed || !this.player?.body) {
      this.sfx?.setPortalHum(0);
      return;
    }

    const center = activePortal.getCenter();
    const prox = computePortalProximity({
      playerX: this.player.body.center.x,
      playerY: this.player.body.center.y,
      portalCenterX: center.x,
      portalCenterY: center.y,
    });

    const canInteract = Boolean(
      activePortal.isReady() &&
      prox.canInteract &&
      !uiOpen &&
      !isDead(this.playerHealth) &&
      !this.isDeadFlow
    );

    activePortal.update(dt, {
      isActive: prox.isActive,
      canInteract,
      glowOnPlayer: prox.glowOnPlayer,
      playerX: this.player.body.center.x,
      playerY: this.player.body.center.y,
    });

    this.sfx?.setPortalHum(activePortal.isReady() ? prox.audioGain : 0);

    if (canInteract && this.keys?.E && Phaser.Input.Keyboard.JustDown(this.keys.E)) {
      const targetDim = this.dimension === 'overworld' ? 'heaven' : 'overworld';
      this.startPortalTransition(targetDim, activePortal);
    }
  }

  updateHeavenAtmosphere(dt) {
    if (this.dimension !== 'heaven' || !this.heavenArea) return;
    const w = this.heavenArea.width;
    for (const c of this.heavenArea.bgClouds) {
      c.baseX += c.speed * dt;
      if (c.baseX > w + 64) c.baseX = -64;
      c.sprite.setPosition(Math.round(c.baseX), Math.round(c.y));
    }
  }

  setTimeOfDay(hour24, dayNumber = 1) {
    const targetMs = getClockMsForHour(hour24, { dayNumber });
    this.timeOffsetMs = targetMs - (this.gameClockMs || 0);
    this.dayTimeInfo = getDayTimeInfo(this.gameClockMs + this.timeOffsetMs);
    this.lightDirty = true;
    if (this.skyRenderer && this.dimension === 'overworld') {
      this.skyRenderer.update(0, this.dayTimeInfo);
    }
    return this.dayTimeInfo;
  }

  destroyHeavenPortalResources() {
    this.portalTransition = null;
    if (this.heavenPortal) {
      this.heavenPortal.destroy();
      this.heavenPortal = null;
    }
    if (this.dispersingPortals) {
      for (const dp of this.dispersingPortals) dp?.destroy();
      this.dispersingPortals = [];
    }
    if (this.heavenReturnPortal) {
      this.heavenReturnPortal.destroy();
      this.heavenReturnPortal = null;
    }
    if (this.heavenArea) {
      this.heavenArea.skyBg?.destroy();
      this.heavenArea.titleBanner?.destroy();
      for (const c of this.heavenArea.bgClouds ?? []) c.sprite?.destroy();
      this.heavenArea.floorCollider?.destroy();
      this.heavenArea.floorGroup?.clear(true, true);
      this.heavenArea = null;
    }
    if (this.portalWhiteFlash) {
      this.portalWhiteFlash.destroy();
      this.portalWhiteFlash = null;
    }
  }
}

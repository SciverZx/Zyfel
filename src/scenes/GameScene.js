import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT,
  TILE_SIZE,
  WORLD_TILES_W, WORLD_TILES_H,
  WORLD_SEED,
  TREE_LEAF_SUPPORT_RADIUS,
  PLAYER_SPEED, CRAWL_SPEED_FACTOR, PLAYER_JUMP, PLAYER_W, PLAYER_H,
  PLAYER_BODY_W, PLAYER_BODY_H, PLAYER_BODY_OFFSET_X, PLAYER_BODY_OFFSET_Y,
  CROUCH_BODY_W, CROUCH_BODY_H, CROUCH_BODY_OFFSET_X, CROUCH_BODY_OFFSET_Y,
  DEBUG_PHYSICS,
  JUMP_ANIM_MIN_TIME,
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
  SWING_IMPACT_FRAME,
  HELD_BLOCK_SCALE,
  HELD_TOOL_SCALE,
  PLACE_POKE_TIME,
  DEBUG_USE_ANCHOR_DRAFT,
  HELD_FLOAT_AMPLITUDE_PX,
  HELD_FLOAT_PERIOD,
  HELD_FLOAT_ANGLE_DEG,
  HELD_FLOAT_BLEND_TIME,
  SFX_STEP_DISTANCE_PX,
  SFX_PICKUP_CHAIN_MS,
  SFX_PICKUP_MAX_STEP,
} from '../config.js';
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
} from '../logic/sfxLogic.js';
import {
  generateWorld,
  findSurfaceRow,
  TILE_AIR,
} from '../logic/worldgen.js';
import { TILES, SOLID_TILE_IDS, TILE_BY_ID } from '../data/tiles.js';
import { TOOLS, getToolByItemId } from '../data/tools.js';
import { ITEMS } from '../data/items.js';
import handAnchorsDefault from '../data/handAnchors.json';
import { RECIPES } from '../data/recipes.js';
import { validateRecipes } from '../logic/crafting.js';
import {
  getTileAtPoint,
  isInReach,
  canMine,
  createMiningState,
  resetMiningState,
  advanceMining,
} from '../logic/mining.js';
import { canPlace } from '../logic/building.js';
import { canStand, nextStance, getMoveSpeed, canJump } from '../logic/crouch.js';
import { getFellResult } from '../logic/trees.js';
import { getTillResult, getTillTarget } from '../logic/tilling.js';
import {
  getSwingProgress,
  shouldSwing,
  getAnchor,
  getHeldTransform,
  validateAnchors,
  getFloatOffset,
  isFloatIdle,
  stepFloatWeight,
} from '../logic/heldItem.js';
import {
  getDropForTile,
  isInRange,
  getMagnetVelocity,
  shouldDespawn,
} from '../logic/drops.js';
import {
  createInventory,
  addItem,
  canAddItem,
  removeFromSlot,
} from '../logic/inventory.js';
import {
  cycleSlot,
  slotFromKeyNumber,
  getHotbarLayout,
  hitTestHotbar,
} from '../logic/hotbar.js';
import { hitTestCombined } from '../logic/craftingUi.js';

// Scene utama gameplay: dunia, player, gali (B6), pasang (B7), drop (B8), inventory (C1), hotbar (C2).
export default class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    const worldW = WORLD_TILES_W * TILE_SIZE;
    const worldH = WORLD_TILES_H * TILE_SIZE;
    this.physics.world.gravity.y = GRAVITY_Y;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    // Nonaktifkan menu klik kanan browser agar klik kanan bebas dipakai pasang blok (B7)
    this.input.mouse.disableContextMenu();

    // Buat data dunia deterministik (permukaan, gua, bijih, pohon)
    this.worldData = generateWorld(WORLD_SEED, WORLD_TILES_W, WORLD_TILES_H);
    this.map = this.make.tilemap({
      data: this.worldData,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const tileset = this.map.addTilesetImage('tileset', 'tileset', TILE_SIZE, TILE_SIZE, 0, 0);
    this.groundLayer = this.map.createLayer(0, tileset, 0, 0);
    this.groundLayer.setCollision(SOLID_TILE_IDS);

    // Letakkan player di atas permukaan dekat tengah dunia
    const spawnCol = Math.floor(WORLD_TILES_W / 2);
    const surfaceRow = findSurfaceRow(this.worldData, spawnCol);
    const spawnX = spawnCol * TILE_SIZE + TILE_SIZE / 2;
    const spawnY = surfaceRow * TILE_SIZE - (PLAYER_BODY_OFFSET_Y + PLAYER_BODY_H - PLAYER_H / 2);

    this.player = this.physics.add.sprite(spawnX, spawnY, 'player');
    this.player.body.setSize(PLAYER_BODY_W, PLAYER_BODY_H);
    this.player.body.setOffset(PLAYER_BODY_OFFSET_X, PLAYER_BODY_OFFSET_Y);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.groundLayer);

    // Grup drop item memakai collision dunia yang sama dengan player (B8)
    // Body fisika dipisah dari visual agar animasi mengambang tidak menggetarkan body (B1d)
    this.dropsGroup = this.physics.add.group();
    this.physics.add.collider(this.dropsGroup, this.groundLayer);
    this.drops = [];

    // Validasi resep crafting sekali saat masuk game (tanpa menghentikan game)
    for (const err of validateRecipes(RECIPES, ITEMS)) {
      console.error(`[Recipes] ${err}`);
    }

    // Inventory utama (C1) & slot hotbar terpilih (C2)
    this.inventory = createInventory(INVENTORY_SIZE);
    for (const entry of STARTING_ITEMS) {
      if (entry && entry.itemId && entry.count > 0) {
        addItem(this.inventory, entry.itemId, entry.count);
      }
    }
    this.selectedSlot = 0;
    this.hotbarLayout = getHotbarLayout(GAME_WIDTH, GAME_HEIGHT);

    // Mesin SFX sintetis (C6c) - satu instance dibagikan ke UIScene lewat registry
    this.sfx = createSfx(this.game);
    this.registry.set('sfx', this.sfx);
    this.lastPickupMs = null;
    this.pickupPitchStep = 0;
    this.prevOnGround = false;
    this.prevVelY = 0;
    this.stepAcc = 0;
    this.prevPlayerX = spawnX;
    this.muteToastTimer = 0;

    // Luncurkan scene UI hotbar terpisah dan hentikan saat GameScene berhenti
    this.scene.launch('UI', { game: this });
    this.events.on('swing-start', (p) => {
      if (p?.style === 'tool' || p?.style === 'weapon') {
        this.sfx?.play('swing', { pitch: pickPitch(Math.random, 1, 0.08) });
      }
    });
    this.events.on('swing-impact', (p) => {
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
      if (!p?.hasTarget) return;
      const mat = getTileMaterial(p.tileId);
      const name = getHitSoundName(mat);
      if (name) {
        this.sfx?.play(name, { pitch: pickPitch(Math.random, 1, 0.08) });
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
    });
    this.events.on('place-poke', () => {
      this.sfx?.play('place', { pitch: pickPitch(Math.random, 1, 0.06) });
    });

    this.events.once('shutdown', () => {
      if (this.scene.isActive('UI')) {
        this.scene.stop('UI');
      }
      if (this.heldItemImage) {
        this.heldItemImage.destroy();
        this.heldItemImage = null;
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

    // Muat data anchor tangan (opsi draft localStorage saat DEBUG_USE_ANCHOR_DRAFT true)
    this.handAnchors = this.loadHandAnchors();

    // Item di tangan (C6b): buat satu kali di create() jika texture 'items' tersedia
    this.swingElapsed = 0;
    this.swingItemId = null;
    this.swingPrevFrame = -1;
    this.swingImpactEmitted = false;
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
    this.prevLeftDown = false;

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE,M');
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

    // Scroll mouse untuk mengganti slot hotbar (scroll di panel crafting dipakai menggulir resep)
    this.input.on('wheel', (pointer, _gameObjects, _dx, dy) => {
      if (dy === 0) return;
      const uiScene = this.scene.get('UI');
      if (
        uiScene &&
        uiScene.panelOpen &&
        uiScene.combinedLayout &&
        hitTestCombined(uiScene.combinedLayout, pointer.x, pointer.y).area === 'crafting'
      ) {
        return;
      }
      const step = dy > 0 ? 1 : -1;
      this.selectHotbarSlot(cycleSlot(this.selectedSlot, step, HOTBAR_SIZE));
    });

    this.hudText = this.add.text(6, 6, 'A/D gerak, W/Spasi lompat, 1-9/Scroll hotbar\nKlik kiri gali, Klik kanan pasang, M mute', {
      fontSize: '11px', color: '#f4f0e0', stroke: '#1a1410', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(20);

    this.stanceDebugText = this.add.text(6, 72, 'stance: stand', {
      fontSize: '11px', color: '#80f8a0', stroke: '#1a1410', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(20).setVisible(DEBUG_PHYSICS);

    this.muteToastText = this.add.text(GAME_WIDTH - 8, 8, '', {
      fontSize: '11px', color: '#fff4c8', stroke: '#1a1410', strokeThickness: 3,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(25).setVisible(false);
  }

  selectHotbarSlot(slotIndex) {
    if (slotIndex === this.selectedSlot) return;
    this.selectedSlot = slotIndex;
    resetMiningState(this.miningState);
    if (this.sfx) this.sfx.play('ui_tick');
  }

  /**
   * Cek apakah UI scene sedang memegang item (untuk memblokir klik dunia).
   */
  isHoldingItem() {
    const uiScene = this.scene.get('UI');
    return Boolean(uiScene && uiScene.heldItem);
  }

  /**
   * Cek apakah posisi kursor berada di atas area hotbar, panel inventory, atau panel crafting.
   */
  isPointerOverUI(pointer) {
    const b = this.hotbarLayout.bounds;
    if (pointer.x >= b.x && pointer.x < b.x + b.w && pointer.y >= b.y && pointer.y < b.y + b.h) {
      return true;
    }
    if (hitTestHotbar(this.hotbarLayout, pointer.x, pointer.y) !== -1) {
      return true;
    }
    const uiScene = this.scene.get('UI');
    if (uiScene && uiScene.panelOpen && uiScene.combinedLayout) {
      return hitTestCombined(uiScene.combinedLayout, pointer.x, pointer.y).insidePanel;
    }
    return false;
  }

  spawnDrop(col, row, dropInfo) {
    const itemDef = ITEMS[dropInfo.itemId];
    if (!itemDef) return;

    // Jika melebihi MAX_DROPS, hapus yang paling tua
    while (this.drops.length >= MAX_DROPS) {
      const oldest = this.drops.shift();
      oldest.bodyObj.destroy();
      oldest.visual.destroy();
    }

    const x = (col + 0.5) * TILE_SIZE;
    const y = (row + 0.5) * TILE_SIZE;
    const size = Math.round(TILE_SIZE * DROP_ICON_SCALE);

    // Body fisika tak terlihat (tidak diberi animasi/tween supaya tidak jitter)
    const bodyObj = this.add.zone(x, y, size, size);
    this.physics.add.existing(bodyObj);
    this.dropsGroup.add(bodyObj);
    bodyObj.body.setCollideWorldBounds(true);
    bodyObj.body.setBounce(0.25);
    bodyObj.body.setDragX(120);
    // Lontaran kecil ke atas dan sedikit ke samping
    bodyObj.body.setVelocity(
      (Math.random() - 0.5) * 90,
      -160 - Math.random() * 60
    );

    // Visual terpisah mengikuti body + offset sinus piksel bulat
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
      if (drop.age >= DROP_PICKUP_DELAY && canFitAtLeastOne) {
        if (isInRange(dropPos, playerPos, DROP_PICKUP_RADIUS)) {
          if (canAddItem(this.inventory, drop.itemId, drop.count)) {
            addItem(this.inventory, drop.itemId, drop.count);
            this.playPickupSfx();
            bodyObj.destroy();
            visual.destroy();
            this.drops.splice(i, 1);
            continue;
          }
          // Hanya sebagian yang muat: ambil sebagian dan sisakan di tanah
          const remaining = addItem(this.inventory, drop.itemId, drop.count);
          if (remaining < drop.count) {
            drop.count = remaining;
            this.playPickupSfx();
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

      // Sinkronkan visual terpisah dengan koordinat piksel bulat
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
        // Fallback ke handAnchors.json bawaan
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

  /**
   * Sistem sorot terpadu B6 (gali) + B7 (pasang):
   * - Udara: hijau tipis jika bisa dipasang (termasuk item placesTile), merah jika tidak.
   * - Non-udara: kuning tipis jika bisa digali, merah jika tidak.
   */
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
      // Hijau tipis untuk preview penempatan blok valid
      g.lineStyle(1, 0x48e070, 0.95);
      g.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      g.fillStyle(0x48e070, 0.12);
      g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      return;
    }

    // Kotak outline tipis kuning jika tile solid bisa digali
    g.lineStyle(1, 0xf8f0a0, 0.95);
    g.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

    // Overlay retakan sederhana seiring bertambahnya progres kerusakan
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

  update(time, delta) {
    const { cursors: c, keys: k, player } = this;
    const dt = Math.min(0.1, delta / 1000);
    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.jumpAnimTimer = Math.max(0, this.jumpAnimTimer - dt);

    // Tombol angka 1-9 memilih slot hotbar
    for (let i = 0; i < this.numKeys.length; i++) {
      if (Phaser.Input.Keyboard.JustDown(this.numKeys[i])) {
        const idx = slotFromKeyNumber(i + 1);
        if (idx !== null) this.selectHotbarSlot(idx);
      }
    }

    const onGround = player.body.blocked.down;
    const crouchHeld = c.down.isDown || k.S.isDown;
    const isTileSolid = (id) => Boolean(TILE_BY_ID[id]?.solid);
    const standAllowed = canStand(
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

    const dir = (c.right.isDown || k.D.isDown ? 1 : 0) - (c.left.isDown || k.A.isDown ? 1 : 0);
    const moveSpeed = getMoveSpeed(this.stance, PLAYER_SPEED, CRAWL_SPEED_FACTOR);
    player.setVelocityX(dir * moveSpeed);

    const pointer = this.input.activePointer;
    const worldPoint = pointer.positionToCamera(this.cameras.main);
    const leftDown = pointer.leftButtonDown();
    const rightDown = pointer.rightButtonDown();
    const leftJustDown = leftDown && !this.prevLeftDown;
    this.prevLeftDown = leftDown;

    const overUI = this.isPointerOverUI(pointer);
    const holdingItem = this.isHoldingItem();

    // Klik kiri pada slot hotbar memilih slot tersebut (tidak menggali dunia)
    if (leftJustDown && overUI && !holdingItem) {
      const hitIdx = hitTestHotbar(this.hotbarLayout, pointer.x, pointer.y);
      if (hitIdx !== -1) {
        this.selectHotbarSlot(hitIdx);
      }
    }

    if (!overUI && !holdingItem && (leftDown || rightDown)) {
      // Saat menahan klik kiri/kanan di dunia, player menghadap ke sisi kursor
      this.setPlayerFacing(worldPoint.x < player.body.center.x);
    } else if (dir !== 0) {
      this.setPlayerFacing(dir < 0);
    }

    // Tombol M toggle mute suara + toast singkat 1,2 detik
    if (this.muteToastTimer > 0) {
      this.muteToastTimer = Math.max(0, this.muteToastTimer - dt);
      if (this.muteToastTimer === 0 && this.muteToastText) {
        this.muteToastText.setVisible(false);
      }
    }
    if (Phaser.Input.Keyboard.JustDown(k.M) && this.sfx) {
      const nextMuted = !this.sfx.isMuted();
      this.sfx.setMuted(nextMuted);
      if (this.muteToastText) {
        this.muteToastText.setText(`Suara: ${nextMuted ? 'mati' : 'nyala'}`).setVisible(true);
        this.muteToastTimer = 1.2;
      }
    }

    // Mendarat: transisi udara -> tanah dengan kecepatan jatuh sebelumnya
    if (!this.prevOnGround && onGround && this.sfx) {
      const vol = getLandVolume(this.prevVelY);
      if (vol > 0) {
        this.sfx.play('land', { volume: vol, pitch: pickPitch(Math.random, 1, 0.06) });
      }
    }

    // Langkah kaki saat bergerak di tanah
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

    const wantJump =
      Phaser.Input.Keyboard.JustDown(c.up) ||
      Phaser.Input.Keyboard.JustDown(k.W) ||
      Phaser.Input.Keyboard.JustDown(k.SPACE);
    if (wantJump && canJump(this.stance, onGround)) {
      player.setVelocityY(-PLAYER_JUMP);
      this.jumpAnimTimer = JUMP_ANIM_MIN_TIME;
      this.sfx?.play('jump', { pitch: pickPitch(Math.random, 1, 0.05) });
    }

    const uiScene = this.scene.get('UI');
    const panelOpen = Boolean(uiScene && uiScene.panelOpen);
    const equippedSlot = this.inventory.slots[this.selectedSlot];
    const equippedItemId = equippedSlot?.itemId ?? null;
    const equippedItemDef = equippedItemId ? ITEMS[equippedItemId] : null;
    const isCrouch = this.stance === 'crouch';

    const swinging = shouldSwing({
      style: equippedItemDef?.heldStyle ?? null,
      leftDown,
      overUI,
      panelOpen,
      holdingItem,
    });
    if (swinging) {
      this.swingElapsed += dt;
    } else {
      this.swingElapsed = 0;
      this.swingItemId = null;
      this.swingPrevFrame = -1;
      this.swingImpactEmitted = false;
    }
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
      this.stanceDebugText.setText(`stance: ${this.stance}\nfloat: weight ${this.floatWeight.toFixed(2)}`);
    }

    // Pilih animasi player (animasi 'attack' menimpa idle/jalan/lompat/jatuh selama mengayun berdiri)
    if (swinging && !isCrouch) {
      const swingTime = equippedItemDef?.swingTime ?? 0.35;
      const attackAnim = this.anims.get('attack');
      const targetFrameRate = 4 / swingTime;
      if (attackAnim) {
        attackAnim.frameRate = targetFrameRate;
      }
      if (this.swingItemId !== equippedItemId || player.anims.currentAnim?.key !== 'attack') {
        player.anims.play('attack', false);
        this.swingItemId = equippedItemId;
        this.swingPrevFrame = -1;
        this.swingImpactEmitted = false;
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

    // Pastikan setTexture/animasi tidak mengubah ukuran/offset hitbox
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

    this.updateDrops(time, dt);

    // Tentukan apakah ada target gali valid saat ini (dipakai juga oleh event swing-impact)
    let hasValidDigTarget = false;

    // Jangan menggali, memasang blok, atau menggambar sorot bidik jika kursor di atas UI atau memegang item
    if (overUI || holdingItem) {
      resetMiningState(this.miningState);
      this.targetOverlay.clear();
      this.emitSwingEvents(equippedItemDef, swinging, hasValidDigTarget, TILE_AIR, isCrouch);
      this.updateHeldItem(equippedItemDef, swinging, isCrouch);
      return;
    }

    // Bidik dengan mouse (dipakai bersama oleh B6 gali & B7 pasang)
    const { col, row } = getTileAtPoint(worldPoint.x, worldPoint.y, TILE_SIZE);
    const inBounds = col >= 0 && col < WORLD_TILES_W && row >= 0 && row < WORLD_TILES_H;
    const tileId = inBounds ? this.worldData[row][col] : TILE_AIR;
    const isAir = tileId === TILE_AIR;
    const inReach =
      inBounds && isInReach(player.body.center.x, player.body.center.y, col, row, REACH_TILES, TILE_SIZE);

    if (isAir) {
      resetMiningState(this.miningState);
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
      const canPlaceNow =
        inBounds &&
        inReach &&
        placeTileId !== null &&
        equippedSlot.count >= 1 &&
        canPlace(this.worldData, col, row, [playerRect], TILE_SIZE);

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
      this.emitSwingEvents(equippedItemDef, swinging, hasValidDigTarget, TILE_AIR, isCrouch);
      this.updateHeldItem(equippedItemDef, swinging, isCrouch);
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
        this.emitSwingEvents(equippedItemDef, swinging, false, tileId, isCrouch);
        this.updateHeldItem(equippedItemDef, swinging, isCrouch);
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
          for (const t of fell.trunks) {
            this.removeTile(t.col, t.row, false);
            this.spawnDrop(t.col, t.row, { itemId: 'wood', count: 1 });
          }
          for (const l of fell.leaves) {
            this.removeTile(l.col, l.row, false);
          }
          if (fell.trunks.length > 0) {
            this.events.emit('tile-broken', { tileId: TILES.trunk.id });
          }
        } else {
          const dropInfo = getDropForTile(tileId);
          this.removeTile(col, row, true);
          if (dropInfo) {
            this.spawnDrop(col, row, dropInfo);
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

    this.emitSwingEvents(equippedItemDef, swinging, hasValidDigTarget, tileId, isCrouch);
    this.updateHeldItem(equippedItemDef, swinging, isCrouch);
  }

  emitSwingEvents(itemDef, swinging, hasTarget, tileId, isCrouch) {
    if (!swinging || !itemDef) return;
    const payload = { itemId: itemDef.id, style: itemDef.heldStyle };

    if (!isCrouch) {
      const frameIdx = Number(this.player.frame?.name ?? -1);
      if (frameIdx === 10 && this.swingPrevFrame !== 10) {
        this.swingImpactEmitted = false;
        this.events.emit('swing-start', payload);
      }
      if (frameIdx === SWING_IMPACT_FRAME && !this.swingImpactEmitted) {
        this.swingImpactEmitted = true;
        this.events.emit('swing-impact', { ...payload, hasTarget, tileId });
      }
      this.swingPrevFrame = frameIdx;
      return;
    }

    const progress = getSwingProgress(this.swingElapsed, itemDef.swingTime ?? 0.35);
    const step = Math.floor(progress * 4);
    if (step === 0 && this.swingPrevFrame !== 0) {
      this.swingImpactEmitted = false;
      this.events.emit('swing-start', payload);
    }
    if (step === 2 && !this.swingImpactEmitted) {
      this.swingImpactEmitted = true;
      this.events.emit('swing-impact', { ...payload, hasTarget, tileId });
    }
    this.swingPrevFrame = step;
  }

  updateHeldItem(itemDef, swinging, isCrouch) {
    if (!this.heldItemImage) return;
    if (!itemDef) {
      this.heldItemImage.setVisible(false);
      return;
    }

    const sheetKey = this.player.texture?.key ?? 'player';
    const rawFrame = this.player.frame?.name;
    const frameIdx = Number.isNaN(Number(rawFrame)) ? 0 : Number(rawFrame);
    const baseAnchor = getAnchor(this.handAnchors, sheetKey, frameIdx, HAND_FALLBACK_ANCHOR);

    if (baseAnchor.hidden) {
      this.heldItemImage.setVisible(false);
      return;
    }

    const anchor = { ...baseAnchor };
    if (isCrouch && swinging) {
      const progress = getSwingProgress(this.swingElapsed, itemDef.swingTime ?? 0.35);
      anchor.angle = -40 + progress * 80;
    }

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

    this.heldItemImage.setVisible(true);
    this.heldItemImage.setOrigin(t.originX, t.originY);
    this.heldItemImage.setFlipX(t.flipX);
    this.heldItemImage.setScale(scale);
    this.heldItemImage.setAngle(t.angleDeg + floatAngle);
    this.heldItemImage.setPosition(Math.round(t.x), Math.round(t.y) + floatDy);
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

  setTile(col, row, tileId) {
    this.worldData[row][col] = tileId;
    if (tileId === TILE_AIR) {
      this.groundLayer.removeTileAt(col, row);
      return;
    }
    const placedTile = this.groundLayer.putTileAt(tileId, col, row);
    if (placedTile) {
      placedTile.setCollision(Boolean(TILE_BY_ID[tileId]?.solid));
    }
  }

  removeTile(col, row, emitBreak = true) {
    const tileId = this.worldData[row][col];
    this.setTile(col, row, TILE_AIR);
    if (emitBreak && tileId !== TILE_AIR) {
      this.events.emit('tile-broken', { tileId });
    }
  }
}

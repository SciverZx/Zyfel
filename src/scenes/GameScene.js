import Phaser from 'phaser';
import {
  TILE_SIZE,
  WORLD_TILES_W, WORLD_TILES_H,
  WORLD_SEED,
  PLAYER_SPEED, PLAYER_JUMP, PLAYER_W, PLAYER_H,
  PLAYER_BODY_W, PLAYER_BODY_OFFSET_X,
  GRAVITY_Y, CAMERA_LERP,
  REACH_TILES,
  TEMP_EQUIPPED_TOOL,
} from '../config.js';
import {
  generateWorld,
  findSurfaceRow,
  TILE_AIR,
} from '../logic/worldgen.js';
import { SOLID_TILE_IDS, TILE_BY_ID } from '../data/tiles.js';
import { TOOLS } from '../data/tools.js';
import {
  getTileAtPoint,
  isInReach,
  canMine,
  createMiningState,
  resetMiningState,
  advanceMining,
} from '../logic/mining.js';

// Scene utama gameplay: dunia dari worldgen.js + tilemap Phaser + animasi player + gali tile mouse (B6).
export default class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    const worldW = WORLD_TILES_W * TILE_SIZE;
    const worldH = WORLD_TILES_H * TILE_SIZE;
    this.physics.world.gravity.y = GRAVITY_Y;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    // Nonaktifkan menu klik kanan browser agar klik kanan bebas dipakai game (B7)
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
    const spawnY = surfaceRow * TILE_SIZE - PLAYER_H / 2;

    this.player = this.physics.add.sprite(spawnX, spawnY, 'player');
    this.player.body.setSize(PLAYER_BODY_W, PLAYER_H);
    this.player.body.setOffset(PLAYER_BODY_OFFSET_X, 0);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.groundLayer);

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, CAMERA_LERP, CAMERA_LERP);

    this.createPlayerAnimations();
    this.player.play('player-idle');

    // Alat sementara untuk uji (akan digantikan hotbar di task C2)
    this.currentToolId = TEMP_EQUIPPED_TOOL;
    this.miningState = createMiningState();
    this.mineOverlay = this.add.graphics().setDepth(10);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,D,SPACE,ONE,TWO');

    this.hudText = this.add.text(6, 6, '', {
      fontSize: '12px', color: '#f4f0e0', stroke: '#1a1410', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(20);
    this.updateHud();
  }

  updateHud() {
    this.hudText.setText(
      `Zyfel - Alat: ${this.currentToolId} (1/2 sementara)\nA/D gerak, W/Spasi lompat, Klik kiri gali`
    );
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
  }

  setPlayerFacing(faceLeft) {
    if (faceLeft && !this.player.flipX) {
      this.player.setFlipX(true);
      this.player.body.setOffset(PLAYER_W - PLAYER_BODY_W - PLAYER_BODY_OFFSET_X, 0);
    } else if (!faceLeft && this.player.flipX) {
      this.player.setFlipX(false);
      this.player.body.setOffset(PLAYER_BODY_OFFSET_X, 0);
    }
  }

  drawMineOverlay(col, row, inBounds, canDigNow, ratio) {
    const g = this.mineOverlay;
    g.clear();
    if (!inBounds) return;

    const px = col * TILE_SIZE;
    const py = row * TILE_SIZE;

    if (!canDigNow) {
      // Merah jika di luar jangkauan, tidak minable, atau tier alat kurang
      g.lineStyle(2, 0xe04848, 0.9);
      g.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      g.fillStyle(0xe04848, 0.16);
      g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      return;
    }

    // Kotak outline tipis putih/kuning jika tile bisa digali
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

  update(_time, delta) {
    const { cursors: c, keys: k, player } = this;
    const dt = Math.min(0.1, delta / 1000);

    // Ganti alat uji sementara (akan digantikan hotbar di task C2)
    if (Phaser.Input.Keyboard.JustDown(k.ONE)) {
      this.currentToolId = 'pickaxe_wood';
      resetMiningState(this.miningState);
      this.updateHud();
    } else if (Phaser.Input.Keyboard.JustDown(k.TWO)) {
      this.currentToolId = 'pickaxe_copper';
      resetMiningState(this.miningState);
      this.updateHud();
    }

    const dir = (c.right.isDown || k.D.isDown ? 1 : 0) - (c.left.isDown || k.A.isDown ? 1 : 0);
    player.setVelocityX(dir * PLAYER_SPEED);

    const pointer = this.input.activePointer;
    const worldPoint = pointer.positionToCamera(this.cameras.main);
    const leftDown = pointer.leftButtonDown();

    if (leftDown) {
      // Saat menahan klik kiri, player menghadap ke sisi kursor
      this.setPlayerFacing(worldPoint.x < player.body.center.x);
    } else if (dir !== 0) {
      this.setPlayerFacing(dir < 0);
    }

    const wantJump =
      Phaser.Input.Keyboard.JustDown(c.up) ||
      Phaser.Input.Keyboard.JustDown(k.W) ||
      Phaser.Input.Keyboard.JustDown(k.SPACE);
    if (wantJump && player.body.blocked.down) player.setVelocityY(-PLAYER_JUMP);

    const onGround = player.body.blocked.down;
    if (!onGround) {
      player.anims.play(player.body.velocity.y < 0 ? 'player-jump' : 'player-fall', true);
    } else if (dir !== 0) {
      player.anims.play('player-walk', true);
    } else {
      player.anims.play('player-idle', true);
    }

    // Bidik dengan mouse: hitung tile di bawah kursor dari koordinat dunia kamera
    const { col, row } = getTileAtPoint(worldPoint.x, worldPoint.y, TILE_SIZE);
    const inBounds = col >= 0 && col < WORLD_TILES_W && row >= 0 && row < WORLD_TILES_H;
    const tileId = inBounds ? this.worldData[row][col] : TILE_AIR;
    const tool = TOOLS[this.currentToolId];
    const inReach =
      inBounds && isInReach(player.body.center.x, player.body.center.y, col, row, REACH_TILES, TILE_SIZE);
    const mineable = inBounds && tileId !== TILE_AIR && canMine(tileId, tool, row, WORLD_TILES_H);
    const canDigNow = inBounds && inReach && mineable;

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
        const brokenKey = TILE_BY_ID[tileId]?.key ?? tileId;
        this.worldData[row][col] = TILE_AIR;
        this.groundLayer.removeTileAt(col, row);
        console.log(`[B6] Tile hancur: ${brokenKey} (${col}, ${row})`);
        this.drawMineOverlay(col, row, true, false, 0);
      } else {
        this.drawMineOverlay(col, row, true, true, result.ratio);
      }
    } else {
      resetMiningState(this.miningState);
      this.drawMineOverlay(col, row, inBounds, canDigNow, 0);
    }
  }
}

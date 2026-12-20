import Phaser from 'phaser';
import {
  TILE_SIZE,
  WORLD_TILES_W, WORLD_TILES_H,
  WORLD_SEED,
  PLAYER_SPEED, PLAYER_JUMP, PLAYER_W, PLAYER_H,
  PLAYER_BODY_W, PLAYER_BODY_OFFSET_X,
  GRAVITY_Y, CAMERA_LERP,
} from '../config.js';
import {
  generateWorld,
  findSurfaceRow,
} from '../logic/worldgen.js';
import { SOLID_TILE_IDS } from '../data/tiles.js';

// Scene utama gameplay: dunia permukaan dari worldgen.js + tilemap Phaser + animasi player.
export default class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    const worldW = WORLD_TILES_W * TILE_SIZE;
    const worldH = WORLD_TILES_H * TILE_SIZE;
    this.physics.world.gravity.y = GRAVITY_Y;
    this.physics.world.setBounds(0, 0, worldW, worldH);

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

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,D,SPACE');

    this.add.text(6, 6, 'Zyfel - Dunia Permukaan (B3a)\nA/D gerak, W/Spasi lompat', {
      fontSize: '12px', color: '#f4f0e0', stroke: '#1a1410', strokeThickness: 3,
    }).setScrollFactor(0);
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

  update() {
    const { cursors: c, keys: k, player } = this;
    const dir = (c.right.isDown || k.D.isDown ? 1 : 0) - (c.left.isDown || k.A.isDown ? 1 : 0);
    player.setVelocityX(dir * PLAYER_SPEED);

    if (dir < 0 && !player.flipX) {
      player.setFlipX(true);
      player.body.setOffset(PLAYER_W - PLAYER_BODY_W - PLAYER_BODY_OFFSET_X, 0);
    } else if (dir > 0 && player.flipX) {
      player.setFlipX(false);
      player.body.setOffset(PLAYER_BODY_OFFSET_X, 0);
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
  }
}

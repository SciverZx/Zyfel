import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, TILE_SIZE,
  WORLD_TILES_W, WORLD_TILES_H,
  PLAYER_SPEED, PLAYER_JUMP, GRAVITY_Y, CAMERA_LERP,
} from '../config.js';

// Placeholder side-view: lantai blok + player yang bisa jalan dan lompat.
// Akan diganti oleh tilemap dinamis + generator dunia (lihat docs/TASKS.md fase B).
export default class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    const worldW = WORLD_TILES_W * TILE_SIZE;
    const worldH = WORLD_TILES_H * TILE_SIZE;
    this.physics.world.gravity.y = GRAVITY_Y;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    const groundTop = GAME_HEIGHT - TILE_SIZE * 3;
    this.ground = this.physics.add.staticGroup();
    for (let x = 0; x < GAME_WIDTH; x += TILE_SIZE) {
      for (let y = groundTop; y < GAME_HEIGHT; y += TILE_SIZE) {
        this.ground.create(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 'tile');
      }
    }

    this.player = this.physics.add.sprite(GAME_WIDTH / 2, groundTop - 64, 'player');
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.ground);

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, CAMERA_LERP, CAMERA_LERP);

    this.createPlayerAnimations();
    this.player.play('player-idle');

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,D,SPACE');

    this.add.text(6, 6, 'Placeholder side-view\nA/D gerak, W/Spasi lompat', {
      fontSize: '12px', color: '#f4f4f4',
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

    if (dir < 0) player.setFlipX(true);
    else if (dir > 0) player.setFlipX(false);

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

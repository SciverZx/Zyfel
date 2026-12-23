import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEBUG_PHYSICS } from './config.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import GameScene from './scenes/GameScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import WinScene from './scenes/WinScene.js';
import PauseScene from './scenes/PauseScene.js';
import UIScene from './scenes/UIScene.js';
import AnchorEditorScene from './scenes/AnchorEditorScene.js';
import SfxTestScene from './scenes/SfxTestScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  pixelArt: true,
  render: { roundPixels: true },
  backgroundColor: '#1a1c2c',
  physics: {
    default: 'arcade',
    arcade: {
      debug: DEBUG_PHYSICS,
      fixedStep: false,
    },
  },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, TitleScene, GameScene, GameOverScene, WinScene, PauseScene, UIScene, AnchorEditorScene, SfxTestScene],
});

window.__game = game;

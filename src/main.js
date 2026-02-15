import { Game } from './core/Game.js';

const container = document.getElementById('game-container');
const game = new Game(container);
game.init().catch(err => {
  console.error('Failed to initialize game:', err);
});

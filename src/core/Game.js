import * as THREE from 'three';
import { GameStateMachine, GameStates } from './GameState.js';
import { Physics } from './Physics.js';
import { InputManager } from './InputManager.js';
import { SoundManager } from './SoundManager.js';
import { SceneManager } from './SceneManager.js';
import { ParticleSystem } from './ParticleSystem.js';
import { ObjectPool } from './ObjectPool.js';
import { FlutterBridge } from './FlutterBridge.js';
import { HUD } from '../ui/HUD.js';
import { Player } from '../entities/Player.js';
import { Obstacle } from '../entities/Obstacle.js';
import { Coin } from '../entities/Coin.js';

export class Game {
  constructor(container) {
    this.container = container;

    // Three.js setup
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.insertBefore(this.renderer.domElement, container.firstChild);

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    this.cameraOffset = new THREE.Vector3(0, 4.5, 7);
    this.cameraLookOffset = new THREE.Vector3(0, 0.5, -10);

    // Scene
    this.threeScene = new THREE.Scene();

    // Core systems
    this.stateMachine = new GameStateMachine();
    this.physics = new Physics();
    this.input = new InputManager(container);
    this.sound = new SoundManager();
    this.sceneManager = new SceneManager();
    this.hud = new HUD();
    this.flutter = new FlutterBridge();

    // Game state
    this.player = null;
    this.particles = null;
    this.currentSpeed = 10;
    this.distanceTraveled = 0;
    this.lastObstacleZ = -30;
    this.lastCoinZ = -20;
    this.screenShake = 0;
    this.selectedScene = 'grass';

    // Object pools
    this.obstaclePool = null;
    this.coinPool = null;

    // Clock
    this.clock = new THREE.Clock();
    this.lastTime = 0;

    // Bind
    this._animate = this._animate.bind(this);
    this._onResize = this._onResize.bind(this);

    this.setupEvents();
    this.setupInput();
    this.setupFlutterBridge();
  }

  setupEvents() {
    window.addEventListener('resize', this._onResize);

    // Handle orientation change
    window.addEventListener('orientationchange', () => {
      setTimeout(this._onResize, 100);
    });

    // State machine listeners
    this.stateMachine.on('stateChange', ({ from, to }) => {
      this.flutter.sendStateChange(to);
      this.onStateChange(from, to);
    });

    // HUD events
    this.hud.on('start', () => this.startGame());
    this.hud.on('restart', () => this.restartGame());
    this.hud.on('resume', () => this.resumeGame());
    this.hud.on('quit', () => this.quitToMenu());
    this.hud.on('menu', () => this.quitToMenu());
    this.hud.on('nextLevel', () => this.nextLevel());
    this.hud.on('sceneSelect', (scene) => { this.selectedScene = scene; });

    // Visibility change - pause when tab hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.stateMachine.is(GameStates.PLAYING)) {
        this.pauseGame();
      }
    });
  }

  setupInput() {
    this.input.on('left', () => {
      if (this.stateMachine.is(GameStates.PLAYING) && this.player) {
        this.player.moveLeft();
      }
    });

    this.input.on('right', () => {
      if (this.stateMachine.is(GameStates.PLAYING) && this.player) {
        this.player.moveRight();
      }
    });

    this.input.on('jump', () => {
      if (this.stateMachine.is(GameStates.PLAYING) && this.player) {
        if (this.player.jump(this.physics)) {
          this.sound.playJump();
        }
      }
    });

    this.input.on('pause', () => {
      if (this.stateMachine.is(GameStates.PLAYING)) {
        this.pauseGame();
      } else if (this.stateMachine.is(GameStates.PAUSED)) {
        this.resumeGame();
      }
    });
  }

  setupFlutterBridge() {
    this.flutter.on('restart', () => this.restartGame());
    this.flutter.on('changeScene', (scene) => {
      if (this.sceneManager.isUnlocked(scene)) {
        this.selectedScene = scene;
        this.restartGame();
      }
    });
    this.flutter.on('pause', () => this.pauseGame());
    this.flutter.on('resume', () => this.resumeGame());
  }

  async init() {
    this.hud.setLoading(0.3);

    // Initialize scene
    this.loadScene(this.selectedScene);
    this.hud.setLoading(0.6);

    // Create player and load ninja panda model
    this.player = new Player(this.threeScene);
    await this.player.loadModel();

    // Particle system
    this.particles = new ParticleSystem(this.threeScene);

    // Object pools
    this.obstaclePool = new ObjectPool(
      () => new Obstacle(this.threeScene),
      20
    );
    this.coinPool = new ObjectPool(
      () => new Coin(this.threeScene),
      30
    );

    this.hud.setLoading(0.9);

    // Initial camera
    this.updateCamera(0);

    this.hud.setLoading(1.0);
    await new Promise(r => setTimeout(r, 300));
    this.hud.hideLoading();

    // Show menu
    this.stateMachine.transition(GameStates.MENU);

    // Start render loop
    this._animate();
  }

  loadScene(name) {
    this.sceneManager.setScene(name, this.threeScene);
    this.selectedScene = name;

    // Re-add player if exists
    if (this.player) {
      this.threeScene.add(this.player.mesh);
    }

    // Re-create particles for new scene
    if (this.particles) {
      this.particles.dispose();
      this.particles = new ParticleSystem(this.threeScene);
    }

    // Re-add pooled objects visibility
    if (this.obstaclePool) {
      for (const obs of this.obstaclePool.active) {
        this.threeScene.add(obs.mesh);
      }
      for (const obs of this.obstaclePool.pool) {
        this.threeScene.add(obs.mesh);
      }
    }
    if (this.coinPool) {
      for (const coin of this.coinPool.active) {
        this.threeScene.add(coin.mesh);
      }
      for (const coin of this.coinPool.pool) {
        this.threeScene.add(coin.mesh);
      }
    }
  }

  onStateChange(from, to) {
    switch (to) {
      case GameStates.MENU:
        this.input.disable();
        this.sound.stopMusic();
        this.hud.showMenu(this.sceneManager.unlockedScenes, this.selectedScene);
        break;
      case GameStates.PLAYING:
        this.input.enable();
        this.hud.hideAll();
        this.hud.showHUD();
        if (from === GameStates.MENU || from === GameStates.GAME_OVER || from === GameStates.LEVEL_COMPLETE) {
          this.sound.init();
          this.sound.resume();
          this.sound.startMusic(this.selectedScene);
        }
        break;
      case GameStates.PAUSED:
        this.input.disable();
        this.hud.showPause();
        this.sound.stopMusic();
        break;
      case GameStates.GAME_OVER:
        this.input.disable();
        this.sound.stopMusic();
        this.sound.playCrash();
        this.flutter.sendGameOver(this.hud.score, this.hud.coins, this.hud.bestScore);
        // Delay to show crash effect
        setTimeout(() => this.hud.showGameOver(), 600);
        break;
      case GameStates.LEVEL_COMPLETE:
        this.input.disable();
        this.sound.stopMusic();
        this.sound.playLevelComplete();
        const nextScene = this.sceneManager.getNextScene();
        if (nextScene) {
          this.sceneManager.unlockScene(nextScene);
        }
        this.flutter.sendLevelComplete(this.selectedScene, this.hud.score);
        setTimeout(() => this.hud.showLevelComplete(nextScene), 500);
        break;
    }
  }

  startGame() {
    this.sound.init();
    this.sound.resume();
    this.resetGame();
    this.loadScene(this.selectedScene);
    this.stateMachine.transition(GameStates.PLAYING);
  }

  restartGame() {
    this.resetGame();
    this.loadScene(this.selectedScene);
    this.stateMachine.transition(GameStates.PLAYING);
  }

  pauseGame() {
    if (this.stateMachine.is(GameStates.PLAYING)) {
      this.stateMachine.transition(GameStates.PAUSED);
    }
  }

  resumeGame() {
    if (this.stateMachine.is(GameStates.PAUSED)) {
      this.clock.getDelta(); // consume accumulated delta
      this.sound.startMusic(this.selectedScene);
      this.stateMachine.transition(GameStates.PLAYING);
    }
  }

  quitToMenu() {
    this.clearEntities();
    this.stateMachine.transition(GameStates.MENU);
  }

  nextLevel() {
    const nextScene = this.sceneManager.getNextScene();
    if (nextScene) {
      this.selectedScene = nextScene;
      this.resetGame();
      this.loadScene(nextScene);
      this.stateMachine.transition(GameStates.PLAYING);
    }
  }

  resetGame() {
    this.clearEntities();
    this.player.reset();
    this.hud.resetScore();
    const config = this.sceneManager.scenes[this.selectedScene]?.config || { speed: 10 };
    this.currentSpeed = config.speed;
    this.distanceTraveled = 0;
    this.lastObstacleZ = -30;
    this.lastCoinZ = -20;
    this.screenShake = 0;
  }

  clearEntities() {
    if (this.obstaclePool) {
      for (const obs of this.obstaclePool.active) {
        obs.deactivate();
      }
      this.obstaclePool.releaseAll();
    }
    if (this.coinPool) {
      for (const coin of this.coinPool.active) {
        coin.deactivate();
      }
      this.coinPool.releaseAll();
    }
  }

  spawnObstacle() {
    const config = this.sceneManager.getConfig();
    const available = config.availableObstacles || ['static_box'];
    const type = available[Math.floor(Math.random() * available.length)];
    const lanes = [-2, 0, 2];
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const z = this.player.mesh.position.z - 60 - Math.random() * 20;

    const obstacle = this.obstaclePool.get();
    obstacle.setup(type, lane, z, config);
    this.lastObstacleZ = z;
  }

  spawnCoin() {
    const lanes = [-2, 0, 2];
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const z = this.player.mesh.position.z - 40 - Math.random() * 20;

    const coin = this.coinPool.get();
    coin.activate(lane, z);
    this.lastCoinZ = z;
  }

  updateSpawning() {
    const config = this.sceneManager.getConfig();
    const playerZ = this.player.mesh.position.z;

    // Spawn obstacles - player moves in -Z, lastObstacleZ is negative and ahead
    // Spawn when the last obstacle is close enough to the player (within 40 units ahead)
    const obstacleGap = config.obstacleSpawnRate * (10 + Math.random() * 5);
    if (this.lastObstacleZ - playerZ > -obstacleGap) {
      this.spawnObstacle();
    }

    // Spawn coins
    const coinGap = config.coinSpawnRate * (6 + Math.random() * 4);
    if (this.lastCoinZ - playerZ > -coinGap) {
      this.spawnCoin();
    }
  }

  checkCollisions() {
    if (!this.player.alive) return;

    const playerBounds = this.physics.getPlayerBounds(this.player);

    // Check obstacle collisions
    for (const obstacle of this.obstaclePool.active) {
      if (!obstacle.active) continue;
      const obsBounds = this.physics.getObstacleBounds(obstacle);
      // Inner mesh Y offset is already baked into collisionSize.h
      // Set center Y to half the collision height (obstacle sits on ground)
      obsBounds.y = obsBounds.h;
      if (this.physics.checkAABB(playerBounds, obsBounds)) {
        this.onPlayerDeath();
        return;
      }
    }

    // Check coin collisions
    const coinsToCollect = [];
    for (const coin of this.coinPool.active) {
      if (!coin.active) continue;
      const coinBounds = this.physics.getCoinBounds(coin);
      if (this.physics.checkAABB(playerBounds, coinBounds)) {
        coinsToCollect.push(coin);
      }
    }

    for (const coin of coinsToCollect) {
      this.collectCoin(coin);
    }
  }

  collectCoin(coin) {
    this.hud.addCoin();
    this.sound.playCoin();
    this.particles.emitCoinPickup(coin.mesh.position.clone());
    coin.deactivate();
    this.coinPool.release(coin);
    this.flutter.sendScoreUpdate(this.hud.score, this.hud.coins);
  }

  onPlayerDeath() {
    this.player.die();
    this.particles.emitCrash(this.player.mesh.position.clone());
    this.screenShake = 0.5;

    // Hide player
    this.player.mesh.visible = false;

    this.stateMachine.transition(GameStates.GAME_OVER);
  }

  cleanupDistantObjects() {
    const playerZ = this.player.mesh.position.z;

    // Release obstacles behind player
    const obsToRelease = [];
    for (const obs of this.obstaclePool.active) {
      if (obs.mesh.position.z > playerZ + 15) {
        obs.deactivate();
        obsToRelease.push(obs);
      }
    }
    for (const obs of obsToRelease) {
      this.obstaclePool.release(obs);
    }

    // Release coins behind player
    const coinsToRelease = [];
    for (const coin of this.coinPool.active) {
      if (coin.mesh.position.z > playerZ + 15) {
        coin.deactivate();
        coinsToRelease.push(coin);
      }
    }
    for (const coin of coinsToRelease) {
      this.coinPool.release(coin);
    }
  }

  updateCamera(dt) {
    const targetPos = new THREE.Vector3(
      this.player.mesh.position.x * 0.3,
      this.player.mesh.position.y + this.cameraOffset.y,
      this.player.mesh.position.z + this.cameraOffset.z
    );

    this.camera.position.lerp(targetPos, dt > 0 ? Math.min(1, dt * 5) : 1);

    const lookAt = new THREE.Vector3(
      this.player.mesh.position.x * 0.5,
      this.player.mesh.position.y + 1,
      this.player.mesh.position.z + this.cameraLookOffset.z
    );
    this.camera.lookAt(lookAt);

    // Screen shake
    if (this.screenShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake * 0.5;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 0.3;
      this.screenShake -= dt * 2;
      if (this.screenShake < 0) this.screenShake = 0;
    }
  }

  _animate() {
    requestAnimationFrame(this._animate);

    const dt = Math.min(this.clock.getDelta(), 0.05); // cap at 50ms

    if (this.stateMachine.is(GameStates.PLAYING)) {
      const config = this.sceneManager.getConfig();

      // Speed up over time
      this.currentSpeed = Math.min(
        config.maxSpeed,
        this.currentSpeed + config.speedIncrement * dt
      );

      // Move player forward (negative Z)
      this.player.mesh.position.z -= this.currentSpeed * dt;
      this.distanceTraveled += this.currentSpeed * dt;

      // Score based on distance
      this.hud.addScore(this.currentSpeed * dt * 0.5);

      // Update player
      const friction = config.friction !== undefined ? config.friction : 1.0;
      this.player.update(dt, this.physics, friction);

      // Update obstacles
      for (const obs of this.obstaclePool.active) {
        obs.update(dt);
      }

      // Update coins
      for (const coin of this.coinPool.active) {
        coin.update(dt);
      }

      // Spawning
      this.updateSpawning();

      // Collisions
      this.checkCollisions();

      // Cleanup
      this.cleanupDistantObjects();

      // Update scene
      this.sceneManager.update(dt, this.player.mesh.position.z);

      // Particles
      this.particles.update(dt);

      // Check level complete
      if (this.distanceTraveled >= config.levelLength) {
        this.stateMachine.transition(GameStates.LEVEL_COMPLETE);
      }

      // Flutter score updates
      this.flutter.sendScoreUpdate(this.hud.score, this.hud.coins);
    }

    // Update camera (always, even when paused for smooth transition)
    if (this.player) {
      this.updateCamera(dt);
    }

    // Update HUD
    this.hud.update(dt);

    // Update particles even when paused (for visual polish)
    if (this.particles && !this.stateMachine.is(GameStates.MENU)) {
      this.particles.update(dt);
    }

    // Render
    this.renderer.render(this.threeScene, this.camera);
  }

  _onResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.input.destroy();
    this.sound.stopMusic();
    if (this.player) this.player.dispose();
    if (this.particles) this.particles.dispose();
    this.renderer.dispose();
  }
}

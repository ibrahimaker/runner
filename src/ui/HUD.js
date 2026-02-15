export class HUD {
  constructor() {
    this.hud = document.getElementById('hud');
    this.scoreEl = document.getElementById('hud-score');
    this.coinsEl = document.getElementById('hud-coins');
    this.bestEl = document.getElementById('hud-best');

    this.menuScreen = document.getElementById('menu-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.completeScreen = document.getElementById('complete-screen');
    this.loadingScreen = document.getElementById('loading-screen');
    this.loadingBar = document.getElementById('loading-bar');

    this.sceneSelect = document.getElementById('scene-select');
    this.controlsHint = document.getElementById('controls-hint');

    this.score = 0;
    this.coins = 0;
    this.bestScore = this.loadBestScore();
    this.displayScore = 0;

    this.callbacks = {};
  }

  on(event, cb) {
    this.callbacks[event] = cb;
  }

  emit(event, data) {
    if (this.callbacks[event]) this.callbacks[event](data);
  }

  loadBestScore() {
    try {
      return parseInt(localStorage.getItem('cuberunner_best') || '0', 10);
    } catch (e) { return 0; }
  }

  saveBestScore() {
    try {
      localStorage.setItem('cuberunner_best', String(this.bestScore));
    } catch (e) {}
  }

  setLoading(progress) {
    if (this.loadingBar) {
      this.loadingBar.style.width = `${progress * 100}%`;
    }
  }

  hideLoading() {
    this.loadingScreen.style.opacity = '0';
    setTimeout(() => {
      this.loadingScreen.style.display = 'none';
    }, 300);
  }

  showMenu(unlockedScenes, currentScene) {
    this.hideAll();
    this.menuScreen.classList.remove('hidden');

    // Build scene select buttons
    this.sceneSelect.innerHTML = '';
    const scenes = [
      { id: 'grass', label: 'Grass' },
      { id: 'lava', label: 'Lava' },
      { id: 'ice', label: 'Ice' },
      { id: 'neon', label: 'Neon' }
    ];

    scenes.forEach(s => {
      const btn = document.createElement('button');
      btn.className = 'scene-btn';
      btn.dataset.scene = s.id;
      btn.textContent = s.label;
      const unlocked = unlockedScenes.includes(s.id);
      if (!unlocked) btn.classList.add('locked');
      if (s.id === currentScene) btn.classList.add('active');

      btn.addEventListener('click', () => {
        if (!unlocked) return;
        // Deselect all
        this.sceneSelect.querySelectorAll('.scene-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.emit('sceneSelect', s.id);
      });

      this.sceneSelect.appendChild(btn);
    });

    // Controls hint
    const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.controlsHint.textContent = isMobile
      ? 'Swipe left/right to move, Swipe up or tap to jump'
      : 'Arrow keys or A/D to move, Space to jump, P to pause';

    // Start button
    document.getElementById('btn-start').onclick = () => this.emit('start');
  }

  showHUD() {
    this.hud.classList.remove('hidden');
  }

  hideHUD() {
    this.hud.classList.add('hidden');
  }

  showPause() {
    this.hideAll();
    this.showHUD();
    this.pauseScreen.classList.remove('hidden');
    document.getElementById('btn-resume').onclick = () => this.emit('resume');
    document.getElementById('btn-quit').onclick = () => this.emit('quit');
  }

  showGameOver() {
    this.hideAll();
    this.gameoverScreen.classList.remove('hidden');

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore();
    }

    document.getElementById('final-score').textContent = Math.floor(this.score);
    document.getElementById('final-best').textContent = Math.floor(this.bestScore);

    document.getElementById('btn-restart').onclick = () => this.emit('restart');
    document.getElementById('btn-menu').onclick = () => this.emit('menu');
  }

  showLevelComplete(nextSceneName) {
    this.hideAll();
    this.completeScreen.classList.remove('hidden');
    document.getElementById('complete-score').textContent = Math.floor(this.score);

    const btnNext = document.getElementById('btn-next');
    if (nextSceneName) {
      btnNext.style.display = 'block';
      btnNext.onclick = () => this.emit('nextLevel');
    } else {
      btnNext.style.display = 'none';
    }

    document.getElementById('btn-complete-menu').onclick = () => this.emit('menu');
  }

  hideAll() {
    this.menuScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.gameoverScreen.classList.add('hidden');
    this.completeScreen.classList.add('hidden');
    this.hideHUD();
  }

  resetScore() {
    this.score = 0;
    this.coins = 0;
    this.displayScore = 0;
    this.updateDisplay();
  }

  addScore(amount) {
    this.score += amount;
  }

  addCoin() {
    this.coins++;
    this.score += 10;
  }

  updateDisplay() {
    // Smooth score display
    this.displayScore += (this.score - this.displayScore) * 0.1;
    if (Math.abs(this.displayScore - this.score) < 1) this.displayScore = this.score;

    this.scoreEl.textContent = Math.floor(this.displayScore);
    this.coinsEl.textContent = this.coins;
    this.bestEl.textContent = Math.floor(this.bestScore);
  }

  update(dt) {
    this.updateDisplay();
  }
}

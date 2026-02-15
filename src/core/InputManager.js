export class InputManager {
  constructor(element) {
    this.element = element;
    this.callbacks = { left: [], right: [], jump: [], pause: [] };
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchStartTime = 0;
    this.swipeThreshold = 30;
    this.enabled = false;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);

    document.addEventListener('keydown', this._onKeyDown);
    element.addEventListener('touchstart', this._onTouchStart, { passive: false });
    element.addEventListener('touchend', this._onTouchEnd, { passive: false });
  }

  on(action, cb) {
    if (this.callbacks[action]) this.callbacks[action].push(cb);
  }

  emit(action) {
    if (!this.enabled) return;
    if (this.callbacks[action]) this.callbacks[action].forEach(cb => cb());
  }

  enable() { this.enabled = true; }
  disable() { this.enabled = false; }

  _onKeyDown(e) {
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        this.emit('left');
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        this.emit('right');
        break;
      case 'ArrowUp':
      case 'Space':
      case 'KeyW':
        e.preventDefault();
        this.emit('jump');
        break;
      case 'Escape':
      case 'KeyP':
        e.preventDefault();
        this.emit('pause');
        break;
    }
  }

  _onTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    this.touchStartTime = Date.now();
  }

  _onTouchEnd(e) {
    e.preventDefault();
    if (!e.changedTouches.length) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;
    const dt = Date.now() - this.touchStartTime;

    if (dt > 500) return; // too slow

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (absDx < this.swipeThreshold && absDy < this.swipeThreshold) {
      // tap = jump
      this.emit('jump');
      return;
    }

    if (absDx > absDy) {
      if (dx > this.swipeThreshold) this.emit('right');
      else if (dx < -this.swipeThreshold) this.emit('left');
    } else {
      if (dy < -this.swipeThreshold) this.emit('jump');
    }
  }

  isMobile() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  destroy() {
    document.removeEventListener('keydown', this._onKeyDown);
    this.element.removeEventListener('touchstart', this._onTouchStart);
    this.element.removeEventListener('touchend', this._onTouchEnd);
  }
}

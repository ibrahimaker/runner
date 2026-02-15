export class FlutterBridge {
  constructor() {
    this.enabled = false;
    this.channel = null;
    this.detectFlutter();
  }

  detectFlutter() {
    // Check for Flutter WebView JavaScriptChannel
    if (window.FlutterChannel) {
      this.channel = window.FlutterChannel;
      this.enabled = true;
    }

    // Listen for messages from Flutter
    window.addEventListener('message', (event) => {
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        this.handleFlutterMessage(data);
      } catch (e) {}
    });

    // Expose API for Flutter
    window.CubeRunnerAPI = {
      restart: () => this.emit('restart'),
      changeScene: (scene) => this.emit('changeScene', scene),
      pause: () => this.emit('pause'),
      resume: () => this.emit('resume'),
      getScore: () => this.lastScore || 0,
      getState: () => this.lastState || 'MENU'
    };
  }

  handleFlutterMessage(data) {
    if (!data || !data.action) return;
    switch (data.action) {
      case 'restart': this.emit('restart'); break;
      case 'changeScene': this.emit('changeScene', data.scene); break;
      case 'pause': this.emit('pause'); break;
      case 'resume': this.emit('resume'); break;
    }
  }

  // Event system
  on(event, cb) {
    if (!this._listeners) this._listeners = {};
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(cb);
  }

  emit(event, data) {
    if (!this._listeners?.[event]) return;
    this._listeners[event].forEach(cb => cb(data));
  }

  // Send data to Flutter
  sendToFlutter(type, data) {
    const message = JSON.stringify({ type, ...data });

    // postMessage
    if (window.parent !== window) {
      window.parent.postMessage(message, '*');
    }

    // JavaScriptChannel
    if (this.channel) {
      try { this.channel.postMessage(message); } catch (e) {}
    }
  }

  sendScoreUpdate(score, coins) {
    this.lastScore = score;
    this.sendToFlutter('scoreUpdate', { score, coins });
  }

  sendStateChange(state) {
    this.lastState = state;
    this.sendToFlutter('stateChange', { state });
  }

  sendGameOver(score, coins, bestScore) {
    this.sendToFlutter('gameOver', { score, coins, bestScore });
  }

  sendLevelComplete(scene, score) {
    this.sendToFlutter('levelComplete', { scene, score });
  }
}

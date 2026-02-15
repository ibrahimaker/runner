export class SoundManager {
  constructor() {
    this.audioCtx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.initialized = false;
    this.currentMusic = null;
  }

  init() {
    if (this.initialized) return;
    try {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.audioCtx.destination);

      this.musicGain = this.audioCtx.createGain();
      this.musicGain.gain.value = 0.3;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.audioCtx.createGain();
      this.sfxGain.gain.value = 0.6;
      this.sfxGain.connect(this.masterGain);

      this.initialized = true;
    } catch (e) {
      console.warn('Audio not supported:', e);
    }
  }

  resume() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playTone(freq, duration, type = 'square', gainNode = null) {
    if (!this.initialized) return;
    const ctx = this.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(gainNode || this.sfxGain);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  playJump() {
    if (!this.initialized) return;
    this.playTone(400, 0.15, 'square');
    setTimeout(() => this.playTone(600, 0.1, 'square'), 50);
  }

  playCoin() {
    if (!this.initialized) return;
    this.playTone(800, 0.1, 'sine');
    setTimeout(() => this.playTone(1200, 0.15, 'sine'), 80);
  }

  playCrash() {
    if (!this.initialized) return;
    const ctx = this.audioCtx;
    const bufferSize = ctx.sampleRate * 0.3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    source.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  playLevelComplete() {
    if (!this.initialized) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.3, 'sine'), i * 150);
    });
  }

  startMusic(sceneType) {
    this.stopMusic();
    if (!this.initialized) return;

    const ctx = this.audioCtx;
    const musicNotes = {
      grass: [262, 330, 392, 330],
      lava: [220, 262, 220, 196],
      ice: [330, 392, 494, 392],
      neon: [440, 523, 440, 349]
    };

    const notes = musicNotes[sceneType] || musicNotes.grass;
    let noteIndex = 0;

    const playNote = () => {
      if (!this.currentMusic) return;
      const freq = notes[noteIndex % notes.length];
      this.playTone(freq, 0.4, 'triangle', this.musicGain);
      noteIndex++;
      this.currentMusic.timer = setTimeout(playNote, 500);
    };

    this.currentMusic = { timer: null };
    playNote();
  }

  stopMusic() {
    if (this.currentMusic) {
      clearTimeout(this.currentMusic.timer);
      this.currentMusic = null;
    }
  }

  setMasterVolume(v) {
    if (this.masterGain) this.masterGain.gain.value = Math.max(0, Math.min(1, v));
  }
}

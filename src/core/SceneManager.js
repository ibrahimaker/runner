import { GrassScene } from '../scenes/GrassScene.js';
import { LavaScene } from '../scenes/LavaScene.js';
import { IceScene } from '../scenes/IceScene.js';
import { NeonScene } from '../scenes/NeonScene.js';

export class SceneManager {
  constructor() {
    this.scenes = {
      grass: new GrassScene(),
      lava: new LavaScene(),
      ice: new IceScene(),
      neon: new NeonScene()
    };
    this.currentScene = null;
    this.currentSceneName = 'grass';
    this.sceneOrder = ['grass', 'lava', 'ice', 'neon'];
    this.unlockedScenes = this.loadUnlocked();
  }

  loadUnlocked() {
    try {
      const saved = localStorage.getItem('cuberunner_unlocked');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return ['grass']; // grass always unlocked
  }

  saveUnlocked() {
    try {
      localStorage.setItem('cuberunner_unlocked', JSON.stringify(this.unlockedScenes));
    } catch (e) {}
  }

  unlockScene(name) {
    if (!this.unlockedScenes.includes(name)) {
      this.unlockedScenes.push(name);
      this.saveUnlocked();
    }
  }

  isUnlocked(name) {
    return this.unlockedScenes.includes(name);
  }

  getNextScene() {
    const idx = this.sceneOrder.indexOf(this.currentSceneName);
    if (idx < this.sceneOrder.length - 1) {
      return this.sceneOrder[idx + 1];
    }
    return null; // no more scenes
  }

  setScene(name, threeScene) {
    if (!this.scenes[name]) return;
    this.currentSceneName = name;
    this.currentScene = this.scenes[name];
    this.currentScene.create(threeScene);
    return this.currentScene;
  }

  getConfig() {
    return this.currentScene?.config || {};
  }

  update(dt, playerZ) {
    this.currentScene?.update(dt, playerZ);
  }
}

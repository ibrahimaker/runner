export const GameStates = {
  LOADING: 'LOADING',
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE'
};

export class GameStateMachine {
  constructor() {
    this.currentState = GameStates.LOADING;
    this.listeners = new Map();
    this.previousState = null;
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  emit(event, data) {
    const cbs = this.listeners.get(event);
    if (cbs) cbs.forEach(cb => cb(data));
  }

  transition(newState) {
    if (newState === this.currentState) return;
    const oldState = this.currentState;
    this.previousState = oldState;
    this.currentState = newState;
    this.emit('stateChange', { from: oldState, to: newState });
  }

  is(state) {
    return this.currentState === state;
  }
}

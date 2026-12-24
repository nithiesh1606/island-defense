(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  const STATES = {
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY",
  };

  class GameStateManager {
    constructor(totalLevels) {
      this.STATES = STATES;
      this.totalLevels = totalLevels;
      this.mode = STATES.TITLE;
      this.levelIndex = 0;
      this.totalShardsCollected = 0;
      this.elapsedTime = 0;
      this.listeners = new Set();
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    _emit() {
      for (const fn of this.listeners) {
        fn(this);
      }
    }

    setMode(nextMode) {
      if (this.mode === nextMode) return;
      this.mode = nextMode;
      this._emit();
    }

    startNewGame() {
      this.levelIndex = 0;
      this.totalShardsCollected = 0;
      this.elapsedTime = 0;
      this.mode = STATES.PLAYING;
      this._emit();
    }

    restartLevel() {
      this.mode = STATES.PLAYING;
      this._emit();
    }

    advanceLevel() {
      if (this.levelIndex + 1 < this.totalLevels) {
        this.levelIndex += 1;
        this.mode = STATES.PLAYING;
      } else {
        this.mode = STATES.VICTORY;
      }
      this._emit();
    }

    togglePause() {
      if (this.mode === STATES.PLAYING) {
        this.setMode(STATES.PAUSED);
      } else if (this.mode === STATES.PAUSED) {
        this.setMode(STATES.PLAYING);
      }
    }
  }

  Kaleido.STATES = STATES;
  Kaleido.GameStateManager = GameStateManager;
})(window);

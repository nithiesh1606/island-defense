(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastRotateSound = 0;
      this.ambientNode = null;
    }

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      this._startAmbient();
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.ambientNode && this.ctx) {
        this.ambientNode.gain.setTargetAtTime(
          this.muted ? 0 : 0.025,
          this.ctx.currentTime,
          0.2
        );
      }
      return this.muted;
    }

    _startAmbient() {
      if (!this.ctx || this.ambientNode) return;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.value = 110; // low A2 cathedral drone
      osc2.frequency.value = 164.81; // fifth E3
      gain.gain.value = this.muted ? 0 : 0.022;
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);
      osc1.start();
      osc2.start();
      this.ambientNode = gain;
    }

    _tone(freq, duration, type = "sine", volume = 0.08, delay = 0, slideTo = null) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    playSelect() {
      this._tone(660, 0.14, "sine", 0.06, 0, 880);
    }

    playRotate() {
      const now = performance.now();
      if (now - this.lastRotateSound < 95) return;
      this.lastRotateSound = now;
      this._tone(420, 0.05, "triangle", 0.028, 0, 490);
    }

    playShardCollect() {
      this._tone(523.25, 0.16, "sine", 0.07, 0);
      this._tone(659.25, 0.16, "sine", 0.07, 0.06);
      this._tone(783.99, 0.24, "sine", 0.08, 0.12);
    }

    playCollectorLit() {
      this._tone(440, 0.32, "triangle", 0.07, 0);
      this._tone(554.37, 0.35, "sine", 0.06, 0.05);
      this._tone(659.25, 0.42, "sine", 0.07, 0.1);
    }

    playTileWarning() {
      this._tone(160, 0.18, "sawtooth", 0.05, 0, 110);
    }

    playTileCollapse() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.28);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(220, t + 0.28);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);
    }

    playVictory() {
      this._tone(523.25, 0.3, "triangle", 0.08, 0);
      this._tone(659.25, 0.32, "triangle", 0.08, 0.1);
      this._tone(783.99, 0.36, "triangle", 0.08, 0.2);
      this._tone(1046.5, 0.65, "sine", 0.09, 0.3);
    }

    playDefeat() {
      this._tone(240, 0.38, "sawtooth", 0.06, 0, 150);
      this._tone(180, 0.52, "triangle", 0.07, 0.18, 95);
    }
  }

  Kaleido.SoundManager = SoundManager;
})(window);

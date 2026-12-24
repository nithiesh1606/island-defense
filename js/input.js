(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  class InputManager {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.config = config;
      this.keysDown = new Set();
      this.keysPressed = new Set();
      this.pointer = {
        x: config.VIRTUAL_WIDTH / 2,
        y: config.VIRTUAL_HEIGHT / 2,
        down: false,
        justPressed: false,
        justReleased: false,
        wheelDelta: 0,
      };

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onBlur = this._onBlur.bind(this);
      this._onPointerMove = this._onPointerMove.bind(this);
      this._onPointerDown = this._onPointerDown.bind(this);
      this._onPointerUp = this._onPointerUp.bind(this);
      this._onWheel = this._onWheel.bind(this);

      window.addEventListener("keydown", this._onKeyDown, { passive: false });
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("blur", this._onBlur);
      canvas.addEventListener("pointermove", this._onPointerMove);
      canvas.addEventListener("pointerdown", this._onPointerDown);
      window.addEventListener("pointerup", this._onPointerUp);
      canvas.addEventListener("wheel", this._onWheel, { passive: false });
    }

    _onKeyDown(e) {
      const code = e.code;
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Space",
        ].includes(code)
      ) {
        e.preventDefault();
      }
      if (!this.keysDown.has(code)) {
        this.keysPressed.add(code);
      }
      this.keysDown.add(code);
    }

    _onKeyUp(e) {
      this.keysDown.delete(e.code);
    }

    _onBlur() {
      this.keysDown.clear();
      this.keysPressed.clear();
      this.pointer.down = false;
    }

    _updatePointer(e) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      this.pointer.x =
        ((e.clientX - rect.left) / rect.width) * this.config.VIRTUAL_WIDTH;
      this.pointer.y =
        ((e.clientY - rect.top) / rect.height) * this.config.VIRTUAL_HEIGHT;
    }

    _onPointerMove(e) {
      this._updatePointer(e);
    }

    _onPointerDown(e) {
      this._updatePointer(e);
      if (!this.pointer.down) {
        this.pointer.justPressed = true;
      }
      this.pointer.down = true;
    }

    _onPointerUp() {
      if (this.pointer.down) {
        this.pointer.justReleased = true;
      }
      this.pointer.down = false;
    }

    _onWheel(e) {
      e.preventDefault();
      this.pointer.wheelDelta += Math.sign(e.deltaY);
    }

    isDown(code) {
      return this.keysDown.has(code);
    }

    wasPressed(code) {
      return this.keysPressed.has(code);
    }

    getMoveVector() {
      let x = 0;
      let y = 0;
      if (this.isDown("KeyA") || this.isDown("ArrowLeft")) x -= 1;
      if (this.isDown("KeyD") || this.isDown("ArrowRight")) x += 1;
      if (this.isDown("KeyW") || this.isDown("ArrowUp")) y -= 1;
      if (this.isDown("KeyS") || this.isDown("ArrowDown")) y += 1;
      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      return { x, y };
    }

    endFrame() {
      this.keysPressed.clear();
      this.pointer.justPressed = false;
      this.pointer.justReleased = false;
      this.pointer.wheelDelta = 0;
    }

    destroy() {
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      window.removeEventListener("blur", this._onBlur);
      this.canvas.removeEventListener("pointermove", this._onPointerMove);
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      window.removeEventListener("pointerup", this._onPointerUp);
      this.canvas.removeEventListener("wheel", this._onWheel);
    }
  }

  Kaleido.InputManager = InputManager;
})(window);

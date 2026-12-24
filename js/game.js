(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  class Game {
    constructor(canvas, hudCallbacks) {
      this.config = Kaleido.CONFIG;
      this.canvas = canvas;
      this.hudCallbacks = hudCallbacks || {};

      this.input = new Kaleido.InputManager(canvas, this.config);
      this.sound = Kaleido.SoundManager ? new Kaleido.SoundManager() : null;
      this.state = new Kaleido.GameStateManager(Kaleido.LEVELS.length);
      this.collision = Kaleido.CollisionSystem;
      this.renderer = new Kaleido.Renderer(canvas, this.config);

      this.world = null;
      this.time = 0;
      this.rafId = null;
      this.lastFrame = 0;

      this.loadLevel(0);
      this.renderer.resize();
      this._emitHud();
    }

    loadLevel(index) {
      const def = Kaleido.LEVELS[index];
      this.world = {
        levelId: def.id,
        levelName: def.name,
        guidedHint: def.guidedHint || null,
        tutorialStep: def.id === 1 ? 0 : -1,
        tutorialFlags: { moved: false, selected: false, rotated: false, lit: false },
        player: {
          x: def.spawn.x,
          y: def.spawn.y,
          vx: 0,
          vy: 0,
          r: this.config.PLAYER.radius,
          facing: 0,
          animState: "idle", // "idle" | "walk" | "interact"
          animTime: 0,
          interactTarget: null,
          stepTimer: 0,
        },
        emitter: { ...def.emitter },
        receiver: { ...def.receiver },
        exit: { ...def.exit },
        walls: def.walls.map((w) => ({ ...w })),
        mirrors: def.mirrors.map((m) => ({ ...m })),
        shards: def.shards.map((s) => ({ ...s, collected: false })),
        unstableTiles: (def.unstableTiles || []).map((t) => ({
          ...t,
          state: "active", // "active" | "warning" | "collapsing" | "destroyed"
          timer: 2.0,
          chipTimer: 0,
        })),
        collectors: (def.collectors || []).map((c) => ({
          ...c,
          x: c.cx,
          y: c.cy,
          t: c.phase || 0,
          illuminated: false,
          wasIlluminated: false,
          charge: 0,
          holdTime: 0,
          requiredHold: c.requiredHold || 1.6,
          sustained: false,
          breakTimer: 0,
          totalLitTime: 0,
        })),
        hazards: def.hazards.map((h) => ({ ...h })),
        beamSegments: [],
        beamHits: [],
        receiverActive: false,
        nearbyMirrorId: null,
        selectedMirrorId: null,
        draggingMirrorId: null,
        dayTime: 0,
        dayDuration: this.config.DAY_DURATION_SECONDS || 60,
        dayProgress: 0,
        stability: 100,
        particles: [],
      };
      this._updateBeam();
      this._emitHud();
    }

    startLoop() {
      this.lastFrame = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastFrame) / 1000, this.config.MAX_DT);
        this.lastFrame = now;
        this.update(dt);
        this.renderer.render(this.world, this.time, this.state.mode);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    update(dt) {
      this.time += dt;

      if (
        this.input.wasPressed("KeyP") ||
        this.input.wasPressed("Escape")
      ) {
        this.state.togglePause();
      }

      if (
        this.state.mode === Kaleido.STATES.PLAYING &&
        this.input.wasPressed("KeyR")
      ) {
        this.restartCurrentLevel();
        this.input.endFrame();
        return;
      }

      if (this.state.mode !== Kaleido.STATES.PLAYING) {
        this.input.endFrame();
        return;
      }

      this.state.elapsedTime += dt;
      this._updatePlayer(dt);
      this._updateUnstableTiles(dt);
      this._updateMirrors(dt);
      this._updateCollectors(dt);
      this._updateHazards(dt);
      this._updateShards();
      this._updateBeam();
      this._updateDaylightCycle(dt);
      this._updateParticles(dt);

      // Check exit gate once receiver is active
      if (
        this.world.receiverActive &&
        this.collision.circleOverlap(
          this.world.player.x,
          this.world.player.y,
          this.world.player.r,
          this.world.exit.x,
          this.world.exit.y,
          this.world.exit.r - 4
        )
      ) {
        const collected = this.world.shards.filter((s) => s.collected).length;
        this.state.totalShardsCollected += collected;
        this.state.markLevelCompleted(this.state.levelIndex);
        if (this.sound) this.sound.playVictory();
        if (this.state.levelIndex + 1 >= Kaleido.LEVELS.length) {
          this.state.setMode(Kaleido.STATES.VICTORY);
        } else {
          this.state.setMode(Kaleido.STATES.LEVEL_COMPLETE);
        }
      }

      this._emitHud();
      this.input.endFrame();
    }

    _updatePlayer(dt) {
      const shiftHeld = this.input.isDown("ShiftLeft") || this.input.isDown("ShiftRight");
      const move = shiftHeld && this.world.selectedMirrorId ? { x: 0, y: 0 } : this.input.getMoveVector();
      const p = this.world.player;
      const { speed, accel, decel } = this.config.PLAYER;

      const targetVx = move.x * speed;
      const targetVy = move.y * speed;
      const moving = move.x !== 0 || move.y !== 0;

      // Snappy exponential smoothing for responsive, precise movement
      const rate = moving ? accel : decel;
      const blend = 1 - Math.exp(-rate * dt);
      p.vx += (targetVx - p.vx) * blend;
      p.vy += (targetVy - p.vy) * blend;

      if (!moving && Math.hypot(p.vx, p.vy) < 4) {
        p.vx = 0;
        p.vy = 0;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Smoothly update facing direction when moving
      const curSpeed = Math.hypot(p.vx, p.vy);
      if (moving) {
        p.facing = Math.atan2(move.y, move.x);
      }

      // Resolve wall collisions
      for (const wall of this.world.walls) {
        this.collision.resolveCircleRect(p, wall);
      }

      // Destroyed unstable floor tiles are permanently impassable
      if (this.world.unstableTiles) {
        for (const tile of this.world.unstableTiles) {
          if (tile.state === "destroyed") {
            this.collision.resolveCircleRect(p, tile);
          }
        }
      }

      // Resolve mirror pedestal collisions
      for (const mirror of this.world.mirrors) {
        this.collision.resolveCircleCircle(p, {
          x: mirror.x,
          y: mirror.y,
          r: this.config.MIRROR.radius,
        });
      }

      // Clamp safely inside chamber bounds
      p.x = this.collision.clamp(p.x, p.r + 36, this.config.VIRTUAL_WIDTH - p.r - 36);
      p.y = this.collision.clamp(p.y, p.r + 36, this.config.VIRTUAL_HEIGHT - p.r - 36);

      // Animation state machine
      p.animTime += dt;
      if (curSpeed > 18) {
        p.animState = "walk";
        p.stepTimer -= dt;
        if (p.stepTimer <= 0) {
          p.stepTimer = 0.22;
          this.world.particles.push({
            x: p.x - Math.cos(p.facing) * 10 + (Math.random() - 0.5) * 6,
            y: p.y - Math.sin(p.facing) * 10 + (Math.random() - 0.5) * 6,
            vx: -p.vx * 0.12,
            vy: -p.vy * 0.12,
            size: 2.2,
            color: "rgba(245, 201, 106, 0.55)",
            life: 0.28,
            maxLife: 0.28,
          });
        }
      } else {
        p.animState = "idle";
        p.stepTimer = 0.05;
      }
    }

    _updateUnstableTiles(dt) {
      const tiles = this.world.unstableTiles;
      if (!tiles) return;
      const p = this.world.player;

      for (const tile of tiles) {
        if (tile.state === "destroyed") continue;

        const inside =
          p.x >= tile.x &&
          p.x <= tile.x + tile.w &&
          p.y >= tile.y &&
          p.y <= tile.y + tile.h;

        // Trigger countdown once when player steps onto an active tile
        if (tile.state === "active" && inside) {
          tile.state = "warning";
          tile.timer = 2.0;
          tile.chipTimer = 0.16;
          this._spawnBurst(tile.x + tile.w / 2, tile.y + tile.h / 2, "#f5c96a", 5);
          if (this.sound) this.sound.playTileWarning();
          continue;
        }

        // Countdown runs independently and never resets if the player leaves
        if (tile.state === "warning" || tile.state === "collapsing") {
          tile.timer -= dt;
          tile.chipTimer -= dt;

          if (tile.timer <= 0.5 && tile.state === "warning") {
            tile.state = "collapsing";
            this._spawnBurst(tile.x + tile.w / 2, tile.y + tile.h / 2, "#ff9b6a", 6);
          }

          if (tile.chipTimer <= 0 && tile.timer > 0) {
            tile.chipTimer = tile.state === "collapsing" ? 0.08 : 0.22;
            this.world.particles.push({
              x: tile.x + Math.random() * tile.w,
              y: tile.y + Math.random() * tile.h,
              vx: (Math.random() - 0.5) * (tile.state === "collapsing" ? 65 : 35),
              vy: (Math.random() - 0.5) * (tile.state === "collapsing" ? 65 : 35),
              size: 2 + Math.random() * 2.2,
              color: tile.state === "collapsing" ? "#ff5c77" : "#f5c96a",
              life: 0.35,
              maxLife: 0.35,
            });
          }

          if (tile.timer <= 0) {
            tile.timer = 0;
            tile.state = "destroyed";
            const cx = tile.x + tile.w / 2;
            const cy = tile.y + tile.h / 2;
            this._spawnBurst(cx, cy, "#d8b467", 14);
            this._spawnBurst(cx, cy, "#ff5c77", 10);
            if (this.sound) this.sound.playTileCollapse();
          }
        }
      }
    }

    _updateMirrors(dt) {
      const p = this.world.player;
      const ptr = this.input.pointer;
      const mirrorRadius = this.config.MIRROR.radius;

      // 1. Find nearest mirror to player for proximity prompt
      let nearest = null;
      let bestDist = this.config.PLAYER.interactRadius;
      for (const m of this.world.mirrors) {
        const d = Math.hypot(m.x - p.x, m.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = m;
        }
      }
      this.world.nearbyMirrorId = nearest ? nearest.id : null;

      // 2. Mouse click selection & drag start
      if (ptr.justPressed) {
        let clicked = null;
        for (const m of this.world.mirrors) {
          if (Math.hypot(m.x - ptr.x, m.y - ptr.y) <= mirrorRadius + 10) {
            clicked = m;
            break;
          }
        }
        if (clicked) {
          this.world.selectedMirrorId = clicked.id;
          this.world.draggingMirrorId = clicked.id;
          if (this.sound) this.sound.playSelect();
        } else {
          this.world.selectedMirrorId = null;
          this.world.draggingMirrorId = null;
        }
      }

      if (ptr.justReleased) {
        this.world.draggingMirrorId = null;
      }

      // 3. Keyboard selection toggle (Space near a mirror)
      if (this.input.wasPressed("Space")) {
        if (this.world.selectedMirrorId) {
          this.world.selectedMirrorId = null;
        } else if (nearest) {
          this.world.selectedMirrorId = nearest.id;
        }
      }

      // Determine active target mirror (selected takes priority over nearby)
      const activeMirror =
        this.world.mirrors.find((m) => m.id === this.world.selectedMirrorId) ||
        nearest ||
        null;

      p.interactTarget = null;
      if (!activeMirror || !activeMirror.rotatable) return;

      let interacted = false;

      // 4. Rotation via Q/E keys or mouse wheel (clamped to rotation limits)
      const rotSpeed = this.config.MIRROR.rotateSpeed;
      if (this.input.isDown("KeyQ")) {
        activeMirror.angle -= rotSpeed * dt;
        interacted = true;
      }
      if (this.input.isDown("KeyE")) {
        activeMirror.angle += rotSpeed * dt;
        interacted = true;
      }
      if (ptr.wheelDelta !== 0 && this.world.selectedMirrorId) {
        activeMirror.angle += ptr.wheelDelta * this.config.MIRROR.rotateStep;
        interacted = true;
      }

      if (
        typeof activeMirror.minAngle === "number" &&
        typeof activeMirror.maxAngle === "number"
      ) {
        activeMirror.angle = this.collision.clamp(
          activeMirror.angle,
          activeMirror.minAngle,
          activeMirror.maxAngle
        );
      }

      // 5. Repositioning via Mouse Drag
      if (this.world.draggingMirrorId === activeMirror.id && ptr.down) {
        activeMirror.x = ptr.x;
        activeMirror.y = ptr.y;
        this._constrainMirror(activeMirror);
        interacted = true;
      }

      // 6. Repositioning via Shift + WASD/Arrows when selected
      const shiftHeld = this.input.isDown("ShiftLeft") || this.input.isDown("ShiftRight");
      if (shiftHeld && this.world.selectedMirrorId === activeMirror.id) {
        const move = this.input.getMoveVector();
        if (move.x !== 0 || move.y !== 0) {
          activeMirror.x += move.x * 130 * dt;
          activeMirror.y += move.y * 130 * dt;
          this._constrainMirror(activeMirror);
          interacted = true;
        }
      }

      if (interacted) {
        p.animState = "interact";
        p.interactTarget = { x: activeMirror.x, y: activeMirror.y };
        p.facing = Math.atan2(activeMirror.y - p.y, activeMirror.x - p.x);
        if (this.sound) this.sound.playRotate();
      }
    }

    _constrainMirror(mirror) {
      const r = this.config.MIRROR.radius;
      const circle = { x: mirror.x, y: mirror.y, r };
      for (const wall of this.world.walls) {
        this.collision.resolveCircleRect(circle, wall);
      }
      for (const other of this.world.mirrors) {
        if (other.id === mirror.id) continue;
        this.collision.resolveCircleCircle(circle, { x: other.x, y: other.y, r: r + 8 });
      }
      mirror.x = this.collision.clamp(circle.x, 36 + r, this.config.VIRTUAL_WIDTH - 36 - r);
      mirror.y = this.collision.clamp(circle.y, 36 + r, this.config.VIRTUAL_HEIGHT - 36 - r);
    }

    _updateCollectors(dt) {
      const collectors = this.world.collectors;
      if (!collectors) return;

      for (const c of collectors) {
        c.t += c.speed * (c.dir || 1) * dt;
        const fx = c.freqX || 1;
        const fy = c.freqY || 1;

        c.x = c.cx + Math.cos(c.t * fx) * c.rx;
        c.y = c.cy + Math.sin(c.t * fy) * c.ry;

        // Keep collectors within chamber boundaries
        c.x = this.collision.clamp(c.x, 36 + c.r, this.config.VIRTUAL_WIDTH - 36 - c.r);
        c.y = this.collision.clamp(c.y, 36 + c.r, this.config.VIRTUAL_HEIGHT - 36 - c.r);

        // Continuous illumination timer & brightness charge tracking
        if (c.breakTimer > 0) {
          c.breakTimer = Math.max(0, c.breakTimer - dt);
        }

        if (c.illuminated) {
          c.holdTime += dt;
          c.totalLitTime += dt;
          c.charge = Math.min(1, c.holdTime / c.requiredHold);
          if (c.holdTime >= c.requiredHold) {
            if (!c.sustained) {
              this._spawnBurst(c.x, c.y, "#fff7cc", 12);
              if (this.sound) this.sound.playCollectorLit();
            }
            c.sustained = true;
          }
        } else {
          if (c.wasIlluminated && !c.sustained && c.holdTime > 0.12) {
            c.breakTimer = 0.65; // brief indicator that continuity was broken
          }
          c.holdTime = 0;
          c.sustained = false;
          c.charge = Math.max(0, c.charge - dt * 0.55);
        }
        c.wasIlluminated = c.illuminated;
      }
    }

    _updateHazards() {
      const p = this.world.player;
      for (const h of this.world.hazards) {
        const t = (Math.sin(this.time * h.speed * Math.PI + h.phase) + 1) / 2;
        h.x = h.ax + (h.bx - h.ax) * t;
        h.y = h.ay + (h.by - h.ay) * t;

      if (
        this.collision.circleOverlap(p.x, p.y, p.r, h.x, h.y, h.r - 2)
      ) {
        this._spawnBurst(p.x, p.y, this.config.COLORS.hazard, 14);
        if (this.sound) this.sound.playDefeat();
        this.state.setMode(Kaleido.STATES.GAME_OVER);
      }
      }
    }

    _updateShards() {
      const p = this.world.player;
      for (const s of this.world.shards) {
        if (s.collected) continue;
        if (this.collision.circleOverlap(p.x, p.y, p.r, s.x, s.y, 12)) {
          s.collected = true;
          this._spawnBurst(s.x, s.y, this.config.COLORS.shard, 10);
          if (this.sound) this.sound.playShardCollect();
        }
      }
    }

    _updateBeam() {
      const segments = [];
      const hits = [];
      let receiverActive = false;

      // Reset collector illumination before ray pass
      if (this.world.collectors) {
        for (const c of this.world.collectors) {
          c.illuminated = false;
        }
      }

      const half = this.config.MIRROR.halfLength;
      const maxLen = this.config.MAX_BEAM_LENGTH;
      const maxBounces = this.config.MAX_BEAM_BOUNCES;
      const maxRays = this.config.MAX_TOTAL_RAYS;
      const minIntensity = this.config.MIN_BEAM_INTENSITY;

      // Queue supports multiple consecutive reflections and prismatic beam splitting
      const queue = [
        {
          ox: this.world.emitter.x,
          oy: this.world.emitter.y,
          dx: Math.cos(this.world.emitter.angle),
          dy: Math.sin(this.world.emitter.angle),
          color: this.config.COLORS.beamGlow,
          intensity: 1.0,
          depth: 0,
          lastRef: null,
        },
      ];

      let raysProcessed = 0;

      while (queue.length > 0 && raysProcessed < maxRays) {
        const ray = queue.shift();
        raysProcessed += 1;

        if (ray.depth > maxBounces || ray.intensity < minIntensity) {
          continue;
        }

        // Normalize incoming ray direction
        const dLen = Math.hypot(ray.dx, ray.dy) || 1;
        const dx = ray.dx / dLen;
        const dy = ray.dy / dLen;

        let closest = {
          t: maxLen,
          x: ray.ox + dx * maxLen,
          y: ray.oy + dy * maxLen,
          type: "none",
          ref: null,
        };

        // Intersect walls
        for (const w of this.world.walls) {
          const hit = this.collision.rayRect(ray.ox, ray.oy, dx, dy, w);
          if (hit && hit.t < closest.t) {
            closest = { ...hit, type: "wall", ref: w };
          }
        }

        // Intersect solar receiver crystal
        const rHit = this.collision.rayCircle(
          ray.ox,
          ray.oy,
          dx,
          dy,
          this.world.receiver.x,
          this.world.receiver.y,
          this.world.receiver.r
        );
        if (rHit && rHit.t < closest.t) {
          closest = { ...rHit, type: "receiver", ref: this.world.receiver };
        }

        // Intersect mirrors & central symmetry shards (skip immediate self-hit)
        for (const m of this.world.mirrors) {
          if (m === ray.lastRef) continue;
          const mx = Math.cos(m.angle) * half;
          const my = Math.sin(m.angle) * half;
          const hit = this.collision.raySegment(
            ray.ox,
            ray.oy,
            dx,
            dy,
            m.x - mx,
            m.y - my,
            m.x + mx,
            m.y + my
          );
          if (hit && hit.t < closest.t) {
            closest = { ...hit, type: "mirror", ref: m };
          }
        }

        segments.push({
          x1: ray.ox,
          y1: ray.oy,
          x2: closest.x,
          y2: closest.y,
          color: ray.color,
          intensity: ray.intensity,
        });

        // Detect illumination of moving light collectors along this ray segment
        if (this.world.collectors) {
          for (const c of this.world.collectors) {
            const cHit = this.collision.rayCircle(ray.ox, ray.oy, dx, dy, c.x, c.y, c.r + 3);
            if (cHit && cHit.t <= closest.t) {
              c.illuminated = true;
              hits.push({
                x: cHit.x,
                y: cHit.y,
                color: "#fff7cc",
                type: "collector",
                intensity: ray.intensity,
              });
            }
          }
        }

        if (closest.type !== "none") {
          hits.push({
            x: closest.x,
            y: closest.y,
            color:
              closest.type === "receiver"
                ? this.config.COLORS.crystalActive
                : ray.color,
            type: closest.type,
            intensity: ray.intensity,
          });
        }

        if (closest.type === "receiver") {
          receiverActive = true;
          continue;
        }
        if (closest.type !== "mirror") {
          continue;
        }

        // Compute surface normal oriented against the incoming ray
        const m = closest.ref;
        let nx = -Math.sin(m.angle);
        let ny = Math.cos(m.angle);
        if (dx * nx + dy * ny > 0) {
          nx = -nx;
          ny = -ny;
        }

        // Reflect: r = d - 2 * dot(d, n) * n
        const dot = dx * nx + dy * ny;
        let rdx = dx - 2 * dot * nx;
        let rdy = dy - 2 * dot * ny;
        const rLen = Math.hypot(rdx, rdy) || 1;
        rdx /= rLen;
        rdy /= rLen;

        const reflectivity = typeof m.reflectivity === "number" ? m.reflectivity : 0.96;
        const nextColor = m.tint || ray.color;

        // 1. Reflected ray
        const reflIntensity = ray.intensity * reflectivity;
        if (reflIntensity >= minIntensity && ray.depth + 1 <= maxBounces) {
          queue.push({
            ox: closest.x + rdx * 2.0,
            oy: closest.y + rdy * 2.0,
            dx: rdx,
            dy: rdy,
            color: nextColor,
            intensity: reflIntensity,
            depth: ray.depth + 1,
            lastRef: m,
          });
        }

        // 2. Beam splitting: translucent central symmetry shards also transmit a tinted ray
        if (m.isSymmetryShard) {
          const transIntensity = ray.intensity * 0.48;
          if (transIntensity >= minIntensity && ray.depth + 1 <= maxBounces) {
            queue.push({
              ox: closest.x + dx * 2.5,
              oy: closest.y + dy * 2.5,
              dx,
              dy,
              color: nextColor,
              intensity: transIntensity,
              depth: ray.depth + 1,
              lastRef: m,
            });
          }
        }
      }

      this.world.beamSegments = segments;
      this.world.beamHits = hits;
      this.world.receiverActive = receiverActive;
    }

    _spawnBurst(x, y, color, count) {
      const list = this.world.particles;
      for (let i = 0; i < count; i++) {
        if (list.length >= 120) list.shift();
        const a = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 120;
        const maxLife = 0.35 + Math.random() * 0.25;
        list.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          size: 2 + Math.random() * 3,
          color,
          life: maxLife,
          maxLife,
        });
      }
    }

    _updateDaylightCycle(dt) {
      this.world.dayTime += dt;
      this.world.dayProgress = Math.min(1, this.world.dayTime / this.world.dayDuration);

      // Illumination stability check:
      // - Level 1: receiver crystal OR any collector lit
      // - Level 2: BOTH independently moving collectors must be lit simultaneously
      const collectors = this.world.collectors || [];
      const litCollectors = collectors.filter((c) => c.illuminated || c.sustained).length;
      const isLit =
        this.world.levelId === 2 && collectors.length >= 2
          ? litCollectors === collectors.length
          : this.world.receiverActive || litCollectors > 0;

      const isHard = this.world.levelId === 2;
      const recoverRate = isHard ? 10 : this.config.STABILITY_RECOVER_RATE || 14;
      const drainRate = isHard ? 13 : this.config.STABILITY_DRAIN_RATE || 10;

      if (isLit) {
        this.world.stability = Math.min(100, this.world.stability + recoverRate * dt);
      } else {
        this.world.stability = Math.max(0, this.world.stability - drainRate * dt);
      }

      if (this.world.stability <= 0) {
        if (this.sound) this.sound.playDefeat();
        this.state.setMode(Kaleido.STATES.GAME_OVER);
        return;
      }

      // Contextual tutorial/puzzle guidance
      if (this.world.levelId === 1) {
        this._updateLevel1Tutorial();
      } else if (this.world.levelId === 2) {
        if (litCollectors === 0) {
          this.world.guidedHint = "Twin Sanctum: Aim m1 into the central symmetry shards to split the beam across both lanes!";
        } else if (litCollectors === 1) {
          this.world.guidedHint = "1/2 collectors lit — adjust a central shard or m2/m3 to hit the second collector simultaneously!";
        } else {
          const pct = Math.round(this.world.dayProgress * 100);
          this.world.guidedHint = `Both collectors lit! Hold dual illumination until Dusk (${pct}%)!`;
        }
      }

      // Completing the full daylight cycle with stability > 0 completes the level
      if (this.world.dayProgress >= 1.0 && this.world.stability > 0) {
        const collected = this.world.shards.filter((s) => s.collected).length;
        this.state.totalShardsCollected += collected;
        this.state.markLevelCompleted(this.state.levelIndex);
        if (this.sound) this.sound.playVictory();
        if (this.state.levelIndex + 1 >= Kaleido.LEVELS.length) {
          this.state.setMode(Kaleido.STATES.VICTORY);
        } else {
          this.state.setMode(Kaleido.STATES.LEVEL_COMPLETE);
        }
      }
    }

    _updateLevel1Tutorial() {
      const f = this.world.tutorialFlags;
      const p = this.world.player;
      const spawn = Kaleido.LEVELS[0].spawn;

      if (!f.moved && Math.hypot(p.x - spawn.x, p.y - spawn.y) > 36) {
        f.moved = true;
      }
      if (!f.selected && this.world.selectedMirrorId) {
        f.selected = true;
      }
      if (
        !f.rotated &&
        (this.input.isDown("KeyQ") ||
          this.input.isDown("KeyE") ||
          this.input.pointer.wheelDelta !== 0)
      ) {
        f.rotated = true;
      }
      const anyCollectorLit =
        this.world.collectors &&
        this.world.collectors.some((c) => c.illuminated || c.sustained);
      if (!f.lit && (anyCollectorLit || this.world.receiverActive)) {
        f.lit = true;
      }

      if (!f.moved) {
        this.world.guidedHint = "Step 1/5: Move across the rose window with WASD or Arrow keys.";
      } else if (!f.selected) {
        this.world.guidedHint = "Step 2/5: Approach a mirror shard and press Space or Click to select it.";
      } else if (!f.rotated) {
        this.world.guidedHint = "Step 3/5: Rotate the selected shard with Q / E or the Mouse Wheel.";
      } else if (!f.lit) {
        this.world.guidedHint = "Step 4/5: Reflect the beam onto the moving collector or sanctum crystal.";
      } else {
        const pct = Math.round(this.world.dayProgress * 100);
        this.world.guidedHint = `Step 5/5: Maintain illumination until Dusk (${pct}%) — or exit the golden gate!`;
      }
    }

    _updateParticles(dt) {
      const list = this.world.particles;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          list.splice(i, 1);
        }
      }
    }

    _emitHud() {
      if (!this.hudCallbacks.onUpdate || !this.world) return;
      const collected = this.world.shards.filter((s) => s.collected).length;
      const collectors = this.world.collectors || [];
      const litCount = collectors.filter((c) => c.sustained).length;
      const selectedMirror = this.world.mirrors.find(
        (m) => m.id === this.world.selectedMirrorId
      );
      const tileHazard =
        this.world.unstableTiles &&
        this.world.unstableTiles.some(
          (t) => t.state === "warning" || t.state === "collapsing"
        );
      let hazardText = "";
      if (this.world.stability < 35) {
        hazardText = "⚠ Low Illumination Stability!";
      } else if (tileHazard) {
        hazardText = "⚠ Unstable Floor Collapsing!";
      }

      this.hudCallbacks.onUpdate({
        levelId: this.world.levelId,
        levelName: this.world.levelName,
        shardsCollected: collected,
        shardsTotal: this.world.shards.length,
        collectorsLit: litCount,
        collectorsTotal: collectors.length,
        receiverActive: this.world.receiverActive,
        dayProgress: this.world.dayProgress,
        stability: this.world.stability,
        selectedShardId: selectedMirror ? selectedMirror.id : null,
        selectedShardAngleDeg: selectedMirror
          ? Math.round(((selectedMirror.angle * 180) / Math.PI + 360) % 360)
          : null,
        hazardText,
      });
    }

    startNewGame() {
      if (this.sound) this.sound.unlock();
      this.state.startNewGame();
      this.loadLevel(this.state.levelIndex);
    }

    startLevel(index) {
      if (this.sound) this.sound.unlock();
      const safeIndex = Math.max(0, Math.min(index, Kaleido.LEVELS.length - 1));
      this.state.levelIndex = safeIndex;
      this.state.setMode(Kaleido.STATES.PLAYING);
      this.loadLevel(safeIndex);
    }

    restartCurrentLevel() {
      this.state.restartLevel();
      this.loadLevel(this.state.levelIndex);
    }

    nextLevel() {
      this.state.advanceLevel();
      if (this.state.mode === Kaleido.STATES.PLAYING) {
        this.loadLevel(this.state.levelIndex);
      }
    }
  }

  Kaleido.Game = Game;
})(window);

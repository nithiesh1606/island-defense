(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  class Renderer {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.config = config;
      this.scale = 1;
    }

    resize() {
      const { VIRTUAL_WIDTH, VIRTUAL_HEIGHT } = this.config;
      const padding = 24;
      const availW = Math.max(320, window.innerWidth - padding);
      const availH = Math.max(180, window.innerHeight - padding);
      const aspect = VIRTUAL_WIDTH / VIRTUAL_HEIGHT;

      let displayW = availW;
      let displayH = displayW / aspect;
      if (displayH > availH) {
        displayH = availH;
        displayW = displayH * aspect;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.style.width = `${Math.floor(displayW)}px`;
      this.canvas.style.height = `${Math.floor(displayH)}px`;
      this.canvas.width = Math.floor(displayW * dpr);
      this.canvas.height = Math.floor(displayH * dpr);
      this.scale = this.canvas.width / VIRTUAL_WIDTH;
    }

    render(world, time, mode) {
      const ctx = this.ctx;
      const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = this.config;

      ctx.save();
      ctx.scale(this.scale, this.scale);

      // Dedicated stained-glass rose window backdrop for the main menu
      if (mode === "TITLE") {
        this._drawRoseWindowMenu(ctx, W, H, time);
        ctx.restore();
        return;
      }

      // 1. Background + kaleidoscopic radial motif
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);
      this._drawKaleidoBackdrop(ctx, W, H, time);

      // 1b. Unstable floor tiles
      this._drawUnstableTiles(ctx, world.unstableTiles, time, COLORS);

      // 2. Walls
      this._drawWalls(ctx, world.walls, COLORS);

      // 3. Exit gate
      this._drawExit(ctx, world.exit, world.receiverActive, time, COLORS);

      // 4. Shards
      this._drawShards(ctx, world.shards, time, COLORS);

      // 5. Light beam path & intersection flares
      this._drawBeam(ctx, world.beamSegments, world.beamHits, world.receiverActive, time, COLORS);

      // 6. Emitter, Receiver & Moving Light Collectors
      this._drawCollectors(ctx, world.collectors, time, COLORS);
      this._drawEmitter(ctx, world.emitter, time, COLORS);
      this._drawReceiver(ctx, world.receiver, world.receiverActive, time, COLORS);

      // 7. Mirrors
      this._drawMirrors(
        ctx,
        world.mirrors,
        world.nearbyMirrorId,
        world.selectedMirrorId,
        time,
        COLORS
      );

      // 8. Hazards
      this._drawHazards(ctx, world.hazards, time, COLORS);

      // 9. Particles
      this._drawParticles(ctx, world.particles);

      // 10. Player
      this._drawPlayer(ctx, world.player, world.nearbyMirrorId, time, COLORS);

      // 11. Subtle guided hint banner on Level 1
      if (world.guidedHint) {
        const text = world.receiverActive
          ? "Beam aligned! Step into the glowing golden exit gate."
          : world.guidedHint;
        ctx.save();
        ctx.font = "600 12px Segoe UI, sans-serif";
        const w = ctx.measureText(text).width + 26;
        const bx = (W - w) / 2;
        const by = H - 62;
        ctx.fillStyle = "rgba(11, 15, 27, 0.82)";
        ctx.strokeStyle = world.receiverActive
          ? COLORS.beamCore
          : "rgba(245, 201, 106, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, w, 24, 999);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = world.receiverActive ? COLORS.beamCore : COLORS.playerBody;
        ctx.fillText(text, W / 2, by + 12);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawRoseWindowMenu(ctx, W, H, time) {
      const cx = W / 2;
      const cy = H / 2;

      // Deep cathedral night-sky gradient
      const sky = ctx.createRadialGradient(cx, cy, 40, cx, cy, W * 0.65);
      sky.addColorStop(0, "#1c2142");
      sky.addColorStop(0.55, "#0e1226");
      sky.addColorStop(1, "#070912");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Sweeping stained-glass light shafts
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < 6; i++) {
        const a = time * 0.08 + (i * Math.PI) / 3;
        const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * 520, Math.sin(a) * 520);
        const palette = [
          "rgba(92, 230, 230, 0.14)",
          "rgba(245, 201, 106, 0.12)",
          "rgba(230, 106, 200, 0.12)",
        ];
        grad.addColorStop(0, palette[i % palette.length]);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 560, a - 0.12, a + 0.12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Ornate stained-glass rose window
      ctx.save();
      ctx.translate(cx, cy);
      const outerR = Math.min(W, H) * 0.46;

      // Outer leaded halo
      ctx.strokeStyle = "rgba(245, 201, 106, 0.38)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, outerR + 12, 0, Math.PI * 2);
      ctx.stroke();

      // 12 stained-glass petals
      const glassColors = [
        "rgba(92, 230, 230, 0.24)",
        "rgba(230, 106, 200, 0.22)",
        "rgba(245, 201, 106, 0.22)",
        "rgba(104, 145, 255, 0.24)",
      ];

      ctx.save();
      ctx.rotate(time * 0.035);
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 12);
        const shimmer = 0.8 + 0.2 * Math.sin(time * 1.4 + i * 0.9);
        ctx.globalAlpha = shimmer;

        // Outer petal pane
        ctx.fillStyle = glassColors[i % glassColors.length];
        ctx.strokeStyle = "rgba(245, 201, 106, 0.42)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(64, 0);
        ctx.quadraticCurveTo(outerR * 0.62, 46, outerR, 0);
        ctx.quadraticCurveTo(outerR * 0.62, -46, 64, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner jewel diamond
        ctx.fillStyle = glassColors[(i + 2) % glassColors.length];
        ctx.beginPath();
        ctx.moveTo(outerR * 0.35, 0);
        ctx.lineTo(outerR * 0.56, 16);
        ctx.lineTo(outerR * 0.78, 0);
        ctx.lineTo(outerR * 0.56, -16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Counter-rotating inner astrolabe ring
      ctx.save();
      ctx.rotate(-time * 0.06);
      ctx.strokeStyle = "rgba(92, 230, 230, 0.38)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, outerR * 0.52, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.fillStyle = i % 2 === 0 ? "#f5c96a" : "#5ce6e6";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * outerR * 0.52, Math.sin(a) * outerR * 0.52, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Luminous core
      const coreGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, 120);
      coreGlow.addColorStop(0, "rgba(255, 244, 200, 0.35)");
      coreGlow.addColorStop(0.5, "rgba(92, 230, 230, 0.14)");
      coreGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Drifting prism dust motes
      ctx.save();
      for (let i = 0; i < 24; i++) {
        const px = ((i * 173 + time * (12 + (i % 5) * 3)) % (W + 40)) - 20;
        const py = ((i * 97 + Math.sin(time * 0.8 + i) * 36) % H + H) % H;
        const r = 1.2 + (i % 3) * 0.9;
        ctx.globalAlpha = 0.25 + 0.35 * Math.sin(time * 2 + i);
        ctx.fillStyle = i % 3 === 0 ? "#f5c96a" : i % 3 === 1 ? "#5ce6e6" : "#e66ac8";
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawKaleidoBackdrop(ctx, W, H, time) {
      const cx = W / 2;
      const cy = H / 2;
      const maxR = Math.min(W, H) * 0.48;

      ctx.save();

      // 1. Deep stained-glass vignette base (low contrast for high readability)
      const bgGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, W * 0.62);
      bgGrad.addColorStop(0, "#151c36");
      bgGrad.addColorStop(0.5, "#0f152a");
      bgGrad.addColorStop(1, "#090d1a");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Subtle orthogonal symmetry axes
      ctx.strokeStyle = "rgba(245, 201, 106, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(W, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, H);
      ctx.stroke();

      // 3. Outer radial stained-glass rose window (12-fold symmetry)
      ctx.save();
      ctx.translate(cx, cy);

      const paneTints = [
        "rgba(42, 92, 138, 0.16)",  // muted sapphire
        "rgba(96, 52, 118, 0.15)",  // muted amethyst
        "rgba(36, 104, 112, 0.15)", // muted teal
        "rgba(130, 96, 46, 0.13)",  // muted amber
      ];

      // Subtle breathing light shift
      const glowPulse = 0.92 + 0.08 * Math.sin(time * 0.8);

      // Outer circular stained-glass sector panes
      for (let i = 0; i < 12; i++) {
        const a0 = (i * Math.PI * 2) / 12;
        const a1 = ((i + 1) * Math.PI * 2) / 12;
        const mid = (a0 + a1) / 2;

        // Annular wedge panel
        ctx.save();
        ctx.globalAlpha = glowPulse;
        ctx.fillStyle = paneTints[i % paneTints.length];
        ctx.beginPath();
        ctx.arc(0, 0, maxR * 0.96, a0, a1);
        ctx.arc(0, 0, maxR * 0.62, a1, a0, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(216, 180, 103, 0.18)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();

        // Pointed lancet petal inside each sector
        ctx.save();
        ctx.rotate(mid);
        ctx.fillStyle = paneTints[(i + 2) % paneTints.length];
        ctx.strokeStyle = "rgba(216, 180, 103, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(maxR * 0.34, 0);
        ctx.quadraticCurveTo(maxR * 0.54, 24, maxR * 0.78, 0);
        ctx.quadraticCurveTo(maxR * 0.54, -24, maxR * 0.34, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Outer leaded spoke line
        ctx.strokeStyle = "rgba(216, 180, 103, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(maxR * 0.78, 0);
        ctx.lineTo(maxR * 1.15, 0);
        ctx.stroke();

        // Small jewel medallion along outer track
        ctx.fillStyle = i % 2 === 0
          ? "rgba(92, 230, 230, 0.16)"
          : "rgba(245, 201, 106, 0.16)";
        ctx.beginPath();
        ctx.arc(maxR * 0.87, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(216, 180, 103, 0.25)";
        ctx.stroke();
        ctx.restore();
      }

      // 4. Inner 8-fold symmetry geometric panels
      ctx.save();
      ctx.rotate(time * 0.015);
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 8);
        ctx.fillStyle = i % 2 === 0
          ? "rgba(92, 230, 230, 0.07)"
          : "rgba(230, 106, 200, 0.07)";
        ctx.strokeStyle = "rgba(92, 230, 230, 0.16)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(maxR * 0.26, 18);
        ctx.lineTo(maxR * 0.44, 0);
        ctx.lineTo(maxR * 0.26, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 5. Concentric circular brass tracks
      const tracks = [0.22, 0.44, 0.62, 0.78, 0.96, 1.04];
      for (let t = 0; t < tracks.length; t++) {
        ctx.strokeStyle = t % 2 === 0
          ? "rgba(216, 180, 103, 0.19)"
          : "rgba(92, 230, 230, 0.12)";
        ctx.lineWidth = t === 4 ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, maxR * tracks[t], 0, Math.PI * 2);
        ctx.stroke();
      }

      // Tick marks along the 0.62 circular track (compass/heliostat motif)
      ctx.strokeStyle = "rgba(245, 201, 106, 0.16)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI * 2) / 48;
        const r0 = maxR * 0.60;
        const r1 = maxR * (i % 4 === 0 ? 0.645 : 0.63);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.stroke();
      }

      // Central rosette hub
      ctx.fillStyle = "rgba(245, 201, 106, 0.08)";
      ctx.strokeStyle = "rgba(245, 201, 106, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // 6. Decorative leaded corner borders (inside outer 36px walls)
      const inset = 42;
      const size = 64;
      const corners = [
        { x: inset, y: inset, sx: 1, sy: 1 },
        { x: W - inset, y: inset, sx: -1, sy: 1 },
        { x: inset, y: H - inset, sx: 1, sy: -1 },
        { x: W - inset, y: H - inset, sx: -1, sy: -1 },
      ];

      ctx.strokeStyle = "rgba(216, 180, 103, 0.26)";
      ctx.fillStyle = "rgba(92, 230, 230, 0.07)";
      ctx.lineWidth = 1.4;

      for (const c of corners) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.sx, c.sy);

        // Corner triangle stained-glass pane
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(size, 0);
        ctx.lineTo(0, size);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner arc filigree
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.52, 0, Math.PI / 2);
        ctx.stroke();

        // Small corner diamond
        ctx.fillStyle = "rgba(245, 201, 106, 0.18)";
        ctx.beginPath();
        ctx.moveTo(14, 6);
        ctx.lineTo(20, 14);
        ctx.lineTo(14, 22);
        ctx.lineTo(8, 14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawUnstableTiles(ctx, tiles, time, COLORS) {
      if (!tiles || !tiles.length) return;

      for (const tile of tiles) {
        ctx.save();

        if (tile.state === "destroyed") {
          // Dark impassable void with jagged inner rim
          ctx.fillStyle = "rgba(4, 5, 10, 0.94)";
          ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
          ctx.strokeStyle = "rgba(255, 92, 119, 0.45)";
          ctx.lineWidth = 2;
          ctx.strokeRect(tile.x + 1, tile.y + 1, tile.w - 2, tile.h - 2);

          ctx.strokeStyle = "rgba(216, 180, 103, 0.16)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tile.x + 8, tile.y + 8);
          ctx.lineTo(tile.x + tile.w - 8, tile.y + tile.h - 8);
          ctx.moveTo(tile.x + tile.w - 8, tile.y + 8);
          ctx.lineTo(tile.x + 8, tile.y + tile.h - 8);
          ctx.stroke();
          ctx.restore();
          continue;
        }

        const isWarning = tile.state === "warning" || tile.state === "collapsing";
        const isCollapsing = tile.state === "collapsing";

        // Subtle jitter during warning's final half and intense jitter while collapsing
        const jitterAmp = isCollapsing ? 2.4 : isWarning && tile.timer < 1.0 ? 1.2 : 0;
        const jx = jitterAmp ? Math.sin(time * 58) * jitterAmp : 0;
        const jy = jitterAmp ? Math.cos(time * 52) * jitterAmp : 0;
        ctx.translate(jx, jy);

        // Shrink slightly during collapsing stage for visual depth
        if (isCollapsing) {
          const shrink = Math.max(0.84, 0.84 + (tile.timer / 0.5) * 0.16);
          const cx = tile.x + tile.w / 2;
          const cy = tile.y + tile.h / 2;
          ctx.translate(cx, cy);
          ctx.scale(shrink, shrink);
          ctx.translate(-cx, -cy);
        }

        // Base glass-stone plate
        ctx.fillStyle = isCollapsing
          ? `rgba(255, 92, 119, ${0.28 + 0.14 * Math.sin(time * 24)})`
          : isWarning
            ? "rgba(245, 201, 106, 0.22)"
            : "rgba(216, 180, 103, 0.08)";
        ctx.fillRect(tile.x, tile.y, tile.w, tile.h);

        ctx.strokeStyle = isCollapsing
          ? COLORS.hazard
          : isWarning
            ? COLORS.playerBody
            : "rgba(216, 180, 103, 0.42)";
        ctx.lineWidth = isWarning ? 2 : 1.3;
        ctx.strokeRect(tile.x + 0.5, tile.y + 0.5, tile.w - 1, tile.h - 1);

        // Progressive crack lines
        ctx.strokeStyle = isCollapsing ? "#ffd1d9" : "rgba(245, 201, 106, 0.55)";
        ctx.lineWidth = isWarning ? 1.5 : 1;
        ctx.beginPath();
        const cx = tile.x + tile.w / 2;
        const cy = tile.y + tile.h / 2;
        ctx.moveTo(tile.x + 12, tile.y + 10);
        ctx.lineTo(cx, cy);
        ctx.lineTo(tile.x + tile.w - 10, tile.y + tile.h - 14);
        if (isWarning) {
          ctx.moveTo(tile.x + tile.w - 12, tile.y + 12);
          ctx.lineTo(cx, cy);
          ctx.lineTo(tile.x + 14, tile.y + tile.h - 10);
        }
        ctx.stroke();

        // Countdown label while warning or collapsing
        if (isWarning) {
          ctx.font = "700 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = isCollapsing ? "#ffffff" : COLORS.beamCore;
          ctx.fillText(`${Math.max(0, tile.timer).toFixed(1)}s`, cx, cy);
        }

        ctx.restore();
      }
    }

    _drawWalls(ctx, walls, COLORS) {
      ctx.save();
      for (const w of walls) {
        ctx.fillStyle = COLORS.wallFill;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = COLORS.wallStroke;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x + 0.75, w.y + 0.75, w.w - 1.5, w.h - 1.5);
      }
      ctx.restore();
    }

    _drawExit(ctx, exit, open, time, COLORS) {
      ctx.save();
      ctx.translate(exit.x, exit.y);

      const pulse = open ? 1 + Math.sin(time * 5) * 0.08 : 1;
      if (open) {
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, exit.r * 1.9);
        grad.addColorStop(0, "rgba(245, 201, 106, 0.5)");
        grad.addColorStop(1, "rgba(245, 201, 106, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, exit.r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = open ? COLORS.exitOpen : COLORS.exitClosed;
      ctx.lineWidth = open ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, exit.r * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(open ? time * 1.1 : 0);
      ctx.strokeStyle = open ? COLORS.beamGlow : "rgba(255,255,255,0.2)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-12, -12, 24, 24);
      ctx.restore();
    }

    _drawShards(ctx, shards, time, COLORS) {
      ctx.save();
      for (const s of shards) {
        if (s.collected) continue;
        const bob = Math.sin(time * 3.5 + s.x) * 3;
        ctx.save();
        ctx.translate(s.x, s.y + bob);
        ctx.rotate(time * 1.4);
        ctx.fillStyle = COLORS.shard;
        ctx.shadowColor = COLORS.shard;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _drawBeam(ctx, segments, hits, active, time, COLORS) {
      if (!segments.length) return;
      ctx.save();
      ctx.lineCap = "round";

      for (const seg of segments) {
        const segColor = seg.color || COLORS.beamGlow;
        const alpha = typeof seg.intensity === "number" ? Math.max(0.35, seg.intensity) : 1;

        // Wide ambient light halo
        ctx.globalAlpha = alpha * (active ? 0.34 : 0.2);
        ctx.strokeStyle = segColor;
        ctx.lineWidth = active ? 20 : 14;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Outer glow pass per segment (reflects shard tint & reflectivity)
        ctx.globalAlpha = alpha * (active ? 0.95 : 0.72);
        ctx.strokeStyle = segColor;
        ctx.lineWidth = active ? 9 : 6;
        ctx.shadowColor = segColor;
        ctx.shadowBlur = active ? 20 : 12;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Inner bright core
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = COLORS.beamCore;
        ctx.lineWidth = active ? 3 : 2;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Traveling directional photon pulses
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const len = Math.hypot(dx, dy);
        if (len > 24) {
          const count = Math.max(1, Math.min(4, Math.floor(len / 130)));
          ctx.fillStyle = "#ffffff";
          for (let i = 0; i < count; i++) {
            const t = ((time * 0.65 + i / count) % 1 + 1) % 1;
            const px = seg.x1 + dx * t;
            const py = seg.y1 + dy * t;
            ctx.globalAlpha = alpha * Math.sin(t * Math.PI) * 0.85;
            ctx.beginPath();
            ctx.arc(px, py, active ? 3.2 : 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Intersection flares at reflections, walls, and receiver
      if (hits && hits.length) {
        for (const h of hits) {
          const r = h.type === "receiver" ? 18 : h.type === "mirror" ? 12 : 9;
          const pulse = 1 + Math.sin(time * 9 + h.x) * 0.18;
          const grad = ctx.createRadialGradient(h.x, h.y, 1, h.x, h.y, r * pulse);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.4, h.color);
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.globalAlpha = h.intensity || 1;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(h.x, h.y, r * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawCollectors(ctx, collectors, time, COLORS) {
      if (!collectors || !collectors.length) return;

      for (const c of collectors) {
        const fx = c.freqX || 1;
        const fy = c.freqY || 1;

        // 1. Subtle dashed track path
        ctx.save();
        ctx.strokeStyle = c.illuminated
          ? "rgba(92, 230, 230, 0.36)"
          : "rgba(216, 180, 103, 0.2)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const px = c.cx + Math.cos(a * fx) * c.rx;
          const py = c.cy + Math.sin(a * fy) * c.ry;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 2. Moving crystalline collector body
        ctx.save();
        ctx.translate(c.x, c.y);

        // Ambient brightness halo scaling with continuous illumination
        if (c.charge > 0.02 || c.illuminated) {
          const haloR = c.r * (1.8 + c.charge * 1.1) + Math.sin(time * 8) * 3;
          const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
          if (c.sustained) {
            halo.addColorStop(0, "rgba(255, 247, 204, 0.55)");
            halo.addColorStop(0.45, "rgba(92, 230, 230, 0.32)");
          } else {
            halo.addColorStop(0, "rgba(245, 201, 106, 0.42)");
            halo.addColorStop(0.5, "rgba(92, 230, 230, 0.16)");
          }
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, haloR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Charge / continuous hold-timer progress ring
        if (c.charge > 0.01) {
          ctx.strokeStyle = c.sustained
            ? COLORS.beamCore
            : c.illuminated
              ? COLORS.playerBody
              : "rgba(92, 230, 230, 0.55)";
          ctx.lineWidth = c.sustained ? 3.6 : 3;
          ctx.shadowColor = c.sustained ? COLORS.beamCore : COLORS.beamGlow;
          ctx.shadowBlur = c.sustained ? 16 : 10;
          ctx.beginPath();
          ctx.arc(0, 0, c.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * c.charge);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Continuity-broken brief warning ring
        if (c.breakTimer > 0 && !c.illuminated) {
          ctx.strokeStyle = `rgba(255, 92, 119, ${c.breakTimer})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, c.r + 10, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Outer rotating brass bezel
        ctx.save();
        ctx.rotate(time * (c.sustained ? 3.4 : c.illuminated ? 2.4 : 0.9) * (c.dir || 1));
        ctx.strokeStyle = c.sustained
          ? COLORS.beamCore
          : c.illuminated
            ? COLORS.beamGlow
            : COLORS.wallStroke;
        ctx.fillStyle = c.sustained
          ? "rgba(255, 247, 204, 0.3)"
          : c.illuminated
            ? "rgba(92, 230, 230, 0.24)"
            : "rgba(22, 30, 52, 0.78)";
        ctx.lineWidth = c.sustained ? 2.4 : 1.8;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * c.r;
          const py = Math.sin(a) * c.r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Inner pulsing lens core
        const coreR = 5.5 + (c.sustained ? 1.8 : 0) + (c.illuminated ? Math.sin(time * 12) * 1.4 : 0);
        ctx.fillStyle = c.sustained
          ? "#ffffff"
          : c.illuminated
            ? "#fff7cc"
            : "rgba(92, 230, 230, 0.45)";
        if (c.illuminated || c.sustained) {
          ctx.shadowColor = c.sustained ? COLORS.beamCore : COLORS.beamGlow;
          ctx.shadowBlur = c.sustained ? 20 : 14;
        }
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Crisp collector ID badge above bezel
        ctx.font = "700 9.5px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = c.illuminated || c.sustained ? COLORS.beamCore : "rgba(216, 180, 103, 0.72)";
        ctx.fillText(c.id.toUpperCase(), 0, -c.r - 10);

        // Crisp floating illumination timer / status indicator
        if (c.illuminated || c.sustained || c.breakTimer > 0) {
          const label = c.sustained
            ? "LIT"
            : c.breakTimer > 0 && !c.illuminated
              ? "LOST"
              : `${c.holdTime.toFixed(1)}s`;
          ctx.font = "700 10.5px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillStyle = c.sustained
            ? COLORS.beamCore
            : c.breakTimer > 0 && !c.illuminated
              ? COLORS.hazard
              : COLORS.playerBody;
          ctx.fillText(label, 0, c.r + 12);
        }

        ctx.restore();
      }
    }

    _drawEmitter(ctx, emitter, time, COLORS) {
      ctx.save();
      ctx.translate(emitter.x, emitter.y);
      ctx.rotate(emitter.angle);

      ctx.fillStyle = COLORS.wallStroke;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.beamCore;
      ctx.shadowColor = COLORS.beamGlow;
      ctx.shadowBlur = 16 + Math.sin(time * 6) * 4;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = COLORS.wallStroke;
      ctx.fillRect(6, -5, 16, 10);
      ctx.restore();
    }

    _drawReceiver(ctx, receiver, active, time, COLORS) {
      ctx.save();
      ctx.translate(receiver.x, receiver.y);

      const pulse = active ? 1 + Math.sin(time * 7) * 0.1 : 1;
      ctx.strokeStyle = active ? COLORS.crystalActive : COLORS.crystalInactive;
      ctx.fillStyle = active
        ? "rgba(92, 230, 230, 0.25)"
        : "rgba(73, 98, 138, 0.2)";
      ctx.lineWidth = 2.5;
      if (active) {
        ctx.shadowColor = COLORS.crystalActive;
        ctx.shadowBlur = 18;
      }

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + time * (active ? 0.8 : 0.15);
        const px = Math.cos(a) * receiver.r * pulse;
        const py = Math.sin(a) * receiver.r * pulse;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawMirrors(ctx, mirrors, nearbyId, selectedId, time, COLORS) {
      const half = this.config.MIRROR.halfLength;
      const baseR = this.config.MIRROR.radius;

      for (const m of mirrors) {
        const isSelected = m.id === selectedId;
        const isNearby = m.id === nearbyId && !isSelected;

        // Subtle dashed ghost marker showing expected symmetrical position for misaligned shards
        if (m.isMisaligned && typeof m.expectedX === "number" && typeof m.expectedY === "number") {
          const offsetDist = Math.hypot(m.x - m.expectedX, m.y - m.expectedY);
          if (offsetDist > 2) {
            ctx.save();
            ctx.strokeStyle = "rgba(245, 201, 106, 0.28)";
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(m.expectedX, m.expectedY);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(m.expectedX, m.expectedY, 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }

        ctx.save();
        ctx.translate(m.x, m.y);

        // Selected rotating selection halo
        if (isSelected) {
          ctx.save();
          ctx.rotate(time * 1.4);
          ctx.strokeStyle = COLORS.beamGlow;
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.shadowColor = COLORS.beamGlow;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(0, 0, baseR + 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Pedestal ring
        ctx.strokeStyle = isSelected
          ? COLORS.beamCore
          : isNearby
            ? COLORS.playerBody
            : "rgba(245, 201, 106, 0.35)";
        ctx.lineWidth = isSelected ? 2.6 : isNearby ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.stroke();

        // Show angular rotation-limit arc when a symmetry shard is selected
        if (
          isSelected &&
          m.isSymmetryShard &&
          typeof m.minAngle === "number" &&
          typeof m.maxAngle === "number"
        ) {
          ctx.strokeStyle = "rgba(245, 201, 106, 0.48)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, baseR + 18, m.minAngle, m.maxAngle);
          ctx.stroke();
        }

        // Mirror blade
        ctx.rotate(m.angle);
        ctx.fillStyle = COLORS.mirrorFrame;
        ctx.fillRect(-half, -6, half * 2, 12);

        const glassColor = m.tint || COLORS.mirrorGlass;
        ctx.fillStyle = glassColor;
        ctx.shadowColor = glassColor;
        ctx.shadowBlur = isSelected ? 18 : isNearby ? 12 : 6;
        ctx.fillRect(-half + 3, -3, half * 2 - 6, 6);
        ctx.restore();

        // Interaction prompts
        if (isSelected || isNearby) {
          const text = isSelected
            ? "Q/E or Wheel: Rotate • Drag / Shift+Move"
            : "Space / Click: Select • Q/E: Rotate";
          ctx.save();
          ctx.font = "600 11.5px Segoe UI, sans-serif";
          const metrics = ctx.measureText(text);
          const padX = 8;
          const boxW = metrics.width + padX * 2;
          const boxH = 22;
          const bx = m.x - boxW / 2;
          const by = m.y - baseR - 36;

          ctx.fillStyle = "rgba(11, 15, 27, 0.86)";
          ctx.strokeStyle = isSelected ? COLORS.beamGlow : "rgba(245, 201, 106, 0.6)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx, by, boxW, boxH, 6);
          ctx.fill();
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = isSelected ? COLORS.beamCore : COLORS.playerBody;
          ctx.fillText(text, m.x, by + boxH / 2);
          ctx.restore();
        }
      }
    }

    _drawHazards(ctx, hazards, time, COLORS) {
      for (const h of hazards) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(time * 2.5);
        ctx.fillStyle = COLORS.hazard;
        ctx.shadowColor = COLORS.hazard;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? h.r : h.r * 0.55;
          const a = (i * Math.PI) / 4;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    _drawParticles(ctx, particles) {
      ctx.save();
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, player, nearbyMirrorId, time, COLORS) {
      const isWalk = player.animState === "walk";
      const isInteract = player.animState === "interact";

      // Draw energy tether when actively rotating a mirror
      if (isInteract && player.interactTarget) {
        ctx.save();
        ctx.strokeStyle = COLORS.beamGlow;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = COLORS.beamGlow;
        ctx.shadowBlur = 12;
        ctx.setLineDash([6, 5]);
        ctx.lineDashOffset = -time * 40;
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        ctx.lineTo(player.interactTarget.x, player.interactTarget.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(player.x, player.y);

      // Soft contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, player.r * 0.78, player.r * 0.78, player.r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed interact indicator when near a mirror
      if (nearbyMirrorId) {
        ctx.strokeStyle = isInteract
          ? "rgba(92, 230, 230, 0.7)"
          : "rgba(255, 247, 204, 0.28)";
        ctx.lineWidth = isInteract ? 2 : 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, player.r + 10 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Animation bob & stride
      const bob = isWalk
        ? Math.sin(player.animTime * 16) * 1.8
        : isInteract
          ? Math.sin(time * 12) * 1.2
          : Math.sin(time * 3.2) * 1.1;

      const stride = isWalk ? Math.sin(player.animTime * 16) * 4.5 : 0;

      ctx.translate(0, bob);
      ctx.rotate(player.facing || 0);

      // Alternating brass boots/feet
      ctx.fillStyle = "#8a6d38";
      ctx.beginPath();
      ctx.arc(-4 + stride, -9, 3.6, 0, Math.PI * 2);
      ctx.arc(-4 - stride, 9, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Flowing indigo-teal cloak behind the player
      const cloakWave = isWalk ? Math.sin(player.animTime * 16) * 2.5 : Math.sin(time * 3) * 1.2;
      ctx.fillStyle = "#1f3c5c";
      ctx.strokeStyle = "rgba(245, 201, 106, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(4, -12);
      ctx.quadraticCurveTo(-18, -11 + cloakWave, -19, 0);
      ctx.quadraticCurveTo(-18, 11 + cloakWave, 4, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Articulated hands / heliostat tuning arms
      const armReach = isInteract ? 19 + Math.sin(time * 18) * 1.5 : isWalk ? 13 : 11;
      const armSwing = isWalk ? stride * 0.45 : 0;
      ctx.fillStyle = COLORS.playerBody;
      ctx.beginPath();
      ctx.arc(armReach + armSwing, -9, 3.8, 0, Math.PI * 2);
      ctx.arc(armReach - armSwing, 9, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Main brass explorer torso/helm
      ctx.fillStyle = COLORS.playerBody;
      ctx.shadowColor = isInteract ? COLORS.beamGlow : COLORS.playerBody;
      ctx.shadowBlur = isInteract ? 16 : 9;
      ctx.beginPath();
      ctx.arc(0, 0, player.r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Glowing directional prism visor
      ctx.fillStyle = isInteract ? "#fff7cc" : COLORS.playerCore;
      ctx.beginPath();
      ctx.ellipse(6.5, 0, 4.2, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning core jewel on crown
      ctx.save();
      ctx.rotate(isInteract ? time * 7 : isWalk ? time * 3 : time * 1.2);
      ctx.fillStyle = isInteract ? COLORS.beamGlow : "#0e1424";
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }
  }

  Kaleido.Renderer = Renderer;
})(window);

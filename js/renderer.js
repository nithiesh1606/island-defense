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

    render(world, time) {
      const ctx = this.ctx;
      const { VIRTUAL_WIDTH: W, VIRTUAL_HEIGHT: H, COLORS } = this.config;

      ctx.save();
      ctx.scale(this.scale, this.scale);

      // 1. Background + kaleidoscopic radial motif
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);
      this._drawKaleidoBackdrop(ctx, W, H, time);

      // 2. Walls
      this._drawWalls(ctx, world.walls, COLORS);

      // 3. Exit gate
      this._drawExit(ctx, world.exit, world.receiverActive, time, COLORS);

      // 4. Shards
      this._drawShards(ctx, world.shards, time, COLORS);

      // 5. Light beam path
      this._drawBeam(ctx, world.beamSegments, world.receiverActive, COLORS);

      // 6. Emitter & Receiver
      this._drawEmitter(ctx, world.emitter, time, COLORS);
      this._drawReceiver(ctx, world.receiver, world.receiverActive, time, COLORS);

      // 7. Mirrors
      this._drawMirrors(ctx, world.mirrors, world.nearbyMirrorId, COLORS);

      // 8. Hazards
      this._drawHazards(ctx, world.hazards, time, COLORS);

      // 9. Particles
      this._drawParticles(ctx, world.particles);

      // 10. Player
      this._drawPlayer(ctx, world.player, world.nearbyMirrorId, time, COLORS);

      ctx.restore();
    }

    _drawKaleidoBackdrop(ctx, W, H, time) {
      ctx.save();
      ctx.strokeStyle = this.config.COLORS.grid;
      ctx.lineWidth = 1;
      const step = 48;
      for (let x = step; x < W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = step; y < H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Subtle rotating mandala in center
      ctx.translate(W / 2, H / 2);
      ctx.rotate(time * 0.04);
      ctx.strokeStyle = "rgba(245, 201, 106, 0.08)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(40, 0);
        ctx.lineTo(150, 26);
        ctx.lineTo(220, 0);
        ctx.lineTo(150, -26);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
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

    _drawBeam(ctx, segments, active, COLORS) {
      if (!segments.length) return;
      ctx.save();
      ctx.lineCap = "round";

      // Outer glow pass
      ctx.strokeStyle = active ? COLORS.beamGlow : "rgba(92, 230, 230, 0.55)";
      ctx.lineWidth = active ? 9 : 6;
      ctx.shadowColor = COLORS.beamGlow;
      ctx.shadowBlur = active ? 20 : 12;
      ctx.beginPath();
      for (const seg of segments) {
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      }
      ctx.stroke();

      // Inner bright core
      ctx.strokeStyle = COLORS.beamCore;
      ctx.lineWidth = active ? 3 : 2;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      for (const seg of segments) {
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      }
      ctx.stroke();
      ctx.restore();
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

    _drawMirrors(ctx, mirrors, nearbyId, COLORS) {
      const half = this.config.MIRROR.halfLength;
      for (const m of mirrors) {
        const highlighted = m.id === nearbyId;
        ctx.save();
        ctx.translate(m.x, m.y);

        // Pedestal ring
        ctx.strokeStyle = highlighted
          ? COLORS.beamCore
          : "rgba(245, 201, 106, 0.3)";
        ctx.lineWidth = highlighted ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, this.config.MIRROR.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Mirror blade
        ctx.rotate(m.angle);
        ctx.fillStyle = COLORS.mirrorFrame;
        ctx.fillRect(-half, -6, half * 2, 12);

        ctx.fillStyle = COLORS.mirrorGlass;
        ctx.shadowColor = COLORS.mirrorGlass;
        ctx.shadowBlur = highlighted ? 14 : 6;
        ctx.fillRect(-half + 3, -3, half * 2 - 6, 6);
        ctx.restore();

        if (highlighted) {
          ctx.save();
          ctx.font = "600 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = COLORS.beamCore;
          ctx.fillText("Q / E", m.x, m.y - 32);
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
      ctx.save();
      ctx.translate(player.x, player.y);

      if (nearbyMirrorId) {
        ctx.strokeStyle = "rgba(255, 247, 204, 0.25)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, player.r + 10 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = COLORS.playerBody;
      ctx.shadowColor = COLORS.playerBody;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, player.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = COLORS.playerCore;
      ctx.beginPath();
      ctx.arc(0, 0, player.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  Kaleido.Renderer = Renderer;
})(window);

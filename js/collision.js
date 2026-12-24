(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  const CollisionSystem = {
    clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    },

    circleOverlap(ax, ay, ar, bx, by, br) {
      const dx = bx - ax;
      const dy = by - ay;
      const r = ar + br;
      return dx * dx + dy * dy <= r * r;
    },

    resolveCircleRect(circle, rect) {
      const closestX = this.clamp(circle.x, rect.x, rect.x + rect.w);
      const closestY = this.clamp(circle.y, rect.y, rect.y + rect.h);
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= circle.r * circle.r) return false;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = circle.r - dist;
        circle.x += (dx / dist) * push;
        circle.y += (dy / dist) * push;
      } else {
        // Circle center is inside the rect; push out along shallowest axis
        const left = circle.x - rect.x;
        const right = rect.x + rect.w - circle.x;
        const top = circle.y - rect.y;
        const bottom = rect.y + rect.h - circle.y;
        const min = Math.min(left, right, top, bottom);
        if (min === left) circle.x = rect.x - circle.r;
        else if (min === right) circle.x = rect.x + rect.w + circle.r;
        else if (min === top) circle.y = rect.y - circle.r;
        else circle.y = rect.y + rect.h + circle.r;
      }
      return true;
    },

    resolveCircleCircle(circle, obstacle) {
      const dx = circle.x - obstacle.x;
      const dy = circle.y - obstacle.y;
      const dist = Math.hypot(dx, dy);
      const minDist = circle.r + obstacle.r;
      if (dist >= minDist) return false;
      if (dist > 0.0001) {
        const push = minDist - dist;
        circle.x += (dx / dist) * push;
        circle.y += (dy / dist) * push;
      } else {
        circle.x += minDist;
      }
      return true;
    },

    // Ray (ox, oy) + t*(dx, dy) vs segment (x1, y1)-(x2, y2)
    raySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
      const vx = x2 - x1;
      const vy = y2 - y1;
      const denom = dx * vy - dy * vx;
      if (Math.abs(denom) < 1e-6) return null;

      const wx = x1 - ox;
      const wy = y1 - oy;
      const t = (wx * vy - wy * vx) / denom;
      const u = (wx * dy - wy * dx) / denom;

      if (t > 0.5 && u >= 0 && u <= 1) {
        return {
          t,
          x: ox + dx * t,
          y: oy + dy * t,
          u,
        };
      }
      return null;
    },

    // Ray vs AABB returns closest hit distance t and hit point
    rayRect(ox, oy, dx, dy, rect) {
      const invX = dx !== 0 ? 1 / dx : Infinity;
      const invY = dy !== 0 ? 1 / dy : Infinity;

      const t1 = (rect.x - ox) * invX;
      const t2 = (rect.x + rect.w - ox) * invX;
      const t3 = (rect.y - oy) * invY;
      const t4 = (rect.y + rect.h - oy) * invY;

      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));

      if (tmax < 0 || tmin > tmax) return null;
      const t = tmin > 0.5 ? tmin : tmax;
      if (t <= 0.5) return null;
      return { t, x: ox + dx * t, y: oy + dy * t };
    },

    // Ray vs Circle returns closest hit distance t and hit point
    rayCircle(ox, oy, dx, dy, cx, cy, r) {
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;
      const sqrtDisc = Math.sqrt(disc);
      const t1 = (-b - sqrtDisc) / 2;
      const t2 = (-b + sqrtDisc) / 2;
      const t = t1 > 0.5 ? t1 : t2 > 0.5 ? t2 : -1;
      if (t < 0) return null;
      return { t, x: ox + dx * t, y: oy + dy * t };
    },
  };

  Kaleido.CollisionSystem = CollisionSystem;
})(window);

(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  Kaleido.CONFIG = {
    VIRTUAL_WIDTH: 960,
    VIRTUAL_HEIGHT: 540,
    MAX_DT: 0.05,
    MAX_BEAM_BOUNCES: 6,
    MAX_TOTAL_RAYS: 24,
    MIN_BEAM_INTENSITY: 0.18,
    MAX_BEAM_LENGTH: 1400,
    DAY_DURATION_SECONDS: 60, // adjustable simulated daylight cycle length
    STABILITY_DRAIN_RATE: 10, // % per second when unlit
    STABILITY_RECOVER_RATE: 14, // % per second when lit

    PLAYER: {
      radius: 16,
      speed: 235,
      accel: 18,
      decel: 22,
      interactRadius: 68,
    },

    MIRROR: {
      radius: 22,
      halfLength: 32,
      rotateStep: Math.PI / 12, // 15 deg per tap
      rotateSpeed: 1.9, // rad/sec while held
    },

    COLORS: {
      bg: "#0e1424",
      grid: "rgba(92, 230, 230, 0.055)",
      wallFill: "#1f2940",
      wallStroke: "#d8b467",
      beamCore: "#fff7cc",
      beamGlow: "#5ce6e6",
      beamAlt: "#e66ac8",
      playerBody: "#f5c96a",
      playerCore: "#5ce6e6",
      mirrorFrame: "#c8a35a",
      mirrorGlass: "#7ff0f0",
      crystalInactive: "#49628a",
      crystalActive: "#5ce6e6",
      shard: "#e66ac8",
      hazard: "#ff5c77",
      exitClosed: "#3c4661",
      exitOpen: "#f5c96a",
    },
  };
})(window);

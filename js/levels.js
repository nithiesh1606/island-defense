(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  // Helper to generate a radial formation of central symmetry-shard heliostats
  // with optional misaligned symmetry offsets (dr, da, angleOffset)
  function createSymmetryShards(cx, cy, radius, count, offsetAngle, tints, misalignments) {
    const shards = [];
    const maxSweep = Math.PI * 0.48; // +/- ~86 deg rotation limit per shard
    for (let i = 0; i < count; i++) {
      const m = (misalignments && misalignments[i]) || {};
      const radial = offsetAngle + (i * Math.PI * 2) / count;
      const expectedX = Math.round(cx + Math.cos(radial) * radius);
      const expectedY = Math.round(cy + Math.sin(radial) * radius);
      const actualRadial = radial + (m.da || 0);
      const actualRadius = radius + (m.dr || 0);
      const baseAngle = radial + Math.PI / 2;
      const angleOffset = m.angleOffset || 0;
      const isMisaligned = Boolean(m.dr || m.da || m.angleOffset);

      shards.push({
        id: `sym-${i + 1}`,
        x: Math.round(cx + Math.cos(actualRadial) * actualRadius),
        y: Math.round(cy + Math.sin(actualRadial) * actualRadius),
        expectedX,
        expectedY,
        isMisaligned,
        angle: baseAngle + angleOffset,
        baseAngle,
        minAngle: baseAngle - maxSweep,
        maxAngle: baseAngle + maxSweep,
        reflectivity: 0.94,
        tint: tints[i % tints.length],
        rotatable: true,
        isSymmetryShard: true,
      });
    }
    return shards;
  }

  // Two playable single-screen levels designed for 960x540 virtual space
  Kaleido.LEVELS = [
    {
      id: 1,
      name: "First Refraction",
      guidedHint: "1. Walk to a shard  •  2. Rotate with Q / E or Wheel  •  3. Light the collector & crystal!",
      spawn: { x: 140, y: 420 },
      emitter: { x: 88, y: 180, angle: 0 }, // fires straight right
      receiver: { x: 520, y: 455, r: 22 },
      exit: { x: 840, y: 430, r: 28 },
      walls: [
        // Outer boundary walls
        { x: 0, y: 0, w: 960, h: 36 },
        { x: 0, y: 504, w: 960, h: 36 },
        { x: 0, y: 0, w: 36, h: 540 },
        { x: 924, y: 0, w: 36, h: 540 },
        // Simple calm interior pillar framing the beam path
        { x: 300, y: 270, w: 110, h: 32 },
      ],
      mirrors: [
        // Primary aiming mirror slightly tilted so beginners easily align it
        {
          id: "m1",
          x: 520,
          y: 180,
          angle: (Math.PI * 1) / 6,
          baseAngle: (Math.PI * 1) / 6,
          minAngle: -Math.PI,
          maxAngle: Math.PI,
          reflectivity: 0.98,
          tint: "#5ce6e6",
          rotatable: true,
        },
        // Simple 2-shard central symmetry pair
        ...createSymmetryShards(
          480,
          270,
          72,
          2,
          Math.PI / 4,
          ["#5ce6e6", "#f5c96a"],
          [
            { dr: 6, da: 0.05, angleOffset: 0.1 },
            { dr: -5, da: -0.05, angleOffset: -0.1 },
          ]
        ),
      ],
      shards: [
        { x: 230, y: 360 },
        { x: 520, y: 310 },
        { x: 760, y: 260 },
      ],
      unstableTiles: [
        // Single calm unstable tile to introduce the mechanic safely
        { x: 700, y: 375, w: 62, h: 62 },
      ],
      collectors: [
        // One calm moving circular collector
        {
          id: "c1",
          trackType: "circle",
          cx: 480,
          cy: 270,
          rx: 155,
          ry: 155,
          speed: 0.38,
          dir: 1,
          phase: 0.5,
          r: 20,
          requiredHold: 1.2,
        },
      ],
      hazards: [],
    },
    {
      id: 2,
      name: "Twin Prism Sanctum",
      guidedHint: "Two-Lane Sanctum: Route beams across the central barrier & outrun the collapsing tiles!",
      spawn: { x: 110, y: 440 },
      emitter: { x: 88, y: 120, angle: 0 }, // fires straight across Upper Lane
      receiver: { x: 845, y: 410, r: 22 },
      exit: { x: 845, y: 120, r: 28 },
      walls: [
        // Outer boundary walls
        { x: 0, y: 0, w: 960, h: 36 },
        { x: 0, y: 504, w: 960, h: 36 },
        { x: 0, y: 0, w: 36, h: 540 },
        { x: 924, y: 0, w: 36, h: 540 },
        // Distinct twin-lane divider walls separating Upper & Lower lanes
        { x: 170, y: 245, w: 205, h: 32 },
        { x: 585, y: 245, w: 205, h: 32 },
        // Vertical upper baffle forcing multi-bounce routing
        { x: 466, y: 86, w: 28, h: 98 },
        // Vertical lower baffle
        { x: 466, y: 358, w: 28, h: 98 },
      ],
      mirrors: [
        // Upper-left routing mirror (m1)
        {
          id: "m1",
          x: 320,
          y: 120,
          angle: (Math.PI * 3) / 4 - 0.55,
          baseAngle: (Math.PI * 3) / 4 - 0.55,
          minAngle: -Math.PI,
          maxAngle: Math.PI,
          reflectivity: 0.98,
          tint: "#5ce6e6",
          rotatable: true,
        },
        // Lower-left routing mirror (m2)
        {
          id: "m2",
          x: 320,
          y: 410,
          angle: (Math.PI * 3) / 4 + 0.52,
          baseAngle: (Math.PI * 3) / 4 + 0.52,
          minAngle: -Math.PI,
          maxAngle: Math.PI,
          reflectivity: 0.98,
          tint: "#f5c96a",
          rotatable: true,
        },
        // Upper-right prism mirror (m3)
        {
          id: "m3",
          x: 680,
          y: 140,
          angle: Math.PI / 4 + 0.35,
          baseAngle: Math.PI / 4 + 0.35,
          minAngle: -Math.PI,
          maxAngle: Math.PI,
          reflectivity: 0.97,
          tint: "#e66ac8",
          rotatable: true,
        },
        // 6-shard central symmetry-shard formation (pronounced misalignments)
        ...createSymmetryShards(
          480,
          270,
          68,
          6,
          0,
          ["#5ce6e6", "#e66ac8", "#f5c96a", "#6df0b5", "#7da6ff", "#ff9b6a"],
          [
            { dr: 12, da: 0.1, angleOffset: -0.22 },
            { dr: -9, da: -0.11, angleOffset: 0.25 },
            { dr: 8, da: 0.08, angleOffset: -0.18 },
            { dr: 14, da: -0.07, angleOffset: 0.21 },
            { dr: -10, da: 0.12, angleOffset: -0.24 },
            { dr: 9, da: -0.09, angleOffset: 0.19 },
          ]
        ),
      ],
      shards: [
        { x: 185, y: 175 },
        { x: 480, y: 270 },
        { x: 640, y: 455 },
        { x: 730, y: 110 },
        { x: 245, y: 345 },
      ],
      unstableTiles: [
        { x: 195, y: 390, w: 58, h: 58 },
        { x: 400, y: 150, w: 58, h: 58 },
        { x: 525, y: 365, w: 58, h: 58 },
        { x: 625, y: 165, w: 58, h: 58 },
        { x: 715, y: 355, w: 58, h: 58 },
      ],
      collectors: [
        {
          id: "c1",
          trackType: "circle",
          cx: 480,
          cy: 270,
          rx: 196,
          ry: 196,
          speed: 0.74,
          dir: -1,
          phase: 0.2,
          r: 16,
          requiredHold: 2.2,
        },
        {
          id: "c2",
          trackType: "curve",
          cx: 690,
          cy: 395,
          rx: 115,
          ry: 62,
          freqX: 1,
          freqY: 2,
          speed: 0.88,
          dir: 1,
          phase: 2.1,
          r: 14,
          requiredHold: 2.0,
        },
      ],
      hazards: [
        {
          x: 640,
          y: 320,
          r: 17,
          ax: 515,
          ay: 320,
          bx: 785,
          by: 320,
          speed: 0.82,
          phase: 0,
        },
        {
          x: 260,
          y: 190,
          r: 15,
          ax: 160,
          ay: 190,
          bx: 420,
          by: 190,
          speed: 0.65,
          phase: 1.5,
        },
      ],
    },
  ];
})(window);

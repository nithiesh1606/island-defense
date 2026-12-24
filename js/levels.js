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
        // Interior sanctum pillars
        { x: 300, y: 270, w: 120, h: 36 },
        { x: 650, y: 120, w: 40, h: 200 },
      ],
      mirrors: [
        // Slightly rotated from the 45-degree solution so player aligns it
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
        // Central radial symmetry-shard heliostat formation (with subtle misalignments)
        ...createSymmetryShards(
          480,
          270,
          74,
          4,
          Math.PI / 4,
          ["#5ce6e6", "#f5c96a", "#e66ac8", "#6df0b5"],
          [
            { dr: 8, da: 0.08, angleOffset: 0.14 },
            { dr: -6, da: -0.05, angleOffset: -0.18 },
            { dr: 10, da: 0.04, angleOffset: 0.12 },
            { dr: -5, da: 0.09, angleOffset: -0.11 },
          ]
        ),
      ],
      shards: [
        { x: 230, y: 360 },
        { x: 520, y: 310 },
        { x: 760, y: 260 },
      ],
      unstableTiles: [
        { x: 205, y: 390, w: 62, h: 62 },
        { x: 455, y: 350, w: 62, h: 62 },
        { x: 725, y: 365, w: 62, h: 62 },
      ],
      collectors: [
        {
          id: "c1",
          trackType: "circle",
          cx: 480,
          cy: 270,
          rx: 168,
          ry: 168,
          speed: 0.55,
          dir: 1,
          phase: 0.6,
          r: 18,
        },
        {
          id: "c2",
          trackType: "curve",
          cx: 740,
          cy: 280,
          rx: 95,
          ry: 135,
          freqX: 1,
          freqY: 2,
          speed: 0.62,
          dir: -1,
          phase: 1.4,
          r: 16,
        },
      ],
      hazards: [],
    },
    {
      id: 2,
      name: "Twin Prism Sanctum",
      spawn: { x: 125, y: 440 },
      emitter: { x: 88, y: 130, angle: 0 }, // fires right toward m1
      receiver: { x: 820, y: 390, r: 22 },
      exit: { x: 840, y: 130, r: 28 },
      walls: [
        // Outer boundary walls
        { x: 0, y: 0, w: 960, h: 36 },
        { x: 0, y: 504, w: 960, h: 36 },
        { x: 0, y: 0, w: 36, h: 540 },
        { x: 924, y: 0, w: 36, h: 540 },
        // Interior dividers
        { x: 240, y: 230, w: 160, h: 34 },
        { x: 560, y: 230, w: 160, h: 34 },
        { x: 465, y: 110, w: 32, h: 120 },
      ],
      mirrors: [
        // m1 bounces right -> down to m2
        {
          id: "m1",
          x: 350,
          y: 130,
          angle: (Math.PI * 3) / 4 - 0.5,
          baseAngle: (Math.PI * 3) / 4 - 0.5,
          minAngle: -Math.PI,
          maxAngle: Math.PI,
          reflectivity: 0.98,
          tint: "#5ce6e6",
          rotatable: true,
        },
        // m2 bounces down -> right to receiver at (820, 390)
        {
          id: "m2",
          x: 350,
          y: 390,
          angle: (Math.PI * 3) / 4 + 0.5,
          baseAngle: (Math.PI * 3) / 4 + 0.5,
          minAngle: -Math.PI,
          maxAngle: Math.PI,
          reflectivity: 0.98,
          tint: "#f5c96a",
          rotatable: true,
        },
        // Central radial symmetry-shard heliostat formation (with deliberate misalignments)
        ...createSymmetryShards(
          480,
          270,
          68,
          6,
          0,
          ["#5ce6e6", "#e66ac8", "#f5c96a", "#6df0b5", "#7da6ff", "#ff9b6a"],
          [
            { dr: 9, da: 0.07, angleOffset: -0.15 },
            { dr: -7, da: -0.08, angleOffset: 0.19 },
            { dr: 5, da: 0.06, angleOffset: -0.12 },
            { dr: 11, da: -0.05, angleOffset: 0.16 },
            { dr: -8, da: 0.09, angleOffset: -0.2 },
            { dr: 6, da: -0.06, angleOffset: 0.14 },
          ]
        ),
      ],
      shards: [
        { x: 190, y: 190 },
        { x: 480, y: 300 },
        { x: 700, y: 455 },
        { x: 700, y: 120 },
      ],
      unstableTiles: [
        { x: 215, y: 380, w: 62, h: 62 },
        { x: 450, y: 395, w: 62, h: 62 },
        { x: 650, y: 150, w: 62, h: 62 },
      ],
      collectors: [
        {
          id: "c1",
          trackType: "circle",
          cx: 480,
          cy: 270,
          rx: 190,
          ry: 190,
          speed: 0.68,
          dir: -1,
          phase: 0.2,
          r: 18,
        },
        {
          id: "c2",
          trackType: "curve",
          cx: 690,
          cy: 390,
          rx: 120,
          ry: 65,
          freqX: 1,
          freqY: 2,
          speed: 0.78,
          dir: 1,
          phase: 2.1,
          r: 16,
        },
      ],
      hazards: [
        {
          x: 640,
          y: 320,
          r: 17,
          ax: 500,
          ay: 320,
          bx: 770,
          by: 320,
          speed: 0.7,
          phase: 0,
        },
      ],
    },
  ];
})(window);

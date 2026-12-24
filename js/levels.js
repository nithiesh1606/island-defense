(function (root) {
  const Kaleido = (root.Kaleido = root.Kaleido || {});

  // Helper to generate a radial formation of central symmetry-shard heliostats
  function createSymmetryShards(cx, cy, radius, count, offsetAngle, tints) {
    const shards = [];
    const maxSweep = Math.PI * 0.48; // +/- ~86 deg rotation limit per shard
    for (let i = 0; i < count; i++) {
      const radial = offsetAngle + (i * Math.PI * 2) / count;
      const baseAngle = radial + Math.PI / 2;
      shards.push({
        id: `sym-${i + 1}`,
        x: Math.round(cx + Math.cos(radial) * radius),
        y: Math.round(cy + Math.sin(radial) * radius),
        angle: baseAngle,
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
        // Central radial symmetry-shard heliostat formation
        ...createSymmetryShards(480, 270, 74, 4, Math.PI / 4, [
          "#5ce6e6",
          "#f5c96a",
          "#e66ac8",
          "#6df0b5",
        ]),
      ],
      shards: [
        { x: 230, y: 360 },
        { x: 520, y: 310 },
        { x: 760, y: 260 },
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
        // Central radial symmetry-shard heliostat formation
        ...createSymmetryShards(480, 270, 68, 6, 0, [
          "#5ce6e6",
          "#e66ac8",
          "#f5c96a",
          "#6df0b5",
          "#7da6ff",
          "#ff9b6a",
        ]),
      ],
      shards: [
        { x: 190, y: 190 },
        { x: 480, y: 300 },
        { x: 700, y: 455 },
        { x: 700, y: 120 },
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

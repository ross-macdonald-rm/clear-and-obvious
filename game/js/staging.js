// Tools for staging an incident: cameras, sequences of poses, headers, dives and standard questions.

const KEEPER_KITS = [
  { shirt: '#e9782a', shorts: '#1d1f22', socks: '#e9782a', ink: '#ffffff', gloves: 1 },
  { shirt: '#35b36b', shorts: '#35b36b', socks: '#35b36b', ink: '#0c1a12', gloves: 1 },
  { shirt: '#d94f8c', shorts: '#1d1f22', socks: '#d94f8c', ink: '#ffffff', gloves: 1 },
  { shirt: '#74787d', shorts: '#2a2c30', socks: '#74787d', ink: '#ffffff', gloves: 1 },
];

const camera = (name, position, lookAt, fov, track = 0) => ({
  name,
  p: new Vector3(...position),
  l: new Vector3(...lookAt),
  fov,
  track,
});

const pickFrom = (random, list) => list[Math.min(list.length - 1, (random() * list.length) | 0)];

// smooth chain of poses: [[time, pose], ...]
const poseSequence = (t, keys) => {
  if (t <= keys[0][0]) {
    return keys[0][1];
  }
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const from = keys[i - 1];
      const to = keys[i];
      return blendPoses(from[1], to[1], smoothstep(t, from[0], to[0]));
    }
  }
  return keys[keys.length - 1][1];
};

const easeThrough = (t, keys) => {
  if (t <= keys[0][0]) {
    return keys[0][1];
  }
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const from = keys[i - 1];
      const to = keys[i];
      const progress = (t - from[0]) / (to[0] - from[0]);
      const eased = to[2] ? progress : progress * progress * (3 - 2 * progress);
      return lerp(from[1], to[1], eased);
    }
  }
  return keys[keys.length - 1][1];
};

// poses run through without stopping at each one: every joint follows one smooth curve in time
const smoothPoses = (t, keys) => {
  const last = keys.length - 1;
  if (t <= keys[0][0]) {
    return makePose(keys[0][1]);
  }
  if (t >= keys[last][0]) {
    return makePose(keys[last][1]);
  }
  let i = 0;
  while (t >= keys[i + 1][0]) {
    i++;
  }
  const valueAt = (key, joint) =>
    keys[key][1][joint] ?? (joint === 'lf' || joint === 'rf' ? 32 : POSE_DEFAULTS[joint]);
  const slopeAt = (key, joint) =>
    key === 0 || key === last
      ? 0
      : (valueAt(key + 1, joint) - valueAt(key - 1, joint)) / (keys[key + 1][0] - keys[key - 1][0]);
  const gap = keys[i + 1][0] - keys[i][0];
  const progress = (t - keys[i][0]) / gap;
  const changes = {};
  for (const joint of new Set([...Object.keys(POSE_DEFAULTS), 'lf', 'rf'])) {
    changes[joint] =
      progress === 0
        ? valueAt(i, joint)
        : valueAt(i, joint) * (1 + 2 * progress) * (1 - progress) ** 2 +
          slopeAt(i, joint) * gap * progress * (1 - progress) ** 2 +
          valueAt(i + 1, joint) * progress * progress * (3 - 2 * progress) +
          slopeAt(i + 1, joint) * gap * progress * progress * (progress - 1);
  }
  return makePose(changes);
};

// going up for a header: crouch, arch, nod, land
const headerMove = (x, z, yaw, headTime, jump) => {
  const airTime = 0.34;
  const crouch = makePose({ ...READY, lean: 18, lh: 30, lk: 48, rh: 30, rk: 48, la: -20, ra: -20 });
  const arch = makePose({
    g: 0,
    y: 0.93,
    lean: -16,
    neck: -8,
    lh: 4,
    lk: 38,
    rh: -8,
    rk: 52,
    la: 55,
    ra: 50,
    lab: 48,
    rab: 52,
    le: 60,
    re: 60,
  });
  const nod = makePose({
    g: 0,
    y: 0.93,
    lean: 20,
    neck: 6,
    lh: 22,
    lk: 30,
    rh: 6,
    rk: 40,
    la: 20,
    ra: 16,
    lab: 46,
    rab: 48,
    le: 60,
    re: 62,
  });
  const land = makePose({ lean: 16, lh: 24, lk: 40, rh: 20, rk: 36, la: 12, ra: 8, lab: 30, rab: 30 });
  return t => {
    const sinceHeader = t - headTime;
    const pose = poseSequence(t, [
      [headTime - 0.6, idle(t, 1)],
      [headTime - airTime, crouch],
      [headTime - 0.1, arch],
      [headTime + 0.03, nod],
      [headTime + airTime, land],
      [headTime + 1.1, idle(t, 2)],
    ]);
    const lift = Math.abs(sinceHeader) < airTime ? jump * (1 - (sinceHeader / airTime) ** 2) : 0;
    const runUp = Math.min(0, sinceHeader) * 1.6;
    return {
      x: x + Math.sin(yaw) * runUp,
      z: z + Math.cos(yaw) * runUp,
      yaw,
      p: pose.g < 1 ? { ...pose, y: pose.y + lift } : pose,
    };
  };
};

const standGuard = (x, z, yaw, variant) => t => ({
  x,
  z,
  yaw,
  p: blendPoses(
    idle(t, variant),
    makePose({ lean: 12, lh: 20, lk: 34, rh: 20, rk: 34, lab: 26, rab: 26, le: 40, re: 40 }),
    0.7,
  ),
});

// a full-length dive to the side, for keepers who are not going to get there
const beatenDive = (x, z, side, startTime, reach) => {
  const towardsLeft = side > 0;
  const mirror = o => {
    const q = {};
    for (const k in o) {
      q[(k[0] === 'n') === towardsLeft ? 'l' + k.slice(1) : 'r' + k.slice(1)] = o[k];
    }
    return q;
  };
  const push = makePose({
    ...mirror({
      nh: 58,
      nk: 84,
      fh: 22,
      fk: 34,
      nho: 26,
      fho: 20,
      na: 52,
      nab: 44,
      ne: 40,
      fa: 46,
      fab: 24,
      fe: 60,
    }),
    lean: 30,
    neck: 12,
    roll: -16 * side,
  });
  const fly = makePose({
    g: 0,
    y: 0.85,
    ...mirror({
      nh: 10,
      nk: 20,
      fh: -6,
      fk: 20,
      nho: 8,
      fho: 14,
      na: 14,
      nab: 165,
      ne: 6,
      fa: 60,
      fab: 70,
      fe: 30,
    }),
    roll: -62 * side,
    lean: 4,
    neck: 6,
    hd: side * 24,
  });
  const land = makePose({
    g: 0,
    y: 0.225,
    ...mirror({ nh: 62, nk: 88, fh: 34, fk: 66, na: 64, nab: 168, ne: 58, fa: 84, fab: 20, fe: 70 }),
    roll: -86 * side,
    lean: 16,
  });
  return t => ({
    x,
    z:
      z +
      side *
        reach *
        easeThrough(t, [
          [startTime, 0],
          [startTime + 0.55, 1],
        ]),
    yaw: facing(-1, 0),
    p: poseSequence(t, [
      [startTime - 0.1, makePose({ ...READY, lean: 32 + 2 * Math.sin(t * 4) })],
      [startTime + 0.12, push],
      [startTime + 0.36, fly],
      [startTime + 0.72, land],
      [
        startTime + 1.5,
        makePose({
          g: 0,
          y: 0.225,
          ...mirror({ nh: 46, nk: 68, fh: 44, fk: 80, na: 58, nab: 150, ne: 70, fa: 70, fab: 30, fe: 64 }),
          roll: -78 * side,
          lean: 14,
          neck: 10,
          hd: side * 24,
        }),
      ],
    ]),
  });
};

const LINE_QUESTION = 'Is it a goal? The whole ball must be over the line.';

const LINE_ANSWERS = [
  ['goal', 'Goal', 1],
  ['no', 'No goal'],
];

const HAND_ANSWERS = [
  ['arm', 'Hit the arm'],
  ['clean', 'Missed the arm', 1],
];

// the narrowest gap between two men around a boot, from just before the key frame to just after
const narrowestGap = (tackler, opponent, spot, keyTime) => {
  let best = { d: 9 };
  for (let frame = -4; frame <= 2; frame++) {
    const t = keyTime + frame / FPS;
    const nearby = [];
    opponent.each(t, (x, y, z) => {
      if (y < 0.75 && Math.hypot(x - spot.x, z - spot.z) < 0.6) {
        nearby.push([x, y, z]);
      }
    });
    tackler.each(t, (x, y, z) => {
      if (Math.hypot(x - spot.x, z - spot.z) < 0.9) {
        for (const point of nearby) {
          const squared = (x - point[0]) ** 2 + (y - point[1]) ** 2 + (z - point[2]) ** 2;
          if (squared < best.d * best.d) {
            best = {
              d: Math.sqrt(squared),
              p: new Vector3((x + point[0]) / 2, (y + point[1]) / 2, (z + point[2]) / 2),
            };
          }
        }
      }
    });
  }
  return best;
};

// outside edge of the penalty area line, which counts as inside
const BOX_EDGE = 35.94;

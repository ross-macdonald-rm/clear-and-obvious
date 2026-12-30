// Moves: functions of time that say where a player is, which way they face and how they stand.
// Each returns { x, z, yaw, p }, where p is a pose.

const idle = (t, variant) => clipPose('idle' + 'ABCD'[variant % 4], (t + ((variant * 0.13) % 0.5)) * 15);
const facing = (x, z) => Math.atan2(x, z);

// gait at a true speed, so the feet do not skate
const gait = (speed, stridePhase) =>
  speed < 1.9
    ? clipPose('walk', stridePhase)
    : speed < 3.7
      ? clipPose('jog', stridePhase)
      : clipPose('run', stridePhase);

const stride = speed => CLIPS[speed < 1.9 ? 'walk' : speed < 3.7 ? 'jog' : 'run'].stride;

const mover = (x, z, speedX, speedZ, offset = 0) => {
  const speed = Math.hypot(speedX, speedZ);
  return t => ({
    x: x + speedX * t,
    z: z + speedZ * t,
    yaw: facing(speedX, speedZ),
    p: gait(speed, offset + (t * speed) / stride(speed)),
  });
};

function kicker(clipName, kickTime, x, z, yaw, idleVariant = 0) {
  const clip = CLIPS[clipName];
  const clipKickTime = clip.key / clip.fps;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const groundPosition = frame => {
    frame = clamp(frame, 0, clip.n - 1.001);
    const i = frame | 0;
    return [lerp(clip.x[i], clip.x[i + 1], frame - i), lerp(clip.z[i], clip.z[i + 1], frame - i)];
  };
  const earlier = groundPosition(0);
  const later = groundPosition(4);
  const runX = ((later[0] - earlier[0]) * clip.fps) / 4;
  const runZ = ((later[1] - earlier[1]) * clip.fps) / 4;
  return t => {
    const sinceKick = t - kickTime;
    let offset = groundPosition((sinceKick + clipKickTime) * clip.fps);
    let pose = clipPose(clipName, (sinceKick + clipKickTime) * clip.fps);
    if (sinceKick < -clipKickTime) {
      const beforeStart = sinceKick + clipKickTime;
      offset = [earlier[0] + runX * beforeStart, earlier[1] + runZ * beforeStart];
    }
    if (sinceKick < -clipKickTime + 0.25) {
      const speed = Math.hypot(runX, runZ);
      pose = blendPoses(
        gait(speed, 0.2 + ((sinceKick + clipKickTime) * speed) / stride(speed)),
        pose,
        smoothstep(sinceKick, -clipKickTime, -clipKickTime + 0.25),
      );
    }
    if (sinceKick > clipKickTime - 0.15) {
      pose = blendPoses(
        pose,
        idle(t, idleVariant),
        smoothstep(sinceKick, clipKickTime - 0.15, clipKickTime + 0.45),
      );
    }
    return {
      x: x + offset[0] * cos + offset[1] * sin,
      z: z - offset[0] * sin + offset[1] * cos,
      yaw,
      p: pose,
    };
  };
}

const LUNGE = {
  pitch: 30,
  lean: 22,
  lh: 52,
  lk: 58,
  rh: -22,
  rk: 42,
  la: 75,
  lab: 28,
  le: 35,
  ra: 60,
  rab: 35,
  re: 45,
  neck: 14,
};

const PRONE = {
  g: 0,
  y: 0.155,
  pitch: 86,
  lean: -9,
  lh: -4,
  lk: 14,
  rh: 12,
  rk: 34,
  rho: 12,
  la: 128,
  lab: 34,
  le: 62,
  ra: 138,
  rab: 22,
  re: 40,
  neck: 24,
  lf: 70,
  rf: 62,
};

const SLIDE = {
  g: 0,
  y: 0.17,
  pitch: -50,
  lean: 26,
  rh: 34,
  rk: 3,
  rf: -28,
  lh: 42,
  lk: 104,
  lho: 16,
  lf: 30,
  la: -48,
  lab: 38,
  le: 22,
  ra: 22,
  rab: 58,
  re: 48,
  rho: 0,
  neck: -6,
};

const READY = {
  lh: 44,
  lk: 62,
  rh: 44,
  rk: 62,
  lho: 13,
  rho: 13,
  lean: 32,
  la: 38,
  ra: 38,
  lab: 26,
  rab: 26,
  le: 52,
  re: 52,
  neck: 16,
};

const fall = (standing, progress) =>
  progress <= 0
    ? standing
    : blendPoses(
        blendPoses(standing, makePose(LUNGE), smoothstep(progress, 0, 0.26)),
        makePose(PRONE),
        smoothstep(progress, 0.16, 0.56),
      );

const keeper = (x, z, offset) => t => ({
  x,
  z: z + 0.05 * Math.sin(t * 2 + offset),
  yaw: facing(-1, 0),
  p: makePose({ ...READY, lean: 32 + 2 * Math.sin(t * 2.4 + offset) }),
});

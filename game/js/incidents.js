// The incidents. Each function stages one kind of call and returns the replay:
//   men, ball(t), T (length), key (the moment that matters), cameras, reviewCamera, and what is needed to measure it.
// They take { r: random source, A: attackers, B: defenders, want: the answer wanted, o: options }, so a seed always gives
// the same scene. To add another kind of call, add a function here and teach measure() in judging.js how to judge it.

const INCIDENTS = {
  line({ r: random, A: attackers, B: defenders, want, o: options = {} }) {
    const side = options.s || (random() < 0.5 ? 1 : -1);
    const goal = want ?? random() < 0.5;
    const centimetres = options.cm || 5 + Math.floor(random() * 15);
    const margin = ((goal ? 1 : -1) * centimetres) / 100;
    const style = options.style || pickFrom(random, ['low', 'mid', 'mid', 'high']);
    const height =
      style === 'low'
        ? 0.3 + random() * 0.25
        : style === 'mid'
          ? 0.8 + random() * 0.45
          : 1.55 + random() * 0.4;
    const z = side * (1.55 + random() * 1.15);
    const ballX = GOAL_LINE + BALL_RADIUS + margin;
    const crossTime = snapToFrame(1.2 + random() * 0.16);
    const duration = 2.7;
    const kickTime = options.head ? snapToFrame(crossTime - 0.44) : 0.5;
    const shooterX = options.head ? 48.3 : 42.6 + random() * 2.2;
    const shooterZ = options.head
      ? z - side * 0.9
      : -side * (0.5 + random() * 3.5) * (random() < 0.3 ? -1 : 1);
    const kickClip = pickFrom(random, ['kickA', 'kickB', 'kickC']);
    const goalieKit = keeperKit(defenders, attackers, pickFrom(random, KEEPER_KITS));
    const shooter = new Player(
      attackers,
      pickFrom(random, [7, 9, 10, 11]),
      at => shooter.k(at),
      (random() * 8) | 0,
    ).open();
    {
      const kick = kicker(kickClip, kickTime, shooterX, shooterZ, facing(ballX - shooterX, z - shooterZ), 1);
      const celebration = makePose({ la: 150, ra: 156, lab: -24, rab: -20, le: 16, re: 12, lean: -4 });
      shooter.k = options.head
        ? headerMove(shooterX, shooterZ, facing(ballX - shooterX, z - shooterZ), kickTime, 0.3)
        : at => {
            const q = kick(at);
            const k = smoothstep(at, crossTime + 0.12, crossTime + 0.55);
            if (k > 0) {
              q.p = blendPoses(q.p, celebration, k, ARM_BONES);
            }
            return q;
          };
    }

    // the dive: near side of the body is the side the ball is on
    const diveLeft = side > 0;
    const mirror = options => {
      const q = {};
      for (const k in options) {
        const c = k[0] === 'n' ? (diveLeft ? 'l' : 'r') : k[0] === 'f' ? (diveLeft ? 'r' : 'l') : null;
        q[c ? c + k.slice(1) : k] = options[k];
      }
      return q;
    };
    const roll = { low: -79, mid: -63, high: -38 }[style] * side;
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
      hd: side * 18,
    });
    const reachP = {
      g: 0,
      ...mirror({
        nh: style === 'high' ? 6 : 24,
        nk: style === 'high' ? 16 : 46,
        fh: -6,
        fk: style === 'low' ? 14 : 24,
        nho: 8,
        fho: 14,
        na: style === 'low' ? 22 : 12,
        nab: style === 'high' ? 170 : 164,
        ne: 5,
        fa: 78,
        fab: 52,
        fe: 48,
        nf: 40,
        ff: 48,
      }),
      roll,
      lean: 4,
      neck: 6,
      hd: side * 30,
    };
    const claw = {
      ...reachP,
      ...mirror({
        na: 58,
        nab: 164,
        ne: 22,
        fa: 70,
        fab: 44,
        fe: 62,
        nh: 44,
        nk: 70,
        fh: 14,
        fk: 40,
        nho: 8,
        fho: 12,
        nf: 30,
        ff: 40,
      }),
      roll: roll * 0.6 - side * 34,
      hd: side * 12,
    };
    const land = {
      g: 0,
      ...mirror({
        nh: 62,
        nk: 88,
        fh: 34,
        fk: 66,
        nho: 6,
        fho: 4,
        na: 64,
        nab: 168,
        ne: 58,
        fa: 84,
        fab: 20,
        fe: 70,
        nf: 35,
        ff: 35,
      }),
      roll: -86 * side,
      lean: 16,
      y: 0.225,
      neck: -4,
      hd: -side * 10,
    };
    const goalie = new Player(
      goalieKit,
      1,
      at => {
        const d = at - crossTime;
        const air = style === 'low' ? 0.12 : style === 'mid' ? 0.34 : 0.5;
        let p = poseSequence(at, [
          [crossTime - 0.62, makePose({ ...READY, lean: 32 + 2 * Math.sin(at * 5) })],
          [crossTime - 0.36, push],
          [crossTime, makePose({ ...reachP, y: goalie.hy })],
          [crossTime + 0.16, makePose({ ...claw, y: goalie.hy })],
          [crossTime + air + 0.1, makePose(land)],
          [
            crossTime + air + 0.8,
            makePose({
              ...land,
              ...mirror({
                nh: 48,
                nk: 70,
                fh: 46,
                fk: 82,
                na: 58,
                nab: 150,
                ne: 70,
                fa: 70,
                fab: 30,
                fe: 64,
              }),
              roll: -78 * side,
              neck: 10,
              hd: side * 22,
            }),
          ],
        ]);
        if (p.g < 1) {
          p = {
            ...p,
            y:
              d < 0
                ? Math.max(
                    0.45 * (1 - smoothstep(at, crossTime - 0.36, crossTime)) + 0.02,
                    lerp(0.62, goalie.hy, smoothstep(at, crossTime - 0.36, crossTime)),
                  )
                : Math.max(0.225, goalie.hy + 0.35 * d - 4.9 * d * d),
          };
        }
        const sl = 0.42 * (1 - Math.exp(-Math.max(0, d) / 0.22));
        return {
          x:
            easeThrough(at, [
              [crossTime - 0.95, GOAL_LINE - 1.05],
              [crossTime - 0.36, lerp(GOAL_LINE - 1.0, goalie.dx, 0.2)],
              [crossTime, goalie.dx],
            ]) -
            sl * 0.9,
          z:
            easeThrough(at, [
              [crossTime - 0.95, -side * 0.15],
              [crossTime - 0.36, goalie.dz * 0.17],
              [crossTime, goalie.dz, 1],
            ]) +
            side * sl * 0.75,
          yaw: facing(-1, 0) - side * 0.12 * smoothstep(at, crossTime - 0.3, crossTime),
          p,
        };
      },
      (random() * 8) | 0,
    );

    // glove goes behind the ball, on the goal side
    goalie.hy = 0.6;
    goalie.dx = GOAL_LINE;
    goalie.dz = 0;
    const gloveNow = goalie.at(crossTime, goalie.arm[diveLeft ? 0 : 1].hd);
    goalie.dx += ballX + BALL_RADIUS + 0.045 - gloveNow.x;
    goalie.dz += z - side * 0.03 - gloveNow.z;
    goalie.hy = Math.max(0.2, goalie.hy + height - gloveNow.y);
    {
      const q = goalie.at(crossTime, goalie.arm[diveLeft ? 0 : 1].hd);
      goalie.dz += z - side * 0.03 - q.z;
    }
    const toe = options.head ? shooter.at(kickTime, shooter.brow) : shooter.at(kickTime, shooter.leg[1].toe);
    const kickDirection = new Vector3(ballX - toe.x, 0, z - toe.z).normalize();
    const ballStart = toe
      .clone()
      .addScaledVector(kickDirection, BALL_RADIUS * (options.head ? 0.95 : 0.85))
      .setY(options.head ? toe.y : BALL_RADIUS);
    const soft = d => Math.sqrt(d * d + 0.0016) - 0.04;
    const ballSpeed = (ballX - ballStart.x) / soft(crossTime - kickTime);
    const arc = options.head ? 0.06 : style === 'low' ? 0.12 : 0.3 + random() * 0.3;
    const bend = options.head ? 0 : (random() - 0.5) * 0.7;
    const out = 4 + random() * 2;
    const wd = side * (0.5 + random() * 1.6);
    const ball = at => {
      if (at <= kickTime) {
        return ballStart.clone().addScaledVector(kickDirection, -0.5 * (kickTime - at));
      }
      const d = crossTime - at;
      if (d >= 0) {
        const k = (at - kickTime) / (crossTime - kickTime);
        return new Vector3(
          ballX - ballSpeed * soft(d),
          ballStart.y + (height - ballStart.y) * k + arc * 4 * k * (1 - k),
          ballStart.z + (z - ballStart.z) * k + bend * 4 * k * (1 - k) * 0.5,
        );
      }
      return new Vector3(ballX - out * soft(-d), bounceHeight(height, 0.8, -d), z + wd * -d);
    };
    const clear = (x, z, vx, vz, dir = -side) => {
      for (let n = 0; n < 14; n++) {
        let d = 9;
        for (let at = 0; at < duration; at += 0.04) {
          const b = ball(at);
          d = Math.min(d, Math.hypot(b.x - x - vx * at, b.z - z - vz * at));
        }
        if (d > 0.72) {
          break;
        }
        z += dir * 0.16;
      }
      return mover(x, z, vx, vz, random());
    };
    const defender1 = new Player(
      defenders,
      pickFrom(random, [4, 5, 6]),
      clear(46.4 + random(), -side * (0.4 + random() * 0.8), 1.1, side * 0.3),
      (random() * 8) | 0,
    );
    const defender2 = new Player(
      defenders,
      pickFrom(random, [2, 3]),
      options.head
        ? standGuard(GOAL_LINE - 0.75, side * 4.15, facing(-0.35, -side), 2)
        : clear(48.2, side * (4.4 + random()), 1.25, -side * 0.55, side),
      (random() * 8) | 0,
    );
    const forward = new Player(
      attackers,
      pickFrom(random, [8, 14, 17]),
      clear(44.8 + random(), -side * (3.4 + random()), 2.6, side * 0.8),
      (random() * 8) | 0,
    );
    const defender3 = new Player(
      defenders,
      15,
      at => ({
        x: shooterX - (options.head ? 1.2 : 1.5),
        z: shooterZ + side * (options.head ? 1.1 : 1.7),
        yaw: facing(1, -side * 0.5),
        p: idle(at, idleVariant),
      }),
      (random() * 8) | 0,
    );
    const idleVariant = (random() * 4) | 0;
    const cameraZ = side * Math.min(3.42, Math.abs(z) + 1.15);
    return {
      type: 'line',
      s: side,
      m: margin,
      cm: centimetres,
      y: height,
      z,
      style,
      star: options.head ? [shooter, kickTime] : [goalie, crossTime],
      ans: goal ? 'goal' : 'no',
      T: duration,
      key: crossTime,
      men: [shooter, goalie, defender1, defender2, forward, defender3],
      ball,
      focus: [49.6, 0, side * 0.8],
      keeper: goalie,
      shooter: shooter,
      hits: { tk: kickTime, tp: crossTime },
      cameras: [
        camera(
          'Main gantry',
          [33 + random() * 4, 13, 34],
          [50.4, 1.1, side * 0.8],
          10.5 + random() * 1.5,
          0.22,
        ),
        camera(
          'Near post',
          [GOAL_LINE, 1.45 + random() * 0.3, side * (9.5 + random() * 1.5)],
          [GOAL_LINE - 0.1, Math.max(0.75, height * 0.85), z * 0.9],
          10.5,
          0.1,
        ),
        camera(
          'Behind goal',
          [GOAL_LINE + 7.5 + random() * 1.5, 8.2 + random() * 1.2, side * (1 + random() * 1.6)],
          [GOAL_LINE - 0.2, 0.8, side * 1.7],
          15,
          0.1,
        ),
      ],
      reviewCamera: camera(
        'Goal line camera',
        [GOAL_LINE, height + 0.07, cameraZ],
        [GOAL_LINE, height, z],
        Math.min(60, (2 * Math.atan(0.36 / Math.max(0.55, Math.abs(cameraZ) - Math.abs(z)))) / DEGREES),
        0,
      ),
      revLine: GOAL_LINE,
      revLz: [z - side * 0.55, 1.9],
    };
  },

  // off the underside of the bar and down
  bar({ A: attackers, B: defenders, o: options = {} }) {
    const side = 1;
    const margin = options.m ?? 0.3;
    const z = side * 1.35;
    const kickTime = 0.4;
    const barTime = 1.42;
    const landTime = snapToFrame(barTime + 0.24);
    const duration = 3;
    const shooterX = 34.6;
    const shooterZ = -side * 2.2;
    const ballX = GOAL_LINE + BALL_RADIUS + margin;
    const barX = GOAL_LINE + 0.03;
    const barY = 2.44 - BALL_RADIUS + 0.005;
    const yaw = facing(barX - shooterX, z - shooterZ);
    const shooter = new Player(attackers, 8, at => shooter.k(at), 0).open();
    {
      const kick = kicker('kickB', kickTime, shooterX, shooterZ, yaw, 1);
      const celebration = makePose({ la: 150, ra: 156, lab: -24, rab: -20, le: 16, re: 12, lean: -4 });
      shooter.k = at => {
        const q = kick(at);
        const k = smoothstep(at, landTime + 0.1, landTime + 0.6);
        if (k > 0) {
          q.p = blendPoses(q.p, celebration, k, ARM_BONES);
        }
        return q;
      };
    }
    const toe = shooter.at(kickTime, shooter.leg[1].toe);
    const kickDirection = new Vector3(barX - toe.x, 0, z - toe.z).normalize();
    const ballStart = toe
      .clone()
      .addScaledVector(kickDirection, BALL_RADIUS * 0.85)
      .setY(BALL_RADIUS);
    const flight = barTime - kickTime;
    const riseSpeed = (barY - BALL_RADIUS + 4.9 * flight * flight) / flight;
    const dropTime = landTime - barTime;
    const dropSpeed = (barY - BALL_RADIUS - 4.9 * dropTime * dropTime) / dropTime;
    const ball = at => {
      if (at <= kickTime) {
        return ballStart.clone();
      }
      if (at <= barTime) {
        const k = (at - kickTime) / flight;
        const d = at - kickTime;
        return new Vector3(
          lerp(ballStart.x, barX, k),
          BALL_RADIUS + riseSpeed * d - 4.9 * d * d,
          lerp(ballStart.z, z, k),
        );
      }
      if (at <= landTime) {
        const d = at - barTime;
        return new Vector3(
          lerp(barX, ballX, d / dropTime),
          barY - dropSpeed * d - 4.9 * d * d,
          z - (side * 0.12 * d) / dropTime,
        );
      }
      const d = at - landTime;
      return new Vector3(ballX - 3.1 * d, bounceHeight(BALL_RADIUS, 3.6, d), z - side * (0.12 + 0.9 * d));
    };
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[3]),
      1,
      at => {
        const j = at - (barTime - 0.12);
        const up = Math.abs(j) < 0.36 ? 0.5 * (1 - (j / 0.36) ** 2) : 0;
        const p = poseSequence(at, [
          [kickTime, makePose(READY)],
          [barTime - 0.5, makePose({ ...READY, lean: 16 })],
          [
            barTime - 0.14,
            makePose({
              g: 0,
              y: 0.93,
              la: 172,
              ra: 166,
              lab: 14,
              rab: 18,
              le: 6,
              re: 8,
              lean: -14,
              neck: -22,
              lh: 4,
              lk: 28,
              rh: -8,
              rk: 40,
            }),
          ],
          [
            barTime + 0.3,
            makePose({ lean: 22, lh: 44, lk: 66, rh: 40, rk: 60, la: 60, ra: 60, lab: 24, rab: 24 }),
          ],
          [
            barTime + 0.8,
            makePose({ lean: -2, la: 30, ra: 26, hd: -60 * side, twist: -20 * side, lab: 26, rab: 26 }),
          ],
        ]);
        return {
          x: easeThrough(at, [
            [kickTime, GOAL_LINE - 4.6],
            [barTime - 0.1, GOAL_LINE - 1.7],
          ]),
          z: z + side * 1.05,
          yaw: facing(-1, -0.15 * side),
          p: p.g < 1 ? { ...p, y: p.y + up } : p,
        };
      },
      4,
    );
    const defender1 = new Player(defenders, 5, mover(41, -side * 3.6, 2.6, side * 0.5, 0.2), 3);
    const defender2 = new Player(defenders, 3, mover(43.5, side * 5.6, 2.2, -side * 0.2, 0.7), 1);
    const defender3 = new Player(defenders, 6, mover(35.6, shooterZ + side * 2.6, 1.4, -side * 0.3, 0.4), 5);
    const forward = new Player(attackers, 10, mover(42.4, -side * 1.4, 2.9, side * 0.15, 0.6), 6);
    return {
      type: 'line',
      s: side,
      m: margin,
      cm: Math.abs(margin) * 100,
      y: BALL_RADIUS,
      z,
      T: duration,
      key: landTime,
      cheer: barTime,
      star: [goalie, barTime - 0.06],
      men: [shooter, goalie, defender1, defender2, forward, defender3],
      ball,
      focus: [47, 0, side * 0.8],
      cameras: [
        camera('Main gantry', [33, 13, 34], [49.4, 1, side * 0.6], 13, 0.12),
        camera('Near post', [GOAL_LINE - 3.2, 1.2, side * 11], [GOAL_LINE, 1.1, z], 15, 0.1),
        camera('Behind goal', [GOAL_LINE + 7, 7.6, side * 2.6], [GOAL_LINE - 0.4, 0.7, z], 17, 0.1),
      ],
      reviewCamera: camera(
        'Goal line camera',
        [GOAL_LINE, 0.62, z + side * 1.9],
        [GOAL_LINE + 0.12, 0.32, z],
        34,
      ),
    };
  },

  // off the post, along the line, hooked away by a defender
  hook({ A: attackers, B: defenders, o: options = {} }) {
    const s = options.s || -1;
    const margin = options.m ?? -0.0117;
    const kickTime = 0.35;
    const postTime = 0.98;
    const clearTime = 1.66;
    const duration = 3;
    const shooterX = 43.4;
    const shooterZ = -s * 4.2;
    const ballX = GOAL_LINE + BALL_RADIUS + margin;
    const postZ = s * 3.6;
    const z = s * 2.55;
    const reboundX = options.glove ? GOAL_LINE - 1.15 : GOAL_LINE - 0.13;
    const shooter = new Player(attackers, 11, at => shooter.k(at), 3);
    shooter.k = kicker(
      'kickA',
      kickTime,
      shooterX,
      shooterZ,
      facing(reboundX - shooterX, postZ - shooterZ),
      1,
    );
    const toe = shooter.at(kickTime, shooter.leg[1].toe);
    const kickDirection = new Vector3(reboundX - toe.x, 0, postZ - toe.z).normalize();
    const ballStart = toe
      .clone()
      .addScaledVector(kickDirection, BALL_RADIUS * 0.85)
      .setY(BALL_RADIUS);
    const rollTime = clearTime - postTime;
    const hz = options.glove ? s * 1.55 : s * (3.72 - 0.06 - BALL_RADIUS);
    const by = options.glove ? 0.4 : BALL_RADIUS;
    const ball = at => {
      if (at <= kickTime) {
        return ballStart.clone();
      }
      if (at <= postTime) {
        const k = (at - kickTime) / (postTime - kickTime);
        return new Vector3(
          lerp(ballStart.x, reboundX, k),
          lerp(BALL_RADIUS, by, k) + 0.9 * k * (1 - k) * 4 * 0.35,
          lerp(ballStart.z, hz, k),
        );
      }
      if (at <= clearTime) {
        const k = (at - postTime) / rollTime;
        return new Vector3(
          reboundX + (ballX - reboundX) * (1 - (1 - k) ** 2),
          BALL_RADIUS +
            (by - BALL_RADIUS) * (1 - k) ** 3 +
            0.06 * Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k),
          lerp(hz, z, k),
        );
      }
      const d = at - clearTime;
      return new Vector3(
        ballX - 7.5 * (Math.sqrt(d * d + 0.0009) - 0.03),
        bounceHeight(BALL_RADIUS, 3.4, d),
        z - s * 1.5 * d,
      );
    };

    // the defender: runs in, drops, cocks the leg, hooks the ball away, follows through, then sits up to look at the referee. At clearTime he is exactly in SLIDE, with his toe behind the ball.
    // He uses the foot nearer his own goal line, so the two sides of the goal are mirror images
    const d = new Vector3(0.8, 0, -s * 0.6).normalize();
    const yaw = facing(d.x, d.z);
    const slideSpeed = 5.4;
    const stop = 0.34;
    const slow = 0.5;
    const HIT = { ...SLIDE, rho: -6 };
    const side = 1;
    const foot = s > 0 ? 0 : 1;
    const flip = p => {
      if (foot) {
        return p;
      }
      const q = {};
      for (const k in p) {
        const paired = /^[lr](?=(h|k|f|ho|a|ab|e)$)/.test(k);
        q[paired ? (k[0] === 'l' ? 'r' : 'l') + k.slice(1) : k] =
          k === 'twist' || k === 'hd' || k === 'roll' ? -p[k] : p[k];
      }
      return q;
    };
    const going = u => {
      const c = slideSpeed / (stop + slow);
      const f = u => c * (stop * u - (u * u) / 2);
      return u < -slow ? f(-slow) + slideSpeed * (u + slow) : f(Math.min(u, stop));
    };
    const keys = [
      [
        clearTime - 0.6,
        {
          g: 0,
          y: 0.84,
          lean: 16,
          rh: 34,
          rk: 58,
          rf: 20,
          lh: 14,
          lk: 46,
          lf: 26,
          la: 34,
          lab: 20,
          le: 62,
          ra: -24,
          rab: 24,
          re: 60,
        },
      ],
      [
        clearTime - 0.42,
        {
          g: 0,
          y: 0.62,
          pitch: -16,
          lean: 20,
          rh: 50,
          rk: 52,
          rf: 0,
          lh: 34,
          lk: 92,
          lho: 12,
          lf: 34,
          la: -6,
          lab: 38,
          le: 40,
          ra: 18,
          rab: 46,
          re: 50,
          neck: 2,
        },
      ],
      [
        clearTime - 0.25,
        {
          g: 0,
          y: 0.3,
          pitch: -38,
          lean: 25,
          rh: 44,
          rk: 46,
          rf: -18,
          rho: 2 - side * 7,
          lh: 45,
          lk: 108,
          lho: 16,
          lf: 32,
          la: -38,
          lab: 42,
          le: 26,
          ra: 30,
          rab: 62,
          re: 46,
          neck: -2,
        },
      ],
      [clearTime - 0.11, { ...HIT, y: 0.178, pitch: -48, rh: 39, rk: 27, rho: -3 - side * 9 }],
      [clearTime, HIT],
      [
        clearTime + 0.12,
        { ...HIT, pitch: -47, rh: 43, rk: 10, rf: -20, rho: -6 + side * 19, twist: side * 8, ra: 34 },
      ],
      [
        clearTime + 0.34,
        {
          ...HIT,
          pitch: -43,
          lean: 29,
          rh: 52,
          rk: 34,
          rf: -6,
          lh: 48,
          rho: -6 + side * 12,
          la: -46,
          ra: 26,
          rab: 46,
          neck: -2,
        },
      ],
      [
        clearTime + 0.72,
        {
          ...HIT,
          y: 0.165,
          pitch: -32,
          lean: 33,
          rh: 80,
          rk: 74,
          rf: 8,
          rho: 8,
          lh: 60,
          lk: 106,
          la: -40,
          lab: 30,
          ra: 34,
          rab: 30,
          re: 56,
          hd: side * 18,
          neck: 4,
        },
      ],
      [
        clearTime + 1.25,
        {
          ...HIT,
          y: 0.16,
          pitch: -27,
          lean: 34,
          rh: 97,
          rk: 99,
          rf: 14,
          rho: 9,
          lh: 66,
          lk: 108,
          la: -36,
          lab: 28,
          ra: 44,
          rab: 24,
          re: 62,
          hd: side * 38,
          neck: 0,
        },
      ],
    ].map(([a, p]) => [a, flip(p)]);
    const hookingDefender = new Player(
      defenders,
      5,
      at => {
        const k = going(at - clearTime);
        const k1 = smoothstep(at, clearTime - 0.64, clearTime - 0.36);
        return {
          x: ballX + 0.03 + d.x * k - hookingDefender.o.x,
          z: z + d.z * k - hookingDefender.o.z,
          yaw,
          p:
            k1 < 1
              ? blendPoses(
                  clipPose('run', 0.2 + (k + clearTime * slideSpeed) / CLIPS.run.stride),
                  smoothPoses(at, keys),
                  k1,
                )
              : smoothPoses(at, keys),
        };
      },
      0,
    );
    hookingDefender.o = new Vector3();
    {
      const options = hookingDefender.at(clearTime, hookingDefender.leg[foot].toe);
      hookingDefender.o = new Vector3(options.x - ballX - 0.03, 0, options.z - z);
      const q = hookingDefender.at(clearTime, hookingDefender.leg[foot].toe);
      const want = new Vector3(ballX + BALL_RADIUS * 0.35, 0, z + s * BALL_RADIUS * 1.02);
      hookingDefender.o.x += q.x - want.x;
      hookingDefender.o.z += q.z - want.z;
    }
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[0]),
      1,
      options.glove
        ? beatenDive(GOAL_LINE - 1.0, -s * 0.75, s, 0.5, 1.15)
        : beatenDive(GOAL_LINE - 1.5, -s * 1.3, s, 0.5, 1.0),
      6,
    );
    const defender1 = new Player(defenders, 4, mover(46.2, -s * 2.6, 1.4, s * 0.3, 0.3), 7);
    const forward = new Player(attackers, 9, mover(45.6, s * 0.7, 1.2, s * 0.1, 0.1), 2);
    const defender3 = new Player(defenders, 2, mover(43.6, -s * 6.6, 1.2, s * 0.4, 0.5), 4);
    return {
      type: 'line',
      s,
      m: margin,
      cm: Math.abs(margin) * 100,
      y: BALL_RADIUS,
      z,
      T: duration,
      key: clearTime,
      star: [hookingDefender, clearTime - 0.04],
      men: [shooter, goalie, hookingDefender, defender1, forward, defender3],
      ball,
      focus: [49.2, 0, s * 1.2],
      cameras: [
        camera('Main gantry', [34, 13, 34], [50.4, 0.8, s * 1.6], 11, 0.15),
        camera('Far post', [GOAL_LINE + 0.01, 1.35, -s * 3.4], [GOAL_LINE, 0.16, z], 9),
        camera('Net roof', [GOAL_LINE + 1, 6, z - s * 0.3], [GOAL_LINE, 0.05, z], 15),
      ],
      reviewCamera: camera('Goal line camera', [GOAL_LINE, 0.3, z - s * 1.1], [GOAL_LINE, 0.15, z], 34),
    };
  },

  // caught, and then carried over the line in the keeper's arms with a crowd in the way
  carry({ A: attackers, B: defenders, o: options = {} }) {
    const side = options.s || 1;
    const margin = options.m ?? 0.3;
    const kickTime = 0.3;
    const catchTime = 1.42;
    const carryTime = snapToFrame(2.06);
    const duration = 3.2;
    const spotZ = side * 1.5;
    const shooterX = 27.5;
    const shooterZ = -side * 9;
    const ballX = GOAL_LINE + BALL_RADIUS + margin;
    const jumping = makePose({
      g: 0,
      y: 0.93,
      la: 158,
      ra: 158,
      lab: 9,
      rab: 9,
      le: 16,
      re: 16,
      lean: -4,
      neck: -20,
      lh: 8,
      lk: 30,
      rh: -6,
      rk: 36,
    });
    const hug = makePose({
      la: 16,
      ra: 16,
      lab: -4,
      rab: -4,
      le: 88,
      re: 88,
      lean: 4,
      neck: 12,
      lh: 14,
      lk: 26,
      rh: -8,
      rk: 22,
    });
    const reel = makePose({
      la: 22,
      ra: 22,
      lab: -4,
      rab: -4,
      le: 84,
      re: 84,
      lean: -15,
      neck: 20,
      lh: 30,
      lk: 22,
      rh: -20,
      rk: 18,
    });
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[options.gk ?? 0]),
      1,
      at => {
        const j = Math.abs(at - catchTime);
        const hop = j < 0.3 ? 0.32 * (1 - (j / 0.3) ** 2) : 0;
        const p = poseSequence(at, [
          [kickTime, makePose(READY)],
          [catchTime - 0.34, makePose({ ...READY, lean: 20 })],
          [catchTime, jumping],
          [catchTime + 0.3, hug],
          [carryTime - 0.08, reel],
          [carryTime + 0.5, hug],
        ]);
        return {
          x:
            goalie.dx +
            easeThrough(at, [
              [kickTime, -0.9],
              [catchTime - 0.05, -0.62],
              [carryTime, 0],
              [carryTime + 0.75, -0.85],
            ]),
          z:
            spotZ +
            side *
              0.22 *
              easeThrough(at, [
                [catchTime, 0],
                [carryTime, 1],
              ]),
          yaw: facing(-1, -side * 0.25),
          p: p.g < 1 ? { ...p, y: p.y + hop } : p,
        };
      },
      options.look ?? 4,
    );
    goalie.dx = 0;

    // the ball rides between the gloves, read once from the keeper's own hands
    const held = at => {
      const a = goalie.at(at, goalie.arm[0].hd);
      const b = goalie.arm[1].hd();
      const c = goalie.p[BONE.chest];
      const f = a.clone().add(b).multiplyScalar(0.5);
      const k = smoothstep(at, catchTime, catchTime + 0.3);
      const options = new Vector3(f.x - c.x, 0, f.z - c.z).normalize();
      return f.addScaledVector(options, 0.03 + 0.03 * k).add(new Vector3(0, 0.05 * (1 - k), 0));
    };
    goalie.dx = ballX - held(carryTime).x;
    const samples = Math.ceil((duration - catchTime) * 100) + 2;
    const heldPath = Array.from({ length: samples }, (_, i) => held(catchTime + i / 100));
    {
      let hi = -9;
      for (let i = 0; i < samples; i++) {
        hi = Math.max(hi, heldPath[i].x);
      }
      const d = ballX - held(carryTime).x;
      goalie.dx += d;
      for (const q of heldPath) {
        q.x = Math.min(q.x + d, ballX);
      }
    }
    const shooter = new Player(
      attackers,
      8,
      kicker('kickB', kickTime, 0, 0, facing(ballX - shooterX, spotZ - shooterZ), 1),
      2,
    );
    {
      const q = shooter.at(kickTime, shooter.leg[1].toe);
      const f = shooter.fn;
      shooter.fn = at => {
        const a = f(at);
        a.x += shooterX - q.x;
        a.z += shooterZ - q.z;
        return a;
      };
    }
    const ballStart = new Vector3(shooterX, BALL_RADIUS, shooterZ).addScaledVector(
      new Vector3(ballX - shooterX, 0, spotZ - shooterZ).normalize(),
      BALL_RADIUS * 0.85,
    );
    const flight = catchTime - kickTime;
    const caught = heldPath[0];
    const riseSpeed = (caught.y - BALL_RADIUS + 4.9 * flight * flight) / flight;
    const ball = at => {
      if (at <= kickTime) {
        return ballStart.clone();
      }
      if (at < catchTime) {
        const d = at - kickTime;
        const k = d / flight;
        return new Vector3(
          lerp(ballStart.x, caught.x, k),
          BALL_RADIUS + riseSpeed * d - 4.9 * d * d,
          lerp(ballStart.z, caught.z, k),
        );
      }
      const u = (at - catchTime) * 100;
      const i = Math.min(samples - 2, u | 0);
      return heldPath[i].clone().lerp(heldPath[i + 1], u - i);
    };
    const goalieX = goalie.dx;
    const defender1 = new Player(
      defenders,
      5,
      at => ({
        x:
          goalieX -
          1.32 +
          0.5 *
            easeThrough(at, [
              [catchTime - 0.1, 0],
              [carryTime - 0.05, 1],
            ]),
        z: spotZ - side * 0.5,
        yaw: facing(1, side * 0.12),
        p: blendPoses(
          idle(at, 1),
          makePose({ lean: 14, la: 42, ra: 30, lab: 30, rab: 34, le: 50, re: 50, lh: 16, lk: 24 }),
          smoothstep(at, catchTime - 0.2, carryTime - 0.2),
        ),
      }),
      3,
    );
    const forward = new Player(
      attackers,
      9,
      mover(goalieX - 2.6 - 0.6 * carryTime, spotZ + side * 0.95, 0.6, -side * 0.05, 0.2),
      6,
    );
    const defender2 = new Player(
      defenders,
      3,
      standGuard(GOAL_LINE - 0.55, side * 3.3, facing(-0.6, -side), 2),
      1,
    );
    const forward2 = new Player(attackers, 5, mover(45.2, -side * 1.6, 1.3, side * 0.2, 0.5), 7);
    return {
      type: 'line',
      s: side,
      m: margin,
      cm: Math.abs(margin) * 100,
      y: caught.y,
      z: spotZ,
      T: duration,
      key: carryTime,
      star: [goalie, carryTime],
      men: [shooter, goalie, defender1, forward, defender2, forward2],
      ball,
      focus: [49.4, 0, side * 1.2],
      cameras: [
        camera('Main gantry', [30, 11, 34], [50.2, 1, spotZ], 11, 0.12),
        camera('Six yard box', [GOAL_LINE - 7.5, 1.75, spotZ + side * 0.2], [GOAL_LINE, 1.25, spotZ], 15),
        camera('Net roof', [GOAL_LINE + 1.4, 6.4, spotZ + side * 0.6], [GOAL_LINE - 0.1, 0.9, spotZ], 22),
      ],
      reviewCamera: camera(
        'Goal line camera',
        [GOAL_LINE, 1.25, spotZ + side * 3.6],
        [GOAL_LINE + 0.12, 1.1, spotZ],
        24,
      ),
    };
  },

  // was it out before it came back?
  cutback({ A: attackers, B: defenders, o: options = {} }) {
    const side = 1;
    const margin = options.m ?? -0.012;
    const kickTime = 1.2;
    const duration = 3.1;
    const ballX = GOAL_LINE + BALL_RADIUS + margin;
    const z = side * 7.4;
    const finishTime = 2.02;
    const yaw = facing(-0.28, -side);
    const winger = new Player(
      options.defend ? defenders : attackers,
      options.defend ? 8 : 7,
      at => winger.k(at),
      options.look ?? 2,
    );
    winger.k = kicker('kickC', kickTime, 0, 0, yaw, 1);
    const toeNow = winger.at(kickTime, winger.leg[1].toe);
    const crossDirection = new Vector3(-0.42, 0, -side).normalize();
    const ballWanted = new Vector3(ballX, BALL_RADIUS, z).addScaledVector(crossDirection, -BALL_RADIUS * 0.9);
    winger.k = kicker('kickC', kickTime, ballWanted.x - toeNow.x, ballWanted.z - toeNow.z, yaw, 1);
    const finishSpot = new Vector3(GOAL_LINE - 3.1, 0.42, side * 1.0);
    const netSpot = new Vector3(GOAL_LINE + 1.35, 0.9, -side * 1.5);
    const ball = at => {
      if (at <= kickTime) {
        const d = kickTime - at;
        const e = Math.sqrt(d * d + 0.01) - 0.1;
        return new Vector3(ballX - 4 * e, BALL_RADIUS, z - side * 3.6 * e);
      }
      if (at <= finishTime) {
        const k = (at - kickTime) / (finishTime - kickTime);
        return new Vector3(
          lerp(ballX, finishSpot.x, k),
          BALL_RADIUS + (finishSpot.y - BALL_RADIUS) * k + k * (1 - k) * 4 * 0.42,
          lerp(z, finishSpot.z, k),
        );
      }
      const k = (at - finishTime) / 0.24;
      if (k < 1) {
        return finishSpot.clone().lerp(netSpot, k);
      }
      const d = at - finishTime - 0.24;
      return new Vector3(netSpot.x - 0.5 * d, bounceHeight(netSpot.y, 0, d), netSpot.z);
    };
    const finisher = new Player(attackers, 14, at => finisher.k(at), 5);
    finisher.k = kicker('kickA', finishTime, 0, 0, facing(1, -0.35 * side), 2);
    {
      const toeNow = finisher.at(finishTime, finisher.leg[1].toe);
      finisher.k = kicker(
        'kickA',
        finishTime,
        finishSpot.x - 0.1 - toeNow.x,
        finishSpot.z - toeNow.z,
        facing(1, -0.35 * side),
        2,
      );
    }
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[1]),
      1,
      beatenDive(GOAL_LINE - 0.8, side * 1.2, -side, finishTime - 0.15, 1.6),
      3,
    );
    const defender1 = new Player(defenders, 3, mover(45.7, side * 2.2, 1.3, side * 0.1, 0.4), 0);
    const defender2 = new Player(defenders, 5, mover(46.6, -side * 1.5, 1.3, side * 0.25, 0.1), 6);
    const defender3 = new Player(defenders, 6, mover(45.4, side * 6.2, 1.5, side * 0.1, 0.6), 1);
    return {
      type: 'out',
      s: side,
      m: margin,
      cm: Math.abs(margin) * 100,
      y: BALL_RADIUS,
      z,
      T: duration,
      key: kickTime,
      cheer: finishTime + 0.2,
      star: [winger, kickTime],
      men: [winger, finisher, goalie, defender1, defender2, defender3],
      ball,
      focus: [49.4, 0, side * 4.6],
      turf: [GOAL_LINE - 0.2, z],
      cameras: [
        camera('Main gantry', [36, 13, 34], [49.8, 0.4, side * 4.2], 15, 0.1),
        camera('Pitch side', [GOAL_LINE - 6.2, 0.62, z + side * 4.4], [GOAL_LINE - 0.3, 0.3, z], 11),
        camera('Overhead', [GOAL_LINE, 9.5, z], [GOAL_LINE - 0.001, 0, z], 12),
      ],
      reviewCamera: camera('From above', [GOAL_LINE, 3.2, z], [GOAL_LINE - 0.001, 0, z], 17),
    };
  },

  offside({ A: attackers, B: defenders, o: options }) {
    const shiftX = options.dx || 0;
    const side = options.s;
    const kickTime = 1.4;
    const duration = 2.7;
    const margin = options.m;
    const passerZ = side * 3.2;
    const runnerZ = -side * 2;
    const runSpeed = options.v || 4.8;
    const kickClip = options.kick || 'kickB';
    const passer = new Player(attackers, options.num === 8 ? 14 : 8, at => passer.k(at), options.looks[0]);
    const runner = new Player(
      attackers,
      options.num || 9,
      at => ({
        x: runner.x0 + runSpeed * (at - kickTime),
        z: runnerZ,
        yaw: facing(1, 0),
        p: clipPose('run', options.ph + ((at - kickTime) * runSpeed) / CLIPS.run.stride),
      }),
      options.looks[1],
    );
    runner.x0 = 0;
    passer.k = options.head
      ? headerMove(28.2 + shiftX, passerZ, facing(9.5, runnerZ - passerZ), kickTime, 0.26)
      : kicker(kickClip, kickTime, 28.2 + shiftX, passerZ, facing(9.5, runnerZ - passerZ), 1);
    const defender1 = new Player(
      defenders,
      5,
      mover(shiftX + 37 + 1.3 * kickTime, runnerZ - side * 1.7, -1.3, 0.12 * side, 0.3),
      3,
    );
    const defender2 = new Player(
      defenders,
      3,
      options.sleeper
        ? at => ({ x: shiftX + 37.5, z: side * 7.2, yaw: facing(-1, -side * 0.5), p: idle(at, 2) })
        : mover(shiftX + 34.4, side * 7.4, 1.2, 0, 0.2),
      2,
    );
    const defender3 = new Player(
      defenders,
      6,
      mover(shiftX + 34.6 + 1.1 * kickTime, side * 0.9, -1.1, 0, 0.6),
      6,
    );
    const goalie = new Player(keeperKit(defenders, attackers, KEEPER_KITS[2]), 1, keeper(48.6, 0, 0), 5);
    const men = [passer, runner, defender1, defender2, defender3, goalie];
    const secondLastDefender = [defender1, defender2, defender3, goalie]
      .map(x => x.reach(kickTime))
      .sort((a, b) => b - a)[1];
    runner.x0 = secondLastDefender + margin - runner.reach(kickTime);
    const toe = passer.at(kickTime, options.head ? passer.brow : passer.leg[1].toe);
    const passTarget = new Vector3(runner.x0 + runSpeed * 1.15 + 0.5, BALL_RADIUS, runnerZ);
    const kickDirection = passTarget.clone().sub(toe).setY(0).normalize();
    const ballStart = toe
      .clone()
      .addScaledVector(kickDirection, BALL_RADIUS * (options.head ? 0.95 : 0.85))
      .setY(options.head ? toe.y + 0.02 : BALL_RADIUS);
    const ballVelocity = passTarget.clone().sub(ballStart).divideScalar(1.15);
    return {
      type: 'offside',
      s: side,
      m: margin,
      z: 0,
      T: duration,
      star: [runner, kickTime],
      key: kickTime,
      cheer: 9,
      tool: 1,
      line0: secondLastDefender + (options.start ?? (options.sleeper ? -2.3 : 1.7)),
      men,
      runner: runner,
      against: [defender1, defender2, defender3, goalie],
      focus: [shiftX + 33.5, 0, 0],
      turf: [secondLastDefender, runnerZ],
      ball: at => {
        if (at < kickTime) {
          const d = kickTime - at;
          return options.head
            ? new Vector3(
                ballStart.x - 3 * d,
                ballStart.y + 3.2 * d - 4.9 * d * d + (d > 1.05 ? 0 : 0),
                ballStart.z + side * 9 * d,
              )
            : ballStart.clone().addScaledVector(kickDirection, -0.5 * d);
        }
        const d = at - kickTime;
        const p = ballStart.clone().addScaledVector(ballVelocity, d);
        if (options.head) {
          const y = ballStart.y + 2.6 * d - 4.9 * d * d;
          p.y = y > BALL_RADIUS ? y : bounceHeight(ballStart.y, 2.6, d);
        }
        return p;
      },
      cameras: [
        camera('Main gantry', [shiftX + 29, 14, 34], [shiftX + 33.6, 0.6, 0], 20),
        camera(
          options.head ? 'Head cam' : 'Boot cam',
          [shiftX + 30, 1.3, passerZ + side * 9],
          [shiftX + 28.8, options.head ? 1.1 : 0.7, passerZ],
          17,
        ),
        camera('Line cam', [shiftX + 40.4, 7.5, 31], [shiftX + 36.2, 0.7, side * 1.2], 17),
      ],
      reviewCamera: camera(
        'Along the line',
        [secondLastDefender, 3.8, runnerZ + side * 18],
        [secondLastDefender, 0.75, runnerZ],
        10.5,
      ),
    };
  },

  // a cross from close range at a defender with an arm out
  block({ A: attackers, B: defenders, o: options = {} }) {
    const s = options.s || 1;
    const contactTime = 1.36;
    const duration = 2.7;
    const spotX = 44.6;
    const spotZ = 1.4;
    const crosserOffset = s * 2.1;
    const side = 1;
    const wide = makePose({
      lh: 26,
      lk: 36,
      rh: -10,
      rk: 26,
      lho: 10,
      rho: 12,
      lean: 10,
      la: -10,
      lab: 26,
      le: 30,
      ra: options.fwd ?? 22,
      rab: options.rab ?? 46,
      re: options.bend ?? 48,
      twist: -6,
      neck: 4,
    });
    const flinch = makePose({
      lh: 16,
      lk: 26,
      rh: -4,
      rk: 22,
      lho: 9,
      rho: 9,
      lean: 16,
      la: 30,
      lab: 22,
      le: 70,
      ra: 10,
      rab: 36,
      re: 40,
      neck: -10,
      twist: 10,
    });
    const blocker = new Player(
      defenders,
      4,
      at => ({
        x: spotX,
        z: spotZ,
        yaw: facing(-1, crosserOffset * 0.12),
        p: blendPoses(
          blendPoses(idle(at, 1), wide, smoothstep(at, 0.6, 1.15)),
          flinch,
          smoothstep(at, contactTime + 0.04, contactTime + 0.4),
        ),
      }),
      3,
    );
    const crosser = new Player(attackers, 3, at => crosser.k(at), 0);
    const yaw = facing(5.6, -crosserOffset);
    crosser.tk = 0.6;
    const setKick = () =>
      (crosser.k = options.head
        ? headerMove(spotX - 6.2, spotZ + crosserOffset, yaw, crosser.tk, 0.26)
        : kicker('kickA', crosser.tk, spotX - 6.2, spotZ + crosserOffset, yaw, 2));
    setKick();
    const armSpot = options.clean
      ? blocker.at(contactTime, blocker.cap[side]).add(new Vector3(0, -0.02, 0))
      : blocker
          .at(contactTime, blocker.cap[side])
          .lerp(blocker.at(contactTime, blocker.elbow[side]), options.k ?? 0.72);
    const toe = crosser.at(0.6, options.head ? crosser.brow : crosser.leg[1].toe);
    const crossDirection = armSpot.clone().sub(toe).setY(0).normalize();
    const ballStart = toe
      .clone()
      .addScaledVector(crossDirection, BALL_RADIUS * (options.head ? 0.95 : 0.85))
      .setY(options.head ? toe.y : BALL_RADIUS);
    const ballDirection = armSpot.clone().sub(ballStart).normalize();
    const hit = blocker.touch(contactTime, armSpot, ballDirection);
    crosser.tk = snapToFrame(contactTime - hit.distanceTo(ballStart) / 9.5);
    setKick();
    const ballVelocity = hit
      .clone()
      .sub(ballStart)
      .divideScalar(contactTime - crosser.tk);
    const other1 = new Player(
      attackers,
      11,
      at => ({ x: spotX - 1.7, z: spotZ + 3.6, yaw: facing(1, -0.4), p: idle(at, 3) }),
      4,
    );
    const other2 = new Player(defenders, 5, mover(spotX + 2, spotZ - 2.4, -0.5, 0, 0.4), 6);
    const other3 = new Player(attackers, 9, mover(spotX + 0.8, spotZ + 3.2, 0.9, -0.2, 0.2), 2);
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[1]),
      1,
      keeper(GOAL_LINE - 0.9, spotZ * 0.4, 1),
      5,
    );
    return {
      type: 'hand',
      s,
      z: spotZ,
      T: duration,
      key: contactTime,
      cheer: 9,
      star: [blocker, contactTime],
      men: [blocker, crosser, other1, other2, other3, goalie],
      who: blocker,
      focus: [spotX - 1.5, 0, spotZ],
      turf: [spotX, spotZ],
      ball: at => {
        if (at < crosser.tk) {
          const d = crosser.tk - at;
          return options.head
            ? new Vector3(ballStart.x + 3 * d, ballStart.y + 2.6 * d - 4.9 * d * d, ballStart.z + s * 8 * d)
            : ballStart.clone();
        }
        if (at <= contactTime) {
          return ballStart.clone().addScaledVector(ballVelocity, at - crosser.tk);
        }
        const d = at - contactTime;
        return new Vector3(hit.x - 1.6 * d, bounceHeight(hit.y, 1.6, d), hit.z - s * 2.8 * d);
      },
      cameras: [
        camera('Main gantry', [spotX - 9, 12, 33], [spotX - 1, 1, spotZ], 11),
        camera('Goal side', [GOAL_LINE - 1, 2.5, spotZ + s * 3.4], [spotX - 0.2, 1.05, spotZ], 19),
        camera('Far side', [spotX - 5, 1.7, -27], [spotX - 0.6, 1, spotZ], 9),
      ],
      reviewCamera: camera(
        'The contact',
        [hit.x - 1.9, hit.y + 0.35, hit.z + s * 1.1],
        [spotX, hit.y, spotZ - 0.2],
        36,
      ),
    };
  },

  // a long ball brought down with the thigh, and a forearm that is far too close for comfort. No camera can settle it
  control({ A: attackers, B: defenders }) {
    const side = 1;
    const contactTime = 1.06;
    const shotTime = 1.98;
    const goalTime = shotTime + 0.52;
    const duration = 3.1;
    const yaw = facing(1, -0.2);
    const striker = new Player(attackers, 9, at => striker.k(at), 6);
    let strikerX = 43.2;
    let strikerZ = 2.4;
    let elbowBend = 70;
    striker.k = at => {
      const q = striker.r(at);
      const options = smoothstep(at, contactTime - 0.005, contactTime + 0.09);
      const k =
        at < contactTime
          ? smoothstep(at, contactTime - 0.34, contactTime - 0.03)
          : 1 - smoothstep(at, contactTime + 0.2, contactTime + 0.5);
      if (k > 0) {
        q.p = blendPoses(
          q.p,
          makePose({
            lean: 12,
            neck: 20,
            hd: -4,
            lh: -14,
            lk: 22,
            rh: 66 - 34 * options,
            rk: 78 - 20 * options,
            rho: 4,
            la: -22,
            lab: 52,
            le: 40,
            ra: 6 - 46 * options,
            rab: 20 + 50 * options,
            re: elbowBend - 30 * options,
            twist: 4,
          }),
          k,
        );
      }
      return q;
    };
    const placeStriker = () => (striker.r = kicker('kickA', shotTime, strikerX, strikerZ, yaw, 2));
    const armGap = c => {
      let d = 9;
      striker.each(
        contactTime,
        (x, y, z, a) => {
          if (a > 0.5) {
            d = Math.min(d, Math.hypot(x - c.x, y - c.y, z - c.z));
          }
        },
        ['shirt', 'skin'],
      );
      return d - BALL_RADIUS;
    };
    placeStriker();
    const forwards = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const thighSpot = () => {
      const p = striker.at(contactTime, striker.leg[1].thigh);
      return striker.touch(
        contactTime,
        p
          .clone()
          .addScaledVector(forwards, 0.1)
          .add(new Vector3(0, 0.02, 0)),
        new Vector3(-forwards.x * 0.15, -1, -forwards.z * 0.15).normalize(),
      );
    };
    let hit = thighSpot();
    let best = [9, elbowBend];
    for (elbowBend = 30; elbowBend <= 120; elbowBend += 6) {
      const d = Math.abs(armGap(hit) - 0.02);
      if (d < best[0]) {
        best = [d, elbowBend];
      }
    }
    for (elbowBend = best[1] - 5; elbowBend <= best[1] + 5; elbowBend++) {
      const d = Math.abs(armGap(hit) - 0.02);
      if (d < best[0]) {
        best = [d, elbowBend];
      }
    }
    elbowBend = best[1];
    const toe = striker.at(shotTime, striker.leg[1].toe);
    const ballStart = toe
      .clone()
      .addScaledVector(forwards, BALL_RADIUS * 0.85)
      .setY(BALL_RADIUS);
    const passStart = new Vector3(31, BALL_RADIUS, -15);
    const netSpot = new Vector3(GOAL_LINE + 1.2, 0.5, -2.9);
    const flight = 1.9;
    const dropTime = shotTime - contactTime;
    const ball = at => {
      if (at <= contactTime) {
        const d = at - (contactTime - flight);
        const k = d / flight;
        return new Vector3(
          lerp(passStart.x, hit.x, k),
          BALL_RADIUS + ((hit.y - BALL_RADIUS + 4.9 * flight * flight) / flight) * d - 4.9 * d * d,
          lerp(passStart.z, hit.z, k),
        );
      }
      if (at <= shotTime) {
        const d = at - contactTime;
        const u = d / dropTime;
        const k = u + 0.3 * u * (1 - u);
        return new Vector3(
          lerp(hit.x, ballStart.x, k),
          Math.max(BALL_RADIUS, bounceHeight(hit.y, 0.35, d)),
          lerp(hit.z, ballStart.z, k),
        );
      }
      const k = (at - shotTime) / (goalTime - shotTime);
      if (k < 1) {
        return new Vector3(
          lerp(ballStart.x, netSpot.x, k),
          lerp(BALL_RADIUS, netSpot.y, k) + k * (1 - k) * 0.6,
          lerp(ballStart.z, netSpot.z, k),
        );
      }
      const d = at - goalTime;
      return new Vector3(netSpot.x - 0.4 * d, bounceHeight(netSpot.y, 0, d), netSpot.z);
    };
    const hips = striker.at(contactTime, () => striker.p[0].clone());
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[2]),
      1,
      beatenDive(GOAL_LINE - 2.4, 0.3, -1, shotTime + 0.08, 1.4),
      2,
    );
    const defender1 = new Player(
      defenders,
      5,
      mover(hips.x - 3.4 - 3.6 * contactTime, hips.z + 1.9, 3.6, -0.15, 0.3),
      1,
    );
    const defender2 = new Player(
      defenders,
      4,
      mover(hips.x - 1.2 - 3.2 * contactTime, hips.z - 3.4, 3.2, 0.3, 0.6),
      3,
    );
    const forward = new Player(
      attackers,
      11,
      mover(hips.x - 4.5 - 3.8 * contactTime, hips.z - 7, 3.8, 0, 0.1),
      4,
    );
    return {
      type: 'doubt',
      s: side,
      z: hit.z,
      T: duration,
      key: contactTime,
      cheer: goalTime,
      star: [striker, contactTime],
      men: [striker, goalie, defender1, defender2, forward],
      who: striker,
      arm: () => armGap(ball(contactTime)),
      focus: [hips.x + 2, 0, hips.z],
      turf: [hips.x, hips.z],
      ball,
      cameras: [
        camera('Main gantry', [hips.x - 4, 13, 34], [hips.x + 0.6, 1, hips.z], 11),
        camera('Behind goal', [GOAL_LINE + 8, 3, hips.z + 3.2], [hips.x, 1, hips.z], 9),
        camera('Far side', [hips.x + 1.5, 2.2, -27], [hips.x, 1, hips.z], 8),
      ],
      reviewCamera: camera(
        'The best angle there is',
        [hips.x + 3.2, 1.5, hips.z + 3.4],
        [hips.x + 0.25, 1.02, hips.z],
        24,
      ),
    };
  },

  // turned in at the near post, off the top of the shoulder
  shoulder({ A: attackers, B: defenders, o: options = {} }) {
    const s = options.s || -1;
    const contactTime = 1.3;
    const duration = 2.8;
    const spotX = 48.5;
    const spotZ = s * 1.7;
    const yaw = facing(0.55, s * 0.85);
    const goalTime = snapToFrame(contactTime + 0.36);
    const scorer = new Player(attackers, 11, headerMove(spotX, spotZ, yaw, contactTime, 0.16), 7);
    const side =
      scorer.at(contactTime, scorer.cap[0]).z * s > scorer.at(contactTime, scorer.cap[1]).z * s ? 0 : 1;
    const aimPoint = options.arm
      ? scorer
          .at(contactTime, scorer.cap[side])
          .lerp(scorer.at(contactTime, scorer.elbow[side]), options.k ?? 0.72)
      : scorer.at(contactTime, scorer.cap[side]).add(new Vector3(0, -0.01, 0));
    const ballStart = new Vector3(46.2, BALL_RADIUS, s * 14.5);
    const flight = 0.98;
    const kickTime = snapToFrame(contactTime - flight);
    const velocityTo = p =>
      new Vector3(
        (p.x - ballStart.x) / (contactTime - kickTime),
        (p.y - ballStart.y) / (contactTime - kickTime) - 4.9 * (contactTime - kickTime),
        (p.z - ballStart.z) / (contactTime - kickTime),
      );
    const hit = scorer.touch(contactTime, aimPoint, velocityTo(aimPoint).normalize());
    const crossTime = contactTime - kickTime;
    const riseSpeed = (hit.y - BALL_RADIUS + 4.9 * crossTime * crossTime) / crossTime;
    const netSpot = new Vector3(GOAL_LINE + 1.3, 1.2, s * 2.75);
    const crosser = new Player(attackers, 3, at => crosser.k(at), 0);
    crosser.k = kicker('kickA', kickTime, 0, 0, facing(0.05, -s), 1);
    {
      const q = crosser.at(kickTime, crosser.leg[1].toe);
      crosser.k = kicker(
        'kickA',
        kickTime,
        ballStart.x - q.x,
        ballStart.z + s * BALL_RADIUS * 0.85 - q.z,
        facing(0.05, -s),
        1,
      );
    }
    const ball = at => {
      if (at <= kickTime) {
        return ballStart.clone();
      }
      if (at <= contactTime) {
        const d = at - kickTime;
        const k = d / crossTime;
        return new Vector3(
          lerp(ballStart.x, hit.x, k),
          BALL_RADIUS + riseSpeed * d - 4.9 * d * d,
          lerp(ballStart.z, hit.z, k),
        );
      }
      const k = (at - contactTime) / (goalTime - contactTime);
      if (k < 1) {
        return new Vector3(
          lerp(hit.x, netSpot.x, k),
          lerp(hit.y, netSpot.y, k) + k * (1 - k) * 0.5,
          lerp(hit.z, netSpot.z, k),
        );
      }
      const d = at - goalTime;
      return new Vector3(netSpot.x - 0.4 * d, bounceHeight(netSpot.y, 0, d), netSpot.z);
    };
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[0]),
      1,
      beatenDive(GOAL_LINE - 0.7, -s * 0.4, s, contactTime + 0.06, 1.3),
      4,
    );
    const defender1 = new Player(
      defenders,
      5,
      standGuard(spotX + 0.5, spotZ - s * 1.3, facing(-0.5, s), 1),
      1,
    );
    const defender2 = new Player(defenders, 4, mover(46.4, -s * 1.6, 1.1, s * 0.3, 0.3), 2);
    const forward = new Player(attackers, 9, mover(45.6, -s * 3.4, 1.9, s * 0.2, 0.5), 6);
    return {
      type: 'hand',
      s,
      z: spotZ,
      T: duration,
      key: contactTime,
      cheer: goalTime,
      star: [scorer, contactTime],
      men: [scorer, crosser, goalie, defender1, defender2, forward],
      who: scorer,
      focus: [48.6, 0, spotZ],
      turf: [spotX, spotZ],
      ball,
      cameras: [
        camera('Main gantry', [36, 12, 34], [48.6, 1.1, spotZ], 10),
        camera('Behind goal', [GOAL_LINE + 7, 3.4, spotZ + s * 1.5], [spotX, 1.3, spotZ], 10),
        camera('Tight', [spotX + 1.2, 1.9, s * 16], [spotX, 1.35, spotZ], 7.5),
      ],
      reviewCamera: camera(
        'The contact',
        [hit.x + 0.95, hit.y + 0.55, hit.z + s * 1.35],
        [hit.x, hit.y - 0.06, hit.z - s * 0.1],
        32,
      ),
    };
  },

  // someone slides in as the runner nicks it away. Ball or man first?
  tackle({ A: attackers, B: defenders, o: options = {} }) {
    const side = options.s || 1;
    const contactTime = 1.3;
    const duration = 2.8;
    const spotX = options.x ?? 42.5;
    const miss = options.miss || 0;
    const spotZ = side * (options.z ?? 2.2);
    const runSpeed = 4.7;
    const fair = !!options.fair;
    const strideLength = CLIPS.run.stride;
    const slideDirection = (
      options.behind ? new Vector3(0.8, 0, -side * 0.6) : new Vector3(-0.62, 0, -side * 0.78)
    ).normalize();
    const slideSpeed = options.keeper ? 4.4 : 5;
    const runner = new Player(
      attackers,
      options.num || 10,
      at => {
        const u = at - contactTime;
        const x = u < 0 ? runSpeed * u : runSpeed * 0.42 * (1 - Math.exp(-u / 0.42));
        const run = clipPose(
          'run',
          (options.ph ?? 0.3) + (Math.min(at, contactTime + 0.06) * runSpeed) / strideLength,
        );
        return {
          x: spotX + x,
          z: spotZ,
          yaw: facing(1, 0),
          p: fall(run, (u - 0.03 - (fair ? 0.09 : 0)) * 0.8),
        };
      },
      options.looks?.[0] ?? 1,
    );
    const leadLeg =
      runner.at(contactTime, runner.leg[0].ankle).x > runner.at(contactTime, runner.leg[1].ankle).x ? 0 : 1;
    const ank = runner.at(contactTime, runner.leg[leadLeg].ankle);
    const knee = runner.leg[leadLeg].k();
    const shinSpot = ank.clone().lerp(knee, 0.18);
    const ballSpot = fair
      ? new Vector3(shinSpot.x + 0.62, BALL_RADIUS, shinSpot.z + side * 0.1)
      : new Vector3(shinSpot.x + (options.gap ?? 0.75), BALL_RADIUS, shinSpot.z - side * 0.5);
    const ballOut = fair ? new Vector3(1.2, 0, -side * 5.4) : new Vector3(3.4, 0, -side * 1.5); // he drops into the slide through a crouch. From tc-.2 on, which is all that is measured, he is in the slide itself
    const sliding = {
      ...SLIDE,
      rho: -4,
      ...(options.keeper ? { la: 20, lab: 70, le: 20, ra: 30, rab: 80, re: 20, lean: 34 } : {}),
    };
    const dropKeys = [
      [
        contactTime - 0.62,
        {
          g: 0,
          y: 0.84,
          lean: 16,
          rh: 34,
          rk: 58,
          rf: 20,
          lh: 14,
          lk: 46,
          lf: 26,
          la: 34,
          lab: 20,
          le: 62,
          ra: -24,
          rab: 24,
          re: 60,
        },
      ],
      [
        contactTime - 0.42,
        {
          g: 0,
          y: 0.52,
          pitch: -24,
          lean: 22,
          rh: 48,
          rk: 48,
          rf: -6,
          lh: 38,
          lk: 98,
          lho: 13,
          lf: 33,
          la: -8,
          lab: sliding.lab,
          le: 36,
          ra: 20,
          rab: sliding.rab,
          re: 48,
        },
      ],
      [contactTime - 0.2, sliding],
    ];
    const tackler = new Player(
      options.keeper ? keeperKit(defenders, attackers, KEEPER_KITS[options.gk ?? 1]) : defenders,
      options.keeper ? 1 : 5,
      at => {
        const u = at - contactTime;
        const sl = miss ? 0.05 : 0.2;
        const k = u < 0 ? slideSpeed * u : slideSpeed * sl * (1 - Math.exp(-u / sl));
        const sprint = clipPose('run', 0.1 + (at * slideSpeed) / strideLength);
        const run = options.keeper
          ? blendPoses(
              gait(3, 0.2 + (at * 3) / stride(3)),
              sprint,
              smoothstep(at, contactTime - 0.9, contactTime - 0.68),
            )
          : sprint;
        return {
          x: tackler.o.x + slideDirection.x * k,
          z: tackler.o.z + slideDirection.z * k,
          yaw: facing(slideDirection.x, slideDirection.z),
          p: blendPoses(
            run,
            smoothPoses(at, dropKeys),
            smoothstep(at, contactTime - 0.66, contactTime - 0.4),
          ),
        };
      },
      options.looks?.[1] ?? 3,
    );
    tackler.o = new Vector3();

    // slide the boot in until it just meets the ball, or the shin
    {
      const q = tackler.at(contactTime, tackler.leg[1].toe);
      const w = fair
        ? ballSpot.clone().addScaledVector(slideDirection, -BALL_RADIUS * 0.98)
        : shinSpot.clone().addScaledVector(slideDirection, -0.07);
      tackler.o.set(w.x - q.x, 0, w.z - q.z);
    }
    if (fair) {
      let lo = -0.25;
      let hi = 0.25;
      for (let i = 0; i < 9; i++) {
        const e = (lo + hi) / 2;
        tackler.o.addScaledVector(slideDirection, e);
        const g = tackler.near(contactTime, ballSpot).d - BALL_RADIUS;
        tackler.o.addScaledVector(slideDirection, -e);
        if (g > 0.004) {
          lo = e;
        } else {
          hi = e;
        }
      }
      tackler.o.addScaledVector(slideDirection, lo);
    }
    if (miss) {
      for (let i = 0; i < 14 && narrowestGap(tackler, runner, shinSpot, contactTime).d < miss; i++) {
        tackler.o.addScaledVector(slideDirection, -0.03);
      }
    }
    const touchTime = contactTime - 0.52;
    const touchFrom = runner.at(touchTime, () => runner.p[0].clone());
    const ballTouch = new Vector3(touchFrom.x + 0.62, BALL_RADIUS, spotZ + side * 0.05);
    const ball = at => {
      if (at <= touchTime) {
        const e = touchTime - at;
        return new Vector3(
          ballTouch.x - runSpeed * e - 0.18 * Math.sin(Math.min(1, e / 0.6) * Math.PI),
          BALL_RADIUS,
          ballTouch.z,
        );
      }
      if (at <= contactTime) {
        const k = (at - touchTime) / (contactTime - touchTime);
        const e = k + 0.25 * k * (1 - k);
        return new Vector3(lerp(ballTouch.x, ballSpot.x, e), BALL_RADIUS, lerp(ballTouch.z, ballSpot.z, e));
      }
      const e = at - contactTime;
      const k = 1.1 * (1 - Math.exp(-e / 1.1));
      return new Vector3(
        ballSpot.x + ballOut.x * k,
        fair ? bounceHeight(BALL_RADIUS, 1.6, e) : BALL_RADIUS,
        ballSpot.z + ballOut.z * k,
      );
    };
    const goalie = options.keeper
      ? new Player(
          defenders,
          4,
          mover(spotX - 2.6 - 4 * contactTime, spotZ + side * 1.6, 4, -side * 0.1, 0.3),
          5,
        )
      : new Player(
          keeperKit(defenders, attackers, KEEPER_KITS[2]),
          1,
          keeper(GOAL_LINE - 1.4, spotZ + side * 1.1, 1),
          5,
        );
    const defender1 = new Player(
      defenders,
      6,
      mover(spotX - 1.8 - 3.4 * contactTime, spotZ - side * 2.6, 3.4, side * 0.15, 0.6),
      6,
    );
    const defender2 = new Player(defenders, 2, mover(spotX + 1.5, spotZ - side * 5.8, 1, side * 0.2, 0.1), 0);
    const forward = new Player(
      attackers,
      options.num === 11 ? 7 : 11,
      mover(spotX - 3 - 3.2 * contactTime, spotZ + side * 5.6, 3.2, 0, 0.2),
      4,
    );
    return {
      type: miss ? 'dive' : 'tackle',
      s: side,
      fair,
      miss,
      z: spotZ,
      T: duration,
      key: contactTime,
      cheer: 9,
      star: [runner, contactTime + 0.3],
      men: [runner, tackler, goalie, defender1, defender2, forward],
      who: tackler,
      hit: runner,
      shin: shinSpot,
      focus: [spotX + 1, 0, spotZ],
      turf: [spotX, spotZ],
      ball,
      cap: shinSpot,
      cameras: [
        camera('Main gantry', [spotX - 5, 12, 33], [spotX + 0.6, 0.8, spotZ], 11),
        camera(
          'Goal side',
          [Math.min(GOAL_LINE + 7, spotX + 13), 2.6, spotZ - side * 3],
          [spotX + 0.6, 0.7, spotZ],
          11,
        ),
        camera('Far side', [spotX - 3, 2.2, -27], [spotX + 0.4, 0.7, spotZ], 8.5),
      ],
      reviewCamera: camera(
        'The contact',
        [spotX + 1.5, 1.15, spotZ - side * 3.5],
        tackler
          .at(contactTime, () => tackler.p[0].clone())
          .multiplyScalar(0.3)
          .add(new Vector3((shinSpot.x + ballSpot.x) * 0.35, 0.3, (shinSpot.z + ballSpot.z) * 0.35))
          .toArray(),
        27,
      ),
    };
  },

  // a trip right on the edge of the box: the contact is moved until it is exactly where it should be
  edge({ A: attackers, B: defenders, o: options = {} }) {
    const margin = options.m ?? -0.12;
    const stage = x =>
      INCIDENTS.tackle({ A: attackers, B: defenders, o: { ...options, x, z: options.z ?? 4.5 } });
    const trial = stage(35.4);
    const trialX = trial.who.near(trial.key, trial.shin).p.x;
    const spotX = 35.4 + BOX_EDGE + margin - trialX;
    const call = stage(spotX);
    const nearest = call.who.near(call.key, call.shin).p;
    return Object.assign(call, {
      type: 'edge',
      m: margin,
      turf: [36, nearest.z],
      focus: [36, 0, nearest.z],
      cameras: [
        camera('Main gantry', [spotX - 6, 12, 33], [spotX + 0.8, 0.7, nearest.z], 11),
        camera('Boot cam', [spotX + 5.5, 0.7, nearest.z - call.s * 7], [spotX + 0.1, 0.35, nearest.z], 13),
        camera('Overhead', [spotX - 0.4, 9, nearest.z - call.s * 1.2], [spotX + 0.1, 0, nearest.z], 17),
      ],
      reviewCamera: camera(
        'Along the line',
        [36, 1.9, nearest.z - call.s * 4.2],
        [36.02, 0.28, nearest.z],
        24,
      ),
    });
  },

  // two balls near the goal, one of them full of air
  beach({ A: attackers, B: defenders, o: options = {} }) {
    const side = options.s || 1;
    const kickTime = 0.5;
    const contactTime = snapToFrame(1.12);
    const duration = 2.8;
    const beachRadius = 0.21;
    const shooterX = 40.5;
    const shooterZ = -side * 3.4;
    const beachSpot = new Vector3(GOAL_LINE - 5.2, beachRadius, -side * 0.3);
    const netSpot = new Vector3(GOAL_LINE + 1.3, 0.45, side * 2.35);
    const shooter = new Player(attackers, 11, at => shooter.k(at), 4).open();
    {
      const kick = kicker(
        'kickC',
        kickTime,
        shooterX,
        shooterZ,
        facing(beachSpot.x - shooterX, beachSpot.z - shooterZ),
        1,
      );
      const celebration = makePose({ la: 150, ra: 156, lab: -24, rab: -20, le: 16, re: 12, lean: -4 });
      shooter.k = at => {
        const q = kick(at);
        const k = smoothstep(at, contactTime + 0.75, contactTime + 1.2);
        if (k > 0) {
          q.p = blendPoses(q.p, celebration, k, ARM_BONES);
        }
        return q;
      };
    }
    const toe = shooter.at(kickTime, shooter.leg[1].toe);
    const aimSpot = beachSpot.clone().add(new Vector3(0, 0.06, -side * 0.05));
    const kickDirection = aimSpot.clone().sub(toe).setY(0).normalize();
    const ballStart = toe
      .clone()
      .addScaledVector(kickDirection, BALL_RADIUS * 0.85)
      .setY(BALL_RADIUS);
    const ballDirection = aimSpot.clone().sub(ballStart).normalize();
    const hit = (() => {
      const p = ballStart.clone();
      for (let k = 0; k < 4000 && p.distanceTo(beachSpot) > BALL_RADIUS + beachRadius + 0.002; k++) {
        p.addScaledVector(
          ballDirection,
          Math.max(0.001, (p.distanceTo(beachSpot) - BALL_RADIUS - beachRadius) * 0.7),
        );
      }
      return p;
    })();
    const goalTime = contactTime + 0.42;
    const ball = at => {
      if (at <= kickTime) {
        return ballStart.clone();
      }
      if (at <= contactTime) {
        return ballStart.clone().lerp(hit, (at - kickTime) / (contactTime - kickTime));
      }
      const k = (at - contactTime) / (goalTime - contactTime);
      if (k < 1) {
        return new Vector3(
          lerp(hit.x, netSpot.x, k),
          lerp(hit.y, netSpot.y, k) + k * (1 - k) * 1.1,
          lerp(hit.z, netSpot.z, k),
        );
      }
      const d = at - goalTime;
      return new Vector3(netSpot.x - 0.3 * d, bounceHeight(netSpot.y, 0, d), netSpot.z);
    };
    const beach = at => {
      const w = beachSpot
        .clone()
        .add(
          new Vector3(-0.5 * Math.max(0, contactTime - at), 0.0, side * 0.35 * Math.max(0, contactTime - at)),
        );
      if (at <= contactTime) {
        return w;
      }
      const d = at - contactTime;
      const e = 0.9 * (1 - Math.exp(-d / 0.9));
      return new Vector3(
        beachSpot.x + 2.6 * e,
        beachRadius + Math.max(0, 2.6 * d - 3.4 * d * d),
        beachSpot.z - side * 2.9 * e,
      );
    };
    const goalie = new Player(
      keeperKit(defenders, attackers, KEEPER_KITS[options.gk ?? 1]),
      1,
      beatenDive(GOAL_LINE - 1.1, -side * 0.1, -side, contactTime + 0.02, 1.25),
      options.look ?? 5,
    );
    const defender1 = new Player(defenders, 5, mover(45.2, -side * 2.6, 1.4, side * 0.3, 0.3), 1);
    const defender2 = new Player(defenders, 3, mover(43.8, side * 3.8, 1.3, -side * 0.2, 0.6), 6);
    const defender3 = new Player(defenders, 6, mover(41.4, -side * 5.6, 1.5, side * 0.3, 0.1), 0);
    const forward = new Player(attackers, 9, mover(44.2, side * 1.7, 1.8, side * 0.1, 0.4), 2);
    return {
      type: 'beach',
      s: side,
      z: beachSpot.z,
      T: duration,
      key: contactTime,
      cheer: goalTime,
      star: [goalie, contactTime + 0.4],
      men: [shooter, goalie, defender1, defender2, forward, defender3],
      ball,
      beach,
      br: beachRadius,
      focus: [47, 0, 0],
      turf: [beachSpot.x, beachSpot.z],
      cameras: [
        camera('Main gantry', [35, 13, 34], [47.6, 1, 0], 12, 0.1),
        camera('Behind goal', [GOAL_LINE + 7, 4.6, side * 1.4], [beachSpot.x, 0.6, beachSpot.z], 14),
        camera('Six yard box', [GOAL_LINE - 3.4, 1.1, side * 8.5], [beachSpot.x, 0.4, beachSpot.z], 14),
      ],
      reviewCamera: camera(
        'The other ball',
        [beachSpot.x - 1.0, 0.75, beachSpot.z + side * 2.5],
        [beachSpot.x - 0.12, 0.24, beachSpot.z],
        27,
      ),
    };
  },
};

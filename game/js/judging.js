// Made-up calls, and the judge. No answer is written down for a made-up call: it is measured from the scene.

// one call for a made-up match: what kind, how close, and which way it goes all come from the seed
const MATCH_CALLS = {
  line: {
    ask: LINE_QUESTION,
    said: [
      'The referee is pointing at his ear.',
      'The scorer has already done the knee slide.',
      'Both benches are on the pitch.',
    ],
  },
  bar: {
    ask: LINE_QUESTION,
    said: ['Off the bar and down. Play has gone on.', 'The crossbar is still wobbling.'],
  },
  hook: {
    ask: LINE_QUESTION,
    said: ['Hooked off the line. Or was it?', 'The defender is doing the “no” finger.'],
  },
  cutback: {
    ask: 'Did the ball go out before the cross?',
    said: ['Goal given. The full back is holding both arms up.', 'The flag stayed down. The ground did not.'],
    opts: [
      ['in', 'Stayed in', 1],
      ['out', 'Went out'],
    ],
  },
  offside: {
    ask: 'Was the runner offside at the pass?',
    said: [
      'He has scored. The line wants a look.',
      'The whole back four has one arm up.',
      'Flag down, ball in the net, chaos.',
    ],
    opts: [
      ['on', 'Onside', 1],
      ['off', 'Offside'],
    ],
  },
  block: {
    ask: 'Did it hit the arm?',
    said: ['Eleven people are pointing at their own elbows.', 'Play was waved on.'],
    opts: [
      ['arm', 'Hit the arm'],
      ['clean', 'Missed the arm'],
    ],
  },
  tackle: {
    ask: 'Did the tackler get the ball?',
    said: [
      'He went down like a deckchair.',
      'The tackler is miming a ball with both hands.',
      'The bench is asking for a card, a penalty and an apology.',
    ],
    opts: [
      ['fair', 'Got the ball'],
      ['pen', 'Missed the ball'],
    ],
  },
  edge: {
    ask: 'Was the foul inside the box?',
    said: [
      'Penalty given. The defenders have formed a committee.',
      'Someone is on his knees, inspecting the paint.',
      'The referee pointed, then looked at where he was pointing.',
    ],
    opts: [
      ['pen', 'Inside the box'],
      ['free', 'Outside the box'],
    ],
  },
};

function inventCall(kind, random, attackers, defenders) {
  const margin = (low, high) => ((random() < 0.5 ? 1 : -1) * (low + random() * (high - low))) / 100;
  const look = () => (random() * 8) | 0;
  const options = {
    line: () => ({}),
    bar: () => ({ m: random() < 0.5 ? -(3 + random() * 4.5) / 100 : (3 + random() * 17) / 100 }),
    hook: () => ({ m: margin(2, 12) }),
    cutback: () => ({ m: margin(1.5, 8) }),
    block: () => ({
      clean: random() < 0.5,
      rab: 38 + random() * 18,
      bend: 36 + random() * 24,
      k: 0.62 + random() * 0.16,
    }),
    edge: () => {
      const first = look();
      return {
        m: margin(5, 30),
        s: random() < 0.5 ? 1 : -1,
        ph: random(),
        z: 3 + random() * 4,
        num: pickFrom(random, [7, 9, 10, 11]),
        looks: [first, (first + 1 + ((random() * 7) | 0)) % 8],
      };
    },
    tackle: () => {
      const first = look();
      return {
        fair: random() < 0.5,
        keeper: random() < 0.35,
        gk: (random() * 4) | 0,
        s: random() < 0.5 ? 1 : -1,
        ph: random(),
        x: 40.5 + random() * 3,
        z: 1 + random() * 3,
        gap: 0.5 + random() * 0.4,
        num: pickFrom(random, [7, 9, 10, 11]),
        looks: [first, (first + 1 + ((random() * 7) | 0)) % 8],
      };
    },
    offside: () => {
      const first = look();
      return {
        s: random() < 0.5 ? 1 : -1,
        m: margin(4, 34),
        ph: random(),
        looks: [first, (first + 1 + ((random() * 7) | 0)) % 8],
        num: pickFrom(random, [7, 9, 10, 11]),
        v: 4.4 + random() * 0.9,
        kick: pickFrom(random, ['kickA', 'kickB', 'kickC']),
        sleeper: random() < 0.4,
        start: margin(130, 260),
      };
    },
  }[kind]();
  const wording = MATCH_CALLS[kind];
  const call = INCIDENTS[kind]({ r: random, A: attackers, B: defenders, o: options });
  return Object.assign(call, {
    kind,
    ask: wording.ask,
    said: pickFrom(random, wording.said),
    opts: wording.opts || LINE_ANSWERS,
    ans: measure(call).ans,
  });
}

// the only judge: what actually happened in the scene, frame by frame
function measure(call) {
  if (call.type === 'offside') {
    const secondLastDefender = call.against
      .map(defender => defender.reach(call.key))
      .sort((a, b) => b - a)[1];
    const attacker = call.runner.reach(call.key);
    return {
      line: secondLastDefender,
      over: attacker - secondLastDefender,
      frame: Math.round(call.key * FPS),
      ans: attacker > secondLastDefender ? 'off' : 'on',
    };
  }
  if (call.type === 'doubt') {
    return { gap: call.arm(), frame: Math.round(call.key * FPS), ans: 'stand' };
  }
  if (call.type === 'beach') {
    const distance = call.ball(call.key).distanceTo(call.beach(call.key)) - BALL_RADIUS - call.br;
    return {
      gap: distance,
      spot: call.beach(call.key),
      frame: Math.round(call.key * FPS),
      ans: distance < 0.01 ? 'no' : 'goal',
    };
  }
  if (call.type === 'edge') {
    const nearest = call.who.near(call.key, call.shin);
    return {
      over: nearest.p.x - BOX_EDGE,
      spot: nearest.p,
      frame: Math.round(call.key * FPS),
      ans: nearest.p.x >= BOX_EDGE ? 'pen' : 'free',
    };
  }

  // a dive: the smallest daylight between the two men, right up to the fall
  if (call.type === 'dive') {
    const gap = narrowestGap(call.who, call.hit, call.shin, call.key);
    return { gap: gap.d, spot: gap.p, frame: Math.round(call.key * FPS), ans: gap.d > 0.02 ? 'dive' : 'pen' };
  }
  if (call.type === 'tackle') {
    const gap = call.who.near(call.key, call.ball(call.key));
    const manContact = call.who.near(call.key, call.shin);
    return {
      gap: gap.d - BALL_RADIUS,
      man: manContact.d,
      spot: gap.d - BALL_RADIUS < 0.03 ? call.ball(call.key) : call.shin.clone(),
      frame: Math.round(call.key * FPS),
      ans: gap.d - BALL_RADIUS < 0.03 ? 'fair' : 'pen',
    };
  }
  if (call.type === 'hand') {
    const nearest = call.who.near(call.key, call.ball(call.key), 0.4);
    return {
      gap: nearest.d - BALL_RADIUS,
      spot: nearest.p,
      part: nearest,
      frame: Math.round(call.key * FPS),
      ans: nearest.arm ? 'arm' : 'clean',
    };
  }
  let deepest = -9;
  let deepestFrame = 0;
  for (let frame = 0; frame <= Math.round((call.type === 'out' ? call.key + 0.3 : call.T) * FPS); frame++) {
    const ballX = call.ball(frame / FPS).x;
    if (ballX > deepest) {
      deepest = ballX;
      deepestFrame = frame;
    }
  }
  const fullyOver = deepest - BALL_RADIUS > GOAL_LINE;
  return {
    over: deepest - BALL_RADIUS - GOAL_LINE,
    frame: deepestFrame,
    ans: call.type === 'out' ? (fullyOver ? 'out' : 'in') : fullyOver ? 'goal' : 'no',
  };
}

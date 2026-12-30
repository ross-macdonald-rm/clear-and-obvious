// The game: what is being played, which calls are dealt and the lines said after each one.

let renderer;

try {
  renderer = new THREE.WebGLRenderer({
    canvas: $('gl'),
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
  });
} catch {}

const showError = message => {
  $('oops').hidden = false;
  $('oops').textContent = message;
};

const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

// what is said after a made-up call, by the true answer and whether you got it right
const VERDICT_LINES = {
  goal: {
    ok: [
      'All of it, over all of it. The keeper will say otherwise for years.',
      'Over. The keeper has asked for a second opinion, then a third.',
      'It was in. Even the away end has gone quiet, which is evidence in itself.',
      'Clearly in, now that you have cleared it up.',
    ],
    no: [
      'It was over. Eleven people would like a word, in turn.',
      'That was a goal. The scoreboard man had already pressed the button.',
      'It was in. The scorer has sat down and may not get up.',
    ],
  },
  no: {
    ok: [
      'Not all of it. The rule is dull, but it is the rule.',
      'Still touching the line. The keeper is now unbearable.',
      'Not over. The scorer is lying down until further notice.',
      'Kept out. Someone in row F has demanded a protractor.',
    ],
    no: [
      'Some of it never crossed. The keeper would like a written apology.',
      'Not over. The home bench is asking what the screens are for.',
      'It never fully crossed. History will be polite about this. The keeper will not.',
    ],
  },
  inbox: {
    ok: [
      'Inside, or on the line, which is the same thing. Penalty.',
      'In the box. The paint counts, and you knew that.',
    ],
    no: [
      'It was in the box. The line belongs to the box.',
      'Inside. That is a penalty, and the spot was right there.',
    ],
  },
  free: {
    ok: ['Outside. He just fell a long way.', 'Free-kick. The paint has the final word.'],
    no: [
      'Outside the box. Falling into it does not count.',
      'That was a free-kick. The wall was already forming.',
    ],
  },
  pen: {
    ok: [
      'No ball there. The tackler is still miming a ball.',
      'Foul. The shin guard has been retired with honours.',
    ],
    no: [
      'He got the man and only the man. The physio has some questions.',
      'No ball there at all. The ball was elsewhere, minding its own business.',
    ],
  },
  fair: {
    ok: ['Ball first. Get up, please.', 'Clean as a whistle, which is why nobody blew one.'],
    no: [
      'He got the ball. You have rewarded some very average acting.',
      'Ball first. That was the best tackle he will ever make, and you took it away.',
    ],
  },
  on: {
    ok: [
      'Onside. The back four can put their arms down now.',
      'Onside. The striker has always believed in you.',
    ],
    no: ['He was on. That is a good goal in the bin.', 'Onside. The striker has asked for a recount.'],
  },
  off: {
    ok: ['Offside. Harsh, tiny and correct.', 'Off. The flag was right, and will mention it all week.'],
    no: [
      'He was off. The back four had their arms up for a reason.',
      'Offside. That one is going to follow you around.',
    ],
  },
  in: {
    ok: ['Still in. The curve of the ball saved it.', 'In, by the thickness of the paint.'],
    no: [
      'It never went out. From above, there was still ball over the line.',
      'It stayed in. The winger ran all that way for you.',
    ],
  },
  out: {
    ok: ['Out. All of it, over all of it.', 'Gone. The full back had his arms up for once with cause.'],
    no: [
      'It was out. The full back told you with both arms.',
      'That had left the pitch. You let it back in.',
    ],
  },
  arm: {
    ok: ['Arm. No argument, although there will be several.', 'Arm, and out like a coat hanger.'],
    no: ['It hit the arm. The arm knows it.', 'Arm. Everyone in the lower tier heard it.'],
  },
  clean: {
    ok: ['Shoulder. As you were.', 'All shoulder. Play on.'],
    no: [
      'That was shoulder. You have punished a man for having one.',
      'Shoulder. The arm was nearby, but had an alibi.',
    ],
  },
};

let realIndex = -1;
let tour = { you: 0, them: 0, log: [], hand: [] };
let offsideLineX = 0;
let callSeed, incident;
let time = 0;
let phase = 'load';
let cameraIndex = 0;
let views;
let playing = 0;
let thinkingTime = 0;
let lastTick = 0;
let crowdMood = 0;
let turningPage = 0;
let hintsLearnt = { wind: 0, line: 0 };
let reveal = null;
let teams, score, truth;
let lightMode = 'night';

const currentCamera = () => (cameraIndex < 3 ? incident.cameras[cameraIndex] : incident.reviewCamera);

// a real one always looks the same, whichever game it turns up in
function stageRealCall(index, kits) {
  const details = REAL_CALLS[index];
  const number = details.k;
  const [attackers, defenders] = kits || castOf(details.id);
  const call = INCIDENTS[details.build]({
    r: seededRandom(details.seed),
    A: attackers,
    B: defenders,
    want: details.want,
    o: details.o || {},
  });
  return Object.assign(call, {
    real: details,
    A: attackers,
    B: defenders,
    light: details.light,
    ans: details.ans,
    min: details.min ?? [27, 63, 71][number % 3],
    sec: (details.seed * 17) % 60,
    sc: details.sc.slice(),
    home: true,
    opts: details.opts,
  });
}

// each game deals a fresh hand from the pool: the calls you have gone longest without come first, in a mix of kinds
const CALLS_PER_GAME = 5;

const CALL_FAMILY = {
  line: 'line',
  bar: 'line',
  hook: 'line',
  carry: 'line',
  offside: 'off',
  block: 'hand',
  shoulder: 'hand',
  control: 'hand',
  cutback: 'out',
  tackle: 'tackle',
  edge: 'edge',
  beach: 'odd',
};

let seenCalls = [];

try {
  seenCalls = JSON.parse(localStorage.getItem('varroom.seen') || '[]');
} catch {}

if (!Array.isArray(seenCalls)) {
  seenCalls = [];
}

const markSeen = id => {
  seenCalls = seenCalls.filter(other => other !== id);
  seenCalls.push(id);
  try {
    localStorage.setItem('varroom.seen', JSON.stringify(seenCalls));
  } catch {}
};

function dealCalls(first = -1) {
  const family = index => CALL_FAMILY[REAL_CALLS[index].build];
  const dealt = first >= 0 ? [first] : [];
  const pool = REAL_CALLS.map((details, index) => ({
    n: index,
    at: seenCalls.indexOf(details.id),
    r: Math.random(),
  }))
    .filter(option => option.n !== first)
    .sort((a, b) => (a.at < 0 ? -1 : a.at) - (b.at < 0 ? -1 : b.at) || a.r - b.r);
  for (const [mostOfAKind, allowSeen] of [
    [2, 0],
    [3, 0],
    [2, 1],
    [9, 1],
  ]) {
    for (const option of pool) {
      if (
        dealt.length < CALLS_PER_GAME &&
        !dealt.includes(option.n) &&
        (allowSeen || option.at < 0) &&
        dealt.filter(index => family(index) === family(option.n)).length < mostOfAKind
      ) {
        dealt.push(option.n);
      }
    }
  }

  // shuffle, keeping two of a kind apart where possible, and not opening on the last thing seen
  let best = dealt;
  let fewestRepeats = 9;
  for (let i = 0; i < 60 && fewestRepeats; i++) {
    const a = dealt.slice(first >= 0 ? 1 : 0);
    for (let i = a.length - 1; i > 0; i--) {
      const swap = (Math.random() * (i + 1)) | 0;
      [a[i], a[swap]] = [a[swap], a[i]];
    }
    if (first >= 0) {
      a.unshift(first);
    }
    let repeats = 0;
    for (let i = 1; i < a.length; i++) {
      repeats += family(a[i]) === family(a[i - 1]);
    }
    if (repeats < fewestRepeats) {
      fewestRepeats = repeats;
      best = a;
    }
  }
  return best;
}

// a made-up match: the same two teams all afternoon, five calls, one of each kind
const CALLS_PER_MATCH = 5;
let match = null;

function makeMatch(number) {
  const random = seededRandom(number);
  const first = CLUBS[pickFrom(random, CLUB_CODES)];
  const secondCode = pickFrom(
    random,
    CLUB_CODES.filter(code => CLUBS[code] !== first),
  );
  const swap = random() < 0.5;
  const [home, away] = swap ? chooseKits(CLUBS[secondCode], first) : chooseKits(first, CLUBS[secondCode]);
  const kinds = [
    'line',
    'offside',
    'block',
    pickFrom(random, ['bar', 'hook']),
    pickFrom(random, ['cutback', 'tackle', 'edge']),
  ];
  for (let i = 4; i > 0; i--) {
    const j = (random() * (i + 1)) | 0;
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return {
    seed: number,
    i: 0,
    sc: [0, 0],
    home,
    away,
    light: pickFrom(random, ['night', 'night', 'dusk', 'day']),
    kinds: kinds,
    min: [4, 24, 49, 66, 88].map(minute => minute + ((random() * 15) | 0) - 3),
  };
}

function stageMatchCall(fixture, index = fixture.i) {
  const random = seededRandom(fixture.seed * 37 + index * 101 + 9);
  const homeAttacking = random() < 0.5;
  const attackers = homeAttacking ? fixture.home : fixture.away;
  const defenders = homeAttacking ? fixture.away : fixture.home;
  return Object.assign(inventCall(fixture.kinds[index], random, attackers, defenders), {
    A: attackers,
    B: defenders,
    home: homeAttacking,
    light: fixture.light,
    min: fixture.min[index],
    sec: (random() * 60) | 0,
    sc: fixture.sc.slice(),
  });
}

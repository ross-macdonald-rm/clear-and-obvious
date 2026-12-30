// The back page of the Daily Groan, drawn on a canvas from how the game went.

// The back page. Drawn on a canvas so it can be kept as one picture. The paper, its writers and its adverts are invented.
const PAGE_WIDTH = 1080;
const PAGE_HEIGHT = 1440;

const SPLASH_HEADLINES = {
  // what the paper shouts when one bad call decides the story
  goal: ['GOAL? WHAT GOAL?', 'LINE OF SHAME'],
  no: ['GHOST GOAL!', 'OVER THE TOP'],
  on: ['RED FLAG!', 'ON YOUR HEAD'],
  off: ['OFF THE SCALE', 'WELL OFF!'],
  in: ['IN A SPIN', 'IN DENIAL'],
  out: ['OUT OF ORDER', 'OUT TO LUNCH'],
  arm: ['ARMAGEDDON', 'UP IN ARMS'],
  stand: ['BURDEN OF PROOF', 'PROVE IT!'],
  clean: ['COLD SHOULDER', 'SHOULDER THE BLAME'],
  pen: ['SHIN-DIG!', 'LEG IT!'],
  fair: ['DIVE TALKING', 'FALL GUY'],
  free: ['BOXING CLEVER', 'OUT OF THE BOX'],
  dive: ['SWAN FAKE', 'FALL GUY'],
  beach: ['HAVING A BALL', 'LIFE’S A BEACH'],
};

const MISTAKES = {
  goal: 'A goal was waved away',
  no: 'A goal was given for a ball that never crossed',
  on: 'An onside runner was flagged',
  off: 'An offside runner was let go',
  in: 'A ball that stayed in was called out',
  out: 'A ball that went out was waved through',
  arm: 'A handball was missed',
  stand: 'A goal was struck off without clear proof',
  clean: 'A shoulder was punished as an arm',
  pen: 'A clear penalty was waved away',
  fair: 'A fair tackle was punished',
  free: 'A free-kick was given as a penalty',
  dive: 'A dive was rewarded',
  beach: 'A goal was given off a beach ball',
};

const capitalise = text => text[0].toUpperCase() + text.slice(1);

const ordinal = number =>
  `${number}${number % 10 === 1 && number !== 11 ? 'st' : number % 10 === 2 && number !== 12 ? 'nd' : number % 10 === 3 && number !== 13 ? 'rd' : 'th'}`;

// words first: everything printed is true of the calls just made
function writeStory() {
  const total = tour.log.length;
  const right = tour.you;
  const mistakes = tour.log.filter(l => !l[1]).map(l => l[0]);
  const answerTo = call =>
    realIndex >= 0
      ? REAL_CALLS[call].build === 'beach'
        ? 'beach'
        : REAL_CALLS[call].ans
      : stageMatchCall(match, call).ans;
  const random = seededRandom(
    total * 7 +
      right * 13 +
      (match ? match.seed : tour.hand.reduce((a, b) => a * 3 + b, 1)) +
      mistakes.join('').length * 3 +
      (mistakes[0] || 0),
  );
  const lastMistake = mistakes.length ? mistakes[mistakes.length - 1] : -1;
  const featured = lastMistake >= 0 ? lastMistake : tour.log[total - 1][0];
  const finalAnswer = answerTo(featured);
  const head = !mistakes.length
    ? pickFrom(random, ['VAR-VELLOUS!', 'EYE EYE!'])
    : right * 2 < total
      ? pickFrom(random, ['VAR-CICAL!', 'ABSOLUTE SCREENS'])
      : pickFrom(random, SPLASH_HEADLINES[finalAnswer]);
  let strap, body;
  if (match) {
    const goals = match.sc;
    const homeName = match.home.name;
    const a = match.away.name;
    strap = `${homeName} ${goals[0]} ${a} ${goals[1]}`;
    body = [
      `${right === total ? `All ${numberWord(total)} calls right` : `${capitalise(numberWord(right))} of ${numberWord(total)} calls right`} at ${homeName}, and ${mistakes.length ? 'nobody has gone home happy' : 'not one pie was thrown'}.`,
      mistakes.length
        ? `${MISTAKES[finalAnswer]} in the ${ordinal(match.min[featured])} minute.`
        : 'The official is said to be “fine, thanks” and has gone for a lie down.',
      mistakes.length
        ? `“I have watched it back eleven times,” said the ${stageMatchCall(match, featured).A.name} manager. “It has not helped.”`
        : '“I had a speech ready,” said one manager. “I have had to put it back in my coat.”',
    ];
  } else {
    const officials = tour.them;
    strap = `You ${right}, real officials ${officials}`;
    body = [
      `${capitalise(numberWord(right))} of ${numberWord(total)} real calls right. The officials on the day got ${numberWord(officials)}, with more cameras.`,
      mistakes.length
        ? `${MISTAKES[finalAnswer]}, and the letters page is full until March.`
        : 'Sources say the chair has been offered a chair of its own.',
      right > officials
        ? '“We would like to know who this is,” said a man in a blazer.'
        : right === officials
          ? '“Exactly as good as us,” said a man in a blazer. It was not clear if that was praise.'
          : '“It is harder than it looks,” said a man in a blazer, looking delighted.',
    ];
  }
  return {
    head,
    strap,
    body,
    shot: featured,
    mark: right + '/' + total,
    good: !mistakes.length,
    ans: finalAnswer,
  };
}

const numberWord = n =>
  ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || String(n);

// a photographer on the touchline: find a spot with a clear sight of the man who matters
function pressPhoto(width, height) {
  const [player, moment] = incident.star;
  setTime(moment);
  sharpen(player);
  const low = new Vector3(99, 99, 99);
  const high = new Vector3(-99, -99, -99);
  player.each(moment, (x, y, z) => {
    low.min(scratchVector.set(x, y, z));
    high.max(scratchVector);
  });
  const ballSpot = incident.ball(moment);
  if (ballSpot.distanceTo(low.clone().add(high).multiplyScalar(0.5)) < 1.9) {
    low.min(ballSpot);
    high.max(ballSpot);
  }
  const mid = low.clone().add(high).multiplyScalar(0.5);
  let best;
  let bestScore = -1e9;
  const nose = new Vector3(0, 0, 1).applyQuaternion(player.q[BONE.chest]);
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12;
    const d = 9;
    const p = new Vector3(mid.x + Math.sin(a) * d, 1.15, mid.z + Math.cos(a) * d);
    let s = 1.6 * (Math.sin(a) * nose.x + Math.cos(a) * nose.z);
    s -= Math.abs(Math.sin(a) * nose.x + Math.cos(a) * nose.z) > 0.97 ? 0.25 : 0;
    for (const other of incident.men) {
      if (other !== player) {
        other.pose(moment);
        const q = other.p[0];
        const u = clamp(((q.x - p.x) * (mid.x - p.x) + (q.z - p.z) * (mid.z - p.z)) / (d * d), 0, 1.6);
        const g = Math.hypot(p.x + (mid.x - p.x) * u - q.x, p.z + (mid.z - p.z) * u - q.z);
        if (u > 0 && u < 1) {
          s -= g < 0.9 ? 4 : g < 1.4 ? 0.8 : 0;
        }
      }
    }

    // through the net
    if (p.x > GOAL_LINE && mid.x < GOAL_LINE - 0.4 && Math.abs(p.z) < 4.5) {
      s -= 1.2;
    }
    const gx = (GOAL_LINE - p.x) / (mid.x - p.x);
    if (gx > 0 && gx < 1) {
      const gz = p.z + (mid.z - p.z) * gx;
      if (Math.abs(Math.abs(gz) - 3.72) < 0.5) {
        s -= 3;
      }
    }
    if (s > bestScore) {
      bestScore = s;
      best = p;
    }
  }
  const d = best.distanceTo(mid);
  const tall = Math.max(
    1.7,
    (high.y - low.y) * 1.12,
    ((Math.hypot(high.x - low.x, high.z - low.z) * height) / width) * 1.1,
  );
  const photoCamera = camera(
    '',
    best.toArray(),
    [mid.x, mid.y + tall * 0.03, mid.z],
    (2 * Math.atan((tall * 0.58) / d)) / DEGREES,
  );
  photoCamera.raw = 1;
  const pixelRatio = renderer.getPixelRatio();
  const oldWidth = screenWidth;
  const oldHeight = screenHeight;
  const oldExposure = renderer.toneMappingExposure;
  const photo = document.createElement('canvas');
  photo.width = width;
  photo.height = height;
  offsideLine.visible = contactRing.visible = false;
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  screenWidth = width;
  screenHeight = height;
  renderer.toneMappingExposure = oldExposure * 0.85;
  renderer.setRenderTarget(null);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.shadowMap.needsUpdate = true;
  copyToScreen(
    renderView(0, width, height, photoCamera),
    { left: 0, top: 0, bottom: height, width: width, height: height },
    1,
  );
  photo.getContext('2d').drawImage(renderer.domElement, 0, 0, width, height);
  renderer.toneMappingExposure = oldExposure;
  screenWidth = oldWidth;
  screenHeight = oldHeight;
  renderer.setPixelRatio(pixelRatio);
  resize();
  return photo;
}

// the rest of the story: true of any set of calls. It always runs on past the space, as they do
const FILLER_COPY = [
  'The verdict came from a small room with three screens, one wheel and a chair that slowly goes down.',
  'Replays were shown from three angles. None was the one the crowd wanted.',
  'Supporters were told to wait. They waited loudly.',
  'A spokesman said the process had worked, and asked what the process was.',
  'One fan drew so many rectangles in the air that a window fitter has been in touch.',
  'Experts agreed it was a game of inches, then argued about centimetres.',
  'The ball was unavailable for comment.',
  'There will now be a review of the review, followed by tea.',
  'A second review will check that the first review was the first one.',
  'The minutes of that meeting will be measured in seconds.',
];

function printPage(story, shootPhoto) {
  const sheet = document.createElement('canvas');
  sheet.width = PAGE_WIDTH;
  sheet.height = PAGE_HEIGHT;
  const ctx = sheet.getContext('2d');
  const HEADLINE_FONT = '"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif';
  const BODY_FONT = 'Georgia,"Times New Roman",serif';
  const RED = '#cf1420';
  const INK = '#1a1817';
  const PAPER = '#ece7da';
  const left = 36;
  const right = PAGE_WIDTH - 36;
  const inner = right - left;
  const font = (w, z, f = HEADLINE_FONT) => (ctx.font = `${w} ${z}px ${f}`);
  const wide = t => ctx.measureText(t).width;
  const fit = (t, w, max, weight = 900) => {
    font(weight, 100);
    const z = Math.min(max, (100 * w) / wide(t));
    font(weight, z);
    return z;
  };
  const text = (t, x, y, align = 'left') => {
    ctx.textAlign = align;
    ctx.fillText(t, x, y);
    ctx.textAlign = 'left';
  };
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  // the other side of the sheet, showing through
  ctx.save();
  ctx.translate(PAGE_WIDTH, 0);
  ctx.scale(-1, 1);
  ctx.globalAlpha = 0.024;
  ctx.fillStyle = '#000';
  font(900, 250);
  ctx.fillText('WEATHER', 70, 330);
  for (let c = 0; c < 4; c++) {
    for (let i = 0; i < 44; i++) {
      ctx.fillRect(left + c * 257, 430 + i * 22, i % 9 === 8 ? 120 : 235, 9);
    }
  }
  ctx.restore();

  // date line, masthead, bar code
  const now = new Date();
  const datePart = o => now.toLocaleDateString('en-GB', o);
  ctx.fillStyle = INK;
  font(700, 23);
  text(
    `${datePart({ weekday: 'long' })}, ${datePart({ month: 'long' })} ${now.getDate()}, ${now.getFullYear()}`,
    left,
    46,
  );
  text('Britain’s most disappointed newspaper', PAGE_WIDTH / 2, 46, 'center');
  text('95p', right, 46, 'right');
  ctx.fillRect(left, 55, inner, 2);
  const mastHeight = 112;
  const mastTop = 64;
  const mastWidth = inner - 188;
  ctx.fillStyle = RED;
  ctx.fillRect(left, mastTop, mastWidth, mastHeight);
  ctx.fillStyle = '#fff';
  font(900, 128);
  text('DAILY GROAN', left + 18, mastTop + mastHeight / 2 + 45);
  const nameWidth = wide('DAILY GROAN');
  fit('SPORT', mastWidth - nameWidth - 62, 128);
  ctx.fillStyle = '#ffe11a';
  text('SPORT', left + mastWidth - 18, mastTop + mastHeight / 2 + 45, 'right');
  ctx.fillStyle = '#fff';
  ctx.fillRect(right - 176, mastTop, 176, mastHeight);
  ctx.fillStyle = INK;
  {
    const r = seededRandom(338);
    let x = right - 164;
    while (x < right - 14) {
      const w = 1 + ((r() * 3) | 0);
      ctx.fillRect(x, mastTop + 8, Math.min(w, right - 12 - x), mastHeight - 34);
      x += w + 1 + ((r() * 3) | 0);
    }
    font(600, 19, '"Sofia Sans",sans-serif');
    text('0 000338 000095', right - 88, mastTop + mastHeight - 8, 'center');
  }

  // teaser
  ctx.fillStyle = '#ffe11a';
  ctx.fillRect(left, 184, inner, 42);
  ctx.fillStyle = RED;
  font(900, 32);
  text('TRANSFER LATEST', left + 14, 216);
  const teaserWidth = wide('TRANSFER LATEST ');
  ctx.fillStyle = INK;
  font(800, 32);
  text('Man seen near airport', left + 18 + teaserWidth, 216);
  font(700, 27);
  text('Pages 2 to 17', right - 14, 215, 'right');

  // work up from the foot of the page: columns, strapline, headline. the picture takes what is left
  const top = 234;
  const foot = PAGE_HEIGHT - 44;
  const columnHeight = 330;
  const strapTop = foot - columnHeight - 70;
  const lines = (z => (z < 165 && story.head.includes(' ') ? splitHeadline(story.head) : [story.head]))(
    fit(story.head, inner, 400),
  );
  const sizes = lines.map(words => fit(words, inner, lines.length > 1 ? 205 : 300));
  const headlineTop = strapTop - 16 - sizes.reduce((a, z) => a + z * 0.7 + 14, -14);
  const photoHeight = Math.round(headlineTop - 18 - top);
  halftone(ctx, shootPhoto(inner, photoHeight), left, top);
  ctx.fillStyle = INK;
  {
    const [m] = incident.star;
    const c = `${m.kit.club.men[m.num]?.full || 'The man in the middle'}, ${m.kit.club.name}`;
    font(800, 24);
    const nextSlot = 'THE MOMENT ';
    const kw = wide(nextSlot);
    font(600, 24);
    const w = kw + wide(c) + 26;
    ctx.fillStyle = PAPER;
    ctx.fillRect(left, top + photoHeight - 38, w, 38);
    ctx.fillStyle = RED;
    font(800, 24);
    text(nextSlot, left + 4, top + photoHeight - 10);
    ctx.fillStyle = INK;
    font(600, 24);
    text(c, left + 4 + kw, top + photoHeight - 10);
    ctx.save();
    ctx.translate(right - 8, top + photoHeight - 12);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#fff';
    font(600, 17);
    ctx.fillText('Picture: A. TRIPOD', 0, 0);
    ctx.restore();
  }
  let y = headlineTop;
  ctx.fillStyle = INK;
  lines.forEach((words, i) => {
    font(900, sizes[i]);
    y += sizes[i] * 0.7;
    text(words, PAGE_WIDTH / 2, y, 'center');
    y += 14;
  });

  // the score, in a flash
  ctx.save();
  ctx.translate(right - 104, top + 110);
  ctx.rotate(0.14);
  ctx.fillStyle = story.good ? '#ffe11a' : RED;
  ctx.beginPath();
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20;
    const q = i % 2 ? 84 : 94;
    ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  ctx.fill();
  ctx.fillStyle = story.good ? INK : '#fff';
  font(800, 30);
  text('YOU GOT', 0, -28, 'center');
  font(900, 90);
  text(story.mark, 0, 42, 'center');
  ctx.restore();
  ctx.fillStyle = RED;
  ctx.fillRect(left, strapTop, inner, 58);
  ctx.fillStyle = '#fff';
  const strapText = story.strap.toUpperCase();
  const z = fit(strapText, inner - 32, 54);
  text(strapText, PAGE_WIDTH / 2, strapTop + 29 + z * 0.35, 'center');

  // four narrow columns, three of them the story
  const gap = 24;
  const columnWidth = (inner - 3 * gap) / 4;
  const columnTop = strapTop + 70;
  const columnX = i => left + i * (columnWidth + gap);
  const rule = x => {
    ctx.fillStyle = '#8b857a';
    ctx.fillRect(x - gap / 2 - 0.5, columnTop + 4, 1.5, columnHeight - 4);
    ctx.fillStyle = INK;
  };
  const flow = (t, w) => {
    const out = [];
    let words = [];
    for (const q of t.split(' ')) {
      if (words.length && wide([...words, q].join(' ')) > w) {
        out.push(words);
        words = [q];
      } else {
        words.push(q);
      }
    }
    out.push(words);
    return out;
  };

  // set a line to the full measure, unless it ends a paragraph or would gape
  const setLine = (words, x, lineY, w, end) => {
    const spare = w - wide(words.join(' '));
    const n = words.length - 1;
    const sponsor = wide(' ');
    if (end || n < 2) {
      return ctx.fillText(words.join(' '), x, lineY);
    }
    let q = x;
    for (const t of words) {
      ctx.fillText(t, q, lineY);
      q += wide(t) + sponsor + spare / n;
    }
  };
  ctx.fillStyle = INK;
  font(800, 35);
  let introY = columnTop + 34;
  for (const words of flow(story.body[0], columnWidth * 2 + gap)) {
    ctx.fillText(words.join(' '), left, introY);
    introY += 36;
  }
  const bylineTop = introY - 20;
  ctx.fillRect(left, bylineTop, columnWidth * 2 + gap, 2);
  font(900, 25);
  ctx.fillStyle = RED;
  ctx.fillText('By STAN GRUMBLE', left, bylineTop + 27);
  const bylineWidth = wide('By STAN GRUMBLE ');
  ctx.fillStyle = INK;
  font(600, 25);
  ctx.fillText('Chief Moaner', left + bylineWidth, bylineTop + 27);
  ctx.fillRect(left, bylineTop + 36, columnWidth * 2 + gap, 2);
  const lineHeight = 27;
  const slots = [];
  for (let c = 0; c < 3; c++) {
    for (
      let lineY = c < 2 ? bylineTop + 64 : columnTop + 22;
      lineY <= columnTop + columnHeight - 4;
      lineY += lineHeight
    ) {
      slots.push([columnX(c), lineY]);
    }
  }
  font(400, 23, BODY_FONT);
  const random = seededRandom(story.mark.charCodeAt(0) * 31 + story.head.length * 7 + story.shot);
  const rest = FILLER_COPY.map(t => [random(), t])
    .sort((a, b) => a[0] - b[0])
    .map(a => a[1]);
  let nextSlot = 0;
  story: for (const p of [...story.body.slice(1), ...rest]) {
    const paragraphLines = flow('\u2003' + p, columnWidth);
    for (let i = 0; i < paragraphLines.length; i++) {
      if (nextSlot >= slots.length - 1) {
        break story;
      }
      setLine(paragraphLines[i], ...slots[nextSlot++], columnWidth, i === paragraphLines.length - 1);
    }
  }
  font(900, 24);
  const [endX, endY] = slots[slots.length - 1];
  ctx.fillStyle = RED;
  ctx.fillText('■ TURN TO PAGE 62', endX, endY);
  rule(columnX(2));
  rule(columnX(3));

  // the advert that pays for it: the front man's own shirt sponsor
  const advertLeft = columnX(3);
  const advertTop = columnTop + 24;
  const advertWidth = columnWidth;
  const advertHeight = columnTop + columnHeight - advertTop;
  const sponsor = (story.club.sponsor && SPONSORS[story.club.sponsor]) || SPONSORS.slowmo;
  font(600, 17);
  ctx.fillStyle = '#5d574d';
  text('ADVERTISEMENT', advertLeft + advertWidth / 2, columnTop + 17, 'center');
  ctx.fillStyle = sponsor.bg;
  ctx.fillRect(advertLeft, advertTop, advertWidth, advertHeight);
  const line = (at, z, lineY) => {
    font(700, z, '"Sofia Sans",sans-serif');
    const w = wide(at);
    if (w > advertWidth - 24) {
      font(700, (z * (advertWidth - 24)) / w, '"Sofia Sans",sans-serif');
    }
    text(at, advertLeft + advertWidth / 2, lineY, 'center');
  };
  ctx.textAlign = 'center';
  sponsorStack(
    ctx,
    sponsor === SPONSORS.slowmo ? { ...sponsor, lines: ['slow', 'motion'], size: [1, 1] } : sponsor,
    advertLeft + advertWidth / 2,
    advertTop + advertHeight * 0.4,
    advertWidth - 36,
    advertHeight * 0.42,
    sponsor.fg,
    sponsor.bg,
    true,
  );
  ctx.fillStyle = sponsor.fg;
  line('proud sponsors of', 24, advertTop + advertHeight - 54);
  line(story.club.name, 24, advertTop + advertHeight - 26);

  // printer's colour marks, in the margin
  ctx.textAlign = 'left';
  ['#1b9dd0', '#d23b84', '#f2d31c', '#1a1817'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(PAGE_WIDTH / 2 - 36 + i * 24, PAGE_HEIGHT - 20, 7, 0, 7);
    ctx.fill();
  });
  newsprint(ctx);
  return sheet;
}

// the picture as four inks, each a screen of dots at its own angle, the blue a shade out of register
function halftone(ctx, photo, x, y) {
  const width = photo.width;
  const height = photo.height;
  const c = photo.getContext('2d');
  const pixels = c.getImageData(0, 0, width, height);
  const d = pixels.data;
  const inked = new Uint8ClampedArray(d.length);
  const frequency = (Math.PI * 2) / 5.2;
  const screens = [
    [15, 0.45],
    [75, 0.45],
    [0, 0.3],
    [45, 0.5],
  ].map(([a, k]) => [Math.cos(a * DEGREES) * frequency, Math.sin(a * DEGREES) * frequency, k]);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const p = (j * width + i) * 4;
      const q = (j * width + Math.min(width - 1, i + 1)) * 4;
      const lift = v => Math.min(1, Math.pow(v / 255, 0.9) * 1.12 - 0.02);
      const R = lift(d[q]);
      const G0 = lift(d[p + 1]);
      const B0 = lift(d[p + 2]);
      const k = Math.min(1 - R, 1 - G0, 1 - B0) * 0.8;
      const ink = [1 - R - k, 1 - G0 - k, 1 - B0 - k, k];
      for (let n = 0; n < 4; n++) {
        const [a, b, m] = screens[n];
        const v = ink[n];
        const dot = Math.cos(i * a + j * b) * Math.cos(j * a - i * b);
        ink[n] = Math.max(0, Math.min(1, v + dot * m * Math.min(v, 1 - v) * 1.15));
      }
      const kk = 1 - ink[3] * 0.94;
      inked[p] = 255 * (1 - ink[0] * 0.93) * kk;
      inked[p + 1] = 255 * (1 - ink[1] * 0.9) * (1 - ink[0] * 0.12) * kk;
      inked[p + 2] = 255 * (1 - ink[2] * 0.88) * (1 - ink[1] * 0.15) * kk;
      inked[p + 3] = 255;
    }
  }
  pixels.data.set(inked);
  c.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.fillStyle = '#ece7da';
  ctx.fillRect(x, y, width, height);
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(photo, x, y);
  ctx.restore();
}

// what newsprint does to all of it: speckle, uneven ink, no true black, a fold, tired edges
function newsprint(ctx) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const q = tile.getContext('2d');
  const pixels = q.createImageData(256, 256);
  const random = seededRandom(77);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = random() < 0.012 ? 205 : 236 + random() * 19;
    pixels.data[i] = v;
    pixels.data[i + 1] = v - 1;
    pixels.data[i + 2] = v - 4;
    pixels.data[i + 3] = 255;
  }
  q.putImageData(pixels, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  const edge = ctx.createRadialGradient(
    PAGE_WIDTH / 2,
    PAGE_HEIGHT / 2,
    PAGE_HEIGHT * 0.42,
    PAGE_WIDTH / 2,
    PAGE_HEIGHT / 2,
    PAGE_HEIGHT * 0.72,
  );
  edge.addColorStop(0, '#fff');
  edge.addColorStop(1, '#dcd3bd');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  const foldY = PAGE_HEIGHT / 2;
  const fold = ctx.createLinearGradient(0, foldY - 26, 0, foldY + 18);
  fold.addColorStop(0, '#fff');
  fold.addColorStop(0.56, '#d3cec2');
  fold.addColorStop(0.6, '#f6f3ec');
  fold.addColorStop(1, '#fff');
  ctx.fillStyle = fold;
  ctx.fillRect(0, foldY - 26, PAGE_WIDTH, 44);
  ctx.globalCompositeOperation = 'lighten';
  ctx.fillStyle = '#242120';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  ctx.globalCompositeOperation = 'screen';
  const speckle = seededRandom(9);
  ctx.fillStyle = '#ffffff16';
  for (let i = 0; i < 900; i++) {
    ctx.fillRect(speckle() * PAGE_WIDTH, speckle() * PAGE_HEIGHT, 1 + speckle() * 2, 1 + speckle() * 2);
  }
  ctx.fillStyle = '#ffffff30';
  for (let x = 0; x < PAGE_WIDTH; x += 7) {
    if (speckle() < 0.6) {
      ctx.fillRect(x, foldY + speckle() * 2, 2 + speckle() * 6, 1);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

// break a headline where the two halves are most even
function splitHeadline(t) {
  const w = t.split(' ');
  if (w.length < 2 || t.length < 10) {
    return [t];
  }
  let b = 1;
  let d = 1e9;
  for (let i = 1; i < w.length; i++) {
    const q = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
    if (q < d) {
      d = q;
      b = i;
    }
  }
  return [w.slice(0, b).join(' '), w.slice(b).join(' ')];
}

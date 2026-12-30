// One call from start to finish: load it, wind through it, decide, and show the answer.

function loadIncident(call) {
  unsharpenAll();
  if (incident) {
    incident.men.forEach(player => {
      scene.remove(player.root);
      player.skeleton.dispose();
    });
  }
  incident = call;
  call.men.forEach(player => scene.add(player.root));
  Cloth.protect(call, BALL_RADIUS);
  tidyKits(call.men);
  views = [0, 1, 2, 3].map(() => ({ z: 1, x: 0.5, y: 0.5 }));
  cameraIndex = 0;
  focus.set(...call.focus);
  if (lightMode !== call.light || !scene.environment) {
    lightMode = call.light;
  }
  setLight(lightMode);
  cheerTime.v = call.cheer || call.key;
  netHitZ.v = call.z;
  offsideLineX = call.line0 || 0;
  blades.position.set(call.turf ? call.turf[0] : GOAL_LINE - 0.2, 0, call.turf ? call.turf[1] : call.z);
  truth = call.cover ? {} : measure(call);
  shuffleBoards(call.real && !call.cover ? call.real.seed : match ? match.seed + match.i : 0, [
    call.A.club.sponsor,
    call.B.club.sponsor,
  ]);
  setTime(0);
}

function setTime(seconds) {
  time = incident.cover ? seconds : clamp(seconds, 0, incident.T);
  replayTime.v = time;
  for (const player of incident.men) {
    player.pose(time);
  }
  Cloth.pose(incident.men, time);
  if ((beachBallMesh.visible = !!incident.beach)) {
    beachBallMesh.position.copy(incident.beach(time));
    beachBallMesh.rotation.set(time * 2.1, 1, -time * 3);
  }
  ballMesh.position.copy(incident.ball(time));
  ballMesh.rotation.set(
    (ballMesh.position.z / BALL_RADIUS) * 0.6,
    time * 3,
    (-ballMesh.position.x / BALL_RADIUS) * 0.6,
  );
  dirty = 1;
  staleThumbs = 7;
}

function nextCall() {
  if (realIndex >= 0) {
    const index = tour.hand[realIndex];
    if (index === undefined) {
      return showResults();
    }
    callSeed = REAL_CALLS[index].seed;
    loadIncident(stageRealCall(index));
    markSeen(REAL_CALLS[index].id);
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {}
  } else {
    if (match.i >= CALLS_PER_MATCH) {
      return showResults();
    }
    callSeed = match.seed;
    loadIncident(stageMatchCall(match));
    try {
      history.replaceState(null, '', '#m' + callSeed);
    } catch {}
  }
  const details = incident.real;
  $('ask').innerHTML = '';
  for (const [tag, text] of [
    ['b', question(incident, (details || incident).ask)],
    ['span', (details || incident).said],
  ]) {
    if (text) {
      const child = document.createElement(tag);
      child.textContent = text;
      $('ask').append(child);
    }
  }
  $('zi').hidden = $('zo').hidden = false;
  showHint();
  $('truth').hidden = true;
  $('desk').classList.remove('done');
  const [home, away] = incident.home ? [incident.A, incident.B] : [incident.B, incident.A];
  teams = [home, away];
  score = incident.sc.slice();
  $('na').textContent = home.c;
  $('nb').textContent = away.c;
  showScore();
  $('cover').hidden = $('paper').hidden = true;
  $('desk').hidden = false;
  $('verdict').hidden = true;
  $('ctrl').hidden = $('zoom').hidden = $('track').hidden = false;
  $('cams').innerHTML = incident.cameras
    .map(
      (view, index) =>
        `<button data-i="${index}" aria-pressed="${!index}"><span>${view.name}</span></button>`,
    )
    .join('');
  $('calls').innerHTML = incident.opts
    .map(
      option =>
        `<button class="call${option[1].length > 10 ? ' long' : ''}" data-o="${option[0]}">${option[1]}</button>`,
    )
    .join('');
  $('wheel').setAttribute('aria-valuemax', Math.round(incident.T * FPS));
  thinkingTime = 0;
  crowdMood = -1;
  reveal = null;
  canSmear = 0;
  playing = 0;
  const begin = () => {
    if (phase !== 'check') {
      return;
    }
    setTime(0);
    playing = 1;
    playWhistle();
  };

  // the teams are introduced once, before the first call
  if (tour.log.length) {
    phase = 'check';
    $('intro').hidden = true;
    begin();
  } else {
    showIntro(incident, begin);
  }
  updateControls();
  arrangeLayout();
  saveState();
}

const showScore = () => ($('nums').textContent = score.join(' - '));

function wipe(change) {
  const panel = $('wipe');
  if (reducedMotion) {
    change();
    return;
  }
  panel.classList.remove('on');
  void panel.offsetWidth;
  panel.classList.add('on');
  playing = 0;
  setTimeout(() => {
    change();
    updateControls();
  }, 400);
  setTimeout(() => panel.classList.remove('on'), 950);
}

function updateControls() {
  const frame = Math.round(time * FPS);
  const seconds = incident.min * 60 + incident.sec + time;
  $('min').textContent = `${(seconds / 60) | 0}:${String((seconds % 60) | 0).padStart(2, '0')}`;
  $('track').style.setProperty('--at', (time / incident.T) * 100 + '%');
  $('ribs').style.backgroundPositionX = time * FPS * 7 + 'px';
  $('wheel').setAttribute('aria-valuenow', frame);
  $('play').innerHTML = playing
    ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3l15 9-15 9z"/></svg>';
  document
    .querySelectorAll('#cams button')
    .forEach((geometry, index) => geometry.setAttribute('aria-pressed', index === cameraIndex));
}

// how to do it, on the picture, until it has been done once
function showHint() {
  const box = $('hint');
  const needsLine = incident.tool && !hintsLearnt.line;
  box.hidden = hintsLearnt.wind && !needsLine;
  box.textContent = [
    hintsLearnt.wind ? '' : 'Drag the wheel to wind the replay.',
    needsLine ? 'Drag the picture to move the line.' : '',
  ]
    .join('\n')
    .trim();
}

const markLearnt = skill => {
  if (!hintsLearnt[skill]) {
    hintsLearnt[skill] = 1;
    showHint();
  }
};

function decide(chosen) {
  if (phase !== 'check') {
    return;
  }
  phase = 'verdict';
  playing = 0;
  const correct = chosen === truth.ans;
  const details = incident.real;
  if (details) {
    if (correct) {
      tour.you++;
    }
    tour.them += details.right;
    tour.log.push([tour.hand[realIndex], correct]);
  } else {
    if (correct) {
      tour.you++;
    }
    tour.log.push([match.i, correct]);
  }
  if ((incident.opts.find(option => option[0] === chosen) || [])[2]) {
    score[teams[0] === incident.A ? 0 : 1]++;
  }
  if (match && !details) {
    match.sc = score.slice();
  }
  const jokes = details
    ? 0
    : VERDICT_LINES[incident.type === 'edge' && truth.ans === 'pen' ? 'inbox' : truth.ans][
        correct ? 'ok' : 'no'
      ];
  $('res').replaceChildren(element('span', '', ''));
  $('res').firstChild.append(
    element('span', 'bit', correct ? 'Right call.' : 'Wrong call.'),
    ' ',
    element('span', 'bit', answer()),
  );
  $('res').className = correct ? 'yes' : 'nay';
  $('vtxt').textContent = trimJoke(
    details ? (correct ? details.ok : details.no) : jokes[callSeed % jokes.length],
  );
  if (details) {
    $('tm').textContent = details.match;
    $('tw').textContent = details.when;
    $('tf').textContent = details.fact;
    $('tg').textContent = `On the day: ${details.gave}. `;
    $('ts').textContent = details.stamp || (details.right ? 'They got it right.' : 'They got it wrong.');
    $('to').textContent = details.ours + ' ';
    $('tl').href = details.src;
  }
  const total = tour.log.length;
  $('tally').textContent = details
    ? `You ${tour.you}, officials ${tour.them}`
    : `${tour.you} right out of ${total}`;
  $('next').textContent = (details ? realIndex === tour.hand.length - 1 : match.i === CALLS_PER_MATCH - 1)
    ? 'Read the back page'
    : 'Next one';
  wipe(() => {
    $('truth').hidden = !details;
    $('ctrl').hidden = $('zoom').hidden = $('track').hidden = $('hint').hidden = true;
    $('verdict').hidden = false;
    $('desk').classList.add('done');
    cameraIndex = 3;
    arrangeLayout();
    $('deck').scrollTop = 0;
    $('next').focus({ preventScroll: true });
    showScore();
    if (incident.tool) {
      offsideLineX = truth.line;
    }
    reveal = { a: incident.key - 0.34, b: incident.key };
    setTime(reveal.a);
    canSmear = 0;
    playReaction(correct);
  });
}

const saveState = () => {
  try {
    window.claude?.hot?.snapshot(() => ({ phase, real: realIndex, tour, match }));
  } catch {}
};

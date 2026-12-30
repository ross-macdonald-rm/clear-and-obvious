// The broadcast: everything the television company would add. The game itself lives in game.js and play.js.
// The game's name lives in the <title> of index.html and is read from there, so there is one place to change it.
const GAME_NAME = document.title;

const element = (tag, className, text) => {
  const child = document.createElement(tag);
  if (className) {
    child.className = className;
  }
  if (text !== undefined) {
    child.textContent = text;
  }
  return child;
};

// a review screen with a ball in the middle. Everything is drawn square and centred, then leaned over as one piece, so nothing drifts to one side
const EMBLEM_SVG =
  '<svg class="emblem" viewBox="2.500 7 59 50" aria-hidden="true"><g transform="translate(32 32) skewX(-10) translate(-32 -32)"><path fill="#e4002b" d="M7 7h50v50H7z"/><path fill="none" stroke="#fff" stroke-width="5" d="M16.500 19.500h31v25h-31z"/></g><circle cx="32" cy="32" r="6" fill="#fff"/></svg>';

function drawLogo() {
  const words = GAME_NAME.split(' ');
  const last = words.pop();
  const heading = $('logo');
  heading.innerHTML = '';
  heading.append(element('span', 'l1', words.join(' ') || ' '), element('span', 'l2', last));
  $('mark').innerHTML = EMBLEM_SVG;
  document.querySelectorAll('.wm').forEach(e => (e.innerHTML = EMBLEM_SVG));
}

/* ---------- words ---------- */
const CHECK_TITLES = {
  line: 'Possible goal',
  out: 'Ball in or out',
  offside: 'Possible offside',
  hand: 'Possible handball',
  doubt: 'Possible handball',
  tackle: 'Possible penalty',
  dive: 'Possible foul',
  edge: 'Inside or outside the box',
  beach: 'Goal under review',
};

// the question names the man it is about, with his number, and never says which side of the answer he is on
function question(call, plainQuestion) {
  const nameOf = (player, end = ',') =>
    player.num === 1
      ? `keeper ${squadMember(player).full}`
      : `${squadMember(player).full}, number\u00a0${player.num}${end}`;
  if (!call.men[0].kit.club) {
    return plainQuestion;
  }
  if (call.type === 'offside') {
    return plainQuestion.replace('the runner', nameOf(call.runner));
  }
  if (call.type === 'hand') {
    return `Did the ball hit ${nameOf(call.who)} on the arm?`;
  }
  if (call.type === 'tackle') {
    return `Did ${nameOf(call.who)} get the ball?`;
  }
  if (call.type === 'dive') {
    return `Did ${nameOf(call.who)} touch ${squadMember(call.hit).full}?`;
  }
  return plainQuestion;
}

// the whole answer in a few words, from the measured numbers
const distanceWords = metres => {
  const centimetres = Math.abs(metres) * 100;
  return centimetres < 2.95 ? `${Math.round(centimetres * 10 + 1e-4)}mm` : `${Math.round(centimetres)}cm`;
};

function answer(call = incident) {
  const result = truth.ans;
  const by = ` by ${distanceWords(truth.over ?? truth.gap ?? 0)}`;
  switch (call.type) {
    case 'line':
      return result === 'goal' ? 'Over the line' + by : 'No goal' + by;
    case 'out':
      return result === 'in' ? 'Still in,' + by : 'Out' + by;
    case 'offside':
      return (result === 'off' ? 'Offside' : 'Onside') + by;
    case 'hand':
      return result === 'arm' ? 'It hit the arm' : 'It hit the shoulder';
    case 'doubt':
      return 'No clear proof, so the goal stands';
    case 'beach':
      return 'No goal, it hit a beach ball';
    case 'dive':
      return result === 'dive' ? 'Missed him' + by : 'There was contact';
    case 'edge':
      return (result === 'pen' ? 'Inside the box' : 'Outside the box') + by;
    default:
      return result === 'pen' ? 'He missed the ball' : 'He got the ball';
  }
}

// the joke under it should not say the answer again
const ECHO =
  /^(Onside|Offside|Off|Over|Not over|In|Out|Still in|Arm|Shoulder|Foul|Free-kick|Inside|Outside|Just outside|Outside the box|No goal|Ball first|Man, not ball|He got the ball first|He was on|He was onside|He was off|It was in|It was out|It hit the arm)\. /;

// and when the same words run straight on, only the rest of the sentence is kept
const RUNON = /^(?:Onside|Offside|Off|Over|Not over|Out|Still in|Arm),? (?=by |just above )/;

const trimJoke = text =>
  text
    .replace(ECHO, '')
    .replace(RUNON, '')
    .replace(/^[a-z]/, letter => letter.toUpperCase());

/* ---------- before each call ---------- */
let introTimer = 0;

function showIntro(call, then) {
  const [home, away] = teams;
  const panel = $('intro');
  $('i1').src = crestUrl(home.c);
  $('i2').src = crestUrl(away.c);
  $('n1').textContent = home.name;
  $('n2').textContent = away.name;
  $('itype').textContent = CHECK_TITLES[call.type];
  $('iwhen').textContent = `${call.min}′   ${home.c} ${score.join('-')} ${away.c}`;
  panel.hidden = false;
  panel.classList.remove('on');
  phase = 'intro';
  clearTimeout(introTimer);
  showIntro.then = then;

  // a slow phone is still setting the scene behind this, so the clock starts once it has drawn
  const id = (showIntro.id = (showIntro.id || 0) + 1);
  panel.style.visibility = 'hidden';
  void panel.offsetWidth;
  panel.style.visibility = '';
  panel.classList.add('on');
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (id === showIntro.id && phase === 'intro') {
        introTimer = setTimeout(endIntro, reducedMotion ? 1500 : 2200);
      }
    }),
  );
}

function endIntro() {
  if (phase !== 'intro') {
    return;
  }
  clearTimeout(introTimer);
  phase = 'check';
  wipe(() => {
    $('intro').hidden = true;
    showIntro.then();
  });
}

/* ---------- shirts under the magnifier ---------- */
// a sharper drawing for the nearest shirts, made only once the picture is still, and given back when the call is over
let sharpPlayers = [];
let magnifyTimer = 0;

const sharpen = player => {
  if (sharpPlayers.includes(player) || !player.kit.club) {
    return;
  }
  sharpPlayers.push(player);
  player.materials.shirt.map = shirtTexture(player.kit, player.num, player.B, true);
  dirty = 1;
};

const unsharpenAll = () => {
  for (const player of sharpPlayers) {
    player.materials.shirt.map = shirtTexture(player.kit, player.num, player.B);
    const key = 'k' + [player.kit.id, player.num, player.B.id, 1].join('_');
    if (kitCache[key]) {
      kitCache[key].dispose();
      delete kitCache[key];
    }
  }
  sharpPlayers = [];
};

function magnify() {
  if (
    !incident ||
    incident.cover ||
    playing ||
    reveal ||
    (phase !== 'check' && phase !== 'verdict') ||
    (views[cameraIndex].z < 1.8 && cameraIndex < 3)
  ) {
    return;
  }
  const bounds = $('main').getBoundingClientRect();
  aimCamera(currentCamera(), bounds.width, bounds.height, views[cameraIndex]);
  const near = incident.men
    .map(player => {
      const chest = player.p[BONE.chest].clone();
      const distance = chest.distanceTo(viewCamera.position);
      const onScreen = chest.project(viewCamera);
      return {
        m: player,
        d: Math.hypot(onScreen.x, onScreen.y),
        tall: (0.7 * viewCamera.projectionMatrix.elements[5] * bounds.height) / 2 / distance,
      };
    })
    .filter(candidate => candidate.d < 1.5 && candidate.tall > 130)
    .sort((a, b) => a.d - b.d);
  for (const candidate of near) {
    if (sharpPlayers.length < (quality > 1 ? 2 : 4)) {
      sharpen(candidate.m);
    }
  }
}

const lookCloser = () => {
  clearTimeout(magnifyTimer);
  magnifyTimer = setTimeout(magnify, 220);
};

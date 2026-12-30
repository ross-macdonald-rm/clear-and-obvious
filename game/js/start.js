// Starting a game, the keyboard, the layout, and loading everything.

const startReal = first => {
  realIndex = 0;
  match = null;
  tour = { you: 0, them: 0, log: [], hand: dealCalls(first) };
  nextCall();
};

const startMatch = number => {
  realIndex = -1;
  match = makeMatch(number || 1 + ((Math.random() * 1e6) | 0));
  tour = { you: 0, them: 0, log: [], hand: [] };
  nextCall();
};

$('rand').onclick = () => {
  startAudio();
  startMatch();
};

$('pmatch').onclick = () => startMatch();
$('preal').onclick = () => startReal();
const seedFromHash = () => +(/^#m(\d+)$/.exec(location.hash) || [])[1] || undefined;

$('start').onclick = () => {
  startAudio();
  const matchSeed = seedFromHash();
  const callIndex = REAL_CALLS.findIndex(call => '#' + call.id === location.hash);
  if (matchSeed) {
    startMatch(matchSeed);
  } else {
    startReal(callIndex);
  }
};

$('mute').onclick = () => {
  muted = !muted;
  try {
    localStorage.setItem('varroom.mute', muted ? '1' : '0');
  } catch {}
  startAudio();
  setCrowdMood(Math.max(0, crowdMood));
  updateMuteButton();
};

$('intro').onclick = endIntro;

addEventListener('keydown', event => {
  if (
    phase === 'intro' &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    event.key !== 'Tab' &&
    event.key !== 'Shift'
  ) {
    event.preventDefault();
    return endIntro();
  }
  if (phase !== 'check' || event.ctrlKey || event.metaKey) {
    return;
  }
  const key = event.key;
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    event.preventDefault();
    stepFrames((key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 5 : 1));
  } else if (key === ' ' && !event.target.closest('button')) {
    event.preventDefault();
    togglePlay();
  } else if ('123'.includes(key)) {
    pickCamera(key - 1);
  }
});

// in a wide window the cameras stack beside the picture when there is room, and sit in a row when there is less
function arrangeLayout() {
  const desk = $('desk');
  if (desk.hidden) {
    return;
  }
  desk.dataset.cams =
    matchMedia('(min-aspect-ratio:11/10)').matches && $('main').offsetHeight - $('ctrl').offsetHeight >= 280
      ? 'stack'
      : 'row';
  dirty = 1;
  staleThumbs = 7;
}

addEventListener('resize', () => {
  if (incident) {
    frameCover();
    resize();
    arrangeLayout();
  }
});

new ResizeObserver(() => {
  dirty = 1;
  staleThumbs = 7;
}).observe($('main'));

$('gl').addEventListener('webglcontextlost', e => e.preventDefault());

$('gl').addEventListener('webglcontextrestored', () => {
  dirty = 1;
  staleThumbs = 7;
});

/* ---------- start ---------- */
async function download(url, bytes, onProgress) {
  const response = await fetch(url);
  if (!response.ok) {
    throw Error(url + ' ' + response.status);
  }
  if (!response.body) {
    return response.blob();
  }
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    chunks.push(value);
    received += value.length;
    onProgress(Math.min(1, received / bytes));
  }
  return new Blob(chunks);
}

async function start(saved) {
  updateMuteButton();
  drawLogo();
  if (!renderer) {
    return showError(
      'The replays need 3D graphics, and this browser has them turned off. Try an up-to-date Chrome or Safari.',
    );
  }
  try {
    const showProgress = k => {
      $('load').style.transform = `scaleX(${k})`;
      $('ltxt').textContent = `Loading the players, ${Math.round(k * 100)}%`;
    };
    const [peopleBlob, grassBlob, fansBlob, clothData] = await Promise.all([
      download('people.json', 5396933, showProgress),
      download('grass.jpg', 3e5, () => {}),
      download('crowd.webp', 9e4, () => {}),
      download('cloth.json', 2869881, () => {})
        .then(blob => blob.text())
        .then(JSON.parse)
        .catch(() => null),
      fontsReady(),
    ]);
    const [grass, fans] = await Promise.all(
      [grassBlob, fansBlob].map(
        blob =>
          new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = URL.createObjectURL(blob);
          }),
      ),
    );
    renderer.debug.checkShaderErrors = false;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.outputEncoding = THREE.LinearEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    postMaterial.toneMapped = false;

    // shirts that move like cloth; without them the plain ones are worn
    await loadPeople(JSON.parse(await peopleBlob.text()));
    buildStadium(grass, fans);
    buildProps();
    if (clothData) {
      await Cloth.load(clothData, { ren: renderer, BODY: BODIES, BI: BONE });
    }
    goHome();
    $('start').disabled = $('rand').disabled = false;
    $('load').remove();
    $('cover').classList.add('ready');
    $('ltxt').textContent = seedFromHash() ? 'Take the chair' : 'Play real calls';
    requestAnimationFrame(tick);
    setTimeout(() => {
      const stillPicture = $('still');
      stillPicture.classList.add('done');
      setTimeout(() => stillPicture.remove(), 600);
    }, 120);
    if (saved && (saved.phase === 'check' || saved.phase === 'intro')) {
      if ((saved.real >= 0 && saved.tour?.hand) || saved.match) {
        realIndex = saved.real;
        match = saved.match;
        tour = saved.tour || tour;
        nextCall();
      }
    }
  } catch (error) {
    console.error(error);
    showError('The replay could not load. Check your connection and reload the page.');
  }
}

const hotReload = window.claude?.hot;

if (hotReload?.ready) {
  hotReload.ready(start);
} else {
  start(hotReload?.data || {});
}

document.fonts?.ready.then(() => {
  dirty = 1;
  arrangeLayout();
});

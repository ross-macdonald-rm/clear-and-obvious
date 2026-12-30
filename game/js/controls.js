// Hands on: the wheel, the timeline, zooming, dragging the offside line and the buttons.

const stepFrames = count => {
  if (phase !== 'check') {
    return;
  }
  playing = 0;
  markLearnt('wind');
  const before = Math.round(time * FPS);
  setTime(clamp(before + count, 0, Math.round(incident.T * FPS)) / FPS);
  canSmear = 0;
  if (Math.round(time * FPS) !== before) {
    playClick();
  }
  updateControls();
  lookCloser();
};

const pickCamera = index => {
  cameraIndex = index;
  dirty = 1;
  canSmear = 0;
  updateControls();
  lookCloser();
};

{
  const wheel = $('wheel');
  let lastX = null;
  let travelled = 0;
  wheel.addEventListener('pointerdown', event => {
    lastX = event.clientX;
    travelled = 0;
    playing = 0;
    wheel.setPointerCapture(event.pointerId);
    if (phase === 'check') {
      setTime(snapToFrame(time));
      updateControls();
    }
  });
  wheel.addEventListener('pointermove', event => {
    if (lastX === null) {
      return;
    }
    travelled += event.clientX - lastX;
    lastX = event.clientX;
    const frames = Math.trunc(travelled / 7);
    if (frames) {
      travelled -= frames * 7;
      stepFrames(frames);
    }
  });
  for (const type of ['pointerup', 'pointercancel']) {
    wheel.addEventListener(type, () => (lastX = null));
  }
  wheel.addEventListener(
    'wheel',
    event => {
      event.preventDefault();
      stepFrames(Math.sign(event.deltaY || event.deltaX));
    },
    { passive: false },
  );
}

{
  const track = $('track');
  let dragging = 0;
  const moveTo = event => {
    if (phase !== 'check') {
      return;
    }
    const bounds = track.getBoundingClientRect();
    playing = 0;
    setTime(snapToFrame(clamp((event.clientX - bounds.left) / bounds.width, 0, 1) * incident.T));
    updateControls();
  };
  track.addEventListener('pointerdown', event => {
    dragging = 1;
    track.setPointerCapture(event.pointerId);
    moveTo(event);
  });
  track.addEventListener('pointermove', event => dragging && moveTo(event));
  for (const type of ['pointerup', 'pointercancel']) {
    track.addEventListener(type, () => (dragging = 0));
  }
}

const zoomBy = (factor, centreX = 0.5, centreY = 0.5) => {
  const zoom = views[cameraIndex];
  const level = clamp(zoom.z * factor, 1, 6);
  zoom.x += (centreX - 0.5) * (1 / zoom.z - 1 / level);
  zoom.y += (centreY - 0.5) * (1 / zoom.z - 1 / level);
  zoom.z = level;
  keepInFrame(zoom);
};

const keepInFrame = zoom => {
  const half = 0.5 / zoom.z;
  zoom.x = clamp(zoom.x, half, 1 - half);
  zoom.y = clamp(zoom.y, half, 1 - half);
  dirty = 1;
  lookCloser();
};

{
  const picture = $('main');
  const fingers = new Map();
  picture.addEventListener('pointerdown', event => {
    if (event.target.closest('button,#track')) {
      return;
    }
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    picture.setPointerCapture(event.pointerId);
  });
  picture.addEventListener('pointermove', event => {
    const before = fingers.get(event.pointerId);
    if (!before) {
      return;
    }
    const bounds = picture.getBoundingClientRect();
    const view = views[cameraIndex];
    const now = [event.clientX, event.clientY];
    if (fingers.size === 2) {
      const other = [...fingers].find(finger => finger[0] !== event.pointerId)[1];
      const distance = point => Math.hypot(point[0] - other[0], point[1] - other[1]);
      zoomBy(
        distance(now) / Math.max(20, distance(before)),
        ((now[0] + other[0]) / 2 - bounds.left) / bounds.width,
        ((now[1] + other[1]) / 2 - bounds.top) / bounds.height,
      );
    }
    const fingerCount = fingers.size;
    if (fingerCount === 1 && incident.tool && phase === 'check') {
      aimCamera(currentCamera(), bounds.width, bounds.height, view);
      const pitchX = point => {
        scratchVector
          .set(
            ((point[0] - bounds.left) / bounds.width) * 2 - 1,
            1 - ((point[1] - bounds.top) / bounds.height) * 2,
            0.5,
          )
          .unproject(viewCamera)
          .sub(viewCamera.position);
        const away = viewCamera.position.y / -scratchVector.y;
        return away > 0 && away < 200 ? viewCamera.position.x + scratchVector.x * away : null;
      };
      const from = pitchX(before);
      const to = pitchX(now);
      if (from !== null && to !== null) {
        offsideLineX = clamp(offsideLineX + clamp(to - from, -2, 2), 22, 50);
      }
      dirty = 1;
      staleThumbs = 7;
      fingers.set(event.pointerId, now);
      markLearnt('line');
      return;
    }
    view.x -= (now[0] - before[0]) / bounds.width / view.z / fingerCount;
    view.y -= (now[1] - before[1]) / bounds.height / view.z / fingerCount;
    keepInFrame(view);
    fingers.set(event.pointerId, now);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    picture.addEventListener(type, event => fingers.delete(event.pointerId));
  }
  picture.addEventListener(
    'wheel',
    event => {
      event.preventDefault();
      const bounds = picture.getBoundingClientRect();
      zoomBy(
        event.deltaY < 0 ? 1.15 : 1 / 1.15,
        (event.clientX - bounds.left) / bounds.width,
        (event.clientY - bounds.top) / bounds.height,
      );
    },
    { passive: false },
  );
}

$('zi').onclick = () => zoomBy(1.6);
$('zo').onclick = () => zoomBy(1 / 1.6);

$('cams').onclick = event => {
  const button = event.target.closest('button');
  if (button) {
    pickCamera(+button.dataset.i);
  }
};

$('calls').onclick = event => {
  const button = event.target.closest('button');
  if (button) {
    decide(button.dataset.o);
  }
};

const togglePlay = () => {
  if (phase !== 'check') {
    return;
  }
  if (!playing && time >= incident.T - 0.01) {
    setTime(0);
  }
  playing = !playing;
  if (!playing) {
    setTime(snapToFrame(time));
  }
  canSmear = 0;
  updateControls();
  lookCloser();
};

$('play').onclick = togglePlay;
$('back').onclick = () => stepFrames(-1);
$('fwd').onclick = () => stepFrames(1);

$('next').onclick = () => {
  if (reveal || turningPage) {
    return;
  }
  turningPage = 1;
  wipe(() => {
    turningPage = 0;
    if (realIndex >= 0) {
      realIndex++;
    } else {
      match.i++;
    }
    nextCall();
  });
};

// the title screen, at the start and again from the back page
function goHome() {
  loadIncident(stageCover());
  tailorShirt(incident.runner);
  sharpen(incident.runner);
  $('paper').hidden = $('desk').hidden = true;
  $('cover').hidden = false;
  playing = 0;
  reveal = null;
  drift = 0;
  setTime(reducedMotion ? incident.T : incident.T - COVER_TIMING.lead);
  phase = 'cover';
  frameCover();
  resize();
}

$('phome').onclick = () => {
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch {}
  $('ltxt').textContent = 'Play real calls';
  realIndex = -1;
  match = null;
  tour = { you: 0, them: 0, log: [], hand: [] };
  goHome();
  saveState();
  $('start').focus({ preventScroll: true });
};

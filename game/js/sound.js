// Sound: a real crowd that gets louder the longer you take, cheers, groans and the whistle.

// the crowd is a real one, recorded at football matches (credits in ASSETS.md). crowd.mp3 carries a little of its own start at the end, so it can go round without a join
let audioContext, crowdGain, crowdFilter, masterGain;
let clips = {};
let muted = false;

try {
  muted = localStorage.getItem('varroom.mute') === '1';
} catch {}

const CROWD_LOOP = [0.25, 36.25];

function startAudio() {
  if (audioContext) {
    return;
  }
  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioContext.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(audioContext.destination);
    crowdGain = audioContext.createGain();
    crowdGain.gain.value = 0;
    crowdFilter = audioContext.createBiquadFilter();
    crowdFilter.type = 'lowpass';
    crowdFilter.frequency.value = 3200;
    crowdFilter.connect(crowdGain).connect(masterGain);
    for (const name of ['crowd', 'cheer', 'groan']) {
      fetch(name + '.mp3')
        .then(response => {
          if (!response.ok) {
            throw 0;
          }
          return response.arrayBuffer();
        })
        .then(sound => new Promise((ok, no) => audioContext.decodeAudioData(sound, ok, no)))
        .then(sound => {
          clips[name] = sound;
          if (name !== 'crowd') {
            return;
          }
          const source = audioContext.createBufferSource();
          source.buffer = sound;
          source.loop = true;
          [source.loopStart, source.loopEnd] = CROWD_LOOP;
          source.connect(crowdFilter);
          source.start(0, CROWD_LOOP[0] + Math.random() * 35);
          setCrowdMood(Math.max(0, crowdMood));
        })
        .catch(() => {});
    }
  } catch (error) {
    audioContext = null;
  }
}

// the longer you take, the nearer and louder they get
function setCrowdMood(mood) {
  if (!audioContext) {
    return;
  }
  const now = audioContext.currentTime;
  masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.08);
  crowdGain.gain.setTargetAtTime([0.32, 0.5, 0.72, 0.95][Math.max(0, mood)], now, 0.8);
  crowdFilter.frequency.setTargetAtTime([3200, 5000, 8000, 14000][Math.max(0, mood)], now, 0.8);
}

function playReaction(correct) {
  const clip = clips[correct ? 'cheer' : 'groan'];
  if (!audioContext || !clip) {
    return;
  }
  const now = audioContext.currentTime;
  const source = audioContext.createBufferSource();
  const volume = audioContext.createGain();
  source.buffer = clip;
  volume.gain.value = 0.9;
  source.connect(volume).connect(masterGain);
  source.start(now);
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setTargetAtTime(0.2, now, 0.2);
  crowdGain.gain.setTargetAtTime(0.32, now + clip.duration - 1.5, 0.8);
  crowdFilter.frequency.setTargetAtTime(3200, now, 0.8);
}

function playWhistle() {
  if (!audioContext || muted) {
    return;
  }
  const now = audioContext.currentTime;
  const tone = audioContext.createOscillator();
  const warble = audioContext.createOscillator();
  const warbleDepth = audioContext.createGain();
  const volume = audioContext.createGain();
  tone.frequency.value = 2350;
  warble.frequency.value = 38;
  warbleDepth.gain.value = 130;
  warble.connect(warbleDepth).connect(tone.frequency);
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(0.07, now + 0.03);
  volume.gain.setValueAtTime(0.07, now + 0.28);
  volume.gain.linearRampToValueAtTime(0, now + 0.36);
  tone.connect(volume).connect(audioContext.destination);
  tone.start(now);
  warble.start(now);
  tone.stop(now + 0.4);
  warble.stop(now + 0.4);
}

function playClick() {
  if (!audioContext || muted) {
    return;
  }
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const volume = audioContext.createGain();
  oscillator.type = 'square';
  oscillator.frequency.value = 190;
  volume.gain.setValueAtTime(0.025, now);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
  oscillator.connect(volume).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.04);
}

const updateMuteButton = () => {
  $('mute').setAttribute('aria-pressed', !muted);
  $('mute').innerHTML =
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor"/>${muted ? '<path d="M16 9l6 6M22 9l-6 6"/>' : '<path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>'}</svg>`;
};

// Small helpers and values that every other file shares. Everything here is a plain script:
// index.html loads the files in order, and they share one set of names.

const $ = id => document.getElementById(id);
const DEGREES = Math.PI / 180;
const FPS = 50;
const GOAL_LINE = 52.5;
const BALL_RADIUS = 0.11;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const smoothstep = (value, from, to) => {
  const progress = clamp((value - from) / (to - from), 0, 1);
  return progress * progress * (3 - 2 * progress);
};

const lerp = (from, to, amount) => from + (to - from) * amount;

const seededRandom = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
};

const snapToFrame = t => Math.round(t * FPS) / FPS;
const Vector3 = THREE.Vector3;
const Quaternion = THREE.Quaternion;
const linearColor = c => new THREE.Color(c).convertSRGBToLinear();
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0, 70, 210);

// shared by the net, crowd and grass shaders: replay time, the moment it matters, where the ball meets the net, crowd brightness
const replayTime = { v: 0 };
const cheerTime = { v: 1 };
const netHitZ = { v: 0 };
const crowdLight = { v: 0.3 };

// set to 1 whenever the picture needs drawing again
let dirty = 1;

const canvas = (width, height, paint) => {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  paint(surface.getContext('2d'), width, height);
  return surface;
};

const canvasTexture = (source, repeat) => {
  const texture = new THREE.CanvasTexture(source);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
};

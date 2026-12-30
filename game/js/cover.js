// The opening screen: a slow-motion tackle behind the title.

// the opening screen: a sliding tackle on the East End striker, slowed right down, then held on the frame that matters while the camera drifts round it
const COVER_TIMING = { v: 0.2, lead: 0.4, at: 0.02 };

function stageCover() {
  const strikers = CLUBS.EEA.home;
  const tacklers = CLUBS.HIG.home;
  const call = INCIDENTS.tackle({
    A: strikers,
    B: tacklers,
    o: { fair: 1, behind: 1, s: 1, z: 3, x: 40, num: 9, looks: [1, 3] },
  });
  const striker = call.hit;
  const move = striker.fn;

  // his elbows a little wide and his hands low, clear of the lettering
  const wide = pose => {
    for (const [side, sign] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const outward = rotation(0, 0, sign * 15);
      const lower = rotation(42, 0, 0);
      for (const part of ['uarm', 'farm', 'hand']) {
        const offset = BONE[part + side] * 4;
        const turn = new Quaternion().fromArray(pose.q, offset);
        if (part !== 'uarm') {
          turn.premultiply(lower);
        }
        turn.premultiply(outward).toArray(pose.q, offset);
      }
    }
    return pose;
  };
  striker.fn = at => {
    const state = move(at);
    return { ...state, p: wide(state.p) };
  };
  return Object.assign(call, {
    A: strikers,
    B: tacklers,
    runner: striker,
    cover: true,
    tool: 0,
    light: 'dusk',
    T: call.key + COVER_TIMING.at,
  });
}

// the striker on the opening screen wears a closer cut: slimmer at the waist and in the sleeves, with a higher hem. Drawing only, and only there
function tailorShirt(player) {
  const body = player.B;
  const original = body.geo.shirt;
  const vertices = body.raw.shirt.f;
  const colours = original.attributes.color.array;
  const geometry = original.clone();
  const positions = original.attributes.position.array.slice();
  const arms = ['L', 'R'].map(s => {
    const a = body.joints[BONE['uarm' + s]];
    const v = body.joints[BONE['farm' + s]].clone().sub(a);
    return { a, v, L: v.lengthSq() };
  });
  let hem = 9;
  for (let i = 1; i < vertices.length; i += 3) {
    hem = Math.min(hem, vertices[i]);
  }
  for (let i = 0, k = 0; i < vertices.length; i += 3, k += 4) {
    let [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
    if (colours[k + 1] > 127) {
      const q = arms.find(q => q.a.x * x > 0);
      const s = ((x - q.a.x) * q.v.x + (y - q.a.y) * q.v.y + (z - q.a.z) * q.v.z) / q.L;
      const w = smoothstep(s, 0.2, 0.6);
      const c = [q.a.x + q.v.x * s, q.a.y + q.v.y * s, q.a.z + q.v.z * s];
      const r = 1 - COVER_FIT.sleeve * w;
      const d = s - (s - 0.2) * (1 - COVER_FIT.cuff * w);
      x = c[0] + (x - c[0]) * r - q.v.x * d * w;
      y = c[1] + (y - c[1]) * r - q.v.y * d * w;
      z = c[2] + (z - c[2]) * r - q.v.z * d * w;
    } else {
      const w = smoothstep(y, 1.44, 1.2);
      const d = smoothstep(y, 1.32, hem);
      x *= 1 - COVER_FIT.waist * w;
      z = 0.02 + (z - 0.02) * (1 - COVER_FIT.waist * w);
      y += COVER_FIT.hem * d;
    }
    positions[i] = x;
    positions[i + 1] = y;
    positions[i + 2] = z;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  for (const c of player.root.children) {
    if (c.geometry === original) {
      c.geometry = geometry;
    }
  }
}

const COVER_FIT = { waist: 0.13, hem: 0.07, sleeve: 0.13, cuff: 0.14 };

const COVER_SHOT = {
  d: 6,
  y: 0.55,
  mid: 0.98,
  az: [27, 37],
  wide: { w: 2.05, h: 2.2, x: 0.745, y: 0.52 },
  tall: { w: 2.3, h: 2.2, x: 0.5, y: 0.53 },
};

function frameCover() {
  const wide = matchMedia('(min-aspect-ratio:11/10)').matches;
  const shot = wide ? COVER_SHOT.wide : COVER_SHOT.tall;
  const freeHeight = wide
    ? innerHeight
    : Math.max(150, $('cover').querySelector('h1').getBoundingClientRect().top - 8);
  const pixelsPerMetre = Math.min(freeHeight / shot.h, (innerWidth * (wide ? 0.5 : 1)) / shot.w);
  coverCamera = camera(
    '',
    [0, 0, 0],
    [0, 0, 0],
    (Math.atan(innerHeight / pixelsPerMetre / 2 / COVER_SHOT.d) * 360) / Math.PI,
  );

  // the picture is slid across and up, like a shift lens, so the camera itself can stay down by the grass
  Object.assign(coverCamera, {
    raw: 1,
    shift: [innerWidth * (0.5 - shot.x), innerHeight / 2 - freeHeight * shot.y],
  });
  followCover();
}

function followCover() {
  if (!incident || !incident.cover) {
    return;
  }
  const striker = incident.hit.p[0];
  const tackler = incident.who.p[0];
  const x = lerp(striker.x, tackler.x, 0.42);
  const z = lerp(striker.z, tackler.z, 0.42);
  const angle = lerp(...COVER_SHOT.az, 0.5 - 0.5 * Math.cos(drift * 0.22)) * DEGREES;
  coverCamera.l.set(x, COVER_SHOT.mid, z);
  coverCamera.p.set(x + Math.cos(angle) * COVER_SHOT.d, COVER_SHOT.y, z + Math.sin(angle) * COVER_SHOT.d);
}

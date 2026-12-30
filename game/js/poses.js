// Players' bodies and poses.
// Bodies are MakeHuman (CC0) and movement is CMU motion capture; people.json holds both.
//
// A pose is written as a few joint angles in degrees, with short names:
//   lean, neck, hd (head turn), pitch, roll, twist   the trunk and head
//   la lab le lho lh lk lf   left arm forward, arm out, elbow, hip out, hip, knee, foot
//   ra rab re rho rh rk rf   the same for the right side
//   y  height of the hips    g  1 = stand on the ground, 0 = use y
// makePose() turns that into { q, g, y }, where q is one rotation for each bone.
// A dive uses n (near side) and f (far side) in place of l and r, and picks the side later.

let bodyCount = 0;
let BODIES, CLIPS, foldTexture, TEXTURES;
const BONE_COUNT = 19;
const BONE = {};
let boneParent;

const bytesFromBase64 = text => {
  const binary = atob(text);
  const length = binary.length;
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

// lists come packed small (see tools/pack/pack.py): "~<mode><bytes><width>|<range or earlier list>|<one letter a byte>"
function unpack(packed, earlierLists) {
  if (packed[0] !== '~') {
    return bytesFromBase64(packed);
  }
  const encoding = packed[1];
  const bytesEach = +packed[2];
  const width = +packed[3];
  const firstBar = packed.indexOf('|');
  const secondBar = packed.indexOf('|', firstBar + 1);
  const range = packed.slice(firstBar + 1, secondBar);
  const earlier = earlierLists && range ? earlierLists[range] : null;
  if (encoding === '=') {
    return earlier.slice(0);
  }
  const count = (packed.length - secondBar - 1) / bytesEach;
  const values = bytesEach === 2 ? new Uint16Array(count) : new Uint8Array(count);
  const columns = encoding === 'i' ? 1 : width;
  const rows = count / columns;
  const mask = bytesEach === 2 ? 65535 : 255;
  const base = encoding === 'p' ? new values.constructor(earlier) : null;
  let cursor = secondBar + 1;
  for (let byte = 0; byte < bytesEach; byte++) {
    for (let column = 0; column < columns; column++) {
      for (let i = 0, k = column; i < rows; i++, k += columns) {
        const code = packed.charCodeAt(cursor++);
        values[k] |= (code > 92 ? code - 36 : code - 35) << (8 * byte);
      }
    }
  }
  if (encoding !== 'r') {
    for (let k = 0; k < count; k++) {
      const zigzag = values[k];
      const delta = zigzag & 1 ? ~(zigzag >> 1) : zigzag >> 1;
      values[k] =
        (encoding === 's' || encoding === 'z'
          ? delta + (encoding === 'z' ? 128 : 0)
          : encoding === 'p'
            ? delta + base[k]
            : k < columns
              ? delta
              : delta + values[k - columns]) & mask;
    }
  }
  return values.buffer;
}

const unpackAs = (packed, ArrayType) => new ArrayType(typeof packed === 'string' ? unpack(packed) : packed);

// close the nicks in the top of each sock: wherever the rim dips sharply between two neighbours, sew a triangle across
function mendSockRim(positions, triangles) {
  triangles = [...triangles];
  for (let pass = 0; pass < 3; pass++) {
    const firstWithKey = {};
    const vertexKey = [];
    const from = {};
    const to = {};
    const edges = new Set();
    for (let i = 0; i < positions.length / 3; i++) {
      const k = [0, 1, 2].map(c => Math.round(positions[i * 3 + c] * 2e3)).join();
      vertexKey[i] = firstWithKey[k] ?? (firstWithKey[k] = i);
    }
    for (let i = 0; i < triangles.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        edges.add(vertexKey[triangles[i + j]] + '_' + vertexKey[triangles[i + ((j + 1) % 3)]]);
      }
    }
    for (const edge of edges) {
      const [a, b] = edge.split('_').map(Number);
      if (a !== b && !edges.has(b + '_' + a) && positions[a * 3 + 1] > 0.3 && positions[b * 3 + 1] > 0.3) {
        to[b] = a;
        from[a] = b;
      }
    }
    let mended = 0;
    for (const k in to) {
      const v = +k;
      const a = to[v];
      const b = from[v];
      if (b === undefined || a === b) {
        continue;
      }
      const y = positions[v * 3 + 1];
      if (y < Math.min(positions[a * 3 + 1], positions[b * 3 + 1]) - 0.005) {
        triangles.push(b, v, a);
        delete from[a];
        delete to[b];
        mended++;
      }
    }
    if (!mended) {
      break;
    }
  }
  return new Uint16Array(triangles);
}

async function loadPeople(data) {
  const unpacked = {};
  data.men.forEach((man, i) =>
    man.parts.forEach(part => {
      for (const k in part) {
        if (k !== 'n' && typeof part[k] === 'string') {
          const s = part[k];
          let b = unpack(s, unpacked);

          // texture positions are held as a share of their range
          if (k === 'uv' && s[0] === '~') {
            const [x, y, w, h] = s
              .slice(s.indexOf('|') + 1, s.indexOf('|', 5))
              .split(',')
              .map(Number);
            const shares = new Uint16Array(b);
            const positions = new Float32Array(shares.length);
            for (let j = 0; j < shares.length; j += 2) {
              positions[j] = x + (shares[j] / 65535) * w;
              positions[j + 1] = y + (shares[j + 1] / 65535) * h;
            }
            b = positions.buffer;
          }
          part[k] = unpacked[i + '.' + part.n + '.' + k] = b;
        }
      }
    }),
  );
  data.names.forEach((n, i) => (BONE[n] = i));
  boneParent = data.par;
  CLIPS = {};
  for (const k in data.clips) {
    const clip = data.clips[k];
    const q = unpackAs(clip.q, Int16Array);
    const positions = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) {
      positions[i] = q[i] / 32767;
    }
    CLIPS[k] = { ...clip, q: positions };
  }
  foldTexture = new THREE.TextureLoader().load(data.fold, () => {
    dirty = 1;
  });
  foldTexture.wrapS = foldTexture.wrapT = THREE.RepeatWrapping;
  const loadPicture = async (shares, positions) => {
    const i = new Image();
    i.src = shares;
    await i.decode();
    const t = new THREE.Texture(i);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    t.format = positions || THREE.RGBFormat;
    t.needsUpdate = true;
    return t;
  };
  const loadPictures = (o, positions) => Promise.all(o.map(shares => loadPicture(shares, positions)));
  const hairStyles = Object.keys(data.tex.hair);
  const [sk, hair, brows, [eyes]] = await Promise.all([
    loadPictures(data.tex.skin),
    loadPictures(
      hairStyles.map(k => data.tex.hair[k]),
      THREE.RGBAFormat,
    ),
    loadPictures(data.tex.brow, THREE.RGBAFormat),
    loadPictures([data.tex.eye]),
  ]);
  TEXTURES = {
    skin: sk,
    hair: Object.fromEntries(hairStyles.map((k, i) => [k, hair[i]])),
    brow: brows,
    eye: eyes,
  };

  // the creases have to be there before the crowd is photographed
  const normalMaps = await Promise.all(
    data.men.map(async man => {
      const o = {};
      for (const k in man.nm) {
        o[k] = await loadPicture(man.nm[k]);
        o[k].encoding = THREE.LinearEncoding;
      }
      return o;
    }),
  );
  BODIES = data.men.map(man => {
    const joints = man.bones.map(b => new Vector3(...b));
    const geo = {};
    const raw = {};
    for (const part of man.parts) {
      const packed = unpackAs(part.p, Int16Array);
      const positions = new Float32Array(packed.length);
      for (let i = 0; i < packed.length; i++) {
        positions[i] = packed[i] / 8000;
      }
      const si = unpackAs(part.si, Uint8Array);
      const sw = unpackAs(part.sw, Uint8Array);
      if (part.n === 'boots') {
        raw.boots = { f: positions, si, sw };
        continue;
      }
      const geometry = (geo[part.n] = new THREE.BufferGeometry());
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(unpackAs(part.nr, Int8Array), 4, true));
      geometry.setAttribute(
        'uv',
        part.uq
          ? new THREE.BufferAttribute(unpackAs(part.uq, Uint16Array), 2, true)
          : new THREE.BufferAttribute(unpackAs(part.uv, Float32Array), 2),
      );
      geometry.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      geometry.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
      if (part.c) {
        const clip = unpackAs(part.c, Uint8Array);
        for (let i = 3; i < clip.length; i += 4) {
          clip[i] = 255;
        }
        geometry.setAttribute('color', new THREE.BufferAttribute(clip, 4, true));
      }
      geometry.setIndex(
        new THREE.BufferAttribute(
          part.n === 'socks'
            ? mendSockRim(positions, unpackAs(part.i, Uint16Array))
            : unpackAs(part.i, Uint16Array),
          1,
        ),
      );
      raw[part.n] = { f: positions, si, sw };

      // clothes: sheet positions run downwards, like the drawing
      if (part.n === 'shirt' || part.n === 'shorts') {
        const flipSheet = a => {
          for (let i = 1; i < a.length; i += 2) {
            a[i] = 65535 - a[i];
          }
          return a;
        };
        flipSheet(geometry.attributes.uv.array);
        if (part.u2) {
          geometry.setAttribute(
            'uv2',
            new THREE.BufferAttribute(flipSheet(unpackAs(part.u2, Uint16Array)), 2, true),
          );
        }
      }
    }
    if (man.open) {
      const geometry = geo.skin.clone();
      const i = unpackAs(man.open.i, Uint16Array);
      const part = unpackAs(man.open.p, Int16Array);
      const n = unpackAs(man.open.nr, Int8Array);
      const packed = geometry.attributes.position.array;
      const N = geometry.attributes.normal.array;
      i.forEach((v, j) => {
        for (let q = 0; q < 3; q++) {
          packed[v * 3 + q] = part[j * 3 + q] / 8000;
        }
        for (let q = 0; q < 4; q++) {
          N[v * 4 + q] = n[j * 4 + q];
        }
      });
      man.palm = geometry;
    }

    // the drawn boots replace the plain shoe on screen only
    geo.boots = bootGeometry(raw.boots);

    // and the sock is tucked in, so it never shows through
    {
      const a = geo.socks.attributes.position.array.slice();
      const n = geo.socks.attributes.normal;
      for (let i = 0; i < n.count; i++) {
        const k = 0.0075 * (1 - smoothstep(a[i * 3 + 1], 0.1, 0.122));
        if (k) {
          for (let j = 0; j < 3; j++) {
            a[i * 3 + j] -= (k * n.array[i * n.itemSize + j]) / 127;
          }
        }
      }
      geo.socks.setAttribute('position', new THREE.BufferAttribute(a, 3));
    }
    const nm = normalMaps[bodyCount];

    // boot tips and the front of ribs and thighs, read off the mesh
    const b = raw.boots.f;
    const shirt = raw.shirt.f;
    const shorts = raw.shorts.f;
    let toeTip = -9;
    for (let i = 0; i < b.length; i += 3) {
      if (b[i] > 0 && b[i + 2] > toeTip) {
        toeTip = b[i + 2];
      }
    }
    const frontOf = (a, x, y, rx = 0.05, ry = 0.05) => {
      let z = -9;
      for (let i = 0; i < a.length; i += 3) {
        if (Math.abs(a[i] - x) < rx && Math.abs(a[i + 1] - y) < ry && a[i + 2] > z) {
          z = a[i + 2];
        }
      }
      return z;
    };
    const ribHeight = joints[BONE.chest].y - 0.04;
    const thighY = lerp(joints[BONE.thighL].y, joints[BONE.shinL].y, 0.38);
    const thighX = lerp(joints[BONE.thighL].x, joints[BONE.shinL].x, 0.38);
    const sk = raw.skin.f;
    const browY = man.top - 0.075;
    let browZ = -9;
    let capY = -9;
    for (let i = 0; i < sk.length; i += 3) {
      if (Math.abs(sk[i]) < 0.03 && Math.abs(sk[i + 1] - browY) < 0.02 && sk[i + 2] > browZ) {
        browZ = sk[i + 2];
      }
    }
    const capX = joints[BONE.uarmL].x + 0.035;
    for (let i = 0; i < shirt.length; i += 3) {
      if (Math.abs(shirt[i] - capX) < 0.03 && shirt[i + 1] > capY) {
        capY = shirt[i + 1];
      }
    }
    return {
      joints: joints,
      geo,
      raw,
      palm: man.palm,
      brow: new Vector3(0, browY, browZ),
      cap: new Vector3(capX, capY, joints[BONE.uarmL].z),
      nm,
      cut: man.cut,
      id: bodyCount++,
      toe: toeTip,
      rib: new Vector3(0, ribHeight, frontOf(shirt, 0, ribHeight)),
      thigh: new Vector3(thighX, thighY, frontOf(shorts, thighX, thighY)),
      len:
        joints[BONE.thighL].distanceTo(joints[BONE.shinL]) +
        joints[BONE.shinL].distanceTo(joints[BONE.footL]),
    };
  });
  const joints = BODIES[0].joints;
  const alignment = (a, b) =>
    new Quaternion().setFromUnitVectors(
      joints[BONE[b]].clone().sub(joints[BONE[a]]).normalize(),
      new Vector3(0, -1, 0),
    );
  for (const s of 'LR') {
    BONE_ALIGN['uarm' + s] = alignment('uarm' + s, 'farm' + s);
    BONE_ALIGN['farm' + s] = alignment('farm' + s, 'hand' + s);
    BONE_ALIGN['thigh' + s] = alignment('thigh' + s, 'shin' + s);
    BONE_ALIGN['shin' + s] = alignment('shin' + s, 'foot' + s);
  }
}

const BONE_ALIGN = {};
const scratchEuler = new THREE.Euler();

const rotation = (x, y, z, order = 'XYZ') =>
  new Quaternion().setFromEuler(scratchEuler.set(x * DEGREES, y * DEGREES, z * DEGREES, order));

// an arm goes up out to the side and over, as a shoulder does. Swinging it straight up through the front would wring the shoulder and sleeve
const raiseArm = (sign, forward, outward) => {
  const swing = rotation(0, 0, sign * outward).multiply(rotation(-forward, 0, 0));
  const amount = smoothstep(forward, 85, 125);
  if (!amount) {
    return swing;
  }
  const down = new Vector3(0, -1, 0);
  const side = new Vector3(sign, 0, 0);
  const direction = down.clone().applyQuaternion(swing);
  return swing.slerp(
    new Quaternion()
      .setFromUnitVectors(side, direction)
      .multiply(new Quaternion().setFromUnitVectors(down, side)),
    amount,
  );
};

const POSE_DEFAULTS = {
  lean: 4,
  g: 1,
  y: 0.95,
  pitch: 0,
  roll: 0,
  twist: 0,
  hd: 0,
  neck: 0,
  lh: 2,
  lk: 4,
  rh: 2,
  rk: 4,
  la: 4,
  lab: 9,
  le: 18,
  ra: 4,
  rab: 9,
  re: 18,
  lho: 4,
  rho: 4,
};

function makePose(changes) {
  const pose = { ...POSE_DEFAULTS, ...changes };
  const rotations = new Float32Array(BONE_COUNT * 4);
  const set = (bone, value) => value.toArray(rotations, BONE[bone] * 4);
  const hip = rotation(pose.pitch, 0, pose.roll, 'YXZ');
  const spine = hip.clone().multiply(rotation(pose.lean * 0.5, pose.twist * 0.4, 0));
  const chest = hip.clone().multiply(rotation(pose.lean, pose.twist, 0));
  set('hips', hip);
  set('spine', spine);
  set('chest', chest);
  set('neck', chest.clone().multiply(rotation(-pose.lean * 0.3 - pose.neck * 0.4, pose.hd * 0.4, 0)));
  set('head', chest.clone().multiply(rotation(-pose.lean * 0.7 - pose.neck, pose.hd, 0)));
  for (const [side, sign] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const prefix = side.toLowerCase();
    const armForward = pose[prefix + 'a'];
    const armOut = pose[prefix + 'ab'];
    const elbowBend = pose[prefix + 'e'];
    set(
      'clav' + side,
      chest.clone().multiply(rotation(0, 0, sign * Math.max(0, Math.max(armOut, armForward) - 70) * 0.33)),
    );
    const upperArm = chest.clone().multiply(raiseArm(sign, armForward, armOut));
    const forearm = upperArm.clone().multiply(rotation(-elbowBend, 0, 0));
    set('uarm' + side, upperArm.clone().multiply(BONE_ALIGN['uarm' + side]));
    set('farm' + side, forearm.clone().multiply(BONE_ALIGN['farm' + side]));
    set('hand' + side, forearm.multiply(BONE_ALIGN['farm' + side]));
    const legForward = pose[prefix + 'h'];
    const kneeBend = pose[prefix + 'k'];
    const thigh = hip
      .clone()
      .multiply(rotation(0, 0, sign * pose[prefix + 'ho']))
      .multiply(rotation(-legForward, 0, 0));
    const shin = thigh.clone().multiply(rotation(kneeBend, 0, 0));
    set('thigh' + side, thigh.clone().multiply(BONE_ALIGN['thigh' + side]));
    set('shin' + side, shin.clone().multiply(BONE_ALIGN['shin' + side]));
    set(
      'foot' + side,
      shin.multiply(
        rotation(pose.g > 0.5 ? (legForward - kneeBend) * 0.75 : (pose[prefix + 'f'] ?? 32), 0, 0),
      ),
    );
  }
  return { q: rotations, g: pose.g, y: pose.y };
}

const scratchQuatA = new Quaternion();
const scratchQuatB = new Quaternion();

function clipPose(name, frame) {
  const clip = CLIPS[name];
  if (clip.loop) {
    frame = (((frame % 1) + 1) % 1) * clip.n;
  } else {
    frame = clamp(frame, 0, clip.n - 1.001);
  }
  const before = Math.floor(frame);
  const after = clip.loop ? (before + 1) % clip.n : before + 1;
  const between = frame - before;
  const rotations = new Float32Array(BONE_COUNT * 4);
  for (let bone = 0; bone < BONE_COUNT; bone++) {
    scratchQuatA.fromArray(clip.q, (before * BONE_COUNT + bone) * 4);
    scratchQuatB.fromArray(clip.q, (after * BONE_COUNT + bone) * 4);
    scratchQuatA.slerp(scratchQuatB, between).toArray(rotations, bone * 4);
  }
  return { q: rotations, g: 1, y: lerp(clip.y[before], clip.y[after], between) };
}

const ARM_BONES = ['L', 'R'].flatMap(s => ['clav' + s, 'uarm' + s, 'farm' + s, 'hand' + s]);

function blendPoses(from, to, amount, only) {
  if (amount <= 0) {
    return from;
  }
  const rotations = new Float32Array(from.q);
  const bones = only ? only.map(n => BONE[n]) : rotations.length / 4;
  const blendBone = i => {
    scratchQuatA.fromArray(from.q, i * 4);
    scratchQuatB.fromArray(to.q, i * 4);
    scratchQuatA.slerp(scratchQuatB, amount).toArray(rotations, i * 4);
  };
  if (only) {
    bones.forEach(blendBone);
  } else {
    for (let i = 0; i < BONE_COUNT; i++) {
      blendBone(i);
    }
  }
  return {
    q: rotations,
    g: only ? from.g : lerp(from.g, to.g, amount),
    y: only ? from.y : lerp(from.y, to.y, amount),
  };
}

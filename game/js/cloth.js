// Cloth: shirts that move like cloth. Folds were simulated beforehand on the players' own movements; here a small
// network turns "how the body is posed now and a moment ago" into folds, so any movement works, old or new, and the
// same moment always looks the same however the replay is wound. Only the drawing changes: the measured shirt
// (BODY[..].raw) is never touched, so no call can change, and the kit artwork is not involved at all.
//   await Cloth.load('cloth.json',{ren,BODY,BI})  false means "not on this phone", and everything stays as it was
//   Cloth.pose(men,t)                              after man.pose(t), for the men about to be drawn
//   Cloth.protect(inc,ballRadius)                 once per incident, before the first Cloth.pose
//   Cloth.guard(man,{ball,r,limX})                 optional: keep the cloth off the ball and behind the measured line
const Cloth = (() => {
  const SLOTS = 16;
  const COLS = 6;
  const SPARE_BONE = 76;
  let glRenderer;
  let on = false;
  let data = null;
  let tile, foldTarget, normalTarget, quadScene, quadCamera, quad, foldMaterial, normalMaterial, bones, hips;
  let inputMean, inputSpread, depth;
  const textureUniforms = { clD: { value: null }, clN: { value: null } };
  const ready = new WeakSet();
  const guards = new WeakMap();
  const unpackList = unpackAs;
  const dataTexture = (a, w, h, type, fmt = THREE.RGBAFormat) => {
    const t = new THREE.DataTexture(a, w, h, fmt, type);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  };

  // per body: the folds carried over to its own shirt, its resting shape, and who sits next to whom
  function build(body, packed, triangles) {
    const positions = body.raw.shirt.f;
    const welded = unpackList(packed.w, Uint16Array);
    const sources = unpackList(packed.i, Uint16Array);
    const weights = unpackList(packed.k, Uint8Array);
    const strength = unpackList(packed.h, Uint8Array);
    const count = packed.n;
    const tileCount = data.tiles.length;
    const source = data.src;
    const sheetWidth = COLS * tile;
    const sheetHeight = Math.ceil(tileCount / COLS) * tile;
    const sheet = new Uint8Array(sheetWidth * sheetHeight * 4);
    const rest = new Float32Array(tile * tile * 4);
    for (let t = 0; t < tileCount; t++) {
      const ox = (t % COLS) * tile;
      const oy = ((t / COLS) | 0) * tile;
      const s = t * data.n * 4;
      for (let v = 0; v < count; v++) {
        const o = ((oy + ((v / tile) | 0)) * sheetWidth + ox + (v % tile)) * 4;
        const a = s + sources[v * 3] * 4;
        const c = s + sources[v * 3 + 1] * 4;
        const d = s + sources[v * 3 + 2] * 4;
        for (let q = 0; q < 4; q++) {
          sheet[o + q] =
            (((source[a + q] - 128) * weights[v * 3] +
              (source[c + q] - 128) * weights[v * 3 + 1] +
              (source[d + q] - 128) * weights[v * 3 + 2]) /
              255) *
              (q < 3 ? strength[v] / 255 : 1) +
            128.5;
        }
      }
    }
    for (let i = 0; i < welded.length; i++) {
      for (let q = 0; q < 3; q++) {
        rest[welded[i] * 4 + q] = positions[i * 3 + q];
      }
    }
    const nextAround = Array.from({ length: count }, () => new Map());
    const previousAround = Array.from({ length: count }, () => new Set());
    for (let i = 0; i < triangles.length; i += 3) {
      const a = welded[triangles[i]];
      const c = welded[triangles[i + 1]];
      const d = welded[triangles[i + 2]];
      if (a === c || c === d || a === d) {
        continue;
      }
      for (const [x, y, z] of [
        [a, c, d],
        [c, d, a],
        [d, a, c],
      ]) {
        nextAround[x].set(y, z);
        previousAround[x].add(z);
      }
    }
    const ring = new Float32Array(tile * 3 * tile * 4);
    for (let v = 0; v < count; v++) {
      const m = nextAround[v];
      let s = -1;
      for (const a of m.keys()) {
        if (!previousAround[v].has(a)) {
          s = a;
          break;
        }
      }
      const closed = s < 0;
      if (closed) {
        s = m.keys().next().value;
      }
      const r = [s];
      for (let c = m.get(s); c !== undefined && r.length < 12; c = m.get(c)) {
        r.push(c);
        if (c === s) {
          break;
        }
      }
      while (r.length < 12) {
        r.push(r[r.length - 1]);
      }
      for (let q = 0; q < 12; q++) {
        ring[(((v / tile) | 0) * tile * 3 + (v % tile) * 3) * 4 + q] = r[q] ?? v;
      }
    }
    const uv = new Float32Array(welded.length);
    for (let i = 0; i < welded.length; i++) {
      uv[i] = welded[i];
    }
    return {
      basis: dataTexture(sheet, sheetWidth, sheetHeight, THREE.UnsignedByteType),
      rest: dataTexture(rest, tile, tile, THREE.FloatType),
      ring: dataTexture(ring, tile * 3, tile, THREE.FloatType),
      id: uv,
    };
  }

  // arms a touch slimmer where the sleeve hides them, so skin never comes through the cloth. Drawing only: the measured skin is left as it is
  function slim(body) {
    const raw = body.raw;
    const shirt = raw.shirt.f;
    const colours = body.geo.shirt.attributes.color.array;
    const joints = body.joints;
    const arms = ['L', 'R'].map(s => {
      const o = joints[bones['uarm' + s]];
      const v = joints[bones['farm' + s]].clone().sub(o);
      const L = v.lengthSq();
      let cuff = 0;
      const al = (f, i) => ((f[i] - o.x) * v.x + (f[i + 1] - o.y) * v.y + (f[i + 2] - o.z) * v.z) / L;
      for (let i = 0, k = 1; i < shirt.length; i += 3, k += 4) {
        if (colours[k] > 127 && shirt[i] * o.x > 0) {
          cuff = Math.max(cuff, al(shirt, i));
        }
      }
      return { s: Math.sign(o.x), o, v, al, cuff };
    });
    const f = raw.skin.f;
    const { si, sw } = raw.skin;
    for (const geometry of new Set([body.geo.skin, body.palm].filter(Boolean))) {
      const a = geometry.attributes.position.array.slice();
      for (let i = 0, j = 0; i < f.length; i += 3, j += 4) {
        let w = 0;
        for (let q = 0; q < 4; q++) {
          if (si[j + q] === bones.uarmL || si[j + q] === bones.uarmR) {
            w += sw[j + q] / 255;
          }
        }
        if (w < 0.05) {
          continue;
        }
        const x = f[i] > 0 ? (arms[0].s > 0 ? arms[0] : arms[1]) : arms[0].s > 0 ? arms[1] : arms[0];
        const k = x.al(f, i);
        const d = Math.min(1, Math.max(0, (x.cuff - 0.06 - k) / 0.14));
        if (d <= 0) {
          continue;
        }
        const m = 0.2 * d * d * (3 - 2 * d) * w;
        const c = [x.o.x + x.v.x * k, x.o.y + x.v.y * k, x.o.z + x.v.z * k];
        for (let q = 0; q < 3; q++) {
          a[i + q] += (c[q] - a[i + q]) * m;
        }
      }

      // thighs and hips well up inside the shorts are never seen, and would show in front of them
      let top = 9;
      for (let i = 1; i < shirt.length; i += 3) {
        top = Math.min(top, shirt[i]);
      }
      const leg = new Set(['hips', 'thighL', 'thighR'].map(b => bones[b]));
      const out = v => {
        if (f[v * 3 + 1] < top - 0.115) {
          return false;
        }
        let w = 0;
        for (let q = 0; q < 4; q++) {
          if (leg.has(si[v * 4 + q])) {
            w += sw[v * 4 + q] / 255;
          }
        }
        return w > 0.5;
      };
      const ix = geometry.index.array;
      const keep = [];
      for (let i = 0; i < ix.length; i += 3) {
        if (!(out(ix[i]) && out(ix[i + 1]) && out(ix[i + 2]))) {
          keep.push(ix[i], ix[i + 1], ix[i + 2]);
        }
      }
      geometry.setIndex(new THREE.BufferAttribute(new ix.constructor(keep), 1));
      geometry.setAttribute('position', new THREE.BufferAttribute(a, 3));
    }
  }
  const READ_FOLDS =
    `
uniform highp sampler2D clD, clN;
attribute float clothId;
vec4 clA = vec4(-1.), clBall = vec4(0.), clDel = vec4(0.);
float clLim = 1e5;
` + // each player's own numbers travel in the spare part of the bone texture, so kits can go on sharing materials
    'void clothRead(){clA=texelFetch(boneTexture,ivec2(' +
    (SPARE_BONE % 16) +
    ',' +
    (SPARE_BONE >> 4) +
    '),0);if(clA.x>.5){int s=int(clA.x)-1,v=int(clothId+.5);ivec2 p=ivec2(s%4,s/4)*TW_+ivec2(v%TW_,v/TW_);clDel=texelFetch(clD,p,0);clBall=texelFetch(boneTexture,ivec2(' +
    ((SPARE_BONE + 1) % 16) +
    ',' +
    ((SPARE_BONE + 1) >> 4) +
    '),0);}}\n';

  // next to the ball, and wherever it is between the ball and the camera, the cloth goes back to the measured shirt
  const MOVE_VERTEX = `
#include <begin_vertex>
if(clA.x>.5) {
  vec3 d = clDel.xyz*clA.z;
  if(clBall.w>0.) {
    vec4 o = vec4(position, 1.);
    vec3 w = ((boneMatX*o)*skinWeight.x+(boneMatY*o)*skinWeight.y+(boneMatZ*o)*skinWeight.z+(boneMatW*o)*skinWeight.w).xyz;
    vec3 e = clBall.xyz;
#ifdef CL_VIEW
    vec3 g = cameraPosition-e;
    e += g*clamp(dot(w-e, g)/dot(g, g), 0., 1.);
#endif
    d *= smoothstep(0., .2, distance(w, e)-clBall.w);
  }
  transformed += d;
}
`;

  // nothing hangs past the line that was measured
  const HOLD_AT_LINE =
    '#include <skinning_vertex>\nif(clA.x>.5&&color.g<.5)transformed.x=min(transformed.x,clA.y);';
  function patch(material) {
    if (ready.has(material)) {
      return;
    }
    ready.add(material);
    const compileBefore = material.onBeforeCompile;
    const key = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
    material.onBeforeCompile = (shader, r) => {
      compileBefore.call(material, shader, r);
      shader.uniforms.clD = textureUniforms.clD;
      shader.uniforms.clN = textureUniforms.clN;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <skinning_pars_vertex>',
          '#include <skinning_pars_vertex>\n#define CL_VIEW\n#define TW_ ' + tile + '\n' + READ_FOLDS,
        )
        .replace(
          '#include <color_vertex>',
          '#include <color_vertex>\nclothRead();if(clA.x>.5)vColor.r=mix(vColor.r,.2+.8*pow(clamp(clDel.w,0.,1.),1.25),clA.z);',
        )
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nif(clA.x>.5){int s=int(clA.x)-1,v=int(clothId+.5);objectNormal=normalize(mix(objectNormal,texelFetch(clN,ivec2(s%4,s/4)*TW_+ivec2(v%TW_,v/TW_),0).xyz,clA.z));}',
        )
        .replace('#include <begin_vertex>', MOVE_VERTEX)
        .replace('#include <skinning_vertex>', HOLD_AT_LINE);

      // the folds are real now, so the painted creases step back
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\ndiffuseColor.rgb*=' + Cloth.tone.toFixed(3) + ';',
        )
        .replace('/max(mN.z, .3)*2.6', '/max(mN.z, .3)*' + Cloth.crease.toFixed(2));
    };
    material.customProgramCacheKey = () => key + '|cloth' + Cloth.crease + Cloth.tone;
    material.needsUpdate = true;
  }

  const QUAD_SHADER = 'void main(){gl_Position=vec4(position.xy,0.,1.);}';
  async function load(source, game) {
    try {
      glRenderer = game.ren;
      bones = game.BI;
      hips = bones.hips;
      const gl = glRenderer.getContext();
      if (
        !glRenderer.capabilities.isWebGL2 ||
        !glRenderer.capabilities.floatVertexTextures ||
        !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
      ) {
        return false;
      }
      data = typeof source === 'string' ? await (await fetch(source)).json() : source;
      data.src = unpackList(data.basis, Uint8Array);
      tile = Math.ceil(Math.sqrt(Math.max(data.n, ...data.bodies.map(b => b.n))));
      for (let i = 0; i < 4; i++) {
        const positions = game.BODY[i].raw.shirt.f;
        const b = data.bodies[i];
        let sum = 0;
        for (let k = 0; k < positions.length; k++) {
          sum += Math.round(positions[k] * 8000);
        }
        if (positions.length / 3 !== b.count || sum !== b.sum) {
          console.warn('Cloth: made for a different shirt cut, so not used');
          return false;
        }
      }
      game.BODY.forEach((B, i) => {
        const geometry = B.geo.shirt;
        const q = build(B, data.bodies[i], geometry.index.array);
        B.cloth = q;
        geometry.setAttribute('clothId', new THREE.BufferAttribute(q.id, 1));
        slim(B);
      });
      data.src = data.basis = null;
      inputMean = unpackList(data.fm, Float32Array);
      inputSpread = unpackList(data.fs, Float32Array);
      data.L = data.net.map(l => {
        const q = unpackList(l.w, Int16Array);
        const w = new Float32Array(q.length);
        for (let i = 0; i < q.length; i++) {
          w[i] = q[i] * l.s;
        }
        return { i: l.i, o: l.o, w, b: unpackList(l.b, Float32Array), y: new Float32Array(l.o) };
      });
      data.B = data.bones.map(b => bones[b]);
      const makeTarget = () => {
        const r = new THREE.WebGLRenderTarget(tile * 4, tile * 4, {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          minFilter: THREE.NearestFilter,
          magFilter: THREE.NearestFilter,
          depthBuffer: false,
          stencilBuffer: false,
          generateMipmaps: false,
        });
        r.scissorTest = true;
        return r;
      };
      foldTarget = makeTarget();
      normalTarget = makeTarget();
      const tileCount = data.tiles.length;
      const makeMaterial = (uniforms, shader) =>
        new THREE.ShaderMaterial({
          uniforms,
          vertexShader: QUAD_SHADER,
          fragmentShader: 'precision highp float;precision highp sampler2D;\n' + shader,
          depthTest: false,
          depthWrite: false,
          blending: THREE.NoBlending,
          toneMapped: false,
        });
      foldMaterial = makeMaterial(
        {
          b: { value: null },
          o: { value: new THREE.Vector2() },
          c: { value: new Float32Array(tileCount * 2) },
        },
        `
uniform sampler2D b;
uniform vec2 o;
uniform vec2 c[${tileCount}];
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy-o);
  vec4 s = vec4(0.);
  for(int i = 0; i<${tileCount}; i++)s += (texelFetch(b, p+ivec2(i%${COLS}, i/${COLS})*${tile}, 0)*255.-128.)*c[i].xxxy;
  gl_FragColor = s;
}
`,
      );
      normalMaterial = makeMaterial(
        {
          d: { value: foldTarget.texture },
          r: { value: null },
          g: { value: null },
          o: { value: new THREE.Vector2() },
        },
        `
uniform sampler2D d, r, g;
uniform vec2 o;
vec3 at(float f) {
  int v = int(f+.5);
  ivec2 p = ivec2(v%${tile}, v/${tile});
  return texelFetch(r, p, 0).xyz+texelFetch(d, p+ivec2(o), 0).xyz;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy-o);
  vec3 c = texelFetch(r, p, 0).xyz+texelFetch(d, p+ivec2(o), 0).xyz, n = vec3(0.), a = at(texelFetch(g, ivec2(p.x*3, p.y), 0).x)-c;
  for(int i = 1; i<12; i++) {
    vec3 e = at(texelFetch(g, ivec2(p.x*3+i/4, p.y), 0)[i%4])-c;
    n += cross(a, e);
    a = e;
  }
  gl_FragColor = vec4(normalize(n+1e-9), 1.);
}
`,
      );
      quad = new THREE.Mesh(
        new THREE.BufferGeometry().setAttribute(
          'position',
          new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
        ),
        foldMaterial,
      );
      quad.frustumCulled = false;
      quadScene = new THREE.Scene();
      quadScene.add(quad);
      quadCamera = new THREE.Camera();
      textureUniforms.clD.value = foldTarget.texture;
      textureUniforms.clN.value = normalTarget.texture;
      const targetBefore = glRenderer.getRenderTarget();
      glRenderer.setRenderTarget(foldTarget);
      const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      glRenderer.setRenderTarget(targetBefore);
      if (!complete) {
        return false;
      }

      // the shadow has to fold with the shirt
      depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, skinning: true });
      depth.onBeforeCompile = shader => {
        shader.uniforms.clD = textureUniforms.clD;
        shader.uniforms.clN = textureUniforms.clN;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <skinning_pars_vertex>',
            '#include <skinning_pars_vertex>\nattribute vec4 color;\n#define TW_ ' + tile + '\n' + READ_FOLDS,
          )
          .replace('#include <begin_vertex>', 'clothRead();\n' + MOVE_VERTEX)
          .replace('#include <skinning_vertex>', HOLD_AT_LINE);
      };
      return (on = true);
    } catch (error) {
      console.warn('Cloth: not used', error);
      return (on = false);
    }
  }

  // rotations as 3x3, column by column, with the turn of the whole body included
  const boneTurns = new Float32Array(11 * 9);
  const hipsNow = new Float32Array(9);
  let inputs;
  const writeTurn = (out, at, rotations, from, sin, cos) => {
    const x = rotations[from];
    const y = rotations[from + 1];
    const z = rotations[from + 2];
    const w = rotations[from + 3];
    const scale = (1 / (x * x + y * y + z * z + w * w)) * 2;
    const matrix = [
      1 - scale * (y * y + z * z),
      scale * (x * y + z * w),
      scale * (x * z - y * w),
      scale * (x * y - z * w),
      1 - scale * (x * x + z * z),
      scale * (y * z + x * w),
      scale * (x * z + y * w),
      scale * (y * z - x * w),
      1 - scale * (x * x + y * y),
    ];
    for (let j = 0; j < 9; j += 3) {
      const across = matrix[j];
      const forward = matrix[j + 2];
      out[at + j] = across * cos + forward * sin;
      out[at + j + 1] = matrix[j + 1];
      out[at + j + 2] = forward * cos - across * sin;
    }
  };
  const dot = (a, i, b, j) => a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2];
  function features(move, at) {
    inputs = inputs || new Float32Array(inputMean.length);
    let count = 0;
    let laterX = 0;
    let laterZ = 0;
    let laterLag = 0;
    data.lag.forEach((lag, moment) => {
      const state = move(at - lag);
      const sin = Math.sin(state.yaw);
      const cos = Math.cos(state.yaw);
      const rotations = state.p.q;
      writeTurn(boneTurns, 0, rotations, hips * 4, sin, cos);
      data.B.forEach((b, i) => writeTurn(boneTurns, 9 + i * 9, rotations, b * 4, sin, cos));
      for (let b = 0; b < data.B.length; b++) {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 2; j++) {
            inputs[count++] = dot(boneTurns, i * 3, boneTurns, 9 + b * 9 + j * 3);
          }
        }
      }
      inputs[count++] = boneTurns[1];
      inputs[count++] = boneTurns[4];
      inputs[count++] = boneTurns[7];
      if (!moment) {
        hipsNow.set(boneTurns.subarray(0, 9));
      } else {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 2; j++) {
            inputs[count++] = dot(hipsNow, i * 3, boneTurns, j * 3);
          }
        }
        const perStep = 1 / (lag - laterLag) / 8;
        const speedX = (laterX - state.x) * perStep;
        const speedZ = (laterZ - state.z) * perStep;
        for (let i = 0; i < 3; i++) {
          inputs[count++] = hipsNow[i * 3] * speedX + hipsNow[i * 3 + 2] * speedZ;
        }
      }
      laterX = state.x;
      laterZ = state.z;
      laterLag = lag;
    });
    return inputs;
  }
  function infer(raw) {
    let layerIn = new Float32Array(raw.length);
    for (let i = 0; i < layerIn.length; i++) {
      layerIn[i] = (raw[i] - inputMean[i]) / inputSpread[i];
    }
    data.L.forEach((layer, depthIndex) => {
      const layerOut = layer.y;
      for (let output = 0, weight = 0; output < layer.o; output++) {
        let sum = layer.b[output];
        for (let i = 0; i < layer.i; i++) {
          sum += layer.w[weight++] * layerIn[i];
        }
        layerOut[output] = depthIndex < data.L.length - 1 ? sum / (1 + Math.exp(-sum)) : sum;
      }
      layerIn = layerOut;
    });
    return layerIn;
  }

  // a man's bones get a texture with room for a few numbers of his own
  function attach(player) {
    let entry = guards.get(player);
    if (entry) {
      return entry;
    }
    const skeleton = player.skeleton;
    if (skeleton.boneMatrices.length < 1024) {
      const matrices = new Float32Array(1024);
      matrices.set(skeleton.boneMatrices);
      skeleton.boneMatrices = matrices;
    }
    if (skeleton.boneTexture) {
      skeleton.boneTexture.dispose();
    }
    skeleton.boneTexture = new THREE.DataTexture(
      skeleton.boneMatrices,
      16,
      16,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    skeleton.boneTextureSize = 16;
    patch(player.materials.shirt);
    for (const mesh of player.root.children) {
      if (mesh.geometry === player.B.geo.shirt) {
        mesh.customDepthMaterial = depth;
      }
    }
    guards.set(player, (entry = { lim: null, ball: null }));
    return entry;
  }
  function pose(men, t) {
    if (!on) {
      return;
    }
    const targetBefore = glRenderer.getRenderTarget();
    const autoUpdate = glRenderer.shadowMap.autoUpdate;
    const needsUpdate = glRenderer.shadowMap.needsUpdate;
    glRenderer.shadowMap.autoUpdate = false;
    glRenderer.shadowMap.needsUpdate = false;
    const weights = foldMaterial.uniforms.c.value;
    men.slice(0, SLOTS).forEach((player, slot) => {
      const entry = attach(player);
      const folds = infer(features(player.fn, t));
      const spare = player.skeleton.boneMatrices;
      const offset = SPARE_BONE * 4;
      const left = (slot % 4) * tile;
      const top = (slot >> 2) * tile;
      const cloth = player.B.cloth;
      data.tiles.forEach(([output, scale, shift], j) => {
        const weight = output < 0 ? 1 : folds[output];
        weights[j * 2] = weight * scale;
        weights[j * 2 + 1] = weight * shift;
      });
      spare[offset] = slot + 1;
      spare[offset + 2] = Cloth.amount;
      spare[offset + 1] = entry.lim ? entry.lim(t) : 1e5;
      const ballNow = entry.ball && entry.ball(t);
      spare[offset + 4] = ballNow ? ballNow.x : 0;
      spare[offset + 5] = ballNow ? ballNow.y : 0;
      spare[offset + 6] = ballNow ? ballNow.z : 0;
      spare[offset + 7] = ballNow ? entry.r : 0;
      player.skeleton.boneTexture.needsUpdate = true;
      for (const [target, material] of [
        [foldTarget, foldMaterial],
        [normalTarget, normalMaterial],
      ]) {
        target.viewport.set(left, top, tile, tile);
        target.scissor.set(left, top, tile, tile);
        material.uniforms.o.value.set(left, top);
        quad.material = material;
        if (material === foldMaterial) {
          material.uniforms.b.value = cloth.basis;
        } else {
          material.uniforms.r.value = cloth.rest;
          material.uniforms.g.value = cloth.ring;
        }
        material.uniformsNeedUpdate = true;
        glRenderer.setRenderTarget(target);
        glRenderer.render(quadScene, quadCamera);
      }
    });
    glRenderer.setRenderTarget(targetBefore);
    glRenderer.shadowMap.autoUpdate = autoUpdate;
    glRenderer.shadowMap.needsUpdate = needsUpdate;
  }
  function guard(player, limits) {
    if (!on) {
      return;
    }
    const entry = attach(player);
    entry.ball = limits.ball || null;
    entry.r = limits.r || 0;
    entry.lim = limits.limX || null;
  }

  // the usual guards for one incident: the ball always shows where it touches, and at an offside nothing hangs past the line that was measured
  function protect(call, ballRadius) {
    if (!on) {
      return;
    }
    for (const player of call.men) {
      const limits = { ball: call.ball, r: ballRadius };
      if (call.type === 'offside' && call.key && !call.cover) {
        const key = call.key;
        const furthest = player.reach(key) - player.fn(key).x;
        limits.limX = t => player.fn(t).x + furthest + Math.abs(t - key) * 1.5;
      }
      guard(player, limits);
    }
  }
  return {
    load,
    pose,
    guard,
    protect,
    features,
    infer,
    amount: 1,
    crease: 0.9,
    tone: 0.74,
    get on() {
      return on;
    },
    get data() {
      return data;
    },
    get targets() {
      return [foldTarget, normalTarget];
    },
  };
})();

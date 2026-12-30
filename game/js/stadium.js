// The ground: pitch, goals, boards, stands and a crowd of photographed fans.

/* ---------- pitch-side screens ---------- */
const boards = [];
const boardTextures = {};

const BOARD_IDS = [
  'opticians',
  'windows',
  'pies',
  'fine',
  'extra',
  'dave',
  'spreadsheet',
  'beige',
  'cousin',
  'parking',
  'replyall',
  'sheds',
  'van',
  'slowmo',
  'meal',
];

// drawn once each, as lamps: every dot of the screen is a small dark-edged square, which only shows when you zoom right in
function boardTexture(id) {
  return (
    boardTextures[id] ||
    (boardTextures[id] = canvasTexture(
      canvas(1024, 150, (ctx, width, height) => {
        const sponsor = SPONSORS[id];
        ctx.fillStyle = sponsor.bg;
        ctx.fillRect(0, 0, width, height);
        const sheen = ctx.createLinearGradient(0, 0, width, 0);
        sheen.addColorStop(0, 'rgba(255,255,255,.12)');
        sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
        sheen.addColorStop(1, 'rgba(0,0,0,.18)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, width, height);
        sponsorRow(
          ctx,
          sponsor,
          width / 2,
          height / 2,
          width - 70,
          sponsor.tail ? 74 : 84,
          sponsor.fg,
          sponsor.bg,
          sponsor.hi,
        );
        ctx.fillStyle = 'rgba(0,0,0,.2)';
        for (let x = 0; x < width; x += 4) {
          ctx.fillRect(x, 0, 1, height);
        }
        for (let y = 0; y < height; y += 4) {
          ctx.fillRect(0, y, width, 1);
        }
        ctx.fillStyle = 'rgba(0,0,0,.5)';
        ctx.fillRect(0, 0, 3, height);
        ctx.fillRect(width - 3, 0, 3, height);
      }),
    ))
  );
}

// a new running order for every call. Sometimes one advertiser has bought the whole ring
function shuffleBoards(number, clubSponsors = []) {
  const random = seededRandom(number * 13 + 5);
  const order = BOARD_IDS.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = (random() * (i + 1)) | 0;
    [order[i], order[j]] = [order[j], order[i]];
  }
  const two = [order[0], clubSponsors.find(x => x !== order[0]) || order[1]];
  const style = number % 3;
  boards.forEach(
    (board, i) =>
      (board.material.map = boardTexture(
        style === 2 ? two[i & 1] : style === 1 ? order[(i >> 1) % order.length] : order[i % order.length],
      )),
  );
}

/* ---------- the ground, under lights ---------- */
let suns = [];
let blades, crowdMat, hemi, dome;
let lamps = [];
const focus = new Vector3(42, 0, 0);

function buildStadium(grassImg, crowdImg) {
  armBoneIndexes = new Set(ARM_BONES.filter(n => n[0] !== 'c').map(n => BONE[n]));
  const random = seededRandom(7);
  const surface = (c, r = 0.85, o = {}) =>
    new THREE.MeshStandardMaterial({ color: linearColor(c), roughness: r, ...o });
  hemi = new THREE.HemisphereLight(0xffffff, 0, 1);
  scene.add(hemi);
  for (const castsShadow of [1, 1, 0, 0]) {
    const l = new THREE.DirectionalLight(0xffffff, 1);
    if (castsShadow) {
      l.castShadow = true;
      const c = l.shadow.camera;
      c.left = c.bottom = -10.5;
      c.right = c.top = 10.5;
      c.near = 5;
      c.far = 90;
      l.shadow.mapSize.set(2048, 2048);
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.018;
      l.shadow.radius = 2.2;
    }
    scene.add(l, l.target);
    suns.push(l);
  }
  dome = new THREE.Mesh(
    new THREE.SphereGeometry(230, 24, 16),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  dome.renderOrder = -9;
  scene.add(dome);
  const grassTexture = new THREE.Texture(grassImg);
  grassTexture.wrapS = grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.encoding = THREE.sRGBEncoding;
  grassTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  grassTexture.needsUpdate = true;
  const worn = new THREE.CanvasTexture(
    canvas(1024, 512, ctx => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 700; i++) {
        const x = random() * 1024;
        const y = random() * 512;
        const r = 8 + random() * 50;
        const k = random() > 0.5 ? 255 : 0;
        const q = ctx.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, `rgba(${k},${k},${k},.07)`);
        q.addColorStop(1, `rgba(${k},${k},${k},0)`);
        ctx.fillStyle = q;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }),
  );
  const pitchMaterial = surface('#ffffff', 0.93, { map: grassTexture, envMapIntensity: 0.35 });
  pitchMaterial.onBeforeCompile = shader => {
    shader.uniforms.wn = { value: worn };
    shader.vertexShader =
      'varying vec3 vW;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;',
      );
    shader.fragmentShader =
      'varying vec3 vW;uniform sampler2D wn;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
vec2 w = vW.xz;
vec3 a = mapTexelToLinear(texture2D(map, w/1.4)).rgb, b = mapTexelToLinear(texture2D(map, vec2(w.y, -w.x)/3.7+.37)).rgb, c2 = mapTexelToLinear(texture2D(map, w/11.3)).rgb;
vec3 g = mix(a, b, .42);
g *= .62+c2.g*1.9;
float st = smoothstep(-.06, .06, sin(w.x*3.14159/5.25));
g *= mix(.78, 1.13, st);
float n = texture2D(wn, w/vec2(110., 72.)+.5).r;
g *= .72+n*.56;
float d = length((w-vec2(51.2, 0.))/vec2(3.1, 2.9));
float mud = smoothstep(1.15, .2, d+(n-.5)*2.2+(a.g-.12)*1.4);
g = mix(g, vec3(.115, .082, .045)*(.6+a.g*5.), mud*.62);
if(abs(w.x)>56. || abs(w.y)>37.5)g *= .7;
diffuseColor.rgb *= g*vec3(1.05, .98, 1.1);
`,
      );
  };
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(170, 110), pitchMaterial);
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  scene.add(pitch);
  const lineMaterial = surface('#e9ece6', 0.9, {
    transparent: true,
    opacity: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    alphaMap: (() => {
      const t = new THREE.CanvasTexture(
        canvas(256, 256, ctx => {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 5200; i++) {
            ctx.fillStyle = `rgba(0,0,0,${random() * 0.6})`;
            ctx.fillRect(random() * 256, random() * 256, 1, 2 + random() * 5);
          }
        }),
      );
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    })(),
  });
  const uvw = (g, x, z) => {
    const p = g.attributes.position;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) + x) * 1.6, (p.getY(i) + z) * 1.6);
    }
  };
  const paintLine = (x, z, a, b) => {
    const g = new THREE.PlaneGeometry(a, b);
    uvw(g, x, z);
    const p = new THREE.Mesh(g, lineMaterial);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, 0.004, z);
    p.receiveShadow = true;
    scene.add(p);
  };
  const l = 0.12;
  paintLine(GOAL_LINE - l / 2, 0, l, 68);
  paintLine(0, 34, 105, l);
  paintLine(0, -34, 105, l);
  paintLine(0, 0, l, 68);
  paintLine(36, 0, l, 40.3);
  paintLine(44.2, 20.15, 16.5, l);
  paintLine(44.2, -20.15, 16.5, l);
  paintLine(47, 0, l, 18.3);
  paintLine(49.7, 9.15, 5.5, l);
  paintLine(49.7, -9.15, 5.5, l);
  for (const [g, x] of [
    [new THREE.CircleGeometry(0.12, 20), 41.5],
    [new THREE.RingGeometry(9.03, 9.15, 64, 1, Math.PI - 0.925, 1.85), 41.5],
  ]) {
    uvw(g, x, 0);
    const m = new THREE.Mesh(g, lineMaterial);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.005, 0);
    m.receiveShadow = true;
    scene.add(m);
  }

  // goal
  const whiteMaterial = surface('#cdd0d1', 0.4);
  const post = (r, h, x, y, z, ax) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), whiteMaterial);
    if (ax === 'z') {
      o.rotation.x = Math.PI / 2;
    }
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
    return o;
  };
  post(0.06, 2.5, GOAL_LINE - 0.06, 1.25, 3.72);
  post(0.06, 2.5, GOAL_LINE - 0.06, 1.25, -3.72);
  post(0.06, 7.56, GOAL_LINE - 0.06, 2.5, 0, 'z');
  for (const z of [3.72, -3.72]) {
    const o = post(0.025, 1.95, GOAL_LINE + 0.95, 2.28, z);
    o.rotation.z = Math.PI / 2 + 0.23;
    post(0.02, 2, GOAL_LINE + 1.9, 1, z);
  }
  const n = [];
  const bx = GOAL_LINE + 1.9;
  const sag = (u, v) => 0.16 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
  const N = 62;
  const M2 = 17;
  const quad = (P, nu, nv) => {
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j < nv; j++) {
        n.push(...P(i / nu, j / nv), ...P(i / nu, (j + 1) / nv));
      }
    }
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i < nu; i++) {
        n.push(...P(i / nu, j / nv), ...P((i + 1) / nu, j / nv));
      }
    }
  };
  quad((u, v) => [bx - sag(u, v) * 0.5, v * 2.02, -3.72 + u * 7.44], N, M2);
  quad((u, v) => [GOAL_LINE + 1.9 * v, 2.48 - 0.46 * v - sag(u, v) * 0.6, -3.72 + u * 7.44], N, 15);
  for (const s of [-1, 1]) {
    quad((u, v) => [GOAL_LINE + 1.9 * u, v * (2.48 - 0.46 * u), s * (3.72 - sag(u, v) * 0.4)], 15, M2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(n, 3));
  {
    const netMaterial = new THREE.LineBasicMaterial({ color: 0xdfe6ea, transparent: true, opacity: 0.36 });
    netMaterial.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, {
        T: {
          get value() {
            return replayTime.v;
          },
        },
        TP: {
          get value() {
            return cheerTime.v;
          },
        },
        ZP: {
          get value() {
            return netHitZ.v;
          },
        },
      });
      shader.vertexShader =
        'uniform float T,TP,ZP;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
#include <begin_vertex>
float free = smoothstep(0., .5, position.x-52.5)*smoothstep(0., .35, position.y);
float u = T-TP;
float hit = u>0.?exp(-u*2.6)*sin(u*17.-length(vec2(position.z-ZP, position.y-1.))*2.4):0.;
transformed.x += free*(.035*sin(T*2.1+position.z*1.3+position.y)+hit*.13*exp(-abs(position.z-ZP)*.45));
transformed.y += free*(.02*sin(T*2.7+position.z*2.)+hit*.05);
transformed.z += free*.03*sin(T*1.7+position.y*2.);
`,
        );
    };
    scene.add(new THREE.LineSegments(geometry, netMaterial));
  }

  // real blades near the incident, for the low cameras
  {
    const g = new THREE.BufferGeometry();
    const w = 0.0032;
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-w, 0, 0, w, 0, 0, -w * 0.7, 0.55, 0.12, w * 0.7, 0.55, 0.12, 0, 1, 0.42],
        3,
      ),
    );
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([0, 1, 0.15]).flat(), 3));
    g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const C = 46000;
    blades = new THREE.InstancedMesh(
      g,
      surface('#ffffff', 0.7, { side: THREE.DoubleSide, envMapIntensity: 0.4 }),
      C,
    );
    const m = new THREE.Matrix4();
    const q = new Quaternion();
    const p = new Vector3();
    const s = new Vector3();
    const c = new THREE.Color();
    for (let i = 0; i < C; i++) {
      const a = random() * 7;
      const r = 4.6 * Math.pow(random(), 0.62);
      p.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      q.setFromEuler(new THREE.Euler((random() - 0.5) * 0.7, random() * 7, (random() - 0.5) * 0.7));
      const h = 0.016 + random() * 0.017;
      s.set(1 + random(), h, h);
      blades.setMatrixAt(i, m.compose(p, q, s));
      const b = 0.5 + random() * 0.75;
      blades.setColorAt(i, c.setRGB(0.082 * b * (1 + random() * 0.5), 0.128 * b, 0.03 * b));
    }
    blades.receiveShadow = true;
    blades.frustumCulled = false;
    blades.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;',
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        `
#include <color_vertex>
vec3 wp = (modelMatrix*instanceMatrix*vec4(0., 0., 0., 1.)).xyz;
float ln = 0.;
#define SEG(cx,cz,hx,hz) ln=max(ln,step(abs(wp.x-(cx)),hx)*step(abs(wp.z-(cz)),hz));
SEG(${(GOAL_LINE - 0.06).toFixed(2)}, 0., .06, 34.) SEG(36., 0., .06, 20.15) SEG(47., 0., .06, 9.15) SEG(44.25, 20.15, 8.25, .06) SEG(44.25, -20.15, 8.25, .06) SEG(49.7, 9.15, 2.75, .06) SEG(49.7, -9.15, 2.75, .06) vColor.xyz *= mix(.8, 1.15, step(0., sin(wp.x*3.14159/5.25)));
vColor.xyz = mix(vColor.xyz, vec3(.62), ln*.85);
`,
      );
    };
    scene.add(blades);
  }

  // stands
  const concrete = surface('#34383d', 0.95);
  const steel = surface('#2a2f35', 0.6, { metalness: 0.4 });
  const roofMaterial = surface('#23282e', 0.8);
  const seats = [];
  let ai = 0;
  const stand = (x, z, len, ry) => {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    const bx = (a, b, e, u, y, v, m) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, e), m);
      const [p, q] = at(u, v);
      o.position.set(p, y, q);
      o.rotation.y = ry;
      scene.add(o);
      return o;
    };
    const rows = 13;
    const rise = 0.42;
    const run = 0.8;
    for (let r = 0; r < rows; r++) {
      bx(len, 1 + rise * r, run, 0, (1 + rise * r) / 2, -r * run - 1.2, concrete);
      for (let u = -len / 2 + 0.4; u < len / 2; u += 0.52) {
        if (Math.abs(((u + len / 2) % 11) - 5.5) > 5) {
          continue;
        }
        if (random() < 0.86) {
          const [p, q] = at(u + (random() - 0.5) * 0.12, -r * run - 1.15);
          seats.push([p, 1 + rise * r, q, ry]);
        }
      }
    }
    bx(len + 3, 0.35, rows * run + 3, 0, 9.6, (-rows * run) / 2 - 1.4, roofMaterial);
    bx(len + 3, 0.9, 0.3, 0, 9.5, 0.1, steel);
    bx(len, 10, 0.3, 0, 5, -rows * run - 1.8, steel);
    for (let u = -len / 2; u <= len / 2; u += 14) {
      bx(0.22, 9.5, 0.22, u, 4.7, -rows * run * 0.55, steel);
    }
    for (let u = -len / 2 + 6; u < len / 2; u += 9) {
      const o = bx(
        3.4,
        0.08,
        0.25,
        u,
        9.36,
        -3.6,
        new THREE.MeshBasicMaterial({ color: linearColor('#cfdcf2'), fog: false }),
      );
      o.position.y = 9.36;
    }
    for (let u = -len / 2 + 3.3; u < len / 2 - 2; u += 6.6) {
      const o = new THREE.Mesh(
        new THREE.PlaneGeometry(6.5, 0.95),
        new THREE.MeshBasicMaterial({
          map: boardTexture(BOARD_IDS[ai++ % BOARD_IDS.length]),
          color: new THREE.Color(0.74, 0.74, 0.74),
        }),
      );
      const [p, q] = at(u, 1.7);
      o.position.set(p, 0.5, q);
      o.rotation.y = ry;
      scene.add(o);
      boards.push(o);
      bx(6.5, 0.95, 0.12, u, 0.475, 1.6, steel);
    }
  };
  stand(12, -39.2, 96, 0);
  stand(12, 39.2, 96, Math.PI);
  stand(61, 0, 66, -Math.PI / 2);
  stand(-62, 0, 66, Math.PI / 2);

  // floodlight towers and corner flags
  const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  lamps.push(lampMaterial);
  for (const z of [-34, 34]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 8), whiteMaterial);
    p.position.set(GOAL_LINE, 0.75, z);
    p.castShadow = true;
    scene.add(p);
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.3),
      new THREE.MeshStandardMaterial({
        color: linearColor('#d3202c'),
        side: THREE.DoubleSide,
        roughness: 0.8,
      }),
    );
    f.position.set(GOAL_LINE - 0.22, 1.34, z);
    f.rotation.y = 0.3;
    scene.add(f);
  }
  for (const [x, z] of [
    [64, -46],
    [64, 46],
    [-64, -46],
    [-64, 46],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 30, 8), steel);
    p.position.set(x, 15, z);
    scene.add(p);
    const b = new THREE.Group();
    b.position.set(x, 31, z);
    for (let i = 0; i < 20; i++) {
      const q = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), lampMaterial);
      q.position.set(((i % 5) - 2) * 1.05, (((i / 5) | 0) - 1.5) * 1.05, 0.1);
      b.add(q);
    }
    b.lookAt(0, 0, 0);
    scene.add(b);
  }

  // the crowd is photographed from the same people, then seated
  // that was done once beforehand (tests/bake.js) and kept as a picture, which spares every phone the work
  const CROWD_COLUMNS = 12;
  const people = new THREE.Texture(crowdImg);
  people.encoding = THREE.sRGBEncoding;
  people.needsUpdate = true;
  for (let i = 0; i < 60; i++) {
    random();
  }
  const fanGeometry = new THREE.PlaneGeometry(1.04, 1.39);
  const fanCells = new Float32Array(seats.length * 2);
  fanGeometry.translate(0, 0.69, 0);
  crowdMat = new THREE.MeshBasicMaterial({ map: people, alphaTest: 0.45, side: THREE.DoubleSide });
  crowdMat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      T: {
        get value() {
          return replayTime.v;
        },
      },
      TP: {
        get value() {
          return cheerTime.v;
        },
      },
      LV: {
        get value() {
          return crowdLight.v;
        },
      },
    });
    shader.vertexShader =
      'attribute vec2 cell;uniform float T,TP;\n' +
      shader.vertexShader
        .replace(
          '#include <uv_vertex>',
          `
float r1 = fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.2)))*43758.5), r2 = fract(r1*91.7);
float up = step(TP-.25+r1*.7, T)*step(r2, .62);
vUv = (uv+vec2(cell.x, up))/vec2(${CROWD_COLUMNS}., 2.);
`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
transformed.x+=position.y*.045*sin(T*(1.5+r2*2.)+r1*30.);transformed.y+=up*(.24+.07*abs(sin(T*7.+r1*20.)))+.012*sin(T*3.+r2*20.);`,
        );
    shader.fragmentShader = 'uniform float LV;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
vec4 tx = texture2D(map, vUv, .6);
tx = mapTexelToLinear(tx);
diffuseColor *= vec4(tx.rgb/max(tx.a, .3)*LV, tx.a);
`,
    );
  };
  const fans = new THREE.InstancedMesh(fanGeometry, crowdMat, seats.length);
  const m = new THREE.Matrix4();
  const q = new Quaternion();
  const c = new THREE.Color();
  seats.forEach((s, i) => {
    q.setFromAxisAngle(new Vector3(0, 1, 0), s[3]);
    m.compose(new Vector3(s[0], s[1] - 0.18 + random() * 0.1, s[2]), q, new Vector3(1, 1, 1));
    fans.setMatrixAt(i, m);
    fanCells[i * 2] = (random() * CROWD_COLUMNS) | 0;
    fanCells[i * 2 + 1] = (random() * 2) | 0;
    const b = 0.75 + random() * 0.5;
    fans.setColorAt(i, c.setRGB(b, b, b * 1.06));
  });
  fanGeometry.setAttribute('cell', new THREE.InstancedBufferAttribute(fanCells, 2));
  fans.frustumCulled = false;
  scene.add(fans);
}

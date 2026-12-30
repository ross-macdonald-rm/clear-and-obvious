// Boots: one shape, seven colourings.

/* ---------- football boots ---------- */
// Our own design, built by the page: a knitted upper wrapped round the foot from the toe to a snug collar, a thin plate, and eleven studs that taper.
// It fills the space of the plain shoe it replaces. Calls are still measured on that shoe (raw.boots), so no answer can change.
// each row is one hoop round the foot, toe first: where it meets the sole (along, up), where it crosses the top (along, up), half width, and how square it is below
const BOOT_HOOPS = [
  [1, 0.024, 1, 0.0285, 0.003, 0.6],
  [0.988, 0.0212, 0.992, 0.034, 0.019, 0.55],
  [0.958, 0.0188, 0.965, 0.0405, 0.0315, 0.5],
  [0.9, 0.0158, 0.915, 0.0465, 0.0435, 0.45],
  [0.81, 0.0142, 0.835, 0.0535, 0.0535, 0.42],
  [0.69, 0.013, 0.755, 0.063, 0.0565, 0.42],
  [0.56, 0.0145, 0.675, 0.0765, 0.0525, 0.45],
  [0.43, 0.0165, 0.6, 0.0895, 0.0475, 0.48],
  [0.3, 0.016, 0.545, 0.1, 0.0445, 0.5],
  [0.17, 0.0145, 0.51, 0.1075, 0.0435, 0.55],
  [0.055, 0.0165, 0.49, 0.112, 0.0425, 0.7],
  [0.004, 0.034, 0.478, 0.1155, 0.042, 0.9],
  [-0.006, 0.06, 0.47, 0.119, 0.0415, 1],
  [0.012, 0.088, 0.462, 0.1225, 0.0405, 1],
  [0.034, 0.112, 0.456, 0.126, 0.0395, 1],
];

const STUDS = [
  [0.075, -0.56],
  [0.075, 0.56],
  [0.215, -0.62],
  [0.215, 0.62],
  [0.55, -0.7],
  [0.54, 0.72],
  [0.675, -0.8],
  [0.665, 0.8],
  [0.8, -0.7],
  [0.79, 0.72],
  [0.735, 0],
  [0.895, -0.36],
  [0.89, 0.4],
];

function bootGeometry(raw) {
  const f = raw.f;
  const n = f.length / 3;
  let zb = 9;
  let tz = -9;
  let yt = 0;
  const old = [];
  for (let i = 0; i < n; i++) {
    if (f[i * 3] > 0) {
      old.push(i);
      const z = f[i * 3 + 2];
      if (z < zb) {
        zb = z;
      }
      if (z > tz) {
        tz = z;
      }
      yt = Math.max(yt, f[i * 3 + 1]);
    }
  }
  const Lz = tz - zb;
  const sc = Lz / 0.283;
  const span = s => {
    let a = 9;
    let b = -9;
    for (const i of old) {
      if (Math.abs((f[i * 3 + 2] - zb) / Lz - s) < 0.06) {
        a = Math.min(a, f[i * 3]);
        b = Math.max(b, f[i * 3]);
      }
    }
    return [(a + b) / 2, (b - a) / 2];
  };
  const CX = [0.1, 0.62, 0.95].map(s => span(s)[0]);
  const mid = s =>
    s < 0.62 ? lerp(CX[0], CX[1], smoothstep(s, 0.1, 0.62)) : lerp(CX[1], CX[2], smoothstep(s, 0.62, 0.95));
  const wide = span(0.62)[1] / 0.0583;
  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];
  const foot = [];
  const add = (x, y, z, u, v, a, k = 0) => {
    pos.push(x, Math.max(0, y), z);
    uv.push(u, v);
    col.push(a, 255, 255, 255);
    foot.push(k);
    return pos.length / 3 - 1;
  };
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d); // a smooth line through the hoops
  const hoop = k => {
    const K = BOOT_HOOPS.length - 1;
    const i = Math.min(K - 1, k | 0);
    const t = k - i;
    const q = j => BOOT_HOOPS[clamp(j, 0, K)];
    const a = q(i - 1);
    const b = q(i);
    const c = q(i + 1);
    const d = q(i + 2);
    return b.map(
      (v, j) =>
        0.5 *
        (2 * v +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t +
          (3 * v - a[j] - 3 * c[j] + d[j]) * t * t * t),
    );
  };
  const K = BOOT_HOOPS.length - 1;
  const skin = (k, a) => {
    const [qs, qy, ts, ty, w, e] = hoop(k);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const up = smoothstep(k, 3, 11);
    const b = lerp(0.34, 0.5, up);
    const h = c > 0 ? b + (1 - b) * Math.pow(c, lerp(1.12, 1, up)) : b - b * Math.pow(-c, e < 0.8 ? 0.85 : 1);
    const x = Math.sign(s) * Math.pow(Math.abs(s), c > 0 ? lerp(0.96, 0.9, up) : e) * w * wide;
    let sa = lerp(qs, ts, h);
    let y = lerp(qy, ty, h);
    y -= 0.007 * smoothstep(k, 10, K) * Math.pow(Math.abs(s), 2);
    const p = [mid(sa) + x - 0.004 * smoothstep(h, 0.4, 1) * smoothstep(k, 3, 7), y * sc, zb + sa * Lz];
    return p;
  };
  const NK = 34;
  const NA = 32;
  const ring = [];
  for (let i = 0; i <= NK; i++) {
    const k = 0.02 + (K - 0.02) * Math.pow(i / NK, 0.94);
    const r = [];
    for (let j = 0; j <= NA; j++) {
      const a = -Math.PI + (2 * Math.PI * j) / NA;
      const p = skin(k, a);
      const d = Math.cos(a);
      r.push(add(...p, k / K, 0.2 + (0.8 * j) / NA, Math.round(255 * (d < -0.6 ? 0.55 : 1))));
    }
    ring.push(r);
  }
  for (let i = 0; i < NK; i++) {
    for (let j = 0; j < NA; j++) {
      quad(ring[i][j], ring[i][j + 1], ring[i + 1][j + 1], ring[i + 1][j]);
    }
  }
  {
    const p = skin(0.0, 0);
    const q = skin(0.0, Math.PI);
    const c = add((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2], 0, 0.6, 255);
    for (let j = 0; j < NA; j++) {
      idx.push(ring[0][j + 1], ring[0][j], c);
    }
  }

  // the collar turns in, so it has a thickness
  {
    const o = skin(K, 0);
    const q = skin(K, Math.PI);
    const cx = (o[0] + q[0]) / 2;
    const cz = (o[2] + q[2]) / 2;
    let last = ring[NK];
    for (const [s, dy, a] of [
      [0.965, 0.0014, 255],
      [0.92, -0.001, 170],
      [0.9, -0.012, 60],
    ]) {
      const r = [];
      for (let j = 0; j <= NA; j++) {
        const p = skin(K, -Math.PI + (2 * Math.PI * j) / NA);
        r.push(add(cx + (p[0] - cx) * s, p[1] + dy, cz + (p[2] - cz) * s, 0.93, 0.15, a));
      }
      for (let j = 0; j < NA; j++) {
        quad(last[j], last[j + 1], r[j + 1], r[j]);
      }
      last = r;
    }
  }

  // the plate: wide at the ball and heel, waisted between, with an edge that shows round the side
  const HW = [
    [0, 0.013],
    [0.02, 0.0235],
    [0.07, 0.0325],
    [0.16, 0.036],
    [0.28, 0.034],
    [0.4, 0.0335],
    [0.52, 0.0435],
    [0.63, 0.0525],
    [0.73, 0.0545],
    [0.83, 0.0505],
    [0.91, 0.041],
    [0.96, 0.029],
    [0.99, 0.014],
    [1, 0.004],
  ];
  const at = (T, s) => {
    let i = 0;
    while (i < T.length - 2 && s > T[i + 1][0]) {
      i++;
    }
    const a = T[i];
    const b = T[i + 1];
    return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1));
  };
  const SY = [
    [0, 0.0165],
    [0.05, 0.0128],
    [0.12, 0.0108],
    [0.25, 0.0112],
    [0.42, 0.0125],
    [0.56, 0.0108],
    [0.8, 0.0103],
    [0.9, 0.0112],
    [0.96, 0.0135],
    [1, 0.0195],
  ];
  const NS = 30;
  const X = [
    [-0.7, 0.0085],
    [-0.955, 0.0078],
    [-0.985, 0.0032],
    [-0.88, 0],
    [-0.42, 0],
    [0, 0.0011],
    [0.42, 0],
    [0.88, 0],
    [0.985, 0.0032],
    [0.955, 0.0078],
    [0.7, 0.0085],
  ];
  let was;
  for (let i = 0; i <= NS; i++) {
    const s = 0.5 - 0.5 * Math.cos((Math.PI * i) / NS);
    const w = at(HW, s) * wide;
    const y = at(SY, s) * sc;
    const r = X.map(([x, u], j) =>
      add(
        mid(s) + x * w,
        y + u * sc,
        zb + (0.012 + s * 0.97) * Lz,
        0.05,
        0.06,
        j < 3 || j > 7 ? 255 : 205,
        1,
      ),
    );
    if (was) {
      for (let j = 0; j < 10; j++) {
        quad(was[j], was[j + 1], r[j + 1], r[j]);
      }
    }

    // close the two ends
    if (!i || i === NS) {
      for (let j = 1; j < 10; j++) {
        if (i) {
          idx.push(r[0], r[j], r[j + 1]);
        } else {
          idx.push(r[0], r[j + 1], r[j]);
        }
      }
    }
    was = r;
  }

  // studs: a round foot flaring into the plate, blunt at the tip
  for (const [s, o] of STUDS) {
    const w = at(HW, s) * wide;
    const y = at(SY, s) * sc + 0.0012;
    const cx = mid(s) + o * w;
    const cz = zb + s * Lz;
    const N = 9;
    const rs = [
      [0.0088, y, 0.16],
      [0.0062, y * 0.72, 0.16],
      [0.0047, y * 0.12, 0.2],
      [0.0036, 0, 0.2],
    ].map(([r, h, u], q) =>
      Array.from({ length: N }, (_, j) => {
        const a = (2 * Math.PI * j) / N;
        return add(cx + Math.cos(a) * r * 0.86, h, cz + Math.sin(a) * r * 1.12, u, 0.06, q ? 255 : 190, 1);
      }),
    );
    for (let q = 0; q < 3; q++) {
      for (let j = 0; j < N; j++) {
        quad(rs[q][j], rs[q][(j + 1) % N], rs[q + 1][(j + 1) % N], rs[q + 1][j]);
      }
    }
    const c = add(cx, 0, cz, 0.2, 0.06, 255, 1);
    for (let j = 0; j < N; j++) {
      idx.push(rs[3][j], rs[3][(j + 1) % N], c);
    }
  }

  // laces: flat cords crossing the tongue, sitting just proud of it
  const cord = (k0, a0, k1, a1) => {
    const M = 7;
    let l;
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      const k = lerp(k0, k1, t);
      const a = lerp(a0, a1, t);
      const p = new Vector3(...skin(k, a));
      const u = new Vector3(...skin(k + 0.05, a)).sub(p).normalize();
      const v = new Vector3(...skin(k, a + 0.03)).sub(p).normalize();
      const nn = u.clone().cross(v).normalize();
      if (nn.y < 0) {
        nn.negate();
      }
      const lift = 0.0004 + 0.0022 * Math.sin(Math.PI * clamp(t * 1.04 - 0.02, 0, 1)) ** 0.4;
      const m = p.addScaledVector(nn, lift);
      const sd = nn.clone().cross(new Vector3(...skin(k1, a1)).sub(new Vector3(...skin(k0, a0))).normalize());
      const r = [
        [-0.0021, -0.0004],
        [-0.0011, 0.0012],
        [0.0011, 0.0012],
        [0.0021, -0.0004],
      ].map(([x, h]) =>
        add(m.x + sd.x * x + nn.x * h, m.y + sd.y * x + nn.y * h, m.z + sd.z * x + nn.z * h, 0.27, 0.06, 255),
      );
      if (l) {
        for (let j = 0; j < 3; j++) {
          quad(l[j], r[j], r[j + 1], l[j + 1]);
        }
      }
      l = r;
    }
  };
  for (let i = 0; i < 6; i++) {
    const k = 5.35 + i * 0.82;
    const w = 0.62 + i * 0.045;
    cord(k, -w, k + (i < 5 ? 0.42 : 0), w);
    if (i < 5) {
      cord(k, w, k + 0.42, -w);
    }
  }

  // weights come from the shoe underneath, so it bends at the ankle with the leg
  const N = pos.length / 3;
  const P = new Float32Array(N * 6);
  const si = new Uint8Array(N * 8);
  const sw = new Uint8Array(N * 8);
  const F = [BONE.footL, BONE.footR];
  const S = [BONE.shinL, BONE.shinR];
  const fw = old.map(i => {
    let w = 0;
    for (let j = 0; j < 4; j++) {
      if (raw.si[i * 4 + j] === F[0]) {
        w += raw.sw[i * 4 + j] / 255;
      }
    }
    return w;
  });
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    let w = 1;
    if (!foot[i] && y > 0.035) {
      let a = 0;
      let b = 0;
      old.forEach((o, j) => {
        const d = (f[o * 3] - x) ** 2 + (f[o * 3 + 1] - y) ** 2 + (f[o * 3 + 2] - z) ** 2;
        const q = 1 / (d + 4e-5) ** 2;
        a += q * fw[j];
        b += q;
      });
      w = a / b;
    }
    for (const m of [0, 1]) {
      const q = i + m * N;
      P[q * 3] = m ? -x : x;
      P[q * 3 + 1] = y;
      P[q * 3 + 2] = z;
      si[q * 4] = F[m];
      si[q * 4 + 1] = S[m];
      sw[q * 4] = Math.round(w * 255);
      sw[q * 4 + 1] = 255 - sw[q * 4];
    }
  }
  const I = new Uint16Array(idx.length * 2);
  idx.forEach((v, i) => {
    I[i] = v;
  });
  for (let i = 0; i < idx.length; i += 3) {
    I[idx.length + i] = idx[i] + N;
    I[idx.length + i + 1] = idx[i + 2] + N;
    I[idx.length + i + 2] = idx[i + 1] + N;
  }
  const geometry = new THREE.BufferGeometry();
  const A = (n, a, k, z) => geometry.setAttribute(n, new THREE.BufferAttribute(a, k, z));
  A('position', P, 3);
  A('uv', new Float32Array([...uv, ...uv]), 2);
  A('color', new Uint8Array([...col, ...col]), 4, true);
  A('skinIndex', si, 4);
  A('skinWeight', sw, 4, true);
  geometry.setIndex(new THREE.BufferAttribute(I, 1));
  geometry.computeVertexNormals();

  // the upper is closed under the foot: share the normals along that join
  const Q = geometry.attributes.normal.array;
  for (const m of [0, N]) {
    for (const r of ring) {
      const a = (r[0] + m) * 3;
      const b = (r[NA] + m) * 3;
      for (let j = 0; j < 3; j++) {
        Q[a + j] = Q[b + j] = (Q[a + j] + Q[b + j]) / 2;
      }
    }
  }
  return geometry;
}

// seven colourways: upper, fade at the heel, plate, stud tips, laces, collar
const BOOT_COLOURS = [
  ['#f4f5f3', '#22c7b8', '#17191c', '#22c7b8', '#f4f5f3', '#dfe3e2'],
  ['#17181b', '#d6322b', '#d6322b', '#f2f2ef', '#d9dadb', '#232529'],
  ['#e8f23a', '#17191c', '#17191c', '#e8f23a', '#17191c', '#cfd92c'],
  ['#1f55d8', '#0d1c4d', '#f2f3f3', '#ff6a2b', '#f2f3f3', '#173fa6'],
  ['#ff5a36', '#a3124b', '#f2f3f3', '#17191c', '#f2f3f3', '#e04623'],
  ['#dfe2e6', '#8d97a3', '#17191c', '#c9a24a', '#17191c', '#c6cbd1'],
  ['#ff4fa0', '#5b2bd0', '#f2f3f3', '#5b2bd0', '#f2f3f3', '#e23c8c'],
];

const bootMaterials = [];
let bootBump;

function bootMaterial(n) {
  const [up, fade, plate, tip, lace, rib] = BOOT_COLOURS[n];
  const W = 1024;
  const H = 640;
  const x = k => (k / 14) * W;
  const y = a => (1 - (0.2 + (0.8 * (a + Math.PI)) / (2 * Math.PI))) * H; // drawn flat: toe on the left, collar on the right, top of the foot along the middle row
  const eye = (ctx, s) => {
    ctx.beginPath();
    ctx.moveTo(x(4.7), y(0));
    ctx.quadraticCurveTo(x(4.75), y(s * 0.55), x(5.6), y(s * 0.62));
    ctx.lineTo(x(10.6), y(s * 0.86));
    ctx.lineTo(x(11), y(0));
    ctx.closePath();
  };
  const t = canvasTexture(
    canvas(W, H, ctx => {
      ctx.fillStyle = up;
      ctx.fillRect(0, 0, W, H);

      // colour comes in from the heel as a fade of small dots
      for (let k = 6.2; k < 14; k += 0.17) {
        for (let a = -3.1, q = 0; a < 3.1; a += 0.085, q++) {
          const h = Math.abs(a) / Math.PI;
          const d = smoothstep(k + h * 3.4, 9.3, 14.2);
          if (d < 0.02) {
            continue;
          }
          ctx.fillStyle = fade;
          ctx.beginPath();
          ctx.ellipse(x(k + (q % 2) * 0.085), y(a), d * 8.6, d * 8.6 * 1.15, 0, 0, 7);
          ctx.fill();
        }
      }
      for (const s of [1, -1]) {
        eye(ctx, s);
        ctx.fillStyle = rib;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.28)';
        ctx.lineWidth = 2;
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const k = 5.35 + i * 0.82;
          const a = s * (0.62 + i * 0.045);
          fillCircle(ctx, x(k), y(a), 5.5, 'rgba(0,0,0,.35)');
          fillCircle(ctx, x(k), y(a), 3.4, '#0b0c0d');
        }
      }

      // ribbed collar, a pull tab, a dark line where the upper meets the plate, and light wear on the toe
      ctx.fillStyle = rib;
      ctx.fillRect(x(12.3), 0, W, H * 0.8);
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      for (let a = -3.1; a < 3.1; a += 0.075) {
        ctx.fillRect(x(12.3), y(a), W, 2.2);
      }
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.fillRect(x(12.3) - 2, 0, 3, H * 0.8);
      ctx.fillStyle = plate;
      for (const s of [1, -1]) {
        ctx.fillRect(x(11.2), y(s * Math.PI) - (s < 0 ? 16 : 0), W, 16);
      }
      const lo = ctx.createLinearGradient(0, y(-1.75), 0, y(-2.6));
      lo.addColorStop(0, 'rgba(0,0,0,0)');
      lo.addColorStop(1, 'rgba(0,0,0,.3)');
      ctx.fillStyle = lo;
      ctx.fillRect(0, y(-1.75), x(10), 200);
      const l2 = ctx.createLinearGradient(0, y(1.75), 0, y(2.6));
      l2.addColorStop(0, 'rgba(0,0,0,0)');
      l2.addColorStop(1, 'rgba(0,0,0,.3)');
      ctx.fillStyle = l2;
      ctx.fillRect(0, 0, x(10), y(1.75));

      // swatches for the plate, stud, stud tip, lace and lining, along the bottom
      const sw = (u, w, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(u * W, H * 0.81, w * W, H * 0.19);
      };
      sw(0, 0.13, plate);
      sw(0.13, 0.05, plate);
      sw(0.18, 0.05, tip);
      sw(0.23, 0.09, lace);
      sw(0.32, 0.68, rib);
    }),
  );
  if (!bootBump) {
    bootBump = new THREE.CanvasTexture(
      canvas(W, H, ctx => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, W, H);
        for (let j = 0; j < H * 0.8; j += 4) {
          for (let i = ((j / 4) % 2) * 3; i < W; i += 6) {
            ctx.fillStyle = (i + j) % 5 ? '#8c8c8c' : '#747474';
            ctx.fillRect(i, j, 3, 2);
          }
        }

        // grip ridges where the ball is struck
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#c4c4c4';
        for (let i = 0; i < 9; i++) {
          for (const s of [1, -1]) {
            ctx.beginPath();
            for (let a = 0.25; a < 1.5; a += 0.1) {
              const k = 1.7 + i * 0.34 + a * a * 0.35;
              ctx.lineTo(x(k), y(s * a));
            }
            ctx.stroke();
          }
        }
        for (const s of [1, -1]) {
          eye(ctx, s);
          ctx.fillStyle = '#6a6a6a';
          ctx.fill();
          ctx.strokeStyle = '#d8d8d8';
          ctx.lineWidth = 5;
          ctx.stroke();
        }
        ctx.fillStyle = '#808080';
        ctx.fillRect(x(12.3), 0, W, H * 0.8);
        for (let a = -3.1; a < 3.1; a += 0.075) {
          ctx.fillStyle = '#b8b8b8';
          ctx.fillRect(x(12.3), y(a), W, 4);
        }
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, H * 0.8, W, H);
      }),
    );
    bootBump.anisotropy = 8;
  }
  const m = new THREE.MeshStandardMaterial({
    map: t,
    bumpMap: bootBump,
    bumpScale: 0.0012,
    roughness: 0.42,
    vertexColors: true,
    skinning: true,
  });
  m.onBeforeCompile = shader => {
    addBakedShade(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '');
  };
  return m;
}

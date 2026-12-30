// The club crests. Each is drawn in code on a sheet 200 units tall, centred on 0,0, so it stays sharp at any size.
// All of them are our own drawings. None is based on a real club's badge.
/* ---------- drawing tools ---------- */
const pathCache = {};
const cachedPath = d => pathCache[d] || (pathCache[d] = new Path2D(d));

const fillShape = (ctx, d, c) => {
  ctx.fillStyle = c;
  ctx.fill(cachedPath(d));
};

const strokeShape = (ctx, d, c, w) => {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke(cachedPath(d));
};

const mirrored = (ctx, f) => {
  for (const s of [1, -1]) {
    ctx.save();
    ctx.scale(s, 1);
    f(s);
    ctx.restore();
  }
};

const verticalGradient = (ctx, y0, y1, ...c) => {
  const q = ctx.createLinearGradient(0, y0, 0, y1);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  return q;
};

const horizontalGradient = (ctx, x0, x1, ...c) => {
  const q = ctx.createLinearGradient(x0, 0, x1, 0);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  return q;
};

const GOLD = ['#fbe9a6', '#d9a93a', '#8f6416'];

// bands of colour that follow the outline inwards, then the picture, then a soft light from the top left
function shield(ctx, d, bands, field, art) {
  const p = cachedPath(d);
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = field;
  ctx.fillRect(-110, -110, 220, 220);
  art();
  let w = bands.reduce((a, b) => a + b[0], 0);
  const total = w;
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = 'rgba(0,0,0,.28)';
  ctx.lineWidth = 2 * w + 3.4;
  ctx.stroke(p);
  for (const [t, c] of bands.slice().reverse()) {
    ctx.strokeStyle = c;
    ctx.lineWidth = 2 * w;
    ctx.stroke(p);
    w -= t;
  }
  const l = ctx.createLinearGradient(-70, -90, 70, 90);
  l.addColorStop(0, 'rgba(255,255,255,.2)');
  l.addColorStop(0.42, 'rgba(255,255,255,0)');
  l.addColorStop(0.6, 'rgba(0,0,0,0)');
  l.addColorStop(1, 'rgba(0,0,0,.24)');
  ctx.fillStyle = l;
  ctx.fillRect(-110, -110, 220, 220);
  ctx.restore();
  return total;
}

const crestFont = (z, w = 800) => `${w} ${z}px ${CONDENSED}`;

// lettering round an ellipse. a is where the middle of the word sits; under turns it to read along the bottom
function textOnEllipse(ctx, t, rx, ry, a, z, c, { under = 0, gap = 0.1, w = 800 } = {}) {
  ctx.save();
  ctx.font = crestFont(z, w);
  ctx.fillStyle = c;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const s = under ? -1 : 1;
  const L = [...t].map(q => ctx.measureText(q).width + z * gap);
  const go = (b, d) => {
    for (let i = 0; i < 4; i++) {
      b += d / 4 / Math.hypot(rx * Math.sin(b), ry * Math.cos(b));
    }
    return b;
  };
  let b = go(a, (-s * L.reduce((x, y) => x + y, 0)) / 2);
  [...t].forEach((q, i) => {
    b = go(b, (s * L[i]) / 2);
    ctx.save();
    ctx.translate(rx * Math.cos(b), ry * Math.sin(b));
    ctx.rotate(Math.atan2(Math.sin(b) / ry, Math.cos(b) / rx) + (under ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(q, 0, z * 0.04);
    ctx.restore();
    b = go(b, (s * L[i]) / 2);
  });
  ctx.restore();
}

// a folded ribbon with lettering on it. bend lifts or drops the middle
function ribbon(
  ctx,
  t,
  {
    y = 60,
    w = 150,
    h = 26,
    bend = 8,
    c = '#fff',
    back = '#bbb',
    edge = '#111',
    ink = '#111',
    z = 19,
    tail = 16,
    gap = 0.08,
  },
) {
  const x = w / 2;
  const at = u => y + bend * (1 - (u / x) ** 2);
  const band = `M${-x} ${y - h / 2}Q0 ${y - h / 2 + bend * 2} ${x} ${y - h / 2}V${y + h / 2}Q0 ${y + h / 2 + bend * 2} ${-x} ${y + h / 2}Z`;
  const s = bend >= 0 ? -1 : 1;
  const o = h * 0.34 * s;
  mirrored(ctx, () => {
    const d = `M${x - 9} ${y - h / 2 + o}L${x + tail} ${y - h / 2 + o - bend * 0.25}L${x + tail - 8} ${y + o - bend * 0.12}L${x + tail} ${y + h / 2 + o - bend * 0.25}L${x - 9} ${y + h / 2 + o}Z`;
    strokeShape(ctx, d, edge, 3.4);
    fillShape(ctx, d, back);
    const f =
      s < 0
        ? `M${x} ${y - h / 2}L${x - 9} ${y - h / 2 + o}V${y - h / 2 + 3}Z`
        : `M${x} ${y + h / 2}L${x - 9} ${y + h / 2 + o}V${y + h / 2 - 3}Z`;
    strokeShape(ctx, f, edge, 2.4);
    fillShape(ctx, f, edge);
  });
  strokeShape(ctx, band, edge, 3.6);
  fillShape(ctx, band, c);
  ctx.save();
  ctx.clip(cachedPath(band));
  ctx.fillStyle = horizontalGradient(
    ctx,
    -x,
    x,
    'rgba(0,0,0,.26)',
    'rgba(0,0,0,0)',
    'rgba(255,255,255,.22)',
    'rgba(0,0,0,0)',
    'rgba(0,0,0,.26)',
  );
  ctx.fillRect(-x, y - 60, w, 120);
  ctx.restore();
  ctx.save();
  ctx.font = crestFont(z);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let L = [...t].map(q => ctx.measureText(q).width + z * gap);
  const all = L.reduce((a, b) => a + b, 0);
  const f = Math.min(1, (w - 15) / all);
  z *= f;
  L = L.map(q => q * f);
  ctx.font = crestFont(z);
  let u = -L.reduce((a, b) => a + b, 0) / 2;
  [...t].forEach((q, i) => {
    u += L[i] / 2;
    ctx.save();
    ctx.translate(u, at(u));
    ctx.rotate(Math.atan((-2 * bend * u) / x / x));
    ctx.fillText(q, 0, z * 0.05);
    ctx.restore();
    u += L[i] / 2;
  });
  ctx.restore();
}

const rays = (ctx, x, y, n, r, c, off = 0) => {
  ctx.fillStyle = c;
  for (let i = 0; i < n; i++) {
    const a = ((i + off) * 2 * Math.PI) / n;
    const b = a + Math.PI / n;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r);
    ctx.fill();
  }
};

const waves = (ctx, y, n, c, w = 3, x = 100, dy = 9) => {
  for (let k = 0; k < n; k++) {
    strokePath(ctx, c, w, () => {
      const s = k & 1 ? 7 : 0;
      for (let u = -x - 14 + s; u < x; u += 28) {
        ctx.moveTo(u, y + k * dy);
        ctx.quadraticCurveTo(u + 7, y + k * dy - 6, u + 14, y + k * dy);
        ctx.quadraticCurveTo(u + 21, y + k * dy + 5, u + 28, y + k * dy);
      }
    });
  }
};

// a star cut like a gem: each point has a light side and a dark side
const facetedStar = (g, x, y, R, r, n, lo, hi, off = 0) => {
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2 + off;
    const h = Math.PI / n;
    const p = (t, q) => [x + Math.cos(t) * q, y + Math.sin(t) * q];
    fillPolygon(g, [[x, y], p(a, R), p(a - h, r)], hi);
    fillPolygon(g, [[x, y], p(a, R), p(a + h, r)], lo);
  }
};

// an old laced leather ball
// twisted rope along a path
const rope = (ctx, d, w, c, ink) => {
  strokeShape(ctx, d, ink, w + 2.4);
  strokeShape(ctx, d, c, w);
  ctx.save();
  ctx.setLineDash([1.6, w * 0.72]);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = ink;
  ctx.lineWidth = w;
  ctx.stroke(cachedPath(d));
  ctx.restore();
};

// the hand that drew the Chipping Vale crest, which is the same one in VAR Room
const SEWN_WIDTH = 512;
const SEWN_HEIGHT = 608;

function sewingKit(ctx) {
  const HF = '"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif';
  const P = s => new Path2D(s);
  const K = {
    P,
    f: (p, c) => {
      ctx.fillStyle = c;
      ctx.fill(typeof p === 'string' ? P(p) : p);
    },
    s: (p, w, c, cap) => {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.lineCap = cap || 'round';
      ctx.stroke(typeof p === 'string' ? P(p) : p);
    },
    both: f => {
      f();
      ctx.save();
      ctx.translate(SEWN_WIDTH, 0);
      ctx.scale(-1, 1);
      f();
      ctx.restore();
    },
    disc: (x, y, r, c) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    },
    oval: (x, y, a, b, c, t = 0) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, t, 0, 7);
      ctx.fill();
    },
    fade: (y0, y1, a, b) => {
      const q = ctx.createLinearGradient(0, y0, 0, y1);
      q.addColorStop(0, a);
      q.addColorStop(1, b);
      return q;
    },
    // the body of the crest: field first, then rings of border from the outside in
    frame: (shape, field, rings, draw) => {
      const p = typeof shape === 'string' ? P(shape) : shape;
      ctx.save();
      ctx.fillStyle = rings[0][1];
      ctx.fill(p);
      ctx.restore();
      ctx.save();
      ctx.clip(p);
      ctx.fillStyle = field;
      ctx.fillRect(0, 0, SEWN_WIDTH, SEWN_HEIGHT);
      if (draw) {
        draw();
      }
      let w = rings.reduce((a, r) => a + r[0], 0);
      for (const r of [...rings].reverse()) {
        K.s(p, w * 2, r[1]);
        w -= r[0];
      }

      // light catches the top of the raised edge
      ctx.save();
      ctx.translate(0, 3);
      K.s(p, 4, 'rgba(255,255,255,.38)');
      ctx.restore();
      ctx.save();
      ctx.translate(0, -3);
      K.s(p, 4, 'rgba(0,0,0,.3)');
      ctx.restore();
      ctx.restore();
    },
    font: (z, w = 900) => (ctx.font = `${w} ${z}px ${HF}`),
    text: (t, x, y, z, c, o) => {
      K.font(z);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (o) {
        ctx.lineWidth = o[0];
        ctx.strokeStyle = o[1];
        ctx.strokeText(t, x, y);
      }
      ctx.fillStyle = c;
      ctx.fillText(t, x, y);
    },
    // lettering round a circle; dir 1 reads along the top, -1 along the bottom
    arc: (t, x, y, r, z, c, dir = 1, sp = 3) => {
      K.font(z);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c;
      const w = [...t].map(q => ctx.measureText(q).width + sp);
      const W = w.reduce((a, b) => a + b, 0);
      let a = -W / 2 / r;
      [...t].forEach((q, i) => {
        const m = a + w[i] / 2 / r;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(dir * m);
        ctx.translate(0, -dir * r);
        ctx.fillText(q, 0, 0);
        ctx.restore();
        a += w[i] / r;
      });
    },
    // a scroll with folded tails, sagging by d in the middle, and the name set along it
    scroll: (t, y, w, h, z, c, ink, back, d = 26) => {
      const x0 = 256 - w / 2;
      const x1 = 256 + w / 2;
      const q = o => `M${x0} ${y + o} Q256 ${y + o + d * 2} ${x1} ${y + o}`;
      const band = `M${x0} ${y} Q256 ${y + d * 2} ${x1} ${y} L${x1} ${y + h} Q256 ${y + h + d * 2} ${x0} ${y + h}Z`;
      K.both(() => {
        const tail = `M${x0 + 34} ${y - 14} L${x0 - 30} ${y - 30} L${x0 - 12} ${y - 30 + h * 0.5} L${x0 - 30} ${y - 30 + h} L${x0 + 34} ${y + h - 10}Z`;
        K.s(tail, 12, ink);
        K.f(tail, back);
        K.f(`M${x0 + 34} ${y + h - 10} L${x0} ${y + h} L${x0 + 34} ${y + h + 10}Z`, ink);
      });
      K.s(band, 13, ink);
      K.f(band, c);
      K.s(q(6), 2.5, back);
      K.s(q(h - 6), 2.5, back);
      K.font(z);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const ch = [...t];
      const W = ch.map(k => ctx.measureText(k).width + 1.5);
      const T = W.reduce((a, b) => a + b, 0);
      let x = 256 - T / 2;
      ch.forEach((k, i) => {
        const m = x + W[i] / 2;
        const u = (m - x0) / w;
        ctx.save();
        ctx.translate(m, y + h / 2 + 1 + 4 * d * u * (1 - u));
        ctx.rotate(Math.atan((4 * d * (1 - 2 * u)) / w));
        ctx.fillText(k, 0, 0);
        ctx.restore();
        x += W[i];
      });
    },
    star: (x, y, r, c) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const q = i % 2 ? r * 0.42 : r;
        ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
    },
    // thread: fine slanted stitches over everything already sewn
    thread: () => {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.lineCap = 'butt';
      for (let i = -SEWN_HEIGHT; i < SEWN_WIDTH; i += 5) {
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(255,255,255,.10)';
        ctx.beginPath();
        ctx.moveTo(i, SEWN_HEIGHT);
        ctx.lineTo(i + SEWN_HEIGHT * 0.5, 0);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,.13)';
        ctx.beginPath();
        ctx.moveTo(i + 2.5, SEWN_HEIGHT);
        ctx.lineTo(i + 2.5 + SEWN_HEIGHT * 0.5, 0);
        ctx.stroke();
      }
      ctx.restore();
    },
  };
  return K;
}

/* ---------- the crests ---------- */
const CRESTS = {
  // the linen town: a damask flower and two weaver's shuttles, over a tower-top skyline
  EEA(ctx) {
    const K = '#141416';
    const C = '#8f1b30';
    const W = '#f4f4f2';
    shield(
      ctx,
      'M-82 -92Q0 -106 82 -92V18C80 58 40 84 0 100C-40 84 -80 58 -82 18Z',
      [
        [4, K],
        [3.6, W],
        [2.6, C],
      ],
      W,
      () => {
        for (let i = -2; i < 3; i++) {
          ctx.fillStyle = K;
          ctx.fillRect(i * 34 - 8.5, -60, 17, 170);
        }
        ctx.fillStyle = K;
        ctx.fillRect(-100, -110, 200, 51);
        ctx.fillStyle = C;
        ctx.fillRect(-100, -59, 200, 4);
        ctx.font = crestFont(28);
        ctx.fillStyle = W;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if ('letterSpacing' in ctx) {
          ctx.letterSpacing = '2px';
        }
        ctx.fillText('EAST END', 1, -75);
      },
    );

    // shuttles, crossed, each with a bobbin of claret thread
    mirrored(ctx, () => {
      ctx.save();
      ctx.translate(0, 0);
      ctx.rotate(0.86);
      const d = 'M-68 0C-50 -13 50 -13 68 0C50 13 -50 13 -68 0Z';
      strokeShape(ctx, d, K, 8);
      fillShape(ctx, d, verticalGradient(ctx, -12, 12, '#f3c873', '#c98a34', '#8a5719'));
      strokeShape(ctx, d, W, 1.6);
      for (const x of [-41, 41]) {
        ctx.fillStyle = K;
        ctx.fillRect(x - 13, -5.4, 26, 10.8);
        ctx.fillStyle = '#c33a50';
        ctx.fillRect(x - 11, -3.8, 22, 7.6);
        for (let i = -9; i < 11; i += 3.4) {
          ctx.fillStyle = '#7a1226';
          ctx.fillRect(x + i, -3.8, 1, 7.6);
        }
      }
      ctx.restore();
    });

    // the flower
    fillCircle(ctx, 0, 0, 35, K);
    fillCircle(ctx, 0, 0, 32, W);
    for (const [n, r, w, c, e, o] of [
      [8, 30, 10.5, C, '#5e0f1f', 0],
      [8, 21, 8, '#c33a50', '#7a1226', Math.PI / 8],
    ]) {
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.rotate(o + (i * 2 * Math.PI) / n);
        const d = `M0 0C${w} ${-r * 0.35} ${w} ${-r * 0.8} 0 ${-r}C${-w} ${-r * 0.8} ${-w} ${-r * 0.35} 0 0Z`;
        fillShape(ctx, d, c);
        strokeShape(ctx, d, e, 1.3);
        strokePath(ctx, '#ffffff55', 1, () => {
          ctx.moveTo(0, -r * 0.3);
          ctx.lineTo(0, -r * 0.82);
        });
        ctx.restore();
      }
    }
    fillCircle(ctx, 0, 0, 7.4, K);
    fillCircle(ctx, 0, 0, 5.8, '#f0c25a');
    for (let i = 0; i < 8; i++) {
      fillCircle(ctx, Math.cos((i * Math.PI) / 4) * 3.4, Math.sin((i * Math.PI) / 4) * 3.4, 0.9, '#8a5719');
    }
    ribbon(ctx, 'ATHLETIC', {
      y: 60,
      w: 118,
      h: 25,
      bend: 7,
      c: W,
      back: '#c9ccd1',
      edge: K,
      ink: C,
      z: 22,
      tail: 16,
    });
  },

  // the swing bridge over the ship canal, against a red sunrise
  TRA(ctx) {
    const K = '#141416';
    const R = '#c4141f';
    shield(
      ctx,
      'M-80 -94H80V14C78 56 38 82 0 100C-38 82 -78 56 -80 14Z',
      [
        [4, K],
        [3.6, '#fff'],
        [2.6, K],
      ],
      R,
      () => {
        rays(ctx, 0, 6, 20, 150, '#e2313a');
        fillCircle(ctx, 0, 4, 27, '#fff');
        fillCircle(ctx, 0, 4, 22.5, '#f6c453');
        ctx.fillStyle = verticalGradient(ctx, 18, 70, '#2b2d33', K);
        ctx.fillRect(-90, 20, 180, 90);
        waves(ctx, 29, 5, '#fff', 2.2, 90, 8);

        // lattice span
        const top = x => -46 + Math.abs(x) * 0.52;
        const T = [-66, -49, -32, -16, 0, 16, 32, 49, 66];
        strokePath(ctx, K, 10, () => {
          ctx.moveTo(-90, 14);
          ctx.lineTo(90, 14);
          ctx.moveTo(-68, 12);
          T.forEach(x => ctx.lineTo(x, top(x)));
          ctx.lineTo(68, 12);
        });
        for (const [c, w] of [
          [K, 6.4],
          ['#fff', 2.9],
        ]) {
          strokePath(ctx, c, w, () => {
            T.forEach((x, i) => {
              ctx.moveTo(x, 12);
              ctx.lineTo(x, top(x));
              if (i < 4) {
                ctx.moveTo(x, 12);
                ctx.lineTo(T[i + 1], top(T[i + 1]));
              }
              if (i > 4) {
                ctx.moveTo(x, 12);
                ctx.lineTo(T[i - 1], top(T[i - 1]));
              }
            });
          });
        }
        strokePath(ctx, '#fff', 4.6, () => {
          ctx.moveTo(-68, 12);
          T.forEach(x => ctx.lineTo(x, top(x)));
          ctx.lineTo(68, 12);
          ctx.moveTo(-90, 14);
          ctx.lineTo(90, 14);
        });
        fillPolygon(
          ctx,
          [
            [-13, 19],
            [13, 19],
            [17, 38],
            [-17, 38],
          ],
          K,
        );
        fillPolygon(
          ctx,
          [
            [-10, 19],
            [10, 19],
            [13.4, 35],
            [-13.4, 35],
          ],
          '#fff',
        );
        ctx.fillStyle = K;
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(-13, 23 + i * 4.4, 26, 1.1);
        }
        ctx.fillStyle = K;
        ctx.fillRect(-90, -100, 180, 42);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-90, -58, 180, 3.4);
        ctx.font = crestFont(26);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if ('letterSpacing' in ctx) {
          ctx.letterSpacing = '2px';
        }
        ctx.fillText('TRAFFORD', 1, -71);
      },
    );
    ribbon(ctx, 'ROVERS', {
      y: 56,
      w: 112,
      h: 25,
      bend: 7,
      c: '#fff',
      back: '#c9ccd1',
      edge: K,
      ink: R,
      z: 23,
      tail: 17,
    });
  },

  // a worker bee on honeycomb
  EAS(ctx) {
    const N = '#14294f';
    const S = '#7ab8e0';
    shield(
      ctx,
      'M0 -100L88 -50V50L0 100L-88 50V-50Z',
      [
        [4, N],
        [4, '#fff'],
        [2.6, N],
      ],
      S,
      () => {
        for (let r = -6; r < 7; r++) {
          for (let q = -5; q < 6; q++) {
            const x = q * 24 + (r & 1 ? 12 : 0);
            const y = r * 20.8;
            fillPolygon(
              ctx,
              Array.from({ length: 6 }, (_, i) => {
                const a = (i * Math.PI) / 3 + Math.PI / 6;
                return [x + Math.cos(a) * 12.4, y + Math.sin(a) * 12.4];
              }),
              (q * 3 + r * 5) % 4 ? '#8cc5e8' : '#a6d4ef',
            );
          }
        }
      },
    );
    ctx.save();
    ctx.translate(0, -14);
    mirrored(ctx, () => {
      strokeShape(ctx, 'M8 -22Q24 -34 27 -46M10 -6Q34 0 40 14M10 2Q30 14 32 34M4 -40Q9 -56 19 -61', N, 3.6);
      fillCircle(ctx, 20, -61.5, 3, N);
      for (const [d, v] of [
        [
          'M6 -18C22 -48 62 -58 71 -42C78 -26 40 -8 8 -10Z',
          'M8 -14C30 -34 52 -42 66 -40M8 -13C32 -24 52 -26 66 -32M30 -27L40 -20M46 -36L54 -26',
        ],
        ['M7 -8C32 -14 57 -4 54 10C50 22 22 10 7 0Z', 'M8 -5C26 -4 40 2 50 9M27 -3L32 7'],
      ]) {
        strokeShape(ctx, d, N, 4.4);
        fillShape(ctx, d, verticalGradient(ctx, -55, 20, '#ffffff', '#d5ebf8'));
        strokeShape(ctx, v, '#7fa9c8', 1.4);
      }
    });
    fillShape(ctx, 'M0 -58C12 -58 15 -48 13 -40C10 -33 -10 -33 -13 -40C-15 -48 -12 -58 0 -58Z', N);
    mirrored(ctx, () => {
      ctx.beginPath();
      ctx.ellipse(7.6, -47, 3, 5, 0.35, 0, 7);
      ctx.fillStyle = '#fff';
      ctx.fill();
    });
    fillCircle(ctx, 0, -22, 17.5, N);
    fillCircle(ctx, 0, -22, 14.4, '#d9992a');
    for (let i = 0; i < 26; i++) {
      const a = (i * 2 * Math.PI) / 26;
      strokePath(ctx, '#f7d374', 1.6, () => {
        ctx.moveTo(Math.cos(a) * 7, -22 + Math.sin(a) * 7);
        ctx.lineTo(Math.cos(a) * 13, -22 + Math.sin(a) * 13);
      });
    }
    fillCircle(ctx, 0, -22, 6, '#8a5a14');
    const ab = 'M0 -9C21 -9 25 12 20 30C15 47 5 56 0 62C-5 56 -15 47 -20 30C-25 12 -21 -9 0 -9Z';
    strokeShape(ctx, ab, N, 6);
    fillShape(ctx, ab, horizontalGradient(ctx, -22, 22, '#f9d56c', '#eeb02f', '#c98516'));
    ctx.save();
    ctx.clip(cachedPath(ab));
    for (const y of [5, 19, 33, 46]) {
      strokePath(ctx, N, 6.6, () => {
        ctx.moveTo(-28, y - 4);
        ctx.quadraticCurveTo(0, y + 7, 28, y - 4);
      });
    }
    ctx.restore();
    strokeShape(ctx, 'M-12 0C-17 12 -16 26 -11 36', 'rgba(255,255,255,.55)', 2.6);
    ctx.restore();
    ribbon(ctx, 'EASTLANDS CITY', {
      y: 52,
      w: 150,
      h: 26,
      bend: 8,
      c: N,
      back: '#0b1833',
      edge: '#fff',
      ink: '#fff',
      z: 21,
      tail: 17,
    });
  },

  // the glasshouse in the park
  STP(ctx) {
    const R = '#b8111b';
    const D = '#6e0a12';
    const C = '#fff6e2';
    shield(
      ctx,
      'M-76 94V-20C-74 -66 -40 -92 0 -100C40 -92 74 -66 76 -20V94Z',
      [
        [3.6, D],
        [3.6, C],
        [2.6, D],
      ],
      verticalGradient(ctx, -100, 100, '#cf1c27', '#990d16'),
      () => {
        rays(ctx, 0, 30, 28, 150, 'rgba(255,255,255,.055)');

        // lawn and steps
        fillShape(ctx, 'M-90 62Q0 48 90 62V110H-90Z', '#2c6b45');
        for (let i = 0; i < 7; i++) {
          strokePath(ctx, '#3b8256', 2.4, () => {
            ctx.moveTo(-90 + i * 4, 70 + i * 5);
            ctx.quadraticCurveTo(0, 57 + i * 5, 90 - i * 4, 70 + i * 5);
          });
        }
      },
    );
    textOnEllipse(ctx, 'STANLEY PARK', 58, 66, -Math.PI / 2, 20, C, { gap: 0.12 });
    ctx.save();
    ctx.translate(0, 7);
    const glass = verticalGradient(ctx, -50, 50, '#ffffff', '#cfe6ee', '#8fb9c9');
    mirrored(ctx, () => {
      const w = 'M20 50V6C40 4 54 14 57 28V50Z';
      strokeShape(ctx, w, D, 5);
      fillShape(ctx, w, glass);
      strokeShape(ctx, 'M29 50V6M38 50V9M47 50V14.5M20 27H56M20 38H57', D, 1.7);
    });
    const dome = 'M-27 50V-8C-27 -27 -14 -39 0 -43C14 -39 27 -27 27 -8V50Z';
    strokeShape(ctx, dome, D, 6);
    fillShape(ctx, dome, glass);
    strokeShape(
      ctx,
      'M0 -43V50M-27 -8H27M-27 2H27M-25 -19H25M0 -43C-9 -36 -14 -24 -14 -8V50M0 -43C9 -36 14 -24 14 -8V50M-27 26H27',
      D,
      1.8,
    );
    fillShape(ctx, 'M-9 50V26C-9 17 9 17 9 26V50Z', D);
    fillShape(ctx, 'M-6.4 50V26.5C-6.4 20 6.4 20 6.4 26.5V50Z', '#f6cf6a');
    strokeShape(ctx, 'M0 21V50', D, 1.8);
    fillShape(ctx, 'M-6 -42H6L4 -50H-4Z', D);
    fillShape(ctx, 'M-4.3 -43.4H4.3L2.9 -48.6H-2.9Z', C);
    strokeShape(ctx, 'M0 -50V-57', D, 2.4);
    fillCircle(ctx, 0, -54.5, 3.4, D);
    fillCircle(ctx, 0, -54.5, 2.2, '#f6cf6a');
    for (const [y, w] of [
      [50, 64],
      [55, 70],
    ]) {
      ctx.fillStyle = D;
      ctx.fillRect(-w, y - 1.4, 2 * w, 7);
      ctx.fillStyle = C;
      ctx.fillRect(-w + 1.6, y, 2 * w - 3.2, 3.8);
    }
    ctx.restore();

    // a rose bed either side
    mirrored(ctx, () => {
      for (const [x, y, r] of [
        [48, 58, 5.4],
        [59, 62, 5],
        [39, 63, 4.6],
      ]) {
        fillCircle(ctx, x - 4, y + 4, 4, '#1d4e31');
        fillCircle(ctx, x + 4, y + 4, 4, '#1d4e31');
        fillCircle(ctx, x, y, r, D);
        fillCircle(ctx, x, y, r - 1.1, '#e8414b');
        strokePath(ctx, '#ffd4d0', 1, () => {
          ctx.arc(x, y, r * 0.4, 0.3, 4.4);
        });
      }
    });
    ribbon(ctx, 'FOOTBALL CLUB', {
      y: 78,
      w: 132,
      h: 22,
      bend: -5,
      c: C,
      back: '#d8c79e',
      edge: D,
      ink: R,
      z: 18,
      tail: 14,
      gap: 0.12,
    });
  },

  // the lamp at the top of the hill
  HIG(ctx) {
    const N = '#132257';
    const R = '#c61a24';
    shield(
      ctx,
      'M-78 -84Q-39 -98 0 -98Q39 -98 78 -84V22C76 62 38 86 0 100C-38 86 -76 62 -78 22Z',
      [
        [3.6, N],
        [3.6, '#f0c95a'],
        [2.6, N],
      ],
      verticalGradient(ctx, -100, 60, '#0c1740', '#24397f'),
      () => {
        rays(ctx, 0, -37, 24, 150, 'rgba(246,205,98,.2)');
        const q = ctx.createRadialGradient(0, -37, 4, 0, -37, 62);
        q.addColorStop(0, 'rgba(255,226,140,.85)');
        q.addColorStop(1, 'rgba(255,226,140,0)');
        ctx.fillStyle = q;
        ctx.fillRect(-90, -110, 180, 150);

        // terraces up the hill
        mirrored(ctx, () => {
          for (let i = 0; i < 5; i++) {
            const x = 16 + i * 13.4;
            const y = 26 - i * -3.6;
            ctx.fillStyle = '#080f2c';
            ctx.fillRect(x - 1.2, y - 19, 15.8, 44);
            ctx.fillStyle = i & 1 ? '#e9ddc9' : '#b9544a';
            ctx.fillRect(x, y - 15, 13.4, 40);
            fillPolygon(
              ctx,
              [
                [x - 1, y - 14],
                [x + 6.7, y - 23],
                [x + 14.4, y - 14],
              ],
              '#2b3350',
            );
            ctx.fillStyle = '#ffd978';
            ctx.fillRect(x + 2.6, y - 9.6, 3, 5);
            ctx.fillRect(x + 7.8, y - 9.6, 3, 5);
            ctx.fillStyle = '#3a2230';
            ctx.fillRect(x + 4.8, y, 4, 9);
          }
        });
        fillPolygon(
          ctx,
          [
            [-100, 54],
            [0, 10],
            [100, 54],
            [100, 110],
            [-100, 110],
          ],
          N,
        );
        fillPolygon(
          ctx,
          [
            [-100, 58],
            [0, 14],
            [100, 58],
            [100, 110],
            [-100, 110],
          ],
          R,
        );
        fillPolygon(
          ctx,
          [
            [-100, 72],
            [0, 28],
            [100, 72],
            [100, 83],
            [0, 39],
            [-100, 83],
          ],
          '#fff',
        );
        fillPolygon(
          ctx,
          [
            [-100, 94],
            [0, 50],
            [100, 94],
            [100, 105],
            [0, 61],
            [-100, 105],
          ],
          '#fff',
        );
      },
    );

    // the lamp itself
    const G = horizontalGradient(ctx, -16, 16, ...GOLD);
    strokeShape(ctx, 'M0 18V-20', N, 9);
    strokeShape(ctx, 'M0 18V-20', '#f3d37a', 4.4);
    strokeShape(ctx, 'M-15 -11H15', N, 7);
    strokeShape(ctx, 'M-15 -11H15', '#f3d37a', 3);
    for (const x of [-15.5, 15.5]) {
      fillCircle(ctx, x, -11, 3.6, N);
      fillCircle(ctx, x, -11, 2.2, '#f3d37a');
    }
    for (const [w, y, h] of [
      [9, 14, 5],
      [13, 18, 6],
    ]) {
      ctx.fillStyle = N;
      ctx.fillRect(-w - 1.6, y - 1.6, 2 * w + 3.2, h + 3.2);
      ctx.fillStyle = G;
      ctx.fillRect(-w, y, 2 * w, h);
    }
    const L = 'M-11 -21L-19 -52H19L11 -21Z';
    strokeShape(ctx, L, N, 6);
    fillShape(ctx, L, verticalGradient(ctx, -52, -21, '#fff8dc', '#ffd764'));
    strokeShape(ctx, 'M-4 -21L-6.5 -52M4 -21L6.5 -52', N, 2);
    fillShape(ctx, 'M0 -46C7 -38 6 -29 0 -27C-6 -29 -7 -38 0 -46Z', '#fff');
    fillShape(ctx, 'M0 -40C4 -35 3 -30 0 -29C-3 -30 -4 -35 0 -40Z', '#f08a24');
    const cap = 'M-23 -52C-20 -62 -8 -66 -5 -73H5C8 -66 20 -62 23 -52Z';
    strokeShape(ctx, cap, N, 5);
    fillShape(ctx, cap, G);
    strokeShape(ctx, 'M-22 -53H22', '#fbe9a6', 2);
    fillCircle(ctx, 0, -77, 5.2, N);
    fillCircle(ctx, 0, -77, 3.4, '#f3d37a');
    ribbon(ctx, 'HIGHBURY ATHLETIC', {
      y: 62,
      w: 156,
      h: 26,
      bend: 9,
      c: '#fff',
      back: '#c9cede',
      edge: N,
      ink: N,
      z: 19.5,
      tail: 16,
      gap: 0.06,
    });
  },

  // a compass star, for the club at the end of the road
  FUL(ctx) {
    const B = '#1440a8';
    const D = '#0a2260';
    shield(
      ctx,
      'M0 -100C22 -66 58 -24 92 0C58 24 22 66 0 100C-22 66 -58 24 -92 0C-58 -24 -22 -66 0 -100Z',
      [
        [4, D],
        [3.4, '#f0c95a'],
        [2.4, D],
      ],
      B,
      () => {
        rays(ctx, 0, 0, 32, 150, '#1b4dc0');
      },
    );
    fillCircle(ctx, 0, 0, 66, '#f0c95a');
    fillCircle(ctx, 0, 0, 63.6, D);
    fillCircle(ctx, 0, 0, 61, '#fff');
    fillCircle(ctx, 0, 0, 41.5, D);
    fillCircle(ctx, 0, 0, 39.4, '#f0c95a');
    fillCircle(ctx, 0, 0, 37.6, B);
    textOnEllipse(ctx, 'FULHAM ROAD', 50.6, 50.6, -Math.PI / 2, 18.5, D, { gap: 0.13 });
    textOnEllipse(ctx, 'FOOTBALL CLUB', 50.6, 50.6, Math.PI / 2, 14.5, B, { under: 1, gap: 0.14 });
    for (const x of [-1, 1]) {
      fillStar(ctx, x * 50.8, 3, 5.4, '#c9a227');
    }

    // ring of degrees, then two stars
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24;
      const r = i % 4 ? 34.6 : 32;
      strokePath(ctx, '#a9c0f5', i % 4 ? 0.9 : 1.5, () => {
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * 36.4, Math.sin(a) * 36.4);
      });
    }
    facetedStar(ctx, 0, 0, 27, 8.5, 4, '#c3cede', '#ffffff', Math.PI / 4);
    facetedStar(ctx, 0, 0, 35.5, 8.5, 4, '#b07d1e', '#fbe08c');
    fillCircle(ctx, 0, 0, 5.6, D);
    fillCircle(ctx, 0, 0, 3.8, '#fff');
    for (const s of [-1, 1]) {
      facetedStar(ctx, 0, s * 80, 8.6, 3.7, 5, '#c9962c', '#fbe08c');
    }
    mirrored(ctx, () => {
      strokeShape(ctx, 'M71 0H82', '#f0c95a', 2.4);
      fillPolygon(
        ctx,
        [
          [78, -4.4],
          [84.6, 0],
          [78, 4.4],
        ],
        '#f0c95a',
      );
    });
  },

  // the old oak with seven branches
  SEV(ctx) {
    const N = '#14204a';
    const G = '#f0c95a';
    shield(
      ctx,
      'M-62 -72H-34L0 -100L34 -72H62V34C60 66 32 86 0 100C-32 86 -60 66 -62 34Z',
      [
        [3.6, N],
        [3.6, '#fff'],
        [2.6, N],
      ],
      verticalGradient(ctx, -100, 100, '#2a3f8a', '#131f4a'),
      () => {
        rays(ctx, 0, -18, 28, 150, 'rgba(255,255,255,.05)');
        fillShape(ctx, 'M-80 44Q0 28 80 44V110H-80Z', '#0c1534');
      },
    );

    // trunk, limbs and roots
    const tr =
      'M-7 44C-5 26 -8 14 -9 4C-16 -8 -28 -14 -38 -16L-37 -20C-24 -19 -15 -14 -9 -8C-10 -22 -18 -34 -25 -42L-21 -45C-12 -36 -6 -27 -3 -18L-2 -56H2L3 -18C6 -27 12 -36 21 -45L25 -42C18 -34 10 -22 9 -8C15 -14 24 -19 37 -20L38 -16C28 -14 16 -8 9 4C8 14 5 26 7 44C14 49 24 50 34 49C24 56 13 55 6 52C4 57 3 62 0 66C-3 62 -4 57 -6 52C-13 55 -24 56 -34 49C-24 50 -14 49 -7 44Z';
    strokeShape(ctx, tr, N, 5);
    const leaf = (x, y, a, s, c) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.scale(s, s);
      fillShape(
        ctx,
        'M0 9C-2 7 -3 6 -6 6C-4 4 -5 2 -8 0C-5 -1 -5 -4 -6 -7C-3 -6 -2 -8 0 -12C2 -8 3 -6 6 -7C5 -4 5 -1 8 0C5 2 4 4 6 6C3 6 2 7 0 9Z',
        c,
      );
      ctx.restore();
    };
    const C = [
      [0, -58],
      [-24, -46],
      [24, -46],
      [-40, -21],
      [40, -21],
      [-17, -22],
      [17, -22],
    ];
    for (const [x, y] of C) {
      for (const c of [N, 0]) {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + Math.PI / 6;
          leaf(
            x + Math.cos(a) * 8.6,
            y + Math.sin(a) * 8.2,
            a + Math.PI / 2,
            c ? 1.12 : 0.8,
            c || (Math.sin(a - 0.6) > 0 ? '#b9c6e2' : '#ffffff'),
          );
        }
      }
    }
    fillShape(ctx, tr, horizontalGradient(ctx, -34, 34, '#ffffff', '#e6ebf6', '#aebbd8'));
    strokeShape(ctx, 'M-2.4 40C-1 24 -3 10 -3 0M2.6 38C2 26 3 14 4 6', '#8d9cc0', 1.4);
    for (const [x, y] of C) {
      fillCircle(ctx, x, y, 6.6, N);
      fillShape(
        ctx,
        `M${x - 4} ${y - 1}C${x - 4} ${y + 3.4} ${x - 1.2} ${y + 5} ${x} ${y + 7}C${x + 1.2} ${y + 5} ${x + 4} ${y + 3.4} ${x + 4} ${y - 1}Z`,
        G,
      );
      fillShape(
        ctx,
        `M${x - 4.9} ${y - 0.6}C${x - 4.9} ${y - 5.6} ${x + 4.9} ${y - 5.6} ${x + 4.9} ${y - 0.6}Z`,
        '#c08a2a',
      );
    }
    ribbon(ctx, 'SEVEN SISTERS', {
      y: 63,
      w: 134,
      h: 24,
      bend: 8,
      c: '#fff',
      back: '#c3cbe0',
      edge: N,
      ink: N,
      z: 20,
      tail: 16,
      gap: 0.09,
    });
  },

  // the great arched bridge at night
  TYN(ctx) {
    const K = '#121316';
    const S = '#8fd0ee';
    shield(
      ctx,
      'M0 -97A97 97 0 0 1 0 97A97 97 0 0 1 0 -97Z',
      [
        [3.4, K],
        [3.4, '#fff'],
      ],
      K,
      () => {},
    );
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 61, 0, 7);
    ctx.clip();
    ctx.fillStyle = verticalGradient(ctx, -60, 30, '#ffffff', '#bfe3f4');
    ctx.fillRect(-70, -70, 140, 140);
    rays(ctx, 0, 16, 28, 90, 'rgba(143,208,238,.4)');

    // far bank
    ctx.fillStyle = '#7f95a3';
    for (const [x, w, h] of [
      [-60, 9, 16],
      [-50, 7, 22],
      [-42, 10, 14],
      [-31, 6, 25],
      [-24, 10, 12],
      [-12, 8, 17],
      [-3, 5, 29],
      [3, 10, 13],
      [14, 7, 20],
      [22, 11, 14],
      [34, 6, 24],
      [41, 9, 15],
      [51, 10, 19],
    ]) {
      ctx.fillRect(x, 16 - h, w, h + 4);
    }
    ctx.fillStyle = verticalGradient(ctx, 18, 62, '#2f7fa6', '#123a52');
    ctx.fillRect(-70, 18, 140, 60);
    waves(ctx, 28, 4, S, 2.2, 70, 9);
    const y0 = 26;
    const A = (x, r, h) => y0 - h * Math.sqrt(Math.max(0, 1 - (x / r) ** 2));
    const arc = (r, h) => {
      for (let x = -r; x <= r; x += 2) {
        if (x === -r) {
          ctx.moveTo(x, A(x, r, h));
        } else {
          ctx.lineTo(x, A(x, r, h));
        }
      }
      ctx.lineTo(r, y0);
    };
    const span = (c, a, b) => {
      strokePath(ctx, c, a, () => arc(47, 66));
      strokePath(ctx, c, a, () => arc(41, 54));
      strokePath(ctx, c, b, () => {
        for (let i = 0; i <= 18; i++) {
          const t = (Math.PI * (i + 0.5)) / 19;
          const u = (Math.PI * (i + 1)) / 19;
          const v = (Math.PI * i) / 19;
          ctx.moveTo(-Math.cos(v) * 47, y0 - Math.sin(v) * 66);
          ctx.lineTo(-Math.cos(t) * 41, y0 - Math.sin(t) * 54);
          ctx.lineTo(-Math.cos(u) * 47, y0 - Math.sin(u) * 66);
        }
      });
      strokePath(ctx, c, b, () => {
        for (let x = -35; x <= 35; x += 7) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, A(x, 41, 54));
        }
      });
    };
    span(K, 5.6, 3.6);
    span('#3e8f6d', 2.6, 1.4);
    ctx.fillStyle = K;
    ctx.fillRect(-70, -4, 140, 9);
    ctx.fillStyle = '#3e8f6d';
    ctx.fillRect(-70, -2.4, 140, 5.6);
    ctx.fillStyle = '#d9efe5';
    ctx.fillRect(-70, -2.4, 140, 1.3);
    ctx.fillStyle = K;
    for (let x = -66; x < 70; x += 6) {
      ctx.fillRect(x, -1, 1, 4);
    }
    mirrored(ctx, () => {
      ctx.fillStyle = K;
      ctx.fillRect(40, -20, 19, 48);
      ctx.fillStyle = horizontalGradient(ctx, 42, 57, '#f3ecdc', '#c9bda3');
      ctx.fillRect(42, -18, 15, 45);
      ctx.fillStyle = K;
      ctx.fillRect(39, -23, 21, 4.6);
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(40.6, -21.6, 17.8, 2.2);
      ctx.fillStyle = '#5a5342';
      for (const y of [-13, 8]) {
        for (const x of [45, 51]) {
          ctx.fillRect(x, y, 3, 8);
        }
      }
      for (let y = -1; y < 26; y += 6) {
        ctx.fillStyle = 'rgba(60,50,30,.35)';
        ctx.fillRect(42, y, 15, 0.8);
      }
    });
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 61, 0, 7);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    rope(ctx, 'M0 -88A88 88 0 0 1 0 88A88 88 0 0 1 0 -88Z', 3.4, '#fff', K);
    textOnEllipse(ctx, 'TYNESIDE UNITED', 73.5, 73.5, -Math.PI / 2, 20.5, '#fff', { gap: 0.14 });
    textOnEllipse(ctx, 'FOOTBALL CLUB', 73.5, 73.5, Math.PI / 2, 16, S, { under: 1, gap: 0.18 });
    mirrored(ctx, () => facetedStar(ctx, 71.5, 20, 6.4, 2.8, 5, '#aeb6bd', '#fff'));
  },

  // the stag of the old park
  WIT(ctx) {
    const C = '#6d1432';
    const D = '#3c0819';
    const G = '#f0c95a';
    shield(
      ctx,
      'M-84 -92C-64 -78 -42 -78 -28 -88C-18 -84 -8 -90 0 -98C8 -90 18 -84 28 -88C42 -78 64 -78 84 -92C74 -44 92 36 0 100C-92 36 -74 -44 -84 -92Z',
      [
        [3.6, D],
        [3.6, G],
        [2.6, D],
      ],
      C,
      () => {
        ctx.fillStyle = horizontalGradient(ctx, 0, 90, '#a9d6f1', '#7fb9de');
        ctx.fillRect(0, -110, 110, 220);
        ctx.save();
        ctx.beginPath();
        ctx.rect(-110, -110, 110, 220);
        ctx.clip();
        for (let y = -100; y < 100; y += 13) {
          ctx.fillStyle = 'rgba(255,255,255,.05)';
          ctx.fillRect(-110, y, 110, 6.5);
        }
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, -110, 110, 220);
        ctx.clip();
        for (let y = -100; y < 100; y += 13) {
          ctx.fillStyle = 'rgba(255,255,255,.18)';
          ctx.fillRect(0, y, 110, 6.5);
        }
        ctx.restore();
      },
    );
    ctx.save();
    ctx.translate(0, 3);

    // antlers
    const an =
      'M7 -21C9 -33 20 -34 31 -42C44 -52 46 -66 41 -79C49 -72 53 -62 51 -52C56 -56 59 -62 59 -69C65 -56 60 -43 48 -36C40 -31 27 -27 22 -24C18 -21 15 -18 13 -14ZM22 -36C18 -45 18 -54 23 -63C25 -54 27 -47 33 -43ZM33 -42C30 -53 30 -62 34 -72C38 -62 40 -54 42 -51ZM12 -24C8 -31 8 -38 12 -45C14 -38 17 -33 22 -30Z';
    mirrored(ctx, s => {
      strokeShape(ctx, an, D, 5);
      fillShape(ctx, an, verticalGradient(ctx, -80, -14, '#fff3c4', '#e0b04a', '#a87420'));
    });

    // ears, neck, head
    mirrored(ctx, s => {
      const e = 'M13 -10C22 -20 36 -22 46 -18C42 -7 29 1 15 2Z';
      strokeShape(ctx, e, D, 5);
      fillShape(ctx, e, s < 0 ? '#f4ead8' : '#d6c5a8');
      fillShape(ctx, 'M19 -7C26 -14 34 -16 40 -15C35 -8 27 -3 19 -3Z', '#b98b6c');
    });
    const nk = 'M-17 18C-22 34 -31 42 -36 46C-24 52 -12 62 0 78C12 62 24 52 36 46C31 42 22 34 17 18Z';
    strokeShape(ctx, nk, D, 5);
    fillShape(ctx, nk, horizontalGradient(ctx, -34, 34, '#fffaf0', '#e8dcc3', '#b39d78'));
    strokeShape(
      ctx,
      'M-22 42L-17 34M-14 50L-10 38M-5 60L-3 44M5 60L3 44M14 50L10 38M22 42L17 34',
      '#8f7852',
      2,
    );
    const hd =
      'M0 -23C9 -23 16 -19 18 -9C20 2 14 13 11 24C10 33 8 41 0 42C-8 41 -10 33 -11 24C-14 13 -20 2 -18 -9C-16 -19 -9 -23 0 -23Z';
    strokeShape(ctx, hd, D, 5);
    fillShape(ctx, hd, '#fffaf0');
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -60, 60, 140);
    ctx.clip();
    fillShape(ctx, hd, '#dccbab');
    ctx.restore();
    fillShape(ctx, 'M0 -17C5 -11 6 2 5 15L0 26L-5 15C-6 2 -5 -11 0 -17Z', 'rgba(150,112,66,.38)');
    mirrored(ctx, () => {
      fillShape(ctx, 'M7 -3C10 -7 15 -7 17 -4C15 1 10 2 7 -3Z', D);
      fillCircle(ctx, 12.6, -3.6, 1.1, '#fff');
      strokeShape(ctx, 'M6 -9C10 -12 15 -12 17 -9', '#8f7852', 1.8);
      strokeShape(ctx, 'M12 5C11 12 9 18 8 24', '#a88d62', 1.6);
    });
    fillShape(ctx, 'M-8 27C-5 23 5 23 8 27C7 34 3 36 0 36C-3 36 -7 34 -8 27Z', D);
    mirrored(ctx, () => fillCircle(ctx, 4, 29, 1.4, '#c98f8f'));
    strokeShape(ctx, 'M0 36V39M-5 40Q0 38 5 40', D, 1.6);
    ctx.restore();
    facetedStar(ctx, 0, -70, 10, 4.2, 5, '#c9962c', '#fbe08c');
    ribbon(ctx, 'WITTON PARK', {
      y: 59,
      w: 124,
      h: 24,
      bend: -7,
      c: '#fff',
      back: '#cfd6de',
      edge: D,
      ink: C,
      z: 21.5,
      tail: 17,
      gap: 0.1,
    });
  },

  // the tower and the thistle
  GOR(ctx) {
    const M = '#6b1226';
    const D = '#33060f';
    const G = '#f0c95a';
    shield(
      ctx,
      'M-80 -90Q0 -76 80 -90C88 10 62 70 0 100C-62 70 -88 10 -80 -90Z',
      [
        [3.6, D],
        [3.6, G],
        [2.6, D],
      ],
      verticalGradient(ctx, -90, 90, '#86192f', '#560c1c'),
      () => {
        for (let i = -9; i < 10; i++) {
          strokePath(ctx, 'rgba(255,255,255,.07)', 1.2, () => {
            ctx.moveTo(i * 13, -100);
            ctx.lineTo(i * 13, 100);
            ctx.moveTo(-100, i * 13);
            ctx.lineTo(100, i * 13);
          });
        }
        for (const [c, w] of [
          [D, 24],
          ['#f6efe2', 19],
        ]) {
          strokePath(ctx, c, w, () => {
            ctx.moveTo(-100, -96);
            ctx.lineTo(90, 100);
            ctx.moveTo(100, -96);
            ctx.lineTo(-90, 100);
          });
        }
      },
    );
    const st = horizontalGradient(ctx, -34, 34, '#f8e3a4', '#dcae49', '#96691c');
    const tw = 'M-31 44L-27 -14H-34V-44H-22V-36H-12V-44H12V-36H22V-44H34V-14H27L31 44Z';

    // small turret behind, with flag
    const t2 = 'M-11 -40V-62H-14V-74H-7V-69H-3.5V-74H3.5V-69H7V-74H14V-62H11V-40Z';
    strokeShape(ctx, t2, D, 5);
    fillShape(ctx, t2, st);
    fillShape(ctx, 'M-3 -46V-56C-3 -60 3 -60 3 -56V-46Z', D);
    strokeShape(ctx, tw, D, 6);
    fillShape(ctx, tw, st);
    ctx.save();
    ctx.clip(cachedPath(tw));
    ctx.strokeStyle = 'rgba(74,44,6,.55)';
    ctx.lineWidth = 1.3;
    for (let r = 0, y = -44; y < 46; y += 8, r++) {
      ctx.beginPath();
      ctx.moveTo(-40, y);
      ctx.lineTo(40, y);
      for (let x = -40 + (r & 1 ? 8 : 0); x < 40; x += 16) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 8);
      }
      ctx.stroke();
    }
    ctx.restore();
    strokeShape(ctx, 'M-34 -14H34', D, 3);
    strokeShape(ctx, 'M-33 -16.6H33', '#fbe9a6', 1.6);
    mirrored(ctx, () => {
      fillShape(ctx, 'M13 -3H17V-10C17 -12 13 -12 13 -10Z', D);
      fillShape(ctx, 'M14 14H18V5C18 3 14 3 14 5Z', D);
      strokeShape(ctx, 'M12.4 10H19.6', D, 1.8);
    });
    fillShape(ctx, 'M-13 44V22C-13 6 13 6 13 22V44Z', D);
    strokeShape(ctx, 'M-13 44V22C-13 6 13 6 13 22V44', '#fbe9a6', 1.8);
    ctx.save();
    ctx.clip(cachedPath('M-11 44V22C-11 9 11 9 11 22V44Z'));
    strokeShape(ctx, 'M-6.6 0V38M0 0V38M6.6 0V38M-14 20H14M-14 28H14', '#c98f3c', 1.9);
    ctx.restore();

    // thistles
    mirrored(ctx, () => {
      strokeShape(ctx, 'M44 40C46 26 47 16 48 6', D, 5.4);
      strokeShape(ctx, 'M44 40C46 26 47 16 48 6', '#4f9a5d', 2.8);
      const lf = 'M46 28C52 20 58 21 63 13C64 22 60 30 46 34ZM46 27C40 20 36 22 33 16C33 25 37 31 45 33Z';
      strokeShape(ctx, lf, D, 3.4);
      fillShape(ctx, lf, '#4f9a5d');
      const fl = 'M40 -9L37 -24L43 -17L45 -28L48.5 -18L53 -28L54 -17L60 -23L56.5 -8Z';
      strokeShape(ctx, fl, D, 3.6);
      fillShape(ctx, fl, '#b98be0');
      strokeShape(ctx, 'M44 -10L42 -17M48.5 -10V-21M53 -10L55 -17', '#7a4bab', 1.4);
      fillCircle(ctx, 48.3, -1, 10.2, D);
      fillCircle(ctx, 48.3, -1, 8.2, '#4f9a5d');
      strokeShape(ctx, 'M42 -5L55 4M42 3L54.6 -6M48.3 -8V7', '#2c6639', 1.4);
    });
    ribbon(ctx, 'GORGIE ATHLETIC', {
      y: 53,
      w: 140,
      h: 25,
      bend: 9,
      c: '#fff8ea',
      back: '#d5c6a8',
      edge: D,
      ink: M,
      z: 20,
      tail: 16,
      gap: 0.07,
    });
  },

  // the anchor and rope of the port
  LEI(ctx) {
    const E = '#0d6b38';
    const D = '#04331a';
    const G = '#f0c95a';
    shield(
      ctx,
      'M0 -100C46 -100 78 -56 78 0C78 56 46 100 0 100C-46 100 -78 56 -78 0C-78 -56 -46 -100 0 -100Z',
      [
        [3.4, D],
        [3.4, '#fff'],
      ],
      D,
      () => {},
    );
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 66, 0, 0, 7);
    ctx.clip();
    ctx.fillStyle = verticalGradient(ctx, -66, 66, '#1d9553', E, '#075029');
    ctx.fillRect(-60, -70, 120, 140);
    rays(ctx, 0, -6, 28, 100, 'rgba(255,255,255,.06)');
    ctx.fillStyle = '#0a4f8a00';
    waves(ctx, 36, 4, 'rgba(255,255,255,.75)', 2.4, 60, 9);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 66, 0, 0, 7);
    ctx.strokeStyle = G;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    rope(
      ctx,
      'M0 -90.6C41 -90.6 69 -51 69 0C69 51 41 90.6 0 90.6C-41 90.6 -69 51 -69 0C-69 -51 -41 -90.6 0 -90.6Z',
      3.2,
      G,
      D,
    );
    textOnEllipse(ctx, 'LEITH ALBION', 57, 77.5, -Math.PI / 2, 19.5, '#fff', { gap: 0.14 });
    textOnEllipse(ctx, 'FOOTBALL CLUB', 57, 77.5, Math.PI / 2, 14, G, { under: 1, gap: 0.16 });

    // anchor
    const an =
      'M-4.6 -30H4.6L5.6 35C16 33 24 26 27 15L20.5 17L31 -1L38.5 18L32.6 16C29 33 17 45 0 51C-17 45 -29 33 -32.6 16L-38.5 18L-31 -1L-20.5 17L-27 15C-24 26 -16 33 -5.6 35Z';
    const bar =
      'M-22 -27C-22 -31 -17 -31 -16 -28.6H16C17 -31 22 -31 22 -27C22 -23 17 -23 16 -25.4V-21.6H-16V-25.4C-17 -23 -22 -23 -22 -27Z';
    ctx.beginPath();
    ctx.arc(0, -41, 9, 0, 7);
    ctx.strokeStyle = D;
    ctx.lineWidth = 9.4;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4.8;
    ctx.stroke();
    strokeShape(ctx, an, D, 5);
    fillShape(ctx, an, '#fff');
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -60, 60, 130);
    ctx.clip();
    fillShape(ctx, an, '#c9dbd0');
    ctx.restore();
    strokeShape(ctx, bar, D, 4.4);
    fillShape(ctx, bar, verticalGradient(ctx, -31, -21, ...GOLD));
    rope(
      ctx,
      'M7 -41C20 -40 23 -30 12 -20C2 -12 -14 -10 -13 0C-12 9 12 6 13 17C14 26 -4 26 -14 28',
      3.6,
      '#f3d690',
      '#5b3d0c',
    );

    // the shank passes over the rope twice
    ctx.save();
    ctx.beginPath();
    ctx.rect(-8, -9, 16, 11);
    ctx.rect(-8, 20, 16, 9);
    ctx.clip();
    strokeShape(ctx, an, D, 5);
    fillShape(ctx, an, '#fff');
    ctx.beginPath();
    ctx.rect(0, -60, 60, 130);
    ctx.clip();
    fillShape(ctx, an, '#c9dbd0');
    ctx.restore();
    mirrored(ctx, () => facetedStar(ctx, 57, 22, 5.6, 2.4, 5, '#c9962c', '#fbe08c'));
  },

  CHV(ctx) {
    const k = sewingKit(ctx);
    const GOLD = '#e5b23c';
    const CREAM = '#f6f1e2';
    ctx.save();
    ctx.scale(200 / 580, 200 / 580);
    ctx.translate(-256, -303);
    ctx.lineJoin = 'round';
    const N = '#14274b';
    const B = '#3fa0e2';
    const S =
      'M256 18 C330 18 398 34 456 62 L456 300 C456 430 372 528 256 588 C140 528 56 430 56 300 L56 62 C114 34 182 18 256 18Z';
    k.frame(
      S,
      k.fade(30, 420, '#ffffff', '#b9def5'),
      [
        [24, N],
        [7, GOLD],
        [4, N],
      ],
      () => {
        k.f('M0 372 C90 300 170 322 256 358 C340 316 430 306 512 356 L512 608 L0 608Z', '#5b9fd6');
        k.f('M0 410 C110 356 190 372 270 404 C360 372 440 372 512 400 L512 608 L0 608Z', '#1f4f8f');
        k.f(
          'M284 392 C214 414 226 438 282 458 C346 482 320 520 190 608 L420 608 C420 520 420 486 366 452 C316 424 300 412 306 392Z',
          CREAM,
        );
        k.f(
          'M290 400 C236 416 242 434 294 454 C362 482 346 520 236 608 L392 608 C402 520 398 488 350 454 C306 428 292 414 302 400Z',
          B,
        );
      },
    );

    // branch
    k.s('M104 352 C170 338 250 344 330 330 C356 326 384 312 404 296', 20, N);
    k.s('M104 352 C170 338 250 344 330 330 C356 326 384 312 404 296', 11, GOLD);
    k.f('M372 312 C388 280 414 270 430 272 C428 296 406 314 376 320Z', '#1f4f8f');

    // kingfisher: tail, breast, back, wing, head, bill
    const body =
      'M176 190 C176 146 212 116 256 118 C300 120 324 152 322 190 C342 232 344 288 310 326 C290 344 250 344 230 322 C206 296 200 250 200 226 C184 218 176 206 176 190Z';
    const bill = 'M190 158 L78 178 L78 184 L188 192Z';
    k.s('M300 316 L352 396 L318 404 L276 330Z', 12, N);
    k.f('M300 316 L352 396 L318 404 L276 330Z', '#1b62b0');
    k.s(bill, 13, N);
    k.f(bill, '#2b2f38');
    k.f('M184 178 L82 182 L188 192Z', '#d8543a');
    k.s(body, 14, N);
    k.f(body, '#ff6b4a');
    k.f(
      'M176 190 C176 146 212 116 256 118 C300 120 324 152 322 190 C300 176 268 190 250 186 C222 180 200 178 176 176Z',
      '#1f78cf',
    );
    k.f('M322 188 C342 232 344 288 310 326 C286 312 256 262 262 214 C278 196 306 190 322 188Z', '#1f78cf');
    k.f('M318 214 C330 250 330 288 308 314 C292 292 280 258 284 226Z', '#5cc4ee');
    k.f('M250 190 C276 184 296 188 300 206 C282 218 258 214 246 204Z', CREAM);
    k.f('M184 200 C204 202 222 206 232 222 C220 230 206 230 200 226 C190 220 186 212 184 200Z', CREAM);
    for (const [x, y] of [
      [214, 138],
      [238, 130],
      [262, 130],
      [286, 140],
      [226, 150],
      [252, 146],
      [276, 154],
      [302, 160],
    ]) {
      k.disc(x, y, 4.5, '#8fdcf7');
    }
    k.disc(222, 168, 13, N);
    k.disc(218, 164, 4.5, '#fff');
    k.s('M244 326 L240 346 M276 334 L276 346', 9, '#d8543a');
    k.text('18', 124, 112, 50, N);
    k.text('91', 388, 112, 50, N);
    k.scroll('CHIPPING VALE', 440, 380, 64, 63, N, CREAM, B);
    ctx.restore();
  },
};

function drawCrest(ctx, c, x, y, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(h / 204, h / 204);
  ctx.setLineDash([]);
  CRESTS[c](ctx);
  ctx.restore();
}

// the same crest as a picture for the page
const crestUrls = {};

const crestUrl = c =>
  crestUrls[c] || (crestUrls[c] = canvas(270, 288, g => drawCrest(g, c, 135, 144, 284)).toDataURL());

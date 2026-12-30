// What players wear: skin, hair, shirts, shorts and socks, drawn on canvases and lit by small shaders.

// eight looks: body, skin map, skin tint, hair mesh (none = cropped, painted on the scalp), hair colour, brow, stubble
const LOOKS = [
  { b: 0, s: 0, t: '#f3e2d8', h: 'short02', c: '#3a271b', w: 0, d: 0.42 },
  { b: 1, s: 1, t: '#ffffff', l: 1.1, c: '#0d0a09', w: 1, d: 0.3 },
  { b: 2, s: 2, t: '#f6e6d2', h: 'short01', c: '#15110f', w: 0, d: 0.12 },
  { b: 3, s: 0, t: '#f1ddd2', h: 'short01', c: '#4a3320', w: 1, d: 0.6 },
  { b: 1, s: 1, t: '#fff4ea', l: 1.7, h: 'afro01', c: '#120d0b', w: 1, d: 0.35 },
  { b: 2, s: 2, t: '#e3c6a6', h: 'short02', c: '#1a1410', w: 1, d: 0.5 },
  { b: 0, s: 0, t: '#e2c4aa', h: 'short01', c: '#6e5230', w: 0, d: 0.3 },
  { b: 3, s: 1, t: '#ffffff', l: 1.15, c: '#0a0807', w: 1, d: 0.45 },
];

const kitCache = {};

// Shirts are drawn flat in centimetres, like a real pattern sheet: front, back, one sleeve, and a strip for the collar
const SHEET = { w: 172, h: 76, front: 30, back: 92, sleeve: 146, sy: 3, collar: 52 };

const mixColors = (from, to, amount) =>
  '#' + new THREE.Color(from).lerp(new THREE.Color(to), amount).getHexString();

// shapes woven or printed across the whole shirt, centred on x. Most are one shade either side of the shirt colour, as they are on real ones
const lighterShade = (kit, amount) =>
  mixColors(kit.shirt, contrast(kit.shirt, '#ffffff') < 0.25 ? '#7d8894' : '#ffffff', amount);

const darkerShade = (kit, amount) => mixColors(kit.shirt, '#000000', amount);
const STRIPED = /^(stripes|damask)$/;

const PATTERN = {
  // broad stripes, black down the middle, with a flower woven tone on tone through both colours
  damask(ctx, kit, w, h, R) {
    // the side panels are plain black, because stripes bend where the cloth is gathered
    const S = 5.5;
    for (let i = -6; i < 7; i += 2) {
      R(i * S - S / 2, 0, S, h, kit.trim);
    }
    if (w > 30) {
      for (const x of [-w, S * 3.5]) {
        R(x, 0, w - S * 3.5, h, kit.trim);
      }
    }
    for (let i = -7; i < 8; i++) {
      const dark = !(i & 1) || (w > 30 && Math.abs(i) > 3);
      const c = dark ? mixColors(kit.trim, '#ffffff', 0.13) : mixColors(kit.shirt, '#7d8894', 0.24);
      for (let y = i & 1 ? 4 : 0; y < h + 5; y += 8) {
        ctx.save();
        ctx.translate(i * S, y);
        ctx.fillStyle = c;
        for (let k = 0; k < 6; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(0, -0.35);
          ctx.bezierCurveTo(1, -1, 0.75, -2, 0, -2.2);
          ctx.bezierCurveTo(-0.75, -2, -1, -1, 0, -0.35);
          ctx.fill();
        }
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, s * 2.5);
          ctx.quadraticCurveTo(1.7, s * 2.7, 1.5, s * 4.1);
          ctx.quadraticCurveTo(0.3, s * 3.9, 0, s * 2.5);
          ctx.quadraticCurveTo(-1.7, s * 2.7, -1.5, s * 4.1);
          ctx.quadraticCurveTo(-0.3, s * 3.9, 0, s * 2.5);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  },

  sky(g, kit, w, h, R) {
    const p = kit.trim;
    for (let i = -6; i < 6; i++) {
      const x = i * 10.8 + 5.4;
      if (w > 30 && Math.abs(x) > 20) {
        continue;
      }
      R(x - 2.6, 0, 5.2, h, '#f8fafb');
      R(x - 3.05, 0, 0.38, h, p);
      R(x + 2.67, 0, 0.38, h, p);
    }
  },

  stripes(g, kit, w, h, R) {
    for (let i = -9; i < 10; i += 2) {
      if (w < 30 || Math.abs(i) < 5) {
        R(i * 3.9 - 1.95, 0, 3.9, h, kit.trim);
      }
    }
  },

  shards(g, kit, w, h) {
    const random = seededRandom(31);
    for (let y = -4; y < h; y += 6) {
      for (let x = -w - 6; x < w; x += 7) {
        const s = random() * 4;
        fillPolygon(
          g,
          [
            [x + s, y],
            [x + s + 7, y + 2],
            [x + s + 4, y + 8],
          ],
          random() < 0.5 ? darkerShade(kit, 0.1) : lighterShade(kit, 0.07),
        );
      }
    }
  },

  wave(g, kit, w, h) {
    for (let y = 1; y < h; y += 2.6) {
      strokePath(g, (y / 2.6) & 1 ? lighterShade(kit, 0.26) : darkerShade(kit, 0.07), 0.42, () => {
        for (let x = -w; x <= w; x += 1) {
          g[x === -w ? 'moveTo' : 'lineTo'](x, y + 1.1 * Math.sin(x * 0.42 + y * 0.35));
        }
      });
    }
  },

  pins(g, kit, w, h, R) {
    for (let x = -30; x <= 30; x += 3) {
      R(x - 0.09, 0, 0.18, h, mixColors(kit.shirt, kit.trim, 0.45));
    }
  },

  gates(ctx, kit, w, h) {
    for (let y = 0; y < h + 5; y += 5) {
      for (let x = -w; x < w + 5; x += 5) {
        strokePath(ctx, ((x + y) / 5) & 1 ? darkerShade(kit, 0.16) : lighterShade(kit, 0.09), 0.2, () => {
          ctx.moveTo(x - 2.1, y + 2.3);
          ctx.lineTo(x - 2.1, y);
          ctx.arc(x, y, 2.1, Math.PI, 0);
          ctx.lineTo(x + 2.1, y + 2.3);
        });
      }
    }
  },

  chevron(g, kit, w, h) {
    for (let y = -12; y < h; y += 4.4) {
      fillPolygon(
        g,
        [
          [-w, y + w * 0.36],
          [0, y],
          [w, y + w * 0.36],
          [w, y + w * 0.36 + 1.9],
          [0, y + 1.9],
          [-w, y + w * 0.36 + 1.9],
        ],
        (y / 4.4) & 1 ? darkerShade(kit, 0.09) : lighterShade(kit, 0.07),
      );
    }
  },

  scales(g, kit, w, h) {
    for (let y = 0, i = 0; y < h + 3; y += 2.4, i++) {
      for (let x = -w - (i & 1) * 2; x < w + 4; x += 4) {
        strokePath(g, lighterShade(kit, 0.14), 0.17, () => g.arc(x, y, 2, 0, Math.PI));
      }
    }
  },

  trees(g, kit, w, h) {
    for (let y = 0, i = 0; y < h + 4; y += 5.4, i++) {
      for (let x = -w - (i & 1) * 2.6; x < w + 4; x += 5.2) {
        fillPolygon(
          g,
          [
            [x, y],
            [x + 1.3, y + 3.2],
            [x + 0.25, y + 3.2],
            [x + 0.25, y + 4.1],
            [x - 0.25, y + 4.1],
            [x - 0.25, y + 3.2],
            [x - 1.3, y + 3.2],
          ],
          lighterShade(kit, 0.13),
        );
      }
    }
  },

  hoopsoft(g, kit, w, h, R) {
    for (let y = 0, i = 0; y < h; y += 3.6, i++) {
      R(-w, y, 2 * w, 1.8, darkerShade(kit, 0.16));
      R(-w, y + 1.8, 2 * w, 0.12, lighterShade(kit, 0.12));
    }
  },

  tartan(ctx, kit, w, h, R) {
    ctx.globalAlpha = 0.5;
    for (let x = -36; x <= 36; x += 9) {
      R(x - 1.6, 0, 3.2, h, darkerShade(kit, 0.24));
      R(x + 4.3, 0, 0.24, h, lighterShade(kit, 0.3));
    }
    for (let y = 2; y < h; y += 9) {
      R(-w, y - 1.6, 2 * w, 3.2, darkerShade(kit, 0.24));
      R(-w, y + 4.3, 2 * w, 0.24, lighterShade(kit, 0.3));
    }
    ctx.globalAlpha = 1;
  },

  harp(ctx, kit, w, h) {
    for (let y = 0; y < h + 8; y += 6) {
      for (let x = -w; x < w + 6; x += 6) {
        for (const [a, b] of [
          [1, 1],
          [-1, 1],
        ]) {
          strokePath(ctx, darkerShade(kit, 0.15), 0.24, () => {
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + a * 3, y, x + a * 3, y + b * 3);
            ctx.moveTo(x + a * 0.8, y);
            ctx.lineTo(x + a * 3, y + 2.2);
          });
        }
      }
    }
  },
};

// invented makers. Three small marks shared round the league
const MAKER = {
  slant(g, c) {
    for (const x of [-1.25, -0.1]) {
      fillPolygon(
        g,
        [
          [x, 0.7],
          [x + 0.75, -0.7],
          [x + 1.4, -0.7],
          [x + 0.65, 0.7],
        ],
        c,
      );
    }
  },

  dots(g, c) {
    for (const [x, y, r] of [
      [-0.95, 0.3, 0.42],
      [0, -0.25, 0.42],
      [0.95, 0.3, 0.42],
    ]) {
      fillCircle(g, x, y, r, c);
    }
  },

  loop(ctx, c) {
    strokePath(ctx, c, 0.36, () => {
      ctx.moveTo(-1.3, 0.5);
      ctx.bezierCurveTo(-0.6, -1.6, 0.6, 1.6, 1.3, -0.5);
    });
  },
};

// the league's own sleeve patch: a goal frame and a ball. Same either way round, because one drawing does both arms
function leaguePatch(ctx, x, y, radius) {
  ctx.save();
  ctx.translate(x, y);
  fillCircle(ctx, 0, 0, radius, '#ffffff');
  fillCircle(ctx, 0, 0, radius * 0.93, '#0b1f4d');
  strokePath(ctx, '#ffffff', radius * 0.13, () => {
    ctx.moveTo(-radius * 0.62, radius * 0.42);
    ctx.lineTo(-radius * 0.62, -radius * 0.3);
    ctx.lineTo(radius * 0.62, -radius * 0.3);
    ctx.lineTo(radius * 0.62, radius * 0.42);
  });
  fillCircle(ctx, 0, radius * 0.2, radius * 0.3, '#e3122f');
  fillStar(ctx, 0, -radius * 0.58, radius * 0.2, '#ffffff');
  ctx.restore();
}

// lettering set by its real height in centimetres, squeezed only when a name is too long for the shoulders
function shirtLettering(ctx, kit, text, x, y, capHeight, maxWidth, spacing = 0) {
  if (text === '') {
    return;
  }
  ctx.save();
  ctx.font = '400 100px ' + ANTON;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = spacing * 100 + 'px';
  }
  const measured = ctx.measureText(text);
  const scale = capHeight / (ctx.measureText('H').actualBoundingBoxAscent || 86);
  const width = measured.width * scale;
  const squeeze = width > maxWidth ? maxWidth / width : 1;
  const squeezeY = Math.max(squeeze, Math.min(1, squeeze * 1.35));
  ctx.translate(x, y + (capHeight * squeezeY) / 2);
  ctx.scale(scale * squeeze, scale * squeezeY);
  if (STRIPED.test(kit.pat) || kit.pat === 'sky') {
    ctx.lineWidth = capHeight > 10 ? 16 : 20;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = kit.pat === 'sky' ? kit.shirt : kit.trim;
    if (kit.pat !== 'sky') {
      ctx.strokeText(text, 0, 0);
    }
  }
  ctx.fillStyle = kit.ink;
  ctx.fillText(text, 0, 0);
  if (capHeight > 10) {
    // a fine line set in from the edge, and the league's mark at the foot
    ctx.save();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = mixColors(kit.ink, STRIPED.test(kit.pat) ? kit.trim : kit.shirt, 0.34);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.strokeText(text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// drawing scale, dots to the centimetre: normal, and for whoever is under the magnifier
const DOTS_PER_CM = [9, 18];

function shirtTexture(kit, number, body, sharp) {
  const key = 'k' + [kit.id || kit.shirt, number, body.id, sharp ? 1 : 0].join('_');
  if (kitCache[key]) {
    return kitCache[key];
  }
  const width = SHEET.w * DOTS_PER_CM[sharp ? 1 : 0];
  const scale = width / SHEET.w;
  const height = Math.round(SHEET.h * scale);
  const cut = body.cut.shirt;
  const trimColour = kit.trim || kit.shirt;
  const sheetHeight = SHEET.h;
  return (kitCache[key] = canvasTexture(
    canvas(width, height, ctx => {
      const moveOrigin = (x, y) => ctx.setTransform(scale, 0, 0, scale, x * scale, y * scale);
      const fillBlock = (x, y, w, h, f) => {
        ctx.fillStyle = f;
        ctx.fillRect(x, y, w, h);
      };
      const stitch = (y, x0, x1) => {
        ctx.lineCap = 'butt';
        ctx.lineWidth = 0.07;
        ctx.setLineDash([0.32, 0.16]);
        ctx.strokeStyle = 'rgba(0,0,0,.34)';
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.22)';
        ctx.beginPath();
        ctx.moveTo(x0, y + 0.09);
        ctx.lineTo(x1, y + 0.09);
        ctx.stroke();
        ctx.setLineDash([]);
      };
      const panel = (x, y, w, h, f) => {
        ctx.save();
        moveOrigin(0, 0);
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        f();
        ctx.restore();
      };
      moveOrigin(0, 0);
      fillBlock(0, 0, SHEET.w, sheetHeight, kit.shirt);

      // the pattern woven into the cloth: small slanted shards, one shade either side of the shirt colour
      const weave = (x0, w, h) => {
        const random = seededRandom(5);
        moveOrigin(x0, 0);
        for (let y = 0; y < h; y += 1.5) {
          for (let x = -w; x < w; x += 2.6) {
            const s = ((y / 1.5) & 1) * 1.3;
            ctx.fillStyle = random() < 0.5 ? '#fff' : '#000';
            ctx.globalAlpha = random() * 0.035;
            ctx.beginPath();
            ctx.moveTo(x + s, y);
            ctx.lineTo(x + s + 2.6, y);
            ctx.lineTo(x + s + 1.3, y + 1.5);
            ctx.lineTo(x + s - 1.3, y + 1.5);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      };
      const drawPattern = (w, h) => {
        if (kit.pat && !kit.plain) {
          PATTERN[kit.pat](ctx, kit, w, h, fillBlock);
        }
      };
      const sponsor = kit.sponsor;
      for (const back of [0, 1]) {
        panel(back ? 62 : 0, 0, back ? 60 : 62, sheetHeight, () => {
          const centre = back ? SHEET.back : SHEET.front;
          moveOrigin(centre, 0);
          drawPattern(32, sheetHeight);
          weave(centre, 32, sheetHeight);
          if (kit.pat === 'sky' && back) {
            const f = ctx.createLinearGradient(0, 4, 0, 60);
            f.addColorStop(0, kit.shirt);
            f.addColorStop(0.74, kit.shirt);
            f.addColorStop(1, kit.shirt + '00');
            fillBlock(-15.95, 0, 31.9, 60, f);
          }
          if (STRIPED.test(kit.pat) && back) {
            fillBlock(-15.6, 0, 31.2, 46, kit.trim);
          }
          stitch(cut.hem - 2.1, -32, 32);
          stitch(cut.hem - 1.75, -32, 32);
          if (kit.plain) {
            return;
          }
          neckline(ctx, kit, cut, back, trimColour);
          if (back) {
            const who = kit.club && kit.club.men[number];
            shirtLettering(ctx, kit, String(number), 0, 32, 23.5, 27, 0.01);
            if (who) {
              shirtLettering(ctx, kit, who.back, 0, 14.6, 5.3, 29, 0.035);
            }
            ctx.save();
            ctx.translate(0, 8.4);
            ctx.scale(0.62, 0.62);
            if (kit.maker !== 0 && kit.club) {
              MAKER[kit.club.maker](ctx, kit.ink);
            }
            ctx.restore();
          } else {
            const y = 26.2;
            if (kit.chest) {
              ctx.fillStyle = kit.chest;
              ctx.fillRect(-14.4, y - 5.6, 28.8, 11.2);
            }
            if (sponsor) {
              sponsorStack(
                ctx,
                sponsor,
                0,
                y,
                sponsor.lines.length > 1 ? 27.5 : 28,
                sponsor === SPONSORS.slowmo ? 5.6 : sponsor.lines.length > 2 ? 9.6 : 9,
                kit.sp || kit.ink,
                kit.chest || (kit.pat === 'sky' ? '#f8fafb' : kit.shirt),
              );
            }
            if (kit.club) {
              ctx.save();
              ctx.translate(-8.2, 12.4);
              MAKER[kit.club.maker](ctx, STRIPED.test(kit.pat) ? '#17181a' : kit.ink);
              if (STRIPED.test(kit.pat)) {
                moveOrigin(centre, 0);
              }
              ctx.restore();
              ctx.save();
              ctx.shadowColor = 'rgba(0,0,0,.4)';
              ctx.shadowBlur = 0.25 * scale;
              ctx.shadowOffsetY = 0.12 * scale;
              drawCrest(ctx, kit.c, 8.2, 13.4, 8.6);
              ctx.restore();
              ctx.save();
              ctx.globalAlpha = 0.1;
              for (let i = 0; i < 26; i++) {
                ctx.fillStyle = i & 1 ? '#000' : '#fff';
                ctx.fillRect(5.4, 9.9 + i * 0.27, 5.6, 0.1);
              }
              ctx.restore();
            }
          }
        });
      }

      // sleeve: pattern down its length, the league patch, and a cuff with a fine line above it
      panel(122, 0, 50, CUFF_END, () => {
        const arm = kit.arm || kit.shirt;
        const cuffColour = kit.cuff || trimColour;
        moveOrigin(SHEET.sleeve, 0);
        fillBlock(-26, 0, 52, CUFF_END, arm);
        if (!kit.arm) {
          drawPattern(26, CUFF_END);
        }
        weave(SHEET.sleeve, 26, CUFF_END);
        moveOrigin(SHEET.sleeve, 0);
        const y = cut.cuff - 1.7;
        if (!kit.plain || kit.trim) {
          fillBlock(-26, y, 52, 20, cuffColour);
          fillBlock(-26, y - 0.6, 52, 0.28, cuffColour);
        }
        stitch(y + 0.22, -26, 26);
        if (kit.club && !kit.gloves) {
          leaguePatch(ctx, 0, cut.cuff - 11, 3.1);
        }
      });

      // collar: ribbed, with a line round it that depends on the style
      panel(122, SHEET.collar - 1, 50, SHEET.h - SHEET.collar + 1, () => {
        moveOrigin(122, SHEET.collar);
        const collarStyle = kit.col;
        const base = collarStyle === 'button' ? kit.shirt : collarStyle === 'polo' ? trimColour : trimColour;
        fillBlock(0, -1, 50, 30, base);
        const lineColour = kit.line || (kit.pat === 'sky' ? '#f8fafb' : kit.arm || kit.shirt);
        if (collarStyle === 'crew2') {
          fillBlock(0, 0.2, 50, 0.5, lineColour);
          fillBlock(0, 1.35, 50, 0.5, lineColour);
        } else if (collarStyle === 'button') {
          fillBlock(0, 1.5, 50, 0.42, kit.cuff || kit.ink);
        } else if (lineColour !== base) {
          fillBlock(0, 0.95, 50, 0.34, lineColour);
        }
        for (let x = 0; x < 50; x += 0.3) {
          fillBlock(x, -1, 0.11, 9, 'rgba(0,0,0,.2)');
        }
      });
    }),
  ));
}

const CUFF_END = 46;

// what sits just under the collar at the front: a V, a buttoned placket, or a plain round band
function neckline(ctx, kit, cut, back, trimColour) {
  const neck = cut.neck;
  const halfWidth = cut.nw;
  if (back) {
    return;
  }
  const style = kit.col;
  if (style === 'vee') {
    fillPolygon(
      ctx,
      [
        [-halfWidth * 0.62, neck - 3.6],
        [-halfWidth * 0.62, neck - 6],
        [halfWidth * 0.62, neck - 6],
        [halfWidth * 0.62, neck - 3.6],
        [0, neck + 4.6],
      ],
      trimColour,
    );
    fillPolygon(
      ctx,
      [
        [-halfWidth * 0.62, neck - 5],
        [halfWidth * 0.62, neck - 5],
        [0, neck + 2.7],
      ],
      darkerShade(kit, 0.3),
    );
    if (kit.line) {
      strokePath(ctx, kit.line, 0.6, () => {
        ctx.moveTo(-halfWidth * 0.62, neck - 3.9);
        ctx.lineTo(0, neck + 4);
        ctx.lineTo(halfWidth * 0.62, neck - 3.9);
      });
    }
  }
  if (style === 'polo' || style === 'button') {
    const fill = style === 'polo' ? trimColour : kit.shirt;
    const edge = style === 'polo' ? kit.shirt : kit.cuff || kit.ink;
    ctx.fillStyle = edge;
    ctx.fillRect(-1.55, neck - 3, 3.1, 9.3);
    ctx.fillStyle = fill;
    ctx.fillRect(-1.3, neck - 3, 2.6, 9.05);
    for (const y of [1.6, 4.4]) {
      fillCircle(ctx, 0, neck + y, 0.46, 'rgba(0,0,0,.35)');
      fillCircle(ctx, 0, neck + y - 0.05, 0.42, style === 'polo' ? kit.shirt : kit.cuff || kit.ink);
      fillCircle(ctx, -0.1, neck + y - 0.05, 0.07, '#0008');
      fillCircle(ctx, 0.1, neck + y - 0.05, 0.07, '#0008');
    }
  }
  if (style === 'crew2') {
    strokePath(ctx, trimColour, 0.5, () => {
      ctx.moveTo(-halfWidth * 0.9, neck - 4.6);
      ctx.quadraticCurveTo(-halfWidth * 0.55, neck + 1.3, 0, neck + 1.3);
      ctx.quadraticCurveTo(halfWidth * 0.55, neck + 1.3, halfWidth * 0.9, neck - 4.6);
    });
  }
}

// shorts: front and back, with the squad number and a small badge
function shortsTexture(kit, number, body) {
  const key = 'k_' + [kit.id || kit.shorts, number, body.id].join('_');
  if (kitCache[key]) {
    return kitCache[key];
  }
  const scale = 12;
  const cut = body.cut.shorts;
  return (kitCache[key] = canvasTexture(
    canvas(118 * scale, 46 * scale, ctx => {
      ctx.scale(scale, scale);
      ctx.fillStyle = kit.shorts;
      ctx.fillRect(0, 0, 118, 46);
      if (kit.side) {
        ctx.fillStyle = kit.side;
        for (const x of [-2.6, 56.4, 115.4]) {
          ctx.fillRect(x, 0, 5.2, 46);
        }
      }
      const ink =
        [kit.trim, kit.ink, kit.shirt, '#f4f5f3'].find(x => x && contrast(x, kit.shorts) > 0.25) || '#17191c';
      ctx.setLineDash([0.32, 0.16]);
      ctx.lineWidth = 0.08;
      for (const inset of [1.9, 2.3]) {
        ctx.strokeStyle = 'rgba(0,0,0,.35)';
        ctx.beginPath();
        ctx.moveTo(0, cut.hem - inset);
        ctx.lineTo(118, cut.hem - inset);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (!kit.plain) {
        shirtLettering(ctx, { ink }, String(number), 11.9, cut.hem - 7.4, 5.4, 9);
        if (kit.club) {
          drawCrest(ctx, kit.c, 47.1, cut.hem - 7.8, 7.4);
        }
      }
    }),
  ));
}

const contrast = (first, second) => {
  const brightness = x => {
    const c = new THREE.Color(x);
    return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
  };
  return Math.abs(brightness(first) - brightness(second));
};

// baked shade: closes armpits, collars, ears and the gap under the shirt, where the lamps cannot reach
const BAKED_SHADE_GLSL = `
#include <aomap_fragment>
float ao = clamp(vColor.r*1.12, 0., 1.);
reflectedLight.indirectDiffuse *= ao*ao;
reflectedLight.indirectSpecular *= ao*ao;
reflectedLight.directDiffuse *= mix(.55, 1., ao);
reflectedLight.directSpecular *= ao;
`;

const addBakedShade = shader =>
  (shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', BAKED_SHADE_GLSL));

// woven cloth: two sizes of crease, a fine knit that fades out with distance, and trim where the edges are
const sockMaterial = (options, creaseStrength, kind, trim) => {
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.74,
    metalness: 0,
    side: THREE.DoubleSide,
    normalMap: foldTexture,
    normalScale: new THREE.Vector2(creaseStrength, creaseStrength),
    vertexColors: true,
    skinning: true,
    ...options,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.trim = { value: linearColor(trim) };
    shader.uniforms.kind = { value: kind };
    addBakedShade(shader);
    shader.fragmentShader =
      'uniform vec3 trim;uniform float kind;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
float e = fwidth(vColor.g)*.7+.004, k = 0.;
if(kind<.5)k = 1.-smoothstep(.15-e, .15+e, vColor.g);
else if(kind<1.5)k = 1.-smoothstep(.12-e, .12+e, vColor.g);
else {
  float g = vColor.g;
  k = smoothstep(.05-e, .05+e, g)*(1.-smoothstep(.13-e, .13+e, g))+smoothstep(.19-e, .19+e, g)*(1.-smoothstep(.27-e, .27+e, g));
}
diffuseColor.rgb = mix(diffuseColor.rgb, trim, k);
if(kind<1.5) {
  float st = kind<.5?vColor.b:vColor.g;
  diffuseColor.rgb *= 1.-.3*(1.-smoothstep(.0, .02+e, abs(st-.22)));
}
vec2 q = vUv*(kind<.5?vec2(620., 250.):kind<1.5?vec2(230.):vec2(260., 170.));
float fd = clamp(1.2-max(length(dFdx(q)), length(dFdy(q)))*3.2, 0., 1.);
diffuseColor.rgb *= 1.-fd*.2*smoothstep(.1, .9, sin(q.x*6.283)*sin(q.y*6.283+floor(q.x*2.)*3.14159)*.5+.5);
`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
vec2 nu = kind<.5?vUv*vec2(1.7, .62):kind<1.5?vUv*.7:vUv*vec2(2., .6);
vec3 mapN = texture2D(normalMap, nu).xyz*2.-1., m2 = texture2D(normalMap, nu.yx*2.3+.31).xyz*2.-1.;
mapN.xy = (mapN.xy*.8+m2.xy*.16)*normalScale;
normal = perturbNormal2Arb(-vViewPosition, normal, normalize(mapN), faceDirection);
`,
        );
  };
  return material;
};

// shirts and shorts: creases baked from the draped cloth, sleeves cut and sewn as their own panel, and a mesh knit up close
const garmentMaterial = (map, normalMap, sheetSize, trim, shirt, hem) => {
  const material = new THREE.MeshStandardMaterial({
    map,
    normalMap: normalMap,
    roughness: 0.68,
    metalness: 0,
    side: THREE.DoubleSide,
    vertexColors: true,
    skinning: true,
  });

  // without a name of its own the shorts would borrow the shirt's shader, and lose their number, crest and piping
  material.customProgramCacheKey = () => (shirt ? 'shirt' : 'shorts');
  material.onBeforeCompile = shader => {
    shader.uniforms.trim = { value: linearColor(trim) };
    shader.uniforms.fine = { value: foldTexture };
    shader.uniforms.hem = { value: hem };
    addBakedShade(shader);

    // the shirt always hangs outside the shorts, even when a raised thigh would push through it
    if (!shirt) {
      shader.vertexShader =
        'uniform float hem;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
{vec4 far=projectionMatrix*vec4(mvPosition.xyz*(1.+.07*smoothstep(hem-.11,hem-.03,position.y)/length(mvPosition.xyz)),1.);gl_Position.z=far.z/far.w*gl_Position.w;}`,
        );
    }
    if (shirt) {
      shader.vertexShader =
        'attribute vec2 uv2;varying vec2 vS;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv2;');
    }
    const prelude = shirt
      ? `
float edge = (vColor.g-.5)*8.;
bool sl = edge>0.;
vec2 sq = sl?vS:vUv;
`
      : 'vec2 sq=vUv;';
    shader.fragmentShader =
      (shirt ? 'varying vec2 vS;\n' : '') +
      'uniform vec3 trim;uniform sampler2D fine;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          prelude +
            (shirt
              ? `
vec4 c0 = texture2D(map, vUv), c1 = texture2D(map, vS);
diffuseColor.rgb *= mapTexelToLinear(sl?c1:c0).rgb;
float aw = fwidth(edge);
float seam = 1.-smoothstep(.05, .05+max(aw, .06), abs(edge));
float st = (1.-smoothstep(.04, .04+aw, abs(abs(edge)-.45)))*clamp(1.4-aw*5., 0., 1.);
diffuseColor.rgb *= 1.-(seam*.42+st*.16)*step(.5, vColor.b);
`
              : `
diffuseColor.rgb *= mapTexelToLinear(texture2D(map, vUv)).rgb;
float e = fwidth(vColor.b)*.7+.002;
diffuseColor.rgb = mix(diffuseColor.rgb, trim, 1.-smoothstep(.12-e, .12+e, vColor.b));
diffuseColor.rgb *= 1.-.28*(1.-smoothstep(0., .008+e, abs(vColor.b-.135)));
`) +
            `
vec2 cq = sq*vec2(${sheetSize[0].toFixed(1)}, ${sheetSize[1].toFixed(1)}), kq = cq*vec2(3.1, 2.6);
kq.x += .5*mod(floor(kq.y), 2.);
float kd = clamp(1.25-length(fwidth(cq*vec2(3.1, 2.6)))*1.5, 0., 1.);
float hole = 1.-smoothstep(.16, .3, length(fract(kq)-.5));
diffuseColor.rgb *= 1.-kd*.2*hole;
`,
        )
        .replace('#include <color_fragment>', '')
        .replace(
          '#include <normal_fragment_maps>',
          `
vec2 a0 = dFdx(vUv), a1 = dFdy(vUv);
${shirt ? 'if(sl){a0=dFdx(vS);a1=dFdy(vS);}' : ''}a0.y = -a0.y;
a1.y = -a1.y;
a0 *= vec2(${sheetSize[0].toFixed(1)}, ${sheetSize[1].toFixed(1)});
a1 *= vec2(${sheetSize[0].toFixed(1)}, ${sheetSize[1].toFixed(1)});
vec3 p0 = dFdx(-vViewPosition), p1 = dFdy(-vViewPosition);
float dt = a0.x*a1.y-a1.x*a0.y;
if(abs(dt)>1e-12 && ${shirt ? 'vColor.b>.5' : 'vColor.r>.0'}) {
  float sg = sign(dt);
  vec3 S = (p0*a1.y-p1*a0.y)*sg, Tn = (p1*a0.x-p0*a1.x)*sg;
  S = normalize(S-normal*dot(S, normal));
  Tn = normalize(Tn-normal*dot(Tn, normal));
  vec3 mN = ${shirt ? '(sl?texture2D(normalMap,vS):texture2D(normalMap,vUv))' : 'texture2D(normalMap,vUv)'}.xyz*2.-1.;
  vec2 f2 = texture2D(fine, cq/26.).xy*2.-1.;
  mN.xy = mN.xy/max(mN.z, .3)*2.6+f2*.1;
  normal = normalize(normal+S*mN.x+Tn*mN.y);
}
`,
        )
        .replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.+.25*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);',
        );
  };
  return material;
};

const shirtHem = B =>
  (B.geo.shirt.boundingBox || (B.geo.shirt.computeBoundingBox(), B.geo.shirt.boundingBox)).min.y;

function playerMaterials(kit, number, seed, look, body) {
  const cacheKey = 'm' + [kit.id || kit.shirt + kit.shorts, number, seed].join('_');
  if (kitCache[cacheKey]) {
    return kitCache[cacheKey];
  }
  const skin = new THREE.MeshStandardMaterial({
    color: linearColor(look.t).multiplyScalar(look.l || 1),
    map: TEXTURES.skin[look.s],
    bumpMap: TEXTURES.skin[look.s],
    bumpScale: 0.0035,
    roughness: 0.5,
    vertexColors: true,
    skinning: true,
  });
  const sleeved = kit.gloves || kit.sleeves ? 1 : 0;
  const gloved = kit.gloves ? 1 : 0;
  skin.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      gc: { value: linearColor('#c9d0d2') },
      sc: { value: linearColor(kit.shirt) },
      hc: { value: linearColor(look.c) },
      wear: { value: new THREE.Vector3(sleeved, gloved, look.d) },
      crop: { value: look.h ? 1 : 0 },
      hem: { value: shirtHem(body) },
    });
    addBakedShade(shader);

    // the leg inside the shorts goes back with them, or it would show through
    shader.vertexShader =
      `
varying vec2 vG;
uniform vec3 wear;
uniform float hem;
` +
      shader.vertexShader
        .replace(
          '#include <project_vertex>',
          `
#include <project_vertex>
{
  float gl = 0.;
  for(int i = 0; i<4; i++) {
    float b = skinIndex[i];
    if(abs(b-${BONE.thighL}.)<.5 || abs(b-${BONE.thighR}.)<.5 || abs(b-${BONE.hips ?? 0}.)<.5)gl += skinWeight[i];
  }
  vec4 far = projectionMatrix*vec4(mvPosition.xyz*(1.+.07*step(.5, gl)*smoothstep(hem-.11, hem-.03, position.y)/length(mvPosition.xyz)), 1.);
  gl_Position.z = far.z/far.w*gl_Position.w;
}
`,
        )
        .replace(
          '#include <begin_vertex>',
          `
#include <begin_vertex>
float gh = 0., gf = 0.;
for(int i = 0; i<4; i++) {
  float b = skinIndex[i], w = skinWeight[i];
  if(abs(b-${BONE.handL}.)<.5 || abs(b-${BONE.handR}.)<.5)gh += w;
  if(abs(b-${BONE.farmL}.)<.5 || abs(b-${BONE.farmR}.)<.5 || abs(b-${BONE.uarmL}.)<.5 || abs(b-${BONE.uarmR}.)<.5)gf += w;
}
vG = vec2(gh*wear.y, gf*wear.x);
transformed += normal*(vG.x*.010+vG.y*.007);
`,
        );
    shader.fragmentShader =
      `
varying vec2 vG;
uniform vec3 gc, sc, hc, wear;
uniform float crop;
` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
float cl = step(.35, max(vG.x, vG.y));
float gr = dot(diffuseColor.rgb, vec3(.3, .6, .1));
float nz = fract(sin(dot(floor(vUv*1400.), vec2(12.9898, 78.233)))*43758.5453);
vec2 sf = fwidth(vUv)*1400.;
nz = mix(nz, .5, clamp(max(sf.x, sf.y)*1.3-.3, 0., 1.));
diffuseColor.rgb = mix(diffuseColor.rgb, hc*1.1, smoothstep(.25, .8, vColor.g)*crop*.9);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(hc, vec3(gr)*.6, .35), smoothstep(.1, .9, vColor.b)*wear.z*(.45+.55*nz));
diffuseColor.rgb = mix(diffuseColor.rgb, sc, step(.4, vG.y));
if(vG.x>.35) {
  float a = smoothstep(.35, .4, vG.x)*(1.-smoothstep(.72, .76, vG.x));
  diffuseColor.rgb = mix(gc, mix(sc, vec3(.02), .55), a);
}
`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=mix(roughness+.12*(1.-vColor.r),.8,max(cl,smoothstep(.3,.8,vColor.g)));',
        )
        .replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=(1.-cl)*diffuseColor.rgb*vec3(.055,.014,.008)*(1.-abs(dot(normalize(vViewPosition),normal)));',
        );
  };
  const card = (map, c, cut, hair) => {
    const m = new THREE.MeshStandardMaterial({
      map,
      color: c,
      roughness: hair ? 0.72 : 0.6,
      side: THREE.DoubleSide,
      alphaTest: cut,
      vertexColors: true,
      skinning: true,
      ...(hair ? { bumpMap: map, bumpScale: 0.006 } : {}),
    });
    m.alphaToCoverage = true;
    m.onBeforeCompile = shader => {
      addBakedShade(shader);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace(
          '#include <alphatest_fragment>',
          'diffuseColor.a=clamp((diffuseColor.a-ALPHATEST)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);if(diffuseColor.a<.02)discard;',
        );
    };
    return m;
  };
  const boots = bootMaterials[seed % 7] || (bootMaterials[seed % 7] = bootMaterial(seed % 7));
  const tr = kit.plain && !kit.trim ? kit.shirt : kit.trim || '#17191c';
  const M = {
    shirt: garmentMaterial(shirtTexture(kit, number, body), body.nm.shirt, [SHEET.w, SHEET.h], tr, true, 0),
    shorts: garmentMaterial(
      shortsTexture(kit, number, body),
      body.nm.shorts,
      [118, 46],
      tr === kit.shorts ? (contrast(kit.shirt, kit.shorts) > 0.15 ? kit.shirt : kit.ink) : tr,
      false,
      shirtHem(body),
    ),
    socks: sockMaterial(
      { color: linearColor(kit.socks) },
      0.22,
      2,
      kit.sockTop || (tr === kit.socks ? kit.shorts : tr),
    ),
    boots,
    skin,
    eyes: new THREE.MeshStandardMaterial({
      map: TEXTURES.eye,
      color: 0xb4b4b4,
      roughness: 0.08,
      skinning: true,
    }),
    brow: card(TEXTURES.brow[look.w], linearColor(look.c), 0.3),
  };
  if (look.h) {
    M['hair_' + look.h] = card(TEXTURES.hair[look.h], linearColor(look.c).multiplyScalar(3.4), 0.3, 1);
  }
  return (kitCache[cacheKey] = M);
}

// keep the phone's memory in check: let go of kits nobody on the pitch is wearing
// Frees the pictures, not the materials: throwing away the last material of a kind makes the browser rebuild its shader, a visible stall before the next call.
function tidyKits(men) {
  const inUse = new Set();
  men.forEach(player => {
    const materials = player.materials;
    for (const name in materials) {
      inUse.add(materials[name]);
      if (materials[name].map) {
        inUse.add(materials[name].map);
      }
    }
  });
  const keys = Object.keys(kitCache);
  if (keys.length < 26) {
    return;
  }
  for (const key of keys) {
    const cached = kitCache[key];
    if (key[0] === 'k' ? !inUse.has(cached) : !inUse.has(cached.shirt)) {
      if (key[0] === 'k') {
        cached.dispose();
      }
      delete kitCache[key];
    }
  }
}

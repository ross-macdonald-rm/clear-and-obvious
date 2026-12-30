// Who is playing and who is paying: sponsors, clubs, kits, squads, and which clubs restage which real call.
// Everyone in here is made up.
/* ---------- small drawing tools ---------- */
const fillPolygon = (ctx, points, colour) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (colour) {
    ctx.fillStyle = colour;
    ctx.fill();
  }
};

const fillCircle = (ctx, x, y, radius, colour) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  if (colour) {
    ctx.fillStyle = colour;
    ctx.fill();
  }
};

const strokePath = (ctx, colour, width, trace) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  trace();
  ctx.stroke();
};

const fillStar = (g, x, y, radius, colour, points = 5, waist = 0.42) =>
  fillPolygon(
    g,
    Array.from({ length: points * 2 }, (_, i) => {
      const a = (i * Math.PI) / points - Math.PI / 2;
      const q = i % 2 ? radius * waist : radius;
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    }),
    colour,
  );

const ANTON = 'Anton,"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif';
const CONDENSED = '"Barlow Condensed","Arial Narrow",sans-serif';

/* ---------- sponsors: each draws its own mark in a box one unit across, and has its own lettering ---------- */
// ink is the mark's colour, gap is whatever is behind it. `lines` is how it stacks on a shirt, `board` how it runs along the pitch.
const SPONSORS = {
  windows: {
    name: 'Adequate Windows',
    lines: ['Adequate', 'WINDOWS'],
    size: [1.2, 0.86],
    font: '700 $px "Josefin Sans",sans-serif',
    bg: '#1f4a63',
    fg: '#ffffff',
    hi: '#a9dcf0',

    mark(ctx, c, b) {
      ctx.fillStyle = c;
      ctx.fillRect(-0.36, -0.44, 0.72, 0.8);
      ctx.fillRect(-0.46, 0.36, 0.92, 0.1);
      ctx.fillStyle = b;
      for (const x of [-0.27, 0.04]) {
        for (const y of [-0.35, 0.02]) {
          ctx.fillRect(x, y, 0.23, 0.27);
        }
      }
    },
  },
  spreadsheet: {
    name: 'Spreadsheet Solutions (Regional)',
    lines: ['SPREADSHEET', 'SOLUTIONS', '(REGIONAL)'],
    size: [1, 1, 0.62],
    font: '700 $px "IBM Plex Mono",monospace',
    bg: '#0f6b45',
    fg: '#ffffff',
    hi: '#b9f0cf',

    mark(ctx, c, b) {
      ctx.fillStyle = c;
      ctx.fillRect(-0.42, -0.42, 0.84, 0.84);
      ctx.fillStyle = b;
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 3; x++) {
          if (x !== 1 || y !== 1) {
            ctx.fillRect(-0.35 + x * 0.25, -0.35 + y * 0.25, 0.2, 0.2);
          }
        }
      }
    },
  },
  dave: {
    name: 'Dave’s Vape & MOT',
    lines: ['Dave’s', 'VAPE & MOT'],
    size: [1.25, 0.72],
    font: '400 $px Pacifico,cursive',
    font2: '400 $px ' + ANTON,
    bg: '#17131f',
    fg: '#ffffff',
    hi: '#7ef0c4',

    mark(g, c, b) {
      fillCircle(g, -0.12, 0.2, 0.28, c);
      fillCircle(g, -0.12, 0.2, 0.12, b);
      for (const [x, y, r] of [
        [0.18, -0.02, 0.17],
        [0.33, -0.2, 0.13],
        [0.2, -0.34, 0.1],
      ]) {
        fillCircle(g, x, y, r, c);
      }
    },
  },
  fine: {
    name: 'Probably Fine Insurance',
    lines: ['Probably Fine', 'INSURANCE'],
    size: [1, 0.55],
    font: '800 $px "DM Sans",sans-serif',
    bg: '#0b2e6b',
    fg: '#ffffff',
    hi: '#ffc845',

    mark(ctx, c, b) {
      ctx.beginPath();
      ctx.arc(0, 0.02, 0.46, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      for (const x of [-0.31, 0, 0.31]) {
        fillCircle(ctx, x, 0.03, 0.155, b);
      }
      strokePath(ctx, c, 0.075, () => {
        ctx.moveTo(0, -0.1);
        ctx.lineTo(0, 0.34);
        ctx.arc(-0.1, 0.34, 0.1, 0, Math.PI);
      });
      fillPolygon(
        ctx,
        [
          [0.14, -0.5],
          [0.26, -0.2],
          [0.18, -0.2],
          [0.3, 0.06],
          [0.08, -0.26],
          [0.17, -0.26],
        ],
        b,
      );
    },
  },
  pies: {
    name: 'Lukewarm Pies',
    lines: ['LUKEWARM', 'PIES'],
    size: [0.8, 1.3],
    font: '400 $px "Titan One","Arial Black",sans-serif',
    bg: '#f3b61f',
    fg: '#4a1c0c',
    hi: '#ffffff',

    mark(ctx, c, b) {
      fillPolygon(
        ctx,
        [
          [-0.48, 0.02],
          [0.48, 0.02],
          [0.34, 0.44],
          [-0.34, 0.44],
        ],
        c,
      );
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.5, 0.2, 0, Math.PI, 0);
      ctx.fillStyle = c;
      ctx.fill();
      for (const x of [-0.22, 0, 0.22]) {
        ctx.fillRect(x - 0.02, 0.1, 0.04, 0.26);
      }
      strokePath(ctx, c, 0.06, () => {
        ctx.moveTo(0, -0.27);
        ctx.bezierCurveTo(-0.12, -0.36, 0.12, -0.42, 0, -0.52);
      });
      ctx.fillStyle = b;
      for (const x of [-0.22, 0, 0.22]) {
        ctx.fillRect(x - 0.018, 0.1, 0.036, 0.24);
      }
    },
  },
  beige: {
    name: 'Beige Carpets Direct',
    lines: ['beige', 'CARPETS DIRECT'],
    size: [1.5, 0.5],
    font: '600 $px "Josefin Sans",sans-serif',
    bg: '#d9c7a8',
    fg: '#3d3226',
    hi: '#8a6f4d',

    mark(ctx, c, b) {
      fillCircle(ctx, -0.2, 0.06, 0.28, c);
      fillCircle(ctx, -0.2, 0.06, 0.19, b);
      fillCircle(ctx, -0.2, 0.06, 0.1, c);
      ctx.fillStyle = c;
      ctx.fillRect(-0.2, 0.25, 0.68, 0.09);
    },
  },
  extra: {
    name: 'Extra Time Watches',
    lines: ['EXTRA TIME', 'WATCHES'],
    size: [1.15, 0.95],
    font: 'italic 800 $px ' + CONDENSED,
    bg: '#0a0f14',
    fg: '#d9ff3f',
    hi: '#ffffff',

    mark(ctx, c, b) {
      ctx.fillStyle = c;
      ctx.fillRect(-0.15, -0.5, 0.3, 1);
      fillCircle(ctx, 0, 0, 0.34, b);
      fillCircle(ctx, 0, 0, 0.31, c);
      fillCircle(ctx, 0, 0, 0.22, b);
      strokePath(ctx, c, 0.055, () => {
        ctx.moveTo(0, -0.15);
        ctx.lineTo(0, 0);
        ctx.lineTo(0.11, 0.06);
      });
      ctx.fillStyle = c;
      ctx.fillRect(0.31, -0.045, 0.08, 0.09);
    },
  },
  parking: {
    name: 'Quite Near Airport Parking',
    lines: ['QUITE NEAR', 'AIRPORT PARKING'],
    size: [1.25, 0.78],
    font: '800 $px ' + CONDENSED,
    bg: '#ffd21f',
    fg: '#101418',
    hi: '#101418',

    mark(ctx, c, b) {
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(-0.4, -0.45, 0.8, 0.9, 0.14);
      } else {
        ctx.rect(-0.4, -0.45, 0.8, 0.9);
      }
      ctx.fillStyle = c;
      ctx.fill();
      ctx.fillStyle = b;
      ctx.fillRect(-0.2, -0.3, 0.13, 0.6);
      ctx.lineWidth = 0.12;
      ctx.strokeStyle = b;
      ctx.beginPath();
      ctx.arc(-0.02, -0.12, 0.15, -Math.PI / 2, Math.PI / 2);
      ctx.moveTo(-0.14, -0.27);
      ctx.lineTo(-0.02, -0.27);
      ctx.moveTo(-0.14, 0.03);
      ctx.lineTo(-0.02, 0.03);
      ctx.stroke();
    },
  },
  sheds: {
    name: 'Ample Sheds',
    lines: ['AMPLE', 'SHEDS'],
    size: [1, 1],
    font: '400 $px "Alfa Slab One","Rockwell",serif',
    bg: '#5b3a1e',
    fg: '#fff3df',
    hi: '#f0a33a',

    mark(ctx, c, b) {
      fillPolygon(
        ctx,
        [
          [-0.5, -0.08],
          [0, -0.46],
          [0.5, -0.08],
          [0.5, 0.04],
          [-0.5, 0.04],
        ],
        c,
      );
      ctx.fillStyle = c;
      ctx.fillRect(-0.38, 0.04, 0.76, 0.4);
      ctx.fillStyle = b;
      ctx.fillRect(-0.1, 0.12, 0.2, 0.32);
      for (const x of [-0.3, 0.18]) {
        ctx.fillRect(x, 0.12, 0.12, 0.12);
      }
    },
  },
  replyall: {
    name: 'Reply All Broadband',
    lines: ['reply all', 'BROADBAND'],
    size: [1.35, 0.6],
    font: '800 $px "DM Sans",sans-serif',
    bg: '#5a21b6',
    fg: '#ffffff',
    hi: '#ffb3f0',

    mark(ctx, c) {
      for (const d of [-0.2, 0.1]) {
        fillPolygon(
          ctx,
          [
            [d - 0.3, -0.02],
            [d + 0.04, -0.36],
            [d + 0.04, -0.17],
            [d + 0.04, -0.17],
            [d + 0.04, 0.14],
            [d + 0.04, 0.33],
          ],
          c,
        );
      }
      ctx.beginPath();
      ctx.moveTo(0.12, -0.17);
      ctx.quadraticCurveTo(0.5, -0.14, 0.48, 0.4);
      ctx.quadraticCurveTo(0.36, 0.14, 0.12, 0.14);
      ctx.fillStyle = c;
      ctx.fill();
    },
  },
  slowmo: {
    name: 'slow motion',
    lines: ['slow motion'],
    size: [1],
    font: '800 $px "DM Sans","Sofia Sans",sans-serif',
    bg: '#e9541f',
    fg: '#ffffff',
    hi: '#ffffff',
    track: -0.036,
  },
  opticians: {
    name: 'Clear & Obvious Opticians',
    lines: ['CLEAR & OBVIOUS', 'OPTICIANS'],
    size: [1, 1],
    font: '700 $px "Josefin Sans",sans-serif',
    tail: 'Official eyewear of the officials',
    bg: '#f4f7fb',
    fg: '#0b1f4d',
    hi: '#d4122a',

    mark(ctx, c, b) {
      for (const x of [-0.27, 0.27]) {
        fillCircle(ctx, x, 0, 0.23, c);
        fillCircle(ctx, x, 0, 0.15, b);
      }
      strokePath(ctx, c, 0.07, () => {
        ctx.moveTo(-0.07, -0.04);
        ctx.quadraticCurveTo(0, -0.12, 0.07, -0.04);
      });
    },
  },
  cousin: {
    name: 'Second Cousin Solicitors',
    font: '700 $px "Playfair Display",Georgia,serif',
    bg: '#22303f',
    fg: '#f2e9d5',
    hi: '#c9a45c',

    mark(ctx, c) {
      strokePath(ctx, c, 0.06, () => {
        ctx.moveTo(0, -0.42);
        ctx.lineTo(0, 0.4);
        ctx.moveTo(-0.38, -0.26);
        ctx.lineTo(0.38, -0.34);
        ctx.moveTo(-0.2, 0.42);
        ctx.lineTo(0.2, 0.42);
      });
      for (const [x, y] of [
        [-0.36, 0.1],
        [0.36, 0.02],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, 0.17, 0, Math.PI);
        ctx.fillStyle = c;
        ctx.fill();
      }
    },
  },
  van: {
    name: 'The Other Van Hire',
    font: 'italic 800 $px ' + CONDENSED,
    bg: '#e8501e',
    fg: '#ffffff',
    hi: '#ffe08a',

    mark(g, c, b) {
      fillPolygon(
        g,
        [
          [-0.5, -0.28],
          [0.16, -0.28],
          [0.2, -0.1],
          [0.38, -0.08],
          [0.5, 0.1],
          [0.5, 0.24],
          [-0.5, 0.24],
        ],
        c,
      );
      for (const x of [-0.26, 0.28]) {
        fillCircle(g, x, 0.25, 0.13, b);
        fillCircle(g, x, 0.25, 0.09, c);
      }
    },
  },
  meal: {
    name: 'Meal Deal Hotels',
    lines: ['Meal Deal', 'HOTELS'],
    size: [1.1, 0.8],
    font: '700 $px "Josefin Sans",sans-serif',
    bg: '#0c7f86',
    fg: '#ffffff',
    hi: '#ffe28a',

    mark(ctx, c) {
      ctx.fillStyle = c;
      ctx.fillRect(-0.48, -0.2, 0.08, 0.56);
      ctx.fillRect(-0.48, 0.08, 0.96, 0.14);
      ctx.fillRect(0.4, 0.08, 0.08, 0.28);
      fillCircle(ctx, -0.24, -0.04, 0.1, c);
    },
  },
};

const sponsorFont = (sponsor, fontSize, lineNumber) =>
  ((lineNumber && sponsor.font2) || sponsor.font).replace('$', fontSize.toFixed(2));

// a sponsor in one row, centred on x and no wider than w
function sponsorRow(ctx, sponsor, x, y, width, height, ink, gap, hi) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const spaced = v => {
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = v;
    }
  };
  let fontSize = height;
  const meas = () => {
    ctx.font = sponsorFont(sponsor, fontSize);
    spaced((sponsor.track || 0) * fontSize + 'px');
    const t = ctx.measureText(sponsor.name).width;
    let e = 0;
    if (sponsor.tail) {
      ctx.font = `500 ${(fontSize * 0.5).toFixed(2)}px "Josefin Sans",sans-serif`;
      spaced('0px');
      e = ctx.measureText(sponsor.tail).width + fontSize * 0.6;
    }
    return [t, e, sponsor.mark ? fontSize * 1.15 + fontSize * 0.34 : 0];
  };
  let m = meas();
  const all = m[0] + m[1] + m[2];
  if (all > width) {
    fontSize *= width / all;
    m = meas();
  }
  let left = x - (m[0] + m[1] + m[2]) / 2;
  if (sponsor.mark) {
    ctx.save();
    ctx.translate(left + fontSize * 0.58, y);
    ctx.scale(fontSize * 1.15, fontSize * 1.15);
    sponsor.mark(ctx, hi || ink, gap);
    ctx.restore();
    left += m[2];
  }
  ctx.font = sponsorFont(sponsor, fontSize);
  spaced((sponsor.track || 0) * fontSize + 'px');
  ctx.fillStyle = ink;
  ctx.fillText(sponsor.name, left, y + fontSize * 0.05);
  if (sponsor.tail) {
    ctx.font = `500 ${(fontSize * 0.5).toFixed(2)}px "Josefin Sans",sans-serif`;
    spaced('0px');
    ctx.fillText(sponsor.tail, left + m[0] + fontSize * 0.6, y + fontSize * 0.08);
  }
  ctx.restore();
}

// a sponsor stacked for a chest or an advert, centred, filling w across at most and h down at most
function sponsorStack(ctx, sponsor, x, y, width, height, ink, gap, top) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  const lines = sponsor.lines || [sponsor.name];
  const sizes = sponsor.size || [1];
  const box = lines.map((t, i) => {
    ctx.font = sponsorFont(sponsor, 100, i);
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = (sponsor.track || 0) * 100 + 'px';
    }
    const m = ctx.measureText(t);
    return {
      w: m.width * sizes[i],
      a: m.actualBoundingBoxAscent * sizes[i],
      d: m.actualBoundingBoxDescent * sizes[i],
    };
  });
  const lead = 16;
  const mk = sponsor.mark && top ? 78 : 0;
  const th = box.reduce((a, b) => a + b.a + b.d, 0) + lead * (lines.length - 1) + (mk ? mk + 18 : 0);
  const sz = Math.min(190, th * 0.92);
  const side = sponsor.mark && !top ? sz + 34 : 0;
  const tw = Math.max(...box.map(b => b.w)) + side;
  const k = Math.min(width / tw, height / th);
  ctx.translate(x, y);
  ctx.scale(k, k);
  let v = -th / 2;
  if (sponsor.mark) {
    ctx.save();
    if (top) {
      ctx.translate(0, v + mk / 2);
    } else {
      ctx.translate(-tw / 2 + sz / 2, 0);
    }
    ctx.scale(top ? mk * 1.05 : sz, top ? mk * 1.05 : sz);
    sponsor.mark(ctx, ink, gap);
    ctx.restore();
    if (top) {
      v += mk + 18;
    }
  }
  lines.forEach((t, i) => {
    ctx.font = sponsorFont(sponsor, 100 * sizes[i], i);
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = (sponsor.track || 0) * 100 * sizes[i] + 'px';
    }
    ctx.fillStyle = ink;
    v += box[i].a;
    ctx.fillText(t, side / 2, v);
    v += box[i].d + lead;
  });
  ctx.restore();
}

/* ---------- clubs ---------- */
// arm: sleeve colour. pat: what is woven in. col: collar style. sp: sponsor lettering. chest: a panel behind it, where stripes would swallow it.
const CLUBS = {
  // black and white stripes, claret cuffs, white shorts, black socks with a claret turnover
  EEA: {
    name: 'East End Athletic',
    sponsor: 'meal',
    maker: 'slant',
    home: {
      shirt: '#f4f4f2',
      shorts: '#f4f4f2',
      side: '#8f1b30',
      socks: '#17181a',
      sockTop: '#8f1b30',
      ink: '#ffffff',
      trim: '#17181a',
      cuff: '#8f1b30',
      line: '#8f1b30',
      pat: 'damask',
      chest: '#17181a',
      mean: '#8a8787',
      col: 'vee',
    },
    away: {
      shirt: '#8f1b30',
      shorts: '#17181a',
      socks: '#8f1b30',
      ink: '#ffffff',
      trim: '#17181a',
      pat: 'pins',
      col: 'crew',
    },
    squad:
      '1 Derek Stilwell|2 Greg Shiels|3 Josh Edmonds|4 Kyle Benedict|5 Andy Skerrow|6 Lee Bullock|7 Barry Nicolls|8 Gary Masson|9 Stevie Crawley|10 Craig Webster|11 Hamish Finch|14 Noel Hunter|15 Scott Thomas|17 Alec Fergus',
  },
  TRA: {
    name: 'Trafford Rovers',
    sponsor: 'spreadsheet',
    maker: 'slant',
    home: {
      shirt: '#c4141f',
      shorts: '#f3f3f1',
      socks: '#17181a',
      ink: '#ffffff',
      trim: '#17181a',
      pat: 'shards',
      col: 'polo',
    },
    away: {
      shirt: '#f0f1ee',
      shorts: '#17181a',
      socks: '#f0f1ee',
      ink: '#17181a',
      trim: '#c4141f',
      pat: 'pins',
      col: 'vee',
    },
    squad:
      '1 Senna Lambert|2 Diego Dalton|3 Luke Shorland|4 Matt de Light|5 Harry McGuinn|6 Sandro Martins|7 Mason Mountford|8 Bruno Fernando|9 Benny Seskin|10 Matty Cunningham|11 Bryan Bewmore|14 Casey Miro|15 Lenny Yarrow|17 Kobi Manning',
  },
  EAS: {
    name: 'Eastlands City',
    sponsor: 'parking',
    maker: 'dots',
    home: {
      shirt: '#7ab8e0',
      shorts: '#f5f8fa',
      socks: '#7ab8e0',
      ink: '#16305c',
      trim: '#f5f8fa',
      pat: 'wave',
      col: 'crew',
    },
    away: {
      shirt: '#5a1f4e',
      shorts: '#3a1233',
      socks: '#5a1f4e',
      ink: '#ffffff',
      trim: '#f2a7c3',
      pat: 'shards',
      col: 'vee',
    },
    squad:
      '1 Gigi Donnelly|2 Kyle Wallace|3 Reuben Dacey|4 Vince Company|5 Jon Stoneman|6 Nathan Oakey|7 Omar Marsh|8 TJ Reynolds|9 Earl Harland|10 Jack Grealey|11 Jeremy Dockerty|14 Nick O’Riley|15 Rod Reeves|17 Kevin de Brun',
  },
  STP: {
    name: 'Stanley Park',
    sponsor: 'fine',
    maker: 'loop',
    home: {
      shirt: '#b8111b',
      shorts: '#b8111b',
      socks: '#b8111b',
      ink: '#ffffff',
      trim: '#8e0d16',
      cuff: '#ffffff',
      pat: 'gates',
      col: 'button',
    },
    away: {
      shirt: '#efe4cb',
      shorts: '#24483f',
      socks: '#efe4cb',
      ink: '#24483f',
      trim: '#24483f',
      pat: 'pins',
      col: 'polo',
    },
    squad:
      '1 Al Beckett|2 Joe Gomer|3 Walter Endon|4 Virgil van Dale|5 Ibby Connaty|6 Andy Robson|7 Florian Worth|8 Dominic Sobers|9 Robbie Fowling|10 Alexis McAllen|11 Mo Salter|14 Curtis Johns|15 Jordan Hendry|17 Stevie Gerrold',
  },
  HIG: {
    name: 'Highbury Athletic',
    sponsor: 'windows',
    maker: 'dots',
    home: {
      shirt: '#cf1b24',
      arm: '#f6f6f4',
      shorts: '#f6f6f4',
      socks: '#cf1b24',
      ink: '#ffffff',
      trim: '#132257',
      cuff: '#cf1b24',
      pat: 'chevron',
      col: 'crew2',
    },
    away: {
      shirt: '#f2cb2e',
      shorts: '#132257',
      socks: '#f2cb2e',
      ink: '#132257',
      trim: '#132257',
      pat: 'wave',
      col: 'vee',
    },
    squad:
      '1 David Rayner|2 Will Saliby|3 Ben Whyte|4 Gabe Mallory|5 Tony Addams|6 Julian Timms|7 Bailey Sacker|8 Martin Oldgate|9 Terry Henry|10 Eddie Ezra|11 Marty Nelligan|14 Freddie Lumberg|15 Deacon Rice|17 Dennis Burcamp',
  },
  FUL: {
    name: 'Fulham Road',
    sponsor: 'dave',
    maker: 'slant',
    home: {
      shirt: '#1440a8',
      shorts: '#1440a8',
      socks: '#f4f5f6',
      ink: '#ffffff',
      trim: '#f4f5f6',
      pat: 'scales',
      col: 'polo',
    },
    away: {
      shirt: '#f3e487',
      shorts: '#1440a8',
      socks: '#f3e487',
      ink: '#153a8f',
      trim: '#153a8f',
      pat: 'pins',
      col: 'crew',
    },
    squad:
      '1 Rob Sanchard|2 Reece Jameson|3 Marc Curell|4 Tobin Adair|5 Ben Badger|6 Levi Colwell|7 Pete Netto|8 Frank Lampeter|9 Didi Drogan|10 Cole Parker|11 Jamie Gittings|14 Andy Santon|15 Nick Jaxon|17 Moses Casado',
  },
  SEV: {
    name: 'Seven Sisters',
    sponsor: 'beige',
    maker: 'loop',
    home: {
      shirt: '#f3f4f4',
      shorts: '#14204a',
      socks: '#f3f4f4',
      ink: '#14204a',
      trim: '#14204a',
      pat: 'trees',
      col: 'vee',
    },
    away: {
      shirt: '#23346e',
      shorts: '#23346e',
      socks: '#23346e',
      ink: '#ffffff',
      trim: '#8fd0c8',
      pat: 'shards',
      col: 'crew',
    },
    squad:
      '1 Gil Vickers|2 Pedro Porter|3 Des Udall|4 Kev Danvers|5 Ledley Kingham|6 Micky van der Venn|7 Sonny Hume|8 Ossie Ardley|9 Richie Arlidge|10 James Maddox|11 Gareth Baylis|14 Luke Modrich|15 Eric Dyer|17 Chris Romney',
  },
  TYN: {
    name: 'Tyneside United',
    sponsor: 'pies',
    maker: 'dots',
    home: {
      shirt: '#f3f4f4',
      shorts: '#17181a',
      socks: '#17181a',
      ink: '#ffffff',
      trim: '#17181a',
      pat: 'stripes',
      chest: '#17181a',
      mean: '#8a8b8c',
      col: 'crew',
    },
    away: {
      shirt: '#51308a',
      shorts: '#51308a',
      socks: '#51308a',
      ink: '#ffffff',
      trim: '#f0c53a',
      pat: 'wave',
      col: 'polo',
    },
    squad:
      '1 Nick Popham|2 Tino Livermore|3 Lewis Hallam|4 Sven Bottomley|5 Dan Byrne|6 Jamal Lassiter|7 Joel Linton|8 Robbie Leeson|9 Alan Shearing|10 Andy Gorton|11 Harvey Barnett|14 Nick Waltham|15 Jake Murray|17 Norbert Solan',
  },
  WIT: {
    name: 'Witton Park',
    sponsor: 'extra',
    maker: 'slant',
    home: {
      shirt: '#6d1432',
      arm: '#93c9ea',
      shorts: '#f4f5f6',
      socks: '#93c9ea',
      ink: '#ffffff',
      trim: '#93c9ea',
      cuff: '#6d1432',
      pat: 'hoopsoft',
      col: 'button',
    },
    away: {
      shirt: '#86c2e8',
      shorts: '#6d1432',
      socks: '#86c2e8',
      ink: '#5b102a',
      trim: '#6d1432',
      pat: 'pins',
      col: 'crew2',
    },
    squad:
      '1 Emil Martine|2 Matty Cashman|3 Luke Dignam|4 Ezra Consett|5 Tyrone Mingus|6 Paul Torrance|7 Johnny McGinty|8 Yuri Tillman|9 Ollie Watson|10 Dwight Yorkley|11 Leon Baynes|14 Morgan Rodgers|15 Gary Barrie|17 Ashley Younger',
  },
  GOR: {
    name: 'Gorgie Athletic',
    sponsor: 'sheds',
    maker: 'loop',
    home: {
      shirt: '#6b1226',
      shorts: '#f3f2ee',
      socks: '#6b1226',
      ink: '#f7efe2',
      trim: '#f3f2ee',
      pat: 'tartan',
      col: 'vee',
    },
    away: {
      shirt: '#dfe3e6',
      shorts: '#6b1226',
      socks: '#dfe3e6',
      ink: '#6b1226',
      trim: '#6b1226',
      pat: 'pins',
      col: 'polo',
    },
    squad:
      '1 Craig Gorman|2 Cal Patterson|3 Steven Kinsley|4 Craig Hackett|5 Chris Berry|6 Benny Banning|7 Rudi Skelton|8 Cam Devlyn|9 Laurie Shanklin|10 John Roberson|11 Al Forester|14 Claude Bragg|15 Kye Rowley|17 Barry Mackie',
  },
  LEI: {
    name: 'Leith Albion',
    sponsor: 'replyall',
    maker: 'slant',
    home: {
      shirt: '#0d7a3f',
      arm: '#f4f6f4',
      shorts: '#f4f6f4',
      socks: '#0d7a3f',
      ink: '#ffffff',
      trim: '#f4f6f4',
      cuff: '#0d7a3f',
      pat: 'harp',
      col: 'crew2',
    },
    away: {
      shirt: '#4d2f7c',
      shorts: '#4d2f7c',
      socks: '#4d2f7c',
      ink: '#ffffff',
      trim: '#37c98b',
      pat: 'chevron',
      col: 'vee',
    },
    squad:
      '1 Oscar Marchant|2 Lewis Millar|3 Louis Stephenson|4 Paul Hanlin|5 Warren O’Hara|6 Dylan Levett|7 Marty Boyd|8 Scott Browning|9 Kieran Bowen|10 Derek Reardon|11 Gary O’Connell|14 Frank Sauzier|15 Russ Lattimer|17 Josh Campion',
  },
  // the sky blue and white stripes stay as they were
  CHV: {
    name: 'Chipping Vale',
    sponsor: 'slowmo',
    maker: 'dots',
    home: {
      shirt: '#3fa0e2',
      shorts: '#152a4f',
      socks: '#3fa0e2',
      sockTop: '#f7f9fa',
      ink: '#14274b',
      trim: '#14274b',
      pat: 'sky',
      sp: '#e9541f',
      mean: '#8fc6ec',
      col: 'crew',
    },
    away: {
      shirt: '#e9541f',
      shorts: '#14274b',
      socks: '#e9541f',
      ink: '#ffffff',
      trim: '#14274b',
      pat: 'pins',
      col: 'vee',
    },
    squad:
      '1 Carl Rushmore|2 Milo van Eyck|3 Jay Silver|4 Bobby Tomlin|5 Liam Kitchener|6 Matt Grimley|7 Ben Sheaves|8 Josh Eccleston|9 Ellis Symes|10 Callum O’Hear|11 Dion Dubley|14 Gus Hammer|15 Dom Hyatt|17 Steve Ogden',
  },
};

for (const c in CLUBS) {
  const q = CLUBS[c];
  q.c = c;
  q.men = Object.fromEntries(
    q.squad.split('|').map(s => {
      const [, n, f] = /^(\d+) (.+)$/.exec(s);
      const i = f.indexOf(' ');
      return [n, { full: f, back: f.slice(i + 1).toUpperCase() }];
    }),
  );
  for (const k of ['home', 'away']) {
    q[k] = { ...q[k], id: c + '.' + k, c, name: q.name, club: q, sponsor: SPONSORS[q.sponsor] };
  }
}

const CLUB_CODES = Object.keys(CLUBS);
const squadMember = player => player.kit.club && player.kit.club.men[player.num];

/* ---------- who may share a pitch ---------- */
// how far apart two shirts look, on a scale where 20 is hard to tell from a gantry
const labCache = {};

const toLab = h =>
  labCache[h] ||
  (labCache[h] = (() => {
    const [r, g, b] = [1, 3, 5].map(i => {
      const v = parseInt(h.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
    const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  })());

const colourDistance = (first, second) => {
  const p = toLab(first.mean || first.shirt);
  const q = toLab(second.mean || second.shirt);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

const CLASH_DISTANCE = 34;

// the visitors change if they have to; if neither of their kits will do, the clearer of the two
const chooseKits = (home, away) => {
  const homeKit = home.home;
  return [
    homeKit,
    [away.home, away.away].find(awayKit => colourDistance(awayKit, homeKit) >= CLASH_DISTANCE) ||
      [away.home, away.away].sort((a, b) => colourDistance(b, homeKit) - colourDistance(a, homeKit))[0],
  ];
};

// a goalkeeper in his own club's crest and sponsor. Asks for one colour, takes the next if either side is wearing it
const keeperKit = (own, opposition, wanted) => {
  const first = KEEPER_KITS.indexOf(wanted);
  const k =
    [0, 1, 2, 3]
      .map(i => KEEPER_KITS[(first + i) % 4])
      .find(
        k => colourDistance(k, opposition) >= CLASH_DISTANCE && colourDistance(k, own) >= CLASH_DISTANCE,
      ) || wanted;
  return own.club
    ? {
        ...k,
        id: own.c + '.gk' + KEEPER_KITS.indexOf(k),
        c: own.c,
        name: own.name,
        club: own.club,
        sponsor: own.sponsor,
        trim: k.shorts,
        col: 'crew',
        pat: 'chevron',
      }
    : k;
};

// who restages what. Never a club that shares a city, a colour scheme or a player with either side on the day: that would give it away.
// First the side with the ball, at home. Add .away to put a side in its change kit.
const CAST = {
  'torp-2024': 'TYN LEI',
  'lampard-2010': 'EAS HIG.away',
  'mitoma-2022': 'EEA LEI',
  'diaz-2023': 'LEI FUL',
  'stones-2019': 'TYN FUL',
  'ouattara-2024': 'SEV LEI',
  'nakayama-2022': 'STP EAS',
  'andersen-2024': 'FUL GOR',
  'havertz-2026': 'EAS LEI',
  'aguero-2019': 'TRA EEA',
  'nyland-2020': 'FUL SEV',
  'delaney-2024': 'EAS WIT',
  'gvardiol-2026': 'HIG FUL',
  'kelleher-2025': 'CHV GOR',
  'bournemouth-2025': 'SEV STP',
  'ferri-2026': 'GOR LEI',
  'gyokeres-2026': 'WIT SEV',
  'williams-2026': 'TYN WIT',
  'lenglet-2025': 'EAS TYN.away',
  'fred-2019': 'CHV LEI',
  'pope-2025': 'GOR CHV',
  'konate-2026': 'EEA WIT',
  'hermoso-2026': 'TRA CHV',
  'guimaraes-2026': 'SEV GOR',
  'doue-2026': 'LEI TYN',
  'buchanan-2026': 'FUL TYN',
  'saka-2026': 'EEA TRA',
  'almiron-2026': 'HIG.away CHV',
  'beachball-2009': 'GOR SEV',
  'mendes-2005': 'GOR EAS',
  'muntari-2012': 'LEI CHV',
  'lampard-2011': 'TRA LEI',
  'mata-2012': 'STP TYN',
  'devic-2012': 'WIT LEI',
  'joaquin-2002': 'LEI EAS',
  'dossantos-2014': 'EAS TYN',
  'tevez-2010': 'TYN STP',
  'perisic-2018': 'GOR TYN',
  'boly-2018': 'TYN GOR',
  'sterling-2019': 'STP LEI',
  'palmer-2026': 'TYN HIG',
  'firmino-2019': 'CHV SEV',
  'benfica-2026': 'EAS EEA',
  'hinshelwood-2025': 'HIG TYN',
  'fabinho-2020': 'LEI SEV',
};

const castOf = id =>
  CAST[id].split(' ').map(s => {
    const [c, k] = s.split('.');
    return CLUBS[c][k || 'home'];
  });

// every typeface the kits, boards and graphics draw with. A slow font server may hold the game up for a few seconds, never for good
const FONTS = [
  ...new Set([
    ...Object.values(SPONSORS)
      .flatMap(s => [s.font, s.font2])
      .filter(Boolean),
    '400 $px Anton',
    '700 $px "Barlow Condensed"',
    '800 $px "Barlow Condensed"',
    '500 $px "Josefin Sans"',
    '900 $px "Sofia Sans Extra Condensed"',
  ]),
].map(f => f.replace('$', 40));

const fontsReady = () =>
  Promise.race([
    Promise.all(FONTS.map(f => document.fonts?.load(f))).catch(() => {}),
    new Promise(ok => setTimeout(ok, 6000)),
  ]);

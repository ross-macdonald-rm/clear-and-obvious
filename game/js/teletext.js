// The same result as a page of teletext, laid out the way the football pages were: 40 characters by 25 rows, eight colours, home side on the left,
// away side on the right, the detail in small type underneath, four coloured page names along the bottom. Drawn in code; the service is invented.
const TELETEXT_COLOURS = {
  k: '#000',
  r: '#f00',
  g: '#0f0',
  y: '#ff0',
  b: '#00f',
  m: '#f0f',
  c: '#0ff',
  w: '#fff',
};

const CELL_WIDTH = 26;
const CELL_HEIGHT = 35;
const MARGIN_X = 34;
const MARGIN_Y = 30;
const TELETEXT_WIDTH = CELL_WIDTH * 40 + 2 * MARGIN_X;
const TELETEXT_HEIGHT = CELL_HEIGHT * 25 + 2 * MARGIN_Y;

// big letters are made of blocks, two across and three down in each character, as they had to be
const BLOCK_LETTERS = {
  F: '111111 110000 110000 111110 110000 110000 110000',
  O: '011110 110011 110011 110011 110011 110011 011110',
  T: '111111 001100 001100 001100 001100 001100 001100',
  B: '111110 110011 110011 111110 110011 110011 111110',
  A: '011110 110011 110011 111111 110011 110011 110011',
  L: '110000 110000 110000 110000 110000 110000 111111',
};

const shortTeamNames = text =>
  text
    .replace(/Manchester/g, 'Man')
    .replace(/United/g, 'Utd')
    .replace('Paris Saint-Germain', 'Paris SG')
    .replace('Nottingham', 'Nottm')
    .replace('Sheffield', 'Sheff');

function drawTeletext(story) {
  const now = new Date();
  const total = tour.log.length;
  const twoDigits = x => String(x).padStart(2, '0');
  return canvas(TELETEXT_WIDTH, TELETEXT_HEIGHT, ctx => {
    ctx.fillStyle = TELETEXT_COLOURS.k;
    ctx.fillRect(0, 0, TELETEXT_WIDTH, TELETEXT_HEIGHT);
    ctx.font = '100px Bedstead,"Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const letterWidth = ctx.measureText('M').width || 60;
    const columnX = colour => MARGIN_X + colour * CELL_WIDTH;
    const rowY = r => MARGIN_Y + r * CELL_HEIGHT;
    const bar = (row, h, colour, x = 0, w = 40) => {
      ctx.fillStyle = TELETEXT_COLOURS[colour];
      ctx.fillRect(columnX(x), rowY(row), w * CELL_WIDTH, h * CELL_HEIGHT);
    };

    // one letter to a cell. double height letters take two rows
    const put = (row, col, text, colour = 'w', tall = 1) => {
      ctx.fillStyle = TELETEXT_COLOURS[colour];
      [...text].forEach((letter, i) => {
        if (letter === ' ' || col + i > 39) {
          return;
        }
        ctx.save();
        ctx.translate(columnX(col + i), rowY(row + 0.8 * tall));
        ctx.scale(CELL_WIDTH / letterWidth, (CELL_HEIGHT / 100) * tall);
        ctx.fillText(letter, 0, 0);
        ctx.restore();
      });
    };
    const right = (row, end, text, colour, tall) => put(row, end - [...text].length, text, colour, tall);
    const mid = (row, text, colour, tall) =>
      put(row, Math.max(0, (40 - [...text].length) >> 1), text, colour, tall);
    const art = (rows, x, y, colour) => {
      ctx.fillStyle = TELETEXT_COLOURS[colour];
      rows.split(' ').forEach((r, j) =>
        [...r].forEach((v, i) => {
          if (+v) {
            ctx.fillRect(
              columnX(0) + ((x + i) * CELL_WIDTH) / 2,
              Math.round(rowY(1) + ((y + j) * CELL_HEIGHT) / 3),
              CELL_WIDTH / 2,
              Math.ceil(CELL_HEIGHT / 3),
            );
          }
        }),
      );
    };
    put(0, 0, 'P338');
    put(0, 7, 'GROANTEXT 338');
    put(
      0,
      21,
      now
        .toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })
        .replace(',', '')
        .slice(0, 10),
    );
    put(
      0,
      32,
      `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}/${twoDigits(now.getSeconds())}`,
      'y',
    );
    bar(1, 3, 'g', 0, 7);
    bar(1, 3, 'b', 7, 33);
    art(
      '00011111000 01111111110 01111111110 11111111111 11111111111 11111111111 01111111110 01111111110 00011111000',
      1,
      0,
      'w',
    );
    art(
      '00000000000 00010001000 00000000000 00000100000 10011111001 00001110000 00000000000 00100000100 00000000000',
      1,
      0,
      'k',
    );
    [...'FOOTBALL'].forEach((letter, i) => art(BLOCK_LETTERS[letter], (18 + i * 7.5) | 0, 1, 'y'));

    // a rule of separated blocks
    ctx.fillStyle = TELETEXT_COLOURS.c;
    for (let i = 0; i < 80; i++) {
      ctx.fillRect(
        columnX(0) + (i * CELL_WIDTH) / 2 + 2,
        rowY(4) + 3,
        CELL_WIDTH / 2 - 4,
        CELL_HEIGHT / 3 - 5,
      );
    }

    // every block has an empty row above it
    put(5, 0, story.head, 'y', 2);
    if (match) {
      right(5, 40, 'FULL TIME', 'g', 2);
      put(8, 0, match.home.name, 'w', 2);
      mid(8, match.sc.join('-'), 'y', 2);
      right(8, 40, match.away.name, 'w', 2);
      put(11, 0, 'The calls', 'g');
      right(11, 40, 'You', 'g');
      tour.log.forEach(([k, ok], i) => {
        const row = 12 + i;
        put(row, 0, CALL_LABELS[match.kinds[k]]);
        put(row, 18, `${match.min[k]} min`, 'c');
        right(row, 40, ok ? 'RIGHT' : 'WRONG', ok ? 'g' : 'r');
      });
      put(13 + total, 0, 'Total right', 'y');
      right(13 + total, 40, story.mark.replace('/', ' out of '), 'y');
      const L = [''];
      for (const letter of story.body[story.body.length - 1].split(' ')) {
        const l = L[L.length - 1];
        if (l && l.length + 1 + letter.length > 40) {
          L.push(letter);
        } else {
          L[L.length - 1] = l ? l + ' ' + letter : letter;
        }
      }
      L.forEach((l, i) => put(15 + total + i, 0, l));
    } else {
      right(5, 40, `You ${tour.you}-${tour.them} Refs`, 'w', 2);
      put(8, 0, 'The calls', 'g');
      right(8, 33, 'You', 'g');
      right(8, 40, 'Refs', 'g');
      tour.log.forEach(([k, ok], i) => {
        const letter = REAL_CALLS[k];
        const row = 9 + i * 3;
        put(row, 0, shortTeamNames(letter.match));
        put(row + 1, 0, `${CALL_LABELS[letter.build]} ${letter.when.slice(-4)}`, 'c');
        for (const [end, o] of [
          [33, ok],
          [40, letter.right],
        ]) {
          right(row, end, o ? 'RIGHT' : 'WRONG', o ? 'g' : 'r');
        }
      });
    }
    for (const [x, text, colour] of [
      [0, 'Groans', 'r'],
      [9, 'Transfers', 'g'],
      [22, 'Horoscopes', 'y'],
      [35, 'Lunch', 'c'],
    ]) {
      put(24, x, text, colour);
    }
  });
}

// every result opens on the back page; teletext is one tap away
function showView(view) {
  $('page').hidden = view === 'text';
  $('tele').hidden = view !== 'text';
  for (const geometry of $('views').children) {
    geometry.setAttribute('aria-pressed', geometry.dataset.v === view);
  }
}

$('views').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    showView(b.dataset.v);
  }
};

async function setPicture(img, drawing, type, alt) {
  const blob = await new Promise(resolve => drawing.toBlob(resolve, type, 0.9));
  if (img.src) {
    URL.revokeObjectURL(img.src);
  }
  img.src = URL.createObjectURL(blob);
  img.alt = alt;
}

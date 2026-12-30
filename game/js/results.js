// The results screen: the table, the back page and the teletext page.

// one table for both kinds of game: what it was, when, and a tick or a cross
const CALL_LABELS = {
  line: 'Goal line',
  bar: 'Goal line',
  hook: 'Goal line',
  carry: 'Goal line',
  cutback: 'In or out',
  offside: 'Offside',
  block: 'Handball',
  shoulder: 'Handball',
  control: 'Handball',
  tackle: 'Tackle',
  edge: 'Edge of the box',
  beach: 'Beach ball',
};

function fillResultsTable(right, total, officials) {
  const table = $('end');
  const add = (parent, tag, text, className) => {
    const child = document.createElement(tag);
    if (text !== undefined) {
      child.textContent = text;
    }
    if (className) {
      child.className = className;
    }
    parent.append(child);
    return child;
  };
  const addRow = (parent, tag, heading, ...cells) => {
    const tableRow = add(parent, 'tr');
    const headingCell = add(tableRow, 'th', heading);
    headingCell.scope = tag;
    for (const text of cells) {
      const child = add(tableRow, tag === 'col' ? 'th' : 'td', text);
      if (tag === 'col') {
        child.scope = 'col';
      }
    }
    return tableRow;
  };
  table.innerHTML = '';
  table.classList.toggle('solo', !!match);
  const mark = (tableRow, ok) => {
    const cell = add(tableRow, 'td', undefined, ok ? 'yes' : 'nay');
    cell.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ok ? 'M5 12.5l4.6 4.6L19 7.5' : 'M7 7l10 10M17 7L7 17'}"/></svg><span class="sr">${ok ? 'Right' : 'Wrong'}</span>`;
  };
  addRow(add(table, 'thead'), 'col', match ? 'Call' : 'Match', 'You', ...(match ? [] : ['Officials']));
  const body = add(table, 'tbody');
  for (const [index, ok] of tour.log) {
    const call = match ? null : REAL_CALLS[index];
    const tableRow = addRow(body, 'row', call ? call.match : CALL_LABELS[match.kinds[index]]);
    add(
      tableRow.firstChild,
      'small',
      call
        ? `${call.ans === 'dive' ? 'Dive' : CALL_LABELS[call.build]}, ${call.when.match(/\d{4}$/)[0]}`
        : `${ordinal(match.min[index])} minute`,
    );
    mark(tableRow, ok);
    if (call) {
      mark(tableRow, call.right);
    }
  }
  addRow(
    add(table, 'tfoot'),
    'row',
    'Total right',
    `${right}/${total}`,
    ...(match ? [] : [`${officials}/${total}`]),
  );
}

// the end of a set or a match
async function showResults() {
  phase = 'end';
  const story = writeStory();
  await Promise.all(
    [
      '700 30px "Sofia Sans"',
      '700 30px "Sofia Sans Extra Condensed"',
      '800 30px "Sofia Sans Extra Condensed"',
      '30px Bedstead',
    ].map(f => document.fonts?.load(f)),
  ).catch(() => {});
  loadIncident(realIndex >= 0 ? stageRealCall(story.shot) : stageMatchCall(match, story.shot));
  story.club = incident.star[0].kit.club;
  const page = printPage(story, pressPhoto);
  const pageImage = $('page');
  const total = tour.log.length;
  const right = tour.you;
  const officials = tour.them;
  await Promise.all([
    setPicture(
      pageImage,
      page,
      'image/jpeg',
      `Daily Groan back page. ${story.head} ${story.strap}. ${story.body.join(' ')}`,
    ),
    setPicture(
      $('tele'),
      drawTeletext(story),
      'image/png',
      `Teletext page. ${story.head} ${story.strap}. ${story.body[story.body.length - 1]}`,
    ),
  ]);
  showView('paper');
  $('ph').textContent = match
    ? right === total
      ? 'A perfect match'
      : `${right} of ${total} right`
    : right > officials
      ? 'You beat the officials'
      : right === officials
        ? 'Level with the officials'
        : 'The officials win';
  $('pt').textContent = match
    ? `Final score: ${match.home.name} ${match.sc[0]}, ${match.away.name} ${match.sc[1]}. Your calls decided it.`
    : '';
  $('pt').hidden = !match;
  fillResultsTable(right, total, officials);
  shareWords = `I got ${right} of ${total} ${match ? '' : 'real '}calls right in ${GAME_NAME}.${match ? '' : ` The real officials got ${officials}.`} Can you do better?`;
  prepareShareLinks();
  $('desk').hidden = true;
  $('paper').hidden = false;
  $('paper').scrollTop = 0;
  saveState();
}

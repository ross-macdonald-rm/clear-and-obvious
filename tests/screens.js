// Saves pictures of the main screens in tests/output, to look at or to compare before and after a change.
//   node screens.js [folder name]
const fs = require('fs');
const path = require('path');
const { openGame, check } = require('./lib');

const SIZES = { phone: [390, 844], small: [320, 568], desktop: [1280, 720], sideways: [740, 360] };
const CALLS = ['aguero-2019', 'diaz-2023', 'beachball-2009'];
const OUT = path.join(__dirname, 'output', process.argv[2] || 'screens');

async function photograph(name, [width, height]) {
  const page = await openGame({ width, height });
  const save = shot => page.screenshot({ path: path.join(OUT, `${name}-${shot}.png`) });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: '* { animation: none !important; transition: none !important }' });

  // stop the clock, so each picture is drawn only when asked for
  await page.evaluate(() => {
    requestAnimationFrame = () => 0;
    tick = () => {};
    showIntro = () => {
      phase = 'check';
      $('intro').hidden = true;
    };
    wipe = change => {
      change();
      updateControls();
    };
    window.drawNow = () => {
      resize();
      staleThumbs = 7;
      for (let i = 0; i < 4; i++) {
        canSmear = 0;
        draw();
      }
    };
    $('still')?.remove();
    setTime(incident.T);
    drawNow();
  });
  await save('title');
  for (const id of CALLS) {
    await page.evaluate(wanted => {
      const index = REAL_CALLS.findIndex(call => call.id === wanted);
      realIndex = 0;
      tour = { you: 0, them: 0, log: [], hand: [index] };
      nextCall();
      playing = 0;
      setTime(incident.key);
      updateControls();
      drawNow();
    }, id);
    await save(id);
    await page.evaluate(() => {
      decide(truth.ans);
      reveal = null;
      setTime(incident.key);
      drawNow();
    });
    await save(id + '-answer');
  }
  await page.evaluate(async () => {
    realIndex = 1;
    await showResults();
  });
  await save('results');
  const problems = page.problems;
  await page.done();
  return problems;
}

fs.mkdirSync(OUT, { recursive: true });
check('Screens', async () =>
  (await Promise.all(Object.entries(SIZES).map(([name, size]) => photograph(name, size)))).flat(),
);

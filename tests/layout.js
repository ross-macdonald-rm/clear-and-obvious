// Shows every real call at a range of screen sizes and looks for words or buttons that are cut off or pushed off the screen.
const { openGame, check } = require('./lib');

const SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [844, 390],
  [1024, 600],
  [1440, 900],
];

function lookForSpills() {
  const found = new Set();
  const look = id => {
    for (const element of document.querySelectorAll('#desk *')) {
      if (!element.offsetParent || element.closest('#main, svg, #wheel, #cams')) {
        continue;
      }
      const name = element.id || element.className || element.tagName;
      const box = element.getBoundingClientRect();
      if (box.right > innerWidth + 1 || (box.bottom > innerHeight + 1 && !element.closest('#deck'))) {
        found.add(`${id}: ${name} is off the screen`);
      }
      const isWords = !element.children.length && element.textContent.trim();
      if (
        isWords &&
        getComputedStyle(element).display !== 'inline' &&
        element.scrollWidth > element.clientWidth + 1
      ) {
        found.add(`${id}: ${name} is cut off`);
      }
    }
  };
  REAL_CALLS.forEach((details, index) => {
    realIndex = 0;
    match = null;
    tour = { you: 0, them: 0, log: [], hand: [index, 0] };
    nextCall();
    phase = 'check';
    updateControls();
    look(details.id);
    decide(truth.ans);
    reveal = null;
    look(details.id + ', answered');
  });
  return [...found];
}

check('Layout', async () => {
  const page = await openGame({ scale: 0.5 });
  await page.evaluate(() => {
    // only the layout matters here, so nothing is drawn and nothing waits
    draw = () => {};
    requestAnimationFrame = () => 0;
    showIntro = () => ($('intro').hidden = true);
    wipe = change => {
      change();
      updateControls();
    };
  });
  const failures = [];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    const found = await page.evaluate(lookForSpills);
    failures.push(...found.map(problem => `${width}x${height} ${problem}`));
  }
  failures.push(...page.problems);
  await page.done();
  console.log(`  45 calls at ${SIZES.length} sizes`);
  return failures;
});

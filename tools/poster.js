// Takes the two pictures of the opening scene that are shown while the game loads (home-tall and home-wide).
//   node tools/poster.js <width> <height> <scale> <picture.png>
// Needs the packages in tests/ (npm install there first).
const { openGame } = require('../tests/lib');

(async () => {
  const [width, height, scale, file] = process.argv.slice(2);
  const page = await openGame({ width: +width, height: +height, scale: +scale });
  await page.addStyleTag({ content: 'body > *:not(#gl) { display: none !important }' });
  await page.evaluate(() => {
    tick = () => {};
    quality = 0;
    resize();
    setTime(incident.T - COVER_TIMING.lead);
    draw();
  });
  await page.screenshot({ path: file });
  await page.done();
})();

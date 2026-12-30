// Plays a full game of real calls and a full made-up match with real clicks, and tries every control on the way.
const { openGame, check } = require('./lib');

const CALLS = 5;
const WRONG_ON = [1, 4]; // the calls to get wrong on purpose

async function play(mode) {
  const failures = [];
  const page = await openGame({
    width: 390,
    height: 700,
    scale: 0.5,
    hash: mode === 'match' ? '#m4711' : '',
  });
  // the softest picture, as on a slow phone, because this is about the controls
  await page.evaluate(() => {
    quality = 3;
    resize();
  });
  const expect = (what, ok) => ok || failures.push(`${mode}: ${what}`);
  const state = () =>
    page.evaluate(() => ({
      time,
      line: offsideLineX,
      camera: cameraIndex,
      zoom: views[cameraIndex].z,
      playing,
    }));
  const middle = async selector => {
    const box = await page.locator(selector).boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const drag = async (x, y, toX, toY) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move((x + toX) / 2, (y + toY) / 2);
    await page.mouse.move(toX, toY);
    await page.mouse.up();
  };

  async function tryControls() {
    await page.evaluate(() => {
      playing = 0;
      setTime(1);
    });
    const start = await state();
    let [x, y] = await middle('#wheel');
    await drag(x, y, x + 50, y);
    const wound = await state();
    expect('the wheel winds the replay', wound.time > start.time);
    await page.click('#back');
    expect('the back button goes back a frame', Math.abs(wound.time - (await state()).time - 0.02) < 1e-6);
    await page.click('#fwd');
    expect('the forward button returns', Math.abs(wound.time - (await state()).time) < 1e-6);
    [x, y] = await middle('#track');
    await page.mouse.click(x / 2, y);
    expect('the timeline moves the replay', (await state()).time !== wound.time);
    await page.click('#zi');
    expect('the zoom button zooms in', (await state()).zoom > 1);
    await page.click('#zo');
    await page.click('#cams button:nth-child(2)');
    expect('the second camera can be chosen', (await state()).camera === 1);
    await page.keyboard.press('1');
    expect('the 1 key chooses the first camera', (await state()).camera === 0);
    await page.click('#play');
    expect('the play button plays', (await state()).playing);
    await page.click('#play');
    const pinched = await page.evaluate(() => {
      const picture = $('main');
      picture.setPointerCapture = () => {};
      const finger = (type, pointerId, clientX) =>
        picture.dispatchEvent(new PointerEvent(type, { pointerId, clientX, clientY: 200, bubbles: true }));
      finger('pointerdown', 11, 150);
      finger('pointerdown', 12, 200);
      finger('pointermove', 12, 300);
      finger('pointerup', 11, 150);
      finger('pointerup', 12, 300);
      delete picture.setPointerCapture;
      const { z } = views[cameraIndex];
      views[cameraIndex] = { z: 1, x: 0.5, y: 0.5 };
      return z;
    });
    expect('two fingers zoom in', pinched > 1);
  }

  await page.click(mode === 'match' ? '#rand' : '#start');
  let triedLine = false;
  for (let i = 0; i < CALLS; i++) {
    await page.waitForFunction(() => phase === 'intro' || (phase === 'check' && !turningPage));
    if (i === 0) {
      expect('the teams are introduced', await page.locator('#intro').isVisible());
      await page.click('#skip');
      await page.waitForFunction(() => phase === 'check' && $('intro').hidden && playing);
      await tryControls();
    }
    if (!triedLine && (await page.evaluate(() => !!incident.tool))) {
      triedLine = true;
      const before = await state();
      const [x, y] = await middle('#main');
      await drag(x, y, x + 30, y);
      expect('the offside line can be dragged', (await state()).line !== before.line);
    }
    const choice = await page.evaluate(
      wrong => (wrong ? incident.opts.find(option => option[0] !== truth.ans)[0] : truth.ans),
      WRONG_ON.includes(i),
    );
    await page.click(`.call[data-o="${choice}"]`);
    await page.waitForFunction(() => phase === 'verdict' && !$('verdict').hidden && !reveal, null, {
      timeout: 60000,
    });
    const said = await page.locator('#res').textContent();
    expect(`call ${i + 1} is marked ${said}`, said.startsWith(WRONG_ON.includes(i) ? 'Wrong' : 'Right'));
    await page.click('#next');
  }
  await page.waitForFunction(() => phase === 'end' && !$('paper').hidden, null, { timeout: 60000 });
  const right = CALLS - WRONG_ON.length;
  expect(
    'the score is right',
    (await page.locator('#end tfoot').textContent()).includes(`${right}/${CALLS}`),
  );
  await page.click('#views [data-v=text]');
  expect('the teletext page shows', await page.locator('#tele').isVisible());
  await page.click('#pshare');
  const link = await page.locator('#to-whatsapp').getAttribute('href');
  expect('the shared words carry the score', decodeURIComponent(link).includes(`I got ${right} of ${CALLS}`));
  await page.click('#phome');
  await page.waitForFunction(() => phase === 'cover');
  failures.push(...page.problems);
  await page.done();
  return failures;
}

check('Full games', async () => (await Promise.all([play('real'), play('match')])).flat());

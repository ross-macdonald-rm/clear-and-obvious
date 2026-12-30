// Stages every real call and 40 made-up matches, measures each one, and compares the answers with answers.json.
//   node answers.js          check
//   node answers.js --save   keep the present answers as the right ones
const fs = require('fs');
const path = require('path');
const { openGame, check } = require('./lib');

const FILE = path.join(__dirname, 'answers.json');
const MATCHES = 40;

function measureAll(matches) {
  const results = {};
  const wrong = [];
  const record = (id, call) => {
    loadIncident(call);
    const distance = truth.over ?? truth.gap;
    results[id] = distance === undefined ? truth.ans : `${truth.ans} ${(distance * 1000).toFixed(1)}mm`;
    if (truth.ans !== call.ans) {
      wrong.push(`${id}: measured ${truth.ans}, but the game says ${call.ans}`);
    }
    if (!call.opts.some(option => option[0] === truth.ans)) {
      wrong.push(`${id}: no button for the answer ${truth.ans}`);
    }
  };
  REAL_CALLS.forEach((details, index) => record(details.id, stageRealCall(index)));
  for (let seed = 1; seed <= matches; seed++) {
    match = makeMatch(seed);
    for (let i = 0; i < CALLS_PER_MATCH; i++) {
      match.i = i;
      record(`match ${seed}, call ${i + 1}`, stageMatchCall(match));
    }
  }
  return { results, wrong };
}

check('Answers', async () => {
  const page = await openGame({ width: 200, height: 300, scale: 0.5 });
  await page.evaluate(() => {
    draw = () => {};
  });
  const { results, wrong } = await page.evaluate(measureAll, MATCHES);
  const failures = [...page.problems, ...wrong];
  await page.done();
  if (process.argv.includes('--save')) {
    fs.writeFileSync(FILE, JSON.stringify(results, null, 2) + '\n');
  }
  const expected = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const id of new Set([...Object.keys(expected), ...Object.keys(results)])) {
    if (expected[id] !== results[id]) {
      failures.push(`${id}: was ${expected[id]}, now ${results[id]}`);
    }
  }
  console.log(`  ${Object.keys(results).length} calls measured`);
  return failures;
});

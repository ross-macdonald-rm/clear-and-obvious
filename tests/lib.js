// Opens the game in a real browser, with a fixed clock and fixed dice so every run is the same.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
};

const serve = folder =>
  http
    .createServer((request, response) => {
      const address = decodeURIComponent(request.url.split('?')[0]);
      const file = path.join(folder, address === '/' ? 'index.html' : address);
      if (!file.startsWith(folder) || !fs.existsSync(file)) {
        response.writeHead(404);
        return response.end();
      }
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(response);
    })
    .listen(0);

function fixClockAndDice(saved) {
  let seed = 12345;
  Math.random = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6d2b79f5) | 0;
    return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
  };
  const RealDate = Date;
  const fixed = RealDate.UTC(2026, 11, 30, 14);
  Date = class extends RealDate {
    constructor(...given) {
      super(...(given.length ? given : [fixed]));
    }
    static now() {
      return fixed;
    }
  };
  for (const key in saved) {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, saved[key]);
    }
  }
}

// returns a Playwright page showing the title screen, with the page's own errors collected in page.problems.
// FOLDER=site checks the built website instead of the source
async function openGame({
  width = 390,
  height = 844,
  scale = 1,
  hash = '',
  folder = process.env.FOLDER || 'game',
} = {}) {
  const server = serve(path.join(ROOT, folder));
  const browser = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    locale: 'en-GB',
    timezoneId: 'Europe/London',
  });
  await context.addInitScript(fixClockAndDice, { 'varroom.mute': '1' });
  await context.route('https://cdnjs.cloudflare.com/**/three.min.js', route =>
    route.fulfill({ path: path.join(ROOT, 'website/three.min.js'), contentType: 'text/javascript' }),
  );
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', error => page.problems.push(error.stack));
  page.on('response', response => {
    if (response.status() >= 400) {
      page.problems.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.goto(`http://localhost:${server.address().port}/${hash}`);
  await page.waitForFunction(() => phase === 'cover' && !$('start').disabled, null, { timeout: 120000 });
  page.done = async () => {
    await browser.close();
    server.close();
  };
  return page;
}

// runs a check and ends with a clear pass or fail
async function check(name, run) {
  const failures = await run().catch(error => [error.stack]);
  failures.forEach(failure => console.log('  ' + failure));
  console.log(`${name}: ${failures.length ? `${failures.length} problems` : 'passed'}`);
  process.exitCode = failures.length ? 1 : 0;
}

module.exports = { openGame, check };

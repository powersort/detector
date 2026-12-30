#!/usr/bin/env node
/* Opens the page and the small card in real browsers. Do they say the right thing about the sort of the browser?
 *   npm install --no-save playwright && npx playwright install --with-deps
 *   node build.js && node test/browsers.js [chromium] [firefox] [webkit] */
const fs = require('fs'),
  http = require('http'),
  path = require('path'),
  playwright = require('playwright'),
  SD = require('../src/all.js');
const DIST = path.join(__dirname, '..', 'dist');
/* what is expected: the sort of arrays, that of typed arrays, and the answer of the card. An engine that changes its
 * sort shows up here */
const WANT = {
  chromium: ['v8', 'glibc', 'powersort'],
  firefox: ['spidermonkey', 'spidermonkey', 'other'],
  webkit: ['jsc', 'jsc-typed', 'powersort']
};
const HOST = `<!DOCTYPE html><html lang="en"><title>a page with the card</title><body style="background:#001C6B">
  <header style="height:80px"></header><main style="height:3000px"><div data-powersort-gadget></div></main><script src="gadget.js" defer></script>`;
const server = http.createServer((q, r) => {
  const f = q.url.split(/[?#]/)[0].slice(1);
  if (f === 'host.html') return r.writeHead(200, { 'content-type': 'text/html' }).end(HOST);
  if (f !== 'index.html' && f !== 'gadget.js') return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' });
  r.end(fs.readFileSync(path.join(DIST, f)));
});
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WANT);

server.listen(0, '127.0.0.1', async () => {
  const here = `http://127.0.0.1:${server.address().port}/`;
  let bad = 0;
  const check = (browser, what, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) bad++;
    console.log(`${ok ? 'ok    ' : 'WRONG '}${browser}, ${what}: ${got}${ok ? '' : ' instead of ' + want}`);
  };
  for (const name of names) {
    const options = name === 'chromium' && process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {},
      browser = await playwright[name].launch(options),
      full = `${name} ${browser.version()}`,
      page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    /* do not filter requests with page.route(): in WebKit this stops the page's worker */
    page.on('pageerror', (e) => errors.push(e.message));

    const verdict = async () => {
      await page.waitForFunction(
        () => document.getElementById('busy').hidden && document.getElementById('verdictTitle').textContent,
        null,
        { timeout: 120000 }
      );
      return page.textContent('#verdictTitle');
    };
    await page.goto(here + 'index.html');
    check(full, 'arrays', await verdict(), SD.libraryById(WANT[name][0]).name);
    await page.click('#runTyped');
    await page.waitForTimeout(100);
    check(full, 'typed arrays', await verdict(), SD.libraryById(WANT[name][1]).name);
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width: width, height: 844 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(full, `page fits into ${width} px`, over <= 0, true);
    }

    await page.goto(here + 'host.html');
    const card = page.locator('#powersort-gadget');
    await card.waitFor({ state: 'visible', timeout: 15000 });
    check(full, 'card', await card.getAttribute('data-verdict'), WANT[name][2]);
    const inside = page.locator('main [data-powersort-gadget]');
    check(full, 'card in the text', await inside.getAttribute('data-verdict'), WANT[name][2]);
    check(full, 'link of the card', await card.locator('a').evaluate((a) => a.href), here);
    await card.locator('button').click();
    await page.reload();
    await page.waitForTimeout(1500);
    check(full, 'card is back after a reload', await card.count(), 1);
    check(full, 'errors', errors, []);
    await browser.close();
  }
  server.close();
  console.log(bad ? `\n${bad} wrong` : '\nall right');
  process.exitCode = bad ? 1 : 0;
});

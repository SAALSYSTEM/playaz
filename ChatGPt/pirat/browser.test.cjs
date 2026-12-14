'use strict';
// Optional browser check: Playwright with Chromium, no server or build required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const url = pathToFileURL(path.join(__dirname, 'index.html')).href;

test('Hafen, Touch, Pause, Schild, Sieg, Auswahl, Untergang, Neustart und Rekord', async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.setDefaultTimeout(5000);
  // Drive animation frames with a controlled clock, using real browser input.
  await page.addInitScript(() => {
    let now = 0;
    let queue = [];
    Math.random = () => 0.5;
    performance.now = () => now;
    window.requestAnimationFrame = (f) => queue.push(f);
    window.advance = (ms) => {
      while (ms > 0) {
        const dt = Math.min(50, ms);
        now += dt;
        ms -= dt;
        const batch = queue;
        queue = [];
        for (const f of batch) f(now);
      }
    };
  });
  const advance = (ms) => page.evaluate((n) => window.advance(n), ms);
  const text = (id) => page.locator(id).textContent();
  const tap = async (selector) => {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box, selector);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  await page.goto(url);
  await page.waitForSelector('#go:enabled', { state: 'attached' });
  await advance(50);
  await tap('#soundBtn');
  await tap('#help');
  await tap('#actions button');
  await tap('#go');
  await advance(300);
  await page.keyboard.press('Escape');
  assert.equal(await text('#heading'), 'Pause');
  await advance(6000);
  await tap('#actions button.gold');
  await advance(3600);
  await tap('#guard');
  await advance(200);
  assert.equal(await text('#hp'), '100');
  assert.equal(await text('#foeHp'), '48');
  const box = await page.locator('#fire').boundingBox();
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + 35, y: box.y + 20 }],
  });
  await advance(760);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await advance(800);
  assert.equal(await text('#foeHp'), '7');
  await page.keyboard.down('Space');
  await advance(760);
  await page.keyboard.up('Space');
  await advance(2200);
  assert.equal(await text('#heading'), 'Beute wählen');
  assert.equal(await page.locator('.pick').count(), 3);
  await tap('.pick:first-child');
  assert.equal(await text('#level'), '2');
  await advance(27000);
  assert.equal(await text('#heading'), '650 Punkte');
  await tap('#actions button.gold');
  assert.equal(await text('#level'), '1');
  assert.equal(await text('#points'), '0');
  await page.reload();
  await page.waitForSelector('#go:enabled', { state: 'attached' });
  assert.equal(await text('#record'), '650');
  assert.equal(await page.locator('#soundBtn').getAttribute('aria-label'), 'Ton einschalten');
  assert.deepEqual(errors, []);
});

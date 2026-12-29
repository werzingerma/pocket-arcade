import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { chromium } from 'playwright';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css',
  '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png'
};

// Use a subdirectory like GitHub Pages. Only serve static application files.
async function fixture(missing) {
  const prefix = '/pocket-arcade/';
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/') return res.end('Another project');
    const file = path.slice(prefix.length) || 'index.html';
    if (file !== missing && path.startsWith(prefix) && /^(?:(?:games|css|icons)\/)?[\w-]+\.(?:html|css|js|json|png)$/.test(file)) {
      try {
        const body = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-store' });
        return res.end(body);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    res.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}${prefix}`, server };
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const site = process.argv[2] ? { url: process.argv[2] } : await fixture();
const base = new URL(site.url);
const errors = [];

async function check(entry, width) {
  const context = await browser.newContext({ viewport: { width, height: 844 } });
  context.setDefaultTimeout(15000);
  context.on('page', page => page.on('pageerror', err => errors.push(err.message)));
  const first = await context.newPage();
  await first.goto(base.origin);
  await first.evaluate(async () => {
    await caches.open('another-project-v1');
    await caches.open('pocket-arcade-v1');
  });
  await first.goto(new URL(entry, base).href);
  await first.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  const names = await first.evaluate(() => caches.keys());
  assert(names.includes('another-project-v1'));
  assert(!names.includes('pocket-arcade-v1'));
  if (!entry) await first.getByText('funktioniert auch offline').waitFor();
  await first.close();

  // No game was opened during setup when entry is the home page.
  await context.setOffline(true);
  const page = await context.newPage();
  const open = async path => {
    const response = await page.goto(new URL(path, base).href);
    assert(response.ok() && response.fromServiceWorker(), path);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    assert(await page.evaluate(() => Array.from(document.styleSheets).some(sheet => sheet.cssRules.length > 0)));
  };

  await open('');
  await page.getByText('funktioniert auch offline').waitFor();
  const games = await page.locator('.games a').evaluateAll(links => links.map(a => [a.href, a.textContent]));
  assert.equal(games.length, 3);
  const manifest = await page.evaluate(async () => {
    const manifest = await (await fetch('manifest.json')).json();
    for (const { src } of manifest.icons) {
      const icon = new Image();
      icon.src = src;
      await icon.decode();
    }
    return manifest;
  });
  assert.equal(new URL(manifest.start_url, base).href, base.href);
  assert.equal(new URL(manifest.scope, base).href, base.href);

  for (const [url, title] of games) {
    await open(url);
    assert.equal(await page.title(), title);
    if (title === 'minesweeper') {
      await page.click('[data-difficulty="medium"]');
      assert.equal(await page.locator('.mine-cell').count(), 100);
    } else {
      await page.click('#startBtn');
      assert(await page.evaluate(() => typeof isRunning !== 'undefined' ? isRunning : running));
    }
    await page.click('.back-btn');
    await page.locator('.games').waitFor();
  }
  await open('games/snake.html?source=homescreen');
  assert.equal(await page.title(), 'snake');
  await open('games/unbekannt.html');
  assert.equal(page.url(), new URL('index.html', base).href);
  await page.locator('.games').waitFor();
  assert.deepEqual(errors, []);
  console.log(`OK: ${width}px, Einstieg ${entry || 'Startseite'}, alle Spiele offline gestartet`);
  await context.close();
}

async function checkIncompleteInstall() {
  const broken = await fixture('games/snake.html');
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(broken.url);
    await page.getByText('offline-modus nicht verfügbar', { exact: false }).waitFor();
    assert.equal(await page.evaluate(() => navigator.serviceWorker.controller), null);
    assert.equal(await page.evaluate(async () => !!(await caches.match('index.html'))), false);
    console.log('OK: Fehlende Spieldatei verhindert die Offline-Freigabe');
  } finally {
    await context.close();
    broken.server.close();
  }
}

try {
  await check('', 390);
  await check('games/minesweeper.html', 1280);
  if (site.server) await checkIncompleteInstall();
} finally {
  site.server?.close();
  await browser.close();
}

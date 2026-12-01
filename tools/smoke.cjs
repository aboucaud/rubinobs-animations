// Smoke test: opens every page of the built site headless (software WebGL, no GPU needed) and fails
// if a page throws, logs a console error, cannot load one of its own files, or (3D pages) never
// draws its first frame. Run after `npm run build`:  npm run smoke
// It serves dist/ itself (vite preview on port 4174). CHROME=/path/to/chrome as in shot.cjs.
// Requests to other hosts (the videos, src/media.ts) are blocked: the test needs no network and does
// not depend on the video host.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');

const PORT = 4174;
const BASE = `http://localhost:${PORT}/`;
// [path, what "ready" means]
const PAGES = [
  ['', 'static'],
  ['about.html', 'static'],
  ['film.html', 'static'],
  ['telescope.html', 'frame'],
  ['camera.html', 'frame'],
  ['filters.html', 'frame'],
  ['observatory.html', 'frame'],
  ['film-3d.html', 'film'],
];
const LANGS = ['en', 'fr', 'es'];

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('vite preview did not start');
}

(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
  const stop = () => {
    try {
      process.kill(-server.pid);
    } catch {}
  };
  let failed = 0;
  try {
    await waitForServer();
    const browser = await chromium.launch({
      executablePath: process.env.CHROME,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
    for (const [path, ready] of PAGES)
      for (const lang of ready === 'film' ? ['en'] : LANGS) {
        const url = `${BASE}${path}?lang=${lang}`;
        const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
        const errors = [];
        page.on('pageerror', (e) => errors.push(`exception: ${e.message}`));
        // a missing file logs "Failed to load resource" without its address: own files are caught by the
        // two handlers below, and other hosts (the videos) are cut off on purpose
        page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(`console: ${m.text()}`));
        await page.route((u) => !u.href.startsWith(BASE), (r) => r.abort());
        page.on('requestfailed', (r) => r.url().startsWith(BASE) && errors.push(`failed: ${r.url()}`));
        page.on('response', (r) => r.url().startsWith(BASE) && r.status() >= 400 && errors.push(`HTTP ${r.status()}: ${r.url()}`));
        const t0 = Date.now();
        try {
          await page.goto(url, { timeout: 120000 });
          if (ready === 'frame') await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 180000 });
          if (ready === 'film') await page.waitForFunction(() => window.__film && window.__film.ready, null, { timeout: 180000 });
          await page.waitForTimeout(1000);
        } catch (e) {
          errors.push(`not ready: ${e.message.split('\n')[0]}`);
        }
        const s = ((Date.now() - t0) / 1000).toFixed(1);
        if (errors.length) {
          failed++;
          console.log(`FAIL ${path || '/'} [${lang}] (${s} s)\n  ${errors.slice(0, 8).join('\n  ')}`);
        } else console.log(`ok   ${path || '/'} [${lang}] (${s} s)`);
        await page.close();
      }
    await browser.close();
  } catch (e) {
    console.error(e);
    failed++;
  } finally {
    stop();
  }
  console.log(failed ? `${failed} page(s) failed` : 'OK: every page loads without errors');
  process.exit(failed ? 1 : 0);
})();

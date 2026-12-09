// Loads the site in headless Chromium, drives every window and app, and fails on
// any console or page error.
//   npm run smoke                     # screenshots -> scripts/.smoke-out/latest
//   SMOKE_OUT=baseline npm run smoke  # screenshots -> scripts/.smoke-out/baseline
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { makeHelpers } from './helpers.mjs';
import windows from './suites/windows.mjs';
import contextMenu from './suites/context-menu.mjs';
import desktopView from './suites/desktop-view.mjs';
import desktopFiles from './suites/desktop-files.mjs';
import desktopKeyboard from './suites/desktop-keyboard.mjs';
import windowChrome from './suites/window-chrome.mjs';
import calculator from './suites/calculator.mjs';
import notepadExplorer from './suites/notepad-explorer.mjs';
import paint from './suites/paint.mjs';
import gradientDescent from './suites/gradient-descent.mjs';
import terminal from './suites/terminal.mjs';
import trssDemo from './suites/trss-demo.mjs';
import ddDemo from './suites/dd-demo.mjs';
import vfDemo from './suites/vf-demo.mjs';
import session from './suites/session.mjs';
import mobile from './suites/mobile.mjs';

const SUITES = [windows, contextMenu, desktopView, desktopFiles, desktopKeyboard, windowChrome,
  calculator, notepadExplorer, paint, gradientDescent, terminal, trssDemo, ddDemo, vfDemo, session, mobile];

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = process.env.SMOKE_ROOT || join(SCRIPTS, '..');
const PORT = 8123;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const OUT = join(SCRIPTS, '.smoke-out', process.env.SMOKE_OUT || 'latest');
mkdirSync(OUT, { recursive: true });

const failures = [];
const check = (cond, msg) => { if (!cond) failures.push(msg); };

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  // Embedded YouTube iframes log their own errors; only count this site's.
  page.on('console', m => {
    const src = m.location()?.url || '';
    if (m.type() === 'error' && (!src || src.startsWith(ORIGIN))) errors.push(`console: ${m.text()} (${src})`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));

  await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
  await page.waitForSelector('#boot-screen', { state: 'detached', timeout: 10000 });
  await page.waitForTimeout(300);

  const t = { page, check, ...makeHelpers(page, OUT) };
  await t.shot('00-desktop.png');
  for (const suite of SUITES) await suite(t);
} catch (err) {
  failures.push(`crashed: ${err.message.split('\n')[0]}`);
} finally {
  for (const e of errors) failures.push(e);
  await browser.close();
  server.kill();
}

if (failures.length) {
  console.error(`SMOKE FAILED (${failures.length}):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`SMOKE OK — screenshots in ${OUT}`);

// Screenshots the anim-reveal mockup: `node mockups/shot-anim-reveal.mjs`
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8133;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '.shots');
mkdirSync(OUT, { recursive: true });

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'],
  { cwd: ROOT, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });

await page.goto(`http://127.0.0.1:${PORT}/mockups/anim-reveal.html`, { waitUntil: 'load' });

// mid-typing: capture the echo while it is still being typed
await page.waitForTimeout(450);
await page.screenshot({ path: join(OUT, 'anim-reveal-typing.png') });

// mid-scramble: capture the banner as it settles
await page.waitForTimeout(650);
await page.screenshot({ path: join(OUT, 'anim-reveal-banner.png') });

// done: let the whole run settle
await page.waitForFunction(() => document.querySelector('#status').textContent.includes('ready'), { timeout: 20000 }).catch(() => console.log('status never reached ready'));
await page.waitForTimeout(600);
await page.screenshot({ path: join(OUT, 'anim-reveal-done.png') });

// a second run: type `help` through the real input
await page.fill('#cmd', 'help');
await page.keyboard.press('Enter');
await page.waitForFunction(() => document.querySelector('#status').textContent.includes('ready'), { timeout: 20000 }).catch(() => console.log('help never reached ready'));
await page.waitForTimeout(600);
await page.screenshot({ path: join(OUT, 'anim-reveal-help.png') });

await browser.close();
server.kill();
console.log('done ->', OUT);

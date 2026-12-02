// Screenshots for the redesign mockups: `node mockups/shot.mjs` -> mockups/.shots/
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8127;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '.shots');
mkdirSync(OUT, { recursive: true });

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'],
  { cwd: ROOT, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });

for (const name of ['variant-a-tiles', 'variant-b-carousel', 'variant-c-split',
  'win95-a-rainbow', 'win95-b-3d', 'win95-c-dialog', 'win95-d-ascii', 'figlet-fonts', 'terminal-hub']) {
  await page.goto(`http://127.0.0.1:${PORT}/mockups/${name}.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  await page.evaluate(() => document.querySelector('.content')?.scrollTo(0, 100000));
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(OUT, `${name}-scrolled.png`) });
  console.log('shot', name);
}

await browser.close();
server.kill();

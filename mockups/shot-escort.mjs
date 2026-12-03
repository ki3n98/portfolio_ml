import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8131;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '.shots');
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'],
  { cwd: ROOT, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });

await page.goto(`http://127.0.0.1:${PORT}/mockups/escort-ml-pipeline.html`, { waitUntil: 'load' });
let abs = 0;
const marks = [['zoom-out', 1500], ['zoom-in', 5800], ['focus', 8200], ['ad-text', 9800], ['embed', 12800], ['classify', 16000], ['result', 18500]];
for (const [name, at] of marks) {
  const extra = at - abs; abs = at;
  await page.waitForTimeout(extra);
  await page.screenshot({ path: join(OUT, `escort-${name}.png`) });
  console.log('shot', name);
}

await browser.close();
server.kill();

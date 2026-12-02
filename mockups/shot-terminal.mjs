// Screenshots for the amber CRT terminal mockup: `node mockups/shot-terminal.mjs`
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8129;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '.shots');
mkdirSync(OUT, { recursive: true });

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'],
  { cwd: ROOT, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });

const type = async (cmd, wait = 900) => {
  await page.fill('#cmd', cmd);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(wait);
};

await page.goto(`http://127.0.0.1:${PORT}/mockups/terminal-hub.html`, { waitUntil: 'load' });
await page.waitForTimeout(4500);
await page.evaluate(() => (document.querySelector('#screen').scrollTop = 0));
await page.waitForTimeout(300);
await page.screenshot({ path: join(OUT, 'terminal-boot.png') });

await page.evaluate(() => { const s = document.querySelector('#screen'); s.scrollTop = s.scrollHeight; });
await page.waitForTimeout(400);
await page.screenshot({ path: join(OUT, 'terminal-full.png') });

await type('help');
await page.screenshot({ path: join(OUT, 'terminal-help.png') });

await type('clear');
await type('open 1', 1600);
await page.screenshot({ path: join(OUT, 'terminal-open.png') });

await type('clear');
await type('bogus', 400);
await type('font Calvin S', 1400);
await page.screenshot({ path: join(OUT, 'terminal-font.png') });

await type('clear');
await type('color green', 400);
await page.screenshot({ path: join(OUT, 'terminal-green.png') });

await type('color amber');
await browser.close();
server.kill();
console.log('done ->', OUT);

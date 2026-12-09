export default async function terminal({ page, check, isOpen, open, click, shot }) {
  await open('portfolio');
  await page.waitForFunction(() => document.getElementById('term-counts').textContent.includes('tools'));
  check(await page.evaluate(() => document.getElementById('term-screen').textContent.includes('change directory')), 'hub terminal help did not print after boot');
  check(await page.evaluate(() => !!document.querySelector('#term-screen pre.banner')?.textContent?.trim()), 'hub terminal banner never rendered (whoami)');
  // Regression guards for fixed bugs — do not delete.
  check(await page.evaluate(() => {
    const b = document.querySelector('#term-screen .ln.banner');
    return b && getComputedStyle(b).whiteSpace === 'pre';
  }), 'FIGlet banner lost white-space:pre — glyphs would wrap mid-character');
  check(await page.evaluate(() => {
    const s = document.getElementById('term-screen');
    return s.scrollWidth <= s.clientWidth + 1;
  }), 'terminal content overflows the screen horizontally — wide banner must not stretch .term (min-width:0)');
  const typeCmd = async (cmd, waitFor = 'tools') => {
    await page.fill('#term-cmd', cmd);
    await page.keyboard.press('Enter');
    await page.waitForFunction(t => document.getElementById('term-counts').textContent.includes(t), waitFor);
  };
  await typeCmd('help');
  check(await page.evaluate(() => document.getElementById('term-screen').textContent.includes('whoami')), 'terminal `help` printed no commands');
  await typeCmd('dir');
  check(await page.evaluate(() => document.getElementById('term-screen').textContent.includes('resume.pdf')), 'terminal `dir` did not list resume.pdf');
  await typeCmd('skills');
  const skillsText = await page.evaluate(() => document.getElementById('term-screen').textContent);
  check(skillsText.includes('Machine Learning/'), 'terminal `skills` did not print the tree');
  check(/\d+ tools in \d+ groups/.test(skillsText), 'terminal `skills` is missing the summary footer');
  await typeCmd('color green');
  check(await page.evaluate(() => document.getElementById('window-portfolio').dataset.ph === 'green'), 'terminal `color green` did not re-tint the window');
  await typeCmd('color amber');
  check(await page.evaluate(() => document.getElementById('window-portfolio').dataset.ph === 'amber'), 'terminal `color amber` did not restore the phosphor');
  await typeCmd('cd projects');
  await typeCmd('ls');
  // proj 1 (VeriFace) plays the check-in demo instead of printing straight
  // away, so click a plain detail project here; the vf-demo suite covers proj 1.
  await page.evaluate(() => document.querySelector('#term-screen .item-lite[data-cmd="proj 2"]').click());
  // Detail pages sweep-clear first, so the pane arrives after the transition.
  await page.waitForFunction(() => document.getElementById('term-screen').textContent.includes('ARCHITECTURE'), undefined, { timeout: 8000 }).catch(() => {});
  check(await page.evaluate(() => document.getElementById('term-screen').textContent.includes('ARCHITECTURE')), 'clicking a project bare-listing line did not open the detail pane');
  await page.fill('#term-cmd', 'proj');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#term-screen .ln.item', { timeout: 8000 });
  await page.waitForTimeout(400);
  // Project cards must reveal whole lines; per-word spans regress to the
  // choppy staggered reveal (~18 words/frame past the cap).
  check(await page.evaluate(() => document.querySelectorAll('#term-screen .ln.item span.wd').length === 0),
    'project cards regressed to per-word reveal (choppy) — reveal lines mode wraps block children, never word spans');
  await shot('21-hub-terminal.png');
  await click('#window-portfolio [data-minimize]');
  await page.waitForTimeout(250);
  check(!(await isOpen('portfolio')), 'hub window did not minimize');
  await click('#nav-windows .taskbar-btn[data-window="portfolio"]');
  await page.waitForTimeout(300);
  check(await isOpen('portfolio'), 'taskbar button did not restore the minimized hub window');
}

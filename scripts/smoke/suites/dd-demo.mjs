export default async function ddDemo({ page, check, open, shot }) {
  await open('portfolio');
  await page.waitForFunction(() => document.getElementById('term-counts').textContent.includes('tools'));
  // dd and trss panels share .trss-demo classes; wait on the head title so a
  // stale panel from an earlier suite can't satisfy the wait mid-sweep.
  const ddMounted = () => page.waitForFunction(() => {
    const t = document.querySelector('.trss-demo__title');
    return t && t.textContent.includes('DETECT');
  }, undefined, { timeout: 5000 });

  // R1/R2: exp 2 mounts the DETECT panel and plays.
  await page.fill('#term-cmd', 'exp 2');
  await page.keyboard.press('Enter');
  await ddMounted();
  check(await page.evaluate(() => document.querySelector('.trss-demo__title').textContent.includes('DETECT')),
    'dd panel head does not show DETECT');
  check(await page.evaluate(() => document.querySelectorAll('.trss-demo__stepper b').length === 5),
    'dd stepper does not show 5 phases');
  check(await page.evaluate(() => document.querySelector('.trss-demo').dataset.state === 'playing'),
    'dd demo did not start playing');
  check(await page.evaluate(() => document.querySelector('.trss-demo__status').classList.contains('wd')),
    'dd panel missed the reveal cascade');
  await shot('24-dd-playing.png');

  // R2: skip freezes on the alert frame and disables skip.
  await page.evaluate(() => document.querySelector('.trss-demo__btn').click()); // skip ›
  await page.waitForFunction(() => document.querySelector('.trss-demo')?.dataset.state === 'done');
  check(await page.evaluate(() => document.querySelector('.trss-demo__btn').disabled),
    'dd skip button not disabled after settle');
  check(await page.evaluate(() => document.querySelector('.trss-demo__frame').textContent.includes('DISTRACTED')),
    'dd settle frame is missing the ! DISTRACTED overlay');
  check(await page.evaluate(() => document.querySelectorAll('.trss-demo__stepper b.done').length === 5),
    'dd stepper does not show all 5 phases done after settle');
  await shot('25-dd-done.png');

  // R3: exp-2 stat band + lean bullets print below the panel after settle.
  await page.waitForFunction(() => document.querySelectorAll('.stat-row').length >= 4,
    undefined, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => document.querySelectorAll('.stat-row').length >= 4),
    'exp-2 stat band did not print below the dd demo after settle');
  // wait for the last detail line, then the smooth re-center to land
  await page.waitForFunction(() => document.getElementById('term-screen').textContent.includes('deployment guidance'),
    undefined, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  check(await page.evaluate(() => {
    const f = document.querySelector('.trss-demo .trss-demo__screen').getBoundingClientRect();
    const s = document.getElementById('term-screen').getBoundingClientRect();
    return Math.abs((f.top + f.height / 2) - (s.top + s.height / 2)) <= s.height * 0.25;
  }), 'dd feed is not centered in the viewport after settle');

  // R2: replay restarts and re-enables skip.
  await page.evaluate(() => document.querySelectorAll('.trss-demo__btn')[1].click()); // ► replay
  await page.waitForFunction(() => document.querySelector('.trss-demo').dataset.state === 'playing');
  check(!(await page.evaluate(() => document.querySelector('.trss-demo__btn').disabled)),
    'dd skip button not re-enabled after replay');

  // R6: a later command stops the dd loop and leaves exactly one panel.
  await page.fill('#term-cmd', 'exp 1');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const t = document.querySelector('.trss-demo__title');
    return t && t.textContent.includes('ML-PIPELINE');
  }, undefined, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => document.querySelectorAll('.trss-demo').length === 1),
    'dd panel was not removed when exp 1 swept the screen');
  check(await page.evaluate(() => document.querySelector('.trss-demo__title').textContent.includes('ML-PIPELINE')),
    'trss demo did not mount after exp 1');

  // R8: resizing mid-play refits the font without restarting the pass.
  await page.fill('#term-cmd', 'exp 2');
  await page.keyboard.press('Enter');
  await ddMounted();
  check(await page.evaluate(() => document.querySelector('.trss-demo').dataset.state === 'playing'),
    'dd demo not playing for resize check');
  const before = await page.evaluate(() => getComputedStyle(document.querySelector('.trss-demo__frame')).fontSize);
  await page.setViewportSize({ width: 760, height: 620 });
  await page.waitForFunction((b) => getComputedStyle(document.querySelector('.trss-demo__frame')).fontSize !== b,
    before, { timeout: 5000 }).catch(() => {});
  const after = await page.evaluate(() => getComputedStyle(document.querySelector('.trss-demo__frame')).fontSize);
  check(after !== before, `dd frame font-size did not refit on resize (${before} -> ${after})`);
  check(await page.evaluate(() => document.querySelector('.trss-demo').dataset.state === 'playing'),
    'dd pass restarted or stopped on resize');
  await page.setViewportSize({ width: 1400, height: 900 });

  // R5: reduced motion renders the static alert freeze immediately.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.fill('#term-cmd', 'exp 2');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const d = document.querySelector('.trss-demo');
    return d && d.dataset.state === 'done';
  }, undefined, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => document.querySelector('.trss-demo')?.dataset.state === 'done'),
    'dd demo did not settle immediately under reduced motion');
  check(await page.evaluate(() => document.querySelector('.trss-demo__frame')?.textContent.includes('DISTRACTED')),
    'reduced-motion dd frame is missing the DISTRACTED overlay');
  check(await page.evaluate(() => !document.querySelector('.trss-demo__status').classList.contains('wd')),
    'reduced-motion dd panel got the reveal cascade anyway');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}
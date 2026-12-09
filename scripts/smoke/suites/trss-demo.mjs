export default async function trssDemo({ page, check, open, shot }) {
  await open('portfolio');
  await page.waitForFunction(() => document.getElementById('term-counts').textContent.includes('tools'));
  await page.fill('#term-cmd', 'exp 1');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.trss-demo', { timeout: 5000 });
  check(await page.evaluate(() => document.querySelectorAll('.trss-demo__stepper b').length === 5),
    'trss stepper does not show 5 steps');
  check(await page.evaluate(() => document.querySelector('.trss-demo').dataset.state === 'playing'),
    'trss demo did not start playing');
  check(await page.evaluate(() => !!document.querySelector('.trss-demo__narr .t')),
    'trss narration bar never rendered');
  await shot('22-trss-playing.png');

  await page.evaluate(() => document.querySelector('.trss-demo__btn').click()); // skip ›
  await page.waitForFunction(() => document.querySelector('.trss-demo')?.dataset.state === 'done');
  check(await page.evaluate(() => document.querySelector('.trss-demo__btn').disabled),
    'skip button not disabled after settle');
  check(await page.evaluate(() => !!document.querySelector('.trss-demo__frame .acc')),
    'final frame has no accent trail spans');
  await shot('23-trss-done.png');

  await page.waitForFunction(() => document.getElementById('term-screen').textContent.includes('Thomson Reuters'),
    undefined, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => document.getElementById('term-screen').textContent.includes('Thomson Reuters')),
    'experience details did not print below the demo after settle');
  await page.waitForFunction(() => document.getElementById('term-screen').textContent.includes('leaderboard trap'),
    undefined, { timeout: 15000 }).catch(() => {});
  const screenText = await page.evaluate(() => document.getElementById('term-screen').textContent);
  check(screenText.includes('RECALL'), 'stat band is missing RECALL row');
  check(screenText.includes('0.795'), 'stat band is missing 0.795');
  check(screenText.includes('leaderboard trap'), 'lean bullets did not print after settle');
  check(!screenText.includes('MODELS'), 'stat band still shows removed MODELS row');

  // Regression guard: screen.js pin() used to re-anchor to the echoed line on
  // every appended detail, fighting onDone's scroll and leaving the demo's
  // final frame stuck below the fold (scrollTop 0). After settle the demo
  // panel must be inside the terminal viewport.
  await page.waitForTimeout(600);
  const demoVisible = await page.evaluate(() => {
    const s = document.getElementById('term-screen');
    const d = s.querySelector('.trss-demo');
    if (!d) return false;
    const dr = d.getBoundingClientRect(), sr = s.getBoundingClientRect();
    return dr.top < sr.bottom && dr.bottom > sr.top;
  });
  check(demoVisible, 'TRSS demo final frame is below the fold after settle — pin() anchor regression (releaseAnchor)');

  await page.evaluate(() => document.querySelectorAll('.trss-demo__btn')[1].click()); // ► replay
  await page.waitForFunction(() => document.querySelector('.trss-demo').dataset.state === 'playing');
  check(!(await page.evaluate(() => document.querySelector('.trss-demo__btn').disabled)),
    'skip button not re-enabled after replay');
}
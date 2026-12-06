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

  await page.evaluate(() => document.querySelectorAll('.trss-demo__btn')[1].click()); // ► replay
  await page.waitForFunction(() => document.querySelector('.trss-demo').dataset.state === 'playing');
  check(!(await page.evaluate(() => document.querySelector('.trss-demo__btn').disabled)),
    'skip button not re-enabled after replay');
}
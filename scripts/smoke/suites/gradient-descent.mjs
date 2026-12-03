export default async function gradientDescent({ page, check, open, close, shot }) {
  await open('projects');
  const titles = new Set();
  for (const frac of [0.15, 0.35, 0.55, 0.75, 0.98]) {
    await page.evaluate(f => {
      const el = document.getElementById('window-projects-body');
      el.scrollTop = (el.scrollHeight - el.clientHeight) * f;
    }, frac);
    await page.waitForTimeout(700);
    titles.add((await page.textContent('#gd-info-title')).trim());
  }
  await shot('20-gd-scrolled.png');
  check([...titles].filter(Boolean).length >= 2, `GD info panel barely changed: ${[...titles].join(' | ')}`);
  check(await page.evaluate(() => document.getElementById('gd-overview-cta').classList.contains('active')), 'GD CTA bar not active after scroll to end');
  await close('projects');
}

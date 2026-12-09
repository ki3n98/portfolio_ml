// Regression guard for the mobile clipping bugs (contact email, terminal
// banner + status bar, help output at 360-480px viewports). Never delete.
// Runs LAST and restores the desktop viewport so nothing else is affected.
export default async function mobile({ page, check, open, close, closeAll, shot }) {
  await closeAll();
  // Reloading at the phone viewport makes the terminal boot the way a real
  // phone boots it (isMobile() and fitBannerWidth() evaluate at that width).
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#boot-screen', { state: 'detached', timeout: 15000 });
  await page.waitForTimeout(300);

  const overflow = () => page.evaluate(() => {
    const vw = window.innerWidth;
    const bad = [];
    for (const win of document.querySelectorAll('.window:not([hidden])')) {
      for (const el of win.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > vw + 1 || r.left < -1) {
          const label = el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.');
          bad.push(`${win.id}: ${label} right=${Math.round(r.right)} left=${Math.round(r.left)} vw=${vw}`);
        }
      }
    }
    return bad;
  });

  try {
    await open('contact');
    const email = await page.evaluate(() => {
      const a = document.querySelector('#window-contact .contact__email');
      if (!a) return null;
      const r = a.getBoundingClientRect();
      return { right: r.right, vw: window.innerWidth };
    });
    check(email, 'contact window shows no .contact__email link at 390px');
    check(email && email.right <= email.vw + 1,
      `contact email extends past the viewport (right=${email && Math.round(email.right)}, vw=${email && email.vw})`);
    const contactFindings = await overflow();
    check(contactFindings.length === 0,
      `contact window overflows the viewport horizontally: ${contactFindings.join('; ')}`);
    await shot('40-mobile-contact.png');
    await close('contact');

    await open('portfolio');
    await page.waitForFunction(() => document.getElementById('term-counts').textContent.includes('tools'),
      undefined, { timeout: 10000 });
    // whoami banner must fit inside the terminal screen, not just the viewport.
    check(await page.evaluate(() => {
      const b = document.querySelector('#term-screen .ln.banner');
      return b && b.scrollWidth <= b.clientWidth + 1;
    }), 'whoami FIGlet banner is clipped at 390px — fitBannerWidth must run after settleBanner');
    check(await page.evaluate(() => {
      const vw = window.innerWidth;
      return [...document.querySelector('.term__status').children]
        .every(el => getComputedStyle(el).display === 'none' || el.getBoundingClientRect().right <= vw + 1);
    }), 'terminal status bar (counts + size controls) extends past the viewport at 390px');
    // Regression guard: rawLine() converts leading spaces to padding-left so
    // wrapped lines keep a hanging indent instead of falling to the left edge.
    check(await page.evaluate(() => {
      return [...document.querySelectorAll('#term-screen .ln')]
        .some(ln => parseFloat(getComputedStyle(ln).paddingLeft) > 0);
    }), 'terminal lines lost their hanging-indent padding — wrapped lines would misalign');
    const findings = await overflow();
    check(findings.length === 0, `terminal window overflows the viewport horizontally: ${findings.join('; ')}`);
    await shot('41-mobile-terminal.png');
  } finally {
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.waitForTimeout(200);
  }
}
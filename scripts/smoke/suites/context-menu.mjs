export default async function contextMenu({ page, check, isOpen, open, close, closeAll, openCtx, shot }) {
  await openCtx(700, 500);
  await page.waitForTimeout(100);
  check(await page.evaluate(() => {
    const m = document.getElementById('context-menu');
    if (!m) return false;
    const r = m.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }), 'right-click desktop did not open context menu');
  await shot('13-context-menu.png');

  const parents = await page.evaluate(() =>
    [...document.querySelectorAll('.context-menu__item--parent')]);
  check(parents.length === 3, `expected 3 parent items, found ${parents.length}`);
  const hasAria = await page.evaluate(() =>
    [...document.querySelectorAll('.context-menu__item--parent')].every(
      i => i.getAttribute('aria-haspopup') === 'true'));
  check(hasAria, 'parent items missing aria-haspopup="true"');

  await page.mouse.move(100, 100);
  await page.waitForTimeout(50);
  const viewBox = await page.locator('.context-menu__item--parent').first().boundingBox();
  await page.mouse.move(viewBox.x + 30, viewBox.y + 12, { steps: 5 });
  await page.waitForTimeout(10);
  await page.waitForTimeout(180);
  check(await page.evaluate(() => {
    const s = document.querySelector('[data-submenu-for="View"]');
    if (!s) return false;
    const r = s.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }), 'hovering View parent did not open submenu');
  await shot('14-context-menu-submenu.png');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  const { innerWidth, innerHeight } = await page.evaluate(() => ({ innerWidth, innerHeight }));
  await openCtx(innerWidth - 40, innerHeight - 40);
  await page.waitForTimeout(100);
  const clampRect = await page.evaluate(() => {
    const m = document.getElementById('context-menu');
    return m ? m.getBoundingClientRect() : null;
  });
  check(clampRect !== null, 'context menu not visible after edge-click');
  check(clampRect && clampRect.right <= innerWidth + 1,
    `context menu overflows right edge (${clampRect.right} > ${innerWidth})`);
  check(clampRect && clampRect.bottom <= innerHeight + 1,
    `context menu overflows bottom edge (${clampRect.bottom} > ${innerHeight})`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  const newX = Math.min(innerWidth - 150, 1200);
  await openCtx(newX, 300);
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    const btn = document.querySelectorAll('.context-menu__item--parent')[2];
    btn.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
  });
  await page.waitForTimeout(200);
  const subRect = await page.evaluate(() => {
    const s = document.querySelector('[data-submenu-for="New"]');
    return s ? s.getBoundingClientRect() : null;
  });
  check(subRect !== null, 'New submenu not visible near right edge');
  check(subRect && subRect.right <= innerWidth + 1,
    `New submenu overflows right edge (${subRect.right} > ${innerWidth})`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  await open('notepad');
  await page.waitForTimeout(100);
  await openCtx(700, 500);
  await page.waitForTimeout(100);
  check(await page.evaluate(() => {
    const m = document.getElementById('context-menu');
    if (!m) return false;
    const r = m.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }), 'context menu not open with window visible');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const notepadAfterEsc = await page.evaluate(() =>
    !document.getElementById('window-notepad').hidden);
  check(notepadAfterEsc, 'Escape closed notepad window instead of context menu');
  const menuAfterEsc = await page.evaluate(() => {
    const m = document.getElementById('context-menu');
    return !!m;
  });
  check(!menuAfterEsc, 'Escape did not close context menu');
  await close('notepad');
  await page.waitForTimeout(50);

  await open('notepad');
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    const t = document.querySelector('#window-notepad .notepad__textarea');
    if (t) t.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, clientX: 700, clientY: 500,
    }));
  });
  await page.waitForTimeout(100);
  const menuCount = await page.evaluate(() =>
    document.querySelectorAll('#context-menu').length);
  check(menuCount === 0, `right-click in Notepad opened context menu (${menuCount})`);
  await close('notepad');
  await page.waitForTimeout(50);

  await openCtx(700, 500);
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    document.querySelector('[data-menu-id="refresh"]')?.click();
  });
  await page.waitForTimeout(100);
  check(!await page.evaluate(() => document.getElementById('context-menu')),
    'clicking leaf did not close the menu');
  await page.waitForTimeout(50);

  check(!await page.evaluate(() => document.getElementById('context-menu')),
    'cleanup: context menu still present');
  await closeAll();
  await page.waitForTimeout(100);
}

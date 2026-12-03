import { desktopHelpers } from './desktop-helpers.mjs';

export default async function desktopKeyboard(t) {
  const { page, check, click, closeAll, openCtx } = t;
  const { DEFAULT_LABELS, js, iconCount, activeSubLabel, openSubmenu, openWallpaperMenu, subLeaf, viewMode, hotLabel, hotSubLabel } = desktopHelpers(t);
  await openWallpaperMenu();
  await page.keyboard.press('Home');
  check(await hotLabel() === 'View', `dmenu R16 nav Home highlighted ${await hotLabel()}`);
  await page.keyboard.press('End');
  check(await hotLabel() === 'New', `dmenu R16 nav End highlighted ${await hotLabel()}`);
  await page.keyboard.press('ArrowDown');
  check(await hotLabel() === 'View', `dmenu R16 nav ArrowDown wrap highlighted ${await hotLabel()}`);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  check(await hotLabel() === 'Sort By', `dmenu R16 nav ArrowUp highlighted ${await hotLabel()}`);
  await page.keyboard.press('ArrowRight');
  check(await js(() => !!document.getElementById('context-submenu')), 'dmenu R16 ArrowRight did not open the submenu');
  check(await hotSubLabel() === 'Name', `dmenu R16 ArrowRight did not highlight the submenu first item (${await hotSubLabel()})`);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  check(!(await js(() => !!document.getElementById('context-menu'))), 'dmenu R16 nav Enter left the menu open');
  await openWallpaperMenu();
  check(await activeSubLabel('Sort By') === 'Type', `dmenu R16 nav activated the wrong leaf (${await activeSubLabel('Sort By')})`);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(80);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(80);
  check(!(await js(() => !!document.getElementById('context-submenu'))), 'dmenu R16 ArrowLeft did not close the submenu');
  check(await hotLabel() === 'Sort By', `dmenu R16 ArrowLeft lost the parent highlight (${await hotLabel()})`);
  await page.keyboard.press('ArrowDown');
  check(await hotLabel() === 'Refresh', `dmenu R16 nav after ArrowLeft highlighted ${await hotLabel()}`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(50);
  check(await js(() => !!document.querySelector('.desktop-repaint-flash')) && !(await js(() => !!document.getElementById('context-menu'))),
    'dmenu R16 nav Enter on Refresh did not run and close the menu');
  await page.waitForTimeout(200);

  await openWallpaperMenu();
  await openSubmenu('View');
  await click(subLeaf('view-list'));
  await page.waitForTimeout(100);
  check(await viewMode() === 'list', 'dmenu R8 pre-reload view is not List');
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#boot-screen', { state: 'detached', timeout: 10000 });
  await page.waitForTimeout(300);
  await closeAll();
  check(await viewMode() === 'icons', `dmenu R8 reload reset view to ${await viewMode()}`);
  check(await iconCount() === DEFAULT_LABELS.length,
    `dmenu R8 reload kept created files (${await iconCount()})`);
  check(await js(() => localStorage.length) === 0 && await js(() => sessionStorage.length) === 0,
    `dmenu R8 reload used storage (localStorage ${await js(() => localStorage.length)})`);

  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(300);
  await openCtx(200, 400);
  await page.waitForTimeout(120);
  check(!(await js(() => !!document.getElementById('context-menu'))), 'dmenu R17 context menu opened on a mobile viewport');
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.waitForTimeout(300);
  await closeAll();
  await page.waitForTimeout(100);
}

import { desktopHelpers } from './desktop-helpers.mjs';

export default async function desktopView(t) {
  const { page, check, click } = t;
  const { DEFAULT_LABELS, DEFAULT_WINDOWS, js, iconLabels, iconCount, same, json, menuLabels, submenuLabels, activeSubLabel, openSubmenu, openWallpaperMenu, subLeaf, viewMode } = desktopHelpers(t);
  check(same(await iconLabels(), DEFAULT_LABELS), `dmenu R1 default labels ${json(await iconLabels())}`);
  check(same(await js(() => [...document.querySelectorAll('.desktop-icon')].map(el => el.dataset.window || null)), DEFAULT_WINDOWS),
    `dmenu R1 data-window targets ${json(await js(() => [...document.querySelectorAll('.desktop-icon')].map(el => el.dataset.window || null)))}`);
  check(await js(() => [...document.querySelectorAll('.desktop-icon__img')]
    .every(el => /terminal|my-computer|briefcase|slideshow|email|resume-pdf/.test(el.style.getPropertyValue('--icon-url')))),
    'dmenu R1 default icons changed');
  check(await viewMode() === 'icons', `dmenu R4 default view is ${await viewMode()}`);
  check(await js(() => getComputedStyle(document.querySelector('.desktop-icon__img')).width) === '32px',
    'dmenu R4 default view icon is not 32px');

  await openWallpaperMenu();
  check(same(await menuLabels(), ['View', 'Sort By', 'Refresh', 'New']), `dmenu R2 wallpaper labels ${json(await menuLabels())}`);
  check(same(await submenuLabels('View'), ['Icons', 'List', 'Details']), `dmenu R2 View labels ${json(await submenuLabels('View'))}`);
  check(same(await submenuLabels('Sort By'), ['Name', 'Type', 'Modified']), `dmenu R2 Sort By labels ${json(await submenuLabels('Sort By'))}`);
  const newSub = await submenuLabels('New');
  check(same(newSub, ['Text Document']), `dmenu R2 New labels ${json(newSub)}`);
  check(!(await js(() => document.getElementById('context-menu').textContent)).match(/Folder|Shortcut/),
    'dmenu R2 wallpaper menu still offers Folder or Shortcut');
  check(await activeSubLabel('View') === 'Icons', `dmenu R6 default active view ${await activeSubLabel('View')}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  await openWallpaperMenu();
  await openSubmenu('View');
  await click(subLeaf('view-list'));
  await page.waitForTimeout(150);
  check(await viewMode() === 'list', `dmenu R5 View List applied ${await viewMode()}`);
  check(await iconCount() === DEFAULT_LABELS.length, 'dmenu R5 View List changed the icon count');
  check(await js(() => getComputedStyle(document.querySelector('.desktop-icon__img')).width) === '16px',
    'dmenu R5 List icons are not ~16px');
  check(await js(() => getComputedStyle(document.getElementById('desktop-icons')).gridAutoFlow) === 'column',
    'dmenu R5 List view is not column-flow');
  await openWallpaperMenu();
  await openSubmenu('View');
  check(await js(() => {
    const it = document.querySelector('#context-submenu [data-menu-id="view-list"]');
    return !!it && it.getAttribute('aria-checked') === 'true' && !!it.querySelector('.context-menu__check');
  }), 'dmenu R6 List bullet / aria-checked missing');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  await openWallpaperMenu();
  await openSubmenu('View');
  await click(subLeaf('view-details'));
  await page.waitForTimeout(150);
  check(await viewMode() === 'details', `dmenu R5 View Details applied ${await viewMode()}`);
  check(same(await js(() => [...document.querySelectorAll('.desktop-icon__type')].map(el => el.textContent)),
    ['Application', 'Application', 'Application', 'Application', 'Application', 'PDF Document']),
    `dmenu R5 derived types ${json(await js(() => [...document.querySelectorAll('.desktop-icon__type')].map(el => el.textContent)))}`);
  check(await js(() => {
    const one = document.querySelector('.desktop-icon');
    const cs = getComputedStyle(one);
    return cs.flexDirection === 'row' && getComputedStyle(one.querySelector('.desktop-icon__type')).display !== 'none';
  }), 'dmenu R5 Details rows are not icon + name + type');
  // A real mousedown must not let the document-level close handler kill the submenu.
  await openWallpaperMenu();
  const viewBtn = await page.locator('#context-menu .context-menu__item--parent').first().boundingBox();
  await page.mouse.move(viewBtn.x + 40, viewBtn.y + 10, { steps: 3 });
  await page.waitForTimeout(220);
  const iconsLeaf = await page.locator('#context-submenu [data-menu-id="view-icons"]').boundingBox();
  await page.mouse.click(iconsLeaf.x + 20, iconsLeaf.y + 8);
  await page.waitForTimeout(150);
  check(await viewMode() === 'icons', 'dmenu R6 mouse click on a submenu leaf did not activate it');
  check(!(await js(() => !!document.getElementById('context-menu'))),
    'dmenu R6 menu still open after the mouse click on a submenu leaf');
  await openWallpaperMenu();
  check(await activeSubLabel('View') === 'Icons', `dmenu R6 bullet did not move back to Icons (${await activeSubLabel('View')})`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  await openWallpaperMenu();
  await openSubmenu('Sort By');
  await click(subLeaf('sort-name'));
  await page.waitForTimeout(150);
  check(same(await iconLabels(), ['About Me', 'Contact', 'Experience', 'Gradient Descent.exe', 'Resume.pdf', 'Terminal']),
    `dmenu R7 sort-name order ${json(await iconLabels())}`);
  await openWallpaperMenu();
  await openSubmenu('Sort By');
  check(await activeSubLabel('Sort By') === 'Name', `dmenu R6 active sort ${await activeSubLabel('Sort By')}`);
  await click(subLeaf('sort-type'));
  await page.waitForTimeout(150);
  check(same(await iconLabels(), ['About Me', 'Contact', 'Experience', 'Gradient Descent.exe', 'Terminal', 'Resume.pdf']),
    `dmenu R7 sort-type order ${json(await iconLabels())}`);
  await openWallpaperMenu();
  await openSubmenu('Sort By');
  await click(subLeaf('sort-modified'));
  await page.waitForTimeout(150);
  check(same(await iconLabels(), DEFAULT_LABELS), `dmenu R7 sort-modified order ${json(await iconLabels())}`);

  await openWallpaperMenu();
  await click('#context-menu [data-menu-id="refresh"]');
  await page.waitForTimeout(50);
  check(await js(() => !!document.querySelector('.desktop-repaint-flash')), 'dmenu R9 no repaint flash element');
  check(!(await js(() => !!document.getElementById('context-menu'))), 'dmenu R9 menu still open after Refresh');
  await page.waitForTimeout(300);
  check(!(await js(() => !!document.querySelector('.desktop-repaint-flash'))), 'dmenu R9 flash overlay was never removed');
  check(await iconCount() === DEFAULT_LABELS.length && same(await iconLabels(), DEFAULT_LABELS),
    `dmenu R9 refresh changed the icons: ${json(await iconLabels())}`);
  check(await viewMode() === 'icons', 'dmenu R9 refresh reset the view');
}

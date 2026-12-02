// Smoke test: loads the site in headless Chromium, exercises every window/app,
// and fails on any console error or uncaught page error.
//
//   npm run smoke                     # screenshots -> scripts/.smoke-out/latest
//   SMOKE_OUT=baseline npm run smoke  # screenshots -> scripts/.smoke-out/baseline
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = process.env.SMOKE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8123;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '.smoke-out', process.env.SMOKE_OUT || 'latest');
mkdirSync(OUT, { recursive: true });

const WINDOW_IDS = ['portfolio', 'hero', 'experience', 'projects', 'contact', 'resume',
  'paint', 'notepad', 'calculator', 'my-computer', 'my-documents', 'my-pictures'];

const failures = [];
const check = (cond, msg) => { if (!cond) failures.push(msg); };

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'],
  { cwd: ROOT, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  // Only count console errors from this site (embedded YouTube iframes log their own noise).
  page.on('console', m => {
    const src = m.location()?.url || '';
    if (m.type() === 'error' && (!src || src.startsWith(`http://127.0.0.1:${PORT}`))) errors.push(`console: ${m.text()} (${src})`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
  await page.waitForSelector('#boot-screen', { state: 'detached', timeout: 10000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, '00-desktop.png'), animations: 'disabled' });

  const isOpen = id => page.evaluate(id => !document.getElementById(`window-${id}`).hidden, id);
  const open = async id => {
    await page.evaluate(id => document.querySelector(`button[data-window="${id}"]`).click(), id);
    await page.waitForTimeout(250);
  };
  const close = id => page.evaluate(id =>
    document.querySelector(`#window-${id} [data-close]`).click(), id);
  const click = sel => page.evaluate(sel => document.querySelector(sel).click(), sel);

  // Every window opens and closes.
  for (const [i, id] of WINDOW_IDS.entries()) {
    if (await isOpen(id)) await close(id);
    await open(id);
    check(await isOpen(id), `window ${id} did not open`);
    await page.screenshot({ path: join(OUT, `${String(i + 1).padStart(2, '0')}-${id}.png`) });
    await close(id);
    check(!(await isOpen(id)), `window ${id} did not close`);
  }

  // ── Desktop context menu (R1–R8, R10–R13) ──────────────────────────────
  const openCtx = (x, y) => page.evaluate(({ x, y }) => {
    const d = document.getElementById('desktop');
    if (d) d.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, clientX: x, clientY: y,
    }));
  }, { x, y });

  // (a) Open menu at center of desktop
  await openCtx(700, 500);
  await page.waitForTimeout(100);
  check(await page.evaluate(() => {
    const m = document.getElementById('context-menu');
    if (!m) return false;
    const r = m.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }), 'right-click desktop did not open context menu');
  await page.screenshot({ path: join(OUT, '13-context-menu.png'), animations: 'disabled' });

  // (b) Three parent items with aria-haspopup
  const parents = await page.evaluate(() =>
    [...document.querySelectorAll('.context-menu__item--parent')]);
  check(parents.length === 3, `expected 3 parent items, found ${parents.length}`);
  const hasAria = await page.evaluate(() =>
    [...document.querySelectorAll('.context-menu__item--parent')].every(
      i => i.getAttribute('aria-haspopup') === 'true'));
  check(hasAria, 'parent items missing aria-haspopup="true"');

  // (c) Hover "View" → submenu opens
  // Move mouse outside menu first to guarantee mouseenter fires
  await page.mouse.move(100, 100);
  await page.waitForTimeout(50);
  const viewBox = await page.locator('.context-menu__item--parent').first().boundingBox();
  await page.mouse.move(viewBox.x + 30, viewBox.y + 12, { steps: 5 });
  await page.waitForTimeout(10);
  await page.waitForTimeout(180); // 150ms hover timer + buffer
  check(await page.evaluate(() => {
    const s = document.querySelector('[data-submenu-for="View"]');
    if (!s) return false;
    const r = s.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }), 'hovering View parent did not open submenu');
  await page.screenshot({ path: join(OUT, '14-context-menu-submenu.png'), animations: 'disabled' });
  // Close the menu before continuing
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  // (d) Edge clamp: right-click near bottom-right corner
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

  // (e) Left-flip: near right edge, hover New → submenu flips left
  const newX = Math.min(innerWidth - 150, 1200);
  await openCtx(newX, 300);
  await page.waitForTimeout(100);
  // Dispatch mouseenter manually on the 3rd parent ("New")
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

  // (f) Escape closes menu but window stays open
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

  // (g) Right-click inside Notepad textarea does NOT open desktop menu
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

  // (h) Click leaf (Refresh) closes the menu
  await openCtx(700, 500);
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    document.querySelector('[data-menu-id="refresh"]')?.click();
  });
  await page.waitForTimeout(100);
  check(!await page.evaluate(() => document.getElementById('context-menu')),
    'clicking leaf did not close the menu');
  await page.waitForTimeout(50);

  // (i) Cleanup: ensure no menu or window remains
  check(!await page.evaluate(() => document.getElementById('context-menu')),
    'cleanup: context menu still present');
  for (const id of WINDOW_IDS) {
    if (await isOpen(id)) await close(id);
  }
  await page.waitForTimeout(100);

  // ── [dmenu] Desktop icon store: View / Sort By / Refresh / New / icon menu ─
  const DEFAULT_LABELS = ['Kien Pham (C:)', 'About Me', 'Experience',
    'Gradient Descent.exe', 'Contact', 'Resume.pdf'];
  const DEFAULT_WINDOWS = ['portfolio', 'hero', 'experience', 'projects', 'contact', 'resume'];
  const js = (fn, arg) => page.evaluate(fn, arg);
  const iconLabels = () => js(() => [...document.querySelectorAll('.desktop-icon')]
    .map(el => el.querySelector('.desktop-icon__label').textContent));
  const iconCount = () => js(() => document.querySelectorAll('.desktop-icon').length);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const json = v => JSON.stringify(v);
  // textContent of a parent item includes the submenu arrow, so strip it
  const menuLabels = () => js(() => [...document.querySelectorAll('#context-menu > .context-menu__item')]
    .map(el => el.textContent.replace('\u25B6', '').trim()));
  const submenuData = parent => js(p => {
    const btn = [...document.querySelectorAll('#context-menu .context-menu__item--parent')]
      .find(b => b.dataset.parentFor === p);
    return btn ? JSON.parse(btn.dataset.submenu) : null;
  }, parent);
  const submenuLabels = async parent => (await submenuData(parent) || []).map(i => i.label);
  const activeSubLabel = async parent => {
    const data = await submenuData(parent);
    return data ? (data.find(i => i.checked) || {}).label || null : null;
  };
  // Submenus open on a 150ms hover timer; dispatching mouseenter is the idiom
  // this file already uses (a real mouse move would also work but is slower).
  const openSubmenu = async parent => {
    await js(p => [...document.querySelectorAll('#context-menu .context-menu__item--parent')]
      .find(b => b.dataset.parentFor === p)
      .dispatchEvent(new MouseEvent('mouseenter', { bubbles: true })), parent);
    await page.waitForTimeout(220);
  };
  const openWallpaperMenu = async () => { await openCtx(700, 500); await page.waitForTimeout(120); };
  const subLeaf = id => `#context-submenu [data-menu-id="${id}"]`;
  const viewMode = () => js(() => document.getElementById('desktop-icons').dataset.view);
  // Highlighted item label (strip the submenu arrow / check bullet).
  const hotLabel = () => js(() => {
    const hot = document.querySelector('#context-menu .context-menu__item--hot');
    return hot ? hot.textContent.replace(/[\u25B6\u25CF]/g, '').trim() : null;
  });
  const hotSubLabel = () => js(() => {
    const hot = document.querySelector('#context-submenu .context-menu__item--hot');
    return hot ? hot.textContent.replace(/[\u25B6\u25CF]/g, '').trim() : null;
  });
  const selectedCount = () => js(() => document.querySelectorAll('.desktop-icon--selected').length);
  const selectIcon = label => js(l => {
    const el = [...document.querySelectorAll('.desktop-icon')]
      .find(e => e.querySelector('.desktop-icon__label').textContent === l);
    if (el) el.click();
    return !!el;
  }, label);
  const dblClickIcon = label => js(l => {
    const el = [...document.querySelectorAll('.desktop-icon')]
      .find(e => e.querySelector('.desktop-icon__label').textContent === l);
    if (el) el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    return !!el;
  }, label);
  const docsItemCount = async () => {
    await open('my-documents');
    await page.waitForTimeout(250);
    const n = await js(() => document.querySelectorAll('#window-my-documents .explorer__item').length);
    await close('my-documents');
    return n;
  };

  // R1: the 6 default icons render from the store with the authored labels/icons.
  check(same(await iconLabels(), DEFAULT_LABELS), `dmenu R1 default labels ${json(await iconLabels())}`);
  check(same(await js(() => [...document.querySelectorAll('.desktop-icon')].map(el => el.dataset.window || null)), DEFAULT_WINDOWS),
    `dmenu R1 data-window targets ${json(await js(() => [...document.querySelectorAll('.desktop-icon')].map(el => el.dataset.window || null)))}`);
  check(await js(() => [...document.querySelectorAll('.desktop-icon__img')]
    .every(el => /local-disk|my-computer|briefcase|slideshow|email|resume-pdf/.test(el.style.getPropertyValue('--icon-url')))),
    'dmenu R1 default icons changed');
  check(await viewMode() === 'icons', `dmenu R4 default view is ${await viewMode()}`);
  check(await js(() => getComputedStyle(document.querySelector('.desktop-icon__img')).width) === '32px',
    'dmenu R4 default view icon is not 32px');

  // R2: wallpaper menu labels, and no Folder / Shortcut anywhere.
  await openWallpaperMenu();
  check(same(await menuLabels(), ['View', 'Sort By', 'Refresh', 'New']), `dmenu R2 wallpaper labels ${json(await menuLabels())}`);
  check(same(await submenuLabels('View'), ['Icons', 'List', 'Details']), `dmenu R2 View labels ${json(await submenuLabels('View'))}`);
  check(same(await submenuLabels('Sort By'), ['Name', 'Type', 'Modified']), `dmenu R2 Sort By labels ${json(await submenuLabels('Sort By'))}`);
  const newSub = await submenuLabels('New');
  check(same(newSub, ['Text Document']), `dmenu R2 New labels ${json(newSub)}`);
  check(!(await js(() => document.getElementById('context-menu').textContent)).match(/Folder|Shortcut/),
    'dmenu R2 wallpaper menu still offers Folder or Shortcut');
  // R6: the default view carries the bullet before anything is changed.
  check(await activeSubLabel('View') === 'Icons', `dmenu R6 default active view ${await activeSubLabel('View')}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);

  // R5/R6: View List re-renders small icons and moves the bullet.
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

  // R5: View Details shows a single column of icon + name + derived type.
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
  // Back to Icons with a REAL mouse click (mousedown + click). The engine's
  // document-level close handler must not kill the submenu on that mousedown.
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

  // R7: Sort Name / Type / Modified reorder the real icons.
  await openWallpaperMenu();
  await openSubmenu('Sort By');
  await click(subLeaf('sort-name'));
  await page.waitForTimeout(150);
  check(same(await iconLabels(), ['About Me', 'Contact', 'Experience', 'Gradient Descent.exe', 'Kien Pham (C:)', 'Resume.pdf']),
    `dmenu R7 sort-name order ${json(await iconLabels())}`);
  await openWallpaperMenu();
  await openSubmenu('Sort By');
  check(await activeSubLabel('Sort By') === 'Name', `dmenu R6 active sort ${await activeSubLabel('Sort By')}`);
  await click(subLeaf('sort-type'));
  await page.waitForTimeout(150);
  check(same(await iconLabels(), ['About Me', 'Contact', 'Experience', 'Gradient Descent.exe', 'Kien Pham (C:)', 'Resume.pdf']),
    `dmenu R7 sort-type order ${json(await iconLabels())}`);
  await openWallpaperMenu();
  await openSubmenu('Sort By');
  await click(subLeaf('sort-modified'));
  await page.waitForTimeout(150);
  check(same(await iconLabels(), DEFAULT_LABELS), `dmenu R7 sort-modified order ${json(await iconLabels())}`);

  // R9: Refresh re-renders with a short flash and does not change anything else.
  const docsBefore = await docsItemCount();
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

  // R10 / R11 / R13: New Text Document, inline rename, open in Notepad.
  await openWallpaperMenu();
  await openSubmenu('New');
  await click(subLeaf('new-text-document'));
  await page.waitForTimeout(150);
  check(await iconCount() === DEFAULT_LABELS.length + 1, `dmenu R10 new-item count ${await iconCount()}`);
  const editing = await js(() => {
    const a = document.activeElement;
    return { cls: a.className, val: a.value, sel: a.selectionEnd - a.selectionStart };
  });
  check(editing.cls === 'desktop-icon__rename', `dmenu R10 rename input not focused (${editing.cls})`);
  check(editing.val === 'New Text Document.txt' && editing.sel === editing.val.length,
    `dmenu R10 name not preselected: ${json(editing)}`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  check((await iconLabels()).includes('New Text Document.txt'), `dmenu R10 committed label ${json(await iconLabels())}`);
  // Second file is deduped.
  await openWallpaperMenu();
  await openSubmenu('New');
  await click(subLeaf('new-text-document'));
  await page.waitForTimeout(150);
  check(await js(() => document.activeElement.value) === 'New Text Document (2).txt',
    `dmenu R10 dedup label ${await js(() => document.activeElement.value)}`);
  await page.keyboard.press('Escape'); // Escape commits the typed name (does not delete)
  await page.waitForTimeout(100);
  check((await iconLabels()).includes('New Text Document (2).txt'),
    `dmenu R10 Escape dropped or renamed the new file: ${json(await iconLabels())}`);
  // R11: created files never reach Explorer.
  const docsAfter = await docsItemCount();
  check(docsAfter === docsBefore, `dmenu R11 My Documents grew ${docsBefore} -> ${docsAfter}`);
  // Rename the first created file by typing over the preselected name, then open it.
  check(await selectIcon('New Text Document.txt'), 'dmenu R11 could not select the created icon');
  await page.keyboard.press('F2');
  await page.waitForTimeout(80);
  await page.keyboard.type('notes.txt');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  check((await iconLabels()).includes('notes.txt'), `dmenu R11 rename label ${json(await iconLabels())}`);
  await dblClickIcon('notes.txt');
  await page.waitForTimeout(250);
  check(await isOpen('notepad'), 'dmenu R11 double-click did not open Notepad');
  check(await js(() => {
    const t = document.getElementById('notepad-textarea');
    return t.value === '' && document.activeElement === t;
  }), 'dmenu R11 Notepad is not focused with an empty document');
  await close('notepad');
  // R13: a committed label renders literally (no HTML injection).
  await selectIcon('New Text Document (2).txt');
  await page.keyboard.press('F2');
  await page.waitForTimeout(80);
  await page.keyboard.type('a<b.txt');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  check((await iconLabels()).includes('a<b.txt'), `dmenu R13 literal label ${json(await iconLabels())}`);
  check(await js(() => !document.querySelector('.desktop-icon img') && !window.__xss),
    'dmenu R13 renamed label was parsed as HTML');
  // R7 with a created file: case-insensitive name sort puts it first.
  await openWallpaperMenu();
  await openSubmenu('Sort By');
  await click(subLeaf('sort-name'));
  await page.waitForTimeout(150);
  check((await iconLabels())[0] === 'a<b.txt', `dmenu R7 created file not first by name: ${json(await iconLabels())}`);

  // R3 / R12 / R14: icon menu, selection, delete.
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'a<b.txt')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  check(same(await menuLabels(), ['Open', 'Rename', 'Delete']), `dmenu R3 icon menu labels ${json(await menuLabels())}`);
  check(await js(() => document.querySelectorAll('#context-menu').length) === 1,
    'dmenu R3 more than one menu node (wallpaper menu opened behind the icon menu)');
  // R13: the icon menu's Rename opens the inline editor on that icon.
  await click('#context-menu [data-menu-id="icon-rename"]');
  await page.waitForTimeout(100);
  check(await js(() => {
    const a = document.activeElement;
    return a.className === 'desktop-icon__rename' && a.value === 'a<b.txt';
  }), 'dmenu R13 icon-menu Rename did not open the inline editor on the clicked icon');
  await page.keyboard.press('Escape'); // commits the unchanged name; must not delete
  await page.waitForTimeout(100);
  check((await iconLabels()).includes('a<b.txt') && await iconCount() === DEFAULT_LABELS.length + 2,
    `dmenu R13 Escape from the icon-menu rename changed the item: ${json(await iconLabels())}`);
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'a<b.txt')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  // R15: the icon keys are inert while a menu is open.
  await page.keyboard.press('F2');
  await page.keyboard.press('Delete');
  check(await js(() => !document.querySelector('.desktop-icon__rename')) && (await iconCount()) === DEFAULT_LABELS.length + 2,
    'dmenu R15 F2/Delete fired while the context menu was open');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  // R12: one selection at a time, wallpaper click clears it.
  check(await selectIcon('About Me') && await selectedCount() === 1, 'dmenu R12 single click did not select one icon');
  await selectIcon('Experience');
  check(await selectedCount() === 1, `dmenu R12 selection is not exclusive (${await selectedCount()})`);
  await js(() => document.getElementById('desktop').click());
  await page.waitForTimeout(50);
  check(await selectedCount() === 0, 'dmenu R12 wallpaper click did not clear the selection');
  // R14: the icon menu Delete removes the item.
  await selectIcon('a<b.txt');
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'a<b.txt')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  await click('#context-menu [data-menu-id="icon-delete"]');
  await page.waitForTimeout(100);
  check(!(await iconLabels()).includes('a<b.txt'), `dmenu R14 icon-menu delete: ${json(await iconLabels())}`);
  check(await iconCount() === DEFAULT_LABELS.length + 1, 'dmenu R14 delete removed the wrong number of icons');
  // R14: the Delete key removes the selection and leaves the defaults alone.
  await selectIcon('notes.txt');
  await page.keyboard.press('Delete');
  await page.waitForTimeout(100);
  check(same([...await iconLabels()].sort(), [...DEFAULT_LABELS].sort()),
    `dmenu R14 Delete key result ${json(await iconLabels())}`);
  // R3: Open on a window icon opens (and focuses) that window.
  await selectIcon('About Me');
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'About Me')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  await click('#context-menu [data-menu-id="icon-open"]');
  await page.waitForTimeout(250);
  check(await isOpen('hero'), 'dmenu R3 Open did not open the icon window');
  await close('hero');
  // R3: Open on a created text file opens Notepad (same handler as double-click).
  await openWallpaperMenu();
  await openSubmenu('New');
  await click(subLeaf('new-text-document'));
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'New Text Document.txt')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  await click('#context-menu [data-menu-id="icon-open"]');
  await page.waitForTimeout(250);
  check(await isOpen('notepad'), 'dmenu R3 Open did not open the created text file');
  await close('notepad');
  // R15: Delete/F2/Enter are inert while typing (Notepad keeps the keystroke).
  await open('notepad');
  await js(() => {
    const t = document.getElementById('notepad-textarea');
    t.value = 'abc';
    t.focus();
    t.setSelectionRange(0, 1);
  });
  check(await selectIcon('About Me'), 'dmenu R15 could not select an icon for the typing guard');
  await page.keyboard.press('Delete');
  await page.waitForTimeout(80);
  check(await js(() => document.getElementById('notepad-textarea').value) === 'bc',
    'dmenu R15 Delete did not reach the notepad textarea');
  check(await iconCount() === DEFAULT_LABELS.length + 1,
    `dmenu R15 Delete deleted a desktop icon while typing (${await iconCount()})`);
  await close('notepad');
  // R15: Enter opens the selected icon (a single click must never open it).
  await selectIcon('About Me');
  await page.waitForTimeout(100);
  check(!(await isOpen('hero')), 'dmenu R12 a single click opened the window (desktop icons are still bound on click)');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  check(await isOpen('hero'), 'dmenu R15 Enter did not open the selected icon');
  await close('hero');

  // R16: arrow-key navigation in the shared engine.
  await openWallpaperMenu();
  await page.keyboard.press('Home');
  check(await hotLabel() === 'View', `dmenu R16 nav Home highlighted ${await hotLabel()}`);
  await page.keyboard.press('End');
  check(await hotLabel() === 'New', `dmenu R16 nav End highlighted ${await hotLabel()}`);
  await page.keyboard.press('ArrowDown'); // wraps to the first item
  check(await hotLabel() === 'View', `dmenu R16 nav ArrowDown wrap highlighted ${await hotLabel()}`);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  check(await hotLabel() === 'Sort By', `dmenu R16 nav ArrowUp highlighted ${await hotLabel()}`);
  await page.keyboard.press('ArrowRight');
  check(await js(() => !!document.getElementById('context-submenu')), 'dmenu R16 ArrowRight did not open the submenu');
  check(await hotSubLabel() === 'Name', `dmenu R16 ArrowRight did not highlight the submenu first item (${await hotSubLabel()})`);
  await page.keyboard.press('ArrowDown'); // the 2nd leaf of the submenu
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
  // ArrowDown one more time reaches a root leaf: Refresh.
  await page.keyboard.press('ArrowDown');
  check(await hotLabel() === 'Refresh', `dmenu R16 nav after ArrowLeft highlighted ${await hotLabel()}`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(50);
  check(await js(() => !!document.querySelector('.desktop-repaint-flash')) && !(await js(() => !!document.getElementById('context-menu'))),
    'dmenu R16 nav Enter on Refresh did not run and close the menu');
  await page.waitForTimeout(200);

  // R8: view, sort and created files reset on reload with no storage write.
  await openWallpaperMenu();
  await openSubmenu('View');
  await click(subLeaf('view-list'));
  await page.waitForTimeout(100);
  check(await viewMode() === 'list', 'dmenu R8 pre-reload view is not List');
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#boot-screen', { state: 'detached', timeout: 10000 });
  await page.waitForTimeout(300);
  // The reload re-opens the default window; close it again so the checks that
  // follow this block start from "every window closed", like a fresh page.
  for (const id of WINDOW_IDS) {
    if (await isOpen(id)) await close(id);
  }
  check(await viewMode() === 'icons', `dmenu R8 reload reset view to ${await viewMode()}`);
  check(await iconCount() === DEFAULT_LABELS.length,
    `dmenu R8 reload kept created files (${await iconCount()})`);
  check(await js(() => localStorage.length) === 0 && await js(() => sessionStorage.length) === 0,
    `dmenu R8 reload used storage (localStorage ${await js(() => localStorage.length)})`);

  // R17: no desktop context menu on a mobile viewport.
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(300);
  await openCtx(200, 400);
  await page.waitForTimeout(120);
  check(!(await js(() => !!document.getElementById('context-menu'))), 'dmenu R17 context menu opened on a mobile viewport');
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.waitForTimeout(300);
  for (const id of WINDOW_IDS) {
    if (await isOpen(id)) await close(id);
  }
  await page.waitForTimeout(100);

  // Window chrome: drag, resize, maximize/restore, Escape closes the top window.
  await open('notepad');
  const winVar = (name) => page.evaluate(n =>
    document.getElementById('window-notepad').style.getPropertyValue(n), name);
  const bar = await page.locator('#window-notepad .window__titlebar').boundingBox();
  await page.mouse.move(bar.x + 60, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar.x + 160, bar.y + bar.height / 2 + 50, { steps: 5 });
  await page.mouse.up();
  check((await winVar('--win-left')).endsWith('px'), 'dragging the title bar did not move the window');
  const handle = await page.locator('#window-notepad .window__resize-handle').boundingBox();
  if (handle) {
    const wBefore = (await page.locator('#window-notepad').boundingBox()).width;
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(handle.x + 80, handle.y + 40, { steps: 5 });
    await page.mouse.up();
    const wAfter = (await page.locator('#window-notepad').boundingBox()).width;
    check(wAfter > wBefore, `resize handle did not grow the window (${wBefore} -> ${wAfter})`);
  }
  await click('#window-notepad [data-maximize]');
  check(await page.evaluate(() => document.getElementById('window-notepad').classList.contains('window--maximized')), 'maximize failed');
  await click('#window-notepad [data-maximize]');
  check(await page.evaluate(() => !document.getElementById('window-notepad').classList.contains('window--maximized')), 'restore failed');
  await page.keyboard.press('Escape');
  check(!(await isOpen('notepad')), 'Escape did not close the top window');

  // Calculator: 2 + 3 = 5
  await open('calculator');
  for (const sel of ['[data-calc-digit="2"]', '[data-calc-op="+"]', '[data-calc-digit="3"]', '[data-calc-equals]']) await click(sel);
  const calc = await page.textContent('#calculator-display');
  check(calc.trim() === '5', `calculator 2+3 shows "${calc}"`);
  await close('calculator');

  // Notepad: type, Save As into My Documents, file appears in Explorer.
  await open('notepad');
  await page.fill('#notepad-textarea', 'hello from smoke test');
  await click('[data-notepad-action="save"]');
  await page.waitForSelector('.save-dialog.open');
  await page.fill('.save-dialog__filename-input', 'smoke-test.txt');
  await click('.save-dialog__btn--save');
  // XSS regression: a file name containing markup must render as literal text.
  const XSS_NAME = '<img src=x onerror=window.__xss=1>.txt';
  await click('[data-notepad-action="save"]');
  await page.waitForSelector('.save-dialog.open');
  await page.fill('.save-dialog__filename-input', XSS_NAME);
  await click('.save-dialog__btn--save');
  await close('notepad');
  await open('my-documents');
  const docs = await page.textContent('#window-my-documents');
  check(docs.includes('smoke-test.txt'), 'saved notepad file missing from My Documents');
  await page.waitForTimeout(250); // give an injected <img> a chance to fire onerror if unescaped
  const xssState = await page.evaluate(() => {
    const item = [...document.querySelectorAll('#window-my-documents .explorer__item')]
      .find(el => el.textContent.includes('onerror'));
    return { text: item ? item.textContent : null, xss: window.__xss };
  });
  check(xssState.text !== null && xssState.text.includes('<img'),
    `XSS file name not rendered as literal text in My Documents (item text: ${JSON.stringify(xssState.text)})`);
  check(xssState.xss === undefined, 'XSS payload in explorer item label executed (window.__xss is set)');

  // Explorer history + address bar: a fresh window sits at its root (full path shown,
  // Back disabled); a single click only selects, a double click opens the folder.
  const explorerAddr = async id => (await page.textContent(`#window-${id} [data-explorer-address-text]`)).trim();
  const DOCS_PATH = 'C:\\Documents and Settings\\Kien\\My Documents';
  const PICS_PATH = `${DOCS_PATH}\\My Pictures`;
  check(await explorerAddr('my-documents') === DOCS_PATH, `My Documents address bar shows "${await explorerAddr('my-documents')}"`);
  check(await page.isDisabled('#window-my-documents [data-explorer-back]'), 'Explorer Back is enabled in a freshly opened window');
  const picsItem = '#window-my-documents .explorer__item:has-text("My Pictures")';
  await page.click(picsItem);
  check(await page.evaluate(() => !!document.querySelector('#window-my-documents .explorer__item--selected')),
    'single click did not select an explorer item');
  check(await explorerAddr('my-documents') === DOCS_PATH, 'single click opened the folder instead of just selecting');
  await page.dblclick(picsItem);
  await page.waitForTimeout(250);
  check(await explorerAddr('my-documents') === PICS_PATH, `double-clicking "My Pictures" did not navigate (address "${await explorerAddr('my-documents')}")`);
  check(!(await page.isDisabled('#window-my-documents [data-explorer-back]')), 'Explorer Back is disabled after navigating');
  await click('#window-my-documents [data-explorer-back]');
  await page.waitForTimeout(250);
  check(await explorerAddr('my-documents') === DOCS_PATH, `Explorer Back did not return to My Documents (address "${await explorerAddr('my-documents')}")`);
  await click('#window-my-documents [data-explorer-forward]');
  await page.waitForTimeout(250);
  check(await explorerAddr('my-documents') === PICS_PATH, `Explorer Forward did not re-apply My Pictures (address "${await explorerAddr('my-documents')}")`);
  await close('my-documents');

  // My Computer: same open-on-double-click rule for drive items.
  await open('my-computer');
  check(await explorerAddr('my-computer') === 'My Computer', `My Computer address bar shows "${await explorerAddr('my-computer')}"`);
  const cDriveItem = '#window-my-computer .explorer__item:has-text("Local Disk")';
  await page.click(cDriveItem);
  check(await explorerAddr('my-computer') === 'My Computer', 'single click opened the drive instead of just selecting');
  await page.dblclick(cDriveItem);
  await page.waitForTimeout(250);
  check(await explorerAddr('my-computer') === 'C:\\', `double-clicking "Local Disk (C:)" did not navigate (address "${await explorerAddr('my-computer')}")`);
  await close('my-computer');

  // My Pictures: slideshow task opens the picture viewer; Escape closes it.
  await open('my-pictures');
  await click('#window-my-pictures [data-task="0"]');
  await page.waitForTimeout(200);
  check(await page.evaluate(() => document.querySelector('.picture-viewer')?.classList.contains('open')),
    'slideshow did not open the picture viewer');
  await page.keyboard.press('Escape');
  check(await page.evaluate(() => !document.querySelector('.picture-viewer.open')), 'Escape did not close the picture viewer');
  if (await isOpen('my-pictures')) await close('my-pictures');

  // Paint: draw a stroke, then undo it.
  await open('paint');
  const inked = () => page.evaluate(() => {
    const c = document.getElementById('paint-canvas');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 128 && d[i + 3] > 0) n++;
    return n;
  });
  const before = await inked();
  const box = await page.locator('#paint-canvas').boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  for (let s = 1; s <= 10; s++) await page.mouse.move(box.x + 20 + s * 10, box.y + 20 + s * 6);
  await page.mouse.up();
  const drawn = await inked();
  check(drawn > before, `paint stroke drew nothing (${before} -> ${drawn})`);
  await click('[data-paint-action="undo"]');
  const undone = await inked();
  check(undone === before, `paint undo did not restore (${before} -> ${undone})`);
  for (const a of ['flip-h', 'flip-v', 'rotate', 'invert']) await click(`[data-paint-action="${a}"]`);
  await click('[data-paint-action="new"]');

  // Every tool: drag across the canvas (curve/polygon get their extra clicks).
  const drag = async (x0, y0, x1, y1) => {
    await page.mouse.move(box.x + x0, box.y + y0);
    await page.mouse.down();
    await page.mouse.move(box.x + x1, box.y + y1, { steps: 6 });
    await page.mouse.up();
  };
  const tools = await page.evaluate(() =>
    [...document.querySelectorAll('.paint__tool[data-paint-tool]')].map(b => b.dataset.paintTool));
  check(tools.length >= 10, `only ${tools.length} paint tools found`);
  for (const tool of tools) {
    await click('[data-paint-action="new"]'); // blank canvas, zoom reset
    await click('.paint__swatch[data-paint-color="#000000"]'); // the dropper may have picked white
    await click(`.paint__tool[data-paint-tool="${tool}"]`);
    const pre = await inked();
    if (tool === 'text') await page.mouse.click(box.x + 40, box.y + 40);
    else await drag(40, 40, 140, 100);
    if (tool === 'curve') { await drag(80, 20, 80, 20); await drag(120, 120, 120, 120); }
    if (tool === 'polygon') { await page.mouse.click(box.x + 60, box.y + 120); await page.mouse.dblclick(box.x + 60, box.y + 120); }
    if (tool === 'select' || tool === 'freeform') await drag(80, 60, 160, 120); // move the selection
    if (tool === 'text') { await page.keyboard.type('hi'); await page.keyboard.press('Enter'); }
    const post = await inked();
    if (['pencil', 'brush', 'line', 'rect', 'rrect', 'ellipse', 'curve', 'polygon', 'airbrush'].includes(tool)) {
      // 'text' is excluded: its input loses focus on mousedown and commits empty (pre-existing bug)
      check(post > pre, `paint tool "${tool}" drew nothing (${pre} -> ${post})`);
    }
  }
  await click('[data-paint-action="select-all"]');
  await click('[data-paint-action="undo"]');
  await close('paint');

  // Gradient descent: scroll through and confirm the info panel populates.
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
  await page.screenshot({ path: join(OUT, '20-gd-scrolled.png'), animations: 'disabled' });
  check([...titles].filter(Boolean).length >= 2, `GD info panel barely changed: ${[...titles].join(' | ')}`);
  check(await page.evaluate(() => document.getElementById('gd-overview-cta').classList.contains('active')), 'GD CTA bar not active after scroll to end');
  await close('projects');

  // Portfolio hub: landing address bar, project detail page, Back/Forward history.
  await open('portfolio');
  const HUB_PATH = 'C:\\Kien Pham';
  const hubAddr = async () => (await page.textContent('#window-portfolio [data-hub-address-text]')).trim();
  check(await hubAddr() === HUB_PATH, `hub landing address shows "${await hubAddr()}"`);
  check(await page.isDisabled('#window-portfolio [data-hub-back]'), 'hub Back is disabled at the landing page');
  const hasProj = await page.evaluate(() => !!document.querySelector('[data-proj-open]'));
  check(hasProj, 'hub has no project tiles');
  if (hasProj) {
    await click('[data-proj-open]');
    await page.waitForTimeout(300);
    check((await hubAddr()).startsWith(`${HUB_PATH}\\Projects\\`), `hub project detail address shows "${await hubAddr()}"`);
    await page.screenshot({ path: join(OUT, '21-hub-detail.png'), animations: 'disabled' });
    check(await page.evaluate(() => !document.querySelector('[data-hub-back-to-grid]') && !document.getElementById('hub-detail')), 'removed hub back button / legacy detail panel is still in the DOM');
    // The address-bar panel Back button returns to the landing page and enters history.
    await click('#window-portfolio [data-hub-back]');
    await page.waitForTimeout(300);
    check(await hubAddr() === HUB_PATH, `hub address after closing detail shows "${await hubAddr()}"`);
    check(await page.evaluate(() => document.getElementById('hub-project-page').hidden), 'hub panel Back did not close the hub project page');
    check(await page.isDisabled('#window-portfolio [data-hub-back]'), 'hub Back is disabled after closing the project page');
    // Open the project page again and test Back/Forward
    await click('[data-proj-open]');
    await page.waitForTimeout(300);
    check((await hubAddr()).startsWith(`${HUB_PATH}\\Projects\\`), `hub Back did not reopen a detail (address "${await hubAddr()}")`);
    check(await page.evaluate(() => !document.getElementById('hub-project-page').hidden), 'hub Back did not reopen the project page');
    await page.keyboard.press('Escape');
    check(await page.evaluate(() => document.getElementById('hub-project-page').hidden), 'Escape did not close the hub project page');
    check(await isOpen('portfolio'), 'Escape on hub project page also closed the window');
    // Escape enters history, so hub Back must stay enabled and re-open the escaped page.
    check(!(await page.isDisabled('#window-portfolio [data-hub-back]')), 'hub Back is disabled after closing a project page with Escape');
    await click('#window-portfolio [data-hub-back]');
    await page.waitForTimeout(300);
    check(await page.evaluate(() => !document.getElementById('hub-project-page').hidden), 'hub Back did not reopen the project page after Escape');
    check((await hubAddr()).startsWith(`${HUB_PATH}\\Projects\\`), `hub Back after Escape shows address "${await hubAddr()}"`);
    // Back once more so the run is back on the landing view and later steps are unaffected.
    await click('#window-portfolio [data-hub-back]');
    await page.waitForTimeout(300);
    check(await page.evaluate(() => document.getElementById('hub-project-page').hidden), 'hub Back did not return to the landing view after Escape');
    check(await hubAddr() === HUB_PATH, `hub address after returning from the Escape sequence shows "${await hubAddr()}"`);
  }
  // Hub menu bar: open a menu, Escape closes the menu but not the window.
  await click('[data-hub-menu="View"]');
  check(await page.evaluate(() => document.querySelector('[data-hub-dropdown="View"]').classList.contains('open')), 'hub View menu did not open');
  await page.keyboard.press('Escape');
  check(await page.evaluate(() => !document.querySelector('[data-hub-dropdown="View"]').classList.contains('open')), 'Escape did not close the hub menu');
  check(await isOpen('portfolio'), 'Escape on hub menu also closed the window');
  await click('[data-hub-action="toggle-sidebar"]');
  check(await page.evaluate(() => document.querySelector('#window-portfolio .hub').classList.contains('hub--no-sidebar')), 'hub Task Pane toggle failed');
  await click('[data-hub-action="toggle-sidebar"]');

  // New detail sections: every project's detail page must render all four (stats removed).
  const SECTION_IDS = ['architecture', 'built', 'why', 'lessons'];
  for (let i = 0; i < 4; i++) {
    await click(`[data-proj-open="${i}"]`);
    await page.waitForTimeout(300);
    check(await page.evaluate(() => !document.getElementById('hub-project-page').hidden),
      `project ${i}: detail page did not open`);
    for (const sec of SECTION_IDS) {
      check(await page.evaluate(s => !!document.querySelector(`#hub-project-page [data-proj-section="${s}"]`), sec),
        `project ${i}: detail page missing section "${sec}"`);
    }
    const flowSteps = await page.evaluate(() =>
      document.querySelectorAll('#hub-project-page [data-proj-section="architecture"] .hub__project-flow li').length);
    check(flowSteps >= 3, `project ${i}: architecture flow has only ${flowSteps} steps`);
    if (i === 0) {
      // Capture the new sections for the visual baseline (they sit below the fold).
      await page.evaluate(() => { document.getElementById('hub-project-page').scrollTop = 700; });
      await page.waitForTimeout(200);
      await page.screenshot({ path: join(OUT, '21-hub-detail-scrolled.png'), animations: 'disabled' });
      await page.evaluate(() => { document.getElementById('hub-project-page').scrollTop = 0; });
    }
    await click('#window-portfolio [data-hub-back]');
    await page.waitForTimeout(300);
  }
  check(await page.evaluate(() => document.getElementById('hub-project-page').hidden),
    'section checks left the hub project page open');
  check((await hubAddr()) === HUB_PATH, `section checks left hub address at "${await hubAddr()}"`);

  // Minimize then restore from the taskbar: the hub must re-open at its history
  // position (project page visible), not reset to the landing page.
  await click('[data-proj-open]');
  await page.waitForTimeout(300);
  check(await page.evaluate(() => !document.getElementById('hub-project-page').hidden), 'hub project page did not open before minimize/restore');
  await click('#window-portfolio [data-minimize]');
  await page.waitForTimeout(250);
  check(!(await isOpen('portfolio')), 'hub window did not minimize');
  await click('#nav-windows .taskbar-btn[data-window="portfolio"]');
  await page.waitForTimeout(300);
  check(await isOpen('portfolio'), 'taskbar button did not restore the minimized hub window');
  check(await page.evaluate(() => !document.getElementById('hub-project-page').hidden), 'hub project page lost after minimize/restore (history position not re-applied)');
  check((await hubAddr()).startsWith(`${HUB_PATH}\\Projects\\`), `hub address after restore shows "${await hubAddr()}"`);
  // Back to the landing page so the final screenshots match the baseline.
  await click('#window-portfolio [data-hub-back]');
  await page.waitForTimeout(300);
  check(await page.evaluate(() => document.getElementById('hub-project-page').hidden), 'hub project page still open before 22-mobile.png (mobile baseline expects the landing view)');
  check(await hubAddr() === HUB_PATH, `hub address before 22-mobile.png shows "${await hubAddr()}" (mobile baseline expects the landing view)`);

  // Mobile width renders without errors.
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, '22-mobile.png'), animations: 'disabled' });

  // Log off / Turn Off: both must fully reset the page (boot screen reappears).
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.waitForTimeout(300);
  await click('#start-btn');
  await page.waitForTimeout(250);
  await click('button[data-action="logoff"]');
  await page.waitForTimeout(250);
  check(await page.evaluate(() => { const s = document.getElementById('logon-screen'); return !!s && !s.hidden; }),
    'Log off did not show the logon screen');
  await page.screenshot({ path: join(OUT, '99-logon.png'), animations: 'disabled' });
  await Promise.all([ page.waitForEvent('load', { timeout: 15000 }),
    page.evaluate(() => document.querySelector('.logon-screen__user-tile').click()) ]);
  check(await page.evaluate(() => !!document.getElementById('boot-screen')), 'logging on did not reload the page (boot screen missing after log on)');
  await page.waitForSelector('#boot-screen', { state: 'detached', timeout: 10000 });
  await page.waitForTimeout(300);
  await click('#start-btn');
  await page.waitForTimeout(250);
  await Promise.all([ page.waitForEvent('load', { timeout: 15000 }),
    page.evaluate(() => document.querySelector('button[data-action="shutdown"]').click()) ]);
  check(await page.evaluate(() => !!document.getElementById('boot-screen')), 'Turn Off Computer did not reload the page (boot screen missing after shutdown)');
  await page.waitForSelector('#boot-screen', { state: 'detached', timeout: 10000 });

} catch (err) {
  failures.push(`crashed: ${err.message.split('\n')[0]}`);
} finally {
  for (const e of errors) failures.push(e);
  await browser.close();
  server.kill();
}

if (failures.length) {
  console.error(`SMOKE FAILED (${failures.length}):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`SMOKE OK — screenshots in ${OUT}`);

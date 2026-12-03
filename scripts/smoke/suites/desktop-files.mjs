import { desktopHelpers } from './desktop-helpers.mjs';

export default async function desktopFiles(t) {
  const { page, check, isOpen, open, close, click } = t;
  const { DEFAULT_LABELS, js, iconLabels, iconCount, same, json, menuLabels, openSubmenu, openWallpaperMenu, subLeaf, selectedCount, selectIcon, dblClickIcon, docsItemCount } = desktopHelpers(t);
  const docsBefore = await docsItemCount();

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
  await openWallpaperMenu();
  await openSubmenu('New');
  await click(subLeaf('new-text-document'));
  await page.waitForTimeout(150);
  check(await js(() => document.activeElement.value) === 'New Text Document (2).txt',
    `dmenu R10 dedup label ${await js(() => document.activeElement.value)}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  check((await iconLabels()).includes('New Text Document (2).txt'),
    `dmenu R10 Escape dropped or renamed the new file: ${json(await iconLabels())}`);
  const docsAfter = await docsItemCount();
  check(docsAfter === docsBefore, `dmenu R11 My Documents grew ${docsBefore} -> ${docsAfter}`);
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
  await selectIcon('New Text Document (2).txt');
  await page.keyboard.press('F2');
  await page.waitForTimeout(80);
  await page.keyboard.type('a<b.txt');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  check((await iconLabels()).includes('a<b.txt'), `dmenu R13 literal label ${json(await iconLabels())}`);
  check(await js(() => !document.querySelector('.desktop-icon img') && !window.__xss),
    'dmenu R13 renamed label was parsed as HTML');
  await openWallpaperMenu();
  await openSubmenu('Sort By');
  await click(subLeaf('sort-name'));
  await page.waitForTimeout(150);
  check((await iconLabels())[0] === 'a<b.txt', `dmenu R7 created file not first by name: ${json(await iconLabels())}`);

  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'a<b.txt')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  check(same(await menuLabels(), ['Open', 'Rename', 'Delete']), `dmenu R3 icon menu labels ${json(await menuLabels())}`);
  check(await js(() => document.querySelectorAll('#context-menu').length) === 1,
    'dmenu R3 more than one menu node (wallpaper menu opened behind the icon menu)');
  await click('#context-menu [data-menu-id="icon-rename"]');
  await page.waitForTimeout(100);
  check(await js(() => {
    const a = document.activeElement;
    return a.className === 'desktop-icon__rename' && a.value === 'a<b.txt';
  }), 'dmenu R13 icon-menu Rename did not open the inline editor on the clicked icon');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  check((await iconLabels()).includes('a<b.txt') && await iconCount() === DEFAULT_LABELS.length + 2,
    `dmenu R13 Escape from the icon-menu rename changed the item: ${json(await iconLabels())}`);
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'a<b.txt')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  await page.keyboard.press('F2');
  await page.keyboard.press('Delete');
  check(await js(() => !document.querySelector('.desktop-icon__rename')) && (await iconCount()) === DEFAULT_LABELS.length + 2,
    'dmenu R15 F2/Delete fired while the context menu was open');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  check(await selectIcon('About Me') && await selectedCount() === 1, 'dmenu R12 single click did not select one icon');
  await selectIcon('Experience');
  check(await selectedCount() === 1, `dmenu R12 selection is not exclusive (${await selectedCount()})`);
  await js(() => document.getElementById('desktop').click());
  await page.waitForTimeout(50);
  check(await selectedCount() === 0, 'dmenu R12 wallpaper click did not clear the selection');
  await selectIcon('a<b.txt');
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'a<b.txt')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  await click('#context-menu [data-menu-id="icon-delete"]');
  await page.waitForTimeout(100);
  check(!(await iconLabels()).includes('a<b.txt'), `dmenu R14 icon-menu delete: ${json(await iconLabels())}`);
  check(await iconCount() === DEFAULT_LABELS.length + 1, 'dmenu R14 delete removed the wrong number of icons');
  await selectIcon('notes.txt');
  await page.keyboard.press('Delete');
  await page.waitForTimeout(100);
  check(same([...await iconLabels()].sort(), [...DEFAULT_LABELS].sort()),
    `dmenu R14 Delete key result ${json(await iconLabels())}`);
  await selectIcon('About Me');
  await js(() => [...document.querySelectorAll('.desktop-icon')]
    .find(e => e.querySelector('.desktop-icon__label').textContent === 'About Me')
    .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 300, clientY: 300 })));
  await page.waitForTimeout(120);
  await click('#context-menu [data-menu-id="icon-open"]');
  await page.waitForTimeout(250);
  check(await isOpen('hero'), 'dmenu R3 Open did not open the icon window');
  await close('hero');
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
  await selectIcon('About Me');
  await page.waitForTimeout(100);
  check(!(await isOpen('hero')), 'dmenu R12 a single click opened the window (desktop icons are still bound on click)');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  check(await isOpen('hero'), 'dmenu R15 Enter did not open the selected icon');
  await close('hero');
}

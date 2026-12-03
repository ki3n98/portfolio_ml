export default async function notepadExplorer({ page, check, isOpen, open, close, click }) {
  await open('notepad');
  await page.fill('#notepad-textarea', 'hello from smoke test');
  await click('[data-notepad-action="save"]');
  await page.waitForSelector('.save-dialog.open');
  await page.fill('.save-dialog__filename-input', 'smoke-test.txt');
  await click('.save-dialog__btn--save');
  const XSS_NAME = '<img src=x onerror=window.__xss=1>.txt';
  await click('[data-notepad-action="save"]');
  await page.waitForSelector('.save-dialog.open');
  await page.fill('.save-dialog__filename-input', XSS_NAME);
  await click('.save-dialog__btn--save');
  await close('notepad');
  await open('my-documents');
  const docs = await page.textContent('#window-my-documents');
  check(docs.includes('smoke-test.txt'), 'saved notepad file missing from My Documents');
  await page.waitForTimeout(250);
  const xssState = await page.evaluate(() => {
    const item = [...document.querySelectorAll('#window-my-documents .explorer__item')]
      .find(el => el.textContent.includes('onerror'));
    return { text: item ? item.textContent : null, xss: window.__xss };
  });
  check(xssState.text !== null && xssState.text.includes('<img'),
    `XSS file name not rendered as literal text in My Documents (item text: ${JSON.stringify(xssState.text)})`);
  check(xssState.xss === undefined, 'XSS payload in explorer item label executed (window.__xss is set)');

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

  await open('my-computer');
  check(await explorerAddr('my-computer') === 'My Computer', `My Computer address bar shows "${await explorerAddr('my-computer')}"`);
  const cDriveItem = '#window-my-computer .explorer__item:has-text("Local Disk")';
  await page.click(cDriveItem);
  check(await explorerAddr('my-computer') === 'My Computer', 'single click opened the drive instead of just selecting');
  await page.dblclick(cDriveItem);
  await page.waitForTimeout(250);
  check(await explorerAddr('my-computer') === 'C:\\', `double-clicking "Local Disk (C:)" did not navigate (address "${await explorerAddr('my-computer')}")`);
  await close('my-computer');

  await open('my-pictures');
  await click('#window-my-pictures [data-task="0"]');
  await page.waitForTimeout(200);
  check(await page.evaluate(() => document.querySelector('.picture-viewer')?.classList.contains('open')),
    'slideshow did not open the picture viewer');
  await page.keyboard.press('Escape');
  check(await page.evaluate(() => !document.querySelector('.picture-viewer.open')), 'Escape did not close the picture viewer');
  if (await isOpen('my-pictures')) await close('my-pictures');
}

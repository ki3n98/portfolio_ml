export default async function session({ page, check, click, shot }) {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(300);
  await shot('22-mobile.png');

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.waitForTimeout(300);
  await click('#start-btn');
  await page.waitForTimeout(250);
  await click('button[data-action="logoff"]');
  await page.waitForTimeout(250);
  check(await page.evaluate(() => { const s = document.getElementById('logon-screen'); return !!s && !s.hidden; }),
    'Log off did not show the logon screen');
  await shot('99-logon.png');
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
}

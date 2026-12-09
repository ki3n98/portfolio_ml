export default async function vfDemo({ page, check, open, shot }) {
  await open('portfolio');
  await page.waitForFunction(() => document.getElementById('term-counts').textContent.includes('tools'));
  // dd/trss/vf panels share .trss-demo classes; wait on the head title so a
  // stale panel from an earlier suite can't satisfy the wait mid-sweep.
  const vfMounted = () => page.waitForFunction(() => {
    const t = document.querySelector('.trss-demo__title');
    return t && t.textContent.includes('VERIFACE');
  }, undefined, { timeout: 5000 });

  // R1: proj VeriFace mounts the check-in panel and plays.
  await page.fill('#term-cmd', 'proj VeriFace');
  await page.keyboard.press('Enter');
  await vfMounted();
  check(await page.evaluate(() => document.querySelector('.trss-demo__title').textContent.includes('VERIFACE')),
    'vf panel head does not show VERIFACE');
  check(await page.evaluate(() => document.querySelectorAll('.trss-demo__stepper b').length === 5),
    'vf stepper does not show 5 phases');
  check(await page.evaluate(() => document.querySelector('.trss-demo').dataset.state === 'playing'),
    'vf demo did not start playing');
  check(await page.evaluate(() => document.querySelector('.trss-demo__status').classList.contains('wd')),
    'vf panel missed the reveal cascade');
  await shot('26-vf-playing.png');

  // R3: skip settles at the final frame immediately and disables skip.
  await page.evaluate(() => document.querySelector('.trss-demo__btn').click()); // skip ›
  await page.waitForFunction(() => document.querySelector('.trss-demo')?.dataset.state === 'done');
  check(await page.evaluate(() => document.querySelector('.trss-demo__btn').disabled),
    'vf skip button not disabled after settle');
  check(await page.evaluate(() => {
    const f = document.querySelector('.trss-demo__frame').textContent;
    return f.includes('CHECK-IN') && f.includes('CHECKED IN');
  }), 'vf settle frame is missing the CHECK-IN / CHECKED IN state');
  check(await page.evaluate(() => {
    const f = document.querySelector('.trss-demo__frame').textContent;
    return f.includes('K.PHAM 0.87') && f.includes('◀ match');
  }), 'vf settle frame is missing the K.PHAM match highlight');
  check(await page.evaluate(() => document.querySelectorAll('.trss-demo__stepper b.done').length === 5),
    'vf stepper does not show all 5 phases done after settle');
  await shot('27-vf-done.png');

  // R5: the full detail page prints below the panel after settle.
  await page.waitForFunction(() => document.getElementById('term-screen').textContent.includes('ARCHITECTURE'),
    undefined, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => document.getElementById('term-screen').textContent.includes('ARCHITECTURE')),
    'vf details did not print below the demo after settle');
  check(await page.evaluate(() => {
    const panel = document.querySelector('.trss-demo');
    const heads = [...document.querySelectorAll('.sect-head')];
    const head = heads.find(h => h.textContent.includes('ARCHITECTURE'));
    return panel && head && head.getBoundingClientRect().top >= panel.getBoundingClientRect().bottom - 4;
  }), 'vf ARCHITECTURE section did not print below the panel');
  await page.waitForTimeout(800);
  check(await page.evaluate(() => {
    const f = document.querySelector('.trss-demo .trss-demo__screen').getBoundingClientRect();
    const s = document.getElementById('term-screen').getBoundingClientRect();
    return Math.abs((f.top + f.height / 2) - (s.top + s.height / 2)) <= s.height * 0.25;
  }), 'vf feed is not centered in the viewport after settle');

  // R4: replay restarts playback and re-enables skip.
  await page.evaluate(() => document.querySelectorAll('.trss-demo__btn')[1].click()); // ► replay
  await page.waitForFunction(() => document.querySelector('.trss-demo').dataset.state === 'playing');
  check(!(await page.evaluate(() => document.querySelector('.trss-demo__btn').disabled)),
    'vf skip button not re-enabled after replay');

  // R6: a later command stops the vf loop and leaves no orphan panel.
  await page.fill('#term-cmd', 'clear');
  await page.keyboard.press('Enter');
  // Wait for the sweep to fully finish: clear stops the demo immediately but
  // wipes the screen ~500 ms later, and running the next command mid-sweep
  // lets the stale clear wipe the fresh run away.
  await page.waitForFunction(() => document.getElementById('term-screen').textContent.includes('Screen cleared'),
    undefined, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => !document.querySelector('.trss-demo')),
    'vf panel was not removed when a later command swept the screen');
  check(await page.evaluate(() => document.getElementById('term-screen').textContent.includes('Screen cleared')),
    'clear command did not run after the vf demo');

  // R7: reduced motion renders the static final frame immediately, no rAF.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    window.__vfRaf = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.__vfRestoreRaf = orig;
    // Only count frames scheduled from vf-demo.js — other windows (GD canvas)
    // legitimately run their own loops.
    window.requestAnimationFrame = (cb) => {
      if ((new Error()).stack.includes('vf-demo')) window.__vfRaf++;
      return orig(cb);
    };
  });
  await page.fill('#term-cmd', 'proj VeriFace');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const d = document.querySelector('.trss-demo');
    return d && d.dataset.state === 'done';
  }, undefined, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => document.querySelector('.trss-demo')?.dataset.state === 'done'),
    'vf demo did not settle immediately under reduced motion');
  check(await page.evaluate(() => {
    const f = document.querySelector('.trss-demo__frame').textContent;
    return f.includes('CHECKED IN') && f.includes('◀ match');
  }), 'reduced-motion vf frame is missing the final check-in state');
  check(await page.evaluate(() => window.__vfRaf === 0),
    'reduced-motion vf demo scheduled animation frames (expected 0)');
  check(await page.evaluate(() => !document.querySelector('.trss-demo__status')?.classList.contains('wd')),
    'reduced-motion vf panel got the reveal cascade anyway');
  await page.evaluate(() => { window.requestAnimationFrame = window.__vfRestoreRaf; });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}
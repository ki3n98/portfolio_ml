// Auto-playing ASCII ML-pipeline demo for the TRSS internship, embedded in the
// Terminal window. The caller clears the scrollback, mounts the demo, and
// lets it play; onDone fires when the run finishes (or is skipped). No idle
// state: the demo starts the moment it is mounted.

import {
  STEPS, T, compose, fontSizeFor, measureCharRatio, stepAt,
} from './trss-engine.js';

let raf = null;
let ro = null;
let panel = null;

export function stopTrssDemo() {
  if (raf != null) cancelAnimationFrame(raf);
  raf = null;
  if (ro) ro.disconnect();
  ro = null;
  if (panel) panel.remove();
  panel = null;
}

export function mountTrssDemo(mount, { onDone } = {}) {
  stopTrssDemo();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = document.createElement('div');
  el.className = 'trss-demo';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', 'Fictional ML pipeline demo');
  el.innerHTML = `
    <div class="trss-demo__head"><span class="trss-demo__ico" aria-hidden="true">▚</span><span class="trss-demo__title"><b>ML-PIPELINE</b> — TRSS internship demo · fictional ad · text classification</span></div>
    <div class="trss-demo__screen">
      <pre class="trss-demo__frame"></pre>
    </div>
    <div class="trss-demo__status">
      <span class="trss-demo__stepper"></span>
      <button class="trss-demo__skip" type="button">skip ›</button>
    </div>`;
  mount.appendChild(el);
  panel = el;

  const screenEl = el.querySelector('.trss-demo__screen');
  const frameEl = el.querySelector('.trss-demo__frame');
  const stepperEl = el.querySelector('.trss-demo__stepper');
  const skipBtn = el.querySelector('.trss-demo__skip');

  function renderStepper(step) {
    stepperEl.innerHTML = STEPS.map((s, i) =>
      `<b class="${i === step ? 'on' : step >= 0 && i < step ? 'done' : ''}">${s}</b>`).join('<span>→</span>');
  }

  let charRatio = 0.60;
  function fit() {
    // fill the scrollback (leave room for the head and status bar) and fit the frame to it
    screenEl.style.height = Math.max(420, mount.clientHeight - 78) + 'px';
    charRatio = measureCharRatio(getComputedStyle(frameEl).fontFamily);
    frameEl.style.fontSize = fontSizeFor(screenEl.clientWidth, screenEl.clientHeight, charRatio);
  }
  fit();
  ro = new ResizeObserver(fit);
  ro.observe(mount);

  let t0 = 0;
  let revealed = false;

  function stopLoop() {
    if (raf != null) cancelAnimationFrame(raf);
    raf = null;
  }

  function setState(next) {
    el.dataset.state = next;
    skipBtn.textContent = next === 'done' ? '▸ REPLAY' : 'skip ›';
    skipBtn.title = next === 'done' ? 'Replay the demo' : 'Skip to the details';
  }

  function finish() {
    stopLoop();
    setState('done');
    if (!revealed) { revealed = true; onDone?.(); }
  }

  function finalFrame(now) {
    frameEl.innerHTML = compose(T.end - 1, now);
    renderStepper(STEPS.length); // everything done
  }

  function tick(now) {
    const ms = now - t0;
    if (ms >= T.end) {
      finalFrame(now);
      finish();
      return;
    }
    renderStepper(stepAt(ms));
    frameEl.innerHTML = compose(ms, now);
    raf = requestAnimationFrame(tick);
  }

  function start() {
    stopLoop();
    el.dataset.state = 'playing';
    skipBtn.textContent = 'skip ›';
    skipBtn.title = 'Skip to the details';
    if (reducedMotion) {
      finalFrame(performance.now());
      finish();
      return;
    }
    t0 = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // keep the button from taking keyboard focus — typing must land in the command line
  skipBtn.addEventListener('mousedown', e => e.preventDefault());
  skipBtn.addEventListener('click', () => {
    if (el.dataset.state === 'done') { start(); return; }
    stopLoop();
    finalFrame(performance.now());
    finish();
  });

  frameEl.innerHTML = compose(0, performance.now()); // paint an instant first frame
  start();

  return {
    panel: el,
    abort: stopTrssDemo,
  };
}

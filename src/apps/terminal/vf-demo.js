// VeriFace check-in kiosk demo: plays the full sequence once (~13 s),
// settles on the CHECK-IN freeze frame, then fires onDone so commands.js
// prints the project details below the panel.

import { esc, measureCharRatio } from './trss-engine.js';
import { reveal } from './screen.js';
import { scene, W, ROWS, T, PHASES, phaseIdx } from './vf-scene.js';

const MAX_FONT = 16;

let raf = null;
let ro = null;
let panel = null;

export function stopVfDemo() {
  if (raf != null) cancelAnimationFrame(raf);
  raf = null;
  if (ro) ro.disconnect();
  ro = null;
  if (panel) panel.remove();
  panel = null;
}

export function mountVfDemo(mount, { title = 'VeriFace', award = '', onDone } = {}) {
  stopVfDemo();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = document.createElement('div');
  el.className = 'trss-demo';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'ASCII check-in kiosk camera: a person walks up to the camera, face detection locks on, a 512-d embedding is scored against the roster, and K. PHAM matches above threshold and checks in');
  el.innerHTML = `
    <div class="trss-demo__head"><span class="trss-demo__ico" aria-hidden="true">▚</span><span class="trss-demo__title"><b>${esc(title.toUpperCase())}</b> — ${esc(award)}</span></div>
    <div class="trss-demo__screen">
      <pre class="trss-demo__frame"></pre>
    </div>
    <div class="trss-demo__status">
      <span class="trss-demo__stepper"></span>
      <button class="trss-demo__btn" type="button" title="skip to the result">skip ›</button>
      <button class="trss-demo__btn" type="button" title="restart the demo">► replay</button>
    </div>`;
  mount.appendChild(el);
  panel = el;
  // Cascade head → feed → status on mount so the panel does not blink in;
  // lines mode is how tall blocks reveal elsewhere in the terminal.
  reveal(el, { lines: true, step: 140 });

  const screenEl = el.querySelector('.trss-demo__screen');
  const frameEl = el.querySelector('.trss-demo__frame');
  const stepperEl = el.querySelector('.trss-demo__stepper');
  const skipBtn = el.querySelector('.trss-demo__btn[title^="skip"]');
  const replayBtn = el.querySelector('.trss-demo__btn[title^="restart"]');

  let charRatio = 0.60;
  let fontPx = 12, linePx = 16.6;
  function fit() {
    charRatio = measureCharRatio(getComputedStyle(frameEl).fontFamily);
    const w = screenEl.clientWidth - 40;
    const avail = Math.max(300, mount.clientHeight - 78);
    // Also fit by height: the scene is 35 rows tall, and clipping the bottom
    // would hide the HUD (match bar, status strip) the check-in payoff needs.
    const heightFit = (avail - 20) / (ROWS * 1.38);
    fontPx = Math.max(8, Math.min(w / ((W + 2) * charRatio), heightFit, MAX_FONT));
    linePx = fontPx * 1.38;
    frameEl.style.fontSize = fontPx.toFixed(2) + 'px';
    screenEl.style.height = Math.min(avail, Math.ceil(ROWS * linePx) + 20) + 'px';
  }

  function renderStepper(phase, allDone) {
    stepperEl.innerHTML = PHASES.map((s, i) =>
      `<b class="${allDone || i < phase ? 'done' : i === phase ? 'on' : ''}">${s}</b>`).join('<span>→</span>');
  }

  function renderFrame(ms) {
    frameEl.innerHTML = scene(ms);
  }

  let lastPhase = -1;
  function tick(now) {
    if (now - lastDraw < 33) { raf = requestAnimationFrame(tick); return; } // 30 fps draw throttle
    lastDraw = now;
    const ms = now - t0;
    if (ms >= T.end) { finish(); return; }
    renderFrame(ms);
    const p = phaseIdx(ms);
    if (p !== lastPhase) { lastPhase = p; renderStepper(p, false); }
    raf = requestAnimationFrame(tick);
  }

  let t0 = 0;
  let lastDraw = -Infinity;
  let revealed = false;

  function stopLoop() {
    if (raf != null) cancelAnimationFrame(raf);
    raf = null;
  }

  // Cut to the check-in freeze (stamp on screen, full match bar) — no loop.
  function finish() {
    stopLoop();
    el.dataset.state = 'done';
    skipBtn.disabled = true;
    renderFrame(T.end);
    renderStepper(PHASES.length, true);
    if (!revealed) { revealed = true; onDone?.(); }
  }

  function start() {
    stopLoop();
    el.dataset.state = 'playing';
    skipBtn.disabled = false;
    lastPhase = -1;
    if (reducedMotion) { finish(); return; }
    t0 = performance.now();
    lastDraw = -Infinity;
    renderFrame(0);
    renderStepper(phaseIdx(0), false);
    raf = requestAnimationFrame(tick);
  }

  fit();
  ro = new ResizeObserver(fit);
  ro.observe(mount);

  // Keep focus in the command line.
  for (const b of [skipBtn, replayBtn]) b.addEventListener('mousedown', e => e.preventDefault());
  skipBtn.addEventListener('click', () => { if (el.dataset.state !== 'done') finish(); });
  replayBtn.addEventListener('click', () => start());

  start();

  return {
    panel: el,
    abort: stopVfDemo,
  };
}
// Vertical IG-post scene: plays once, settles on the final frame, then
// fires onDone so commands.js prints the experience details.

import {
  STEPS, T, SCENE_W, NARRATION, esc, rowHtml, rowLen,
  measureCharRatio, stepAt,
} from './trss-engine.js';
import { scene, camTarget, NARR_ROWS } from './trss-scene.js';

const MAX_FONT = 13;
const NARR_MAX_FONT = 11.5;
// Scene rows the screen shows: the ad card (24 rows) plus the narration
// offset, so the tallest flow-chart section fits without a tall empty panel.
const CONTENT_ROWS = 28;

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
    <div class="trss-demo__head"><span class="trss-demo__ico" aria-hidden="true">▚</span><span class="trss-demo__title"><b>ML-PIPELINE</b> — TRSS internship demo · text classification</span></div>
    <div class="trss-demo__screen">
      <pre class="trss-demo__frame"></pre>
      <div class="trss-demo__narr" aria-live="polite"></div>
    </div>
    <div class="trss-demo__status">
      <span class="trss-demo__stepper"></span>
      <button class="trss-demo__btn" type="button" title="skip to the result">skip ›</button>
      <button class="trss-demo__btn" type="button" title="restart the demo">► replay</button>
    </div>`;
  mount.appendChild(el);
  panel = el;

  const screenEl = el.querySelector('.trss-demo__screen');
  const frameEl = el.querySelector('.trss-demo__frame');
  const narrEl = el.querySelector('.trss-demo__narr');
  const stepperEl = el.querySelector('.trss-demo__stepper');
  const skipBtn = el.querySelector('.trss-demo__btn[title^="skip"]');
  const replayBtn = el.querySelector('.trss-demo__btn[title^="restart"]');

  let charRatio = 0.60;
  let fontPx = 12, linePx = 16.6, visibleRows = 30;
  function fit() {
    charRatio = measureCharRatio(getComputedStyle(frameEl).fontFamily);
    const w = screenEl.clientWidth - 40;
    fontPx = Math.max(8, Math.min(w / ((SCENE_W + 2) * charRatio), MAX_FONT));
    linePx = fontPx * 1.38;
    frameEl.style.fontSize = fontPx.toFixed(2) + 'px';
    narrEl.style.fontSize = Math.min(NARR_MAX_FONT, fontPx).toFixed(2) + 'px';
    const avail = Math.max(300, mount.clientHeight - 78);
    screenEl.style.height = Math.min(avail, Math.ceil(CONTENT_ROWS * linePx) + 20) + 'px';
    visibleRows = Math.max(12, Math.floor(screenEl.clientHeight / linePx));
  }

  function renderStepper(step) {
    stepperEl.innerHTML = STEPS.map((s, i) =>
      `<b class="${i === step ? 'on' : i < step ? 'done' : ''}">${s}</b>`).join('<span>→</span>');
  }

  let lastStep = -1;
  function renderNarration(step) {
    if (step === lastStep) return;
    lastStep = step;
    const [title, body] = NARRATION[step];
    narrEl.innerHTML = `<div class="t">▌ ${esc(title)}</div><div>${esc(body)}</div>`;
    renderStepper(step);
  }

  let scroll = 0;
  function applyCamera(dt, ms) {
    const target = camTarget(ms, visibleRows);
    scroll += (target - scroll) * (1 - Math.exp(-dt / 260));
    frameEl.style.transform = `translate(-50%, ${(-scroll * linePx).toFixed(1)}px)`;
  }

  function renderFrame(ms, now) {
    frameEl.innerHTML = '<span class="art">' + scene(ms, now)
      .map((r) => rowHtml(r) + ' '.repeat(Math.max(0, SCENE_W - rowLen(r)))).join('\n') + '</span>';
  }

  let t0 = 0;
  let last = 0;
  let revealed = false;

  function stopLoop() {
    if (raf != null) cancelAnimationFrame(raf);
    raf = null;
  }

  // Settle on the mockup's final frame (T.loop - 1) — no loop.
  function finish() {
    stopLoop();
    el.dataset.state = 'done';
    skipBtn.disabled = true;
    const now = performance.now();
    const ms = T.loop - 1;
    renderNarration(STEPS.length - 1);
    renderFrame(ms, now);
    scroll = camTarget(ms, visibleRows);
    applyCamera(1e9, ms);
    if (!revealed) { revealed = true; onDone?.(); }
  }

  function tick(now) {
    const dt = Math.min(100, now - last);
    last = now;
    const ms = now - t0;
    if (ms >= T.loop) { finish(); return; }
    renderNarration(stepAt(ms));
    renderFrame(ms, now);
    applyCamera(dt, ms);
    raf = requestAnimationFrame(tick);
  }

  function start() {
    stopLoop();
    el.dataset.state = 'playing';
    skipBtn.disabled = false;
    lastStep = -1;
    scroll = -NARR_ROWS;
    if (reducedMotion) { finish(); return; }
    t0 = performance.now();
    last = t0;
    raf = requestAnimationFrame(tick);
  }

  fit();
  ro = new ResizeObserver(fit);
  ro.observe(mount);

  // Keep focus in the command line.
  for (const b of [skipBtn, replayBtn]) b.addEventListener('mousedown', e => e.preventDefault());
  skipBtn.addEventListener('click', () => { if (el.dataset.state !== 'done') finish(); });
  replayBtn.addEventListener('click', () => start());

  renderFrame(0, performance.now());
  start();

  return {
    panel: el,
    abort: stopTrssDemo,
  };
}
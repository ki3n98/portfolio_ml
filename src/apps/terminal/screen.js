import { escapeHtml } from '../../shared/utils.js';
import { prefersReducedMotion } from '../../shared/ascii.js';
import { S, SIZE_MIN, SIZE_MAX, ps1 } from './state.js';

const $ = s => document.querySelector(s);
export const screen = $('#term-screen');
export const crt = $('#term-crt');
export const input = $('#term-cmd');
export const win = $('#window-portfolio');
export const counts = $('#term-counts');
export const rot = $('#term-rot');
export const sizeUp = $('#term-size-up');
export const sizeDown = $('#term-size-down');
const sizeVal = $('#term-sizeval');
const promptBar = $('#term-ps1');

// Wraps each word in a span so CSS can stagger its fade-in via --i.
export function reveal(el) {
  if (prefersReducedMotion()) return;
  if (!el.textContent.trim()) return;
  const nodes = [];
  (function walk(node) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) nodes.push(child);
      else walk(child);
    }
  })(el);
  const words = [];
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    for (const part of node.data.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); continue; }
      const w = document.createElement('span');
      w.className = 'wd';
      w.textContent = part;
      frag.appendChild(w);
      words.push(w);
    }
    node.parentNode.replaceChild(frag, node);
  }
  const n = words.length;
  if (n > 1) {
    const budget = Math.min(n * 9, 650);
    for (let i = 0; i < n; i++) {
      words[i].style.animationDelay = (i / (n - 1) * budget) + 'ms';
    }
  }
}

export function scroll() {
  return screen.lastElementChild;
}

// Keeps the view anchored where the typed command was echoed: the echo row
// stays at the top of the screen and output grows downward from there.
let anchor = null;
function pin() {
  if (!anchor) return;
  const top = Math.max(0, anchor.offsetTop);
  if (screen.scrollTop !== top) screen.scrollTop = top;
}

export function rawLine(html = '', cls = '') {
  const d = document.createElement('div');
  d.className = 'ln' + (cls ? ' ' + cls : '');
  d.innerHTML = html;
  screen.appendChild(d);
  pin();
  return d;
}

export function line(html = '', cls = '') {
  const d = rawLine(html, cls);
  reveal(d);
  return d;
}

export function pre(text, cls = '') {
  const p = document.createElement('pre');
  p.className = 'ln ' + cls;
  p.textContent = text;
  screen.appendChild(p);
  if (cls !== 'banner') reveal(p);
  pin();
  return p;
}

export function block(className, html, cmd) {
  const d = document.createElement('div');
  d.className = className;
  if (cmd) d.dataset.cmd = cmd;
  d.innerHTML = html;
  screen.appendChild(d);
  reveal(d);
  pin();
  return d;
}

export function indentBlock(text, n = 2) {
  const indent = ' '.repeat(n);
  return text.split('\n').map(l => (l ? indent + l : l)).join('\n');
}

export const pad = (s, n) => String(s).padEnd(n);
const visLen = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').length;
export const padVis = (s, n) => s + ' '.repeat(Math.max(0, n - visLen(s)));

export const gap = (px = 8) => { const d = line('&nbsp;'); d.style.height = px + 'px'; };
export const rule = () => line('<span class="faint">' + '─'.repeat(70) + '</span>');
export const dim = s => `<span class="dim">${s}</span>`;
export const hi = s => `<span class="hi">${s}</span>`;
export const link = (url, label) => `<a class="ext" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
export const cmdLink = cmd => `<span class="cmdlink" data-cmd="${escapeHtml(cmd)}">${escapeHtml(cmd)}</span>`;

export function syncPrompt() {
  if (promptBar) promptBar.textContent = ps1();
}

export function applyFontSize(n) {
  const v = Math.max(SIZE_MIN, Math.min(SIZE_MAX, n));
  S.fontSize = v;
  win.querySelector('.term').style.fontSize = v + 'px';
  if (sizeVal) sizeVal.textContent = v + 'px';
}

// ---- run machinery (internal anti-collision guard; no user-facing skip) ----

let runId = 0;
let pendingWaits = [];
let pendingTimers = [];

export function isCurrent(id) {
  return id === runId;
}

// Starts a run: aborts any in-flight echo, pending waits, and reveals a fresh id.
export function startRun() {
  anchor = null;
  runId++;
  const rs = pendingWaits.splice(0);
  rs.forEach(r => r());
  pendingTimers.forEach(clearTimeout);
  pendingTimers = [];
  const partial = screen.querySelector('.echo-pending');
  if (partial) partial.remove();
  return runId;
}

export function wait(ms) {
  if (prefersReducedMotion()) return Promise.resolve();
  return new Promise(res => {
    pendingWaits.push(res);
    const t = setTimeout(() => {
      const i = pendingWaits.indexOf(res);
      if (i >= 0) pendingWaits.splice(i, 1);
      res();
    }, ms);
    pendingTimers.push(t);
  });
}

export const pace = ms => wait(ms);

export function setStatus(text) {
  counts.textContent = text;
}

export async function echoTyped(cmd, id) {
  const echo = rawLine(`<span class="cmd"><span class="ps1">${escapeHtml(ps1())}</span> <span class="echo-typed"></span><span class="echo-caret" aria-hidden="true">█</span></span>`);
  echo.classList.add('echo-pending');
  anchor = echo;
  // Keep the view anchored where the command was typed; never auto-scroll to the bottom.
  pin();
  const typed = echo.querySelector('.echo-typed');
  const caret = echo.querySelector('.echo-caret');
  if (prefersReducedMotion()) {
    typed.textContent = cmd;
    caret.remove();
    echo.classList.remove('echo-pending');
    return echo;
  }
  for (let i = 0; i < cmd.length; i++) {
    if (!isCurrent(id)) return echo;
    typed.textContent = cmd.slice(0, i + 1);
    await wait(30 + Math.random() * 24);
  }
  if (!isCurrent(id)) return echo;
  await wait(180);
  if (!isCurrent(id)) return echo;
  caret.remove();
  echo.classList.remove('echo-pending');
  return echo;
}

// The banner re-renders on every run; poll until the scramble settles.
export async function settleBanner(el, art, id) {
  if (prefersReducedMotion()) {
    el.textContent = art;
    return;
  }
  const deadline = Date.now() + 5000;
  while (el.textContent !== art && Date.now() < deadline && isCurrent(id)) {
    await wait(80);
  }
  if (isCurrent(id) && el.textContent !== art) el.textContent = art;
}

async function runLight(id) {
  if (prefersReducedMotion() || !isCurrent(id)) return;
  const light = document.createElement('div');
  light.className = 'term__light';
  light.setAttribute('aria-hidden', 'true');
  const pbar = crt.querySelector('.term__promptbar');
  light.style.bottom = (pbar ? pbar.offsetHeight + 2 : 4) + 'px';
  crt.appendChild(light);
  const width = crt.getBoundingClientRect().width;
  const DUR = 300;
  const t0 = performance.now();
  while (performance.now() - t0 < DUR && isCurrent(id)) {
    const t = (performance.now() - t0) / DUR;
    light.style.transform = `translateX(${t * (width + 80)}px)`;
    await new Promise(r => requestAnimationFrame(r));
  }
  light.remove();
}

export async function scanlineSweep(id, lines) {
  if (prefersReducedMotion() || !isCurrent(id)) return;
  await runLight(id);
  if (!isCurrent(id)) return;
  const beam = document.createElement('div');
  beam.className = 'term__sweep';
  beam.setAttribute('aria-hidden', 'true');
  crt.appendChild(beam);
  const cr = crt.getBoundingClientRect();
  const sr = screen.getBoundingClientRect();
  const top = sr.top - cr.top;
  const height = sr.height;
  const bottom = top + height;
  const containers = [];
  const words = [];
  for (const el of lines) {
    const r = el.getBoundingClientRect();
    const ltop = r.top - cr.top, lbot = r.bottom - cr.top;
    if (lbot > top && ltop < bottom) containers.push({ el, top: ltop, bottom: lbot });
    for (const w of el.querySelectorAll('.wd')) {
      w.style.animation = 'none';
      const wr = w.getBoundingClientRect();
      const wtop = wr.top - cr.top, wbot = wr.bottom - cr.top;
      if (wbot > top && wtop < bottom) words.push({ el: w, top: wtop, bottom: wbot });
    }
  }
  const DUR = 380;
  const t0 = performance.now();
  while (performance.now() - t0 < DUR && isCurrent(id)) {
    const t = (performance.now() - t0) / DUR;
    const beamY = top + height * (1 - t);
    beam.style.top = beamY + 'px';
    for (const tg of words) {
      const span = Math.max(1, tg.bottom - tg.top);
      const p = (tg.bottom - beamY) / span;
      tg.el.style.opacity = String(Math.max(0, Math.min(1, 1 - p)));
    }
    for (const tg of containers) {
      const clip = Math.max(0, Math.min(tg.bottom - beamY, tg.bottom - tg.top));
      tg.el.style.clipPath = clip > 0 ? `inset(0 0 ${clip}px 0)` : '';
    }
    await new Promise(r => requestAnimationFrame(r));
  }
  // The beam stops at the screen's top edge; snap anything left behind to gone.
  for (const tg of words) tg.el.style.opacity = '0';
  for (const tg of containers) tg.el.style.clipPath = `inset(0 0 ${tg.bottom - top}px 0)`;
  beam.style.transition = 'opacity 130ms ease-out';
  beam.style.opacity = '0';
  if (isCurrent(id)) await new Promise(r => setTimeout(r, 130));
  beam.remove();
}

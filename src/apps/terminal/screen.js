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
  let i = 0;
  const nodes = [];
  (function walk(node) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) nodes.push(child);
      else walk(child);
    }
  })(el);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    for (const part of node.data.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); continue; }
      const w = document.createElement('span');
      w.className = 'wd';
      w.style.setProperty('--i', Math.min(i, 28));
      w.textContent = part;
      frag.appendChild(w);
      i++;
    }
    node.parentNode.replaceChild(frag, node);
  }
}

export function scroll() {
  screen.scrollTop = screen.scrollHeight;
  return screen.lastElementChild;
}

export function line(html = '', cls = '') {
  const d = document.createElement('div');
  d.className = 'ln ' + cls;
  d.innerHTML = html;
  screen.appendChild(d);
  const el = scroll();
  reveal(d);
  return el;
}

export function pre(text, cls = '') {
  const p = document.createElement('pre');
  p.className = 'ln ' + cls;
  p.textContent = text;
  screen.appendChild(p);
  if (cls !== 'banner') reveal(p);
  return scroll();
}

export function block(className, html, cmd) {
  const d = document.createElement('div');
  d.className = className;
  if (cmd) d.dataset.cmd = cmd;
  d.innerHTML = html;
  screen.appendChild(d);
  reveal(d);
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
export const echo = cmd => line(`<span class="cmd"><span class="ps1">${escapeHtml(ps1())}</span> ${escapeHtml(cmd)}</span>`);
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

// ASCII text animations for the Portfolio Hub hero: banner scramble, typewriter,
// and the 95 striped progress bar. Everything here degrades to a static render
// when the visitor asks for reduced motion.

import figlet from 'figlet';

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const CHURN = '@$#%&*+=-<>/\\|:;."\'^~0123456789';

/**
 * ASCII-Marquee-style churn: every non-space cell flickers, then settles
 * left-to-right (top rows first) into `banner`.
 */
export function scrambleBanner(el, text, { speed = 34 } = {}) {
  clearInterval(el._scramble);
  if (prefersReducedMotion()) { el.textContent = text; return; }
  const target = text.split('\n');
  const rows = target.length;
  let frame = 0;
  el._scramble = setInterval(() => {
    const reveal = (frame / (rows * 2)) * 1.6;
    el.textContent = target.map((line, r) => line.split('').map((c, i) => {
      if (c === ' ') return ' ';
      const p = i / line.length + (r / Math.max(1, rows)) * 0.3;
      return p < reveal ? c : CHURN[(Math.random() * CHURN.length) | 0];
    }).join('')).join('\n');
    if (reveal > 1.35) {
      clearInterval(el._scramble);
      el.textContent = text;
    }
    frame++;
  }, speed);
}

/** Single-line character churn (used for project titles). */
export function scrambleText(el, text, { speed = 30, settle = 2 } = {}) {
  clearInterval(el._scramble);
  if (prefersReducedMotion()) { el.textContent = text; return el; }
  let frame = 0;
  el._scramble = setInterval(() => {
    el.textContent = text.split('').map((c, i) =>
      (c === ' ' || frame / settle > i) ? c : CHURN[(Math.random() * CHURN.length) | 0]).join('');
    if (frame / settle > text.length) {
      clearInterval(el._scramble);
      el.textContent = text;
    }
    frame++;
  }, speed);
  return el;
}

/** Typewriter with a solid block caret while typing. */
export function typewriter(el, text, { speed = 22, then } = {}) {
  clearInterval(el._type);
  if (prefersReducedMotion()) { el.textContent = text; then?.(); return; }
  let i = 0;
  el.textContent = '';
  el._type = setInterval(() => {
    el.textContent = text.slice(0, ++i) + (i < text.length ? '\u2588' : '');
    if (i >= text.length) { clearInterval(el._type); el.textContent = text; then?.(); }
  }, speed);
}

/** Steps a 95 progress bar from 0 to 100%, then calls `then`. */
export function runProgressBar(fillEl, labelEl, { stepMs = 90, width = 34, then } = {}) {
  if (prefersReducedMotion()) {
    fillEl.textContent = progressBar(1, width);
    if (labelEl) labelEl.textContent = '100%';
    then?.();
    return;
  }
  let pct = 0;
  const id = setInterval(() => {
    pct = Math.min(1, pct + 0.06 + Math.random() * 0.09);
    fillEl.textContent = progressBar(pct, width);
    if (labelEl) labelEl.textContent = `${Math.round(pct * 100)}%`;
    if (pct >= 1) { clearInterval(id); then?.(); }
  }, stepMs);
}

/** The striped 95 meter: \u2593 filled, \u2591 empty, boxed in. */
export function progressBar(pct, width = 30) {
  const on = Math.round(pct * width);
  return '\u250c\u2528' + '\u2593'.repeat(on) + '\u2591'.repeat(Math.max(0, width - on)) + '\u2524\u2510';
}

/** Bouncing-ball strip, for the small "still alive" flourishes. */
const BALL = ['\u25cf        ', ' \u25cf       ', '  \u25cf      ', '   \u25cf     ',
  '    \u25cf    ', '     \u25cf   ', '      \u25cf  ', '       \u25cf ',
  '        \u25cf', '       \u25cf ', '      \u25cf  ', '     \u25cf   ',
  '    \u25cf    ', '   \u25cf     ', '  \u25cf      ', ' \u25cf       '];

export function startBouncingBall(el) {
  let i = 0;
  const id = setInterval(() => { el.textContent = BALL[i++ % BALL.length]; }, 120);
  return () => clearInterval(id);
}

// ── Terminal-hub additions ──────────────────────────────────────────────────

const CURATED_FONTS = {
  'Standard': () => import('figlet/importable-fonts/Standard.js'),
  'Slant': () => import('figlet/importable-fonts/Slant.js'),
  'Small': () => import('figlet/importable-fonts/Small.js'),
  'ANSI Shadow': () => import('figlet/importable-fonts/ANSI Shadow.js'),
  'Doom': () => import('figlet/importable-fonts/Doom.js'),
  'Calvin S': () => import('figlet/importable-fonts/Calvin S.js'),
  'Cyberlarge': () => import('figlet/importable-fonts/Cyberlarge.js'),
  'Rectangles': () => import('figlet/importable-fonts/Rectangles.js'),
  'Big': () => import('figlet/importable-fonts/Big.js'),
  'Banner': () => import('figlet/importable-fonts/Banner.js'),
  'Alligator2': () => import('figlet/importable-fonts/Alligator2.js'),
  'Ogre': () => import('figlet/importable-fonts/Ogre.js'),
  'Speed': () => import('figlet/importable-fonts/Speed.js'),
  'Electronic': () => import('figlet/importable-fonts/Electronic.js'),
  'Ivrit': () => import('figlet/importable-fonts/Ivrit.js'),
  '3D-ASCII': () => import('figlet/importable-fonts/3D-ASCII.js'),
  'ANSI Regular': () => import('figlet/importable-fonts/ANSI Regular.js'),
  'Colossal': () => import('figlet/importable-fonts/Colossal.js'),
  'Georgia11': () => import('figlet/importable-fonts/Georgia11.js'),
  'Star Wars': () => import('figlet/importable-fonts/Star Wars.js'),
};
const loaded = new Set();

export const FONT_NAMES = Object.keys(CURATED_FONTS);

/** Resolve any of the installed FIGlet fonts by name, cached. */
export async function anyFont(name) {
  if (loaded.has(name)) return name;
  const loader = CURATED_FONTS[name] ?? (() => import(/* @vite-ignore */ `figlet/importable-fonts/${name}.js`));
  const mod = await loader();
  figlet.parseFont(name, mod.default);
  loaded.add(name);
  return name;
}

function textSyncTrimmed(str, font) {
  return figlet.textSync(str, { font, horizontalLayout: 'default' }).replace(/\s+$/gm, '');
}

/** Render with any font name; falls back to Standard if the font is missing. */
export async function textAny(str, name, fallback = 'Standard') {
  try { await anyFont(name); return textSyncTrimmed(str, name); }
  catch { await anyFont(fallback); return textSyncTrimmed(str, fallback); }
}

export const trimBanner = s => s.replace(/^\n+/, '').replace(/\s+$/, '');

/** Typewriter with a solid block caret (mockup-era alias of `typewriter`). */
export const type = typewriter;

/** Progress bar (mockup-era alias of `progressBar`). */
export const progress = progressBar;

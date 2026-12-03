import figlet from 'figlet';

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const CHURN = '@$#%&*+=-<>/\\|:;."\'^~0123456789';

// Every non-space cell flickers, then settles left-to-right into `text`.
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

export function typewriter(el, text, { speed = 22, then } = {}) {
  clearInterval(el._type);
  if (prefersReducedMotion()) { el.textContent = text; then?.(); return; }
  let i = 0;
  el.textContent = '';
  el._type = setInterval(() => {
    el.textContent = text.slice(0, ++i) + (i < text.length ? '█' : '');
    if (i >= text.length) { clearInterval(el._type); el.textContent = text; then?.(); }
  }, speed);
}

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

async function loadFont(name) {
  if (loaded.has(name)) return name;
  const loader = CURATED_FONTS[name] ?? (() => import(`figlet/importable-fonts/${name}.js`));
  const mod = await loader();
  figlet.parseFont(name, mod.default);
  loaded.add(name);
  return name;
}

function textSyncTrimmed(str, font) {
  return figlet.textSync(str, { font, horizontalLayout: 'default' }).replace(/\s+$/gm, '');
}

export async function textAny(str, name, fallback = 'Standard') {
  try { await loadFont(name); return textSyncTrimmed(str, name); }
  catch { await loadFont(fallback); return textSyncTrimmed(str, fallback); }
}

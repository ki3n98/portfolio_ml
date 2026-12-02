// ASCII banners via real FIGlet fonts (npm i -D figlet) — hand-authored glyph
// tables, not rasterised. Dynamic text (project titles) works the same as static.
//
//   figlet.ready.then(() => figlet.text('KIEN PHAM', 'ansi-shadow'))
//
// For the shipped site, either move figlet to dependencies, or inline the few
// banners you need — see mockups/_figlet-test.mjs for a one-shot generator.

import figlet from 'figlet';

const FONTS = {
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

export const FONT_NAMES = Object.keys(FONTS);

/**
 * Any of the 335 installed FIGlet fonts, resolved on demand and cached by the
 * browser. `import()` is dynamic, so switching fonts never costs up front.
 * `name` is the file stem, e.g. "ANSI Shadow", "Slant", "3D-ASCII".
 */
export async function anyFont(name) {
  if (FONTS[name] && !loaded.has(name)) {
    const mod = await FONTS[name]();
    figlet.parseFont(name, mod.default); loaded.add(name); return name;
  }
  if (!loaded.has(name)) {
    const mod = await import(/* @vite-ignore */ `figlet/importable-fonts/${name}.js`);
    figlet.parseFont(name, mod.default);
    loaded.add(name);
  }
  return name;
}

/** Render with any font name (curated or not). Falls back to `fallback`. */
export async function textAny(str, name, fallback = 'Standard') {
  try { await anyFont(name); return textSyncTrimmed(str, name); }
  catch { await figletReady.font(fallback); return textSyncTrimmed(str, fallback); }
}

function textSyncTrimmed(str, font) {
  return figlet.textSync(str, { font, horizontalLayout: 'default' }).replace(/\s+$/gm, '');
}

/** All font stems available in node_modules/figlet/importable-fonts (build-time list). */
export const ALL_FONTS = ["1Row","3-D","3D Diagonal","3D-ASCII","3x5","4Max","5 Line Oblique","AMC 3 Line","AMC 3 Liv1","AMC AAA01","AMC Neko","AMC Razor","AMC Razor2","AMC Slash","AMC Slider","AMC Thin","AMC Tubes","AMC Untitled","ANSI Compact","ANSI Regular","ANSI Shadow","ANSI-Compact","ASCII 12","ASCII 9","ASCII New Roman","Acrobatic","Alligator","Alligator2","Alpha","Alphabet","Arrows","Avatar","B1FF","Babyface Lame","Babyface Leet","Banner","Banner3-D","Banner3","Banner4","Barbwire","Basic","Bear","Bell","Benjamin","Big ASCII 12","Big ASCII 9","Big Chief","Big Money-ne","Big Money-nw","Big Money-se","Big Money-sw","Big Mono 12","Big Mono 9","Big","Bigfig","Binary","Block","Blocks","Bloody","BlurVision ASCII","Bolger","Braced","Bright","Broadway KB","Broadway","Bubble","Bulbhead","Caligraphy","Caligraphy2","Calvin S","Cards","Catwalk","Chiseled","Chunky","Circle","Classy","Coder Mini","Coinstak","Cola","Colossal","Computer","Contessa","Contrast","Cosmike","Cosmike2","Crawford","Crawford2","Crazy","Cricket","Cursive","Cyberlarge","Cybermedium","Cybersmall","Cygnet","DANC4","DOS Rebel","DWhistled","Dancing Font","Decimal","Def Leppard","Delta Corps Priest 1","DiamFont","Diamond","Diet Cola","Digital","Doh","Doom","Dot Matrix","Double Shorts","Double","Dr Pepper","Efti Chess","Efti Font","Efti Italic","Efti Piti","Efti Robot","Efti Wall","Efti Water","Electronic","Elite","Emboss 2","Emboss","Epic","Fender","Filter","Fire Font-k","Fire Font-s","Flipped","Flower Power","Font Font","Four Tops","Fraktur","Fun Face","Fun Faces","Future Smooth","Future Thin","Future","Fuzzy","Georgi16","Georgia11","Ghost","Ghoulish","Glenyn","Goofy","Gothic","Graceful","Gradient","Graffiti","Greek","Heart Left","Heart Right","Henry 3D","Hex","Hieroglyphs","Hollywood","Horizontal Left","Horizontal Right","ICL-1900","Impossible","Invita","Isometric1","Isometric2","Isometric3","Isometric4","Italic","Ivrit","JS Block Letters","JS Bracket Letters","JS Capital Curves","JS Cursive","JS Stick Letters","Jacky","Jazmine","Jerusalem","Katakana","Kban","Keyboard","Knob","Konto Slant","Konto","LCD","Larry 3D 2","Larry 3D","Lean","Letter","Letters","Lil Devil","Line Blocks","Linguaholic Mini Block","Linguaholic Neon","Linguaholic Rounded","Linguaholic Shadow 3D","Linux","Lockergnome","Madrid","Marquee","Maxfour","Merlin1","Merlin2","Mike","Mini","Mirror","Mnemonic","Modular","Mono 12","Mono 9","Morse","Morse2","Moscow","Mshebrew210","Muzzle","NScript","NT Greek","NV Script","Nancyj-Fancy","Nancyj-Improved","Nancyj-Underlined","Nancyj","Nipples","O8","OS2","Octal","Ogre","Old Banner","Pagga","Patorjk's Cheese","Patorjk-HeX","Pawp","Peaks Slant","Peaks","Pebbles","Pepper","Poison","Puffy","Puzzle","Pyramid","Rammstein","Rebel","Rectangles","Red Phoenix","Relief","Relief2","Reverse","Roman","Rot13","Rotated","Rounded","Rowan Cap","Rozzo","RubiFont","Runic","Runyc","S Blood","SL Script","Santa Clara","Script","Serifcap","Shaded Blocky","Shadow","Shimrod","Short","Slant Relief","Slant","Slide","Small ASCII 12","Small ASCII 9","Small Block","Small Braille","Small Caps","Small Isometric1","Small Keyboard","Small Mono 12","Small Mono 9","Small Poison","Small Script","Small Shadow","Small Slant","Small Tengwar","Small","Soft","Speed","Spliff","Stacey","Stampate","Stampatello","Standard","Star Strips","Star Wars","Stellar","Stforek","Stick Letters","Stop","Straight","Stronger Than All","Sub-Zero","Swamp Land","Swan","Sweet","THIS","Tanja","Tengwar","Term","Terrace","Test1","The Edge","Thick","Thin","Thorned","Three Point","Ticks Slant","Ticks","Tiles","Tinker-Toy","Tombstone","Train","Trek","Tsalagi","Tubular","Twisted","Two Point","USA Flag","Univers","Upside Down Text","Varsity","Wavescape","Wavy","Weird","Wet Letter","Whimsy","WideTerm","Wow","babyface-lame","babyface-leet","miniwi","tmplr"];

export const figletReady = {
  async font(name) {
    if (!loaded.has(name)) {
      const mod = await (FONTS[name] ?? FONTS.Standard)();
      figlet.parseFont(name, mod.default);
      loaded.add(name);
    }
    return name;
  },
  async text(str, font = 'Standard', opts = {}) {
    const f = await this.font(font);
    return figlet.textSync(str, { font: f, horizontalLayout: opts.layout ?? 'default' })
      .replace(/\s+$/gm, '');
  },
  async ready(fn) { await Promise.all(Object.keys(FONTS).map(n => this.font(n))); fn?.(); },
};

/** Drop trailing blank lines and normalise for <pre>. */
export const trimBanner = s => s.replace(/^\n+/, '').replace(/\s+$/, '');

/**
 * ASCII Marquee / Bouncing Letters effect: churn `target` into `el` with random
 * characters that settle left-to-right.
 */
export function scramble(el, target, { speed = 34, settle = 3, pool } = {}) {
  const chars = pool ?? '!<>-_\\/|*90!<>-@#$%^&*()_+~`abcdefghijklmnopqrstuvwxyz';
  let frame = 0;
  clearInterval(el._scramble);
  el._scramble = setInterval(() => {
    el.textContent = target.split('').map((c, i) =>
      (c === ' ' || frame / settle > i) ? c : chars[Math.floor(Math.random() * chars.length)]).join('');
    if (frame / settle > target.length) { clearInterval(el._scramble); el.textContent = target; }
    frame++;
  }, speed);
}

/** Churn a multi-line banner in place: every non-space cell scrambles, then settles. */
export function scrambleBanner(el, banner, { speed = 40, keep = 0.35 } = {}) {
  const chars = '@$#%&*+=-<>/\\|:;."\'^~0123456789abcdefghijklmnopqrstuvwxyz';
  const target = banner.split('\n');
  const h = target.length;
  let frame = 0;
  clearInterval(el._scramble);
  el._scramble = setInterval(() => {
    const reveal = (frame / (h * 2)) * 1.6;
    el.textContent = target.map((line, r) => line.split('').map((c, i) => {
      if (c === ' ') return ' ';
      const p = (i / line.length) + (r / Math.max(1, h)) * 0.3;
      return p < reveal ? c : chars[(Math.random() * chars.length) | 0];
    }).join('')).join('\n');
    if (reveal > 1.35) { clearInterval(el._scramble); el.textContent = banner; }
    frame++;
  }, speed);
}

export function type(el, text, { speed = 26, caret = true, then } = {}) {
  let i = 0;
  clearInterval(el._type);
  el.textContent = '';
  el._type = setInterval(() => {
    el.textContent = text.slice(0, ++i) + (caret && i < text.length ? '\u2588' : '');
    if (i >= text.length) { clearInterval(el._type); el.textContent = text; then?.(); }
  }, speed);
}

export const BALL = ['\u25cf        ', ' \u25cf       ', '  \u25cf      ', '   \u25cf     ',
  '    \u25cf    ', '     \u25cf   ', '      \u25cf  ', '       \u25cf ',
  '        \u25cf', '       \u25cf ', '      \u25cf  ', '     \u25cf   ',
  '    \u25cf    ', '   \u25cf     ', '  \u25cf      ', ' \u25cf       '];

/** Classic 95 progress bar: \u2593 filled, \u2591 empty. */
export function progress(pct, width = 30) {
  const on = Math.round(pct * width);
  return '\u250c\u2528' + '\u2593'.repeat(on) + '\u2591'.repeat(width - on) + '\u2524\u2510';
}

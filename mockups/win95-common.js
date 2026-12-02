// Win95-*flavoured* mockup harness. Shares the real data with the XP mockups but
// borrows only the aesthetic (bevels, palette, chunky type), not literal chrome.
// Open mockups/win95-*.html over http://localhost:8000/mockups/.

import { PORTFOLIO_EXPERIENCE } from '../js/data/experience.js';
import { SKILL_GROUPS } from '../js/data/skills.js';
import { PORTFOLIO_PROJECTS } from '../js/data/projects.js';

export const A = '..';
export const projects = PORTFOLIO_PROJECTS.filter(p => p.title !== 'Hire Me');
export const experience = PORTFOLIO_EXPERIENCE;
export const skillGroups = SKILL_GROUPS;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export { esc };

export const RAINBOW = ['#FF0000', '#FF8000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#8000FF'];

/** Rainbow accent bar — the single most recognisable 95 graphic. */
export function rainbow(cls = 'rainbow') {
  const n = RAINBOW.length;
  return `<span class="${cls}" aria-hidden="true">${RAINBOW.map((c, i) =>
    `<i style="background:${c};flex:${n - i}"></i>`).join('')}</span>`;
}

export function vid(p, cls = '', attrs = '') {
  if (p.mediaSrc && p.mediaType === 'Video') {
    return `<span class="vidbox ${cls}"><video src="${A}/${p.mediaSrc}" muted loop playsinline preload="metadata" ${attrs}></video>`
      + `<span class="vidbox__tag">DEMO</span><span class="vidbox__play">&#9654;</span></span>`;
  }
  return `<span class="vidbox ${cls}" style="background:linear-gradient(140deg,#000080,#1084D0);display:grid;place-items:center">`
    + `<span style="color:#cfe0ff;font-size:11px;text-align:center;padding:1rem">${esc(p.mediaText || p.title)}<br><span style="opacity:.6">YouTube demo in the real app</span></span>`
    + `<span class="vidbox__tag">DEMO</span><span class="vidbox__play">&#9654;</span></span>`;
}

export function medal(text, cls = 'medal') {
  return text ? `<span class="${cls}">${esc(text)}</span>` : '';
}

export function skillRow() {
  return skillGroups.map(g => `<div class="sk-group">
      <span class="sk-name">${g.name}</span>
      <div class="chips">${g.skills.map(([label, icon]) =>
        `<span class="chip sk">${icon ? `<img src="${A}/assets/icons/${icon}.svg" alt="" />` : ''}${esc(label)}</span>`).join('')}</div>
    </div>`).join('');
}

export function jobCard(e) {
  return `<article class="job">
    <img class="ico" src="${A}/${e.icon.replace(/^\.\.\//, '')}" alt="" />
    <div style="min-width:0">
      <div class="job__top">
        <h3 class="job__org">${esc(e.org)}</h3>
        <span class="job__dates">${esc(e.dates)}</span>
      </div>
      <p class="job__role">${esc(e.role)}</p>
      <p class="job__line">${e.context || String(e.bullets[0]).replace(/<[^>]+>/g, '')}</p>
      <details class="job__more"><summary>${e.bullets.length} results \u25BE</summary>
        <ul>${e.bullets.slice(0, 4).map(b => `<li>${b}</li>`).join('')}</ul></details>
      <div class="chips">${e.tags.slice(0, 6).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      ${e.links ? `<div class="chips">${e.links.map(([u, l]) => `<a class="lnk" href="${A}/${u}">${esc(l)}</a>`).join('')}</div>` : ''}
    </div>
  </article>`;
}

const MENU = ['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'];
const PANE_LINKS = [
  ['resume-pdf.png', 'View Resume.pdf'], ['my-documents.png', 'Download Resume'],
  ['sep'], ['publish-web.png', 'GitHub'], ['address-book.png', 'LinkedIn'],
  ['sep'], ['email.png', 'Contact Me'],
];
const PANE_OTHER = [
  ['slideshow.png', 'Gradient Descent.exe'], ['my-computer.png', 'About Me'],
  ['my-documents.png', 'My Documents'], ['paint.png', 'Paint'],
];

const paneList = items => items.map(i => i[0] === 'sep'
  ? '<div class="pane__sep"></div>'
  : `<button class="pane__link"><img src="${A}/assets/icons/${i[0]}" alt="" />${i[1]}</button>`).join('');

/**
 * Frame in the chosen flavour. `opts.flavour` = 'classic' | 'showtime' | 'dialog'.
 * `opts.paneExtra` injects flavour-specific content into the task pane.
 */
export function frame(opts) {
  const pane = opts.pane ?? `
    <div class="pane__section"><button class="pane__head">Quick Links</button>
      <div class="pane__list">${paneList(PANE_LINKS)}</div></div>
    <div class="pane__sep"></div>
    <div class="pane__section"><button class="pane__head">Other Places</button>
      <div class="pane__list">${paneList(PANE_OTHER)}</div></div>
    ${opts.paneExtra ?? ''}`;

  return `
<div class="stage">
  <div class="mockwin" data-flavour="${opts.flavour ?? 'classic'}">
    <header class="tb">
      <span class="tb__title"><img src="${A}/assets/icons/my-computer.png" alt="" />C:\\Kien Pham</span>
      <span class="tb__btns">
        <button class="tb__btn" aria-label="Minimize">&#8211;</button>
        <button class="tb__btn" aria-label="Maximize">&#9633;</button>
        <button class="tb__btn tb__btn--close" aria-label="Close">&#10005;</button>
      </span>
    </header>
    <div class="menubar">${MENU.map(m => `<span>${m}</span>`).join('')}</div>
    <div class="addrbar">
      <button class="addrbar__back">&#9664; Back</button>
      <span class="addrbar__field"><img src="${A}/assets/icons/local-disk.png" alt="" />C:\\Kien Pham</span>
      <span class="addrbar__spacer"></span>
      ${opts.addrExtra ?? ''}
    </div>
    <div class="hubbody">
      <aside class="pane">${pane}</aside>
      <div class="content">${opts.inner}</div>
    </div>
    <div class="statusbar">
      <span>${opts.status ?? `${projects.length} projects, ${experience.length} positions`}</span>
      <span>Made with HTML, CSS &amp; JavaScript</span>
    </div>
  </div>
</div>
<div class="taskbar">
  <span class="taskbar__start"><img src="${A}/assets/icons/windows-95.png" alt="" />Start</span>
  <span class="taskbar__item">C:\\Kien Pham</span>
  <span class="taskbar__clock">10:38 PM</span>
</div>`;
}

export function mount(variant, inner, opts = {}) {
  const bar = `<div class="bar">MOCKUP <b>${variant}</b> &nbsp;|&nbsp;
    <a href="index.html">overview</a> &nbsp;
    <a href="win95-a-rainbow.html" ${variant.startsWith('95A') ? 'aria-current' : ''}>95 A \u00b7 Gray + Rainbow</a> &nbsp;
    <a href="win95-b-3d.html" ${variant.startsWith('95B') ? 'aria-current' : ''}>95 B \u00b7 3D Showtime</a> &nbsp;
    <a href="win95-c-dialog.html" ${variant.startsWith('95C') ? 'aria-current' : ''}>95 C \u00b7 Tabbed dialog</a> &nbsp;|&nbsp;
    <a href="variant-a-tiles.html">XP A</a> <a href="variant-b-carousel.html">XP B</a> <a href="variant-c-split.html">XP C</a></div>`;
  document.body.insertAdjacentHTML('afterbegin', bar + frame({ inner, ...opts }));
  document.querySelectorAll('.vidbox video').forEach(v => {
    const box = v.closest('.vidbox');
    box.addEventListener('mouseenter', () => v.play().catch(() => {}));
    box.addEventListener('mouseleave', () => v.pause());
  });
}

/**
 * CSS "3D objects" extrusion (the Plus! Eye Candy effect) without an image:
 * returns a text-shadow stack for `depth` px of hard extrusion.
 */
export function extrude(depth = 8, face = '#C0C0C0', side = '#000080') {
  const layers = [];
  for (let i = 1; i <= depth; i++) layers.push(`${i}px ${i}px 0 ${side}`);
  layers.push(`${depth + 2}px ${depth + 3}px 0 rgba(0,0,0,.45)`);
  return { color: face, textShadow: layers.join(','), depth };
}
export const extrudeCss = (depth = 9, side = '#000080') => {
  const layers = [];
  for (let i = 1; i <= depth; i++) layers.push(`${i}px ${i}px 0 ${side}`);
  layers.push(`${depth + 2}px ${depth + 3}px 6px rgba(0,0,0,.5)`);
  return layers.join(',');
};

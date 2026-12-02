// Mockup harness: real portfolio data + the shared XP chrome, so every variant
// shows real content. Open mockups/<variant>.html in a browser (file:// is fine).

import { PORTFOLIO_EXPERIENCE } from '../js/data/experience.js';
import { SKILL_GROUPS } from '../js/data/skills.js';
import { PORTFOLIO_PROJECTS } from '../js/data/projects.js';

export const A = '..'; // asset root relative to mockups/
export const projects = PORTFOLIO_PROJECTS.filter(p => p.title !== 'Hire Me');
export const experience = PORTFOLIO_EXPERIENCE;
export const skillGroups = SKILL_GROUPS;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export { esc };

/** Video element for a project; YouTube-only projects fall back to a still card. */
export function vid(p, cls = '', attrs = '') {
  if (p.mediaSrc && p.mediaType === 'Video') {
    return `<span class="vidbox ${cls}"><video src="${A}/${p.mediaSrc.replace(/^assets\//, 'assets/')}" muted loop playsinline preload="metadata" ${attrs}></video>`
      + `<span class="vidbox__tag">DEMO</span><span class="vidbox__play">&#9654;</span></span>`;
  }
  // YouTube embed in the real app; mockups use a labelled stand-in so they work offline
  return `<span class="vidbox ${cls}" style="background:linear-gradient(140deg,#12224a,#2b5ea8 60%,#0d1b3a);display:grid;place-items:center">`
    + `<span style="color:#cfe0ff;font-size:.75rem;text-align:center;padding:1rem">${esc(p.mediaText || p.title)}<br><span style="opacity:.65">(YouTube demo in the real app)</span></span>`
    + `<span class="vidbox__tag">DEMO</span><span class="vidbox__play">&#9654;</span></span>`;
}

export function medal(p) {
  return p.award ? `<span class="medal">${esc(p.award)}</span>` : '';
}

/** Compact experience row: one-line hook + expandable bullets. */
export function jobCard(e, maxBullets = 2) {
  const hook = e.context || stripTags(e.bullets[0]);
  return `<article class="xp-job">
    <img class="ico" src="${A}/${e.icon.replace(/^\.\.\//, '')}" alt="" />
    <div style="min-width:0">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 .75rem;align-items:baseline">
        <h3 class="xp-job__org">${esc(e.org)}</h3>
        <span class="xp-job__dates">${esc(e.dates)}</span>
      </div>
      <p class="xp-job__role">${esc(e.role)}</p>
      <p class="xp-job__line">${hook}</p>
      <details class="xp-job__more"><summary>${e.bullets.length} bullets \u25BE</summary>
        <ul>${e.bullets.slice(0, maxBullets === -1 ? 99 : maxBullets * 3).map(b => `<li>${b}</li>`).join('')}</ul>
      </details>
      <div class="chips">${e.tags.slice(0, 6).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
    </div>
  </article>`;
}

function stripTags(html) { return String(html).replace(/<[^>]+>/g, ''); }

export function skillRow() {
  return skillGroups.map(g => `<div class="sk-group">
      <span class="sk-name">${g.name}</span>
      <div class="chips">${g.skills.map(([label, icon]) =>
        `<span class="chip sk">${icon ? `<img src="${A}/assets/icons/${icon}.svg" alt="" />` : ''}${esc(label)}</span>`).join('')}</div>
    </div>`).join('');
}

const MENU = ['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'];

const PANE = `
  <div class="pane__section">
    <button class="pane__head">Quick Links</button>
    <div class="pane__list">
      <button class="pane__link"><img src="${A}/assets/icons/resume-pdf.png" alt="" />View Resume.pdf</button>
      <button class="pane__link"><img src="${A}/assets/icons/my-documents.png" alt="" />Download Resume</button>
      <div class="pane__sep"></div>
      <button class="pane__link"><img src="${A}/assets/icons/publish-web.png" alt="" />GitHub</button>
      <button class="pane__link"><img src="${A}/assets/icons/address-book.png" alt="" />LinkedIn</button>
      <div class="pane__sep"></div>
      <button class="pane__link"><img src="${A}/assets/icons/email.png" alt="" />Contact Me</button>
    </div>
  </div>
  <div class="pane__section">
    <button class="pane__head">Other Places</button>
    <div class="pane__list">
      <button class="pane__link"><img src="${A}/assets/icons/slideshow.png" alt="" />Gradient Descent.exe</button>
      <button class="pane__link"><img src="${A}/assets/icons/my-computer.png" alt="" />About Me</button>
      <button class="pane__link"><img src="${A}/assets/icons/my-documents.png" alt="" />My Documents</button>
      <button class="pane__link"><img src="${A}/assets/icons/paint.png" alt="" />Paint</button>
    </div>
  </div>`;

/**
 * Full window frame. `opts.inner` is the content-area markup,
 * `opts.pane` replaces the left task pane, `opts.status` the status text.
 */
export function frame(opts) {
  return `
<div class="stage">
  <div class="mockwin">
    <header class="tb">
      <span class="tb__title"><img src="${A}/assets/icons/my-computer.png" alt="" />C:\\Kien_Pham</span>
      <span class="tb__btns">
        <button class="tb__btn" aria-label="Minimize">&#8211;</button>
        <button class="tb__btn" aria-label="Maximize">&#9633;</button>
        <button class="tb__btn tb__btn--close" aria-label="Close">&#10005;</button>
      </span>
    </header>
    <div class="menubar">${MENU.map(m => `<span>${m}</span>`).join('')}</div>
    <div class="addrbar">
      <button class="addrbar__back">Back</button>
      <span class="addrbar__fwd">&#10148;</span>
      <span class="addrbar__field"><img src="${A}/assets/icons/local-disk.png" alt="" />C:\\Kien_Pham</span>
      <span class="addrbar__go">Go</span>
    </div>
    <div class="hubbody">
      <aside class="pane">${opts.pane ?? PANE}</aside>
      <div class="content">${opts.inner}</div>
    </div>
    <div class="statusbar">
      <span>${opts.status ?? '2 positions, 4 projects \u00b7 Click a project for details and demo video'}</span>
      <span class="statusbar__seg">Made with HTML, CSS &amp; JavaScript</span>
    </div>
  </div>
</div>
<div class="taskbar">
  <span class="taskbar__start">Kien</span>
  <span class="taskbar__item">C:\\Kien_Pham</span>
  <span class="taskbar__clock">10:38 PM PST</span>
</div>`;
}

export function mount(variant, inner, opts = {}) {
  const bar = `<div class="bar">MOCKUP <b>${variant}</b> &nbsp;|&nbsp;
    <a href="index.html">overview</a> &nbsp;
    <a href="variant-a-tiles.html" ${variant.startsWith('A') ? 'aria-current' : ''}>A \u00b7 Tiles</a> &nbsp;
    <a href="variant-b-carousel.html" ${variant.startsWith('B') ? 'aria-current' : ''}>B \u00b7 Carousel</a> &nbsp;
    <a href="variant-c-split.html" ${variant.startsWith('C') ? 'aria-current' : ''}>C \u00b7 Split pane</a></div>`;
  document.body.insertAdjacentHTML('afterbegin', bar + frame({ inner, ...opts }));
  document.querySelectorAll('.vidbox video').forEach(v => {
    const box = v.closest('.vidbox');
    box.addEventListener('mouseenter', () => v.play().catch(() => {}));
    box.addEventListener('mouseleave', () => v.pause());
  });
}

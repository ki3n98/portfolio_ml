// Terminal as a working DOS-style terminal (renamed from C:\Kien_Pham).
// The scrollback IS the landing page; the prompt at the bottom drives it.
// Ported from mockups/terminal-hub.js.

import { PORTFOLIO_PROJECTS } from '../../data/projects.js';
import { PORTFOLIO_EXPERIENCE } from '../../data/experience.js';
import { SKILL_GROUPS } from '../../data/skills.js';
import { PROJECT_DETAILS } from '../../data/project-details.js';
import { RESUME_PDF, GITHUB, LINKEDIN } from './shared.js';
import { escapeHtml } from '../../utils.js';
import { textAny, scrambleBanner, type, FONT_NAMES, prefersReducedMotion } from '../../lib/ascii.js';
import { mountTrssDemo, stopTrssDemo } from './trss-demo.js';

const ROOT_PATH = 'Terminal';
const DIRS = ['projects', 'experience', 'skills'];
const projects = PORTFOLIO_PROJECTS.filter(p => p.includeInOverview !== false);
const experience = PORTFOLIO_EXPERIENCE;
const skillGroups = SKILL_GROUPS;

const isWin = p => /best|award/i.test(p.award || '');
const pad = (s, n) => String(s).padEnd(n);
const visLen = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').length;
const padVis = (s, n) => s + ' '.repeat(Math.max(0, n - visLen(s)));
const awardCount = projects.filter(isWin).length + 1;
const skillCount = skillGroups.reduce((n, g) => n + g.skills.length, 0);

const state = { hist: [], hi: -1, bannerFont: 'ANSI Shadow', detailFont: 'Standard', cwd: '', fontSize: 14 };

// ---- font size control (session-only; the site keeps zero storage writes) ----
const SIZE_MIN = 12, SIZE_MAX = 20;
const cwdPath = () => ROOT_PATH + (state.cwd ? '\\' + state.cwd[0].toUpperCase() + state.cwd.slice(1) : '');
const ps1 = () => cwdPath() + '>';

const $ = s => document.querySelector(s);
const screen = $('#term-screen');
const crt = $('#term-crt');
const input = $('#term-cmd');
const win = $('#window-portfolio');
const counts = $('#term-counts');
const rot = $('#term-rot');
const sizeVal = $('#term-sizeval');
const sizeUp = $('#term-size-up');
const sizeDown = $('#term-size-down');

// ---------- print helpers -------------------------------------------------
function reveal(el) {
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
function indentBlock(text, n = 2) {
  const pad = ' '.repeat(n);
  return text.split('\n').map(l => (l ? pad + l : l)).join('\n');
}
function line(html = '', cls = '') {
  const d = document.createElement('div');
  d.className = 'ln ' + cls;
  d.innerHTML = html;
  screen.appendChild(d);
  const el = scroll();
  reveal(d);
  return el;
}
function pre(text, cls = '') {
  const p = document.createElement('pre');
  p.className = 'ln ' + cls;
  p.textContent = text;
  screen.appendChild(p);
  if (cls !== 'banner') reveal(p);
  return scroll();
}
function scroll() {
  screen.scrollTop = screen.scrollHeight;
  return screen.lastElementChild;
}
const gap = (px = 8) => { const d = line('&nbsp;'); d.style.height = px + 'px'; };
const echo = cmd => line(`<span class="cmd"><span class="ps1">${escapeHtml(ps1())}</span> ${escapeHtml(cmd)}</span>`);
const rule = () => line('<span class="faint">' + '─'.repeat(70) + '</span>');
const dim = s => `<span class="dim">${s}</span>`;
const hi = s => `<span class="hi">${s}</span>`;
const link = (url, label) => `<a class="ext" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
const cmdLink = cmd => `<span class="cmdlink" data-cmd="${escapeHtml(cmd)}">${escapeHtml(cmd)}</span>`;

// ---------- content blocks ------------------------------------------------
function bioBlock() {
  line([
    '  M.S. Computer Science, Georgia Tech',
    '  B.S. Computer Science, CSULB (Dec 2026)',
  ].join('\n'));
  line(`  I build machine-learning systems ${dim('— from data to deployment.')}`);
  gap(4);
  line(`  ${hi(awardCount + ' awards')} · ${hi('1 published paper')} (CSU CS Conference 2026) · ${projects.length} projects · ${experience.length} positions`);
}

function projectList() {
  projects.forEach((p, i) => {
    const n = i + 1;
    const d = document.createElement('div');
    d.className = 'ln item';
    d.innerHTML = `
      <div class="item__head"><span class="item__n">[${n}]</span><span class="item__title" data-cmd="proj ${n}">${escapeHtml(p.title)}</span>${p.award ? ` <span class="chip--win"><span class="star">★</span> ${escapeHtml(p.award)}</span>` : ''}<span class="item__role">${escapeHtml(p.role || '')}</span></div>
      <p class="item__body">${escapeHtml(p.desc)}</p>
      <div class="item__meta"><span class="chips">${(p.tags || []).slice(0, 6).map(t => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</span><span class="item__links">${linkBtns(p)}</span></div>`;
    screen.appendChild(d);
    reveal(d);
  });
  scroll();
}
function linkBtns(p) {
  const ls = [[p.link, p.ctaLabel || 'Project'], [p.secondaryLink, p.secondaryLabel], [p.tertiaryLink, p.tertiaryLabel]]
    .filter(([u]) => u);
  return ls.map(([u, l]) => link(u, (l || 'link').replace(/\s*→$/, ''))).join('  ');
}
function expList({ full = false } = {}) {
  experience.forEach((e, i) => {
    const d = document.createElement('div');
    d.className = 'ln item';
    const shown = full ? e.bullets : e.bullets.slice(0, 4);
    d.innerHTML = `
      <div class="item__head"><span class="item__n">[${i + 1}]</span><span class="item__title" data-cmd="exp ${i + 1}">${escapeHtml(e.org)}</span><span class="item__dates">${escapeHtml(e.dates)}</span></div>
      <p class="item__sub">${escapeHtml(e.role)}</p>
      ${e.context ? `<p class="item__ctx">${escapeHtml(e.context)}</p>` : ''}
      <ul class="bul">${shown.map(b => `<li>${b}</li>`).join('')}</ul>
      ${!full && e.bullets.length > 4 ? `<p class="item__ctx">${dim(`… ${e.bullets.length - 4} more — click the heading or type`)} ${cmdLink('exp ' + (i + 1))}</p>` : ''}
      ${e.links ? `<div class="item__meta"><span class="item__links">${e.links.map(([u, l]) => link(u, l)).join('  ')}</span></div>` : ''}`;
    screen.appendChild(d);
    reveal(d);
  });
  scroll();
}
function skillList() {
  skillGroups.forEach(g => {
    line(`  ${hi(escapeHtml(g.name))}`);
    const cells = g.skills.map(([l]) => '  ' + l);
    for (let i = 0; i < cells.length; i += 3) {
      line('  ' + [0, 1, 2].map(k => `<span class="skcell${k === 2 ? ' skcell--last' : ''}">${escapeHtml(cells[i + k] || '')}</span>`).join(''));
    }
  });
}

// ---------- commands ------------------------------------------------------
const CMDS = {};

CMDS.help = () => {
  [
    ['exp [n]', 'experience; n prints every bullet'],
    ['proj [n|name]', 'full cards; n|name opens the detail page'],
    ['resume', 'open the PDF'],
    ['contact', 'email · GitHub · LinkedIn'],
    ['cd &lt;dir&gt;', 'change directory — projects · experience · skills'],
    ['ls · ls &lt;dir&gt; · dir', 'list what is here'],
    ['whoami', 'the short version of me'],
    ['skills', 'tools, grouped'],
    ['awards · paper', 'what it won · the published paper'],
    ['fonts · font &lt;n|name&gt;', 're-render the ASCII banner in another font'],
    ['color amber|green|white', 'swap the phosphor'],
    ['size [n|+|-]', 'change the terminal font size'],
    ['clear · history · ver', 'housekeeping'],
  ].forEach(([c, d]) => line(`  ${padVis(c, 28)}${dim(escapeHtml(d))}`));
};

function rootTable() {
  line(' Volume in drive C is TERMINAL');
  line(` Directory of ${escapeHtml(cwdPath())}`);
  gap(2);
  line(`<table class="dir"><tbody>
    <tr><td class="nm">&lt;DIR&gt;</td><td class="nm">Projects</td><td class="sz">${projects.length} items</td><td class="go">${cmdLink('cd projects')}</td></tr>
    <tr><td class="nm">&lt;DIR&gt;</td><td class="nm">Experience</td><td class="sz">${experience.length} positions</td><td class="go">${cmdLink('cd experience')}</td></tr>
    <tr><td class="nm">&lt;DIR&gt;</td><td class="nm">Skills</td><td class="sz">${skillCount} tools</td><td class="go">${cmdLink('cd skills')}</td></tr>
    <tr><td class="nm"></td><td class="nm">resume.pdf</td><td class="sz">142,006 bytes</td><td class="go">${cmdLink('resume')}</td></tr>
  </tbody></table>`);
  gap(2);
  line(`  ${cmdLink('awards')} ${dim('— every award and where it came from')}`);
  line(`  ${cmdLink('paper')} ${dim('— the distracted-driving paper + benchmark numbers')}`);
}

function dirListing(dir) {
  if (dir === 'projects') {
    projects.forEach((p, i) => {
      const n = i + 1;
      const label = p.award || p.role || '';
      const d = document.createElement('div');
      d.className = 'ln item-lite';
      d.dataset.cmd = `proj ${n}`;
      d.innerHTML = `  <span class="item-lite__n">[${n}]</span> <span class="item-lite__title">${escapeHtml(p.title)}</span> <span class="dim">— ${escapeHtml(label)}</span>`;
      screen.appendChild(d);
      reveal(d);
    });
  } else if (dir === 'experience') {
    experience.forEach((e, i) => {
      const d = document.createElement('div');
      d.className = 'ln item-lite';
      d.dataset.cmd = `exp ${i + 1}`;
      d.innerHTML = `  <span class="item-lite__n">[${i + 1}]</span> <span class="item-lite__title">${escapeHtml(e.org)}</span> <span class="dim">— ${escapeHtml(e.dates)}</span>`;
      screen.appendChild(d);
      reveal(d);
    });
  } else {
    skillGroups.forEach(g => {
      line(`  ${hi(escapeHtml(g.name))} <span class="dim">— ${g.skills.length} tools</span>`);
    });
  }
  scroll();
}

CMDS.ls = arg => {
  const a = (arg || '').toLowerCase().replace(/\/+$/, '').trim();
  if (!a) {
    if (state.cwd) return dirListing(state.cwd);
    return rootTable();
  }
  if (DIRS.includes(a)) return dirListing(a);
  line(`  Invalid directory: ${escapeHtml(arg)}`, 'err');
};
CMDS.dir = arg => CMDS.ls(arg);

function syncPrompt() {
  const bar = $('#term-ps1');
  if (bar) bar.textContent = ps1();
}

CMDS.cd = arg => {
  const a = (arg || '').toLowerCase().replace(/\/+$/, '').trim();
  if (!a) { state.cwd = ''; syncPrompt(); return; }
  if (a === '..') { state.cwd = ''; syncPrompt(); return; }
  if (DIRS.includes(a)) { state.cwd = a; syncPrompt(); return; }
  line(`  Invalid directory: ${escapeHtml(arg)}`, 'err');
};

CMDS.whoami = async () => {
  const art = await textAny('KIEN PHAM', state.bannerFont);
  scrambleBanner(pre(art, 'banner'), art);
  line(`  ${dim('Data Scientist · NLP + computer vision · Southern California')}`);
  gap(4);
  bioBlock();
};

async function openProject(arg) {
  const n = resolveProject(arg);
  if (n < 0) return line(`  File not found: ${escapeHtml(arg || '')}`, 'err');
  const p = projects[n];
  gap(2);
  line(`  ${hi(escapeHtml(p.title.toUpperCase()))}${p.award ? `  <span class="star">★</span> ${hi(escapeHtml(p.award))}` : ''}`);
  if (p.role) line(`  ${dim(escapeHtml(p.role))}`);
  rule();
  pre(indentBlock(await textAny(p.title, state.detailFont)), 'banner');
  gap(4);
  pre(indentBlock(p.desc));
  if (p.hubImage) {
    const name = p.hubImage.split('/').pop().toUpperCase();
    const box = document.createElement('div');
    box.className = 'ln media';
    box.innerHTML = `<div class="media__titlebar"><span>C:\\PROJECTS\\${escapeHtml(name)}</span><span class="media__dot"></span></div><img class="media__img" src="${escapeHtml(p.hubImage)}" alt="${escapeHtml(p.title)}" /><div class="media__bar"><span>▲ ${escapeHtml(p.title.toUpperCase())}</span><span>IMG</span></div>`;
    screen.appendChild(box);
    reveal(box);
    scroll();
  }
  const d = PROJECT_DETAILS[p.title];
  if (d) {
    const sect = (title, rows) => {
      if (!rows || !rows.length) return;
      gap(2);
      line(`  ${hi('── ' + title + ' ')}<span class="faint">${'─'.repeat(26)}</span>`, 'sect-head');
      rows.forEach(r => line(Array.isArray(r)
        ? `<span class="acc">${escapeHtml(r[0])}</span><span class="dash"> — </span><span class="body">${escapeHtml(r[1])}</span>`
        : `<span class="bullet">·</span><span class="body">${escapeHtml(r)}</span>`,
        'sect-row'));
    };
    sect('ARCHITECTURE', d.architecture);
    sect('WHAT I BUILT', d.built);
    sect('DESIGN DECISIONS', d.why);
    sect('LESSONS LEARNED', d.lessons);
  }
  gap(2);
  line(`  ${linkBtns(p) || dim('no links')}`);
  gap(6);
}

CMDS.proj = async arg => {
  if (!arg) return projectList();
  return openProject(arg);
};
CMDS.open = arg => openProject(arg);
CMDS.cat = arg => (/resume|pdf/i.test(arg || '') ? CMDS.resume() : CMDS.proj(arg));
CMDS.resume = () => line(`  Opening resume.pdf …  ${link(RESUME_PDF, 'Kien_Pham_resume.pdf')}`);
CMDS.contact = () => {
  line(`  email     ${link('mailto:kienp98@gmail.com', 'kienp98@gmail.com')}`);
  line(`  github    ${link(GITHUB, 'github.com/ki3n98')}`);
  line(`  linkedin  ${link(LINKEDIN, 'linkedin.com/in/kien-t-pham')}`);
};
CMDS.awards = () => {
  projects.filter(isWin).forEach(p => line(`  <span class="star">★</span> ${escapeHtml(p.award)} — ${escapeHtml(p.title)}`));
  line('  <span class="star">★</span> AIS Datathon 2026');
  line('  <span class="star">★</span> Senior Design — department showcase');
};
CMDS.paper = () => {
  line('  Vision-Based Distracted Driving Detection ' + dim('· with Dr. Amir Ghasemkhani'));
  line(`  ${dim('6th Annual Computer Science Conference for CSU Undergraduates — Feb 2026')}`);
  gap(2);
  line(`  YOLOv11 mAP@.50:.95 = 0.604 at ${hi('86.1 FPS')} on an RTX 3080, ~half the parameters.`);
  line('  Faster R-CNN scored lowest (0.443 mAP) and ran ' + hi('16× slower') + ' — so the usual');
  line(`  ${dim('two-stage-is-better assumption needed benchmarking on this data.')}`);
  gap(2);
  line(`  ${link('assets/resume/Distracted_Driving_Detection___Kien-2.pdf', 'Read the paper (PDF)')}`);
};
function printExpDetails(e) {
  gap(2);
  line(`  ${hi(escapeHtml(e.org))}  ${dim(escapeHtml(e.dates))}`);
  line(`  ${dim(escapeHtml(e.role))}`);
  if (e.context) pre(indentBlock(e.context));
  gap(2);
  line(`<ul class="bul">${e.bullets.map(b => `<li>${b}</li>`).join('')}</ul>`);
  if (e.links) { gap(2); line('   ' + e.links.map(([u, l]) => link(u, l)).join('  ')); }
  gap(6);
}

function playTrssDemo(e) {
  stopTrssDemo();
  screen.innerHTML = ''; // clear everything
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  mountTrssDemo(screen, { onDone: () => {
    printExpDetails(e);
    // reveal the info below the demo: bring its top to the viewport edge
    const demo = screen.querySelector('.trss-demo');
    if (!demo) return;
    const top = Math.min(demo.offsetHeight, screen.scrollHeight - screen.clientHeight);
    if (reduced) screen.scrollTop = top;
    else screen.scrollTo({ top, behavior: 'smooth' });
  } });
  if (!reduced) screen.scrollTop = 0;
}

CMDS.exp = arg => {
  if (!arg) return expList();
  const e = experience[Number(arg) - 1];
  if (!e) return line('  File not found.', 'err');
  if (e.entry === 'trss') return playTrssDemo(e);
  stopTrssDemo(); // drop a stale demo instead of leaving it playing
  return printExpDetails(e);
};
CMDS.skills = () => skillList();

CMDS.fonts = () => {
  line(`  banner ${hi(escapeHtml(state.bannerFont))} · detail ${hi(escapeHtml(state.detailFont))} — ${dim('type: font <number|name>')}`);
  gap(2);
  for (let i = 0; i < FONT_NAMES.length; i += 3) {
    line('  ' + [0, 1, 2].map(k => {
      const f = FONT_NAMES[i + k];
      return f ? `<span class="cmdlink" data-cmd="font ${escapeHtml(f)}">${pad(`[${i + k + 1}] ${f}`, 22)}</span>` : '';
    }).join(''));
  }
};
CMDS.font = async arg => {
  const n = Number(arg);
  const name = arg && !Number.isNaN(n) ? FONT_NAMES[n - 1] : arg;
  if (!name) return line('  Usage: font <number|name>', 'err');
  const art = await textAny('KIEN PHAM', name);
  scrambleBanner(pre(art, 'banner'), art);
  state.bannerFont = name;
  line(`  banner → ${hi(escapeHtml(name))}`);
};

CMDS.color = arg => {
  const c = ['amber', 'green', 'white'].find(x => x.startsWith((arg || '').slice(0, 3).toLowerCase()));
  if (!c) return line('  Usage: color amber|green|white', 'err');
  win.dataset.ph = c;
  line(`  F6 color → ${hi(c)}`);
};
CMDS.size = arg => {
  const spec = (arg || '').trim().toLowerCase();
  if (!spec) return line(`  font size: ${hi(state.fontSize + 'px')} — usage: ${dim('size <n>|+|-')}`);
  const bump = spec.match(/^([+-])(\d+)?$/);
  if (bump) {
    const delta = Number(bump[2] || 1) * (bump[1] === '+' ? 1 : -1);
    const n = state.fontSize + delta;
    if (n < SIZE_MIN || n > SIZE_MAX) return line(`  font size is limited to ${SIZE_MIN}–${SIZE_MAX}px`, 'err');
    applyFontSize(n);
    return line(`  font size → ${hi(n + 'px')}`);
  }
  if (/^\d{1,2}$/.test(spec)) {
    const n = Number(spec);
    if (n < SIZE_MIN || n > SIZE_MAX) return line(`  font size is limited to ${SIZE_MIN}–${SIZE_MAX}px`, 'err');
    applyFontSize(n);
    return line(`  font size → ${hi(n + 'px')}`);
  }
  return line(`  Usage: size <n>|+|-`, 'err');
};

CMDS.clear = () => { stopTrssDemo(); screen.innerHTML = ''; line(dim('Screen cleared. Type ' + cmdLink('help') + ' to start over.')); };
CMDS.cls = () => CMDS.clear();
CMDS.history = () => state.hist.forEach((c, i) => line(`  ${pad(i + 1, 2)}  ${escapeHtml(c)}`));
CMDS.ver = () => line(`  TERMINAL DOS [Version 1.0.2026] — portfolio build`);
CMDS.date = () => line('  ' + new Date().toLocaleString());
CMDS.exit = () => line(`  ${dim('There is no exit. There is only the résumé.')}`);
CMDS.sudo = () => line(`  ${hi('Hiring you is already sudo-approved.')}`);
CMDS.hire = () => { line(`  ${hi('✔ Available full-time January 2027.')}`); CMDS.contact(); };

const ALIASES = { '?': 'help', w: 'whoami', e: 'exp', experience: 'exp', project: 'proj', projects: 'proj', skills: 'skills' };

function resolveProject(arg) {
  if (!arg) return -1;
  const n = Number(arg) - 1;
  if (!Number.isNaN(n) && projects[n]) return n;
  const q = arg.toLowerCase().replace(/[\\/:*?"<>|]/g, '').trim();
  return projects.findIndex(p => p.title.toLowerCase().startsWith(q));
}

function applyFontSize(n) {
  const v = Math.max(SIZE_MIN, Math.min(SIZE_MAX, n));
  state.fontSize = v;
  win.querySelector('.term').style.fontSize = v + 'px';
  if (sizeVal) sizeVal.textContent = v + 'px';
}

// ---------- dispatcher ----------------------------------------------------
async function run(raw) {
  const s = raw.trim();
  if (!s) return echo('');
  echo(s);
  state.hist.push(s);
  state.hi = state.hist.length;
  const cmd = s.split(/\s+/)[0];
  let key = cmd.toLowerCase();
  let arg = s.slice(cmd.length).trim();
  if (ALIASES[key]) {
    const parts = ALIASES[key].split(' ');
    key = parts.shift();
    arg = [...parts, arg].filter(Boolean).join(' ');
  }
  const fn = CMDS[key];
  if (!fn) {
    line(`  '${escapeHtml(cmd)}' is not recognized as an internal or external command,`, 'err');
    line(`  operable program or batch file.  ${dim('Type')} ${cmdLink('help')}`, 'err');
    gap(2);
    return;
  }
  await fn(arg);
  scroll();
}

// ---------- input ---------------------------------------------------------
const VERBS = [...new Set([...Object.keys(CMDS), ...Object.keys(ALIASES)])].sort();
function complete(val) {
  const parts = val.split(/\s+/);
  const head = parts[0].toLowerCase();
  const sub = parts.slice(1).join(' ');
  if (/^(proj|project|projects|open|cat)$/.test(head)) return match(projects.map(p => p.title), sub, v => parts[0] + ' ' + v);
  if (head === 'cd' || head === 'ls' || head === 'dir') return match(['projects', 'experience', 'skills', '..'], sub, v => head + ' ' + v);
  if (head === 'font') return match(FONT_NAMES, sub, v => 'font ' + v);
  if (head === 'color') return match(['amber', 'green', 'white'], sub, v => 'color ' + v);
  return match(VERBS, parts[0], v => v);
}
function match(list, frag, build) {
  const hits = list.filter(w => w.toLowerCase().startsWith(frag.toLowerCase()));
  if (hits.length === 1) return build(hits[0]);
  if (hits.length > 1) {
    const p = hits.reduce((a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(0, i); });
    return build(p);
  }
  return build(frag);
}

function onInputKeydown(e) {
  if (e.key === 'Enter') { e.preventDefault(); const v = input.value; input.value = ''; run(v); }
  else if (e.key === 'Tab') { e.preventDefault(); input.value = complete(input.value); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (state.hi > 0) input.value = state.hist[--state.hi] || ''; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); state.hi = Math.min(state.hi + 1, state.hist.length); input.value = state.hist[state.hi] || ''; }
  else if (e.key.toLowerCase() === 'l' && e.ctrlKey) { e.preventDefault(); CMDS.clear(); }
}
function onScreenClick(e) {
  const c = e.target.closest('[data-cmd]');
  if (!c) return;
  e.preventDefault();
  run(c.dataset.cmd);
}
function onKeybarClick(e) {
  const key = e.currentTarget?.dataset.key;
  if (key === 'color') onPhSpinClick();
  else if (key) run(key);
  input.focus();
}
function onDocKeydown(e) {
  const map = { F1: 'help', F2: 'resume', F3: 'proj', F4: 'contact', F5: 'clear' };
  if (e.key === 'F6') { e.preventDefault(); onPhSpinClick(); input.focus(); }
  else if (e.key in map) { e.preventDefault(); run(map[e.key]); input.focus(); }
}
function onPhSpinClick() {
  const order = ['amber', 'green', 'white'];
  CMDS.color(order[(order.indexOf(win.dataset.ph) + 1) % 3]);
}
function onFocus() { crt.classList.add('focused'); }
function onBlur() { crt.classList.remove('focused'); }

// ---------- boot ----------------------------------------------------------
const TAGLINES = [
  'embedding → classifier at Thomson Reuters Special Services',
  '86 text models benchmarked · recall 0.620 → 0.795',
  'YOLOv11 at 86.1 FPS for in-cabin driver distraction',
  `${awardCount}-time Best Project / Best Overall winner`,
  'available full-time January 2027',
];

let alive = true;
let timers = [];

async function boot() {
  line(dim('TERMINAL DOS [Version 1.0.2026]. (c) Kien Pham. All rights reserved.'));
  gap(2);
  echo('whoami'); await CMDS.whoami();
  gap(4); echo('help'); CMDS.help();
  gap(6);
  line(`  ${dim('Type')} ${cmdLink('help')} ${dim('for commands, or click anything underlined.')}`);
  gap(12);
  screen.scrollTop = 0;

  let i = 0;
  const tick = () => type(rot, '> ' + TAGLINES[i++ % TAGLINES.length], { speed: 16 });
  tick();
  timers.push(setInterval(tick, 5200));
  counts.textContent = `${projects.length} projects · ${experience.length} positions · ${skillCount} tools`;
  crt.classList.add('focused');
  input.focus();
}

export function initPortfolioHub() {
  if (!win) { console.warn('[terminal] hub window missing'); return () => {}; }
  alive = true;
  timers.forEach(clearInterval); timers = [];

  input.addEventListener('keydown', onInputKeydown);
  screen.addEventListener('click', onScreenClick);
  document.querySelectorAll('.term__keybar [data-key]').forEach(b => b.addEventListener('click', onKeybarClick));
  document.addEventListener('keydown', onDocKeydown);
  const onSizeUp = () => applyFontSize(state.fontSize + 1);
  const onSizeDown = () => applyFontSize(state.fontSize - 1);
  sizeUp?.addEventListener('click', onSizeUp);
  sizeDown?.addEventListener('click', onSizeDown);
  applyFontSize(state.fontSize);
  input.addEventListener('focus', onFocus);
  input.addEventListener('blur', onBlur);

  syncPrompt();
  boot();

  return () => {
    alive = false;
    timers.forEach(clearInterval); timers = [];
    input.removeEventListener('keydown', onInputKeydown);
    screen.removeEventListener('click', onScreenClick);
    document.querySelectorAll('.term__keybar [data-key]').forEach(b => b.removeEventListener('click', onKeybarClick));
    document.removeEventListener('keydown', onDocKeydown);
    sizeUp?.removeEventListener('click', onSizeUp);
    sizeDown?.removeEventListener('click', onSizeDown);
    input.removeEventListener('focus', onFocus);
    input.removeEventListener('blur', onBlur);
  };
}

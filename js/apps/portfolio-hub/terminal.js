// Portfolio Hub as a working DOS-style terminal (C:\Kien_Pham).
// The scrollback IS the landing page; the prompt at the bottom drives it.
// Ported from mockups/terminal-hub.js.

import { PORTFOLIO_PROJECTS } from '../../data/projects.js';
import { PORTFOLIO_EXPERIENCE } from '../../data/experience.js';
import { SKILL_GROUPS } from '../../data/skills.js';
import { PROJECT_DETAILS } from '../../data/project-details.js';
import { RESUME_PDF, GITHUB, LINKEDIN } from './shared.js';
import { escapeHtml } from '../../utils.js';
import { textAny, scrambleBanner, type, progress, FONT_NAMES } from '../../lib/ascii.js';

const PS1 = 'C:\\Kien_Pham>';
const projects = PORTFOLIO_PROJECTS.filter(p => p.includeInOverview !== false);
const experience = PORTFOLIO_EXPERIENCE;
const skillGroups = SKILL_GROUPS;

const isWin = p => /best|award/i.test(p.award || '');
const pad = (s, n) => String(s).padEnd(n);
const awardCount = projects.filter(isWin).length + 1;
const skillCount = skillGroups.reduce((n, g) => n + g.skills.length, 0);

const state = { hist: [], hi: -1, bannerFont: 'ANSI Shadow', detailFont: 'Standard' };

const $ = s => document.querySelector(s);
const screen = $('#term-screen');
const crt = $('#term-crt');
const input = $('#term-cmd');
const win = $('#window-portfolio');
const bannerEl = $('#term-banner');
const bootline = $('#term-bootline');
const counts = $('#term-counts');
const phspin = $('#term-phspin');
const fontspin = $('#term-fontspin');
const rot = $('#term-rot');

// ---------- print helpers -------------------------------------------------
function line(html = '', cls = '') {
  const d = document.createElement('div');
  d.className = 'ln ' + cls;
  d.innerHTML = html;
  screen.appendChild(d);
  return scroll();
}
function pre(text, cls = '') {
  const p = document.createElement('pre');
  p.className = 'ln ' + cls;
  p.textContent = text;
  screen.appendChild(p);
  return scroll();
}
function scroll() {
  screen.scrollTop = screen.scrollHeight;
  return screen.lastElementChild;
}
const gap = (px = 8) => { const d = line('&nbsp;'); d.style.height = px + 'px'; };
const echo = cmd => line(`<span class="cmd"><span class="ps1">${PS1}</span> ${escapeHtml(cmd)}</span>`);
const rule = () => line('<span class="faint">' + '─'.repeat(70) + '</span>');
const dim = s => `<span class="dim">${s}</span>`;
const hi = s => `<span class="hi">${s}</span>`;
const link = (url, label) => `<a class="ext" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
const cmdLink = cmd => `<span class="cmdlink" data-cmd="${escapeHtml(cmd)}">${escapeHtml(cmd)}</span>`;

// ---------- content blocks ------------------------------------------------
function bioBlock() {
  line([
    '  Kien Pham            <span class="dim">Data Scientist · NLP + computer vision</span>',
    '  B.S. Computer Science, CSULB (Dec 2026)   ·   Available full-time Jan 2027',
    '  M.S. Computer Science (admitted, online), Georgia Tech',
  ].join('\n'));
  line(`  I build ML that ships: NLP and computer-vision models, from embedding ${hi('→')} classifier`);
  line(`  pipelines to in-cabin object detection ${dim('— with the benchmarks to defend the choice.')}`);
  gap(4);
  line(`  ${hi(awardCount + ' awards')} · ${hi('1 published paper')} (CSU CS Conference 2026) · ${projects.length} projects · ${experience.length} positions`);
}

function projectList({ brief = false } = {}) {
  projects.forEach((p, i) => {
    const n = i + 1;
    const d = document.createElement('div');
    d.className = 'ln item';
    d.innerHTML = `
      <div class="item__head"><span class="item__n">[${n}]</span><span class="item__title" data-cmd="open ${n}">${escapeHtml(p.title)}</span>${p.award ? ` <span class="chip--win"><span class="star">★</span> ${escapeHtml(p.award)}</span>` : ''}<span class="item__dates">${escapeHtml(p.role || '')}</span></div>
      <p class="item__body">${escapeHtml(brief ? p.desc.split(/\.\s/)[0] + '.' : p.desc)}</p>
      <div class="item__meta"><span class="chips">${(p.tags || []).slice(0, 6).map(t => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</span><span class="item__links">${linkBtns(p)}</span></div>`;
    screen.appendChild(d);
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
    ['dir [projects|experience|skills]', 'list what is here'],
    ['open &lt;n|name&gt; · cat &lt;name&gt;', 'open a project (numbers come from dir)'],
    ['whoami', 'the short version of me'],
    ['exp [n]', 'experience; n prints every bullet'],
    ['skills', 'tools, grouped'],
    ['awards · paper', 'what it won · the published paper'],
    ['resume', 'open the PDF'],
    ['contact', 'email · GitHub · LinkedIn'],
    ['fonts · font &lt;n|name&gt;', 're-render the ASCII banner in another font'],
    ['color amber|green|white', 'swap the phosphor'],
    ['clear · history · ver', 'housekeeping'],
  ].forEach(([c, d]) => line(`  ${pad(c, 34)}${dim(escapeHtml(d))}`));
  gap(2);
  line(`  ${dim('↑/↓ history · Tab completes · every [number] and every underlined word is clickable')}`);
};

CMDS.dir = arg => {
  const a = (arg || '').toLowerCase();
  if (/^pro/.test(a)) return projectList({ brief: true });
  if (/^exp/.test(a)) return expList();
  if (/^sk/.test(a)) return skillList();
  line(' Volume in drive C is KIENPHAM');
  line(` Directory of ${PS1.slice(0, -1)}`);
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
};
CMDS.ls = arg => CMDS.dir(arg);
CMDS.cd = arg => { CMDS.dir(arg); };

CMDS.whoami = () => bioBlock();

CMDS.open = async arg => {
  const n = resolveProject(arg);
  if (n < 0) return line(`  File not found: ${escapeHtml(arg || '')}`, 'err');
  const p = projects[n];
  gap(2);
  line(`  ${hi(escapeHtml(p.title.toUpperCase()))}${p.award ? `  <span class="star">★</span> ${hi(escapeHtml(p.award))}` : ''}`);
  if (p.role) line(`  ${dim(escapeHtml(p.role))}`);
  rule();
  pre('  ' + (await textAny(p.title, state.detailFont)), 'banner');
  gap(4);
  pre('  ' + p.desc);
  const d = PROJECT_DETAILS[p.title];
  if (d) {
    const sect = (title, rows) => {
      if (!rows || !rows.length) return;
      gap(2);
      line(`  ${hi('── ' + title + ' ')}<span class="faint">${'─'.repeat(26)}</span>`);
      rows.forEach(r => line(Array.isArray(r) ? `   <span class="acc">${escapeHtml(r[0])}</span> — ${escapeHtml(r[1])}` : `   · ${escapeHtml(r)}`));
    };
    sect('ARCHITECTURE', d.architecture);
    sect('WHAT I BUILT', d.built);
    sect('DESIGN DECISIONS', d.why);
    sect('LESSONS LEARNED', d.lessons);
  }
  gap(2);
  line(`  ${linkBtns(p) || dim('no links')}`);
  gap(6);
};
CMDS.cat = arg => (/pdf/i.test(arg) ? CMDS.resume() : CMDS.open(arg));
CMDS.resume = () => line(`  Opening resume.pdf …  ${link(RESUME_PDF, 'Kien_Pham_resume.pdf')}`);
CMDS.contact = () => {
  line(`  email     ${link('mailto:kien.t.pham@gmail.com', 'kien.t.pham@gmail.com')}`);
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
CMDS.exp = arg => {
  if (!arg) return expList();
  const e = experience[Number(arg) - 1];
  if (!e) return line('  File not found.', 'err');
  gap(2);
  line(`  ${hi(escapeHtml(e.org))}  ${dim(escapeHtml(e.dates))}`);
  line(`  ${dim(escapeHtml(e.role))}`);
  if (e.context) pre('  ' + e.context);
  gap(2);
  e.bullets.forEach(b => line('   · ' + b));
  if (e.links) { gap(2); line('   ' + e.links.map(([u, l]) => link(u, l)).join('  ')); }
  gap(6);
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
  if (bannerEl) scrambleBanner(bannerEl, art);
  state.bannerFont = name;
  fontspin.textContent = name;
  line(`  banner → ${hi(escapeHtml(name))}`);
};

CMDS.color = arg => {
  const c = ['amber', 'green', 'white'].find(x => x.startsWith((arg || '').slice(0, 3).toLowerCase()));
  if (!c) return line('  Usage: color amber|green|white', 'err');
  win.dataset.ph = c;
  phspin.innerHTML = `phosphor <b>${c}</b>`;
  line(`  phosphor → ${hi(c)}`);
};
CMDS.clear = () => { screen.innerHTML = ''; line(dim('Screen cleared. Type ' + cmdLink('help') + ' to start over.')); };
CMDS.cls = () => CMDS.clear();
CMDS.history = () => state.hist.forEach((c, i) => line(`  ${pad(i + 1, 2)}  ${escapeHtml(c)}`));
CMDS.ver = () => line(`  KIENPHAM DOS [Version 1.0.2026] — portfolio build`);
CMDS.date = () => line('  ' + new Date().toLocaleString());
CMDS.exit = () => line(`  ${dim('There is no exit. There is only the résumé.')}`);
CMDS.sudo = () => line(`  ${hi('Hiring you is already sudo-approved.')}`);
CMDS.hire = () => { line(`  ${hi('✔ Available full-time January 2027.')}`); CMDS.contact(); };

const ALIASES = { '?': 'help', w: 'whoami', e: 'exp', experience: 'exp', proj: 'open', projects: 'dir projects', skills: 'skills' };

function resolveProject(arg) {
  if (!arg) return -1;
  const n = Number(arg) - 1;
  if (!Number.isNaN(n) && projects[n]) return n;
  const q = arg.toLowerCase().replace(/[\\/:*?"<>|]/g, '').trim();
  return projects.findIndex(p => p.title.toLowerCase().startsWith(q));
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
  if (/^(open|cat|p|proj)$/.test(head)) return match(projects.map(p => p.title), sub, v => parts[0] + ' ' + v);
  if (head === 'cd') return match(['projects', 'experience', 'skills'], sub, v => 'cd ' + v);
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
  e.currentTarget && run(e.currentTarget.dataset.key);
  input.focus();
}
function onDocKeydown(e) {
  const map = { F1: 'help', F2: 'resume', F3: 'cd projects', F4: 'contact', F5: 'clear' };
  if (e.key === 'F8') { e.preventDefault(); CMDS.font(FONT_NAMES[(Math.random() * FONT_NAMES.length) | 0]); input.focus(); }
  else if (e.key in map) { e.preventDefault(); run(map[e.key]); input.focus(); }
}
function onFontSpinClick() {
  CMDS.font(FONT_NAMES[(Math.random() * FONT_NAMES.length) | 0]);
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
  scrambleBanner(bannerEl, await textAny('KIEN PHAM', state.bannerFont));
  let pct = 0;
  await new Promise(res => {
    const t = setInterval(() => {
      pct = Math.min(1, pct + 0.1 + Math.random() * 0.12);
      if (!alive) return;
      bootline.innerHTML = `${hi(progress(pct, 34))} ${String(Math.round(pct * 100)).padStart(3)}%  loading résumé`;
      if (pct >= 1) { clearInterval(t); res(); }
    }, 100);
    timers.push(t);
  });
  if (!alive) return;
  bootline.innerHTML = 'Data Scientist  ·  NLP + computer vision  ·  Southern California  ·  ' + hi('available full-time Jan 2027');
  line(dim('KIENPHAM DOS [Version 1.0.2026]. (c) Kien Pham. All rights reserved.'));
  gap(2);
  echo('whoami'); bioBlock();
  gap(4); echo('dir'); CMDS.dir();
  gap(6); echo('cd projects'); projectList();
  gap(6); echo('cd experience'); expList();
  gap(6); echo('cd skills'); skillList();
  gap(6);
  line(`  ${dim('Type')} ${cmdLink('help')} ${dim('for commands, or click anything underlined.')}`);
  gap(12);
  screen.scrollTop = 0;

  let i = 0;
  const tick = () => type(rot, '> ' + TAGLINES[i++ % TAGLINES.length], { speed: 16 });
  tick();
  timers.push(setInterval(tick, 5200));
  counts.textContent = `${projects.length} projects · ${experience.length} positions · ${skillCount} tools`;
  fontspin.textContent = state.bannerFont;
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
  fontspin.addEventListener('click', onFontSpinClick);
  phspin.addEventListener('click', onPhSpinClick);
  input.addEventListener('focus', onFocus);
  input.addEventListener('blur', onBlur);

  boot();

  return () => {
    alive = false;
    timers.forEach(clearInterval); timers = [];
    input.removeEventListener('keydown', onInputKeydown);
    screen.removeEventListener('click', onScreenClick);
    document.querySelectorAll('.term__keybar [data-key]').forEach(b => b.removeEventListener('click', onKeybarClick));
    document.removeEventListener('keydown', onDocKeydown);
    fontspin.removeEventListener('click', onFontSpinClick);
    phspin.removeEventListener('click', onPhSpinClick);
    input.removeEventListener('focus', onFocus);
    input.removeEventListener('blur', onBlur);
  };
}

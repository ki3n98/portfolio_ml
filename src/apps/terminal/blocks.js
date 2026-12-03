import { escapeHtml } from '../../shared/utils.js';
import { textAny } from '../../shared/ascii.js';
import { PROJECT_DETAILS } from '../../data/project-details.js';
import { S, projects, experience, skillGroups, awardCount, skillCount, cwdPath, resolveProject } from './state.js';
import { line, pre, block, scroll, gap, rule, dim, hi, link, cmdLink, indentBlock } from './screen.js';

export function bioBlock() {
  line([
    '  M.S. Computer Science, Georgia Tech',
    '  B.S. Computer Science, CSULB (Dec 2026)',
  ].join('\n'));
  line(`  I build machine-learning systems ${dim('— from data to deployment.')}`);
  gap(4);
  line(`  ${hi(awardCount + ' awards')} · ${hi('1 published paper')} (CSU CS Conference 2026) · ${projects.length} projects · ${experience.length} positions`);
}

export function linkBtns(p) {
  const ls = [[p.link, p.ctaLabel || 'Project'], [p.secondaryLink, p.secondaryLabel], [p.tertiaryLink, p.tertiaryLabel]]
    .filter(([u]) => u);
  return ls.map(([u, l]) => link(u, (l || 'link').replace(/\s*→$/, ''))).join('  ');
}

export function projectList() {
  projects.forEach((p, i) => {
    const n = i + 1;
    block('ln item', `
      <div class="item__head"><span class="item__n">[${n}]</span><span class="item__title" data-cmd="proj ${n}">${escapeHtml(p.title)}</span>${p.award ? ` <span class="chip--win"><span class="star">★</span> ${escapeHtml(p.award)}</span>` : ''}<span class="item__role">${escapeHtml(p.role || '')}</span></div>
      <p class="item__body">${escapeHtml(p.desc)}</p>
      <div class="item__meta"><span class="chips">${(p.tags || []).slice(0, 6).map(t => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</span><span class="item__links">${linkBtns(p)}</span></div>`);
  });
  scroll();
}

export function expList({ full = false } = {}) {
  experience.forEach((e, i) => {
    const shown = full ? e.bullets : e.bullets.slice(0, 4);
    block('ln item', `
      <div class="item__head"><span class="item__n">[${i + 1}]</span><span class="item__title" data-cmd="exp ${i + 1}">${escapeHtml(e.org)}</span><span class="item__dates">${escapeHtml(e.dates)}</span></div>
      <p class="item__sub">${escapeHtml(e.role)}</p>
      ${e.context ? `<p class="item__ctx">${escapeHtml(e.context)}</p>` : ''}
      <ul class="bul">${shown.map(b => `<li>${b}</li>`).join('')}</ul>
      ${!full && e.bullets.length > 4 ? `<p class="item__ctx">${dim(`… ${e.bullets.length - 4} more — click the heading or type`)} ${cmdLink('exp ' + (i + 1))}</p>` : ''}
      ${e.links ? `<div class="item__meta"><span class="item__links">${e.links.map(([u, l]) => link(u, l)).join('  ')}</span></div>` : ''}`);
  });
  scroll();
}

export function skillList() {
  skillGroups.forEach(g => {
    line(`  ${hi(escapeHtml(g.name))}`);
    const cells = g.skills.map(([l]) => '  ' + l);
    for (let i = 0; i < cells.length; i += 3) {
      line('  ' + [0, 1, 2].map(k => `<span class="skcell${k === 2 ? ' skcell--last' : ''}">${escapeHtml(cells[i + k] || '')}</span>`).join(''));
    }
  });
}

export function rootTable() {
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

export function dirListing(dir) {
  if (dir === 'projects') {
    projects.forEach((p, i) => {
      const n = i + 1;
      block('ln item-lite', `  <span class="item-lite__n">[${n}]</span> <span class="item-lite__title">${escapeHtml(p.title)}</span> <span class="dim">— ${escapeHtml(p.award || p.role || '')}</span>`, `proj ${n}`);
    });
  } else if (dir === 'experience') {
    experience.forEach((e, i) => {
      block('ln item-lite', `  <span class="item-lite__n">[${i + 1}]</span> <span class="item-lite__title">${escapeHtml(e.org)}</span> <span class="dim">— ${escapeHtml(e.dates)}</span>`, `exp ${i + 1}`);
    });
  } else {
    skillGroups.forEach(g => {
      line(`  ${hi(escapeHtml(g.name))} <span class="dim">— ${g.skills.length} tools</span>`);
    });
  }
  scroll();
}

export function printExpDetails(e) {
  gap(2);
  line(`  ${hi(escapeHtml(e.org))}  ${dim(escapeHtml(e.dates))}`);
  line(`  ${dim(escapeHtml(e.role))}`);
  if (e.context) pre(indentBlock(e.context));
  gap(2);
  line(`<ul class="bul">${e.bullets.map(b => `<li>${b}</li>`).join('')}</ul>`);
  if (e.links) { gap(2); line('   ' + e.links.map(([u, l]) => link(u, l)).join('  ')); }
  gap(6);
}

function detailSection(title, rows) {
  if (!rows || !rows.length) return;
  gap(2);
  line(`  ${hi('── ' + title + ' ')}<span class="faint">${'─'.repeat(26)}</span>`, 'sect-head');
  rows.forEach(r => line(Array.isArray(r)
    ? `<span class="acc">${escapeHtml(r[0])}</span><span class="dash"> — </span><span class="body">${escapeHtml(r[1])}</span>`
    : `<span class="bullet">·</span><span class="body">${escapeHtml(r)}</span>`,
    'sect-row'));
}

export async function openProject(arg) {
  const n = resolveProject(arg);
  if (n < 0) return line(`  File not found: ${escapeHtml(arg || '')}`, 'err');
  const p = projects[n];
  gap(2);
  line(`  ${hi(escapeHtml(p.title.toUpperCase()))}${p.award ? `  <span class="star">★</span> ${hi(escapeHtml(p.award))}` : ''}`);
  if (p.role) line(`  ${dim(escapeHtml(p.role))}`);
  rule();
  pre(indentBlock(await textAny(p.title, S.detailFont)), 'banner');
  gap(4);
  pre(indentBlock(p.desc));
  if (p.hubImage) {
    const name = p.hubImage.split('/').pop().toUpperCase();
    block('ln media', `<div class="media__titlebar"><span>C:\\PROJECTS\\${escapeHtml(name)}</span><span class="media__dot"></span></div><img class="media__img" src="${escapeHtml(p.hubImage)}" alt="${escapeHtml(p.title)}" /><div class="media__bar"><span>▲ ${escapeHtml(p.title.toUpperCase())}</span><span>IMG</span></div>`);
    scroll();
  }
  const d = PROJECT_DETAILS[p.title];
  if (d) {
    detailSection('ARCHITECTURE', d.architecture);
    detailSection('WHAT I BUILT', d.built);
    detailSection('DESIGN DECISIONS', d.why);
    detailSection('LESSONS LEARNED', d.lessons);
  }
  gap(2);
  line(`  ${linkBtns(p) || dim('no links')}`);
  gap(6);
}

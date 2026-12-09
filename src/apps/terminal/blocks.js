import { escapeHtml, isMobile } from '../../shared/utils.js';
import { textAny } from '../../shared/ascii.js';
import { PROJECT_DETAILS } from '../../data/project-details.js';
import { S, projects, experience, skillGroups, awardCount, skillCount, cwdPath, resolveProject } from './state.js';
import { screen, line, pre, block, gap, rule, dim, hi, link, cmdLink, indentBlock, pace, isCurrent } from './screen.js';

// Fast stagger for list-style output so sections cascade quickly.
const FAST = { step: 4, cap: 250 };
// Cards reveal line-by-line: per-word stagger on ~270-word cards compresses
// below frame rate and reads choppy.
const CARD = { step: 24, cap: 250, lines: true };

async function paced(id, ms = 35) {
  await pace(ms);
  return isCurrent(id);
}

export async function bioBlock(id) {
  line([
    '  M.S. Computer Science, Georgia Tech',
    '  B.S. Computer Science, CSULB (Dec 2026)',
  ].join('\n'));
  if (!await paced(id, 110)) return;
  line(`  I build machine-learning systems ${dim('— from data to deployment.')}`);
  if (!await paced(id, 110)) return;
  gap(4);
  line(`  ${hi(awardCount + ' awards')} · ${hi('1 published paper')} (CSU CS Conference 2026) · ${projects.length} projects · ${experience.length} positions`);
}

export function linkBtns(p) {
  const ls = [[p.link, p.ctaLabel || 'Project'], [p.secondaryLink, p.secondaryLabel], [p.tertiaryLink, p.tertiaryLabel]]
    .filter(([u]) => u);
  return ls.map(([u, l]) => link(u, (l || 'link').replace(/\s*→$/, ''))).join('  ');
}

export async function projectList(id) {
  for (let i = 0; i < projects.length; i++) {
    const p = projects[i];
    const n = i + 1;
    const el = block('ln item', `
      <div class="item__head"><span class="item__n">[${n}]</span><span class="item__title" data-cmd="proj ${n}">${escapeHtml(p.title)}</span>${p.award ? ` <span class="chip--win"><span class="star">★</span> ${escapeHtml(p.award)}</span>` : ''}<span class="item__role">${escapeHtml(p.role || '')}</span></div>
      <p class="item__body">${escapeHtml(p.desc)}</p>
      <div class="item__meta"><span class="chips">${(p.tags || []).slice(0, 6).map(t => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</span><span class="item__links">${linkBtns(p)}</span></div>`, undefined, CARD);
    if (!await paced(id, (el._revealMs || 0) + 60)) return;
  }
}

export async function expList(id, { full = false } = {}) {
  for (let i = 0; i < experience.length; i++) {
    const e = experience[i];
    const shown = full ? e.bullets : e.bullets.slice(0, 4);
    const el = block('ln item', `
      <div class="item__head"><span class="item__n">[${i + 1}]</span><span class="item__title" data-cmd="exp ${i + 1}">${escapeHtml(e.org)}</span><span class="item__dates">${escapeHtml(e.dates)}</span></div>
      <p class="item__sub">${escapeHtml(e.role)}</p>
      ${e.context ? `<p class="item__ctx">${escapeHtml(e.context)}</p>` : ''}
      <ul class="bul">${shown.map(b => `<li>${b}</li>`).join('')}</ul>
      ${!full && e.bullets.length > 4 ? `<p class="item__ctx">${dim(`… ${e.bullets.length - 4} more — click the heading or type`)} ${cmdLink('exp ' + (i + 1))}</p>` : ''}
      ${e.links ? `<div class="item__meta"><span class="item__links">${e.links.map(([u, l]) => link(u, l)).join('  ')}</span></div>` : ''}`, undefined, CARD);
    if (!await paced(id, (el._revealMs || 0) + 60)) return;
  }
}

const faintS = s => `<span class="faint">${s}</span>`;

export async function skillList(id) {
  const banner = pre(indentBlock(await textAny('SKILLS', S.detailFont)), 'banner');
  fitBannerWidth(banner);
  if (!await paced(id)) return;
  line(' Volume in drive C is TERMINAL');
  if (!await paced(id)) return;
  line(` Directory of ${escapeHtml(cwdPath())}`);
  gap(2);
  const nameW = skillGroups.reduce((w, g) => Math.max(w, g.name.length), 0);
  const colW = skillGroups.reduce((w, g) => Math.max(w, ...g.skills.map(([l]) => l.length)), 0) + 4;
  // One column on phones: the widest row (3 × 30 chars) would wrap mid-branch.
  const cols = isMobile() ? 1 : 3;
  for (let gi = 0; gi < skillGroups.length; gi++) {
    const g = skillGroups[gi];
    const last = gi === skillGroups.length - 1;
    const items = g.skills.map(([l]) => l);
    const h = line(`  ${faintS(last ? '└─' : '├─')}─ ${hi(escapeHtml(g.name))}${faintS('/')} ${faintS('·'.repeat(nameW + 3 - g.name.length))} ${dim(`${g.skills.length} tool${g.skills.length > 1 ? 's' : ''}`)}`, '', FAST);
    if (!await paced(id, (h._revealMs || 0) + 20)) return;
    for (let r = 0; r * cols < items.length; r++) {
      const cells = [];
      for (let k = 0; k < cols; k++) {
        const idx = r * cols + k;
        if (idx >= items.length) { cells.push(' '.repeat(colW)); continue; }
        const conn = idx === items.length - 1 ? '└──' : '├──';
        cells.push(faintS(conn) + ' ' + escapeHtml(items[idx]) + ' '.repeat(Math.max(0, colW - 4 - items[idx].length)));
      }
      const el = line(`  ${last ? '   ' : '│ '}${cells.join('')}`, '', FAST);
      if (!await paced(id, (el._revealMs || 0) + 20)) return;
    }
    if (!last) {
      line(`  ${faintS('│')}`, '', FAST);
      if (!await paced(id, 20)) return;
    }
  }
  gap(2);
  line(`  ${hi(String(skillCount))} ${dim(`tools in ${skillGroups.length} groups`)}`);
}

export async function rootTable(id) {
  line(' Volume in drive C is TERMINAL');
  if (!await paced(id)) return;
  line(` Directory of ${escapeHtml(cwdPath())}`);
  if (!await paced(id)) return;
  gap(2);
  line(`<table class="dir"><tbody>
    <tr><td class="nm">&lt;DIR&gt;</td><td class="nm">Projects</td><td class="sz">${projects.length} items</td><td class="go">${cmdLink('cd projects')}</td></tr>
    <tr><td class="nm">&lt;DIR&gt;</td><td class="nm">Experience</td><td class="sz">${experience.length} positions</td><td class="go">${cmdLink('cd experience')}</td></tr>
    <tr><td class="nm">&lt;DIR&gt;</td><td class="nm">Skills</td><td class="sz">${skillCount} tools</td><td class="go">${cmdLink('cd skills')}</td></tr>
    <tr><td class="nm"></td><td class="nm">resume.pdf</td><td class="sz">142,006 bytes</td><td class="go">${cmdLink('resume')}</td></tr>
  </tbody></table>`);
  if (!await paced(id)) return;
  gap(2);
  line(`  ${cmdLink('awards')} ${dim('— every award and where it came from')}`);
  if (!await paced(id)) return;
  line(`  ${cmdLink('paper')} ${dim('— the distracted-driving paper + benchmark numbers')}`);
}

export async function dirListing(dir, id) {
  if (dir === 'projects') {
    for (let i = 0; i < projects.length; i++) {
      const p = projects[i];
      const n = i + 1;
      const el = block('ln item-lite', `  <span class="item-lite__n">[${n}]</span> <span class="item-lite__title">${escapeHtml(p.title)}</span> <span class="dim">— ${escapeHtml(p.award || p.role || '')}</span>`, `proj ${n}`, FAST);
      if (!await paced(id, (el._revealMs || 0) + 20)) return;
    }
  } else if (dir === 'experience') {
    for (let i = 0; i < experience.length; i++) {
      const e = experience[i];
      const el = block('ln item-lite', `  <span class="item-lite__n">[${i + 1}]</span> <span class="item-lite__title">${escapeHtml(e.org)}</span> <span class="dim">— ${escapeHtml(e.dates)}</span>`, `exp ${i + 1}`, FAST);
      if (!await paced(id, (el._revealMs || 0) + 20)) return;
    }
  } else {
    for (const g of skillGroups) {
      const l = line(`  ${hi(escapeHtml(g.name))} <span class="dim">— ${g.skills.length} tools</span>`, '', FAST);
      if (!await paced(id, (l._revealMs || 0) + 20)) return;
    }
  }
}

export function fitBannerWidth(el) {
  // Banners never wrap; shrink the font until the widest line fits.
  let px = parseFloat(getComputedStyle(el).fontSize);
  for (let i = 0; i < 30 && el.scrollWidth > el.clientWidth && px > 6; i++) {
    px = Math.max(6, px * (el.clientWidth / el.scrollWidth) * 0.98);
    el.style.fontSize = px.toFixed(2) + 'px';
  }
  return px;
}

export async function expBanner(e) {
  const banner = text => pre(indentBlock(text), 'banner');
  let el = await banner(await textAny(e.org, S.detailFont));
  if (fitBannerWidth(el) < 13 && e.org.includes(' ')) {
    // Very long org: two FIGlet rows keep the art at full size.
    const words = e.org.split(' ');
    let best = 1, diff = Infinity;
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
      if (d < diff) { diff = d; best = i; }
    }
    el.remove();
    el = await banner(await textAny(words.slice(0, best).join(' ') + '\n' + words.slice(best).join(' '), S.detailFont));
    fitBannerWidth(el);
  }
  gap(2);
}

export async function printExpDetails(e, id, { banner = true } = {}) {
  if (banner) {
    await expBanner(e);
    if (!await paced(id)) return;
  }
  gap(2);
  line(`  ${hi(escapeHtml(e.org))}  ${dim(escapeHtml(e.dates))}`);
  if (!await paced(id)) return;
  line(`  ${dim(escapeHtml(e.role))}`);
  if (!await paced(id)) return;
  if (e.context) {
    // .ctx indents via padding so soft-wrapped lines align too (no leading spaces).
    pre(e.context, 'ctx');
    if (!await paced(id)) return;
  }
  gap(2);
  if (e.detail) {
    const chars = Math.max(20, Math.floor(screen.clientWidth / 7.2));
    line(`  ${hi('── RESULTS ')}<span class="faint">${'─'.repeat(Math.max(6, chars - 14))}</span>`, 'sect-head');
    if (!await paced(id)) return;
    for (const s of e.detail.stats) {
      const tail = s.delta ? `   <span class="acc">${escapeHtml(s.delta)}</span>`
        : s.note ? `   <span class="dim">${escapeHtml(s.note)}</span>` : '';
      line(`   <span class="dim">${escapeHtml(s.k.padEnd(9))}</span><span class="hi">${escapeHtml(s.v.padEnd(16))}</span>${tail}`, 'stat-row');
      if (!await paced(id)) return;
    }
    line(`<span class="faint">${'─'.repeat(Math.max(10, chars - 4))}</span>`, 'rule');
    if (!await paced(id)) return;
    gap(2);
    line(`<ul class="bul">${e.detail.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`);
  } else {
    line(`<ul class="bul">${e.bullets.map(b => `<li>${b}</li>`).join('')}</ul>`);
  }
  if (!await paced(id)) return;
  if (e.links) {
    gap(2);
    line('   ' + e.links.map(([u, l]) => link(u, l)).join('  '));
    if (!await paced(id)) return;
  }
  gap(6);
}

async function detailSection(title, rows, id) {
  if (!rows || !rows.length) return;
  gap(2);
  line(`  ${hi('── ' + title + ' ')}<span class="faint">${'─'.repeat(26)}</span>`, 'sect-head');
  if (!await paced(id)) return;
  for (const r of rows) {
    line(Array.isArray(r)
      ? `<span class="acc">${escapeHtml(r[0])}</span><span class="dash"> — </span><span class="body">${escapeHtml(r[1])}</span>`
      : `<span class="bullet">·</span><span class="body">${escapeHtml(r)}</span>`,
      'sect-row');
    if (!await paced(id)) return;
  }
}

export async function openProject(arg, id) {
  const n = resolveProject(arg);
  if (n < 0) return line(`  File not found: ${escapeHtml(arg || '')}`, 'err');
  const p = projects[n];
  gap(2);
  line(`  ${hi(escapeHtml(p.title.toUpperCase()))}${p.award ? `  <span class="star">★</span> ${hi(escapeHtml(p.award))}` : ''}`);
  if (!await paced(id)) return;
  if (p.role) {
    line(`  ${dim(escapeHtml(p.role))}`);
    if (!await paced(id)) return;
  }
  rule();
  if (!await paced(id)) return;
  const banner = pre(indentBlock(await textAny(p.title, S.detailFont)), 'banner');
  fitBannerWidth(banner);
  if (!await paced(id)) return;
  gap(4);
  // padding-left, not indentBlock: wrapped desc lines must hang at the
  // same 2ch as the banner, and leading spaces only indent the first line.
  pre(p.desc, 'desc');
  if (!await paced(id)) return;
  if (p.hubImage) {
    const name = p.hubImage.split('/').pop().toUpperCase();
    block('ln media', `<div class="media__titlebar"><span>C:\\PROJECTS\\${escapeHtml(name)}</span><span class="media__dot"></span></div><img class="media__img" src="${escapeHtml(p.hubImage)}" alt="${escapeHtml(p.title)}" /><div class="media__bar"><span>▲ ${escapeHtml(p.title.toUpperCase())}</span><span>IMG</span></div>`);
    if (!await paced(id)) return;
  }
  const d = PROJECT_DETAILS[p.title];
  if (d) {
    await detailSection('ARCHITECTURE', d.architecture, id);
    if (!isCurrent(id)) return;
    await detailSection('WHAT I BUILT', d.built, id);
    if (!isCurrent(id)) return;
    await detailSection('DESIGN DECISIONS', d.why, id);
    if (!isCurrent(id)) return;
    await detailSection('LESSONS LEARNED', d.lessons, id);
    if (!isCurrent(id)) return;
  }
  gap(2);
  line(`  ${linkBtns(p) || dim('no links')}`);
  gap(6);
}

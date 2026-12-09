import { escapeHtml, isMobile } from '../../shared/utils.js';
import { textAny, scrambleBanner, FONT_NAMES, prefersReducedMotion } from '../../shared/ascii.js';
import { mountTrssDemo, stopTrssDemo } from './trss-demo.js';
import { mountDdDemo, stopDdDemo } from './dd-demo.js';
import { mountVfDemo, stopVfDemo } from './vf-demo.js';
import {
  S, DIRS, PHOSPHORS, SIZE_MIN, SIZE_MAX, RESUME_PDF, GITHUB, LINKEDIN,
  projects, experience, isWin, skillCount, resolveProject,
} from './state.js';
import {
  screen, crt, input, win, line, pre, gap, dim, hi, link, cmdLink, pad, padVis, syncPrompt, applyFontSize,
  echoTyped, pace, settleBanner, setStatus, startRun, isCurrent, scanlineSweep, releaseAnchor,
} from './screen.js';
import {
  bioBlock, projectList, expList, skillList, rootTable, dirListing, printExpDetails, openProject, expBanner,
  fitBannerWidth,
} from './blocks.js';

const STANDARD_STATUS = `${projects.length} projects · ${experience.length} positions · ${skillCount} tools`;

export const CMDS = {};

CMDS.help = async (_arg, id) => {
  const mobile = isMobile();
  for (const [c, d] of [
    ['exp [n]', 'experience; n prints every bullet'],
    ['proj [n|name]', 'full cards; n|name opens the detail page'],
    ['resume', 'open the PDF'],
    ['contact', 'email · GitHub · LinkedIn · resume'],
    ['cd &lt;dir&gt;', 'change directory — projects · experience · skills'],
    ['ls · ls &lt;dir&gt; · dir', 'list what is here'],
    ['whoami', 'the short version of me'],
    ['skills', 'tools, grouped'],
    ['awards · paper', 'what it won · the published paper'],
    ['fonts · font &lt;n|name&gt;', 're-render the ASCII banner in another font'],
    ['color amber|green|white', 'swap the phosphor'],
    ['size [n|+|-]', 'change the terminal font size'],
    ['clear · history · ver', 'housekeeping'],
  ]) {
    if (!isCurrent(id)) return;
    // Two columns wrap mid-phrase on phones; stack the description under the command.
    if (mobile) {
      line(`  ${c}`);
      line(`  ${dim(escapeHtml(d))}`);
    } else {
      line(`  ${padVis(c, 28)}${dim(escapeHtml(d))}`);
    }
    await pace(55);
  }
};

const dirArg = arg => (arg || '').toLowerCase().replace(/\/+$/, '').trim();

CMDS.ls = async (arg, id) => {
  const a = dirArg(arg);
  if (!a) return S.cwd ? dirListing(S.cwd, id) : rootTable(id);
  if (DIRS.includes(a)) return dirListing(a, id);
  line(`  Invalid directory: ${escapeHtml(arg)}`, 'err');
};
CMDS.dir = (arg, id) => CMDS.ls(arg, id);

CMDS.cd = arg => {
  const a = dirArg(arg);
  if (!a || a === '..') S.cwd = '';
  else if (DIRS.includes(a)) S.cwd = a;
  else return line(`  Invalid directory: ${escapeHtml(arg)}`, 'err');
  syncPrompt();
};

CMDS.whoami = async (_arg, id) => {
  const art = await textAny('KIEN PHAM', S.bannerFont);
  const bannerEl = pre(art, 'banner');
  scrambleBanner(bannerEl, art);
  await settleBanner(bannerEl, art, id);
  if (!isCurrent(id)) return;
  fitBannerWidth(bannerEl);
  line(`  ${dim('Data Scientist · NLP + computer vision · Southern California')}`);
  await pace(110);
  if (!isCurrent(id)) return;
  gap(4);
  await bioBlock(id);
};

// Sweep before a project detail page — but only once the name resolves,
// so a typo still just prints the error instead of wiping the screen.
async function showProject(arg, id) {
  const n = resolveProject(arg);
  if (n < 0) return openProject(arg, id);
  if (projects[n].title === 'VeriFace') return playVfDemo(n, id);
  if (!await sweepClear(id)) return;
  return openProject(arg, id);
}

CMDS.proj = async (arg, id) => (arg ? showProject(arg, id) : projectList(id));
CMDS.open = (arg, id) => showProject(arg, id);
CMDS.cat = (arg, id) => (/resume|pdf/i.test(arg || '') ? CMDS.resume() : CMDS.proj(arg, id));
CMDS.resume = () => line(`  Opening resume.pdf …  ${link(RESUME_PDF, 'Kien_Pham_resume.pdf')}`);
CMDS.contact = () => {
  line(`  email     ${link('mailto:kienp98@gmail.com', 'kienp98@gmail.com')}`);
  line(`  github    ${link(GITHUB, 'github.com/ki3n98')}`);
  line(`  linkedin  ${link(LINKEDIN, 'linkedin.com/in/kien-t-pham')}`);
  line(`  resume    ${link(RESUME_PDF, 'Kien_Pham_resume.pdf')}`);
};
CMDS.awards = async (_arg, id) => {
  for (const p of projects.filter(isWin)) {
    if (!isCurrent(id)) return;
    line(`  <span class="star">★</span> ${escapeHtml(p.award)} — ${escapeHtml(p.title)}`);
    await pace(35);
  }
  if (!isCurrent(id)) return;
  line('  <span class="star">★</span> AIS Datathon (2026) • 1st place');
};
CMDS.paper = async (_arg, id) => {
  line('  Vision-Based Distracted Driving Detection ' + dim('· with Dr. Amir Ghasemkhani'));
  await pace(35);
  if (!isCurrent(id)) return;
  line(`  ${dim('6th Annual Computer Science Conference for CSU Undergraduates — Feb 2026')}`);
  await pace(35);
  if (!isCurrent(id)) return;
  gap(2);
  line(`  YOLOv11 mAP@.50:.95 = 0.604 at ${hi('86.1 FPS')} on an RTX 3080, ~half the parameters.`);
  await pace(35);
  if (!isCurrent(id)) return;
  line('  Faster R-CNN scored lowest (0.443 mAP) and ran ' + hi('16× slower') + ' — so the usual');
  await pace(35);
  if (!isCurrent(id)) return;
  line(`  ${dim('two-stage-is-better assumption needed benchmarking on this data.')}`);
  await pace(35);
  if (!isCurrent(id)) return;
  gap(2);
  line(`  ${link('assets/resume/Distracted_Driving_Detection___Kien-2.pdf', 'Read the paper (PDF)')}`);
};

// Sweep the previous output away like `clear` instead of an instant wipe;
// false means a newer run took over and the caller must stop.
async function sweepClear(id) {
  stopTrssDemo();
  stopDdDemo();
  stopVfDemo();
  const prev = [...screen.querySelectorAll('.ln')];
  if (prev.length) await scanlineSweep(id, prev);
  if (!isCurrent(id)) return false;
  screen.innerHTML = '';
  return true;
}

async function playTrssDemo(e, id) {
  if (!await sweepClear(id)) return;
  await expBanner(e);
  if (!isCurrent(id)) return;
  const reduced = prefersReducedMotion();
  mountTrssDemo(screen, { onDone: () => {
    if (!isCurrent(id)) return;
    // The banner already printed above the demo panel.
    printExpDetails(e, id, { banner: false });
    const demo = screen.querySelector('.trss-demo');
    if (!demo) return;
    // pin() would keep dragging the view back to the echoed command as the
    // details print, so release it before scrolling to the demo's final state.
    releaseAnchor();
    const top = Math.min(demo.offsetHeight, screen.scrollHeight - screen.clientHeight);
    if (reduced) screen.scrollTop = top;
    else screen.scrollTo({ top, behavior: 'smooth' });
  } });
  if (!reduced) screen.scrollTop = 0;
}

// Keeps the in-cabin feed centered in the viewport when the panel pops in and
// again once the details print below it, so the animation never sits at the
// top edge or below the fold.
function feedScrollTop(smooth) {
  const feed = screen.querySelector('.trss-demo .trss-demo__screen');
  if (!feed) return;
  const r = feed.getBoundingClientRect(), s = screen.getBoundingClientRect();
  const max = Math.max(0, screen.scrollHeight - screen.clientHeight);
  const top = r.top - s.top + screen.scrollTop - (screen.clientHeight - r.height) / 2;
  const t = Math.max(0, Math.min(max, top));
  if (smooth && !prefersReducedMotion()) screen.scrollTo({ top: t, behavior: 'smooth' });
  else screen.scrollTop = t;
}

async function playDdDemo(e, id) {
  if (!await sweepClear(id)) return;
  await expBanner(e);
  if (!isCurrent(id)) return;
  mountDdDemo(screen, { org: e.org, onDone: async () => {
    if (!isCurrent(id)) return;
    // The banner already printed above the demo panel. pin() would keep
    // dragging the view back to the echoed command while the details print,
    // so release it first; re-center after, when the scroll range is wide
    // enough to hold the feed mid-viewport.
    releaseAnchor();
    await printExpDetails(e, id, { banner: false });
    if (!isCurrent(id)) return;
    feedScrollTop(true);
  } });
  feedScrollTop(false);
}

// VeriFace plays the check-in demo first; the full detail page (FIGlet
// banner, desc, image, PROJECT_DETAILS sections) prints below on settle.
async function playVfDemo(n, id) {
  const p = projects[n];
  if (!await sweepClear(id)) return;
  mountVfDemo(screen, { title: p.title, award: p.award, onDone: async () => {
    if (!isCurrent(id)) return;
    // pin() would keep dragging the view back to the echoed command while
    // the details print, so release it first; re-center after.
    releaseAnchor();
    await openProject(p.title, id);
    if (!isCurrent(id)) return;
    feedScrollTop(true);
  } });
  feedScrollTop(false);
}

CMDS.exp = async (arg, id) => {
  if (!arg) return expList(id);
  const e = experience[Number(arg) - 1];
  if (!e) return line('  File not found.', 'err');
  if (e.entry === 'trss') return playTrssDemo(e, id);
  if (e.entry === 'dd') return playDdDemo(e, id);
  if (!await sweepClear(id)) return;
  return printExpDetails(e, id);
};
CMDS.skills = (_arg, id) => skillList(id);

CMDS.fonts = async (_arg, id) => {
  line(`  banner ${hi(escapeHtml(S.bannerFont))} · detail ${hi(escapeHtml(S.detailFont))} — ${dim('type: font <number|name>')}`);
  await pace(35);
  if (!isCurrent(id)) return;
  gap(2);
  for (let i = 0; i < FONT_NAMES.length; i += 3) {
    if (!isCurrent(id)) return;
    line('  ' + [0, 1, 2].map(k => {
      const f = FONT_NAMES[i + k];
      return f ? `<span class="cmdlink" data-cmd="font ${escapeHtml(f)}">${pad(`[${i + k + 1}] ${f}`, 22)}</span>` : '';
    }).join(''));
    await pace(35);
  }
};
CMDS.font = async (arg, id) => {
  const n = Number(arg);
  const name = arg && !Number.isNaN(n) ? FONT_NAMES[n - 1] : arg;
  if (!name) return line('  Usage: font <number|name>', 'err');
  const art = await textAny('KIEN PHAM', name);
  const bannerEl = pre(art, 'banner');
  scrambleBanner(bannerEl, art);
  await settleBanner(bannerEl, art, id);
  if (!isCurrent(id)) return;
  fitBannerWidth(bannerEl);
  S.bannerFont = name;
  S.detailFont = name;
  line(`  banner + detail pages → ${hi(escapeHtml(name))}`);
};

CMDS.color = arg => {
  const c = PHOSPHORS.find(x => x.startsWith((arg || '').slice(0, 3).toLowerCase()));
  if (!c) return line('  Usage: color amber|green|white', 'err');
  win.dataset.ph = c;
  line(`  F6 color → ${hi(c)}`);
};

CMDS.size = arg => {
  const spec = (arg || '').trim().toLowerCase();
  if (!spec) return line(`  font size: ${hi(S.fontSize + 'px')} — usage: ${dim('size <n>|+|-')}`);
  const bump = spec.match(/^([+-])(\d+)?$/);
  let n;
  if (bump) n = S.fontSize + Number(bump[2] || 1) * (bump[1] === '+' ? 1 : -1);
  else if (/^\d{1,2}$/.test(spec)) n = Number(spec);
  else return line(`  Usage: size <n>|+|-`, 'err');
  if (n < SIZE_MIN || n > SIZE_MAX) return line(`  font size is limited to ${SIZE_MIN}–${SIZE_MAX}px`, 'err');
  applyFontSize(n);
  line(`  font size → ${hi(n + 'px')}`);
};

CMDS.clear = async (_arg, id) => {
  stopTrssDemo();
  stopDdDemo();
  stopVfDemo();
  if (!prefersReducedMotion()) {
    const lines = [...screen.querySelectorAll('.ln')];
    await scanlineSweep(id, lines);
  }
  screen.innerHTML = '';
  if (!isCurrent(id)) return;
  line(dim('Screen cleared. Type ' + cmdLink('help') + ' to start over.'));
};
CMDS.cls = (arg, id) => CMDS.clear(arg, id);
CMDS.history = () => S.hist.forEach((c, i) => line(`  ${pad(i + 1, 2)}  ${escapeHtml(c)}`));
CMDS.ver = () => line(`  TERMINAL DOS [Version 1.0.2026] — portfolio build`);
CMDS.date = () => line('  ' + new Date().toLocaleString());
CMDS.exit = () => line(`  ${dim('There is no exit. There is only the résumé.')}`);
CMDS.sudo = () => line(`  ${hi('Hiring you is already sudo-approved.')}`);
CMDS.hire = () => { line(`  ${hi('✔ Available full-time January 2027.')}`); CMDS.contact(); };

export const ALIASES = { '?': 'help', w: 'whoami', e: 'exp', experience: 'exp', project: 'proj', projects: 'proj', skills: 'skills' };

export async function run(raw) {
  const s = raw.trim();
  if (!s) return;
  const id = startRun();
  S.hist.push(s);
  S.hi = S.hist.length;
  const cmd = s.split(/\s+/)[0];
  let key = cmd.toLowerCase();
  let arg = s.slice(cmd.length).trim();
  if (ALIASES[key]) {
    const parts = ALIASES[key].split(' ');
    key = parts.shift();
    arg = [...parts, arg].filter(Boolean).join(' ');
  }
  setStatus('rendering…');
  input.blur();
  crt.classList.add('running');
  await echoTyped(s, id);
  if (!isCurrent(id)) return;
  const fn = CMDS[key];
  if (!fn) {
    line(`  '${escapeHtml(cmd)}' is not recognized as an internal or external command,`, 'err');
    line(`  operable program or batch file.  ${dim('Type')} ${cmdLink('help')}`, 'err');
    gap(2);
  } else {
    await fn(arg, id);
  }
  if (!isCurrent(id)) return;
  setStatus((key === 'clear' || key === 'cls') ? 'screen cleared' : STANDARD_STATUS);
  crt.classList.remove('running');
  input.focus();
}

const VERBS = [...new Set([...Object.keys(CMDS), ...Object.keys(ALIASES)])].sort();

function match(list, frag, build) {
  const hits = list.filter(w => w.toLowerCase().startsWith(frag.toLowerCase()));
  if (hits.length === 1) return build(hits[0]);
  if (hits.length > 1) {
    const prefix = hits.reduce((a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(0, i); });
    return build(prefix);
  }
  return build(frag);
}

export function complete(val) {
  const parts = val.split(/\s+/);
  const head = parts[0].toLowerCase();
  const sub = parts.slice(1).join(' ');
  if (/^(proj|project|projects|open|cat)$/.test(head)) return match(projects.map(p => p.title), sub, v => parts[0] + ' ' + v);
  if (head === 'cd' || head === 'ls' || head === 'dir') return match([...DIRS, '..'], sub, v => head + ' ' + v);
  if (head === 'font') return match(FONT_NAMES, sub, v => 'font ' + v);
  if (head === 'color') return match(PHOSPHORS, sub, v => 'color ' + v);
  return match(VERBS, parts[0], v => v);
}

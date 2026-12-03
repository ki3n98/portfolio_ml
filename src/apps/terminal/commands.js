import { escapeHtml } from '../../shared/utils.js';
import { textAny, scrambleBanner, FONT_NAMES, prefersReducedMotion } from '../../shared/ascii.js';
import { mountTrssDemo, stopTrssDemo } from './trss-demo.js';
import {
  S, DIRS, PHOSPHORS, SIZE_MIN, SIZE_MAX, RESUME_PDF, GITHUB, LINKEDIN,
  projects, experience, isWin,
} from './state.js';
import {
  screen, win, line, pre, gap, echo, dim, hi, link, cmdLink, pad, padVis, scroll, syncPrompt, applyFontSize,
} from './screen.js';
import {
  bioBlock, projectList, expList, skillList, rootTable, dirListing, printExpDetails, openProject,
} from './blocks.js';

export const CMDS = {};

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

const dirArg = arg => (arg || '').toLowerCase().replace(/\/+$/, '').trim();

CMDS.ls = arg => {
  const a = dirArg(arg);
  if (!a) return S.cwd ? dirListing(S.cwd) : rootTable();
  if (DIRS.includes(a)) return dirListing(a);
  line(`  Invalid directory: ${escapeHtml(arg)}`, 'err');
};
CMDS.dir = arg => CMDS.ls(arg);

CMDS.cd = arg => {
  const a = dirArg(arg);
  if (!a || a === '..') S.cwd = '';
  else if (DIRS.includes(a)) S.cwd = a;
  else return line(`  Invalid directory: ${escapeHtml(arg)}`, 'err');
  syncPrompt();
};

CMDS.whoami = async () => {
  const art = await textAny('KIEN PHAM', S.bannerFont);
  scrambleBanner(pre(art, 'banner'), art);
  line(`  ${dim('Data Scientist · NLP + computer vision · Southern California')}`);
  gap(4);
  bioBlock();
};

CMDS.proj = async arg => (arg ? openProject(arg) : projectList());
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

function playTrssDemo(e) {
  stopTrssDemo();
  screen.innerHTML = '';
  const reduced = prefersReducedMotion();
  mountTrssDemo(screen, { onDone: () => {
    printExpDetails(e);
    // Scroll so the details below the demo start at the top edge.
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
  stopTrssDemo();
  return printExpDetails(e);
};
CMDS.skills = () => skillList();

CMDS.fonts = () => {
  line(`  banner ${hi(escapeHtml(S.bannerFont))} · detail ${hi(escapeHtml(S.detailFont))} — ${dim('type: font <number|name>')}`);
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
  S.bannerFont = name;
  line(`  banner → ${hi(escapeHtml(name))}`);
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

CMDS.clear = () => { stopTrssDemo(); screen.innerHTML = ''; line(dim('Screen cleared. Type ' + cmdLink('help') + ' to start over.')); };
CMDS.cls = () => CMDS.clear();
CMDS.history = () => S.hist.forEach((c, i) => line(`  ${pad(i + 1, 2)}  ${escapeHtml(c)}`));
CMDS.ver = () => line(`  TERMINAL DOS [Version 1.0.2026] — portfolio build`);
CMDS.date = () => line('  ' + new Date().toLocaleString());
CMDS.exit = () => line(`  ${dim('There is no exit. There is only the résumé.')}`);
CMDS.sudo = () => line(`  ${hi('Hiring you is already sudo-approved.')}`);
CMDS.hire = () => { line(`  ${hi('✔ Available full-time January 2027.')}`); CMDS.contact(); };

export const ALIASES = { '?': 'help', w: 'whoami', e: 'exp', experience: 'exp', project: 'proj', projects: 'proj', skills: 'skills' };

export async function run(raw) {
  const s = raw.trim();
  if (!s) return echo('');
  echo(s);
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

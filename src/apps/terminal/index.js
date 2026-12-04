import { typewriter } from '../../shared/ascii.js';
import { S, PHOSPHORS, projects, experience, skillCount, awardCount } from './state.js';
import { screen, crt, input, win, rot, sizeUp, sizeDown, line, gap, dim, cmdLink, syncPrompt, applyFontSize, echoTyped, setStatus, startRun, isCurrent } from './screen.js';
import { CMDS, run, complete } from './commands.js';

const FKEYS = { F1: 'whoami', F2: 'exp', F3: 'proj', F4: 'contact', F5: 'clear' };

const TAGLINES = [
  'embedding → classifier at Thomson Reuters Special Services',
  '86 text models benchmarked · recall 0.620 → 0.795',
  'YOLOv11 at 86.1 FPS for in-cabin driver distraction',
  `${awardCount}-time Best Project / Best Overall winner`,
  'available full-time January 2027',
];

function standardStatus() {
  return `${projects.length} projects · ${experience.length} positions · ${skillCount} tools`;
}

function cyclePhosphor() {
  CMDS.color(PHOSPHORS[(PHOSPHORS.indexOf(win.dataset.ph) + 1) % PHOSPHORS.length]);
}

function onInputKeydown(e) {
  if (e.key === 'Enter') { e.preventDefault(); const v = input.value; input.value = ''; run(v); }
  else if (e.key === 'Tab') { e.preventDefault(); input.value = complete(input.value); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (S.hi > 0) input.value = S.hist[--S.hi] || ''; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); S.hi = Math.min(S.hi + 1, S.hist.length); input.value = S.hist[S.hi] || ''; }
  else if (e.key.toLowerCase() === 'l' && e.ctrlKey) { e.preventDefault(); run('clear'); }
}

function onScreenClick(e) {
  const c = e.target.closest('[data-cmd]');
  if (!c) return;
  e.preventDefault();
  run(c.dataset.cmd);
}

function onKeybarClick(e) {
  const key = e.currentTarget?.dataset.key;
  if (key === 'color') { cyclePhosphor(); input.focus(); }
  else if (key) run(key);
}

function onDocKeydown(e) {
  if (e.key === 'F6') { e.preventDefault(); cyclePhosphor(); input.focus(); }
  else if (e.key in FKEYS) { e.preventDefault(); run(FKEYS[e.key]); }
}

async function boot() {
  const id = startRun();
  setStatus('rendering…');
  crt.classList.add('running');
  line(dim('TERMINAL DOS [Version 1.0.2026]. (c) Kien Pham. All rights reserved.'));
  gap(2);
  await echoTyped('whoami', id);
  if (!isCurrent(id)) return;
  await CMDS.whoami(undefined, id);
  if (!isCurrent(id)) return;
  gap(4);
  await echoTyped('help', id);
  if (!isCurrent(id)) return;
  await CMDS.help(undefined, id);
  if (!isCurrent(id)) return;
  gap(6);
  line(`  ${dim('Type')} ${cmdLink('help')} ${dim('for commands, or click anything underlined.')}`);
  gap(12);
  screen.scrollTop = 0;

  let i = 0;
  const tick = () => typewriter(rot, '> ' + TAGLINES[i++ % TAGLINES.length], { speed: 16 });
  tick();
  setInterval(tick, 5200);
  setStatus(standardStatus());
  crt.classList.remove('running');
  crt.classList.add('focused');
  input.focus();
}

export function initTerminal() {
  if (!win) return;
  input.addEventListener('keydown', onInputKeydown);
  input.addEventListener('focus', () => crt.classList.add('focused'));
  input.addEventListener('blur', () => crt.classList.remove('focused'));
  screen.addEventListener('click', onScreenClick);
  document.querySelectorAll('.term__keybar [data-key]').forEach(b => b.addEventListener('click', onKeybarClick));
  document.addEventListener('keydown', onDocKeydown);
  sizeUp?.addEventListener('click', () => applyFontSize(S.fontSize + 1));
  sizeDown?.addEventListener('click', () => applyFontSize(S.fontSize - 1));
  applyFontSize(S.fontSize);
  syncPrompt();
  boot();
}

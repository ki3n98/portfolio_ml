// ASCII rendering engine for the TRSS internship demo (embedded in the
// Terminal window's TRSS detail view). Pure functions + data — no
// module-level DOM state, so the DOM glue lives in trss-demo.js.

// ──────────────────────────────── data ────────────────────────────
export const AD = {
  copy: "Evening companionship for private dinners.\nDiscreet. Vetted. Professional.\n555-0142  ·  DM 'EVENING'",
};
const VECTOR = [0.81, -0.14, 0.55, -0.30, 0.62, -0.09, 0.51, -0.44, 0.58, 0.11, 0.42, -0.47];
const LABELS = [ // binary: adult vs minor, winner first
  { name: 'MINOR', pct: 0.87 },
  { name: 'ADULT', pct: 0.13 },
];
const WINNER = LABELS[0];

// One timeline for the whole run (ms since the run started).
export const T = {
  embed: 3400,      // step 2 starts (step 1 runs 0 → embed)
  classify: 6500,   // step 3 starts
  result: 8100,     // result appears
  end: 10800,       // hold, then the run ends
};
export const STEPS = ['1 · ad text', '2 · embedding', '3 · classifier', 'result'];
export function stepAt(ms) {
  if (ms < T.embed) return 0;
  if (ms < T.classify) return 1;
  if (ms < T.result) return 2;
  return 3;
}

const NARRATION = {
  0: ['STEP 1 of 3 · AD TEXT',
    'The ad\'s text goes into the pipeline as plain words.'],
  1: ['STEP 2 of 3 · EMBEDDING',
    'A pretrained language model reads the whole ad and turns it into a vector: a long list of numbers that captures what the text means. Ads with similar meaning end up with similar numbers.'],
  2: ['STEP 3 of 3 · CLASSIFIER',
    'A second model, trained on ads that people had already labeled, reads those numbers and answers one yes/no question: does this ad involve a MINOR or an ADULT?'],
  3: ['RESULT',
    `${Math.round(WINNER.pct * 100)}% likely to involve a ${WINNER.name.toLowerCase()}, so the ad is flagged and sent to a human reviewer. The model sorts the queue; people make the final call.`],
};

// Width ratio of a character in the demo's monospace font (fallback).
export const CHAR_PX = 0.60;

// ──────────────────────────────── helpers ─────────────────────────
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const pad = (s, w) => { s = String(s); return s.length >= w ? s.slice(0, w) : s + ' '.repeat(w - s.length); };
const center = (s, w) => { s = String(s); if (s.length >= w) return s.slice(0, w); const l = Math.floor((w - s.length) / 2); return ' '.repeat(l) + s + ' '.repeat(w - l - s.length); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const span = (cls, s) => (cls ? `<span class="${cls}">${esc(s)}</span>` : esc(s));
const bar = (pct, w) => { const f = Math.round(pct * w); return '█'.repeat(f) + '░'.repeat(w - f); };
function wrap(text, w) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      if (line && (line + ' ' + word).length > w) { out.push(line); line = word; }
      else line = line ? line + ' ' + word : word;
    }
    out.push(line);
  }
  return out;
}

// A "row" is an array of [cssClass, text] segments; rows render to one HTML line each.
const seg = (cls, s) => [[cls, s]];
const rowHtml = (row) => row.map(([c, s]) => span(c, s)).join('');
const rowLen = (row) => row.reduce((n, [, s]) => n + s.length, 0);

// ──────────────────────────────── layout ──────────────────────────
export const BW = 40;                 // box outer width
export const IN = BW - 4;             // text width inside a box
const BOX_H = 14;                     // content rows inside a box
const AW = 9;                         // arrow gap between boxes
export const W = BW * 3 + AW * 2;     // full pipeline width (138)
export const LAYOUT_ROWS = 34;

// box state: 'wait' (dim, not reached), 'on' (running now), 'done'
const BORDER_CLS = { wait: 'faint', on: 'hi', done: 'dim' };
function box(title, body, state) {
  const [tl, tr, bl, br, h, v] = state === 'on'
    ? ['╔', '╗', '╚', '╝', '═', '║'] : ['┌', '┐', '└', '┘', '─', '│'];
  const bc = BORDER_CLS[state];
  const head = `${h} ${title} `;
  const rows = [seg(bc, tl + head + h.repeat(BW - 2 - head.length) + tr)];
  for (let i = 0; i < BOX_H; i++) {
    const line = body[i] || [['', '']];
    const len = rowLen(line);
    rows.push([[bc, v + ' '], ...line, ['', ' '.repeat(Math.max(0, IN - len))], [bc, ' ' + v]]);
  }
  rows.push(seg(bc, bl + h.repeat(BW - 2) + br));
  return rows;
}

// horizontal arrow with a packet "■" travelling along it while p ∈ (0,1)
function arrow(p, reached) {
  const shaft = 6;
  let s = '─'.repeat(shaft) + '►';
  if (p > 0 && p < 1) { const i = Math.min(shaft - 1, Math.floor(p * shaft)); s = s.slice(0, i) + '■' + s.slice(i + 1); }
  return seg(reached ? 'hi' : 'faint', ' ' + s + ' ');
}

function narration(key, w) {
  const [title, body] = NARRATION[key];
  const rows = [seg('hi', '▌ ' + title), ...wrap(body, w - 2).map((l) => seg('', '  ' + l))];
  while (rows.length < 4) rows.push(seg('', ''));
  return rows;
}

// ─────────────────────────────── pipeline (steps 1–3 + result) ────
function pipeline(ms, now) {
  const step = stepAt(ms);
  const st = (n) => (step < n ? 'wait' : step === n ? 'on' : 'done');

  // box 1 — ad text
  const b1 = [seg('dim', 'what the model reads'), seg('', '')];
  for (const l of wrap(AD.copy, IN)) b1.push(seg(st(0) === 'wait' ? 'faint' : '', l));
  b1.push(seg('', ''), seg('faint', '(photo, likes, hashtags: ignored)'));

  // box 2 — embedding
  const embedT = clamp01((ms - T.embed - 700) / 1900);
  const shownNums = Math.floor(easeOut(embedT) * VECTOR.length);
  const b2 = [seg('dim', 'words  →  numbers'), seg('', ''),
    seg('', 'a pretrained language model turns'), seg('', 'the whole ad into ONE vector:'), seg('', '')];
  for (let r = 0; r < 3; r++) {
    let s = r === 0 ? '[ ' : '  ';
    for (let c = 0; c < 4; c++) {
      const i = r * 4 + c;
      s += i < shownNums ? VECTOR[i].toFixed(2).padStart(5) + '  ' : '  ·    ';
    }
    b2.push(seg(step >= 1 ? '' : 'faint', s.trimEnd() + (r === 2 ? '  ... ]' : '')));
  }
  b2.push(seg('dim', '   ...hundreds of numbers in all'), seg('', ''));
  b2.push(seg('dim', 'similar meaning → similar numbers'));

  // box 3 — classifier
  const clsT = (i) => clamp01((ms - T.classify - 700 - i * 180) / 1500);
  const b3 = [seg('dim', 'numbers  →  adult or minor?'), seg('', ''),
    seg('', 'a model trained on ads people'), seg('', 'already labeled gives a'), seg('', 'probability for each side:'), seg('', '')];
  LABELS.forEach((l, i) => {
    const p = l.pct * easeOut(clsT(i));
    const win = l === WINNER && clsT(i) >= 1;
    const val = step >= 2 ? p.toFixed(2) : ' -- ';
    b3.push([[win ? 'acc' : '', (win ? '►' : ' ') + pad(l.name, 6) + ' '],
      [step >= 2 ? (win ? 'acc' : '') : 'faint', bar(p, 22)], ['', ' ' + val]]);
    if (i < LABELS.length - 1) b3.push(seg('', ''));
  });
  b3.push(seg('', ''), seg('dim', 'binary: the two always sum to 1'));

  const B = [box('1 · AD TEXT', b1, st(0)), box('2 · EMBEDDING', b2, st(1)), box('3 · CLASSIFIER', b3, st(2))];
  const a1p = clamp01((ms - T.embed) / 700), a2p = clamp01((ms - T.classify) / 700);
  const mid = Math.floor((BOX_H + 2) / 2);
  const gap = seg('', ' '.repeat(AW));

  const rows = [];
  for (let r = 0; r < BOX_H + 2; r++) {
    rows.push([...B[0][r], ...(r === mid ? arrow(a1p, step >= 1) : gap),
      ...B[1][r], ...(r === mid ? arrow(a2p, step >= 2) : gap), ...B[2][r]]);
  }

  // result, hanging under box 3
  const resT = clamp01((ms - T.result) / 500);
  const leftPad = ' '.repeat(BW * 2 + AW * 2);
  const c = (s) => center(s, BW);
  const drop = step >= 3 ? (resT < 1 ? (Math.floor(now / 120) % 2 ? '│' : '■') : '▼') : '';
  rows.push(seg(step >= 3 ? 'hi' : '', leftPad + c(step >= 3 ? '│' : '')));
  rows.push(seg(step >= 3 ? 'hi' : '', leftPad + c(drop)));
  if (step >= 3) {
    const res = [
      '╔' + '═'.repeat(BW - 2) + '╗',
      '║' + center('RESULT', BW - 2) + '║',
      '║' + center(`${WINNER.name}  ·  ${Math.round(WINNER.pct * 100)}% sure`, BW - 2) + '║',
      '║' + center('→ flagged for human review', BW - 2) + '║',
      '╚' + '═'.repeat(BW - 2) + '╝',
    ];
    const n = Math.max(1, Math.round(resT * res.length));
    res.forEach((l, i) => rows.push(i < n ? [['', leftPad], ['acc', l]] : seg('', '')));
  } else {
    for (let i = 0; i < 5; i++) rows.push(seg('', ''));
  }
  return rows;
}

// ─────────────────────────────── frame composer ───────────────────
export function compose(ms, now) {
  const narr = stepAt(ms);
  const body = pipeline(ms, now);
  const width = Math.max(...body.map(rowLen));
  const nw = Math.max(width, 96);
  const rows = [...narration(narr, Math.min(nw, 110)), seg('', ''), ...body];
  rows.push(seg('', ''), seg('faint', center('fictional ad · made-up numbers · shows the approach, not the real model', W)));
  // left-align narration with the body by padding everything to the same width
  return '<span class="art">' + rows.map((r) => rowHtml(r) + ' '.repeat(Math.max(0, nw - rowLen(r)))).join('\n') + '</span>';
}

// ─────────────────────────────── sizing helpers ───────────────────
// Width ratio of a character in the demo's monospace font (measured once).
export function measureCharRatio(fontFamily) {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `100px ${fontFamily}`;
  return ctx.measureText('M').width / 100 || CHAR_PX;
}
// Font that makes the full pipeline (W × LAYOUT_ROWS chars) fill the screen.
export function fontSizeFor(width, height, charRatio) {
  const w = width - 40, h = height - 24;
  const px = Math.min(w / ((W + 2) * charRatio), h / (LAYOUT_ROWS * 1.38), 14.5);
  return Math.max(7, px).toFixed(2) + 'px';
}

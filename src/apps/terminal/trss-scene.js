// Pure row builders for the vertical IG-post scene (source of truth:
// mockups/escort-ig-post.html). No DOM access; trss-demo.js renders the rows.

import {
  AD, VECTOR, LABELS, WINNER, T, ARROW, MAT, C, SC, ROSE,
  BW, IN, SCENE_W, CARD_X, BOX_X, MID,
  BLANK, seg, pad, center, bar, rowLen, clamp01, easeInOut, easeOut,
} from './trss-engine.js';

const BORDER_CLS = { on: 'hi', done: 'dim', wait: 'faint' };
function box(title, body, state, x = BOX_X) {
  const [tl, tr, bl, br, h, v] = state === 'on'
    ? ['╔', '╗', '╚', '╝', '═', '║'] : ['┌', '┐', '└', '┘', '─', '│'];
  const bc = BORDER_CLS[state];
  const head = `${h} ${title} `;
  const rows = [seg(bc, tl + head + h.repeat(BW - 2 - head.length) + tr)];
  for (let i = 0; i < body.length; i++) {
    const line = body[i];
    const len = rowLen(line);
    rows.push([[bc, v + ' '], ...line, ['', ' '.repeat(Math.max(0, IN - len))], [bc, ' ' + v]]);
  }
  rows.push(seg(bc, bl + h.repeat(BW - 2) + br));
  return x ? rows.map((r) => [['', ' '.repeat(x)], ...r]) : rows;
}

// Vertical arrow: 2 shaft rows + head. Blank until the light arrives.
function vArrow(t0, ms, x = MID) {
  const at = (s) => [['', ' '.repeat(x - 1)], ...s];
  if (ms < t0) return [BLANK, BLANK, BLANK];
  const p = clamp01((ms - t0) / ARROW);
  if (p < 1) {
    const i = Math.min(1, Math.floor(p * 2));
    return [
      at([['dim', '│']]),
      at([[i === 1 ? 'hi' : 'faint', i === 1 ? '■' : '│']]),
      at([['faint', '▼']]),
    ];
  }
  return [at([['dim', '│']]), at([['dim', '│']]), at([['hi', '▼']])];
}

// Materialise a built section row-by-row, top to bottom, as the light hits.
function materialise(rows, ms, t0) {
  return rows.map((r, i) => (ms >= t0 + i * MAT ? r : BLANK));
}

// ── the IG post card ──────────────────────────────────────────────
const CW = 48, CI = CW - 4;

function typedCopy(ms) {
  const t = easeInOut(clamp01((ms - C.typeStart) / (C.typeEnd - C.typeStart)));
  const n = Math.round(t * AD.copy.length);
  const out = [];
  let left = n;
  for (const l of AD.copy.split('\n')) { out.push(l.slice(0, Math.max(0, left))); left -= l.length + 1; }
  return out;
}

function postCard(ms, now) {
  const caret = ms >= C.typeStart && ms < C.typeEnd && Math.floor(now / 480) % 2 === 0 ? '█' : ' ';
  const rows = [];
  const at = (s) => [['', ' '.repeat(CARD_X)], ...s];
  const line = (cls, s) => rows.push(at([['dim', '│ '], [cls, pad(s, CI)], ['dim', ' │']]));

  const frameIn = ms >= C.frame;
  rows.push(at([['dim', (frameIn ? '┌' : ' ') + '─'.repeat(CW - 2) + (frameIn ? '┐' : '')]]));

  const meta = ms >= C.meta;
  line(meta ? '' : 'faint', `${AD.handle} · ${AD.when} · sponsored`);
  rows.push(at([['', '│ '], ['', ' '.repeat(CI)], ['dim', ' │']]));

  const roseShown = Math.floor((ms - C.roseStart) / C.roseStep);
  for (let r = 0; r < ROSE.length; r++) {
    const shown = r < roseShown;
    line(shown ? 'hi' : 'faint', shown ? center(ROSE[r], CI) : ' '.repeat(CI));
  }

  line(meta ? 'dim' : 'faint', `${AD.likes}    ${AD.comments}    share`);
  rows.push(at([['', '│ '], ['', ' '.repeat(CI)], ['dim', ' │']]));

  // Once the light leaves the post, the text region turns accent — it's
  // the same text the next box will show.
  const carried = ms >= T.a1;
  const textCls = carried ? 'acc' : (meta ? 'hi' : 'faint');
  line(textCls, AD.name);

  const typed = typedCopy(ms);
  const done = ms >= C.typeEnd;
  for (let i = 0; i < 4; i++) {
    const l = typed[i] ?? '';
    line(textCls, l + (i === 3 && !done ? caret : ''));
  }
  line(ms >= C.tags ? (carried ? 'acc' : 'dim') : 'faint', AD.tags);
  rows.push(at([['dim', (frameIn ? '└' : ' ') + '─'.repeat(CW - 2) + (frameIn ? '┘' : '')]]));
  return rows;
}

// ── the three pipeline boxes (slim) ───────────────────────────────
function boxBody(ms, t0) {
  // Box 1 carries the post's text verbatim: name, caption, hashtags.
  // Accent = "this is the information the pipeline is processing".
  const b1 = [
    seg('dim', 'what the model reads'), seg('', ''),
    seg('acc', AD.name),
    ...AD.copy.split('\n').map((l) => seg('acc', l)),
    seg('acc', AD.tags),
    seg('', ''),
    seg('faint', '(photo, likes: ignored)'),
  ];

  const embedT = clamp01((ms - t0 - 200) / 1500);
  const shownNums = Math.floor(easeOut(embedT) * VECTOR.length);
  const vRow = (r) => {
    let v = r === 0 ? '[ ' : '   ';
    for (let c = 0; c < 4; c++) {
      const i = r * 4 + c;
      v += i < shownNums ? VECTOR[i].toFixed(2).padStart(6) : '     ·';
    }
    return seg('acc', v.trimEnd() + (r === 2 ? ' ... ]' : ''));
  };
  const b2 = [
    seg('dim', 'words  →  numbers'), seg('', ''),
    seg('', 'a pretrained model turns the ad'), seg('', 'into ONE vector of numbers:'),
    vRow(0), vRow(1), vRow(2),
    seg('dim', 'similar meaning → similar numbers'),
  ];

  const clsT = (i) => clamp01((ms - t0 - 200 - i * 200) / 1000);
  const b3 = [
    seg('dim', 'numbers  →  adult or minor?'), seg('', ''),
    seg('', 'a trained model scores each side:'),
  ];
  LABELS.forEach((l, i) => {
    const p = l.pct * easeOut(clsT(i));
    const win = l === WINNER && clsT(i) >= 1;
    const val = clsT(i) >= 1 ? p.toFixed(2) : ' -- ';
    b3.push([[win ? 'acc' : '', (win ? '►' : ' ') + pad(l.name, 6) + ' '],
      [win ? 'acc' : (clsT(i) >= 1 ? '' : 'faint'), bar(p, 20)], ['', ' ' + val]]);
    b3.push(seg('', ''));
  });
  b3.push(seg('dim', 'binary: the two always sum to 1'));
  return [b1, b2, b3];
}

function resultBox(ms) {
  const t = clamp01((ms - T.result) / 400);
  const rows = [
    '╔' + '═'.repeat(BW - 2) + '╗',
    '║' + center('RESULT', BW - 2) + '║',
    '║' + center(`${WINNER.name}  ·  ${Math.round(WINNER.pct * 100)}% sure`, BW - 2) + '║',
    '║' + center('→ flagged for human review', BW - 2) + '║',
    '╚' + '═'.repeat(BW - 2) + '╝',
  ];
  const n = Math.max(1, Math.round(t * rows.length));
  return rows.map((l, i) => (i < n
    ? [['', ' '.repeat(BOX_X)], ['acc', l]] : BLANK));
}

function scene(ms, now) {
  const t1 = T.a1 + ARROW, t2 = T.a2 + ARROW, t3 = T.a3 + ARROW;
  const state = (t0, tNext) => (ms < t0 ? 'wait' : ms < tNext ? 'on' : 'done');
  const [b1, b2, b3] = boxBody(ms, t1);

  const rows = [BLANK];
  rows.push(...postCard(ms, now));                       // 1 blank + 23 card
  rows.push(BLANK);                                      // 24
  rows.push(...vArrow(T.a1, ms));                        // 25-27
  rows.push(BLANK);                                      // 28
  rows.push(...materialise(box('1 · AD TEXT', b1, state(t1, T.a2)), ms, t1));
  rows.push(BLANK);
  rows.push(...vArrow(T.a2, ms));
  rows.push(BLANK);
  rows.push(...materialise(box('2 · EMBEDDING', b2, state(t2, T.a3)), ms, t2));
  rows.push(BLANK);
  rows.push(...vArrow(T.a3, ms));
  rows.push(BLANK);
  rows.push(...materialise(box('3 · CLASSIFIER', b3, state(t3, T.drop)), ms, t3));
  rows.push(BLANK);

  // drop into the result
  if (ms >= T.drop && ms < T.result) {
    const blink = Math.floor(now / 120) % 2 ? '│' : '■';
    rows.push([['hi', ' '.repeat(MID - 1)], ['hi', blink]]);
    rows.push(BLANK);
  } else if (ms >= T.result) {
    rows.push([['hi', ' '.repeat(MID - 1)], ['hi', '▼']]);
    rows.push(BLANK);
  } else {
    rows.push(BLANK, BLANK);
  }
  rows.push(...materialise(resultBox(ms), ms, T.result));
  rows.push(BLANK);
  rows.push(BLANK);
  rows.push(BLANK);
  return rows;
}

// Rows the pinned narration bar covers at the top of the screen.
export const NARR_ROWS = 3;

// Camera anchor: keep the focused section just under the pinned narration.
// The camera moves when the light ARRIVES, not when it leaves, so the
// departing section (with its accent tie-in) stays on screen while the
// packet travels.
function camTarget(ms, visibleRows) {
  const arrive = [0, T.a1 + ARROW, T.a2 + ARROW, T.a3 + ARROW, T.result];
  let s = 0;
  for (let i = 1; i <= 4; i++) if (ms >= arrive[i]) s = i;
  const maxScroll = Math.max(0, SC.total - visibleRows);
  // Negative = push the frame down so the ad card clears the narration bar.
  if (s === 0) return -NARR_ROWS;
  const top = s === 1 ? SC.box1 : s === 2 ? SC.box2 : s === 3 ? SC.box3 : SC.result;
  return Math.min(maxScroll, Math.max(0, top - 7));
}

export { scene, camTarget };
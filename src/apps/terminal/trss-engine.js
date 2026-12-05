// Data, timing and small pure helpers for the TRSS demo scene; the row
// builders live in trss-scene.js and the DOM glue in trss-demo.js.

// The fictional post: account, copy, numbers — all made up.
export const AD = {
  handle: '@golden_glow',
  when: '12:42',
  name: '* Aurelia *',
  copy: "Escorts & company for dinners,\ngalas & events. LA / OC based.\nElegant · discreet · verified\nDM 'AURELIA' · 555-0142",
  tags: '#escorts #lacompanion #nightlife',
  likes: '♥ 1,284 likes',
  comments: '23 comments',
};
export const VECTOR = [0.81, -0.14, 0.55, -0.30, 0.62, -0.09, 0.51, -0.44, 0.58, 0.11, 0.42, -0.47];
export const LABELS = [ // binary: adult vs minor, winner first
  { name: 'MINOR', pct: 0.87 },
  { name: 'ADULT', pct: 0.13 },
];
export const WINNER = LABELS[0];

// ms since the run started.
export const T = {
  a1: 5100,      // light leaves the post
  a2: 7000,      // light leaves box 1
  a3: 9500,      // light leaves box 2
  drop: 11700,   // light leaves box 3
  result: 12300,
  footer: 13000,
  loop: 14800,
};
export const ARROW = 550;   // light travel time down one arrow
export const MAT = 35;      // ms per row while a block materialises

export const STEPS = ['ig post', '1 · ad text', '2 · embedding', '3 · classifier', 'result'];
export function stepAt(ms) {
  if (ms < T.a1) return 0;
  if (ms < T.a2) return 1;
  if (ms < T.a3) return 2;
  if (ms < T.drop) return 3;
  return 4;
}

export const NARRATION = {
  0: ['THE AD',
    'A fictional sponsored post in the feed. The account, the copy, the numbers — all made up. The classifier reads only the TEXT.'],
  1: ['STEP 1 of 3 · AD TEXT',
    'The ad\'s text goes into the pipeline as plain words.'],
  2: ['STEP 2 of 3 · EMBEDDING',
    'A pretrained language model reads the whole ad and turns it into a vector: a long list of numbers that captures what the text means. Ads with similar meaning end up with similar numbers.'],
  3: ['STEP 3 of 3 · CLASSIFIER',
    'A second model, trained on ads that people had already labeled, reads those numbers and answers one yes/no question: does this ad involve a MINOR or an ADULT?'],
  4: ['RESULT',
    `${Math.round(WINNER.pct * 100)}% likely to involve a ${WINNER.name.toLowerCase()}, so the ad is flagged and sent to a human reviewer. The model sorts the queue; people make the final call.`],
};

// The post's photo, in ASCII.
export const ROSE = [
  '           ▄▄███▄▄         ',
  '         ▄█████████▄       ',
  '         ███▀█▀▀█▀███      ',
  '         ████ ▄▄▄ ███      ',
  '          ▀███▀▀▀███▀      ',
  '            ▀▀█▀▀          ',
  '      ▄▄▄▄▄   █   ▄▄▄▄▄    ',
  '     ▐██████▌ █ ▐██████▌   ',
  '      ▀▀▀▀▀▀  █  ▀▀▀▀▀▀    ',
  '              █            ',
  '          ▄▄▄▄█▄▄▄▄        ',
];

export const easeInOut = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const pad = (s, w) => { s = String(s); return s.length >= w ? s.slice(0, w) : s + ' '.repeat(w - s.length); };
export const center = (s, w) => { s = String(s); if (s.length >= w) return s.slice(0, w); const l = Math.floor((w - s.length) / 2); return ' '.repeat(l) + s + ' '.repeat(w - l - s.length); };
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const span = (cls, s) => (cls ? `<span class="${cls}">${esc(s)}</span>` : esc(s));
export const bar = (pct, w) => { const f = Math.round(pct * w); return '█'.repeat(f) + '░'.repeat(w - f); };

// A "row" is an array of [cssClass, text] segments; rows render to one HTML line each.
export const seg = (cls, s) => [[cls, s]];
export const BLANK = seg('', '');
export const rowHtml = (row) => row.map(([c, s]) => span(c, s)).join('');
export const rowLen = (row) => row.reduce((n, [, s]) => n + s.length, 0);

export const BW = 40;            // box width
export const IN = BW - 4;        // text width inside a box
export const SCENE_W = 72;       // full scene width (footer sets it)
export const CARD_X = Math.floor((SCENE_W - 48) / 2);
export const BOX_X = Math.floor((SCENE_W - BW) / 2);
export const MID = Math.floor(SCENE_W / 2);

// IG post card beats.
export const C = {
  frame: 400,
  roseStart: 450, roseStep: 60,
  meta: 1500,
  typeStart: 1900, typeEnd: 4100,
  tags: 4300,
};

// Scene row map (fixed heights → camera anchors).
export const SC = {
  card: 1,                      // after one leading blank row
  arrow1: 25,
  box1: 29, box1H: 12,
  arrow2: 42,
  box2: 46, box2H: 10,
  arrow3: 57,
  box3: 61, box3H: 10,
  drop: 72,
  result: 74, resultH: 5,
  footer: 80,
  total: 82,
};

// Fallback width/height ratio of one monospace character.
export const CHAR_PX = 0.60;
export function measureCharRatio(fontFamily) {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `100px ${fontFamily}`;
  return ctx.measureText('M').width / 100 || CHAR_PX;
}
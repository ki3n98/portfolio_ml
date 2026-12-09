// VeriFace check-in kiosk scene. Same SDF-raster idiom as dd-scene.js:
// signed-distance shapes rasterised to an ASCII density ramp, so the person
// walks and breathes continuously. Plays once, settles on T.end.
import { span, clamp01, easeOut, easeInOut } from './trss-engine.js';

// Threshold (cos ≥ 0.5) and embedding size (512-d) mirror
// src/data/project-details.js → VeriFace. Roster members other than K. Pham
// are fictional co-attendees; cos values are illustrative.
export const THRESHOLD = 0.5, DIMS = 512;
const FACE_CONF = 0.98;
export const ROSTER = [
  { name: 'K.PHAM', cos: 0.87 },
  { name: 'M.TRAN', cos: 0.42 },
  { name: 'R.LEE', cos: 0.31 },
  { name: 'A.DUONG', cos: 0.24 },
];
export const MATCH = ROSTER[0];

export const T = {
  arrive: 2400, detect: 3000, crop: 3900, emb: 4600,
  match: 6000, push: 9600, checkin: 10400, end: 13000,
};

export const W = 90;
const IN_ROWS = 30;
export const ROWS = IN_ROWS + 5;
const HUD1 = IN_ROWS + 3, HUD2 = IN_ROWS + 4;
const AY = 2.3;               // cells are ~2.3x taller than wide
const SC = 1.25;              // cells per world unit
const cx = (x) => Math.round(x * SC), cy = (y) => Math.round(y * SC / AY);
const RAMP = ' .:-=+*#%@';
const SHIRT = ' .,:;i!lI';

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (ms, a, b) => easeInOut(clamp01((ms - a) / (b - a)));
function rnd(n) {
  n = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B);
  n ^= n >>> 13;
  return ((n >>> 0) % 1000) / 1000;
}

// ---- shading: one light from upper left ----
const LV = (() => { const v = [-0.5, -0.6, 0.62], n = Math.hypot(...v); return v.map(c => c / n); })();
const lit = (u, v) => {
  const nz = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  return 0.25 + 0.75 * Math.max(0, LV[0] * u + LV[1] * v + LV[2] * nz);
};
function ellipseDist(x, y, cx, cy, rx, ry) {
  const u = (x - cx) / rx, v = (y - cy) / ry, k = Math.hypot(u, v);
  if (k < 1e-6) return -Math.min(rx, ry);
  return (k - 1) * k / Math.hypot(u / rx, v / ry);
}
const ellipse = (cx, cy, rx, ry, b, cls) => ({
  sd: (x, y) => ellipseDist(x, y, cx, cy, rx, ry),
  sh: (x, y) => lit((x - cx) / rx, (y - cy) / ry), b, cls,
});
function capsule(a, c, r, b, cls) {
  const dx = c.x - a.x, dy = c.y - a.y, ll = dx * dx + dy * dy || 1;
  const off = (x, y) => {
    const t = clamp01(((x - a.x) * dx + (y - a.y) * dy) / ll);
    return [x - (a.x + dx * t), y - (a.y + dy * t)];
  };
  return {
    sd: (x, y) => { const [ox, oy] = off(x, y); return Math.hypot(ox, oy) - r; },
    sh: (x, y) => { const [ox, oy] = off(x, y); return lit(ox / r, oy / r); }, b, cls,
  };
}
const rbox = (cx, cy, hw, hh, rad, b, cls) => ({
  sd: (x, y) => {
    const qx = Math.abs(x - cx) - hw + rad, qy = Math.abs(y - cy) - hh + rad;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
  },
  sh: (x, y) => { const u = (x - cx) / hw, v = (y - cy) / hh; return lit(u ** 3 * 0.95, v ** 3 * 0.95); }, b, cls,
});

// ---- pose over time ----
const PX = 30;                 // world x of the person once centred
const walkX = (ms) => lerp(-18, PX, ease(ms, 200, T.arrive));
const settled = (ms) => ms >= T.arrive;

// ---- grid ----
const blank = () => Array.from({ length: ROWS }, () => Array(W).fill(null));
function put(g, x, y, str, cls = '') {
  for (let i = 0; i < str.length; i++) {
    const X = x + i;
    if (X >= 0 && X < W && y >= 0 && y < ROWS) g[y][X] = [str[i], cls];
  }
}
function render(g) {
  return g.map(row => {
    let out = '', cls = null, buf = '';
    for (let i = 0; i < W; i++) {
      const c = row[i], k = c ? c[1] : '';
      if (k !== cls) { if (buf) out += span(cls, buf); buf = ''; cls = k; }
      buf += c ? c[0] : ' ';
    }
    return out + (buf ? span(cls, buf) : '');
  }).join('\n');
}

const SX = [0.25, 0.75], SY = [1 / 6, 0.5, 5 / 6];
function raster(g, shapes) {
  for (let r = 1; r <= IN_ROWS; r++) {
    for (let c = 1; c < W - 1; c++) {
      let sum = 0, inner = 0, rim = 0, top = -1;
      const votes = new Array(shapes.length).fill(0);
      for (const sx of SX) for (const sy of SY) {
        const x = (c + sx) / SC, y = (r + sy) * AY / SC;
        for (let i = shapes.length - 1; i >= 0; i--) {
          const s = shapes[i], d = s.sd(x, y);
          if (d > 0) continue;
          if (d > -(s.e ?? 0.8)) rim++;
          else { sum += s.b * s.sh(x, y); inner++; votes[i]++; }
          break;
        }
      }
      if (inner + rim < 2) continue;
      if (rim > inner) { g[r][c] = [' ', '']; continue; }
      for (let i = 0; i < votes.length; i++) if (top < 0 || votes[i] > votes[top]) top = i;
      const s = shapes[top], ramp = s.ramp || RAMP;
      const idx = Math.max(Math.min(3, ramp.length - 1), Math.min(ramp.length - 1, Math.round((sum / inner) * (ramp.length - 1))));
      g[r][c] = [ramp[idx], s.cls];
    }
  }
}

function box(g, x0, y0, x1, y1, cls, label, dashed) {
  const h = dashed ? '-' : '─', v = dashed ? ':' : '│';
  put(g, x0, y0, '┌' + h.repeat(x1 - x0 - 1) + '┐', cls);
  put(g, x0, y1, '└' + h.repeat(x1 - x0 - 1) + '┘', cls);
  for (let y = y0 + 1; y < y1; y++) { put(g, x0, y, v, cls); put(g, x1, y, v, cls); }
  if (label) put(g, x0 + 1, y0, ` ${label} `, cls);
}

// classroom wall: floor line only — an empty whiteboard just read as a blank box
function room(g) {
  for (let x = 1; x < W - 1; x++) put(g, x, 27, '─', 'faint');
}

// roster/panel geometry, shared by draw and cos scheduling
const EX = 59, EW = 29; // panel x0, width (x0 + EW is the right edge)
const EMB_Y = 3;
// what FaceNet actually outputs is a 512-number vector, so the panel shows
// signed components — a noise ramp nobody can read taught nothing
const EMB_VALS = Array.from({ length: 12 }, (_, i) => {
  const v = rnd(i * 97 + 3) * 2 - 1;
  return `${v < 0 ? '-' : '+'}${Math.abs(v).toFixed(2)}`;
});
const EMB_LINES = [
  ['dim', ' face → 512 numbers:'],
  ['hi', ` ${EMB_VALS.slice(0, 4).join(' ')}`],
  ['hi', ` ${EMB_VALS.slice(4, 8).join(' ')}`],
  ['hi', ` ${EMB_VALS.slice(8, 12).join(' ')}`],
  ['dim', '  … +500 more · L2-norm'],
];
const EMB_BOTTOM = EMB_Y + EMB_LINES.length + 1;
const ROS_Y = EMB_BOTTOM + 3;
// each roster row starts counting up here, staggered by index
const cosStart = (i) => T.match + i * 450;
const cosDone = (i) => cosStart(i) + 450;
export function bestCos(ms) {
  const t = easeOut(clamp01((ms - cosStart(0)) / 900));
  return MATCH.cos * t;
}
// the match bar is full when the winner's count-up finishes; everything that
// singles out K.PHAM lights up at that moment, not before
const MATCH_AT = cosStart(0) + 900;
function cosAt(ms, i) {
  if (ms < cosStart(i)) return null;
  const jitter = (rnd(Math.floor(ms / 250) + i * 17) - 0.5) * 0.015;
  return clamp01(ROSTER[i].cos * easeOut(clamp01((ms - cosStart(i)) / 450)) + jitter);
}

// ASCII-only ramp: block glyphs fall back to a different-width font in some
// browsers and the strip overflows the panel grid
export function scene(ms) {
  const g = blank();
  const frameNo = Math.floor(ms / 41.7);
  const px = walkX(ms);
  const done = settled(ms);
  const bob = done ? 0.35 * Math.sin(ms / 420) + 0.2 * Math.sin(ms / 160) : 0.5 * Math.sin(ms / 130);
  const h = { x: px, y: 17 + bob * 0.5 };

  room(g);
  raster(g, [
    { ...rbox(px, 45, 14.5, 14, 8, 0.75, 'dim'), ramp: SHIRT }, // torso
    capsule({ x: h.x, y: h.y + 2 }, { x: px, y: 33 }, 3.2, 0.8, ''), // neck
    ellipse(h.x - 6.7, h.y + 0.8, 1.3, 2.3, 0.8, ''),
    ellipse(h.x + 6.7, h.y + 0.8, 1.3, 2.3, 0.8, ''),
    { ...ellipse(h.x, h.y - 1.4, 7.1, 7.6, 0.9, 'dim'), e: 0.5 },  // hair
    { ...ellipse(h.x, h.y + 1, 6.3, 7.3, 0.8, ''), e: 0.4 },       // face
  ]);

  // face: carve sockets so the eyes read against the shaded skin
  const ex = cx(h.x), ey = cy(h.y + 0.6);
  const blink = ms % 2900 < 130;
  for (const s of [-1, 1]) {
    put(g, ex + s * 3 - 1, ey, '   ');
    put(g, ex + s * 3, ey, blink ? '─' : '●', 'hi');
  }
  put(g, ex, ey + 2, ':', 'dim');
  put(g, ex - 1, ey + 4, '───', 'dim');

  for (let i = 0; i < 3; i++) { // sensor noise
    const nx = 2 + Math.floor(rnd(frameNo * 7 + i) * (W - 4));
    const ny = 1 + Math.floor(rnd(frameNo * 13 + i + 99) * IN_ROWS);
    if (!g[ny][nx]) g[ny][nx] = ['·', 'faint'];
  }

  // ---- MTCNN overlay: box tracks a slightly stale pose, like a real tracker ----
  if (ms >= T.detect) {
    const lag = { x: walkX(Math.max(0, ms - 80)), y: 17 };
    const lx = cx(lag.x), ly = cy(lag.y + 1);
    const conf = FACE_CONF * easeOut(clamp01((ms - T.detect) / 400)) + (rnd(Math.floor(frameNo / 8)) - 0.5) * 0.01;
    const bw = Math.round(6.3 * SC) + 2, bh = Math.round(7.3 * SC / AY) + 2;
    box(g, lx - bw, ly - bh, lx + bw, ly + bh, 'acc', `face ${conf.toFixed(2)}`, false);
    if (ms >= T.crop) {
      for (let x = lx - bw - 4; x <= lx - bw + 21; x++) g[ly + bh + 1][x] = [' ', ''];
      put(g, lx - bw, ly + bh + 1, ' mtcnn · crop 160×160', 'dim');
    }
  }

  // ---- embedding panel: rows cascade in as the vector is computed ----
  if (ms >= T.emb) {
    const t = ms - T.emb;
    put(g, EX, EMB_Y, '┌─ FACENET · EMBED ─' + '─'.repeat(EW - 18) + '┐', 'dim');
    EMB_LINES.forEach(([cls, s], i) => {
      if (t < 140 + i * 170) return;
      put(g, EX, EMB_Y + 1 + i, '│', 'dim');
      put(g, EX + EW, EMB_Y + 1 + i, '│', 'dim');
      put(g, EX + 1, EMB_Y + 1 + i, s, cls);
    });
    for (let y = 1; y <= EMB_LINES.length; y++) {
      put(g, EX, EMB_Y + y, '│', 'dim');
      put(g, EX + EW, EMB_Y + y, '│', 'dim');
    }
    if (t >= 140 + (EMB_LINES.length - 1) * 170) {
      put(g, EX, EMB_BOTTOM, '└' + '─'.repeat(EW - 1) + '┘', 'dim');
      put(g, EX + Math.floor(EW / 2), EMB_BOTTOM + 1, '▼', 'faint');
    }
  }

  // ---- roster panel: cos count-ups, staggered, winner locks first ----
  if (ms >= T.match) {
    put(g, EX, ROS_Y, '┌─ ROSTER · cos ─' + '─'.repeat(EW - 14) + '┐', 'dim');
    ROSTER.forEach((r, i) => {
      const c = cosAt(ms, i);
      if (c == null) return;
      const win = i === 0 && ms >= MATCH_AT;
      const cls = win ? 'acc' : c >= THRESHOLD ? 'hi' : 'dim';
      const line = ` ${r.name.padEnd(9)} ${c.toFixed(2)}${win ? ' ◀ match' : ''}`;
      put(g, EX + 1, ROS_Y + 1 + i, line.padEnd(EW - 2), cls);
    });
    const div = ` ${THRESHOLD.toFixed(2)} `;
    put(g, EX, ROS_Y + ROSTER.length + 1,
      '├' + '─'.repeat(9) + div + '─'.repeat(EW - 12 - div.length) + '┤', 'faint');
    put(g, EX, ROS_Y + ROSTER.length + 2, '└' + '─'.repeat(EW - 1) + '┘', 'dim');
  }

  // ---- WebSocket push + check-in stamp ----
  // the stamp panel replaces whatever the torso drew in that region
  if (ms >= T.push) {
    for (let y = 18; y <= 25; y++) for (let x = 5; x <= 47; x++) g[y][x] = [' ', ''];
    put(g, 8, 19, ' ▸ ws push → session dashboard', 'faint');
  }
  if (ms >= T.checkin) {
    const flash = ms < T.checkin + 900 && (ms - T.checkin) % 400 < 240;
    const sec = clockAt(ms);
    box(g, 7, 20, 44, 24, flash ? 'hi' : 'acc', ' ✓ CHECK-IN', false);
    put(g, 9, 22, ' K. PHAM', flash ? 'hi' : 'acc');
    put(g, 9, 23, `   present · ${sec}`, 'dim');
  }

  // ---- camera chrome ----
  const tc = clockAt(ms), dot = ms % 1200 < 700 ? '●' : '○';
  const head = '┌─ CHECK-IN CAM 01 · VERIFACE ', tail = ` ${tc} ${dot} REC ─┐`;
  put(g, 0, 0, head + '─'.repeat(W - head.length - tail.length) + tail, 'dim');
  put(g, 0, IN_ROWS + 1, '└' + '─'.repeat(W - 2) + '┘', 'dim');
  for (let y = 1; y <= IN_ROWS; y++) { put(g, 0, y, '│', 'dim'); put(g, W - 1, y, '│', 'dim'); }

  const cos = bestCos(ms);
  const model = `MTCNN→FaceNet · cos≥${THRESHOLD.toFixed(2)}`;
  const rosterLine = ROSTER.map((r, i) => {
    const c = cosAt(ms, i);
    return `${r.name} ${c == null ? '--' : c.toFixed(2)}`;
  }).join('   ');
  put(g, 1, HUD1, ` ► cos  ${rosterLine}`.padEnd(W - 2 - model.length), 'dim');
  // only the winner stays lit in the HUD strip, same as the roster panel
  const wCos = cosAt(ms, 0);
  put(g, 9, HUD1, `${MATCH.name} ${wCos == null ? '--' : wCos.toFixed(2)}`,
    ms >= MATCH_AT ? 'acc' : 'dim');
  put(g, W - 1 - model.length, HUD1, model, 'dim');

  const BW = 30, fill = Math.round(clamp01(cos) * BW), tick = Math.round(THRESHOLD * BW);
  put(g, 1, HUD2, ' match |', 'dim');
  put(g, 9, HUD2, '█'.repeat(fill), cos >= THRESHOLD ? 'acc' : 'hi');
  put(g, 9 + tick, HUD2, '┊', 'warn');
  put(g, 9 + fill, HUD2, '░'.repeat(Math.max(0, BW - fill)), 'faint');
  put(g, 9 + BW, HUD2, `| ${cos.toFixed(2)} / ${THRESHOLD.toFixed(2)}`, 'dim');
  const status = ms >= T.checkin ? ' CHECKED IN ' : ms >= MATCH_AT ? ' MATCHED   '
    : ms >= T.match ? ' SCORING   ' : ms >= T.emb ? ' EMBEDDING ' : ms >= T.detect ? ' SCANNING  ' : ' STANDBY   ';
  const scls = ms >= T.checkin ? 'acc' : ms >= T.detect ? 'hi' : 'dim';
  put(g, W - 1 - status.length, HUD2, status, scls);

  return render(g);
}

// kiosk clock: starts 09:13:52 so the check-in stamp lands on 09:14
const CLOCK0 = 9 * 3600 + 13 * 60 + 52;
function clockAt(ms) {
  const s = CLOCK0 + Math.floor(ms / 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

export const PHASES = ['standby', 'detect', 'embed', 'match', 'check-in'];
export function phaseIdx(ms) {
  if (ms < T.detect) return 0;
  if (ms < T.emb) return 1;
  if (ms < T.match) return 2;
  if (ms < T.checkin) return 3;
  return 4;
}
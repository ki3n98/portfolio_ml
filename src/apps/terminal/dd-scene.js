// In-cabin camera scene for the exp 2 detail demo. Bodies are signed-distance
// shapes rasterised to an ASCII density ramp, so limbs move continuously
// instead of swapping hand-drawn frames.
import { esc, span, clamp01, easeOut, easeInOut } from './trss-engine.js';

// Benchmark numbers mirror the bullet copy in experience.js.
export const FPS = 86.1, MMAP = '0.604';
// Confidences are illustrative (nothing in the paper pins exact values).
const PHONE_CONF = 0.93, PHONE_FLAT_CONF = 0.41;
const LIMIT = 2.0; // seconds of phone-in-hand before the alert fires

export const T = {
  buzz: 2600, glance: 3000, glanceEnd: 3500,
  reach: 4200, grab: 5100, up: 6200,
  down: 9600, rest: 10500, back: 11400,
  loop: 13600,
};

export const W = 90;
const IN_ROWS = 33;
export const ROWS = IN_ROWS + 5;
const HUD1 = IN_ROWS + 3, HUD2 = IN_ROWS + 4;
// World units per text row: cells are ~2.3x taller than wide, so shapes are
// authored in column units and rows are scaled to keep circles round.
const AY = 2.3;
const SC = 1.25; // cells per world unit
const cx = (x) => Math.round(x * SC), cy = (y) => Math.round(y * SC / AY);
const RAMP = ' .:-=+*#%@';
const SHIRT = ' .,:;i!lI';   // dark fabric: sparse, thin glyphs
const RUBBER = ' ░▒▓█';     // wheel rim: solid blocks read in front of everything

const lerp = (a, b, t) => a + (b - a) * t;
const lp = (p, q, t) => ({ x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) });
const ease = (ms, a, b) => easeInOut(clamp01((ms - a) / (b - a)));
function rnd(n) {
  n = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B);
  n ^= n >>> 13;
  return ((n >>> 0) % 1000) / 1000;
}

// ---- shading: one light from the side window, upper left ----
const LV = (() => { const v = [-0.5, -0.6, 0.62], n = Math.hypot(...v); return v.map(c => c / n); })();
const lit = (u, v) => {
  const nz = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  return 0.25 + 0.75 * Math.max(0, LV[0] * u + LV[1] * v + LV[2] * nz);
};

// first-order distance to an ellipse: (k - 1) / |grad k|, so edge bands keep
// an even width all the way round instead of fattening along the long axis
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
// steering-wheel rim: an elliptical tube seen from the dash
const ring = (cx, cy, rx, ry, th, b, cls) => ({
  // ellipseDist is normalized; scale the band back to world units or the
  // "ring" swallows the whole ellipse interior
  sd: (x, y) => Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry) - th,
  sh: (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry, k = Math.hypot(u, v) || 1;
    const d = ellipseDist(x, y, cx, cy, rx, ry), o = clamp01(Math.abs(d) / th) * Math.sign(d);
    return lit(o * u / k, o * v / k);
  }, b, cls,
});

// two-bone IK; `side` picks which way the elbow bends
function ik(s, h, l1, l2, side) {
  const dx = h.x - s.x, dy = h.y - s.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), 1e-3), l1 + l2 - 1e-3);
  const a = Math.atan2(dy, dx) + side * Math.acos(clamp01((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  return { x: s.x + Math.cos(a) * l1, y: s.y + Math.sin(a) * l1 };
}

// ---- pose over time ----
const WHEEL = { x: 26, y: 54, rx: 14.5, ry: 6.5 };
const P_REST = { x: 52, y: 51 };            // phone on the console
const H_REST = { x: 51, y: 52.5 };          // hand when gripping it there
const H_UP = { x: 38, y: 44 };              // hand holding it up at chest height
const rim = (deg, a) => ({ x: WHEEL.x + WHEEL.rx * Math.cos(deg * Math.PI / 180 + a), y: WHEEL.y + WHEEL.ry * Math.sin(deg * Math.PI / 180 + a) });

function gazeAt(ms) {
  if (ms >= T.glance && ms < T.glanceEnd) return 'side';
  if (ms >= T.reach && ms < T.reach + 500) return 'side';
  if (ms >= T.reach + 500 && ms < T.down + 300) return 'down';
  if (ms >= T.down + 300 && ms < T.rest) return 'side';
  return 'road';
}

// seconds the phone has been detected in hand; drains fast once it is set
// down so the alert ends with the gesture, not seconds after it
const inHand = (ms) => ms >= T.grab + 200 && ms < T.rest;
function inHandAt(ms) {
  let t = 0;
  for (let s = 0; s < ms; s += 20) t = inHand(s) ? t + 0.02 : Math.max(0, t - 0.25);
  return t;
}
export const ALERT_AT = (() => { let s = 0; while (inHandAt(s) < LIMIT && s < T.loop) s += 20; return s; })();
// The frame the demo settles on after the pass: alert box up, timer bar
// full, phone still in hand.
export const SETTLE_MS = ALERT_AT + 900;

function pose(ms) {
  const oneHand = ms >= T.reach && ms < T.back;
  const wa = (0.05 + (oneHand ? 0.07 : 0)) * Math.sin(ms / 640) + 0.02 * Math.sin(ms / 230);
  const gripL = rim(205, wa), gripR = rim(-25, wa);

  const lean = ms < T.reach ? 0
    : ms < T.grab ? 2.5 * ease(ms, T.reach, T.grab)
    : ms < T.up ? lerp(2.5, 0.8, ease(ms, T.grab + 200, T.up))
    : ms < T.down ? 0.8
    : ms < T.rest ? lerp(0.8, 2.5, ease(ms, T.down, T.rest))
    : 2.5 * (1 - ease(ms, T.rest + 150, T.back));
  const tilt = ms < T.down ? ease(ms, T.grab + 200, T.up) : 1 - ease(ms, T.down, T.down + 500);

  // the reach arcs up and over the rim
  const arc = (t) => ({ y: -5 * Math.sin(Math.PI * t) });
  let hand, held = false;
  if (ms < T.reach || ms >= T.back) hand = gripR;
  else if (ms < T.grab) { const t = ease(ms, T.reach, T.grab); hand = lp(gripR, H_REST, t); hand.y += arc(t).y; }
  else if (ms < T.grab + 200) hand = H_REST;
  else if (ms < T.up) { held = true; hand = lp(H_REST, H_UP, ease(ms, T.grab + 200, T.up)); }
  else if (ms < T.down) { held = true; hand = { x: H_UP.x + 0.3 * Math.sin(ms / 310), y: H_UP.y + 0.5 * Math.sin(ms / 150) }; }
  else if (ms < T.rest) { held = true; hand = lp(H_UP, H_REST, ease(ms, T.down, T.rest)); }
  else if (ms < T.rest + 150) hand = H_REST;
  else { const t = ease(ms, T.rest + 150, T.back); hand = lp(H_REST, gripR, t); hand.y += arc(t).y; }

  const bob = 0.45 * Math.sin(ms / 260) + 0.25 * Math.sin(ms / 97);
  const gaze = gazeAt(ms);
  const head = { x: 26 + lean * 0.8 + tilt * 1.6 + (gaze === 'side' ? 0.6 : 0), y: 17 + tilt * 2.8 + bob * 0.6 };
  const upright = held && ((ms < T.down && ms > lerp(T.grab + 200, T.up, 0.35)) || (ms >= T.down && ms < lerp(T.down, T.rest, 0.6)));
  const phone = held ? { x: hand.x, y: hand.y - (upright ? 6.8 : 1.5) } : P_REST;
  return { wa, gripL, hand, held, upright, phone, lean, tilt, head, gaze, bob };
}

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
          // a dark rim at every edge keeps overlapping parts separable
          if (d > -(s.e ?? 0.8)) rim++;
          else { sum += s.b * s.sh(x, y); inner++; votes[i]++; }
          break;
        }
      }
      if (inner + rim < 2) continue; // under a third covered: leave the background
      if (rim > inner) { g[r][c] = [' ', '']; continue; }
      for (let i = 0; i < votes.length; i++) if (top < 0 || votes[i] > votes[top]) top = i;
      const s = shapes[top], ramp = s.ramp || RAMP;
      // floor the density so dark limbs read as connected texture, not gaps
      const idx = Math.max(Math.min(3, ramp.length - 1), Math.min(ramp.length - 1, Math.round((sum / inner) * (ramp.length - 1))));
      g[r][c] = [ramp[idx], s.cls];
    }
  }
}

// side window behind the driver: scenery scrolls past at two speeds
function windowView(g, ms) {
  const x0 = 3, x1 = 56, y0 = 2, y1 = 11;
  const right = (y) => x1 - Math.floor((y - y0) / 2);
  put(g, x0 - 1, y0 - 1, '┌' + '─'.repeat(x1 - x0 + 1) + '┐', 'faint');
  for (let y = y0; y <= y1; y++) { put(g, x0 - 1, y, '│', 'faint'); put(g, right(y) + 1, y, '/', 'faint'); }
  const inside = (x, y) => x >= x0 && x <= right(y);
  const hills = '   ^^^    ^^     ^^^^   ^     ';
  const hOff = Math.floor(ms * 0.004);
  for (let x = x0; x <= x1; x++) {
    const ch = hills[(x + hOff) % hills.length];
    if (ch !== ' ' && inside(x, 7)) put(g, x, 7, ch, 'faint');
    if (inside(x, 10)) put(g, x, 10, (x + Math.floor(ms * 0.035)) % 7 < 4 ? '─' : ' ', 'faint');
  }
  for (let k = 0; k < 3; k++) {
    const px = x0 + ((Math.floor(ms * 0.024) + k * 20) % 60) - 3;
    for (let y = 3; y <= 9; y++) if (inside(px, y)) put(g, px, y, y === 3 ? '┬' : '│', 'dim');
  }
}

function box(g, x0, y0, x1, y1, cls, label, dashed) {
  const h = dashed ? '-' : '─', v = dashed ? ':' : '│';
  put(g, x0, y0, '┌' + h.repeat(x1 - x0 - 1) + '┐', cls);
  put(g, x0, y1, '└' + h.repeat(x1 - x0 - 1) + '┘', cls);
  for (let y = y0 + 1; y < y1; y++) { put(g, x0, y, v, cls); put(g, x1, y, v, cls); }
  if (label) put(g, x0 + 1, y0, ` ${label} `, cls);
}

const PHONE_UP = ['┌───┐', '│▓▓▓│', '│▓▓▓│', '│▓▓▓│', '└─·─┘'];
const PHONE_FLAT = ['------', '│▓▓▓▓│'];
function phoneCells(p) {
  const art = p.upright ? PHONE_UP : PHONE_FLAT;
  const x = cx(p.phone.x) - Math.floor(art[0].length / 2), y = cy(p.phone.y) - Math.floor(art.length / 2);
  return { art, x, y, x1: x + art[0].length - 1, y1: y + art.length - 1 };
}

export function scene(ms) {
  const g = blank();
  const frameNo = Math.floor(ms / 41.7);
  const p = pose(ms);
  const held = inHandAt(ms);
  const alert = held >= LIMIT;
  const flash = alert && (ms - ALERT_AT) % 600 < 380;

  windowView(g, ms);
  // centre console under the passenger side
  put(g, 57, 27, '┌' + '─'.repeat(30) + '┐', 'faint');
  for (let y = 28; y <= IN_ROWS; y++) { put(g, 57, y, '│', 'faint'); put(g, 88, y, '│', 'faint'); }

  const bx = p.lean;
  const sL = { x: 15 + bx * 0.6, y: 33 }, sR = { x: 37 + bx, y: 33 };
  const elbowL = ik(sL, p.gripL, 12, 12, 1);
  const elbowR = ik(sR, p.hand, 12, 12.5, -1);
  const h = p.head;
  const spokes = [180, 0, 90].map(d => ({ ...capsule(WHEEL, rim(d, p.wa), 0.8, 0.7, 'dim'), e: 0.2, ramp: RUBBER }));
  const sleeve = (a, b) => ({ ...capsule(a, b, 2.4, 1, ''), e: 0.6, ramp: SHIRT });
  const fore = (a, b) => ({ ...capsule(a, b, 2.1, 0.95, ''), e: 0.6 });
  raster(g, [
    rbox(26, 15, 9, 6.5, 4, 0.35, 'faint'),                        // headrest
    rbox(26, 45, 15, 14, 6, 0.3, 'faint'),                         // seat back
    { ...rbox(26 + bx * 0.7, 46, 12.5, 14, 8, 0.75, 'dim'), ramp: SHIRT }, // torso
    { ...capsule({ x: 34 + bx, y: 33 }, { x: 18 + bx * 0.5, y: 59 }, 1.2, 1, 'dim'), e: 0.35, ramp: ' ▒▒▒▒' }, // seatbelt
    capsule({ x: h.x, y: h.y + 2 }, { x: 26 + bx * 0.7, y: 33 }, 3.2, 0.8, ''), // neck
    ellipse(h.x - 6.7, h.y + 0.8, 1.3, 2.3, 0.8, ''),
    ellipse(h.x + 6.7, h.y + 0.8, 1.3, 2.3, 0.8, ''),
    { ...ellipse(h.x, h.y - 1.4, 7.1, 7.6, 0.9, 'dim'), e: 0.5 },  // hair
    { ...ellipse(h.x, h.y + 1, 6.3, 7.3, 0.8, ''), e: 0.4 },       // face
    ...spokes,
    { ...ellipse(WHEEL.x, WHEEL.y, 2.8, 1.9, 0.9, 'dim'), e: 0.4, ramp: RUBBER },
    { ...ring(WHEEL.x, WHEEL.y, WHEEL.rx, WHEEL.ry, 2.0, 1, 'hi'), e: 0.45, ramp: RUBBER },
    sleeve(sL, elbowL), fore(elbowL, p.gripL),
    { ...ellipse(p.gripL.x, p.gripL.y, 2.1, 2.4, 1, 'hi'), e: 0.5 },
    sleeve(sR, elbowR), fore(elbowR, p.hand),
    { ...ellipse(p.hand.x, p.hand.y, 2.1, 2.4, 1, 'hi'), e: 0.5 },
  ]);

  // face: carve sockets so the eyes read against the shaded skin
  const ex = cx(h.x), ey = cy(h.y + 0.6);
  const blink = p.gaze === 'road' && ms % 2900 < 130;
  const eye = blink ? '─' : p.gaze === 'down' ? '-' : '●';
  const dx = p.gaze === 'side' ? 1 : 0;
  for (const s of [-1, 1]) {
    put(g, ex + s * 3 - 1, ey, '   ');
    put(g, ex + s * 3 + (blink ? 0 : dx), ey, eye, 'hi');
  }
  put(g, ex + dx, ey + 2, ':', 'dim');
  put(g, ex - 1 + dx, ey + 4, '───', 'dim');

  // phone: buzzes on the console, lights up, then rides in the hand
  const ph = phoneCells(p);
  const buzzing = !p.held && ms >= T.buzz && ms < T.grab && (ms - T.buzz) % 1300 < 800;
  const jit = buzzing && frameNo % 2 ? 1 : 0;
  const lit2 = ms >= T.buzz && ms < T.back + 800;
  const drawPhone = () => ph.art.forEach((row, i) => {
    for (let k = 0; k < row.length; k++) {
      const ch = row[k], screen = ch === '▓';
      const glyph = !screen ? ch : !lit2 ? '░' : p.upright && rnd(frameNo * 31 + i * 7 + k) < 0.18 ? '▒' : ch;
      put(g, ph.x + k + jit, ph.y + i, glyph, screen && lit2 ? 'hi' : 'dim');
    }
  });

  for (let i = 0; i < 3; i++) { // sensor noise
    const nx = 2 + Math.floor(rnd(frameNo * 7 + i) * (W - 4));
    const ny = 1 + Math.floor(rnd(frameNo * 13 + i + 99) * IN_ROWS);
    if (!g[ny][nx]) g[ny][nx] = ['·', 'faint'];
  }

  // detector overlay: boxes track a slightly stale pose, like a real tracker
  const lag = pose(Math.max(0, ms - 80));
  const jx = rnd(Math.floor(ms / 250)) < 0.25 ? 1 : 0;
  const hot = alert ? (flash ? 'warn' : 'dim') : 'acc';

  // the phone object is on the console the whole loop, so the detector scores
  // it at idle between grabs; the tracked value jitters slightly to stay live
  const phIdle = 0.38 + rnd(Math.floor(frameNo / 8) + 5) * 0.09;
  let phConf = phIdle;
  if (ms >= T.buzz && ms < T.back) {
    const base = p.held ? PHONE_CONF : PHONE_FLAT_CONF;
    const ramp = p.held ? clamp01((ms - T.grab - 200) / 500) : clamp01((ms - T.buzz) / 500);
    phConf = phIdle + (base - phIdle) * easeOut(ramp) + (rnd(Math.floor(frameNo / 8) + 13) - 0.5) * 0.02;
  }
  // box stays on for the whole loop: the phone object never leaves frame, so
  // the overlay can't vanish while the HUD keeps scoring it
  const lc = phoneCells(lag);
  box(g, lc.x - 2 + jx, lc.y - 1, lc.x1 + 2 + jx, lc.y1 + 1, p.held ? hot : 'dim', `phone ${phConf.toFixed(2)}`, !p.held);
  drawPhone(); // over its lagging box, which trails by a cell or two in fast moves
  if (buzzing) { // drawn after the box so its edges don't eat the ripples
    const w = frameNo % 4 < 2 ? 1 : 2;
    put(g, ph.x - 2 - w, ph.y + 1, w > 1 ? '((' : ' (', 'hi');
    put(g, ph.x1 + 3, ph.y + 1, w > 1 ? '))' : ') ', 'hi');
  }


  if (alert) {
    const bc = flash ? 'warn' : 'dim', X = 63, Y = 13, IW = 23;
    put(g, X, Y, '┌' + '─'.repeat(IW) + '┐', bc);
    put(g, X, Y + 3, '└' + '─'.repeat(IW) + '┘', bc);
    for (const yy of [Y + 1, Y + 2]) { put(g, X, yy, '│', bc); put(g, X + IW + 1, yy, '│', bc); }
    put(g, X + 1, Y + 1, ` ! DISTRACTED  ${held.toFixed(1).padStart(4)}s `, flash ? 'alert' : 'warn');
    put(g, X + 1, Y + 2, `   phone ${phConf.toFixed(2)} in hand  `, 'warn');
  }

  const bcls = alert && flash ? 'warn' : 'dim';
  const sec = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  const ff = String(Math.floor((ms % 1000) / 41.7)).padStart(2, '0');
  const tc = `00:${sec}:${ff}`, dot = ms % 1200 < 700 ? '●' : '○';
  const head = '┌─ IN-CABIN CAM 01 · IR ', tail = ` ${tc} ${dot} REC ─┐`;
  put(g, 0, 0, head + '─'.repeat(W - head.length - tail.length) + tail, bcls);
  put(g, 0, IN_ROWS + 1, '└' + '─'.repeat(W - 2) + '┘', bcls);
  for (let y = 1; y <= IN_ROWS; y++) { put(g, 0, y, '│', bcls); put(g, W - 1, y, '│', bcls); }

  const fps = (FPS + (rnd(frameNo) - 0.5) * 0.6).toFixed(1);
  const model = `YOLOv11 · ${fps} FPS · mAP ${MMAP} `;
  // eating/drinking/smoking never fire here; their scores idle as low noise
  const noise = (seed) => 0.02 + rnd(Math.floor(frameNo / 8) + seed) * 0.06;
  const cls = [['phone', phConf], ['eating', noise(3)], ['drinking', noise(7)], ['smoking', noise(11)]]
    .map(([n, c]) => `${n} ${c > 0 ? c.toFixed(2) : '--'}`).join('  ');
  put(g, 1, HUD1, ` ► ${cls}`, 'hi');
  put(g, W - 1 - model.length, HUD1, model, 'dim');
  const BW = 30, fill = Math.round(clamp01(held / LIMIT) * BW);
  put(g, 1, HUD2, ' distracted time |', 'dim');
  put(g, 19, HUD2, '█'.repeat(fill), alert ? 'warn' : held > 0 ? 'hi' : 'dim');
  put(g, 19 + fill, HUD2, '░'.repeat(BW - fill), 'faint');
  put(g, 19 + BW, HUD2, `| ${held.toFixed(1)}s / ${LIMIT.toFixed(1)}s`, 'dim');
  const status = alert ? ' DISTRACTED ' : held > 0 ? ' WATCHING   ' : ' ATTENTIVE  ';
  put(g, W - 1 - status.length, HUD2, status, alert ? (flash ? 'alert' : 'warn') : held > 0 ? 'hi' : 'acc');

  return render(g);
}

export const PHASES = ['drive', 'buzz', 'reach', 'distracted', 'recover'];
export function phaseIdx(ms) {
  if (ms < T.buzz) return 0;
  if (ms < T.reach) return 1;
  if (ms < ALERT_AT) return 2;
  if (ms < T.rest) return 3;
  if (ms < T.back + 600) return 4;
  return 0;
}

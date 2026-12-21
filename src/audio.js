// audio.js — 効果音（WebAudio で前もって合成。音程が滑る音は使わない）
const SR = 44100;
let ctx = null, master = null, bufs = {}, on = true, vol = 0.55;
const last = {};

try { const sv = JSON.parse(localStorage.getItem('makanai.audio') || 'null'); if (sv) { on = sv.on; vol = sv.vol ?? vol; } } catch (e) { /* 無視 */ }

function save() { try { localStorage.setItem('makanai.audio', JSON.stringify({ on, vol })); } catch (e) { /* 無視 */ } }

// ---- 合成の道具 ----
function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1; }; }
function mk(sec) { return new Float32Array(Math.floor(sec * SR)); }
function noise(d, seed = 1, amp = 1) { const r = rng(seed); for (let i = 0; i < d.length; i++) d[i] += r() * amp; return d; }
function env(d, a, dcy, curve = 3) { // a/dcy は秒
  const A = a * SR, n = d.length;
  for (let i = 0; i < n; i++) { const e = i < A ? i / A : Math.pow(Math.max(0, 1 - (i - A) / (dcy * SR)), curve); d[i] *= e; }
  return d;
}
function lp(d, fc) { const k = 1 - Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < d.length; i++) { y += (d[i] - y) * k; d[i] = y; } return d; }
function hp(d, fc) { const k = Math.exp(-2 * Math.PI * fc / SR); let y = 0, x0 = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; y = k * (y + x - x0); x0 = x; d[i] = y; } return d; }
function bp(d, f, q) { // 双二次の帯域通過
  const w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
  return d;
}
function sine(d, f, amp, start = 0, decay = 0.2, ph = 0) { // 減衰するサイン（音程は一定）
  const s0 = Math.floor(start * SR);
  for (let i = s0; i < d.length; i++) { const t = (i - s0) / SR; d[i] += Math.sin(2 * Math.PI * f * t + ph) * amp * Math.exp(-t / decay) * Math.min(1, t * 2000); }
  return d;
}
function ring(d, f, parts, amp, start = 0, decay = 0.3) { // 金属・木の響き（倍音は非整数）
  for (const [m, a, dk] of parts) sine(d, f * m, amp * a, start, decay * dk);
  return d;
}
function norm(d, peak) { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m; return taper(d); }
function taper(d) { const n = Math.min(400, d.length >> 2); for (let i = 0; i < n; i++) { d[d.length - 1 - i] *= i / n; } return d; }
function mix(...arrs) { const n = Math.max(...arrs.map(a => a.length)); const o = new Float32Array(n); for (const a of arrs) for (let i = 0; i < a.length; i++) o[i] += a[i]; return o; }

const BELL = [[1, 1, 1], [2.76, 0.45, 0.55], [5.4, 0.25, 0.3], [8.93, 0.12, 0.18]];
const METAL = [[1, 1, 1], [2.32, 0.7, 0.6], [4.25, 0.5, 0.4], [6.63, 0.3, 0.25]];
const WOOD = [[1, 1, 1], [2.57, 0.4, 0.4], [4.9, 0.15, 0.2]];
const GLASS = [[1, 1, 1], [2.1, 0.6, 0.6], [3.6, 0.4, 0.4], [5.3, 0.2, 0.3]];

const MAKE = {
  chop: () => norm(mix(ring(mk(0.12), 900, WOOD, 1, 0, 0.03), env(hp(noise(mk(0.05), 31), 1500), 0.001, 0.02)), 0.3),
  tick: () => norm(mix(env(bp(noise(mk(0.08), 91), 2600, 1.4), 0.001, 0.04), ring(mk(0.08), 1800, BELL, 0.25, 0, 0.03)), 0.3), // ラストオーダーの時計
  done: () => norm(mix(ring(mk(0.6), 1319, BELL, 0.6, 0, 0.22), ring(mk(0.6), 1760, BELL, 0.3, 0, 0.18)), 0.26),
  zep: () => norm(mix(ring(mk(0.8), 1568, BELL, 0.5, 0, 0.3), ring(mk(0.8), 2093, BELL, 0.4, 0.07, 0.35), ring(mk(0.8), 2637, BELL, 0.3, 0.14, 0.4)), 0.2), // 絶品: きらりと三つ
  burn: () => norm(mix(ring(mk(0.5), 330, WOOD, 0.8, 0, 0.08), ring(mk(0.5), 330, WOOD, 0.8, 0.15, 0.08), env(lp(noise(mk(0.5), 32), 600), 0.01, 0.4)), 0.36),
  warn: () => norm(mix(ring(mk(0.3), 1200, WOOD, 0.7, 0, 0.03), ring(mk(0.3), 1200, WOOD, 0.7, 0.12, 0.03)), 0.18),
  boil: () => { const d = mk(0.35); const r = rng(33); for (let k = 0; k < 4; k++) { const t0 = Math.abs(r()) * 0.25, f = 380 + Math.abs(r()) * 300; sine(d, f, 0.5, t0, 0.025); } return norm(lp(d, 2500), 0.08); },
  sizzle: () => norm(env(hp(noise(mk(0.45), 34), 3500), 0.05, 0.35, 1.2), 0.07),
  pick: () => norm(mix(ring(mk(0.1), 700, WOOD, 0.8, 0, 0.03), env(lp(noise(mk(0.06), 35), 2000), 0.001, 0.03)), 0.2),
  put: () => norm(mix(ring(mk(0.12), 420, WOOD, 1, 0, 0.04), sine(mk(0.12), 120, 0.4, 0, 0.03)), 0.24),
  plate: () => norm(mix(ring(mk(0.35), 2400, GLASS, 0.5, 0, 0.1), ring(mk(0.35), 3100, GLASS, 0.3, 0.02, 0.08)), 0.2),
  fire: () => norm(env(lp(bp(noise(mk(0.6), 51), 420, 0.6), 1400), 0.12, 0.45, 1.5), 0.16),
  // 拍子木: 乾いた木を2回打つ（お祝いの帯が出たとき）
  hanjo: () => norm(mix(ring(mk(0.7), 1180, WOOD, 0.7, 0, 0.05), env(hp(noise(mk(0.05), 77), 1800), 0.001, 0.015), ring(mk(0.7), 1180, WOOD, 0.75, 0.16, 0.06), ring(mk(0.7), 1240, WOOD, 0.3, 0.16, 0.05)), 0.36),
  pat: () => norm(mix(env(lp(noise(mk(0.14), 52), 600), 0.002, 0.08), sine(mk(0.14), 95, 0.5, 0, 0.05)), 0.3),
  trash: () => norm(mix(env(lp(noise(mk(0.25), 36), 800), 0.002, 0.18), sine(mk(0.25), 80, 0.6, 0, 0.06)), 0.3),
  serve: () => norm(mix(ring(mk(1), 1047, BELL, 0.6, 0, 0.4), ring(mk(1), 1568, BELL, 0.5, 0.12, 0.45)), 0.34),
  order: () => norm(ring(mk(0.6), 1760, BELL, 0.5, 0, 0.2), 0.18),
  miss: () => norm(mix(ring(mk(0.6), 220, WOOD, 0.8, 0, 0.12), ring(mk(0.6), 165, WOOD, 0.8, 0.18, 0.14)), 0.32),
  no: () => norm(ring(mk(0.15), 300, WOOD, 1, 0, 0.05), 0.26),
  click: () => norm(ring(mk(0.08), 1400, WOOD, 1, 0, 0.03), 0.2),
  rinse: () => norm(mix(env(bp(noise(mk(0.5), 91), 1400, 0.7), 0.01, 0.4, 2), env(hp(noise(mk(0.5), 92), 3000), 0.004, 0.2, 2), ring(mk(0.5), 1880, [[1, 1, 1]], 0.12, 0.08, 0.04), ring(mk(0.5), 2350, [[1, 1, 1]], 0.1, 0.2, 0.04)), 0.26), // 水場: ざっと水をかける
  potin: () => norm(mix(env(bp(noise(mk(0.3), 37), 900, 1.5), 0.005, 0.22), ring(mk(0.3), 520, METAL, 0.3, 0, 0.06)), 0.24),
  panin: () => norm(mix(env(hp(noise(mk(0.6), 38), 2500), 0.003, 0.5, 1.4), ring(mk(0.3), 610, METAL, 0.25, 0, 0.05)), 0.24),
  end: () => norm(mix(ring(mk(2.4), 523, BELL, 0.5, 0, 0.9), ring(mk(2.4), 659, BELL, 0.5, 0.15, 0.9), ring(mk(2.4), 784, BELL, 0.5, 0.3, 0.9), ring(mk(2.4), 1047, BELL, 0.5, 0.45, 1)), 0.42),
  dash: () => norm(env(bp(noise(mk(0.22), 39), 700, 0.8), 0.01, 0.18, 2), 0.16),
  toss: () => norm(env(bp(noise(mk(0.16), 41), 1500, 1.2), 0.004, 0.12, 2), 0.11), // 投げる: 短い風切り
  fireUp: () => norm(env(bp(noise(mk(0.3), 51), 900, 0.7), 0.03, 0.22, 2), 0.25), // 強火: ぼっ
  fireDown: () => norm(env(bp(noise(mk(0.2), 52), 500, 0.7), 0.01, 0.12, 2), 0.15), // 弱める
  streak: () => norm(mix(ring(mk(0.9), 1319, BELL, 0.4, 0.08, 0.3), ring(mk(0.9), 1760, BELL, 0.35, 0.16, 0.3), ring(mk(0.9), 2093, BELL, 0.3, 0.24, 0.35)), 0.24),
  star: () => norm(mix(ring(mk(1.6), 1047, BELL, 0.5, 0, 0.6), ring(mk(1.6), 1319, BELL, 0.45, 0.1, 0.6), ring(mk(1.6), 1568, BELL, 0.4, 0.2, 0.7), ring(mk(1.6), 2093, BELL, 0.35, 0.3, 0.8)), 0.34),
  fryin: () => norm(mix(env(hp(noise(mk(0.9), 71), 3000), 0.004, 0.8, 1.2), env(bp(noise(mk(0.3), 72), 1200, 1.2), 0.002, 0.2)), 0.24),
  vip: () => norm(mix(ring(mk(1.0), 988, BELL, 0.8, 0, 0.35), ring(mk(1.0), 1319, BELL, 0.6, 0.1, 0.3)), 0.2),
  cat: () => norm(mix(ring(mk(0.6), 2349, BELL, 0.6, 0, 0.06), ring(mk(0.6), 2349, BELL, 0.5, 0.08, 0.06), ring(mk(0.6), 2637, BELL, 0.4, 0.16, 0.08)), 0.14),
  rush: () => norm(mix(ring(mk(0.9), 660, BELL, 0.9, 0, 0.3), ring(mk(0.9), 880, BELL, 0.7, 0.12, 0.26), ring(mk(0.9), 660, BELL, 0.6, 0.24, 0.22)), 0.22),
  start: () => norm(mix(ring(mk(0.8), 784, BELL, 0.5, 0, 0.3), ring(mk(0.8), 1175, BELL, 0.5, 0.18, 0.35)), 0.3),
};

function build() {
  for (const k in MAKE) {
    const d = MAKE[k]();
    const b = ctx.createBuffer(1, d.length, SR);
    b.getChannelData(0).set(d);
    bufs[k] = b;
  }
}

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = on ? vol : 0; master.connect(ctx.destination);
    build();
  } catch (e) { ctx = null; }
}

export function play(n, v = 1) {
  if (!ctx || !on || !bufs[n]) return;
  const now = ctx.currentTime;
  if (last[n] && now - last[n] < 0.035) return; // 同じ音の連打は間引く
  last[n] = now;
  const src = ctx.createBufferSource(); src.buffer = bufs[n];
  src.playbackRate.value = 0.96 + Math.random() * 0.08;
  const g = ctx.createGain(); g.gain.value = v;
  src.connect(g); g.connect(master); src.start();
}

export function isOn() { return on; }
export function setOn(v) { on = v; if (master) master.gain.value = on ? vol : 0; save(); }
export function getVol() { return vol; }
export function setVol(v) { vol = v; if (master) master.gain.value = on ? vol : 0; save(); }
export const _make = MAKE; export const _SR = SR;

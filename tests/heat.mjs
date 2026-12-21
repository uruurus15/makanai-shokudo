// heat.mjs — 強火: 手ぶらで L をこんろに向けて押すと切りかわり、火の通りが HIGH_K 倍はやい
import { newGame, step, tile, HIGH_K } from '../src/sim.js';
import { K, T, COLS, ROWS, COOK } from '../src/data.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function standAt(s, kind) { // kind のこんろのとなりの床に立って、こんろを向く
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = tile(s, c, r); if (t.kind !== kind) continue;
    for (const [dx, dy] of DIRS) { const f = tile(s, c - dx, r - dy); if (f && f.kind === 'floor') { s.p.x = (c - dx + 0.5) * T; s.p.y = (r - dy + 0.5) * T; s.p.fx = dx; s.p.fy = dy; return t; } }
  }
  return null;
}
function cookFrames(high) {
  const s = newGame(0, 3); const t = standAt(s, 'pan');
  if (!t) { NG('フライパンが見つからない'); return 0; }
  if (high) { step(s, K.C); step(s, 0); if (!t.high) NG('手ぶらで L を押しても強火にならない'); }
  t.item = { k: 'fish', st: 'raw' }; t.t = 0;
  let n = 0; while (t.item.st === 'raw' && n < 2000) { step(s, 0); n++; }
  return n;
}
const lo = cookFrames(false), hi = cookFrames(true);
if (lo < COOK.pan * 0.9) NG('弱火が早すぎる ' + lo);
const k = lo / hi;
if (Math.abs(k - HIGH_K) > 0.08) NG(`強火の倍率がちがう ${k.toFixed(2)}`);
// もう一度押すと弱火にもどる
{ const s = newGame(0, 3); const t = standAt(s, 'pan'); step(s, K.C); step(s, 0); step(s, K.C); if (t.high) NG('もう一度押しても弱火にもどらない'); }
console.log(bad ? `heat ${bad} NG` : `heat OK（弱火 ${lo}・強火 ${hi} フレーム）`);
if (bad) process.exitCode = 1;

// zep.mjs — 絶品: 火が通ってすぐ（ZEP_T のうち）に下ろした品は絶品、出すと ZEP_PTS。遅れたら絶品にならない
import { newGame, step, tile, ZEP_T, ZEP_PTS } from '../src/sim.js';
import { K, T, COLS, ROWS, COOK } from '../src/data.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function standAt(s, kind) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = tile(s, c, r); if (t.kind !== kind) continue;
    for (const [dx, dy] of DIRS) { const f = tile(s, c - dx, r - dy); if (f && f.kind === 'floor') { s.p.x = (c - dx + 0.5) * T; s.p.y = (r - dy + 0.5) * T; s.p.fx = dx; s.p.fy = dy; return t; } }
  }
  return null;
}
function tryIt(wait) {
  const s = newGame(0, 3); s.orders = []; s.nextOrder = 1e9; const t = standAt(s, 'pan');
  t.item = { k: 'fish', st: 'raw' }; t.t = 0;
  let n = 0; while (t.item.st === 'raw' && n++ < 2000) step(s, 0);
  for (let i = 0; i < wait; i++) step(s, 0);
  step(s, K.A); step(s, 0);
  return s.p.hold;
}
const quick = tryIt(10), late = tryIt(ZEP_T + 20);
if (!quick || !quick.zep) NG('すぐ下ろしても絶品にならない');
if (!late || late.zep) NG('遅れても絶品になった');
console.log(bad ? `zep ${bad} NG` : `zep OK（${ZEP_T} フレームのうち・ひと品 +${ZEP_PTS}）`);
if (bad) process.exitCode = 1;

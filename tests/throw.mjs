// throw.mjs — 投げる（K.C）の決まりごと
import { newGame, step, tile } from '../src/sim.js';
import { K, T, COLS, ROWS, STAGES } from '../src/data.js';
let bad = 0;
const NG = m => { bad++; console.log('NG ' + m); };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// 床のマスから向きを決めて、最初に当たる台が kind で、間に床が1マス以上あるものを探す
function find(s, kind) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (tile(s, c, r).kind !== 'floor') continue;
    for (const [dx, dy] of DIRS) {
      let cc = c, rr = r, n = 0, t;
      while ((t = tile(s, cc += dx, rr += dy)) && t.kind === 'floor') n++;
      if (t && t.kind === kind && !t.item && n >= 1) return { c, r, dx, dy, t };
    }
  }
  return null;
}
function setup(s, f, hold) { const p = s.p; p.x = (f.c + 0.5) * T; p.y = (f.r + 0.5) * T; p.fx = f.dx; p.fy = f.dy; p.hold = hold; }
function run(s) { step(s, K.C); for (let i = 0; i < 40; i++) step(s, 0); }
let found = 0;
for (let si = 0; si < STAGES.length; si++) {
  // 台へ投げる
  let s = newGame(si, 3); const f = find(s, 'counter');
  if (f) {
    found++;
    setup(s, f, { k: 'fish', st: 'raw' }); run(s);
    if (s.p.hold || !f.t.item || f.t.item.k !== 'fish') NG(`st${si + 1} 台へ投げた魚が乗らない`);
    // お皿は投げられない
    s = newGame(si, 3); setup(s, f, { plate: true, parts: [] }); run(s);
    if (!s.p.hold || tile(s, f.t.c, f.t.r).item) NG(`st${si + 1} お皿が飛んだ`);
  }
  // フライパンへ投げる: 生の魚は入る、ご飯（米）は入らない
  s = newGame(si, 3); const g = find(s, 'pan');
  if (g) {
    setup(s, g, { k: 'fish', st: 'raw' }); run(s);
    const pt = tile(s, g.t.c, g.t.r);
    if (s.p.hold || !pt.item || pt.item.k !== 'fish') NG(`st${si + 1} フライパンへ投げた魚が入らない`);
    s = newGame(si, 3); setup(s, g, { k: 'rice', st: 'raw' }); run(s);
    if (!s.p.hold || tile(s, g.t.c, g.t.r).item) NG(`st${si + 1} 米がフライパンに入った`);
  }
}
if (!found) NG('投げる先の台が見つからない');
console.log(bad ? `throw ${bad} NG` : 'throw OK');
if (bad) process.exitCode = 1;

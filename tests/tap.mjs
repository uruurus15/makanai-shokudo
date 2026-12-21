// tap.mjs — トントン切り: まな板で K を連打すると、押し続けるより速く切れる。速すぎる連打（TAP_GAP 未満）は数えない
import { newGame, step, tile, TAP_GAP } from '../src/sim.js';
import { K, T, COLS, ROWS, CHOP_TIME } from '../src/data.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function standAt(s, kind) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = tile(s, c, r); if (t.kind !== kind) continue;
    for (const [dx, dy] of DIRS) { const f = tile(s, c - dx, r - dy); if (f && f.kind === 'floor') { s.p.x = (c - dx + 0.5) * T; s.p.y = (r - dy + 0.5) * T; s.p.fx = dx; s.p.fy = dy; return t; } }
  }
  return null;
}
function chopFrames(pattern) {
  const s = newGame(0, 3); s.orders = []; s.nextOrder = 1e9; const t = standAt(s, 'board');
  t.item = { k: 'cucumber', st: 'raw' }; t.t = 0;
  let f = 0; while (t.item.st === 'raw' && f < 1000) { step(s, pattern(f) ? K.B : 0); f++; }
  return { f, taps: s.taps || 0 };
}
const hold = chopFrames(() => true);
const tap = chopFrames(f => f % 8 < 4);     // 8フレームに1回押しなおす
const mash = chopFrames(f => f % 2 === 0);  // 2フレームごと（速すぎ）
if (hold.f < CHOP_TIME - 20 || hold.f > CHOP_TIME + 2) NG('押し続けの時間 ' + hold.f);
if (!(tap.f < hold.f * 0.75)) NG(`連打で速くならない ${hold.f} → ${tap.f}`);
if (!(mash.f > tap.f * 0.6)) NG(`速すぎる連打が効きすぎる ${mash.f}`);
console.log(bad ? `tap ${bad} NG` : `tap OK（押し続け ${hold.f} → 連打 ${tap.f} フレーム・速すぎ ${mash.f}）`);
if (bad) process.exitCode = 1;

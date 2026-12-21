// ikioi.mjs — 勢い: 5連続で IKIOI_T フレーム、歩くのが速く、切るのも速い
import { newGame, step, IKIOI_T, IKIOI_SPD } from '../src/sim.js';
import { K } from '../src/data.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
function walk(ik) { // 4方向のうち、いちばん長く歩ける向きで 12 フレーム
  let best = 0;
  for (const k of [K.L, K.R, K.U, K.D]) {
    const s = newGame(0, 3); s.orders = []; s.nextOrder = 1e9; s.ikioi = ik ? IKIOI_T : 0;
    const x0 = s.p.x, y0 = s.p.y; for (let i = 0; i < 12; i++) step(s, k); best = Math.max(best, Math.hypot(s.p.x - x0, s.p.y - y0));
  }
  return best;
}
const a = walk(false), b = walk(true);
if (!(a > 10)) NG('歩かない ' + a);
if (Math.abs(b / a - IKIOI_SPD) > 0.06) NG(`勢いで速くならない ${a.toFixed(1)} → ${b.toFixed(1)}`);
{ const s = newGame(0, 3); s.ikioi = 5; for (let i = 0; i < 10; i++) step(s, 0); if (s.ikioi !== 0) NG('勢いが切れない'); }
console.log(bad ? `ikioi ${bad} NG` : `ikioi OK（12フレームで ${a.toFixed(1)} → ${b.toFixed(1)}px）`);
if (bad) process.exitCode = 1;

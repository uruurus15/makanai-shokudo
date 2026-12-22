// belt.mjs — 港の回転すし: 輪になった回る台。お皿は受け渡し口の前で注文に合えばひとりでに出る・合わないお皿は回りつづける・注文が来れば出る・回るお皿に具をのせる・いっぱいでも回る
import { newGame, step, tile } from '../src/sim.js';
import { K, T, STAGES, BELT_T } from '../src/data.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const SI = STAGES.findIndex(x => x.id === 11);
const setup = () => { const s = newGame(SI, 3); s.orders = []; s.nextOrder = 1e9; s.catAt = []; s.outAt = 9; s.bentoDone = true; return s; };
const at = (s, c, r, fx, fy) => { Object.assign(s.p, { x: (c + 0.5) * T, y: (r + 0.5) * T, fx, fy }); };
const plate = (...parts) => ({ plate: true, parts: parts.sort() });
const order = id => ({ id, left: 9999, max: 9999, n: 99, vip: false, kind: '' });
const N = setup().belts.length;
{ const s = setup(), all = s.tiles.filter(t => t.kind === 'belt').length; if (N !== all || N < 12) NG(`輪がとじていない ${N}/${all}`); for (let i = 0; i < STAGES.length; i++) if (i !== SI && newGame(i, 1).belts.length) NG('ほかの店に回る台'); }
{ const s = setup(); s.orders = [order('nigiri')]; at(s, 5, 2, 0, 1); s.p.hold = plate('rice:cook', 'maguro:chop'); step(s, K.A); step(s, 0);
  if (s.p.hold || s.belts.filter(t => t.item).length !== 1) NG('回る台に置けない');
  s.p.hold = { k: 'rice', st: 'raw' }; let f = 0; while (s.served < 1 && f++ < 2000) step(s, 0);
  if (s.served !== 1) NG('ひとりでに出ない'); if (f > N * BELT_T) NG('一周しても出ない'); if (!s.p.hold || s.p.hold.k !== 'rice') NG('手に持ったものが消えた'); if (s.belts.some(t => t.item)) NG('お皿が残った');
  console.log(`  輪 ${N}マス・一周 ${(N * BELT_T / 60).toFixed(1)}秒・出るまで ${(f / 60).toFixed(1)}秒`); }
{ const s = setup(); s.belts.forEach((t, i) => { t.item = i % 2 ? plate('maguro:chop') : { k: 'nori', st: 'raw', id: i }; }); // いっぱいでも回る
  const a = s.belts[0].item; for (let i = 0; i < N * BELT_T; i++) { step(s, 0); if (s.belts.filter(t => t.item).length !== N) { NG('回るうちに消えた'); break; } } if (s.belts[0].item !== a) NG('一周で元にもどらない');
  s.orders = [order('sashimi')]; const k = s.belts.filter(t => t.item).length; let f = 0; while (s.served < 1 && f++ < 300) step(s, 0); if (s.served !== 1 || s.belts.filter(t => t.item).length !== k - 1) NG('あとから来た注文に出ない'); }
{ const s = setup(); s.orders = [order('tekka')]; s.belts[1].item = plate('rice:cook', 'maguro:chop'); at(s, 9, 2, 0, 1); s.p.hold = { k: 'nori', st: 'raw' };
  for (let i = 0; i < 400 && !tile(s, 9, 3).item; i++) step(s, 0); step(s, K.A); if (s.p.hold) NG('回るお皿に具をのせられない'); for (let i = 0; i < 700 && !s.served; i++) step(s, 0); if (s.served !== 1) NG('鉄火巻きが出ない'); }
console.log(bad ? `belt ${bad} NG` : 'belt OK（回って出る・待つ・いっぱいでも回る・途中で具をのせる）');
if (bad) process.exitCode = 1;

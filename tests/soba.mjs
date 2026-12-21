// soba.mjs — 秋のそば屋: 鍋でゆでたそばは温かいそば、水場に置くと RINSE_T で冷たいそば（焦げない）。ざるそばとして出せる。ゆでる前のそばは水場に置けない
import { newGame, step, tile, throwItem } from '../src/sim.js';
import { K, T, COLS, ROWS, COOK, RINSE_T, STAGES, ING } from '../src/data.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const SI = STAGES.findIndex(x => x.id === 10);
function standAt(s, kind) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = tile(s, c, r); if (t.kind !== kind) continue;
    for (const [dx, dy] of DIRS) { const f = tile(s, c - dx, r - dy); if (f && f.kind === 'floor') { s.p.x = (c - dx + 0.5) * T; s.p.y = (r - dy + 0.5) * T; s.p.fx = dx; s.p.fy = dy; return t; } }
  }
  return null;
}
const press = (s, k) => { step(s, k); step(s, 0); };
{
  const s = newGame(SI, 3); s.orders = []; s.nextOrder = 1e9; s.catAt = []; s.outAt = 9;
  const pot = standAt(s, 'pot'); pot.item = { k: 'soba', st: 'raw' }; pot.t = 0;
  let n = 0; while (pot.item.st === 'raw' && n++ < 2000) step(s, 0);
  if (n > COOK.pot * ING.soba.cookK + 5) NG('そばのゆで時間 ' + n);
  press(s, K.A); // 手に取る
  if (!s.p.hold || s.p.hold.k !== 'soba' || s.p.hold.st !== 'cook') NG('ゆでたそばを持てない');
  const sink = standAt(s, 'sink'); press(s, K.A);
  if (!sink.item || s.p.hold) NG('水場に置けない');
  for (let i = 0; i < RINSE_T + 2; i++) step(s, 0);
  if (sink.item.st !== 'cold') NG('締まらない ' + sink.item.st);
  for (let i = 0; i < 3000; i++) step(s, 0);
  if (sink.item.st !== 'cold') NG('水場で焦げた／変わった ' + sink.item.st);
  // お皿にのりと冷たいそばで ざるそば
  s.orders = [{ id: 'zaru', left: 9999, max: 9999, n: 99, vip: false, kind: '' }];
  standAt(s, 'plates'); press(s, K.A);
  standAt(s, 'sink'); press(s, K.A);
  standAt(s, 'crate'); // のりの箱を探す
  const nori = s.tiles.find(t => t.kind === 'crate' && t.ing === 'nori');
  for (const [dx, dy] of DIRS) { const f = tile(s, nori.c - dx, nori.r - dy); if (f && f.kind === 'floor') { s.p.x = (nori.c - dx + 0.5) * T; s.p.y = (nori.r - dy + 0.5) * T; s.p.fx = dx; s.p.fy = dy; break; } }
  press(s, K.A);
  const parts = s.p.hold && s.p.hold.parts ? s.p.hold.parts.join(',') : '';
  if (parts !== 'nori:raw,soba:cold') NG('お皿 ' + parts);
  const sc0 = s.score; standAt(s, 'serve'); press(s, K.A);
  if (!(s.score > sc0) || s.orders.length) NG('ざるそばを出せない');
}
{ // ゆでる前は水場に置けない。投げたゆでたそばは入る
  const s = newGame(SI, 4); s.orders = []; s.nextOrder = 1e9; s.catAt = []; s.outAt = 9;
  const sink = standAt(s, 'sink'); s.p.hold = { k: 'soba', st: 'raw' }; press(s, K.A);
  if (sink.item) NG('生のそばが水場に入った');
  s.p.hold = { k: 'soba', st: 'cook' };
  s.p.x -= s.p.fx * T; s.p.y -= s.p.fy * T; // 1升さがって投げる
  if (tile(s, Math.floor(s.p.x / T), Math.floor(s.p.y / T)).kind === 'floor') { throwItem(s); for (let i = 0; i < 30; i++) step(s, 0); if (!sink.item || sink.item.k !== 'soba') NG('投げたそばが水場に入らない'); } else NG('投げる位置が床でない');
}
console.log(bad ? `soba ${bad} NG` : `soba OK（ゆでる ${Math.round(COOK.pot * ING.soba.cookK)}・締める ${RINSE_T} フレーム）`);
if (bad) process.exitCode = 1;

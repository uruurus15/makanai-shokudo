// tsuu.mjs — 食通: 絶品の品を入れて出すと料理の点がもう1回ぶん、絶品でないと心づけなし。4店目から・火を使う料理だけ・だいたい TSUU_P
import { newGame, step, tile, interact, TSUU_P, TSUU_STAGE, tsuuOk } from '../src/sim.js';
import { T, COLS, ROWS, RECIPES } from '../src/data.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function standAt(s, kind) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = tile(s, c, r); if (t.kind !== kind) continue;
    for (const [dx, dy] of DIRS) { const f = tile(s, c - dx, r - dy); if (f && f.kind === 'floor') { s.p.x = (c - dx + 0.5) * T; s.p.y = (r - dy + 0.5) * T; s.p.fx = dx; s.p.fy = dy; return t; } }
  }
  return null;
}
function serveOnce(kind, zep) {
  const s = newGame(TSUU_STAGE, 5); s.nextOrder = 1e9; s.orders = [];
  const id = 'miso'; const rc = RECIPES[id];
  s.orders.push({ id, left: 1000, max: 1000, n: 9999, vip: false, kind });
  standAt(s, 'serve');
  s.p.hold = { plate: true, parts: rc.parts.slice().sort(), zep: zep ? 1 : 0 };
  const sc0 = s.score; interact(s);
  if (s.p.hold) NG('出せない ' + kind);
  return s.score - sc0;
}
const v = RECIPES.miso.value;
const normZ = serveOnce('', true), tsZ = serveOnce('tsuu', true), tsN = serveOnce('tsuu', false), normN = serveOnce('', false);
if (tsZ - normZ !== v) NG(`食通に絶品で +${tsZ - normZ}（${v} のはず）`);
if (!(tsN < normN)) NG(`食通にふつうで出しても心づけがある ${tsN} / ${normN}`);
// 出てくる割合と条件
let n = 0, ts = 0, wrong = 0, early = 0;
for (let seed = 1; seed <= 40; seed++) for (const st of [TSUU_STAGE - 1, TSUU_STAGE, 6, 9]) {
  const s = newGame(st, seed); let seen = new Set();
  while (!s.over && s.f < 60 * 120) { step(s, 0); for (const o of s.orders) if (!seen.has(o.n)) { seen.add(o.n); if (st >= TSUU_STAGE && o.kind !== 'group' && o.kind !== 'bento') n++; if (o.kind === 'tsuu') { ts++; if (!tsuuOk(o.id)) wrong++; if (st < TSUU_STAGE) early++; } } s.orders = []; }
}
const rate = ts / n;
if (wrong) NG('火を使わない料理に食通 ' + wrong);
if (early) NG('3店目までに食通 ' + early);
if (!(rate > 0.04 && rate < 0.2)) NG('食通の割合 ' + rate.toFixed(3));
console.log(bad ? `tsuu ${bad} NG` : `tsuu OK（絶品で +${v}・割合 ${(rate * 100).toFixed(1)}%）`);
if (bad) process.exitCode = 1;

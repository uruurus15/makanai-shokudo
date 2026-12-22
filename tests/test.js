// node tests/test.js … ボットで各ステージを遊び、点・星・詰まりを見る
import { newGame, step, stars } from '../src/sim.js';
import { STAGES, RECIPES } from '../src/data.js';
import { makeBot } from './bot.js';
let bad = 0; const NG = (...a) => { bad++; console.log('NG', ...a); };
const N = +(process.argv[2] || 3);
for (let si = 0; si < STAGES.length; si++) {
  // 地図: 床がつながっていて、台以外の設備はどれも床から届く
  { const s = newGame(si, 1); const fl = s.tiles.filter(t => t.kind === 'floor'); const seen = new Set([fl[0]]); const q = [fl[0]];
    while (q.length) { const t = q.pop(); for (const [dc, dr] of [[0,1],[0,-1],[1,0],[-1,0]]) { const n = s.tiles.find(x => x.c === t.c + dc && x.r === t.r + dr); if (n && n.kind === 'floor' && !seen.has(n)) { seen.add(n); q.push(n); } } }
    if (seen.size !== fl.length) NG(`st${si + 1} 床が分かれている`);
    for (const t of s.tiles) if (t.kind !== 'floor' && t.kind !== 'counter' && ![[0,1],[0,-1],[1,0],[-1,0]].some(([dc, dr]) => { const n = s.tiles.find(x => x.c === t.c + dc && x.r === t.r + dr); return n && (n.kind === 'floor' || (t.kind === 'serve' && n.kind === 'belt')); })) NG(`st${si + 1} 届かない ${t.kind} ${t.c},${t.r}`);
    const kinds = new Set(s.tiles.map(t => t.kind === 'crate' ? t.ing : t.kind));
    for (const id of Object.keys(STAGES[si].pool)) for (const p of RECIPES[id].parts) { const k = p.split(':')[0]; if (!kinds.has(k)) NG(`st${si + 1} ${k} の箱がない`); }
  }
  const res = [];
  for (let k = 0; k < N; k++) {
    const s = newGame(si, 11 + k * 101); const bot = makeBot();
    let lastServe = 0;
    while (!s.over) { step(s, bot(s)); if (s.fx.some(e => e.t === 'served')) lastServe = s.f; if (s.f - lastServe > 90 * 60) { NG(`st${si + 1} 90秒なにも出せない`, JSON.stringify(s.p)); break; } }
    res.push(s);
  }
  const sc = res.map(s => s.score);
  console.log(`${STAGES[si].id} ${STAGES[si].name}: 点 ${sc.join('/')} 出した ${res.map(s => s.served).join('/')} 逃した ${res.map(s => s.missed).join('/')} 星 ${res.map(stars).join('/')} 基準 ${STAGES[si].stars.join('/')}`);
  // 何もしないと星なし
  const idle = newGame(si, 5); while (!idle.over) step(idle, 0);
  if (stars(idle) > 0) NG(`st${si + 1} 何もしないで星`);
}
console.log(bad ? bad + ' NG' : 'all OK');
await import('./throw.mjs'); // 投げる
await import('./heat.mjs'); // 強火
await import('./ikioi.mjs'); // 勢い
await import('./zep.mjs'); // 絶品
await import('./tsuu.mjs'); // 食通
await import('./tap.mjs'); // トントン切り
await import('./last.mjs'); // ラストオーダー
await import('./soba.mjs'); // 秋のそば屋
await import('./belt.mjs'); // 港の回転すし
await import('./render-smoke.mjs'); // 描画が止まらないか（偽の canvas）

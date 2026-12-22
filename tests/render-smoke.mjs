// 描画の煙テスト: 全部の店をボットで1日回しながら、偽の canvas に描いて止まらないかを見る（火事も1回起こす）
import { installDom, fakeCanvas } from './fakecanvas.mjs';
installDom();
const { createRenderer } = await import('../src/render.js');
const { newGame, step } = await import('../src/sim.js');
const { STAGES } = await import('../src/data.js');
const { makeBot } = await import('./bot.js');
let ng = 0;
for (let si = 0; si < STAGES.length; si++) {
  const R = createRenderer(fakeCanvas());
  const s = newGame(si, 21 + si); const bot = makeBot();
  try {
    for (let f = 0; !s.over; f++) {
      step(s, bot(s));
      if (f === 600) { const st = s.tiles.find(t => t.kind === 'pot' || t.kind === 'pan' || t.kind === 'fry'); if (st && !st.item) { st.fire = { hp: 4, t: 0 }; } }
      if (f % 5 === 0) R.draw(s);
    }
    R.draw(s);
  } catch (e) { ng++; console.log('NG render stage', si + 1, e.stack.split('\n').slice(0, 7).join(' / ')); }
}
console.log(ng ? `${ng} NG` : 'render OK');
if (ng) process.exitCode = 1;

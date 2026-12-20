// 星の基準決め: node tests/tune.js [n]  各店 n 個のくじでボットの点を集めて分位を出す
import { newGame, step } from '../src/sim.js';
import { makeBot } from './bot.js';
import { STAGES } from '../src/data.js';
const N = +process.argv[2] || 12;
STAGES.forEach((st, si) => {
  const sc = [];
  for (let k = 0; k < N; k++) { const s = newGame(si, 7 + k * 977); const bot = makeBot(); while (!s.over) step(s, bot(s)); sc.push(s.score); }
  sc.sort((a, b) => a - b);
  const q = p => sc[Math.floor(p * (sc.length - 1))];
  console.log(si + 1, st.name, 'min', sc[0], 'q25', q(0.25), 'med', q(0.5), 'max', sc[sc.length - 1], '基準', st.stars.join('/'));
});

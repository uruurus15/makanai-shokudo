import { newGame, step, facing } from '../src/sim.js';
import { makeBot } from './bot.js';
const [si, from, to, every] = process.argv.slice(2).map(Number);
const s = newGame(si - 1, +(process.argv[6] || 11)); const bot = makeBot();
for (let f = 0; f < to; f++) { const i = bot(s); step(s, i); if (f >= from && f % (every || 30) === 0) { const ft = facing(s); console.log(f, 'inp', i, 'x', s.p.x.toFixed(1), 'y', s.p.y.toFixed(1), 'face', s.p.fx, s.p.fy, 'ft', ft ? ft.kind + '@' + ft.c + ',' + ft.r : '-', 'hold', JSON.stringify(s.p.hold), 'orders', s.orders.map(o => o.id).join(','), s.fx.filter(e => e.t === 'msg').map(e => e.text).join()); } }

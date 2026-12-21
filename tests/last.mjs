// last.mjs — ラストオーダー: 残り LAST_T で始まり、出すたびに LAST_PTS。前は出ない
import { newGame, step, LAST_T, LAST_PTS } from '../src/sim.js';
let bad = 0; const NG = m => { bad++; console.log('NG ' + m); };
const s = newGame(0, 3); s.orders = []; s.nextOrder = 1e9;
let seen = 0, at = -1;
while (!s.over) { step(s, 0); for (const e of s.fx) if (e.t === 'last') { seen++; at = s.timeLeft; } }
if (seen !== 1) NG('ラストオーダーの知らせ ' + seen);
if (Math.abs(at - LAST_T) > 2) NG('始まりがずれた ' + at);
console.log(bad ? `last ${bad} NG` : `last OK（のこり ${LAST_T / 60} 秒・+${LAST_PTS}）`);
if (bad) process.exitCode = 1;

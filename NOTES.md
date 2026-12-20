# NOTES（開発メモ）
- src/sim.js は DOM を使わない 60Hz の決まった進み。効果は s.fx に積んで main.js が音・表示にする。
- tests/bot.js は升目をたどるボット（BFS → 一軸ずつ動く → 向いてから押す）。星の基準はボットの点の 0.25 / 0.5 / 0.8 くらい。
- 版を上げる: node tools/bump.mjs 2026.12.20b

// ach.js — 実績（save.ach に取った時刻）。c は一日の結果（なければ記録だけで調べる）
import { STAGES } from './data.js';
const st = sv => sv.stars || {};
export const ACH = [
  { id: 'first', name: '開店', desc: '最初の店で★1 をとる', test: sv => (st(sv)[1] || 0) >= 1 },
  { id: 'star3', name: '三つ星の味', desc: 'どこかの店で★3 をとる', test: sv => Object.values(st(sv)).some(n => n >= 3) },
  { id: 'all', name: '店めぐり', desc: 'すべての店で★1 をとる', test: sv => STAGES.every(x => (st(sv)[x.id] || 0) >= 1) },
  { id: 'allStar3', name: '名料理人', desc: 'すべての店で★3 をとる', test: sv => STAGES.every(x => (st(sv)[x.id] || 0) >= 3) },
  { id: 'streak', name: '手が止まらない', desc: '料理を 10 品続けて出す', test: (sv, c) => (c.bestStreak || 0) >= 10 },
  { id: 'served', name: '大入り', desc: '一日に 15 品出す', test: (sv, c) => (c.served || 0) >= 15 },
  { id: 'nomiss', name: 'おもてなし', desc: 'お客さんを一人も帰さずに★3 をとる', test: (sv, c) => !!(c.stars >= 3 && c.missed === 0) },
  { id: 'bento', name: '大口注文', desc: 'お弁当の大口注文を出しきる', test: (sv, c) => (c.bentos || 0) > 0 },
  { id: 'variety', name: '品ぞろえ', desc: '一日に 6 種類の料理を出す', test: (sv, c) => Object.keys(c.dishCount || {}).length >= 6 },
  { id: 'score', name: '繁盛店', desc: '一日で 800 点とる', test: (sv, c) => (c.score || 0) >= 800 },
  { id: 'daily', name: '今日のまかない', desc: '今日のまかないに挑戦する', test: sv => !!sv.daily },
  { id: 'umi', name: '夏の名物', desc: '夏の海の家で★3 をとる', test: sv => (st(sv)[9] || 0) >= 3 },
  { id: 'soba', name: '秋の名物', desc: '秋のそば屋で★3 をとる', test: sv => (st(sv)[10] || 0) >= 3 },
  { id: 'sushi', name: '港の名物', desc: '港の回転すしで★3 をとる', test: sv => (st(sv)[11] || 0) >= 3 },
  { id: 'oden', name: '冬の名物', desc: '冬のおでん屋で★3 をとる', test: sv => (st(sv)[8] || 0) >= 3 },
];
export function checkAch(sv, c = {}) {
  sv.ach = sv.ach || {};
  const got = [];
  for (const a of ACH) if (!sv.ach[a.id] && a.test(sv, c)) { sv.ach[a.id] = Date.now(); got.push(a); }
  return got;
}

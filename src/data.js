// data.js — 厨房・材料・料理・ステージの定数
export const T = 24, COLS = 16, ROWS = 9, OX = 48, OY = 42, VW = 480, VH = 270;
export const K = { L: 1, R: 2, U: 4, D: 8, A: 16, B: 32, C: 64 }; // A=持つ・置く  B=切る  C=投げる

// 地図の文字
export const CRATES = { R: 'rice', N: 'nori', C: 'cucumber', F: 'fish', E: 'egg', T: 'tofu', G: 'onion', H: 'shrimp', M: 'tori', K: 'daikon', I: 'ika', Z: 'soba', U: 'maguro' };
export const STATIONS = { '#': 'counter', B: 'board', P: 'pot', Y: 'pan', D: 'plates', S: 'serve', X: 'trash', Q: 'fry', W: 'sink', '>': 'belt', '<': 'belt', '^': 'belt', 'v': 'belt' };
export const BELT_DIR = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], v: [0, 1] };
export const STOVE = { pot: true, pan: true, fry: true };

export const ING = {
  rice: { name: '米', cook: 'pot' },
  nori: { name: 'のり' },
  cucumber: { name: 'きゅうり', chop: true },
  fish: { name: '魚', cook: 'pan' },
  egg: { name: '卵', cook: 'pan' },
  tofu: { name: '豆腐', chop: true, potAfterChop: true },
  onion: { name: 'ねぎ', chop: true },
  shrimp: { name: 'エビ', cook: 'fry' },
  tori: { name: '鶏肉', cook: 'fry' },
  daikon: { name: '大根', cook: 'pot' },
  ika: { name: 'イカ', cook: 'pan' },
  maguro: { name: 'まぐろ', chop: true },
  soba: { name: 'そば', cook: 'pot', rinse: true, cookK: 0.6 }, // 早くゆだる。ゆでたあと水場で締めると冷たいそば
};
// 部品の名前（材料:状態）
export const PART_NAME = {
  'rice:cook': 'ご飯', 'nori:raw': 'のり', 'cucumber:chop': '刻みきゅうり', 'fish:cook': '焼き魚', 'egg:cook': '卵焼き',
  'tofu:chop': '角切り豆腐', 'tofu:soup': '味噌汁', 'onion:chop': '刻みねぎ', 'shrimp:cook': 'エビ天', 'tori:cook': '唐揚げ', 'daikon:cook': '煮大根', 'ika:cook': 'イカ焼き',
  'maguro:chop': 'まぐろの切り身',
  'soba:cook': '温かいそば', 'soba:cold': '冷たいそば',
};
export const BELT_T = 22;             // 回る台が1マス進むフレーム（輪がまるごと1マスずつ回る）
export const RINSE_T = 100;           // 水場でそばを締めるフレーム
export const CHOP_TIME = 150;           // 切るのにかかるフレーム
export const COOK = { pot: 330, pan: 300, fry: 270 }; // 火が通るまで
export const BURN = { pot: 840, pan: 600, fry: 560 }; // 火が通ってから焦げるまで

export const RECIPES = {
  onigiri:   { name: 'おにぎり', parts: ['rice:cook', 'nori:raw'], value: 20 },
  tsuke:     { name: 'きゅうりの浅漬け', parts: ['cucumber:chop'], value: 14 },
  yaki:      { name: '焼き魚', parts: ['fish:cook'], value: 22 },
  tamago:    { name: '卵焼き', parts: ['egg:cook'], value: 20 },
  yakko:     { name: '冷奴', parts: ['tofu:chop', 'onion:chop'], value: 28 },
  miso:      { name: '味噌汁', parts: ['tofu:soup', 'onion:chop'], value: 32 },
  tamadon:   { name: '玉子丼', parts: ['rice:cook', 'egg:cook', 'onion:chop'], value: 44 },
  teishoku:  { name: '焼き魚定食', parts: ['rice:cook', 'fish:cook', 'tofu:soup'], value: 58 },
  ebiten:    { name: 'エビ天', parts: ['shrimp:cook'], value: 24 },
  tendon:    { name: '天丼', parts: ['rice:cook', 'shrimp:cook'], value: 40 },
  tenmori:   { name: '天ぷら定食', parts: ['rice:cook', 'shrimp:cook', 'tofu:soup'], value: 60 },
  karaage:   { name: '唐揚げ', parts: ['tori:cook'], value: 24 },
  karatei:   { name: '唐揚げ定食', parts: ['rice:cook', 'tori:cook', 'tofu:soup'], value: 62 },
  hanamori:  { name: '花見の盛り合わせ', parts: ['shrimp:cook', 'tori:cook', 'egg:cook'], value: 66 },
  furofuki:  { name: 'ふろふき大根', parts: ['daikon:cook', 'onion:chop'], value: 30 },
  oden:      { name: 'おでん', parts: ['daikon:cook', 'egg:cook', 'tofu:chop'], value: 52 },
  ikayaki:   { name: 'イカ焼き', parts: ['ika:cook'], value: 24 },
  ikadon:    { name: 'イカ丼', parts: ['rice:cook', 'ika:cook'], value: 42 },
  kaisen:    { name: '海鮮焼き盛り', parts: ['ika:cook', 'shrimp:cook', 'fish:cook'], value: 68 },
  buridai:   { name: '魚大根定食', parts: ['rice:cook', 'daikon:cook', 'fish:cook'], value: 64 },
  kake:      { name: 'かけそば', parts: ['soba:cook', 'onion:chop'], value: 30 },
  zaru:      { name: 'ざるそば', parts: ['soba:cold', 'nori:raw'], value: 36 },
  tenzaru:   { name: '天ざる', parts: ['soba:cold', 'shrimp:cook'], value: 56 },
  sashimi:   { name: 'まぐろの刺身', parts: ['maguro:chop'], value: 20 },
  nigiri:    { name: 'まぐろ握り', parts: ['rice:cook', 'maguro:chop'], value: 42 },
  tamanigi:  { name: '玉子握り', parts: ['rice:cook', 'egg:cook'], value: 40 },
  tekka:     { name: '鉄火巻き', parts: ['rice:cook', 'maguro:chop', 'nori:raw'], value: 56 },
  kappa:     { name: 'かっぱ巻き', parts: ['rice:cook', 'cucumber:chop', 'nori:raw'], value: 52 },
  tsukimi:   { name: '月見そば', parts: ['soba:cook', 'egg:cook', 'onion:chop'], value: 54 },
};

// ステージ: 16×9 の地図、出る料理と重み、時間、星の基準
// 今日のまかない: お題
export const DAILY_MODS = [
  { id: 'pick', name: '今日のおすすめ', desc: (d) => `「${RECIPES[d.dish].name}」の注文が多く、点が2倍` },
  { id: 'vip', name: '常連さんの日', desc: () => '常連さんがよく来る' },
  { id: 'hurry', name: 'せっかちな日', desc: () => 'お客さんが待てる時間が短いかわりに、どの料理も点が3割増し' },
];
export function dailyFor(dateKey, maxStage) {
  let h = 2166136261; for (const ch of dateKey) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const r = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
  for (let i = 0; i < 8; i++) r();
  const stage = Math.floor(r() * (maxStage + 1));
  const mod = DAILY_MODS[Math.floor(r() * DAILY_MODS.length)].id;
  const dishes = Object.keys(STAGES[stage].pool);
  const dish = dishes[Math.floor(r() * dishes.length)];
  return { key: dateKey, stage, mod, dish, seed: (h % 100000) + 1 };
}

export const STAGES = [
  { id: 1, name: '朝の屋台', sub: 'おにぎりと浅漬けから', time: 150, interval: 20, pool: { onigiri: 3, tsuke: 2, yaki: 2 }, stars: [100, 225, 360],
    map: [
      '##RR#NN#CC#FF###',
      '#..............S',
      'B..............S',
      'B....######....#',
      '#....######....D',
      '#..............D',
      '#..............X',
      '#..............#',
      '###PP##YY#######',
    ] },
  { id: 2, name: '昼の定食屋', sub: '卵焼きと冷奴が加わる', time: 180, interval: 18, pool: { onigiri: 2, yaki: 2, tamago: 2, yakko: 2, tsuke: 1 }, stars: [100, 220, 350],
    map: [
      '#RR#EE#FF#TT#GG#',
      '#..............S',
      'B..............S',
      'B...##....##...#',
      '#...##....##...D',
      'Y...##....##...D',
      'Y..............X',
      '#..............#',
      '####PP##NN##CC##',
    ] },
  { id: 3, name: '雨の日の台所', sub: '味噌汁と玉子丼', time: 180, interval: 18, pool: { miso: 2, tamadon: 2, onigiri: 2, yakko: 1, tamago: 1 }, stars: [90, 200, 320],
    map: [
      '##RR##EE##TT##G#',
      'B..............S',
      'B.....####.....S',
      '#.....####.....#',
      'P.....####.....D',
      'P.....####.....D',
      '#..............X',
      'Y..............#',
      '#YNN#####GG#####',
    ] },
  { id: 4, name: '細長い厨房', sub: '行ったり来たりの多い台所', time: 180, interval: 17, pool: { teishoku: 1, yaki: 2, miso: 2, onigiri: 2, tsuke: 1 }, stars: [85, 190, 305],
    map: [
      '#RR#FF#TT#GG#NN#',
      '#..............#',
      '#.############.S',
      '#.############.S',
      'B.############.D',
      'B.############.D',
      '#..............X',
      'P..............Y',
      '#P#CC######EE#Y#',
    ] },
  { id: 5, name: '祭りの夜', sub: '全部の料理が入り乱れる', time: 210, interval: 15, pool: { teishoku: 2, tamadon: 2, miso: 2, yakko: 1, onigiri: 2, yaki: 1, tamago: 1, tsuke: 1 }, stars: [115, 265, 420],
    map: [
      '#RR#FF#EE#TT#GG#',
      'B..............S',
      'B...#......#...S',
      '#...#......#...#',
      'P...#..##..#...D',
      'P..............D',
      '#..............X',
      'Y......##......Y',
      '#Y#NN######CC#Y#',
    ] },
  { id: 6, name: '年越しの台所', sub: '揚げ鍋でエビ天・天丼', time: 210, interval: 15, pool: { tendon: 3, ebiten: 2, tenmori: 2, miso: 2, onigiri: 2, teishoku: 1 }, stars: [120, 275, 440],
    map: [
      '#RR#HH#TT#GG#FF#',
      'B..............S',
      'B..............S',
      '#...##....##...#',
      'Q...##....##...D',
      'Q..............D',
      '#..............X',
      'P.......##.....Y',
      '#P#NN#########Y#',
    ] },
  { id: 7, name: '花見の仕出し屋', sub: '鶏の唐揚げと盛り合わせ', time: 210, interval: 14, pool: { karaage: 3, karatei: 2, hanamori: 2, tendon: 2, miso: 2, tamago: 1 }, stars: [160, 370, 600],
    map: [
      '#RR#MM#HH#TT#GG#',
      'B..............S',
      'B..............S',
      'E....##..##....#',
      'E....##..##....D',
      'Q..............D',
      'Q..............X',
      'P.....#..#.....Y',
      '#P#QQ#######Y#Y#',
    ] },
  { id: 8, name: '冬のおでん屋', sub: '大根をことこと煮込む', time: 210, interval: 14, pool: { furofuki: 3, oden: 3, buridai: 2, miso: 2, tamadon: 1, karaage: 1 }, stars: [160, 370, 600],
    map: [
      '#RR#KK#TT#GG#FF#',
      'B..............S',
      'B..............S',
      'E....##..##....#',
      'E....##..##....D',
      'P..............D',
      'P..............X',
      'P.....#..#.....Y',
      '#M#QQ#######Y#Y#',
    ] },
  { id: 9, name: '夏の海の家', sub: 'イカを焼いて海鮮で稼ぐ', time: 210, interval: 14, pool: { ikayaki: 3, ikadon: 3, kaisen: 2, onigiri: 2, tsuke: 1, ebiten: 1 }, stars: [160, 370, 600],
    map: [
      '#RR#II#HH#FF#CN#',
      'B..............S',
      'B..............S',
      '#....##..##....D',
      'Y....##..##....D',
      'Y..............X',
      'Y..............Q',
      'P.....#..#.....Q',
      '#P#YY#######Q#Q#',
    ] },
  { id: 10, name: '秋のそば屋', sub: 'ゆでたそばを水で締める', time: 210, interval: 14, pool: { kake: 3, zaru: 3, tenzaru: 2, tsukimi: 2, tendon: 1, onigiri: 1 }, stars: [150, 330, 520],
    map: [
      '#ZZ#GG#HH#EE#NR#',
      'B..............S',
      'B..............S',
      '#....PPWW##....D',
      'Q....######....D',
      'Q..............X',
      'P..............#',
      'Y.....#..#.....#',
      '#Y###########YY#',
    ] },
  { id: 11, name: '港の回転すし', sub: 'お皿をのせて回る台で運ぶ', time: 210, interval: 14, pool: { nigiri: 3, tekka: 2, kappa: 2, tamanigi: 2, sashimi: 2, miso: 1 }, stars: [320, 700, 1150],
    map: [
      '#RR#UU#NN#CC#TG#',
      'B..............#',
      'B..............S',
      'P..>>>>>>>>>>>vS',
      'P..^<<<<<<<<<<<S',
      '#..............X',
      'D..............#',
      'D..............#',
      '#EE#YY#####P####',
    ] },
];
// 厨房の道具: 集めた星の数で開き、ふつうの店ではずっと効く（今日のまかないでは使わない）
export const TOOLS = [
  { id: 'knife', name: 'よく切れる包丁', need: 4, text: '切る速さ +25%' },
  { id: 'pot', name: '厚手の鍋', need: 9, text: '火が通るのが 15% 早い（焦げる早さは同じ）' },
  { id: 'zori', name: '軽い草履', need: 14, text: '歩く速さ +10%' },
  { id: 'noren', name: '新しいのれん', need: 19, text: 'お客さんが待てる時間 +10%' },
];
export const toolsFor = stars => Object.fromEntries(TOOLS.map(t => [t.id, stars >= t.need]));
export const PATIENCE = n => 2700 + n * 900; // フレーム（部品が多いほど長く待ってくれる）
export const MAX_ORDERS = 4;

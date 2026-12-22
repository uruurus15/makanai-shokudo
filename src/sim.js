// sim.js — 厨房の中身（60Hz 固定・DOM 非依存）
import { STOVE, T, COLS, ROWS, K, CRATES, STATIONS, ING, PART_NAME, CHOP_TIME, RINSE_T, BELT_T, BELT_DIR, COOK, BURN, RECIPES, STAGES, PATIENCE, MAX_ORDERS } from './data.js';
export { K };

function rnd(s) { let t = (s.seed += 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const fx = (s, t, o = {}) => { o.t = t; s.fx.push(o); };
const snd = (s, n) => s.fx.push({ t: 'snd', n });

export const partId = it => it.k + ':' + it.st;
export function itemName(it) {
  if (!it) return '';
  if (it.plate) return it.parts.length ? 'お皿（' + it.parts.map(p => PART_NAME[p]).join('・') + '）' : 'お皿';
  if (it.st === 'burn') return '焦げた' + ING[it.k].name;
  return PART_NAME[partId(it)] || ING[it.k].name;
}

export function newGame(stageIdx = 0, seed = 1, daily = null, tools = {}) {
  const st = STAGES[stageIdx];
  const s = { daily, stage: stageIdx, seedTag: seed, seed: seed >>> 0 || 1, f: 0, fx: [], over: false, score: 0, served: 0, missed: 0, streak: 0, bestStreak: 0, orders: [], nextOrder: 90, prevIn: 0, tiles: [], cells: {}, tools: daily ? {} : tools };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = st.map[r][c];
    const t = ch === '.' ? { kind: 'floor' } : CRATES[ch] ? { kind: 'crate', ing: CRATES[ch] } : { kind: STATIONS[ch] || 'counter' };
    if (t.kind === 'belt') t.dir = BELT_DIR[ch];
    t.c = c; t.r = r; t.item = null; t.t = 0; // t: 切る・煮る進み
    s.tiles.push(t);
  }
  // 出入り口に近い床からはじめる
  const fl = s.tiles.filter(t => t.kind === 'floor');
  const start = fl[Math.floor(fl.length / 2)];
  s.p = { x: start.c * T + 12, y: start.r * T + 12, fx: 0, fy: 1, hold: null, chopping: false, walk: 0, dash: 0, dashCd: 0 };
  s.timeLeft = st.time * 60;
  // 回る台の輪（流れる順。となりへたどって一周する）
  s.belts = [];
  for (let b = s.tiles.find(t => t.kind === 'belt'); b && !s.belts.includes(b); b = tile(s, b.c + b.dir[0], b.r + b.dir[1])) s.belts.push(b);
  // のら猫: 2店目から、1日に2回ほど裏口から入ってくる
  s.catAt = stageIdx >= 1 ? [0.25 + rnd(s) * 0.15, 0.6 + rnd(s) * 0.15] : [];
  s.cat = null; s.catSteal = 0; s.catShoo = 0;
  // 停電: 3店目から1日1回、10秒ほど明かりが消える（お客さんも待ってくれるので待ち時間の減りは半分）
  s.outAt = stageIdx >= 2 ? 0.68 + (Math.imul(seed | 0, 2654435761) >>> 0) % 1000 / 1000 * 0.12 : 2; s.outT = 0; s.outDone = false;
  return s;
}
export const tile = (s, c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS) ? null : s.tiles[r * COLS + c];
const solid = (s, x, y) => { const t = tile(s, Math.floor(x / T), Math.floor(y / T)); return !t || t.kind !== 'floor'; };

// 向いている先のマス
export function facing(s) {
  const p = s.p;
  const c = Math.floor((p.x + p.fx * 16) / T), r = Math.floor((p.y + p.fy * 16) / T);
  const t = tile(s, c, r);
  return t && t.kind !== 'floor' ? t : null;
}

export function step(s, inp) {
  s.fx = [];
  const P = inp & ~s.prevIn; s.prevIn = inp;
  if (s.over) return;
  s.f++;
  if (s.ikioi > 0) s.ikioi--;
  const p = s.p, st = STAGES[s.stage];
  // 動く
  let mx = ((inp & K.R) ? 1 : 0) - ((inp & K.L) ? 1 : 0), my = ((inp & K.D) ? 1 : 0) - ((inp & K.U) ? 1 : 0);
  if (p.dashCd > 0) p.dashCd--;
  const ft0 = facing(s), canChop = ft0 && ft0.kind === 'board' && ft0.item && !ft0.item.plate && ING[ft0.item.k].chop && ft0.item.st === 'raw';
  if ((P & K.B) && !canChop && p.dashCd <= 0 && !(ft0 && ft0.kind === 'board')) { p.dash = 9; p.dashCd = 32; snd(s, 'dash'); fx(s, 'dash'); }
  if (p.dash > 0) { p.dash--; if (!mx && !my) { mx = p.fx; my = p.fy; } }
  if (mx || my) {
    if (mx && my) { if (Math.abs(p.fx) > 0) { p.fx = 0; p.fy = my; } else { p.fx = mx; p.fy = 0; } } // 斜めは最後の向きと違う方を向く
    else { p.fx = mx; p.fy = my; }
    const sp = (p.dash > 0 ? 4.6 : (s.tools.zori ? 2.2 : 2.0) * (s.ikioi > 0 ? IKIOI_SPD : 1)) / (mx && my ? 1.41 : 1), R = 7;
    if (mx) {
      const ex = p.x + mx * sp + mx * R;
      const b1 = solid(s, ex, p.y - R + 1), b2 = solid(s, ex, p.y + R - 1);
      if (!b1 && !b2) p.x += mx * sp;
      else if (b1 !== b2 && !my) p.y += b1 ? sp : -sp; // 角に引っかかったら少しずらす
    }
    if (my) {
      const ey = p.y + my * sp + my * R;
      const b1 = solid(s, p.x - R + 1, ey), b2 = solid(s, p.x + R - 1, ey);
      if (!b1 && !b2) p.y += my * sp;
      else if (b1 !== b2 && !mx) p.x += b1 ? sp : -sp;
    }
    p.walk++;
    p.chopping = false;
  }
  // 持つ・置く
  if (P & K.A) interact(s);
  // 投げる
  if (P & K.C) throwItem(s);
  flyStep(s);
  // 切る（押している間）
  const ft = facing(s);
  p.chopping = false;
  if ((inp & K.B) && ft && ft.kind === 'board' && ft.item && !ft.item.plate && ING[ft.item.k].chop && ft.item.st === 'raw' && !(mx || my)) {
    p.chopping = true; ft.t++; if (s.tools.knife && s.f % 4 === 0) ft.t++; if (s.ikioi > 0 && s.f % 3 === 0) ft.t++;
    // トントン切り: 押しなおすたびに TAP_ADD 進む（TAP_GAP フレームより速い連打は数えない）。続けると「トントン拍子」で1打ごとに少しずつ増える
    if ((P & K.B) && s.f - (p.tapF ?? -99) >= TAP_GAP) {
      p.tapN = s.f - (p.tapF ?? -99) <= TAP_KEEP ? (p.tapN || 0) + 1 : 1; p.tapF = s.f; s.taps = (s.taps || 0) + 1;
      const add = TAP_ADD + Math.min(TAP_MAXN, p.tapN - 1) * TAP_STEP; ft.t += add;
      snd(s, 'chop'); fx(s, 'chip', { c: ft.c, r: ft.r, k: ft.item.k }); fx(s, 'tap', { c: ft.c, r: ft.r, n: p.tapN });
    }
    if (ft.t % 18 === 1) { snd(s, 'chop'); fx(s, 'chip', { c: ft.c, r: ft.r, k: ft.item.k }); }
    if (ft.t >= CHOP_TIME) { ft.item.st = 'chop'; ft.t = 0; snd(s, 'done'); fx(s, 'pop', { c: ft.c, r: ft.r }); }
  } else if ((P & K.B) && ft && ft.kind === 'board' && !ft.item) fx(s, 'msg', { text: 'まな板に切る材料をのせよう' });
  // 鍋・フライパン
  for (const t of s.tiles) {
    if (!STOVE[t.kind]) continue;
    if (t.fire) { // 火事: 手ぶらで叩いて消す。長く放っておくと隣のこんろに移る
      t.fire.t++;
      if (t.fire.t % 30 === 0) snd(s, 'fire');
      if (t.fire.t === FIRE_SPREAD) for (const u of s.tiles) if (STOVE[u.kind] && !u.fire && Math.abs(u.c - t.c) + Math.abs(u.r - t.r) === 1) { u.fire = { hp: FIRE_HP, t: 0 }; if (u.item && !u.item.plate) u.item.st = 'burn'; s.fires = (s.fires || 0) + 1; fx(s, 'fire', { c: u.c, r: u.r }); fx(s, 'msg', { text: '火がとなりに移った！' }); }
      continue;
    }
    if (!t.item || t.item.plate) continue;
    const it = t.item;
    if (it.st === 'burn') {
      it.burnT = (it.burnT || 0) + 1;
      if (it.burnT === FIRE_AFTER - 120) fx(s, 'msg', { text: `${t.kind === 'pot' ? '鍋' : t.kind === 'fry' ? '揚げ鍋' : 'フライパン'}から煙が！ 早く捨て場へ` });
      if (it.burnT >= FIRE_AFTER) { t.fire = { hp: FIRE_HP, t: 0 }; s.fires = (s.fires || 0) + 1; snd(s, 'fire'); fx(s, 'fire', { c: t.c, r: t.r }); fx(s, 'shake', { n: 8 }); fx(s, 'msg', { text: '火が出た！ 手ぶらで何度か叩いて消そう' }); }
      continue;
    }
    const t0 = t.t;
    t.t++;
    if (t.high) { t.hacc = (t.hacc || 0) + HIGH_K - 1; while (t.hacc >= 1) { t.hacc -= 1; t.t++; } }
    const cooked = it.st === 'cook' || it.st === 'soup';
    if (!cooked && s.tools.pot && s.f % 7 === 0) t.t++;
    if (!cooked && t.t >= COOK[t.kind] * (ING[it.k].cookK || 1)) { it.st = it.k === 'tofu' ? 'soup' : 'cook'; t.t = 0; snd(s, 'done'); fx(s, 'pop', { c: t.c, r: t.r }); }
    else if (cooked && t.t >= BURN[t.kind]) { it.st = 'burn'; t.t = 0; snd(s, 'burn'); fx(s, 'smoke', { c: t.c, r: t.r }); fx(s, 'shake', { n: 6 }); fx(s, 'msg', { text: `${ING[it.k].name}が焦げた！ 捨て場へ` }); }
    else if (cooked && t0 < BURN[t.kind] - 150 && t.t >= BURN[t.kind] - 150) snd(s, 'warn');
    if (t.t % 40 === 0) snd(s, t.kind === 'pot' ? 'boil' : 'sizzle');
  }
  // 水場: ゆでたそばを RINSE_T フレームで冷たいそばに（焦げない）
  for (const t of s.tiles) {
    if (t.kind !== 'sink' || !t.item || t.item.plate || t.item.st !== 'cook') continue;
    if (++t.t >= RINSE_T) { t.item.st = 'cold'; t.t = 0; s.rinsed = (s.rinsed || 0) + 1; snd(s, 'done'); fx(s, 'pop', { c: t.c, r: t.r }); fx(s, 'rinsed', { c: t.c, r: t.r }); }
  }
  // 回る台: 輪がまるごと BELT_T フレームに1マス回る。受け渡し口のとなりを通るとき、注文に合うお皿はひとりでに出る（合わなければ回りつづける）
  if (s.belts.length) {
    const ph = s.f % BELT_T;
    if (ph === 0) { const its = s.belts.map(t => t.item); s.belts.forEach((t, i) => { s.belts[(i + 1) % its.length].item = its[i]; }); }
    if (ph === BELT_T >> 1) for (const t of s.belts) {
      if (!t.item || !t.item.plate || !t.item.parts.length || !orderFor(s, t.item)) continue;
      const sv = [[1, 0], [0, -1], [0, 1], [-1, 0]].map(([dc, dr]) => tile(s, t.c + dc, t.r + dr)).find(q => q && q.kind === 'serve');
      if (sv) { const pl = t.item; t.item = null; s.beltServed = (s.beltServed || 0) + 1; serve(s, sv, pl); }
    }
  }
  // 停電
  if (!s.outDone && 1 - s.timeLeft / (st.time * 60) >= s.outAt) { s.outDone = true; s.outT = OUT_T; fx(s, 'outage', { on: true }); snd(s, 'warn'); }
  if (s.outT > 0 && --s.outT === 0) { fx(s, 'outage', { on: false }); snd(s, 'done'); }
  // 注文
  for (const o of s.orders) if (!(s.outT > 0 && s.f % 2)) o.left--;
  for (const o of s.orders.filter(o => o.left <= 0)) { if (o.grp) (s.grpMissed || (s.grpMissed = {}))[o.grp] = true; s.missed++; s.score = Math.max(0, s.score - (o.vip || o.kind === 'bento' ? 20 : 10)); s.streak = 0; snd(s, 'miss'); fx(s, 'miss', { name: RECIPES[o.id].name }); fx(s, 'shake', { n: 8 }); fx(s, 'leave', { n: o.n }); }
  s.orders = s.orders.filter(o => o.left > 0);
  { // 混雑時間
    const el = 1 - s.timeLeft / (st.time * 60), on = el >= RUSH[0] && el < RUSH[1];
    if (on && !s.rush) { s.rush = true; s.nextOrder = Math.min(s.nextOrder, 30); fx(s, 'rush', { on: true }); snd(s, 'rush'); }
    else if (!on && s.rush) { s.rush = false; fx(s, 'rush', { on: false }); }
  }
  if (!s.bentoDone && s.stage >= 2 && s.orders.length < MAX_ORDERS && 1 - s.timeLeft / (st.time * 60) >= BENTO_AT) { s.bentoDone = true; newBento(s); }
  if (--s.nextOrder <= 0) {
    if (s.orders.length < MAX_ORDERS) newOrder(s);
    const elapsed = 1 - s.timeLeft / (st.time * 60);
    s.nextOrder = Math.round(st.interval * 60 * (1 - elapsed * 0.25) * (s.orders.length <= 1 ? 0.5 : 1) * (s.rush ? 0.6 : 1));
  }
  updateCat(s, st);
  // ラストオーダー: 残り LAST_T フレームから、出すたびに LAST_PTS のおまけ。残り10秒は1秒ごとに時計の音
  if (!s.last && s.timeLeft <= LAST_T) { s.last = true; fx(s, 'last', {}); snd(s, 'rush'); }
  if (s.last && s.timeLeft <= 600 && s.timeLeft % 60 === 0 && s.timeLeft > 0) snd(s, 'tick');
  if (--s.timeLeft <= 0) { s.timeLeft = 0; s.over = true; snd(s, 'end'); }
}
export const OUT_T = 600;
// ---- のら猫 ----
const CAT_SP = 1.15;
const steal = t => (t.kind === 'counter' || t.kind === 'board') && t.item && !(t.item.plate && !t.item.parts.length) && t.item.st !== 'burn';
function catPath(s, c0, r0, goal) { // 床だけを通る幅優先。goal(c, r) が真の床に着くまでの道
  const prev = new Map(), key = (c, r) => r * COLS + c, q = [[c0, r0]]; prev.set(key(c0, r0), -1);
  while (q.length) {
    const [c, r] = q.shift();
    if (goal(c, r)) { const out = []; let k = key(c, r); while (k !== -1) { out.unshift([k % COLS, Math.floor(k / COLS)]); k = prev.get(k); } return out; }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = tile(s, c + dc, r + dr); if (t && t.kind === 'floor' && !prev.has(key(c + dc, r + dr))) { prev.set(key(c + dc, r + dr), key(c, r)); q.push([c + dc, r + dr]); } }
  }
  return null;
}
function updateCat(s, st) {
  const el = 1 - s.timeLeft / (st.time * 60);
  if (!s.cat && s.catAt.length && el >= s.catAt[0]) {
    s.catAt.shift();
    // 料理人からいちばん遠い床から出てくる
    let best = null, bd = -1;
    for (const t of s.tiles) if (t.kind === 'floor') { const d = Math.hypot(t.c * T + 12 - s.p.x, t.r * T + 12 - s.p.y); if (d > bd) { bd = d; best = t; } }
    if (best) { s.cat = { x: best.c * T + 12, y: best.r * T + 12, c: best.c, r: best.r, mode: 'seek', t: 0, path: null, tgt: null, face: 1, life: 60 * 22 }; fx(s, 'catIn', { x: s.cat.x, y: s.cat.y }); snd(s, 'cat'); }
  }
  const k = s.cat; if (!k) return;
  k.t++; k.life--;
  const p = s.p;
  if (k.mode !== 'run' && Math.hypot(p.x - k.x, p.y - k.y) < 16) { k.mode = 'run'; k.t = 0; k.path = null; s.catShoo++; s.score += 5; fx(s, 'catShoo', { x: k.x, y: k.y }); snd(s, 'cat'); }
  if (k.mode === 'seek') {
    if (k.tgt && !steal(k.tgt)) { k.tgt = null; k.path = null; }
    if (!k.path || k.t % 30 === 0) {
      const c = Math.floor(k.x / T), r = Math.floor(k.y / T);
      const near = (cc, rr) => { for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = tile(s, cc + dc, rr + dr); if (t && steal(t)) return t; } return null; };
      const path = catPath(s, c, r, (cc, rr) => !!near(cc, rr));
      if (path) { k.path = path; const [lc, lr] = path[path.length - 1]; k.tgt = near(lc, lr); } else { k.path = null; k.tgt = null; }
    }
    if (k.path && k.path.length) {
      const [nc, nr] = k.path[0], tx = nc * T + 12, ty = nr * T + 12, dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy);
      if (d < 1.2) { k.x = tx; k.y = ty; k.path.shift(); if (!k.path.length && k.tgt) { k.mode = 'eye'; k.t = 0; fx(s, 'catEye', { x: k.x, y: k.y }); } }
      else { k.x += dx / d * CAT_SP; k.y += dy / d * CAT_SP; if (Math.abs(dx) > 0.3) k.face = Math.sign(dx); }
    }
    if (k.life <= 0) { k.mode = 'run'; k.t = 0; }
  } else if (k.mode === 'eye') { // ねらっている（ここで追い払えば間に合う）
    if (!k.tgt || !steal(k.tgt)) { k.mode = 'seek'; k.path = null; k.t = 0; }
    else if (k.t >= 75) {
      const it = k.tgt.item; k.tgt.item = null; k.tgt.t = 0; s.catSteal++;
      fx(s, 'catSteal', { x: k.tgt.c * T + 12, y: k.tgt.r * T + 12, name: itemName(it) }); snd(s, 'burn');
      k.mode = 'run'; k.t = 0; k.got = it.plate ? 'plate' : it.k;
    }
  } else if (k.mode === 'run') {
    if (k.t === 1) k.face = k.x < p.x ? -1 : 1;
    k.x += k.face * 2.2; k.y += Math.sin(k.t * 0.5) * 0.4;
    if (k.t > 40) { fx(s, 'catOut', { x: k.x, y: k.y }); s.cat = null; }
  }
}


export const LAST_T = 60 * 20, LAST_PTS = 8;
export const RUSH = [0.45, 0.65], RUSH_MUL = 1.5, VIP_P = 0.16, KID_P = 0.12, GROUP_P = 0.09, GROUP_BONUS = 30;
let orderSeq = 0;
// 食通: 4店目から、火を使う料理のふつうの注文のうち TSUU_P が食通（くじは使わず注文の番号のハッシュで決める）。絶品の品を入れて出すと料理の点がもう1回ぶん、絶品でないと心づけなし
export const TSUU_P = 0.18, TSUU_STAGE = 3;
export const tsuuOk = id => RECIPES[id].parts.some(p => p.endsWith(':cook') || p.endsWith(':soup'));
export const BENTO_AT = 0.22, BENTO_N = 3, BENTO_BONUS = 0.8;
function newBento(s) {
  const pool = STAGES[s.stage].pool;
  const ids = Object.keys(pool).filter(k => RECIPES[k].parts.length === 2);
  const list = ids.length ? ids : Object.keys(pool);
  const id = list[Math.floor(rnd(s) * list.length)];
  const pat = Math.round(PATIENCE(RECIPES[id].parts.length) * 3 * (s.tools.noren ? 1.1 : 1));
  s.orders.push({ id, left: pat, max: pat, n: ++orderSeq, vip: false, kind: 'bento', need: BENTO_N, got: 0 });
  snd(s, 'vip'); fx(s, 'bento', { name: RECIPES[id].name, n: BENTO_N });
}
function newOrder(s) {
  const pool = STAGES[s.stage].pool;
  const tot = Object.values(pool).reduce((a, b) => a + b, 0);
  let x = rnd(s) * tot, id = Object.keys(pool)[0];
  const W = (k, w) => (s.daily && s.daily.mod === 'pick' && s.daily.dish === k ? w * 3 : w);
  x = rnd(s) * Object.entries(pool).reduce((a, [k, w]) => a + W(k, w), 0);
  for (const [k, w] of Object.entries(pool)) { x -= W(k, w); if (x < 0) { id = k; break; } }
  const n = RECIPES[id].parts.length;
  const el = 1 - s.timeLeft / (STAGES[s.stage].time * 60);
  const mod = s.daily && s.daily.mod;
  const vip = el > 0.15 && !s.orders.some(o => o.vip) && rnd(s) < (mod === 'vip' ? 0.45 : VIP_P);
  // お客さんの種類（2店目から）: 子ども=待てる時間が短いが心づけが多い / 団体=同じ料理を2つ。両方出すとまとめてお礼
  let kind = '';
  if (!vip && s.stage >= 1 && el > 0.1) { const r = rnd(s); if (r < KID_P) kind = 'kid'; else if (r < KID_P + GROUP_P && s.orders.length <= MAX_ORDERS - 2) kind = 'group'; }
  const pat = Math.round(PATIENCE(n) * (vip ? 0.7 : 1) * (kind === 'kid' ? 0.65 : kind === 'group' ? 1.15 : 1) * (mod === 'hurry' ? 0.75 : 1) * (s.tools.noren ? 1.1 : 1));
  if (kind === 'group') {
    const g = ++orderSeq;
    s.orders.push({ id, left: pat, max: pat, n: g, vip: false, kind, grp: g });
    s.orders.push({ id, left: pat, max: pat, n: ++orderSeq, vip: false, kind, grp: g });
    snd(s, 'order'); fx(s, 'group', { name: RECIPES[id].name });
    return;
  }
  if (!vip && kind === '' && s.stage >= TSUU_STAGE && el > 0.1 && tsuuOk(id) && (Math.imul(orderSeq + 1 + s.seedTag, 2654435761) >>> 0) % 1000 < TSUU_P * 1000) kind = 'tsuu';
  s.orders.push({ id, left: pat, max: pat, n: ++orderSeq, vip, kind });
  if (kind === 'tsuu') fx(s, 'tsuu', { name: RECIPES[id].name });
  if (kind === 'kid') fx(s, 'kid', { name: RECIPES[id].name });
  snd(s, vip ? 'vip' : 'order');
  if (vip) fx(s, 'vip', { name: RECIPES[id].name });
}

// 皿に部品をのせられるか
function canAddToPlate(plate, it) {
  if (!it || it.plate || it.st === 'burn') return false;
  const id = partId(it);
  if (!PART_NAME[id]) return false;
  if (plate.parts.includes(id) || plate.parts.length >= 3) return false;
  return true;
}
function addToPlate(s, plate, it) { plate.parts.push(partId(it)); plate.parts.sort(); if (it.zep) plate.zep = (plate.zep || 0) + 1; snd(s, 'plate'); }
// 絶品: 火が通ってから ZEP_T フレームのうちに火から下ろすと、その品は「絶品」。出すとひと品ごとに ZEP_PTS
export const ZEP_T = 100, ZEP_PTS = 10;
function markZep(s, t) {
  const it = t.item;
  if ((it.st === 'cook' || it.st === 'soup') && t.t < ZEP_T && !it.zep) { it.zep = true; s.zeps = (s.zeps || 0) + 1; fx(s, 'zep', { c: t.c, r: t.r }); snd(s, 'zep'); }
}

const FIRE_AFTER = 300, FIRE_HP = 4, FIRE_SPREAD = 600;
// 投げる: 材料（お皿は不可）を向いている先へ。まっすぐ飛んで、最初に当たった台が受けられれば乗る
function catchOk(s, t, it) {
  if (!t || t.fire) return false;
  if (t.kind === 'trash') return true;
  if (t.kind === 'counter' || t.kind === 'belt') return !t.item || (t.item.plate && canAddToPlate(t.item, it));
  if (t.kind === 'board') return !t.item;
  if (t.kind === 'sink') return !t.item && ING[it.k].rinse && it.st === 'cook';
  if (STOVE[t.kind]) return !t.item && ((ING[it.k].cook === t.kind && it.st === 'raw') || (t.kind === 'pot' && it.k === 'tofu' && it.st === 'chop'));
  return false;
}
function throwTarget(s) {
  const p = s.p; let c = Math.floor(p.x / T), r = Math.floor(p.y / T);
  for (let i = 0; i < COLS; i++) { c += p.fx; r += p.fy; const t = tile(s, c, r); if (!t) return null; if (t.kind !== 'floor') return t; }
  return null;
}
export function throwItem(s) {
  const p = s.p, h = p.hold;
  if (!h) { // 手ぶら: 向いているこんろの火加減を切りかえる（強火は火の通りも焦げるのも HIGH_K 倍はやい）
    const ft = facing(s);
    if (ft && STOVE[ft.kind] && !ft.fire) { ft.high = !ft.high; s.highUsed = (s.highUsed || 0) + 1; snd(s, ft.high ? 'fireUp' : 'fireDown'); fx(s, 'heat', { c: ft.c, r: ft.r, high: ft.high }); fx(s, 'msg', { text: ft.high ? '強火！ 早く火が通るが、焦げるのも早い' : '火を弱めた' }); }
    return;
  }
  if (h.plate) { fx(s, 'msg', { text: 'お皿は投げられない' }); snd(s, 'no'); return; }
  const t = throwTarget(s);
  if (!catchOk(s, t, h)) { fx(s, 'msg', { text: 'そこには投げられない' }); snd(s, 'no'); return; }
  const tx = (t.c + 0.5) * T, ty = (t.r + 0.5) * T, d = Math.hypot(tx - p.x, ty - p.y);
  (s.flying || (s.flying = [])).push({ it: h, x0: p.x, y0: p.y, c: t.c, r: t.r, t: 0, n: Math.max(6, Math.min(24, Math.round(d / 8))) });
  p.hold = null; s.thrown = (s.thrown || 0) + 1;
  snd(s, 'toss'); fx(s, 'toss', { x: p.x, y: p.y });
}
function flyStep(s) {
  if (!s.flying || !s.flying.length) return;
  for (let i = s.flying.length - 1; i >= 0; i--) {
    const q = s.flying[i]; if (++q.t < q.n) continue;
    s.flying.splice(i, 1);
    const t = tile(s, q.c, q.r), it = q.it;
    if (catchOk(s, t, it)) {
      if (t.kind === 'trash') snd(s, 'trash');
      else if ((t.kind === 'counter' || t.kind === 'belt') && t.item) { addToPlate(s, t.item, it); }
      else { t.item = it; t.t = 0; snd(s, STOVE[t.kind] ? (t.kind === 'pot' ? 'potin' : t.kind === 'fry' ? 'fryin' : 'panin') : 'put'); }
      fx(s, 'catch', { c: q.c, r: q.r });
    } else if (!s.p.hold) { s.p.hold = it; fx(s, 'msg', { text: '先がふさがって、手もとに戻ってきた' }); snd(s, 'pick'); }
    else { fx(s, 'msg', { text: ING[it.k].name + "を落としてしまった" }); snd(s, 'trash'); }
  }
}

export const HIGH_K = 1.6;
export const TAP_ADD = 9, TAP_GAP = 5, TAP_KEEP = 24, TAP_STEP = 1, TAP_MAXN = 4;
// 勢い: 5連続ごとに IKIOI_T フレーム、歩くのが IKIOI_SPD 倍・切るのが 1/3 速い
export const IKIOI_T = 60 * 12, IKIOI_SPD = 1.2;
export function interact(s) {
  const p = s.p, t = facing(s);
  if (!t) return;
  const h = p.hold;
  const say = text => fx(s, 'msg', { text });
  if (t.fire) {
    if (h) { say('火が出ている！ 手ぶらで叩いて消そう'); snd(s, 'no'); return; }
    t.fire.hp--; snd(s, 'pat'); fx(s, 'pat', { c: t.c, r: t.r });
    if (t.fire.hp <= 0) { t.fire = null; t.item = null; t.t = 0; s.firesOut = (s.firesOut || 0) + 1; snd(s, 'trash'); fx(s, 'smoke', { c: t.c, r: t.r }); fx(s, 'msg', { text: '火を消した！' }); }
    return;
  }
  switch (t.kind) {
    case 'crate':
      if (!h) { p.hold = { k: t.ing, st: 'raw' }; snd(s, 'pick'); if (!s.tossHint && !s.thrown && s.served >= 2 && s.f < 60 * 120) { s.tossHint = 1; say('材料は L（C・Q）で、向いている先の台や鍋へ投げられる'); } }
      else if (h.plate && t.ing === 'nori' && canAddToPlate(h, { k: 'nori', st: 'raw' })) addToPlate(s, h, { k: 'nori', st: 'raw' });
      else say('手がふさがっている');
      return;
    case 'plates':
      if (!h) { p.hold = { plate: true, parts: [] }; snd(s, 'pick'); }
      else if (canAddToPlate({ parts: [] }, h)) { const pl = { plate: true, parts: [] }; addToPlate(s, pl, h); p.hold = pl; }
      else say('手がふさがっている');
      return;
    case 'trash':
      if (!h) return;
      if (h.plate) { if (h.parts.length) { h.parts = []; snd(s, 'trash'); } }
      else { p.hold = null; snd(s, 'trash'); }
      return;
    case 'serve':
      if (!h || !h.plate || !h.parts.length) { say('料理をお皿にのせて出そう'); return; }
      serve(s, t);
      return;
    case 'pot': case 'pan': case 'fry': {
      if (t.item) markZep(s, t);
      if (!h && t.item) { p.hold = t.item; t.item = null; t.t = 0; snd(s, 'pick'); return; }
      if (h && h.plate && t.item) {
        if (canAddToPlate(h, t.item)) { addToPlate(s, h, t.item); t.item = null; t.t = 0; }
        else say(t.item.st === 'burn' ? '焦げたものはお皿にのせられない' : t.item.st === 'raw' ? 'まだ火が通っていない' : 'そのお皿にはのせられない');
        return;
      }
      if (h && !h.plate && !t.item) {
        const ok = (ING[h.k].cook === t.kind && h.st === 'raw') || (t.kind === 'pot' && h.k === 'tofu' && h.st === 'chop');
        if (ok) { t.item = h; p.hold = null; t.t = 0; snd(s, t.kind === 'pot' ? 'potin' : t.kind === 'fry' ? 'fryin' : 'panin'); }
        else say(t.kind === 'pot' ? '鍋で煮るのは米・大根・そばと、切った豆腐' : t.kind === 'fry' ? '揚げ鍋で揚げるのはエビと鶏肉' : 'フライパンで焼くのは魚と卵とイカ');
        return;
      }
      if (h && t.item) say('鍋がふさがっている');
      return;
    }
    case 'sink':
      if (!h && t.item) { p.hold = t.item; t.item = null; t.t = 0; snd(s, 'pick'); return; }
      if (h && !h.plate && !t.item) { if (ING[h.k].rinse && h.st === 'cook') { t.item = h; p.hold = null; t.t = 0; snd(s, 'rinse'); fx(s, 'splash', { c: t.c, r: t.r }); } else say('水場はゆでたそばを水で締める所'); return; }
      if (h && h.plate && t.item) { if (t.item.st === 'cook') say('まだ締めている'); else if (canAddToPlate(h, t.item)) { addToPlate(s, h, t.item); t.item = null; t.t = 0; } else say('そのお皿にはのせられない'); return; }
      if (h && t.item) say('水場がふさがっている');
      return;
    case 'board':
      if (!h && t.item) { p.hold = t.item; t.item = null; t.t = 0; snd(s, 'pick'); return; }
      if (h && !h.plate && !t.item) { t.item = h; p.hold = null; t.t = 0; snd(s, 'put'); if (ING[h.k].chop && h.st === 'raw') say('B（K・X）を押し続けて切る'); return; }
      if (h && h.plate && t.item) { if (canAddToPlate(h, t.item)) { addToPlate(s, h, t.item); t.item = null; t.t = 0; } else say(t.item.st === 'raw' && ING[t.item.k].chop ? 'まだ切っていない' : 'そのお皿にはのせられない'); return; }
      return;
    case 'counter': case 'belt':
      if (!h && t.item) { p.hold = t.item; t.item = null; snd(s, 'pick'); return; }
      if (h && !t.item) { t.item = h; p.hold = null; snd(s, 'put'); return; }
      if (h && t.item) {
        // 皿と材料を合わせる
        if (t.item.plate && !h.plate && canAddToPlate(t.item, h)) { addToPlate(s, t.item, h); p.hold = null; return; }
        if (h.plate && !t.item.plate && canAddToPlate(h, t.item)) { addToPlate(s, h, t.item); t.item = null; return; }
        if (h.plate && t.item.plate && !h.parts.length) { return; }
        say('ここはふさがっている');
      }
      return;
  }
}

// いちばん待っている（残りの短い）注文から合うものを探す
function orderFor(s, plate) {
  const key = plate.parts.slice().sort().join('|');
  return s.orders.filter(o => RECIPES[o.id].parts.slice().sort().join('|') === key).sort((a, b) => a.left - b.left)[0];
}
function serve(s, t, plate = null) { // plate: 回る台から出るお皿（なければ手に持ったお皿）
  const p = s.p, h = plate || p.hold;
  const cand = orderFor(s, h);
  if (!cand) { fx(s, 'msg', { text: 'その料理の注文は入っていない' }); snd(s, 'no'); return; }
  const rc = RECIPES[cand.id];
  const bento = cand.kind === 'bento'; if (bento) { cand.got++; cand.left = Math.min(cand.max, cand.left + Math.round(cand.max * 0.35)); }
  const bentoDone = bento && cand.got >= cand.need, bentoPts = bentoDone ? Math.round(rc.value * cand.need * BENTO_BONUS) : 0;
  const tsuu = cand.kind === 'tsuu', tsuuHit = tsuu && (h.zep || 0) > 0, tsuuPts = tsuuHit ? rc.value : 0;
  if (tsuu) { if (tsuuHit) s.tsuuOk = (s.tsuuOk || 0) + 1; else s.tsuuNg = (s.tsuuNg || 0) + 1; }
  const tip = (bento && !bentoDone) || (tsuu && !tsuuHit) ? 0 : Math.round(rc.value * (cand.kind === 'kid' ? 1.1 : 0.5) * (cand.left / cand.max));
  s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
  const bonus = s.streak >= 2 ? 4 * Math.min(s.streak - 1, 5) : 0;
  const rushPts = s.rush ? Math.round(rc.value * (RUSH_MUL - 1)) : 0;
  const vipPts = cand.vip ? rc.value : 0;
  const dmod = s.daily && s.daily.mod;
  const dayPts = dmod === 'hurry' ? Math.round(rc.value * 0.3) : dmod === 'pick' && s.daily.dish === cand.id ? rc.value : 0;
  const okaPts = cand.kind === 'okawari' ? Math.round(rc.value * 0.5) : 0;
  const grpPts = cand.grp && !s.orders.some(o => o !== cand && o.grp === cand.grp) && !s.grpMissed?.[cand.grp] ? GROUP_BONUS : 0;
  const zepPts = (h.zep || 0) * ZEP_PTS, lastPts = s.last ? LAST_PTS : 0;
  if (lastPts) s.lastServed = (s.lastServed || 0) + 1;
  s.score += rc.value + tip + bonus + rushPts + vipPts + dayPts + grpPts + bentoPts + okaPts + zepPts + lastPts + tsuuPts; s.served++; (s.dishCount || (s.dishCount = {}))[cand.id] = (s.dishCount[cand.id] || 0) + 1; if (cand.vip) s.vips = (s.vips || 0) + 1;
  if (bentoDone) s.bentos = (s.bentos || 0) + 1;
  if (!bento || bentoDone) s.orders = s.orders.filter(o => o !== cand);
  if (!plate) p.hold = null;
  // おかわり: 早く出せた品の少ないふつうの料理は、ときどき同じものをもう一皿（待てる時間は短く、点は1.5倍）。くじは使わない
  if ((cand.kind === '' || cand.kind === 'kid') && !cand.vip && rc.parts.length <= 2 && cand.left / cand.max > 0.5 && (s.served * 7 + cand.n * 3) % 5 === 0 && s.orders.length < MAX_ORDERS) {
    const pat = Math.round(PATIENCE(rc.parts.length) * 0.6 * (s.tools.noren ? 1.1 : 1));
    s.orders.push({ id: cand.id, left: pat, max: pat, n: ++orderSeq, vip: false, kind: 'okawari' });
    s.okawari = (s.okawari || 0) + 1; fx(s, 'okawari', { name: rc.name });
  }
  snd(s, 'serve'); if (s.streak >= 2) snd(s, 'streak'); if (s.streak >= 5 && s.streak % 5 === 0) { snd(s, 'hanjo'); s.ikioi = IKIOI_T; s.ikiois = (s.ikiois || 0) + 1; }
  fx(s, 'served', { name: rc.name, pts: rc.value, tip, tsuu: tsuu ? (tsuuHit ? tsuuPts : -1) : 0, bonus, oka: okaPts, zep: zepPts, last: lastPts, streak: s.streak, c: t.c, r: t.r, n: cand.n, id: cand.id, rush: rushPts, vip: vipPts, grp: grpPts, kid: cand.kind === 'kid', bento: bento ? `${cand.got}/${cand.need}` : '', bentoPts });
  if (!s.orders.length) s.nextOrder = Math.min(s.nextOrder, 60);
}

export function stars(s) { const th = STAGES[s.stage].stars; return s.score >= th[2] ? 3 : s.score >= th[1] ? 2 : s.score >= th[0] ? 1 : 0; }

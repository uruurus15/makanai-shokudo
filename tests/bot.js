// 検証用ボット: いちばん急ぎの注文を、マス目の上で順番に作る（火にかける→切る→集める→出す）
import { T, COLS, ROWS, K, ING, RECIPES, BURN } from '../src/data.js';
import { tile, facing } from '../src/sim.js';

export function makeBot() {
  let steps = [], cur = null, pressPhase = 0, reserved = new Set();
  return function bot(s) {
    if (s.over) return 0;
    if (!cur) {
      if (!steps.length) { steps = plan(s, reserved); (s._log = s._log || []).push(s.f + ':' + (s._why || '') + ':' + steps.length); s._why = ''; }
      cur = steps.shift();
      pressPhase = 0;
      if (!cur) return 0;
    }
    const r = cur(s);
    if (r === 'done') { cur = null; return 0; }
    if (r === 'abort') { s._why = 'abort'; cur = null; steps = []; reserved.clear(); return 0; }
    return r;
  };
}

const tilesOf = (s, kind, extra = () => true) => s.tiles.filter(t => t.kind === kind && extra(t) && approach(s, t));
function approach(s, t) { // 届く床
  for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const f = tile(s, t.c + dc, t.r + dr); if (f && f.kind === 'floor') return true; }
  return false;
}
function near(s, list) {
  const p = s.p, pc = Math.floor(p.x / T), pr = Math.floor(p.y / T);
  return list.slice().sort((a, b) => (Math.abs(a.c - pc) + Math.abs(a.r - pr)) - (Math.abs(b.c - pc) + Math.abs(b.r - pr)))[0];
}

function plan(s, reserved) {
  const steps = [];
  // 手に何か持っていたら置く／捨てる
  if (s.p.hold) { if (s.p.hold.plate) steps.push(...actAt(() => near(s, tilesOf(s, 'counter', t => !t.item)))); else steps.push(...actAt(() => near(s, tilesOf(s, 'trash')))); return steps; }
  // 焦げたものの片づけ
  for (const t of s.tiles) if ((t.kind === 'pot' || t.kind === 'pan' || t.kind === 'fry' || t.kind === 'board') && t.item && t.item.st === 'burn') { steps.push(...actAt(() => t), ...actAt(() => near(s, tilesOf(s, 'trash')))); return steps; }
  // 台に残っている出来上がりのお皿が注文に合えば、それを出す
  const keyOf = arr => arr.slice().sort().join('|');
  for (const od of s.orders.slice().sort((a, b) => a.left - b.left)) {
    const ready = tilesOf(s, 'counter', t => t.item && t.item.plate && keyOf(t.item.parts) === keyOf(RECIPES[od.id].parts))[0];
    if (ready) { steps.push(...actAt(() => ready), ...actAt(() => near(s, tilesOf(s, 'belt', t => !t.item)) || near(s, tilesOf(s, 'serve')))); return steps; }
  }
  // 注文に合わない残りのお皿が多いときは中身を捨てる
  const stale = tilesOf(s, 'counter', t => t.item && t.item.plate && t.item.parts.length && !s.orders.some(od => RECIPES[od.id].parts.every(x => x === undefined) || keyOf(t.item.parts) === keyOf(RECIPES[od.id].parts)));
  if (stale.length >= 2) { const t0 = stale[0]; steps.push(...actAt(() => t0), ...actAt(() => near(s, tilesOf(s, 'trash'))), ...actAt(() => near(s, tilesOf(s, 'counter', t => !t.item)))); return steps; }
  const urg = o => o.kind === 'bento' ? o.left * 0.3 : o.left;
  // 回る台にもうのっているお皿の注文は、作り直さない
  const riding = (s.belts || []).filter(t => t.item && t.item.plate).map(t => keyOf(t.item.parts));
  const o = s.orders.slice().sort((a, b) => urg(a) - urg(b)).filter(od => { const i = riding.indexOf(keyOf(RECIPES[od.id].parts)); if (i >= 0) { riding.splice(i, 1); return od.kind === 'bento'; } return true; })[0];
  if (!o) return [() => (s.orders.length ? 'done' : 0)];
  reserved.clear();
  const parts = RECIPES[o.id].parts;
  const serveT = tilesOf(s, 'serve')[0];
  const stoves = s.tiles.filter(t => t.kind === 'pot' || t.kind === 'pan' || t.kind === 'fry');
  const md = (a, b) => Math.abs(a.c - b.c) + Math.abs(a.r - b.r);
  const belts = tilesOf(s, 'belt'), toServe = t => belts.length ? belts.reduce((m, x) => Math.min(m, md(t, x)), 99) : md(t, serveT); // 回る台があれば、いちばん近い台まで
  const score = t => toServe(t) + stoves.reduce((m, x) => Math.min(m, md(t, x)), 99) * 0.8;
  const asm = tilesOf(s, 'counter', t => !t.item).sort((a, b) => score(a) - score(b))[0];
  if (!asm) return [() => 'done'];
  const crate = k => () => near(s, tilesOf(s, 'crate', t => t.ing === k));
  const board = () => near(s, tilesOf(s, 'board', t => !t.item)) || near(s, tilesOf(s, 'board'));
  const pick = kind => { const t = near(s, tilesOf(s, kind, t => !t.item && !reserved.has(t))); if (t) reserved.add(t); return t; };
  steps.push(...actAt(() => near(s, tilesOf(s, 'plates'))), ...actAt(() => asm));
  const cooking = [], cold = [];
  for (const id of parts) {
    const [k, st] = id.split(':');
    if (st === 'cold') { const pt = pick('pot'), sk = pick('sink'); if (!pt || !sk) return [() => 'done']; steps.push(...actAt(crate(k)), ...actAt(() => pt)); cold.push({ pt, sk }); }
  }
  for (const id of parts) {
    const [k, st] = id.split(':');
    if (st === 'soup') {
      const pt = pick('pot'); if (!pt) return [() => 'done'];
      let b; steps.push(...actAt(crate(k)), ...actAt(() => (b = board())), chop(() => b), ...actAt(() => b), ...actAt(() => pt)); cooking.push(pt);
    }
  }
  for (const id of parts) {
    const [k, st] = id.split(':');
    if (st === 'cook') { const pt = pick(ING[k].cook); if (!pt) return [() => 'done']; steps.push(...actAt(crate(k)), ...actAt(() => pt)); cooking.push(pt); }
  }
  for (const id of parts) {
    const [k, st] = id.split(':');
    if (st === 'chop') { let b; steps.push(...actAt(crate(k)), ...actAt(() => (b = board())), chop(() => b), ...actAt(() => b), ...actAt(() => asm)); }
    if (st === 'raw') steps.push(...actAt(crate(k)), ...actAt(() => asm));
  }
  for (const j of cold) { steps.push(waitFor(() => j.pt.item && j.pt.item.st !== 'raw'), ...actAt(() => j.pt), ...actAt(() => j.sk)); cooking.push(j.sk); }
  // 皿を持って火のところを回り、じかにのせる
  steps.push(...actAt(() => asm));
  if (cooking.length) steps.push(collectAll(cooking));
  steps.push(...actAt(() => near(s, tilesOf(s, 'belt', t => !t.item)) || serveT));
  return steps;
}

function waitFor(fn) { return () => fn() ? 'done' : 0; }
function chop(tf) { return s => { const t = tf(); if (!t || !t.item) return 'abort'; if (t.item.st !== 'raw') return 'done'; return facing(s) === t ? K.B : 'abort'; }; }
function actAt(tf) {
  let target = null, phase = 0;
  return [s => {
    if (!target) target = tf();
    if (!target) return 'abort';
    return goFace(s, target);
  }, s => { if (phase++ === 0) return K.A; return 'done'; }];
}

// 床のマスをたどって、target の隣に立ち、target を向く
function goFace(s, target) {
  const p = s.p;
  if (facing(s) === target) {
    const c = Math.floor(p.x / T), r = Math.floor(p.y / T);
    if (Math.abs(p.x - (c * T + 12)) < 5 && Math.abs(p.y - (r * T + 12)) < 5) return 'done';
  }
  const pc = Math.floor(p.x / T), pr = Math.floor(p.y / T);
  const goals = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dc, dr]) => [target.c + dc, target.r + dr]).filter(([c, r]) => { const f = tile(s, c, r); return f && f.kind === 'floor'; });
  const isGoal = (c, r) => goals.some(g => g[0] === c && g[1] === r);
  if (isGoal(pc, pr)) {
    const cx = pc * T + 12, cy = pr * T + 12;
    if (Math.abs(p.x - cx) > 2) return p.x < cx ? K.R : K.L;
    if (Math.abs(p.y - cy) > 2) return p.y < cy ? K.D : K.U;
    const dc = target.c - pc, dr = target.r - pr;
    return dc > 0 ? K.R : dc < 0 ? K.L : dr > 0 ? K.D : K.U;
  }
  // 幅優先
  const prev = new Map(), key = (c, r) => r * COLS + c; prev.set(key(pc, pr), -1);
  const q = [[pc, pr]]; let g = null;
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    if (isGoal(c, r)) { g = [c, r]; break; }
    for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nc = c + dc, nr = r + dr, f = tile(s, nc, nr);
      if (!f || f.kind !== 'floor' || prev.has(key(nc, nr))) continue;
      prev.set(key(nc, nr), key(c, r)); q.push([nc, nr]);
    }
  }
  if (!g) return 'abort';
  let k = key(g[0], g[1]);
  while (prev.get(k) !== key(pc, pr)) k = prev.get(k);
  const nc = k % COLS, nr = Math.floor(k / COLS);
  const cx = pc * T + 12, cy = pr * T + 12;
  if (nc !== pc) { if (Math.abs(p.y - cy) > 2) return p.y < cy ? K.D : K.U; return nc > pc ? K.R : K.L; }
  if (Math.abs(p.x - cx) > 2) return p.x < cx ? K.R : K.L;
  return nr > pr ? K.D : K.U;
}

// 皿を持ったまま、火にかけたものを焦げそうな順に集める
function collectAll(list) {
  let sub = [];
  return s => {
    for (;;) {
      if (!sub.length) {
        if (!list.length) return 'done';
        if (list.some(pt => pt.item && pt.item.st === 'burn')) return 'abort';
        const ready = list.filter(pt => pt.item && (pt.kind === 'sink' ? pt.item.st === 'cold' : (pt.item.st === 'cook' || pt.item.st === 'soup')));
        if (!ready.length) return 0;
        const rem = pt => (BURN[pt.kind] || 9999) - pt.t;
        const pt = ready.sort((a, b) => rem(a) - rem(b))[0];
        list.splice(list.indexOf(pt), 1);
        sub = [...actAt(() => pt)];
      }
      const r = sub[0](s);
      if (r === 'done') { sub.shift(); continue; }
      return r;
    }
  };
}

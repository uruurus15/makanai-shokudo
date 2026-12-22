// main.js — 画面・操作・ループ・保存
import { T, OX, OY, VW, VH, K, RECIPES, STAGES, PART_NAME , DAILY_MODS, dailyFor, TOOLS, toolsFor } from './data.js';
import { ACH, checkAch } from './ach.js';
import { newGame, step, stars, itemName } from './sim.js';
import { createRenderer, stageThumb } from './render.js';
import { paintItem } from './food.js';
import { woodTex, paperTex, clothTex } from './tex.js';
import { readInput, onKey, clearInput } from './input.js';
import * as audio from './audio.js';
import { VERSION } from './version.js';

const $ = id => document.getElementById(id);
const wrap = $('wrap'), canvas = $('game');
const R = createRenderer(canvas);
let s = null, mode = 'title', acc = 0, lastT = 0, shownAt = 0, countdown = 0;
let save = loadSave(), lastStars = 0;

function loadSave() { try { return Object.assign({ stars: {}, best: {}, daily: null }, JSON.parse(localStorage.getItem('makanai.save') || '{}')); } catch (e) { return { stars: {}, best: {} }; } }
function writeSave() { try { localStorage.setItem('makanai.save', JSON.stringify(save)); } catch (e) { /* 無視 */ } }

function fit() {
  const sc = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  const k = sc >= 2 ? Math.floor(sc * 4) / 4 : sc;
  wrap.style.width = Math.floor(VW * k) + 'px'; wrap.style.height = Math.floor(VH * k) + 'px';
  wrap.style.setProperty('--k', k);
}
window.addEventListener('resize', fit); fit();
for (const [k, u] of [['--wood', woodTex(256, 480, [[60, 32, 16], [124, 76, 42], [178, 122, 72]], 5, 3, true)], ['--rail', woodTex(640, 96, [[92, 54, 28], [164, 106, 60], [214, 158, 98]], 1, 8)], ['--board', woodTex(480, 96, [[116, 72, 36], [204, 148, 88], [246, 204, 144]], 1, 12)], ['--paper', paperTex(512, 512, [[236, 218, 180], [255, 247, 224]], 4)], ['--cloth', clothTex(256, 128, [40, 76, 134], 6)], ['--red', clothTex(256, 128, [190, 52, 38], 9)]]) wrap.style.setProperty(k, `url(${u})`);

// ---------- 画面 ----------
const screens = ['title', 'howto', 'pause', 'result', 'ach'];
// 実績
let achQ = [], achBusy = false;
function achieve(c) {
  const got = checkAch(save, c);
  if (!got.length) return;
  writeSave();
  achQ.push(...got); if (!achBusy) popAch();
}
function dayCtx(n) { return { stars: n || 0, served: s.served, missed: s.missed, bestStreak: s.bestStreak, bentos: s.bentos || 0, dishCount: s.dishCount, score: s.score }; }
function popAch() {
  const a = achQ.shift(); if (!a) { achBusy = false; return; }
  achBusy = true;
  const el = $('achpop'); el.innerHTML = `<small>実績</small><b>${a.name}</b><i>${a.desc}</i>`;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  audio.play('star');
  setTimeout(popAch, 2600);
}
function buildAch() {
  const box = $('ach-list'); box.innerHTML = '';
  const have = save.ach || {};
  for (const a of ACH) {
    const d = document.createElement('div'); d.className = 'achrow' + (have[a.id] ? ' got' : '');
    d.innerHTML = `<b>${have[a.id] ? '★' : '☆'} ${a.name}</b><span>${a.desc}</span>`;
    box.appendChild(d);
  }
  $('ach-count').textContent = `${ACH.filter(a => have[a.id]).length} / ${ACH.length}`;
}
function show(name) {
  if (name !== mode) shownAt = performance.now();
  mode = name;
  for (const n of screens) $('scr-' + n).classList.toggle('on', n === name);
  $('ui').classList.toggle('on', name === 'play' || name === 'pause' || name === 'count');
  const first = document.querySelector('#scr-' + name + ' button:not([disabled])');
  if (first) first.focus({ preventScroll: true });
  clearInput();
}
const guard = () => performance.now() - shownAt < 420;
function click(id, fn) { $(id).addEventListener('click', () => { if (guard()) return; audio.unlock(); audio.play('click'); fn(); }); }
click('b-howto', () => show('howto'));
click('b-ach', () => { buildAch(); show('ach'); });
click('b-ach-back', () => show('title'));
if (checkAch(save).length) writeSave();
click('b-how-back', () => show('title'));
click('b-resume', () => show('play'));
click('b-retry', () => startStage(s.stage));
click('b-quit', () => toTitle());
click('b-pause', () => { if (mode === 'play') show('pause'); });
click('b-res-next', () => { if (s.stage + 1 < STAGES.length) startStage(s.stage + 1); });
click('b-res-retry', () => startStage(s.stage, s.daily));
click('b-res-title', () => toTitle());
for (const id of ['b-sound', 'b-sound2']) click(id, () => { audio.setOn(!audio.isOn()); soundLabel(); });
function soundLabel() { for (const id of ['b-sound', 'b-sound2']) $(id).textContent = '音：' + (audio.isOn() ? 'あり' : 'なし'); }
soundLabel();
$('ver').textContent = 'v' + VERSION;

const unlocked = i => i === 0 || (save.stars[STAGES[i - 1].id] || 0) > 0;
const starStr = n => '★'.repeat(n) + '<span class="off">' + '★'.repeat(3 - n) + '</span>';
function toTitle() { s = null; renderStages(); show('title'); }
const thumbs = [];
function thumb(i) { return thumbs[i] || (thumbs[i] = `url(${stageThumb(newGame(i, 1)).toDataURL('image/jpeg', 0.88)})`); }
// 店の札の絵は、1枚ずつ合間に焼く
function lazyThumbs() { const q = [...document.querySelectorAll('.stage[data-i]')].filter(b => !b.style.getPropertyValue('--th')); const go = () => { const b = q.shift(); if (!b) return; if (b.isConnected) b.style.setProperty('--th', thumb(+b.dataset.i)); setTimeout(go, 16); }; setTimeout(go, 30); }
function renderStages() {
  const box = $('stages'); box.innerHTML = '';
  STAGES.forEach((st, i) => {
    const b = document.createElement('button'); b.className = 'stage';
    const ok = unlocked(i), n = save.stars[st.id] || 0, best = save.best[st.id];
    b.dataset.i = i; if (thumbs[i]) b.style.setProperty('--th', thumbs[i]);
    b.innerHTML = `<span class="no">${st.id}</span><span class="st">${ok ? starStr(n) : ''}</span><span class="tx"><span class="nm">${st.name}</span><span class="sb">${ok ? (best ? `いちばん ${best}点` : st.sub) : 'ひとつ前で★1 を取ると開く'}</span></span>`; b.title = st.sub;
    if (!ok) { b.classList.add('locked'); b.disabled = true; }
    b.addEventListener('click', () => { if (guard()) return; audio.unlock(); audio.play('click'); startStage(i); });
    box.appendChild(b);
  });
  const tot = Object.values(save.stars).reduce((a, b) => a + b, 0);
  // 今日のまかない
  { const d = today(), M = DAILY_MODS.find(x => x.id === d.mod), st = STAGES[d.stage];
    const mine = save.daily && save.daily.key === d.key ? save.daily : null;
    const b = document.createElement('button'); b.className = 'stage daily';
    b.dataset.i = d.stage; if (thumbs[d.stage]) b.style.setProperty('--th', thumbs[d.stage]);
    b.innerHTML = `<span class="no">日替わり</span><span class="tx"><span class="nm">今日のまかない</span><span class="sb">${mine ? `いちばん ${mine.best}点（${mine.tries}回）` : `${st.name}・${M.name}`}</span></span>`; b.title = `${d.key} ${st.name}・${M.name}：${M.desc(d)}`;
    b.addEventListener('click', () => { if (guard()) return; audio.unlock(); audio.play('click'); startStage(d.stage, d); });
    box.appendChild(b); }
  lazyThumbs();
  $('title-info').innerHTML = `<b>★</b> ${tot} / ${STAGES.length * 3}`;
  $('tools').innerHTML = '<small>道具</small>' + TOOLS.map(t => tot >= t.need ? `<span class="tool on" title="${t.text}">${t.name}<i>${t.text}</i></span>` : `<span class="tool" title="${t.text}">★${t.need} で開く<i>${t.text}</i></span>`).join('');
}

function today() { const t = new Date(); const key = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; let mx = 0; while (mx + 1 < STAGES.length && unlocked(mx + 1)) mx++; return dailyFor(key, mx); }
function starSum() { return Object.values(save.stars || {}).reduce((a, b) => a + b, 0); }
function startStage(i, daily = null) {
  s = newGame(i, daily ? daily.seed : (Date.now() & 0xffff) + i * 7919, daily, toolsFor(starSum()));
  R.reset();
  $('stage-name').textContent = `${STAGES[i].id}. ${STAGES[i].name}`;
  ticketEls.clear(); $('orders').innerHTML = '';
  lastStars = 0;
  if (daily) { const M = DAILY_MODS.find(x => x.id === daily.mod); $('stage-name').textContent = `今日のまかない・${STAGES[i].name}`; countdown = 150; show('count'); banner(`今日のまかない：${M.name}`, M.desc(daily)); audio.play('start'); hud(); return; }
  countdown = 150; show('count'); banner(STAGES[i].name, `${STAGES[i].time / 60 | 0}分${STAGES[i].time % 60 ? (STAGES[i].time % 60) + '秒' : ''}・★ ${STAGES[i].stars.join(' / ')} 点`);
  audio.play('start');
  hud();
}

// ---------- キー ----------
onKey(code => {
  audio.unlock();
  if (mode !== 'play' && mode !== 'count' && (code === 'Enter' || code === 'Space' || code === 'PadA')) {
    const a = document.activeElement;
    if (a && a.tagName === 'BUTTON' && !a.disabled) { a.click(); return; }
  }
  if (code === 'PadB') code = (mode === 'play' || mode === 'count') ? '' : 'Escape';
  const nav = { PadUp: -1, PadLeft: -1, PadDown: 1, PadRight: 1, ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
  if (mode !== 'play' && mode !== 'count' && nav[code]) {
    const bs = [...document.querySelectorAll('.scr.on button:not([disabled])')];
    const k = bs.indexOf(document.activeElement);
    const n = bs[(k + nav[code] + bs.length) % bs.length]; if (n) n.focus({ preventScroll: true });
    return;
  }
  if (mode === 'play' && (code === 'Escape' || code === 'KeyP')) show('pause');
  else if (mode === 'pause' && (code === 'Escape' || code === 'KeyP')) show('play');
  else if (mode === 'howto' && code === 'Escape') show('title');
  else if (mode === 'result' && code === 'Escape') toTitle();
});

// ---------- 表示 ----------
let toastT = 0;
function toast(text, ms = 2200) { const m = $('msg'); m.textContent = text; m.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => m.classList.remove('on'), ms); }
function banner(big, small) { const b = $('banner'); b.classList.toggle('slim', mode === 'play'); b.innerHTML = `<b>${big}</b><small>${small}</small>`; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
const ticketEls = new Map();
function hud() {
  if (!s) return;
  const t = Math.ceil(s.timeLeft / 60);
  $('time').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('time').classList.toggle('warn', t <= 20);
  $('score').textContent = s.score;
  const th = STAGES[s.stage].stars, n = stars(s);
  $('starbar').innerHTML = starStr(n) + (n < 3 ? `<small> あと${th[n] - s.score}点</small>` : '');
  $('rush').classList.toggle('on', !!s.rush || !!s.last); $('rush').textContent = s.last ? 'ラスト +8' : '混雑 ×1.5'; $('rush').classList.toggle('last', !!s.last);
  $('streak').textContent = s.streak >= 2 ? `${s.streak}連続 +${4 * Math.min(s.streak - 1, 5)}` : '';
  if (n > lastStars) { lastStars = n; banner('★'.repeat(n), n === 3 ? '満点の店！' : 'あと ' + (th[n] - s.score) + ' 点で次の★'); audio.play('star'); $('starbar').classList.remove('pop'); void $('starbar').offsetWidth; $('starbar').classList.add('pop'); }
  // 注文の札
  const box = $('orders');
  const alive = new Set(s.orders.map(o => o.n));
  for (const [n, el] of ticketEls) if (!alive.has(n)) { el.remove(); ticketEls.delete(n); }
  for (const o of s.orders) {
    let el = ticketEls.get(o.n);
    if (!el) {
      const rc = RECIPES[o.id];
      el = document.createElement('div'); el.className = 'ticket' + (o.vip ? ' vip' : '') + (o.kind ? ' ' + o.kind : '');
      const cv = document.createElement('canvas'); const np = rc.parts.length, HD = 5, big = 30, sm = np > 2 ? 15.5 : 17; cv.width = (big + 5 + np * sm) * HD; cv.height = 21 * HD;
      const g = cv.getContext('2d'); g.setTransform(HD, 0, 0, HD, 0, 0); g.save(); g.translate(14, 11); g.scale(1.28, 1.28); paintItem(g, { plate: true, parts: rc.parts }); g.restore(); g.fillStyle = 'rgba(120,70,30,0.55)'; g.beginPath(); g.moveTo(big + 1.6, 8); g.lineTo(big + 1.6, 14); g.lineTo(big - 1.6, 11); g.fill();
      rc.parts.forEach((p, i) => { const [k, st] = p.split(':'); g.save(); g.translate(big + 4 + sm * (i + 0.5), 11); g.scale(0.98, 0.98); paintItem(g, { k, st }); g.restore(); });
      el.innerHTML = `<span class="tn">${o.vip ? '<b class="vtag">常連</b>' : o.kind === 'kid' ? '<b class="vtag kid">子ども</b>' : o.kind === 'group' ? '<b class="vtag grp">団体</b>' : o.kind === 'okawari' ? '<b class="vtag oka">おかわり</b>' : o.kind === 'bento' ? '<b class="vtag bento">弁当</b>' : o.kind === 'tsuu' ? '<b class="vtag tsuu">食通</b>' : ''}${rc.name}${o.kind === 'bento' ? ' <b class="bcount"></b>' : ''}</span>`;
      el.appendChild(cv);
      const pt = document.createElement('div'); pt.className = 'tparts'; pt.textContent = rc.parts.map(p => PART_NAME[p]).join('＋'); el.appendChild(pt);
      const bar = document.createElement('i'); el.appendChild(bar);
      box.appendChild(el); ticketEls.set(o.n, el);
    }
    const k = o.left / o.max;
    const bar = el.querySelector('i'); bar.style.width = (k * 100) + '%';
    el.classList.toggle('hurry', k < 0.25);
    if (o.kind === 'bento') { const b = el.querySelector('.bcount'); const txt = `${o.got}/${o.need}`; if (b.textContent !== txt) b.textContent = txt; }
  }
  $('hold').textContent = s.p.hold ? '持っている: ' + itemName(s.p.hold) : '';
}

// 銭が飛ぶ: 料理を出すと、受け渡し口から上の点数へ小判が弧を描いて飛び、着くたびに点数が弾む。もらった点が多いほど枚数が多い
let coinLive = 0;
function flyCoins(e) {
  const tot = (e.pts || 0) + (e.tip || 0) + (e.bonus || 0) + (e.rush || 0) + (e.vip || 0) + (e.grp || 0) + (e.bentoPts || 0) + (e.zep || 0) + (e.oka || 0) + (e.last || 0) + Math.max(0, e.tsuu || 0);
  const n = Math.min(10, 3 + Math.floor(tot / 15)); if (coinLive > 30 || !canvas.animate) return;
  const r = canvas.getBoundingClientRect(), k = r.width / VW, sc = $('score').getBoundingClientRect();
  const x0 = r.left + (OX + e.c * T + 12) * k, y0 = r.top + (OY + e.r * T + 6) * k, x1 = sc.left + sc.width / 2, y1 = sc.top + sc.height / 2;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'coin'; c.style.left = (x0 - 6) + 'px'; c.style.top = (y0 - 6) + 'px'; document.body.appendChild(c); coinLive++;
    const sx = (Math.random() - 0.5) * 50, sy = -20 - Math.random() * 30, dx = x1 - x0, dy = y1 - y0;
    const a = c.animate([
      { transform: 'translate(0,0) scale(0.4)', opacity: 0 },
      { transform: `translate(${sx}px,${sy}px) scale(1.15) rotateY(180deg)`, opacity: 1, offset: 0.28 },
      { transform: `translate(${dx * 0.55 + sx * 0.5}px,${Math.min(sy, dy) - 30}px) scale(1) rotateY(360deg)`, offset: 0.62 },
      { transform: `translate(${dx}px,${dy}px) scale(0.6) rotateY(540deg)`, opacity: 0.9 },
    ], { duration: 620 + i * 25, delay: i * 45, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' });
    a.onfinish = () => { c.remove(); coinLive--; const b = $('score'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); };
  }
}
function handleFx() {
  R.push(s.fx);
  for (const e of s.fx) {
    if (e.t === 'snd') audio.play(e.n);
    else if (e.t === 'msg') toast(e.text);
    else if (e.t === 'okawari') toast(`「おかわり！」もう一皿「${e.name}」。急げば点が1.5倍`, 1800);
    else if (e.t === 'tsuu') toast(`食通が来た！「${e.name}」。絶品の品を入れて出すと点が2倍（ふつうだと心づけなし）`, 2400);
    else if (e.t === 'kid') toast(`子どもが来た！「${e.name}」。待てないけど、早いと心づけがたっぷり`, 2000);
    else if (e.t === 'bento') toast(`お弁当の大口注文！「${e.name}」を${e.n}つ。待ってもらえるのは長め、全部出すと大きなお礼`, 2600);
    else if (e.t === 'catIn') toast('のら猫が入ってきた！ 台の上の料理をねらっている。近づいて追い払おう', 2200);
    else if (e.t === 'catShoo') toast('のら猫を追い払った +5', 1200);
    else if (e.t === 'catSteal') toast(`のら猫に「${e.name}」を取られた…`, 1800);
    else if (e.t === 'group') toast(`団体さま！「${e.name}」を2つ。両方出すとお礼 +30`, 2200);
    else if (e.t === 'vip') toast(`常連さんが来た！「${e.name}」を早めに。点が2倍`, 2000);
    else if (e.t === 'outage') { if (e.on) banner('停電！', '手もとのちょうちんだけが頼り・お客さんも待ってくれる'); else toast('明かりがもどった', 1600); }
    else if (e.t === 'last') banner('ラストオーダー！', 'のこり20秒・出すたびに +8');
    else if (e.t === 'rush') { if (e.on) banner('混雑時間！', '注文が次々に来る・料理の点 1.5倍'); else toast('ひと息ついた。混雑がおさまった', 1800); }
    else if (e.t === 'served') { flyCoins(e); toast(`${e.name}　+${e.pts}${e.tip ? `　心づけ +${e.tip}` : ''}${e.bonus ? `　${e.streak}連続 +${e.bonus}` : ''}${e.rush ? `　混雑 +${e.rush}` : ''}${e.grp ? `　団体さま +${e.grp}` : ''}${e.bento ? `　お弁当 ${e.bento}` : ''}${e.bentoPts ? `　大口のお礼 +${e.bentoPts}` : ''}${e.vip ? `　常連さん +${e.vip}` : ''}${e.tsuu > 0 ? `　食通をうならせた +${e.tsuu}` : e.tsuu < 0 ? '　食通「ふむ…」' : ''}`, 1600); const el = ticketEls.get(e.n); if (el) { ticketEls.delete(e.n); el.classList.add('done'); setTimeout(() => el.remove(), 380); } }
    else if (e.t === 'miss') toast(`${e.name}のお客さんが帰ってしまった（-10）`, 2000);
    else if (e.t === 'leave') { const el = ticketEls.get(e.n); if (el) { ticketEls.delete(e.n); el.classList.add('gone'); setTimeout(() => el.remove(), 380); } }
  }
}

function topDish(s) { const e = Object.entries(s.dishCount || {}).sort((a, b) => b[1] - a[1])[0]; return e ? `<tr><th>よく出た料理</th><td>${RECIPES[e[0]].name}（${e[1]} 品）</td></tr>` : ""; }
function finish() {
  if (s.daily) {
    const d = s.daily; const mine = save.daily && save.daily.key === d.key ? save.daily : { key: d.key, best: 0, tries: 0 };
    const rec = s.score > mine.best; mine.tries++; mine.best = Math.max(mine.best, s.score); save.daily = mine; writeSave(); achieve(dayCtx(0));
    $('res-body').innerHTML = `<h2>今日のまかない</h2><div class="bigscore"><b id="res-score">0</b> 点</div>
      <table class="keys"><tr><th>今日のいちばん</th><td>${mine.best} 点（${mine.tries} 回目）</td></tr><tr><th>出した料理</th><td>${s.served} 品</td></tr><tr><th>いちばん長い連続</th><td>${s.bestStreak} 品</td></tr><tr><th>帰ったお客さん</th><td>${s.missed} 人</td></tr>${topDish(s)}${s.bentoDone ? `<tr><th>お弁当の大口注文</th><td>${s.bentos ? "出しきった！" : "出しきれなかった"}</td></tr>` : ""}</table>
      ${rec && mine.tries > 1 ? '<p class="lead open">今日の記録を更新！</p>' : ''}<p class="lead"><small>お題は日付が変わると入れかわります</small></p>`;
    $('b-res-next').disabled = true;
    setTimeout(() => { show('result'); countUp($('res-score'), s.score); }, 1200);
    return;
  }
  const st = STAGES[s.stage], n = stars(s);
  const prevStars = save.stars[st.id] || 0;
  save.stars[st.id] = Math.max(prevStars, n);
  save.best[st.id] = Math.max(save.best[st.id] || 0, s.score);
  writeSave();
  achieve(dayCtx(n));
  $('res-body').innerHTML = `<h2>${n ? 'おつかれさま！' : 'もう一度！'}</h2><div class="bigstars" id="res-stars">${'<span class="rs">★</span>'.repeat(3)}</div><div class="bigscore"><b id="res-score">0</b> 点</div>
    <table class="keys"><tr><th>点</th><td>${s.score}（★ ${st.stars.join(' / ')}）</td></tr><tr><th>出した料理</th><td>${s.served} 品</td></tr><tr><th>いちばん長い連続</th><td>${s.bestStreak} 品</td></tr><tr><th>帰ったお客さん</th><td>${s.missed} 人</td></tr>${topDish(s)}${s.bentoDone ? `<tr><th>お弁当の大口注文</th><td>${s.bentos ? "出しきった！" : "出しきれなかった"}</td></tr>` : ""}</table>
    ${n && s.stage + 1 < STAGES.length && prevStars === 0 ? '<p class="lead open">次の店が開いた！</p>' : ''}`;
  $('b-res-next').disabled = !(s.stage + 1 < STAGES.length && unlocked(s.stage + 1));
  // 点が数え上がるのに合わせて、★の基準を越えたところで1つずつ灯す
  const goal = st.stars, starEls = [...$("res-stars").children]; let lit = 0;
  setTimeout(() => { show('result'); countUp($('res-score'), s.score, v => { while (lit < n && v >= goal[lit]) { starEls[lit].classList.add("lit"); audio.play(lit === 2 ? 'hanjo' : 'streak'); lit++; } }); }, 1200);
}

function countUp(el, to, onv) { const t0 = performance.now(), dur = onv ? 1600 : 900; const tick = () => { const k = Math.min(1, (performance.now() - t0) / dur), v = Math.round(to * (onv ? 1 - Math.pow(1 - k, 2) : 1 - Math.pow(1 - k, 3))); el.textContent = v; if (onv) onv(v); if (k < 1) setTimeout(tick, 30); }; tick(); }

// ---------- ループ ----------
function frame(t) {
  const dt = Math.min(100, t - (lastT || t)); lastT = t;
  if ((mode === 'play' || mode === 'count') && s) {
    acc += dt;
    const inp = readInput();
    let n = 0;
    while (acc >= 1000 / 60 && n < 5) {
      acc -= 1000 / 60; n++;
      if (mode === 'count') { if (--countdown <= 0) { show('play'); } continue; }
      step(s, inp);
      handleFx();
      if (s.over) { finish(); mode = 'done'; break; }
    }
    // 描画は進んだフレームだけ（粒や文字の動きを描画の中で進めているので、120Hz などの画面で速くならないように）
    if (n > 0) R.draw(s); hud();
  } else if (s) { acc = 0; readInput(); R.draw(s); }
  else { acc += dt; readInput(); if (acc >= 16) { acc = acc > 60 ? 0 : acc - 16; drawTitleBg(); } }
  requestAnimationFrame(frame);
}
let titleT = 0;
function drawTitleBg() { R.title(titleT++); }

window.__mk = {
  get s() { return s; }, set s(v) { s = v; }, step, show, startStage, handleFx, hud, version: VERSION,
  ff(n, inpFn = () => 0) { for (let i = 0; i < n && !s.over; i++) { step(s, typeof inpFn === 'function' ? inpFn(s) : inpFn); handleFx(); } R.draw(s); hud(); if (s.over && mode !== 'done') { finish(); mode = 'done'; } },
};
renderStages();
show('title');
requestAnimationFrame(frame);

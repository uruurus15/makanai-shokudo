// render.js — 厨房・料理・料理人の描画（480×270）
import { T, COLS, ROWS, OX, OY, VW, VH, CHOP_TIME, COOK, BURN, STAGES } from './data.js';
import { facing } from './sim.js';

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const THEME = [
  { floor: ['#c9a272', '#bf9866'], wall: '#5a3e2a', top: '#e8d3a8', edge: '#a9845a' },   // 朝
  { floor: ['#d2b48a', '#c6a87c'], wall: '#4a3a2c', top: '#efe0c0', edge: '#b0905e' },   // 昼
  { floor: ['#9aa6a8', '#8e9a9c'], wall: '#36404a', top: '#dfe4e2', edge: '#9aa4a8' },   // 雨
  { floor: ['#b89a7a', '#ac8e6e'], wall: '#4a3226', top: '#e8d8bc', edge: '#a48462' },   // 細長い
  { floor: ['#8a5a4a', '#7e4e40'], wall: '#2a1a24', top: '#f0d8b0', edge: '#b07a50' },   // 祭り
];

// 料理の小さな絵（中心 x,y、だいたい 12px）
export function drawItem(g, it, x, y, sc = 1) {
  if (!it) return;
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(sc, sc);
  if (it.plate) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 2, 8, 5, 0, 0, 7); g.fill();
    g.fillStyle = '#f4f4f0'; g.beginPath(); g.ellipse(0, 1, 8, 5.5, 0, 0, 7); g.fill();
    g.fillStyle = '#d8dcdc'; g.beginPath(); g.ellipse(0, 1, 5.5, 3.5, 0, 0, 7); g.fill();
    const n = it.parts.length;
    it.parts.forEach((p, i) => { const [k, st] = p.split(':'); drawItem(g, { k, st }, (i - (n - 1) / 2) * 5, -1, 0.62); });
    g.restore(); return;
  }
  const { k, st } = it;
  if (st === 'burn') { g.fillStyle = '#2a2222'; g.beginPath(); g.ellipse(0, 1, 5, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#4a3a3a'; g.fillRect(-2, -1, 2, 1); g.restore(); return; }
  switch (k + ':' + st) {
    case 'rice:raw': g.fillStyle = '#d8c8a0'; g.fillRect(-4, -5, 8, 10); g.fillStyle = '#b8a070'; g.fillRect(-4, -5, 8, 2); g.fillStyle = '#fff8e8'; g.fillRect(-2, 0, 4, 3); break;
    case 'rice:cook': g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(0, 2, 6, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 0, 5, 3.5, 0, Math.PI, 0); g.fill(); g.fillRect(-5, 0, 10, 1); break;
    case 'nori:raw': g.fillStyle = '#1e3a2a'; g.fillRect(-5, -4, 10, 8); g.fillStyle = '#2e5a3e'; g.fillRect(-4, -3, 3, 1); g.fillRect(1, 1, 3, 1); break;
    case 'cucumber:raw': g.fillStyle = '#3a8a3a'; g.beginPath(); g.ellipse(0, 0, 6, 2.5, -0.5, 0, 7); g.fill(); g.fillStyle = '#6ab85a'; g.fillRect(-2, -1, 3, 1); break;
    case 'cucumber:chop': for (let i = 0; i < 3; i++) { g.fillStyle = '#3a8a3a'; g.beginPath(); g.arc(-3.5 + i * 3.5, i % 2, 2.4, 0, 7); g.fill(); g.fillStyle = '#c8e8a0'; g.beginPath(); g.arc(-3.5 + i * 3.5, i % 2, 1.5, 0, 7); g.fill(); } break;
    case 'fish:raw': g.fillStyle = '#6a8aa8'; g.beginPath(); g.ellipse(-1, 0, 5, 2.6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(3, 0); g.lineTo(7, -3); g.lineTo(7, 3); g.fill(); g.fillStyle = '#e8f0f8'; g.fillRect(-4, -1, 1, 1); break;
    case 'fish:cook': g.fillStyle = '#a8642a'; g.beginPath(); g.ellipse(-1, 0, 5, 2.6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(3, 0); g.lineTo(7, -3); g.lineTo(7, 3); g.fill(); g.fillStyle = '#5a3018'; g.fillRect(-3, -1, 1, 3); g.fillRect(0, -1, 1, 3); break;
    case 'egg:raw': g.fillStyle = '#f8f0e0'; g.beginPath(); g.ellipse(0, 0, 3.5, 4.5, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(-1, -3, 1, 2); break;
    case 'egg:cook': g.fillStyle = '#f0c030'; g.fillRect(-5, -3, 10, 6); g.fillStyle = '#d89a18'; g.fillRect(-5, -1, 10, 1); g.fillRect(-5, 2, 10, 1); g.fillStyle = '#ffe070'; g.fillRect(-4, -3, 3, 1); break;
    case 'tofu:raw': g.fillStyle = '#f4f2ea'; g.fillRect(-5, -4, 10, 8); g.fillStyle = '#d8d4c8'; g.fillRect(-5, 3, 10, 1); break;
    case 'tofu:chop': g.fillStyle = '#f4f2ea'; for (let i = 0; i < 4; i++) g.fillRect(-5 + (i % 2) * 6, -4 + Math.floor(i / 2) * 5, 4, 4); g.fillStyle = '#d8d4c8'; g.fillRect(-5, -1, 4, 1); g.fillRect(1, 4, 4, 1); break;
    case 'tofu:soup': g.fillStyle = '#5a2a1a'; g.beginPath(); g.ellipse(0, 1, 6, 4, 0, 0, 7); g.fill(); g.fillStyle = '#c88a48'; g.beginPath(); g.ellipse(0, 0, 4.5, 2.5, 0, 0, 7); g.fill(); g.fillStyle = '#f8f4ea'; g.fillRect(-2, -1, 2, 2); g.fillRect(1, 0, 2, 2); break;
    case 'onion:raw': g.fillStyle = '#4aa040'; g.fillRect(-1, -6, 2, 9); g.fillRect(1, -5, 1, 6); g.fillStyle = '#f0f0e0'; g.fillRect(-1, 3, 3, 3); break;
    case 'onion:chop': for (let i = 0; i < 5; i++) { g.fillStyle = '#5ab048'; g.beginPath(); g.arc(-4 + i * 2, (i % 2) * 2 - 1, 1.6, 0, 7); g.fill(); } break;
    default: g.fillStyle = '#fff'; g.fillRect(-3, -3, 6, 6);
  }
  g.restore();
}

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const pops = [], steam = [];
  let bg = null, bgStage = -1;

  function buildBg(s) {
    bg = document.createElement('canvas'); bg.width = VW; bg.height = VH;
    const b = bg.getContext('2d'), th = THEME[s.stage % THEME.length];
    b.fillStyle = th.wall; b.fillRect(0, 0, VW, VH);
    // 壁の模様
    for (let y = 0; y < VH; y += 8) for (let x = (y / 8) % 2 * 8; x < VW; x += 16) { b.fillStyle = 'rgba(255,255,255,0.03)'; b.fillRect(x, y, 15, 7); }
    for (const t of s.tiles) {
      const x = OX + t.c * T, y = OY + t.r * T;
      if (t.kind === 'floor') {
        b.fillStyle = th.floor[(t.c + t.r) % 2]; b.fillRect(x, y, T, T);
        b.fillStyle = 'rgba(0,0,0,0.07)'; b.fillRect(x, y + 11, T, 1); b.fillRect(x + (t.r % 2 ? 6 : 16), y, 1, 11); b.fillRect(x + (t.r % 2 ? 14 : 4), y + 12, 1, 12);
      }
    }
    // 床の上の影（台の下側）
    for (const t of s.tiles) if (t.kind !== 'floor') { const x = OX + t.c * T, y = OY + t.r * T; b.fillStyle = 'rgba(0,0,0,0.25)'; b.fillRect(x + 2, y + T, T - 2, 4); }
    for (const t of s.tiles) if (t.kind !== 'floor') drawStationBase(b, t, OX + t.c * T, OY + t.r * T, th);
    bgStage = s.stage + ':' + s.seedTag;
  }

  function drawStationBase(b, t, x, y, th) {
    // 台
    b.fillStyle = th.edge; b.fillRect(x, y, T, T);
    b.fillStyle = th.top; b.fillRect(x + 1, y + 1, T - 2, T - 6);
    b.fillStyle = 'rgba(0,0,0,0.12)'; b.fillRect(x + 1, y + T - 6, T - 2, 1);
    const cx = x + 12, cy = y + 9;
    switch (t.kind) {
      case 'crate':
        b.fillStyle = '#9a6a3a'; b.fillRect(x + 2, y + 2, T - 4, T - 8);
        b.fillStyle = '#b8844a'; b.fillRect(x + 3, y + 3, T - 6, T - 10);
        b.fillStyle = '#8a5a2a'; b.fillRect(x + 3, y + 8, T - 6, 1);
        drawItem(b, { k: t.ing, st: 'raw' }, cx, cy, 1);
        break;
      case 'board':
        b.fillStyle = '#e8c890'; b.fillRect(x + 3, y + 3, T - 6, T - 10);
        b.fillStyle = '#c8a060'; b.fillRect(x + 3, y + T - 8, T - 6, 1);
        b.fillStyle = '#b8b8c0'; b.fillRect(x + T - 7, y + 4, 2, 8); b.fillStyle = '#4a3a2a'; b.fillRect(x + T - 7, y + 12, 2, 3);
        break;
      case 'pot': case 'pan':
        b.fillStyle = '#3a3a40'; b.fillRect(x + 2, y + 2, T - 4, T - 8);
        b.fillStyle = '#1e1e22'; b.beginPath(); b.arc(cx, cy, 7, 0, 7); b.fill();
        b.strokeStyle = '#5a5a60'; b.lineWidth = 1; b.beginPath(); b.arc(cx, cy, 6, 0, 7); b.stroke();
        break;
      case 'plates':
        for (let i = 0; i < 4; i++) { b.fillStyle = i % 2 ? '#e4e4de' : '#f8f8f4'; b.beginPath(); b.ellipse(cx, cy + 3 - i * 2, 8, 4.5, 0, 0, 7); b.fill(); }
        break;
      case 'serve':
        b.fillStyle = '#6a4a2a'; b.fillRect(x + 1, y + 1, T - 2, T - 6);
        b.fillStyle = '#f0e0b0'; b.fillRect(x + 3, y + 3, T - 6, T - 10);
        b.fillStyle = '#d4a030'; b.beginPath(); b.arc(cx, cy + 2, 4, Math.PI, 0); b.fill(); b.fillRect(cx - 5, cy + 2, 10, 2); b.fillRect(cx - 1, cy - 4, 2, 2);
        break;
      case 'trash':
        b.fillStyle = '#5a6a5a'; b.fillRect(x + 5, y + 3, T - 10, T - 9);
        b.fillStyle = '#7a8a7a'; b.fillRect(x + 4, y + 2, T - 8, 3);
        b.fillStyle = '#4a5a4a'; b.fillRect(x + 8, y + 7, 1, 8); b.fillRect(x + 12, y + 7, 1, 8); b.fillRect(x + 16, y + 7, 1, 8);
        break;
    }
  }

  function bar(x, y, w, k, col) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 1, y - 1, w + 2, 4); g.fillStyle = col; g.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, k))), 2); }

  function events(s) {
    for (const e of s.fx) {
      if (e.t === 'pop') pops.push({ x: OX + e.c * T + 12, y: OY + e.r * T + 4, life: 30 });
      else if (e.t === 'smoke') for (let i = 0; i < 10; i++) steam.push({ x: OX + e.c * T + 8 + Math.random() * 8, y: OY + e.r * T + 6, vy: -0.3 - Math.random() * 0.4, life: 60 + Math.random() * 30, col: '60,56,56' });
    }
  }

  function draw(s) {
    events(s);
    if (bgStage !== s.stage + ':' + s.seedTag) buildBg(s);
    g.drawImage(bg, 0, 0);
    const f = s.f;
    // 設備の中身
    for (const t of s.tiles) {
      if (t.kind === 'floor') continue;
      const x = OX + t.c * T, y = OY + t.r * T, cx = x + 12, cy = y + 9;
      if (t.item) {
        if (t.kind === 'pot' || t.kind === 'pan') {
          const it = t.item;
          if (t.kind === 'pot') { g.fillStyle = '#8a8a92'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); g.fillStyle = it.st === 'burn' ? '#3a2a20' : it.k === 'tofu' ? (it.st === 'soup' ? '#b07840' : '#c8a878') : '#e8e4d8'; g.beginPath(); g.arc(cx, cy, 4.5, 0, 7); g.fill(); if (it.k === 'tofu') { g.fillStyle = '#f8f4ea'; g.fillRect(cx - 2, cy - 1, 2, 2); g.fillRect(cx + 1, cy, 2, 2); } }
          else { g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(cx, cy, 6.5, 0, 7); g.fill(); g.fillRect(cx + 5, cy - 1, 6, 2); drawItem(g, it, cx, cy, 0.85); }
          // 湯気・煙
          if (it.st !== 'burn' && f % 14 === 0) steam.push({ x: cx - 3 + Math.random() * 6, y: cy - 4, vy: -0.4, life: 40, col: '255,255,255' });
          if (it.st === 'burn' && f % 6 === 0) steam.push({ x: cx - 3 + Math.random() * 6, y: cy - 4, vy: -0.5, life: 60, col: '50,46,46' });
          // 進み
          const cooked = it.st === 'cook' || it.st === 'soup';
          if (it.st !== 'burn') {
            if (!cooked) bar(x + 3, y + 1, T - 6, t.t / COOK[t.kind], '#70d060');
            else if (t.t > BURN[t.kind] * 0.45) { if ((f >> 3) & 1) bar(x + 3, y + 1, T - 6, 1 - t.t / BURN[t.kind], '#ff5040'); g.fillStyle = (f >> 3) & 1 ? '#ff5040' : '#ffd040'; g.fillRect(x + T - 6, y + 2, 3, 6); g.fillRect(x + T - 6, y + 9, 3, 2); }
            else { g.fillStyle = '#ffffff'; g.fillRect(x + T - 6, y + 2, 3, 3); }
          }
        } else drawItem(g, t.item, cx, cy, 1);
        if (t.kind === 'board' && t.item.st === 'raw' && t.t > 0) bar(x + 3, y + 1, T - 6, t.t / CHOP_TIME, '#60b0ff');
      }
    }
    // 向いている台
    const ft = s.over ? null : facing(s);
    if (ft) { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1; g.strokeRect(OX + ft.c * T + 0.5, OY + ft.r * T + 0.5, T - 1, T - 1); }
    // 料理人
    drawChef(s);
    // 湯気
    for (let i = steam.length - 1; i >= 0; i--) {
      const p = steam[i]; p.y += p.vy; p.x += Math.sin((p.life + i) * 0.2) * 0.2; p.life--;
      if (p.life <= 0) { steam.splice(i, 1); continue; }
      g.fillStyle = `rgba(${p.col},${Math.min(0.5, p.life / 80)})`; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.life--; if (p.life <= 0) { pops.splice(i, 1); continue; }
      g.strokeStyle = `rgba(255,240,150,${p.life / 30})`; g.beginPath(); g.arc(p.x, p.y + 5, 14 - p.life / 3, 0, 7); g.stroke();
    }
  }

  function drawChef(s) {
    const p = s.p, x = Math.round(OX + p.x), y = Math.round(OY + p.y), f = s.f;
    const bob = (p.walk >> 3) & 1;
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(x, y + 7, 7, 3, 0, 0, 7); g.fill();
    // 体（前掛け）
    g.fillStyle = '#3a5a8a'; g.fillRect(x - 6, y - 3 + bob, 12, 9);
    g.fillStyle = '#f4f0e6'; g.fillRect(x - 4, y - 1 + bob, 8, 7);
    // 頭
    g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(x, y - 7 + bob, 5, 0, 7); g.fill();
    // 頭巾
    g.fillStyle = '#ffffff'; g.fillRect(x - 5, y - 13 + bob, 10, 4); g.fillRect(x - 4, y - 15 + bob, 8, 2);
    g.fillStyle = '#d8d8d0'; g.fillRect(x - 5, y - 10 + bob, 10, 1);
    // 目（向き）
    if (p.fy >= 0) { g.fillStyle = '#3a2a20'; const ex = p.fx * 2; g.fillRect(x - 2 + ex, y - 7 + bob, 1, 2); g.fillRect(x + 1 + ex, y - 7 + bob, 1, 2); }
    // 持ち物（向いている方の手）
    const hx = x + p.fx * 9, hy = y + 1 + p.fy * 7 + bob;
    if (p.hold) drawItem(g, p.hold, hx, hy, 1);
    // 包丁
    if (p.chopping) { const up = (f >> 2) & 1; g.fillStyle = '#c8c8d0'; g.fillRect(hx - 1 + p.fx * 2, hy - 6 + up * 3, 2, 6); g.fillStyle = '#5a3a2a'; g.fillRect(hx - 1 + p.fx * 2, hy - 8 + up * 3, 2, 2); }
  }

  return { draw, reset: () => { bgStage = -1; pops.length = 0; steam.length = 0; } };
}

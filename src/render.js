// render.js — 厨房・料理・料理人の描画（480×270）
import { T, COLS, ROWS, OX, OY, VW, VH, CHOP_TIME, RINSE_T, BELT_T, COOK, BURN, STAGES, RECIPES, ING } from './data.js';
import { facing, ZEP_T } from './sim.js';

const CHIPCOL = { maguro: '#d84a50', cucumber: '#7ac860', tofu: '#f4f2ea', onion: '#6ac050' };
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const THEME = [
  { floor: ['#c9a272', '#bf9866'], wall: '#5a3e2a', top: '#e8d3a8', edge: '#a9845a' },   // 朝
  { floor: ['#d2b48a', '#c6a87c'], wall: '#4a3a2c', top: '#efe0c0', edge: '#b0905e' },   // 昼
  { floor: ['#9aa6a8', '#8e9a9c'], wall: '#36404a', top: '#dfe4e2', edge: '#9aa4a8' },   // 雨
  { floor: ['#b89a7a', '#ac8e6e'], wall: '#4a3226', top: '#e8d8bc', edge: '#a48462' },   // 細長い
  { floor: ['#8a5a4a', '#7e4e40'], wall: '#2a1a24', top: '#f0d8b0', edge: '#b07a50' },   // 祭り
  { floor: ['#a88a6a', '#9c7e60'], wall: '#1e2a3a', top: '#ece4d4', edge: '#8a7a6a' },   // 年越し
  { floor: ['#d6ae9a', '#caa28e'], wall: '#5a3a44', top: '#f6e6e0', edge: '#b88a80' },   // 花見
  { floor: ['#8e7a66', '#82705c'], wall: '#1a1a2a', top: '#e4dccc', edge: '#7a6a58' },   // おでん屋
  { floor: ['#e6d2a0', '#dac694'], wall: '#2e6a8e', top: '#f6eedc', edge: '#b8986a' },   // 海の家
  { floor: ['#b8906a', '#ac845e'], wall: '#4a2a1e', top: '#f0dec4', edge: '#a07850' },   // 秋のそば屋
  { floor: ['#b4bcc0', '#a8b0b6'], wall: '#1e3a52', top: '#f2ead8', edge: '#8a9aa6' },   // 港の回転すし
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
    case 'ika:raw': g.fillStyle = '#f4e4e8'; g.beginPath(); g.moveTo(0, -6); g.lineTo(4, -1); g.lineTo(3, 3); g.lineTo(-3, 3); g.lineTo(-4, -1); g.fill(); g.fillStyle = '#e8c8d0'; for (let i = -3; i <= 3; i += 2) g.fillRect(i, 3, 1, 3 + (i & 1)); g.fillStyle = '#2a1a20'; g.fillRect(-2, 1, 1, 1); g.fillRect(1, 1, 1, 1); break;
    case 'ika:cook': g.fillStyle = '#b86a3a'; g.beginPath(); g.moveTo(0, -6); g.lineTo(4, -1); g.lineTo(3, 3); g.lineTo(-3, 3); g.lineTo(-4, -1); g.fill(); g.fillStyle = '#8a4a22'; for (let i = -3; i <= 3; i += 2) g.fillRect(i, 3, 1, 3); g.fillStyle = '#e09a5a'; g.fillRect(-2, -3, 1, 4); g.fillRect(1, -2, 1, 4); g.fillStyle = '#d8c8a0'; g.fillRect(0, 5, 1, 3); break;
    case 'daikon:raw': g.fillStyle = '#f4f0e4'; g.beginPath(); g.ellipse(0, 1, 3.6, 5.5, 0.35, 0, 7); g.fill(); g.fillStyle = '#d8d4c4'; g.fillRect(-1, 2, 3, 1); g.fillStyle = '#6ab04a'; g.fillRect(-4, -7, 2, 4); g.fillRect(-2, -8, 2, 4); g.fillRect(0, -7, 2, 3); break;
    case 'daikon:cook': g.fillStyle = '#c89a58'; g.beginPath(); g.ellipse(0, 1, 5.5, 4, 0, 0, 7); g.fill(); g.fillStyle = '#e8c890'; g.beginPath(); g.ellipse(0, 0, 4, 2.6, 0, 0, 7); g.fill(); g.fillStyle = '#b07838'; g.fillRect(-1, -1, 3, 1); break;
    case 'tori:raw': g.fillStyle = '#f0b8a8'; g.beginPath(); g.ellipse(-1, 0, 5, 3.6, 0.3, 0, 7); g.fill(); g.fillStyle = '#f8d8c8'; g.fillRect(-3, -2, 3, 1); g.fillStyle = '#d89080'; g.fillRect(1, 1, 3, 1); break;
    case 'tori:cook': for (const [dx, dy] of [[-3, 1], [2, 1], [0, -2]]) { g.fillStyle = '#a8601e'; g.beginPath(); g.arc(dx, dy, 3.2, 0, 7); g.fill(); g.fillStyle = '#d8902e'; g.fillRect(dx - 1.5, dy - 1.5, 2, 1); } break;
    case 'shrimp:raw': g.fillStyle = '#e88a7a'; g.beginPath(); g.arc(0, 0, 4.5, 0.6, 5.2); g.lineWidth = 3; g.strokeStyle = '#e88a7a'; g.stroke(); g.fillStyle = '#f0b0a0'; g.fillRect(-1, -4, 2, 1); g.fillStyle = '#d0503a'; g.fillRect(3, -4, 3, 2); break;
    case 'shrimp:cook': g.fillStyle = '#e8b048'; g.beginPath(); g.ellipse(-1, 0, 6, 3.2, -0.3, 0, 7); g.fill(); g.fillStyle = '#f8d880'; g.fillRect(-4, -2, 2, 1); g.fillRect(0, -1, 2, 1); g.fillRect(-2, 1, 2, 1); g.fillStyle = '#d0503a'; g.fillRect(4, -4, 3, 2); break;
    case 'soba:raw': g.fillStyle = '#9a8a6e'; g.fillRect(-6, -4, 12, 8); g.fillStyle = '#7a6c54'; for (let i = -3; i <= 3; i += 2) g.fillRect(-6, i, 12, 1); g.fillStyle = '#b8a888'; g.fillRect(-6, -4, 12, 1); g.fillStyle = '#f0e8d0'; g.fillRect(-1, -5, 3, 10); g.fillStyle = '#c84a3a'; g.fillRect(-1, -1, 3, 2); break;
    case 'soba:cook': g.fillStyle = '#7a2a1e'; g.beginPath(); g.ellipse(0, 1, 6.5, 4.2, 0, 0, 7); g.fill(); g.fillStyle = '#9a5a2a'; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, 7); g.fill(); g.strokeStyle = '#c8b090'; g.lineWidth = 0.8; for (let i = -2; i <= 2; i += 2) { g.beginPath(); g.moveTo(-4, i * 0.6); g.quadraticCurveTo(0, i * 0.6 - 1.5, 4, i * 0.6); g.stroke(); } break;
    case 'soba:cold': g.fillStyle = '#c8a860'; g.fillRect(-6, -4, 12, 8); g.fillStyle = '#a88a48'; for (let i = -5; i <= 5; i += 2) g.fillRect(i, -4, 1, 8); g.strokeStyle = '#6a5a48'; g.lineWidth = 0.9; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-4, i * 1.2); g.quadraticCurveTo(0, i * 1.2 - 1.2, 4, i * 1.2 + 0.4); g.stroke(); } break;
    case 'maguro:raw': g.fillStyle = '#8a1e2a'; g.fillRect(-6, -4, 12, 8); g.fillStyle = '#c83a44'; g.fillRect(-6, -4, 12, 6); g.fillStyle = '#e88a8a'; g.fillRect(-4, -3, 1, 5); g.fillRect(0, -3, 1, 5); g.fillRect(4, -3, 1, 5); break;
    case 'maguro:chop': for (let i = 0; i < 3; i++) { g.save(); g.translate(-4 + i * 4, i % 2 ? 0 : 1); g.rotate(-0.3); g.fillStyle = '#d04048'; g.fillRect(-2, -4, 4, 8); g.fillStyle = '#f0a0a0'; g.fillRect(-1, -3, 1, 6); g.restore(); } break;
    case 'onion:chop': for (let i = 0; i < 5; i++) { g.fillStyle = '#5ab048'; g.beginPath(); g.arc(-4 + i * 2, (i % 2) * 2 - 1, 1.6, 0, 7); g.fill(); } break;
    default: g.fillStyle = '#fff'; g.fillRect(-3, -3, 6, 6);
  }
  g.restore();
}

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const pops = [], steam = [], chips = [], floats = [], trail = [], drops = [];
  const confetti = []; let hanjo = null;
  const flyers = []; // 出した料理が受け渡し口からお客さんの手へ飛ぶ // 連続で出したときのお祝い（5・10・15…連続）
  const guests = new Map(); let shakeT = 0, vig = null; const fw = []; // fw: 祭りの夜の花火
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
      case 'fry':
        b.fillStyle = '#5a5a62'; b.fillRect(x + 2, y + 2, T - 4, T - 8);
        b.fillStyle = '#2a2a2e'; b.fillRect(x + 3, y + 3, T - 6, T - 10);
        b.fillStyle = '#8a6a2a'; b.fillRect(x + 4, y + 4, T - 8, T - 12);
        b.fillStyle = '#9a9aa2'; b.fillRect(x + T - 4, y + 6, 3, 2);
        break;
      case 'pot': case 'pan':
        b.fillStyle = '#3a3a40'; b.fillRect(x + 2, y + 2, T - 4, T - 8);
        b.fillStyle = '#1e1e22'; b.beginPath(); b.arc(cx, cy, 7, 0, 7); b.fill();
        b.strokeStyle = '#5a5a60'; b.lineWidth = 1; b.beginPath(); b.arc(cx, cy, 6, 0, 7); b.stroke();
        break;
      case 'sink':
        b.fillStyle = '#8a9aa4'; b.fillRect(x + 2, y + 2, T - 4, T - 8);
        b.fillStyle = '#5a6a74'; b.fillRect(x + 3, y + 4, T - 6, T - 11);
        b.fillStyle = '#5a9ac8'; b.fillRect(x + 4, y + 7, T - 8, T - 15);
        b.fillStyle = 'rgba(255,255,255,0.45)'; b.fillRect(x + 5, y + 8, 5, 1);
        b.fillStyle = '#c8d0d4'; b.fillRect(x + 11, y + 1, 2, 4); b.fillRect(x + 11, y + 1, 5, 2);
        break;
      case 'belt':
        b.fillStyle = '#c8d0d6'; b.fillRect(x, y, T, T); b.fillStyle = '#39424c'; b.fillRect(x + 2, y + 2, T - 4, T - 4);
        { const [dx, dy] = t.dir; if (dx) b.fillRect(x, y + 2, T, T - 4); else b.fillRect(x + 2, y, T - 4, T); } // 流れの向きに溝をつなぐ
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
      if (e.t === 'catch') { pops.push({ x: OX + e.c * T + 12, y: OY + e.r * T + 4, life: 30 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; chips.push({ x: OX + e.c * T + 12, y: OY + e.r * T + 10, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4 - 1, life: 16, col: i % 2 ? '#fff4c0' : '#ffffff' }); } }
      if (e.t === 'toss') for (let i = 0; i < 4; i++) chips.push({ x: OX + e.x + (Math.random() - 0.5) * 6, y: OY + e.y + 6, vx: -s.p.fx * (0.6 + Math.random()), vy: -s.p.fy * (0.6 + Math.random()) - 0.3, life: 14, col: 'rgba(255,255,255,0.8)' });
      if (e.t === 'zep') floats.push({ x: OX + e.c * T + 12, y: OY + e.r * T - 2, text: '絶品！', col: '#ffe070', life: 60, big: 1 });
      if (e.t === 'splash') for (let i = 0; i < 10; i++) { const a = -Math.PI * (0.15 + 0.7 * Math.random()); chips.push({ x: OX + e.c * T + 12, y: OY + e.r * T + 8, vx: Math.cos(a) * (0.8 + Math.random() * 1.4), vy: Math.sin(a) * (1 + Math.random() * 1.6), life: 18 + Math.random() * 8, col: i % 2 ? 'rgba(170,215,255,0.95)' : 'rgba(255,255,255,0.9)' }); }
      if (e.t === 'rinsed') floats.push({ x: OX + e.c * T + 12, y: OY + e.r * T - 2, text: '締まった', col: '#bfe4ff', life: 50, big: 0 });
      if (e.t === 'pop') pops.push({ x: OX + e.c * T + 12, y: OY + e.r * T + 4, life: 30 });
      else if (e.t === 'tap') { for (let i = floats.length - 1; i >= 0; i--) if (floats[i].tap) floats.splice(i, 1); const x = Math.max(OX + 30, OX + e.c * T + 12), y = OY + e.r * T - 4; floats.push({ x, y, tap: true, text: e.n >= 5 ? `トントン ×${e.n}` : 'トン', col: e.n >= 5 ? '#ffe070' : '#ffffff', life: 22, big: e.n >= 5 ? 1 : 0 }); }
      else if (e.t === 'chip') { const col = CHIPCOL[e.k] || '#fff'; for (let i = 0; i < 4; i++) chips.push({ x: OX + e.c * T + 12, y: OY + e.r * T + 9, vx: (Math.random() - 0.5) * 2.2, vy: -1 - Math.random() * 1.4, life: 22 + Math.random() * 10, col }); }
      else if (e.t === 'shake') shakeT = Math.max(shakeT, e.n);
      else if (e.t === 'dash') for (let i = 0; i < 6; i++) chips.push({ x: OX + s.p.x + (Math.random() - 0.5) * 8, y: OY + s.p.y + 6, vx: -s.p.fx * Math.random() * 1.2, vy: -Math.random() * 0.6, life: 16, col: 'rgba(240,230,210,0.8)' });
      else if (e.t === 'served') {
        const x = OX + e.c * T + 12, y = OY + e.r * T + 6;
        floats.push({ x, y, text: '+' + (e.pts + e.tip + e.bonus + (e.oka || 0) + (e.zep || 0) + (e.last || 0) + Math.max(0, e.tsuu || 0)), col: '#ffe070', life: 70, big: 1 });
        if (e.streak >= 2) floats.push({ x, y: y + 12, text: e.streak + '連続', col: '#ff9a5a', life: 70, big: 0 });
        if (e.zep) floats.push({ x, y: y + 24, text: '絶品 +' + e.zep, col: '#fff0a0', life: 70, big: 0 });
        if (e.tsuu > 0) { floats.push({ x, y: y - 14, text: 'うむ、見事！', col: '#e8d0ff', life: 90, big: 1 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; chips.push({ x, y, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4 - 0.5, life: 40, col: i % 2 ? '#c8a8ff' : '#fff0a0' }); } }
        else if (e.tsuu < 0) floats.push({ x, y: y - 14, text: 'ふむ…', col: '#b8b0c8', life: 70, big: 0 });
        for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 2; chips.push({ x, y: y + 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 30 + Math.random() * 20, col: ['#ffe070', '#ff8a5a', '#8ad0ff', '#a8e870'][i % 4] }); }
        const gst = guests.get(e.n); if (gst) { gst.state = 'happy'; gst.t = 0; if (RECIPES[e.id]) flyers.push({ gst, item: { plate: true, parts: [...RECIPES[e.id].parts].sort() }, x0: x, y0: y + 4, t: 0 }); }
        if (e.streak >= 5 && e.streak % 5 === 0) {
          const lv = Math.min(3, e.streak / 5);
          hanjo = { t: 0, text: lv >= 3 ? '千客万来' : lv === 2 ? '大繁盛' : '好調', n: e.streak, lv };
          for (let i = 0; i < 30 + lv * 25; i++) confetti.push({ x: Math.random() * VW, y: -10 - Math.random() * 80, vx: (Math.random() - 0.5) * 0.6, vy: 0.6 + Math.random() * 0.8, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.3, life: 200 + Math.random() * 80, col: ['#ff8aa0', '#ffe070', '#ffffff', '#ffb0c8', '#f07a50'][i % 5] });
        }
      }
      else if (e.t === 'leave') { const gst = guests.get(e.n); if (gst) { gst.state = 'angry'; gst.t = 0; } }
      else if (e.t === 'fire') { for (let i = 0; i < 14; i++) steam.push({ x: OX + e.c * T + 4 + Math.random() * 16, y: OY + e.r * T + 6, vy: -0.5 - Math.random() * 0.5, life: 50 + Math.random() * 30, col: '40,36,36' }); }
      else if (e.t === 'pat') { for (let i = 0; i < 6; i++) steam.push({ x: OX + e.c * T + 6 + Math.random() * 12, y: OY + e.r * T + 4, vy: -0.6 - Math.random() * 0.3, life: 26, col: '120,110,100' }); }
      else if (e.t === 'smoke') for (let i = 0; i < 10; i++) steam.push({ x: OX + e.c * T + 8 + Math.random() * 8, y: OY + e.r * T + 6, vy: -0.3 - Math.random() * 0.4, life: 60 + Math.random() * 30, col: '60,56,56' });
    }
  }

  function draw(s) {
    events(s);
    if (bgStage !== s.stage + ':' + s.seedTag) buildBg(s);
    const f = s.f;
    g.save();
    if (shakeT > 0) { g.translate(Math.round((Math.random() - 0.5) * shakeT * 0.6), Math.round((Math.random() - 0.5) * shakeT * 0.6)); shakeT--; }
    g.drawImage(bg, 0, 0);
    ambienceBack(s);
    // 回る台: 流れる板の継ぎ目と矢印。角は前のマスの向きで入って、自分の向きで出る
    const beltAt = (i, k) => { const n = s.belts.length, t = s.belts[i], q = s.belts[(i + n - 1) % n], d = k < 0.5 ? q.dir : t.dir, u = (k - 0.5) * T; return { x: OX + t.c * T + 12 + d[0] * u, y: OY + t.r * T + 12 + d[1] * u, d }; };
    const bph = (f % BELT_T) / BELT_T;
    s.belts.forEach((t, i) => {
      const q = beltAt(i, bph), c = q.x, y = q.y; g.save(); g.translate(Math.round(c), Math.round(y)); g.rotate(Math.atan2(q.d[1], q.d[0]));
      g.fillStyle = '#4d5964'; g.fillRect(-10, -8, 20, 16); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(-10, -8, 20, 1); g.fillStyle = 'rgba(255,224,130,0.55)'; for (let k = 0; k < 4; k++) g.fillRect(-2 + (k < 2 ? k : 3 - k) * 2, -4 + k * 2, 2, 2);
      g.restore();
    });
    // 設備の中身
    for (const t of s.tiles) {
      if (t.kind === 'floor') continue;
      const x = OX + t.c * T, y = OY + t.r * T, cx = x + 12, cy = y + 9;
      if (t.fire) { // 火事の炎（ゆらぐ三角を重ねる）と、残りの叩く回数
        const gl = g.createRadialGradient(cx, cy, 2, cx, cy, 26); gl.addColorStop(0, 'rgba(255,150,50,0.45)'); gl.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = gl; g.fillRect(cx - 26, cy - 26, 52, 52);
        for (let i = 0; i < 5; i++) {
          const ph = f * 0.25 + i * 1.3 + t.c, hgt = 10 + Math.sin(ph) * 3 + (i % 2) * 3, bx = x + 3 + i * 4.5;
          g.fillStyle = i % 2 ? '#ffb030' : '#e8501e'; g.beginPath(); g.moveTo(bx - 3, cy + 6); g.quadraticCurveTo(bx + Math.sin(ph * 1.3) * 2, cy + 6 - hgt * 0.6, bx + Math.sin(ph) * 1.5, cy + 6 - hgt); g.quadraticCurveTo(bx + 2, cy + 1, bx + 3, cy + 6); g.fill();
        }
        g.fillStyle = '#fff0a0'; for (let i = 0; i < 3; i++) g.fillRect(x + 7 + i * 5, cy + 2 - ((f + i * 5) % 6), 2, 3);
        if (f % 5 === 0) steam.push({ x: cx - 6 + Math.random() * 12, y: cy - 10, vy: -0.6, life: 50, col: '40,36,36' });
        for (let i = 0; i < t.fire.hp; i++) { g.fillStyle = '#fff'; g.fillRect(x + 4 + i * 5, y - 5, 3, 3); g.fillStyle = '#e8501e'; g.fillRect(x + 5 + i * 5, y - 4, 1, 1); }
        continue;
      }
      if (t.item) {
        if (t.kind === 'pot' || t.kind === 'pan' || t.kind === 'fry') {
          const it = t.item;
          if (it.st !== 'burn') { flames(cx, cy, f + t.c * 7); if (t.high) flames(cx, cy, f * 2 + t.c * 7 + 5, true); }
          if (t.kind === 'pot') { g.fillStyle = '#8a8a92'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); g.fillStyle = it.st === 'burn' ? '#3a2a20' : it.k === 'tofu' ? (it.st === 'soup' ? '#b07840' : '#c8a878') : it.k === 'daikon' ? (it.st === 'cook' ? '#c89a58' : '#d8c8a8') : it.k === 'soba' ? (it.st === 'cook' ? '#8a7860' : '#a89a80') : '#e8e4d8'; g.beginPath(); g.arc(cx, cy, 4.5, 0, 7); g.fill(); if (it.k === 'tofu') { g.fillStyle = '#f8f4ea'; g.fillRect(cx - 2, cy - 1, 2, 2); g.fillRect(cx + 1, cy, 2, 2); } }
          else if (t.kind === 'fry') { g.fillStyle = it.st === 'burn' ? '#5a3a1a' : '#d8a030'; g.fillRect(x + 4, y + 4, T - 8, T - 12); for (let i = 0; i < 4; i++) { const ph = (f * 0.25 + i * 1.7 + t.c) % 6; g.fillStyle = 'rgba(255,240,180,0.85)'; g.fillRect(x + 6 + ((i * 5 + t.r * 3) % 12), y + 5 + Math.floor(ph), 1, 1); } drawItem(g, it, cx, cy, 0.9); }
          else { g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(cx, cy, 6.5, 0, 7); g.fill(); g.fillRect(cx + 5, cy - 1, 6, 2); drawItem(g, it, cx, cy, 0.85); }
          // 湯気・煙
          if (it.st !== 'burn' && f % 14 === 0) steam.push({ x: cx - 3 + Math.random() * 6, y: cy - 4, vy: -0.4, life: 40, col: '255,255,255' });
          if (it.st === 'burn' && f % 6 === 0) steam.push({ x: cx - 3 + Math.random() * 6, y: cy - 4, vy: -0.5, life: 60, col: '50,46,46' });
          // 進み
          const cooked = it.st === 'cook' || it.st === 'soup';
          if (cooked && t.t < ZEP_T) { // 絶品の頃合い: 金の輪がまたたき、きらめく
            const k = 1 - t.t / ZEP_T; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,220,110,' + (0.35 + 0.35 * k * ((f >> 2) & 1)).toFixed(3) + ')'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 10, 0, 6.283); g.stroke(); g.restore();
            if (f % 6 === 0) pops.push({ x: cx - 6 + Math.random() * 12, y: cy - 8 + Math.random() * 6, life: 14, gold: true });
          }
          if (it.st !== 'burn') {
            if (!cooked) bar(x + 3, y + 1, T - 6, t.t / (COOK[t.kind] * (ING[it.k].cookK || 1)), '#70d060');
            else if (t.t > BURN[t.kind] * 0.45) { if ((f >> 3) & 1) bar(x + 3, y + 1, T - 6, 1 - t.t / BURN[t.kind], '#ff5040'); g.fillStyle = (f >> 3) & 1 ? '#ff5040' : '#ffd040'; g.fillRect(x + T - 6, y + 2, 3, 6); g.fillRect(x + T - 6, y + 9, 3, 2); }
            else { g.fillStyle = '#ffffff'; g.fillRect(x + T - 6, y + 2, 3, 3); }
          }
        } else if (t.kind === 'sink') {
          const it = t.item, cold = it.st === 'cold';
          if (!cold) { g.fillStyle = 'rgba(190,225,255,0.8)'; for (let i = 0; i < 3; i++) g.fillRect(x + 14, y + 4 + ((f + i * 3) % 8), 1, 2); if (f % 5 === 0) chips.push({ x: cx - 4 + Math.random() * 8, y: cy + 2, vx: (Math.random() - 0.5) * 1.2, vy: -0.8 - Math.random() * 0.6, life: 12, col: 'rgba(200,230,255,0.9)' }); }
          drawItem(g, it, cx, cy + 1, 0.95);
          if (!cold) bar(x + 3, y + 1, T - 6, t.t / RINSE_T, '#7ac8ff');
          else if ((f >> 4) & 1) { g.fillStyle = 'rgba(220,240,255,0.9)'; g.fillRect(x + 4, y + 3, 1, 1); g.fillRect(x + 18, y + 6, 1, 1); g.fillRect(x + 7, y + 12, 1, 1); }
        } else if (t.kind === 'belt') { const q = beltAt(s.belts.indexOf(t), bph); drawItem(g, t.item, q.x, q.y - 1, 1); }
        else drawItem(g, t.item, cx, cy, 1);
        if (t.kind === 'board' && t.item.st === 'raw' && t.t > 0) bar(x + 3, y + 1, T - 6, t.t / CHOP_TIME, '#60b0ff');
      }
    }
    // 強火のこんろには小さな赤い札「強」
    for (const t of s.tiles) if (t.high && !t.fire && (t.kind === 'pot' || t.kind === 'pan' || t.kind === 'fry')) {
      const x = OX + t.c * T, y = OY + t.r * T;
      g.fillStyle = '#c8301c'; g.fillRect(x + 1, y + T - 9, 9, 8); g.fillStyle = '#fff4e0'; g.font = 'bold 7px "BIZ UDPGothic", sans-serif'; g.textAlign = 'center'; g.fillText('強', x + 5.5, y + T - 2.5);
    }
    // 向いている台
    const ft = s.over ? null : facing(s);
    if (ft) { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1; g.strokeRect(OX + ft.c * T + 0.5, OY + ft.r * T + 0.5, T - 1, T - 1); }
    // のら猫
    if (s.cat) {
      const k = s.cat, x = Math.round(OX + k.x), y = Math.round(OY + k.y), fc = k.face || 1, run = k.mode === 'run', step = Math.floor(f / 6) % 2;
      g.save(); if (run) g.globalAlpha = Math.max(0.15, 1 - k.t / 40);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x, y + 6, 8, 2.5, 0, 0, 6.28); g.fill();
      g.fillStyle = '#e8a050'; g.fillRect(x - 6, y - 2, 11, 6); // 胴
      g.fillStyle = '#c47a34'; g.fillRect(x - 4, y - 2, 2, 6); g.fillRect(x, y - 2, 2, 6);
      g.fillStyle = '#e8a050'; g.fillRect(x - 6 + (step ? 1 : 0), y + 4, 2, 3); g.fillRect(x + 3 - (step ? 1 : 0), y + 4, 2, 3);
      const hx = x + fc * 6; g.fillRect(hx - 3, y - 6, 7, 6); // 頭
      g.fillRect(hx - 3, y - 8, 2, 2); g.fillRect(hx + 2, y - 8, 2, 2); // 耳
      const tw = Math.sin(f * 0.15) * 2; g.fillStyle = '#c47a34'; g.fillRect(x - fc * 8 - 1, y - 5 + tw, 2, 6); // しっぽ
      g.fillStyle = k.mode === 'eye' ? '#ffe040' : '#2a1a10'; g.fillRect(hx - 2 + (fc > 0 ? 1 : 0), y - 4, 1, 1); g.fillRect(hx + 1 + (fc > 0 ? 1 : 0), y - 4, 1, 1);
      if (k.got) { g.fillStyle = '#f4f0e8'; g.fillRect(hx + fc * 3 - 1, y - 2, 4, 3); }
      if (k.mode === 'eye') { const a = Math.min(1, k.t / 75); g.fillStyle = '#fff'; g.fillRect(x - 9, y - 16, 18, 3); g.fillStyle = '#ff6040'; g.fillRect(x - 9, y - 16, Math.round(18 * a), 3); g.fillStyle = '#ffe040'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('!', x, y - 18); }
      g.restore();
    }
    // 料理人（勢いのあいだは足もとに金の光と、走ると残る火の粉）
    if (s.ikioi > 0) {
      const px = OX + s.p.x, py = OY + s.p.y, k = Math.min(1, s.ikioi / 60);
      g.save(); g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(px, py + 6, 1, px, py + 6, 16); gr.addColorStop(0, 'rgba(255,190,80,' + (0.35 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,190,80,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(px, py + 6, 16, 8, 0, 0, 6.283); g.fill(); g.restore();
      if (s.f % 3 === 0) steam.push({ x: px - 4 + Math.random() * 8, y: py + 6, vy: -0.5, life: 22, col: '255,200,90' });
    }
    drawChef(s);
    // 投げた材料: 弧を描いて飛ぶ（影は床に）
    if (s.flying) for (const q of s.flying) {
      const k = q.t / q.n, tx = (q.c + 0.5) * T, ty = (q.r + 0.5) * T;
      const x = OX + q.x0 + (tx - q.x0) * k, y = OY + q.y0 + (ty - q.y0) * k, hgt = Math.sin(k * Math.PI) * (10 + q.n * 0.8);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x, y + 6, 5 * (1 - k * 0.3), 2, 0, 0, 6.28); g.fill();
      g.save(); g.translate(x, y - hgt - 4); g.rotate(q.t * 0.35 * (s.p.fx || 1)); drawItem(g, q.it, 0, 0, 1); g.restore();
    }
    // 湯気
    for (let i = steam.length - 1; i >= 0; i--) {
      const p = steam[i]; p.y += p.vy; p.x += Math.sin((p.life + i) * 0.2) * 0.2; p.life--;
      if (p.life <= 0) { steam.splice(i, 1); continue; }
      g.fillStyle = `rgba(${p.col},${Math.min(0.5, p.life / 80)})`; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.life--; if (p.life <= 0) { pops.splice(i, 1); continue; }
      if (p.gold) { g.fillStyle = `rgba(255,230,120,${p.life / 14})`; g.fillRect(Math.round(p.x), Math.round(p.y - (14 - p.life) * 0.4), 2, 2); continue; }
      g.strokeStyle = `rgba(255,240,150,${p.life / 30})`; g.beginPath(); g.arc(p.x, p.y + 5, 14 - p.life / 3, 0, 7); g.stroke();
    }
    for (let i = chips.length - 1; i >= 0; i--) {
      const p = chips[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.vx *= 0.97; p.life--;
      if (p.life <= 0) { chips.splice(i, 1); continue; }
      g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    if (chips.length > 300) chips.splice(0, chips.length - 300);
    drawGuests(s);
    ambienceFront(s);
    g.restore();
    for (let i = floats.length - 1; i >= 0; i--) {
      const p = floats[i]; p.life--; if (p.life <= 0) { floats.splice(i, 1); continue; }
      const k = Math.min(1, p.life / 20), rise = Math.min(14, (70 - p.life) * 0.6);
      g.globalAlpha = k; g.font = (p.big ? 'bold 12px' : 'bold 9px') + ' sans-serif'; g.textAlign = 'center';
      g.fillStyle = '#2a1408'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillText(p.text, p.x - 14 + dx, p.y - rise + dy);
      g.fillStyle = p.col; g.fillText(p.text, p.x - 14, p.y - rise);
      g.globalAlpha = 1;
    }
    // お祝い: 花びらと帯
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i]; c.x += c.vx + Math.sin((s.f + i * 13) * 0.05) * 0.3; c.y += c.vy; c.a += c.va; c.life--;
      if (c.life <= 0 || c.y > VH + 10) { confetti.splice(i, 1); continue; }
      g.fillStyle = c.col; g.globalAlpha = Math.min(1, c.life / 30);
      g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.fillRect(-2, -1, 4, 2 + Math.abs(Math.sin(c.a)) * 1.5); g.restore();
    }
    g.globalAlpha = 1;
    if (hanjo) {
      const h = hanjo; h.t++;
      if (h.t > 130) hanjo = null;
      else {
        const k = Math.min(1, h.t / 10), out = h.t > 105 ? (h.t - 105) / 25 : 0, y = 52;
        g.globalAlpha = Math.max(0, 1 - out);
        g.fillStyle = 'rgba(120,24,20,0.82)'; g.fillRect(VW / 2 - 90 * k, y - 16, 180 * k, 30);
        g.fillStyle = '#ffd890'; g.fillRect(VW / 2 - 90 * k, y - 16, 180 * k, 2); g.fillRect(VW / 2 - 90 * k, y + 12, 180 * k, 2);
        if (k >= 1) {
          g.textAlign = 'center'; g.font = `bold ${h.lv >= 2 ? 18 : 16}px serif`;
          g.fillStyle = '#2a0a04'; g.fillText(h.text, VW / 2 + 1, y + 5);
          g.fillStyle = h.lv >= 2 ? '#ffe070' : '#fff4d8'; g.fillText(h.text, VW / 2, y + 4);
          g.font = 'bold 8px sans-serif'; g.fillStyle = '#ffd890'; g.fillText(h.n + ' 連続', VW / 2 + 70, y + 8);
          g.font = 'bold 8px sans-serif'; g.fillStyle = '#fff4d8'; g.fillText('勢い！ 足と包丁が速くなる', VW / 2, y + 26);
        }
        g.globalAlpha = 1;
      }
    }
    if (!vig) { vig = document.createElement('canvas'); vig.width = VW; vig.height = VH; const v = vig.getContext('2d'); const gr = v.createRadialGradient(VW / 2, VH / 2, 120, VW / 2, VH / 2, 300); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); v.fillStyle = gr; v.fillRect(0, 0, VW, VH); }
    g.drawImage(vig, 0, 0);
  }

  function flames(cx, cy, f, high = false) {
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.283 + (high ? 0.31 : 0), fl = ((f * 3 + i * 37) % 11) / 11;
      const r = (high ? 10 : 8) + fl * (high ? 2.5 : 1.5);
      g.fillStyle = high ? (fl > 0.5 ? 'rgba(255,230,120,0.95)' : 'rgba(255,120,40,0.9)') : fl > 0.6 ? 'rgba(255,190,90,0.9)' : 'rgba(90,150,255,0.85)';
      g.fillRect(Math.round(cx + Math.cos(a) * r) - 1, Math.round(cy + Math.sin(a) * r * 0.8) - 1, 2, 2);
    }
  }

  // 受け渡し口の外に並ぶお客さん
  function drawGuests(s) {
    const serves = s.tiles.filter(t => t.kind === 'serve');
    const baseY = serves.length ? OY + serves[0].r * T + 10 : OY + 40;
    const alive = new Set();
    s.orders.forEach((o, i) => {
      alive.add(o.n);
      let gst = guests.get(o.n);
      if (!gst) { gst = { n: o.n, id: o.id, x: 458, y: VH + 20, state: 'wait', t: 0, o }; guests.set(o.n, gst); }
      gst.o = o; gst.ty = baseY + i * 26;
    });
    for (const gst of [...guests.values()].sort((a, b) => a.y - b.y)) {
      gst.t++;
      if (gst.state === 'wait') {
        if (!alive.has(gst.n)) { gst.state = 'happy'; gst.t = 0; }
        gst.y += Math.max(-2.5, Math.min(2.5, gst.ty - gst.y));
      } else if (gst.state === 'happy') { gst.x += 0.6; gst.y -= gst.t < 12 ? 1.5 - gst.t * 0.12 : 0; if (gst.t > 50) { guests.delete(gst.n); continue; } }
      else { gst.y += 1.6; if (gst.t > 60) { guests.delete(gst.n); continue; } }
      drawGuest(gst, s.f);
      if (gst.carry) { // 受け取った料理を両手で持って帰る（湯気つき）
        const a = Math.max(0, 1 - gst.t / 60), cx = gst.x + 7, cy = gst.y + 1;
        g.globalAlpha = a; drawItem(g, gst.carry, cx, cy, 0.7);
        if ((s.f + gst.n * 7) % 10 === 0 && a > 0.3) steam.push({ x: cx - 2 + Math.random() * 4, y: cy - 4, vy: -0.4, life: 26, col: '255,255,255' });
        g.globalAlpha = 1;
      }
    }
    for (let i = flyers.length - 1; i >= 0; i--) {
      const fl = flyers[i]; fl.t++;
      const k = Math.min(1, fl.t / 16), tx = fl.gst.x + 7, ty = fl.gst.y + 1;
      const x = fl.x0 + (tx - fl.x0) * k, y = fl.y0 + (ty - fl.y0) * k - Math.sin(k * Math.PI) * 16;
      if (k >= 1 || !guests.has(fl.gst.n)) { fl.gst.carry = fl.item; flyers.splice(i, 1); continue; }
      drawItem(g, fl.item, x, y, 0.75 + Math.sin(k * Math.PI) * 0.25);
    }
  }
  const HAIR = ['#3a2a20', '#6a4a2a', '#2a2a30', '#a8a0a0', '#8a3a20'], CLOTH = ['#a84a4a', '#4a7aa8', '#5a9a5a', '#a88a3a', '#8a5aa8', '#4a8a8a'];
  function drawGuest(gst, f) {
    const x = Math.round(gst.x), y = Math.round(gst.y), h = gst.n * 2654435761 >>> 0;
    const bob = gst.state === 'wait' ? 0 : (f >> 3) & 1;
    const mood = gst.state === 'happy' ? 2 : gst.state === 'angry' ? 0 : gst.o.left / gst.o.max > 0.5 ? 2 : gst.o.left / gst.o.max > 0.25 ? 1 : 0;
    g.globalAlpha = gst.state === 'wait' ? 1 : Math.max(0, 1 - gst.t / 60);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y + 9, 6, 2.5, 0, 0, 7); g.fill();
    const vip = gst.o && gst.o.vip, kid = gst.o && gst.o.kind === 'kid', grp = gst.o && gst.o.kind === 'group', tsuu = gst.o && gst.o.kind === 'tsuu';
    if (kid) { g.save(); g.translate(x, y + 9); g.scale(0.75, 0.75); g.translate(-x, -(y + 9)); }
    if (vip && gst.state === 'wait') { const k = 0.25 + 0.15 * Math.sin(f * 0.15); g.fillStyle = `rgba(255,210,80,${k})`; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
    g.fillStyle = vip ? '#d8a030' : kid ? '#e8c040' : grp ? '#3a5a8a' : tsuu ? '#3a2e4a' : CLOTH[h % CLOTH.length]; g.fillRect(x - 5, y - 1 + bob, 10, 10);
    if (grp) { g.fillStyle = '#e8e8f0'; g.fillRect(x - 1, y - 1 + bob, 2, 6); }
    if (vip) { g.fillStyle = '#8a2a2a'; g.fillRect(x - 5, y + 3 + bob, 10, 2); }
    if (gst.o && gst.o.kind === 'okawari' && gst.state === 'wait') { g.fillStyle = '#fff'; g.fillRect(x - 15, y - 22 + bob, 30, 10); g.fillRect(x - 2, y - 12 + bob, 3, 2); g.fillStyle = '#c8483a'; g.font = 'bold 7px sans-serif'; g.textAlign = 'center'; g.fillText('おかわり', x, y - 14 + bob); }
    g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(x, y - 5 + bob, 5, 0, 7); g.fill();
    g.fillStyle = HAIR[(h >> 4) % HAIR.length]; g.fillRect(x - 5, y - 10 + bob, 10, 3); g.fillRect(x + 3, y - 8 + bob, 2, 3);
    if (vip) { g.fillStyle = '#3a2a20'; g.fillRect(x - 7, y - 11 + bob, 14, 2); g.fillRect(x - 4, y - 14 + bob, 8, 3); }
    if (kid) { g.fillStyle = '#e84a3a'; g.fillRect(x - 5, y - 11 + bob, 10, 2); g.fillRect(x - 6, y - 10 + bob, 3, 1); }
    if (tsuu) { g.fillStyle = '#c8c0d8'; g.fillRect(x - 5, y - 11 + bob, 10, 2); g.fillStyle = '#1a1420'; g.fillRect(x - 4, y - 7 + bob, 3, 1); g.fillRect(x, y - 7 + bob, 3, 1); g.fillRect(x - 1, y - 7 + bob, 1, 1); g.fillStyle = '#d8c070'; g.fillRect(x - 1, y + 1 + bob, 2, 2);
      if (gst.state === 'wait' && (f >> 5) % 3 === 0) { g.fillStyle = '#e8d0ff'; g.font = 'bold 7px sans-serif'; g.textAlign = 'center'; g.fillText('…', x + 9, y - 12 + bob); g.textAlign = 'left'; } }
    g.fillStyle = '#3a2a20'; g.fillRect(x - 3, y - 6 + bob, 1, 1); g.fillRect(x - 1, y - 6 + bob, 1, 1);
    if (mood === 2) { g.fillRect(x - 3, y - 3 + bob, 3, 1); }
    else if (mood === 1) { g.fillRect(x - 3, y - 3 + bob, 2, 1); }
    else { g.fillRect(x - 3, y - 3 + bob, 3, 1); g.fillRect(x - 4, y - 2 + bob, 1, 1); g.fillStyle = '#e83a2a'; g.fillRect(x + 4, y - 12 + bob, 3, 1); g.fillRect(x + 5, y - 13 + bob, 1, 3); }
    if (kid) g.restore();
    if (gst.state === 'wait') { // 頼んだ料理の吹き出し
      g.fillStyle = 'rgba(255,250,235,0.92)'; g.fillRect(x - 25, y - 14, 15, 13); g.fillRect(x - 11, y - 9, 2, 2);
      const rc = RECIPES[gst.id]; const [k, st] = rc.parts[rc.parts.length - 1].split(':');
      drawItem(g, rc.parts.length > 1 ? { plate: true, parts: rc.parts } : { k, st }, x - 17.5, y - 7, 0.7);
    } else if (gst.state === 'happy') { g.fillStyle = '#ff7a9a'; g.fillRect(x - 1, y - 16 - gst.t * 0.2, 2, 2); g.fillRect(x + 1, y - 16 - gst.t * 0.2, 2, 2); g.fillRect(x, y - 15 - gst.t * 0.2, 2, 2); }
    g.globalAlpha = 1;
  }

  // 店ごとの空気（後ろ）
  function ambienceBack(s) {
    const f = s.f;
    if (s.stage === 0) { // 朝の屋台: 左の外に朝焼けの空、店が進むほど昇る朝日、地面で跳ねるすずめ
      const k = Math.min(1, f / (STAGES[0].time * 60));
      const sky = g.createLinearGradient(0, 0, 0, VH * 0.75); sky.addColorStop(0, `rgb(${120 + k * 60},${150 + k * 50},${200 + k * 30})`); sky.addColorStop(1, `rgb(255,${190 + k * 40},${140 + k * 60})`);
      g.fillStyle = sky; g.fillRect(0, 0, 46, VH * 0.75);
      const sy = VH * (0.62 - 0.4 * k); const gl = g.createRadialGradient(23, sy, 3, 23, sy, 34); gl.addColorStop(0, 'rgba(255,240,190,0.9)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(0, sy - 34, 46, 68);
      g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(23, sy, 7, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 3; i++) { const cx = ((i * 37 + f * 0.05) % 70) - 12, cy = 20 + i * 26; g.fillRect(Math.round(cx), cy, 14, 2); g.fillRect(Math.round(cx) + 3, cy - 2, 7, 2); }
      g.fillStyle = '#7a8a5a'; g.fillRect(0, VH * 0.75, 46, VH * 0.25); g.fillStyle = '#8a9a64'; for (let x = 0; x < 46; x += 5) g.fillRect(x, VH * 0.75 - 2 + (x % 3), 2, 3);
      for (let i = 0; i < 2; i++) { // すずめ: ちょんちょん跳ねてはついばむ
        const ph = (f + i * 97) % 180, hop = ph < 40 ? Math.abs(Math.sin(ph * 0.24)) * 4 : 0, x = 10 + i * 20 + (ph < 40 ? ph * 0.15 : 6) * (i ? -1 : 1), y = VH * 0.75 + 12 + i * 10 - hop, peck = ph > 60 && ph % 30 < 8;
        g.fillStyle = '#8a5a34'; g.beginPath(); g.ellipse(x, y, 3.2, 2.4, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(x + (i ? -2.6 : 2.6), y - 1.5 + (peck ? 1.5 : 0), 1.7, 0, 7); g.fill();
        g.fillStyle = '#e8d8c0'; g.fillRect(x - 1, y, 2, 1); g.fillStyle = '#1a1008'; g.fillRect(x + (i ? -4 : 3.5), y - 1.2 + (peck ? 1.5 : 0), 1, 1);
      }
    }
    if (s.stage === 4) { // 祭りの夜: 左の外の夜空に花火。打ち上げ→ひらく→しだれて消える
      g.fillStyle = '#141830'; g.fillRect(0, 0, 46, VH); g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 8; i++) g.fillRect((i * 17) % 44, (i * 29) % 120, 1, 1);
      if (f % 75 === 0 || f % 75 === 31) fw.push({ x: 8 + Math.random() * 30, y: VH, ty: 70 + Math.random() * 80, t: 0, col: ['#ff6a5a', '#ffd040', '#7ae8ff', '#c890ff', '#9aff8a'][Math.floor(Math.random() * 5)], parts: null });
      g.save(); g.beginPath(); g.rect(0, 0, 46, VH); g.clip();
      for (let i = fw.length - 1; i >= 0; i--) {
        const w = fw[i]; w.t++;
        if (!w.parts) { w.y -= 3.2; g.fillStyle = '#ffe8b0'; g.fillRect(Math.round(w.x), Math.round(w.y), 1, 3); if (w.y <= w.ty) { w.parts = []; const n = 26; for (let j = 0; j < n; j++) { const a = j / n * 6.28; w.parts.push({ x: w.x, y: w.y, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5 }); } w.t = 0; } continue; }
        if (w.t < 6) { const gl = g.createRadialGradient(w.x, w.y, 1, w.x, w.y, 26); gl.addColorStop(0, 'rgba(255,240,200,0.35)'); gl.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gl; g.fillRect(w.x - 26, w.y - 26, 52, 52); }
        const a = Math.max(0, 1 - w.t / 60); if (a <= 0) { fw.splice(i, 1); continue; }
        g.globalAlpha = a; g.fillStyle = w.col;
        for (const q of w.parts) { q.x += q.vx; q.y += q.vy; q.vx *= 0.95; q.vy = q.vy * 0.95 + 0.04; const z = w.t < 24 ? 2 : 1; g.fillRect(Math.round(q.x), Math.round(q.y), z, z); if (w.t > 8) g.fillRect(Math.round(q.x - q.vx * 2), Math.round(q.y - q.vy * 2), 1, 1); }
        g.globalAlpha = 1;
      }
      g.restore();
    }
    if (s.stage === 2) { // 雨: 左の外に雨
      for (let i = 0; i < 2; i++) drops.push({ x: Math.random() * 44, y: -4, v: 4 + Math.random() * 2 });
      g.fillStyle = 'rgba(170,200,230,0.55)';
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v; d.x -= 0.5; if (d.y > VH) { drops.splice(i, 1); continue; } g.fillRect(Math.round(d.x), Math.round(d.y), 1, 4); }
    }
    if (s.stage === 5) { // 年越し: 左の外に雪
      if (f % 3 === 0) drops.push({ x: Math.random() * 46, y: -4, v: 0.5 + Math.random() * 0.5, snow: true });
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v; d.x += Math.sin((d.y + i) * 0.05) * 0.3; if (d.y > VH) { drops.splice(i, 1); continue; } g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(Math.round(d.x), Math.round(d.y), 2, 2); }
    }
    if (s.stage === 6) { // 花見: 左の外に花びら
      if (f % 5 === 0) drops.push({ x: Math.random() * 46, y: -4, v: 0.4 + Math.random() * 0.4, petal: true, ph: Math.random() * 6 });
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v; d.x += Math.sin(d.y * 0.04 + d.ph) * 0.5; if (d.y > VH) { drops.splice(i, 1); continue; } g.fillStyle = (i % 3) ? 'rgba(255,190,210,0.85)' : 'rgba(255,230,240,0.85)'; g.fillRect(Math.round(d.x), Math.round(d.y), 2, 1); g.fillRect(Math.round(d.x) + 1, Math.round(d.y) + 1, 1, 1); }
    }
    if (s.stage === 8) { // 海の家: 左の外に海と砂浜、パラソル
      g.fillStyle = '#3a8ab8'; g.fillRect(0, 0, 46, VH * 0.55);
      for (let i = 0; i < 6; i++) { const y = 12 + i * 22, sh = Math.sin(f * 0.04 + i) * 3; g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(4 + sh, y, 12, 1); g.fillRect(24 - sh, y + 10, 10, 1); }
      g.fillStyle = '#e8d4a0'; g.fillRect(0, VH * 0.55, 46, VH * 0.45);
      const wy = VH * 0.55 + Math.sin(f * 0.03) * 2; g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(0, wy - 1, 46, 2);
      const px = 22, py = VH * 0.72; g.fillStyle = '#8a6a4a'; g.fillRect(px, py - 18, 1, 22);
      g.fillStyle = '#e84a3a'; g.beginPath(); g.moveTo(px - 14, py - 14); g.quadraticCurveTo(px, py - 30, px + 14, py - 14); g.fill();
      g.fillStyle = '#fff4e8'; g.beginPath(); g.moveTo(px - 5, py - 16); g.quadraticCurveTo(px, py - 29, px + 5, py - 16); g.fill();
    }
    if (s.stage === 10) { // 港: 左の外に海と灯台、かもめ、ゆれる小舟
      const sk = g.createLinearGradient(0, 0, 0, VH * 0.5); sk.addColorStop(0, '#5a9ad0'); sk.addColorStop(1, '#cfe6f0'); g.fillStyle = sk; g.fillRect(0, 0, 46, VH * 0.5);
      g.fillStyle = '#2e6a90'; g.fillRect(0, VH * 0.5, 46, VH * 0.5);
      for (let i = 0; i < 9; i++) { const y = VH * 0.5 + 6 + i * 14, w = 8 + (i % 3) * 4, x = ((f * 0.12 * (i % 2 ? 1 : -1) + i * 17) % 60 + 60) % 60 - 12; g.fillStyle = 'rgba(200,235,255,0.35)'; g.fillRect(x, y, w, 1); }
      g.fillStyle = '#5a6a5a'; g.fillRect(26, VH * 0.5 - 5, 20, 6); g.fillStyle = '#f4f4f0'; g.fillRect(33, VH * 0.5 - 37, 7, 32); g.fillStyle = '#d8483a'; g.fillRect(33, VH * 0.5 - 29, 7, 6); g.fillRect(33, VH * 0.5 - 15, 7, 6); g.fillStyle = '#3a4a5a'; g.fillRect(32, VH * 0.5 - 43, 9, 6); g.fillStyle = (f >> 5) % 3 ? '#ffe9a0' : '#fff8e0'; g.fillRect(34, VH * 0.5 - 42, 5, 4);
      for (let i = 0; i < 3; i++) { const x = (f * (0.18 + i * 0.05) + i * 25) % 66 - 10, y = 26 + i * 19 + Math.sin(f * 0.03 + i * 2) * 5, u = Math.sin(f * 0.16 + i) * 2.5; g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 5, y - u); g.quadraticCurveTo(x - 2, y - 2, x, y); g.quadraticCurveTo(x + 2, y - 2, x + 5, y - u); g.stroke(); }
      const by = VH * 0.74 + Math.sin(f * 0.04) * 2; g.save(); g.translate(20, by); g.rotate(Math.sin(f * 0.035) * 0.06); g.fillStyle = '#7a4a2a'; g.beginPath(); g.moveTo(-15, 0); g.lineTo(15, 0); g.lineTo(10, 7); g.lineTo(-10, 7); g.fill(); g.fillStyle = '#c89a5a'; g.fillRect(-15, -1, 30, 2); g.fillStyle = '#5a3a22'; g.fillRect(-1, -20, 2, 20); g.fillStyle = '#e84a3a'; g.beginPath(); g.moveTo(1, -20); g.lineTo(12, -16); g.lineTo(1, -12); g.fill(); g.restore();
    }
    if (s.stage === 9) { // そば屋: 左の外に紅葉が舞う
      if (f % 4 === 0) drops.push({ x: Math.random() * 46, y: -4, v: 0.35 + Math.random() * 0.35, ph: Math.random() * 6, col: ['#d8482a', '#e88a2a', '#e8b83a', '#b83a2a'][Math.floor(Math.random() * 4)] });
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v; d.x += Math.sin(d.y * 0.05 + d.ph) * 0.6; if (d.y > VH) { drops.splice(i, 1); continue; } const w = Math.abs(Math.sin(d.y * 0.08 + d.ph)); g.fillStyle = d.col || '#d8482a'; g.fillRect(Math.round(d.x), Math.round(d.y), Math.max(1, Math.round(3 * w)), 2); g.fillRect(Math.round(d.x + 1.5 * w) , Math.round(d.y) - 1, 1, 1); }
    }
    if (s.stage === 7) { // おでん屋: 左の外に赤ちょうちんと雪
      const x = 24 + Math.sin(f * 0.03) * 1.2, y = OY + 40;
      const gr = g.createRadialGradient(x, y, 2, x, y, 30); gr.addColorStop(0, 'rgba(255,120,60,0.4)'); gr.addColorStop(1, 'rgba(255,120,60,0)');
      g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60);
      g.fillStyle = '#d83a22'; g.beginPath(); g.ellipse(x, y, 8, 11, 0, 0, 7); g.fill();
      g.fillStyle = '#ff9a60'; g.fillRect(x - 7, y - 4, 14, 1); g.fillRect(x - 7, y + 4, 14, 1);
      g.fillStyle = '#2a1a10'; g.fillRect(x - 3, y - 12, 6, 2); g.fillRect(x - 3, y + 10, 6, 2);
      g.fillStyle = '#fff0d8'; g.font = 'bold 6px sans-serif'; g.textAlign = 'center'; g.fillText('お', x, y - 3); g.fillText('で', x, y + 3); g.fillText('ん', x, y + 9);
      if (f % 4 === 0) drops.push({ x: Math.random() * 46, y: -4, v: 0.4 + Math.random() * 0.4 });
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v; d.x += Math.sin((d.y + i) * 0.05) * 0.3; if (d.y > VH) { drops.splice(i, 1); continue; } g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(Math.round(d.x), Math.round(d.y), 2, 2); }
    }
    if (s.stage === 4) { // 祭り: 左右にちょうちん
      for (let i = 0; i < 4; i++) {
        const y = OY + 30 + i * 52, sw = Math.sin(f * 0.03 + i) * 1.5;
        for (const x0 of [24]) {
          const x = x0 + sw;
          const gr = g.createRadialGradient(x, y, 2, x, y, 26); gr.addColorStop(0, 'rgba(255,150,70,0.35)'); gr.addColorStop(1, 'rgba(255,150,70,0)');
          g.fillStyle = gr; g.fillRect(x - 26, y - 26, 52, 52);
          g.fillStyle = '#e8502a'; g.beginPath(); g.ellipse(x, y, 7, 9, 0, 0, 7); g.fill();
          g.fillStyle = '#ffb060'; g.fillRect(x - 6, y - 2, 12, 1); g.fillRect(x - 6, y + 2, 12, 1);
          g.fillStyle = '#2a1a10'; g.fillRect(x - 3, y - 10, 6, 2); g.fillRect(x - 3, y + 8, 6, 2);
        }
      }
    }
  }
  // 店ごとの空気（前）
  let dark = null;
  function ambienceFront(s) {
    const f = s.f;
    if (s.rush) { // 混雑: 縁がほんのり赤く脈打つ
      const k = 0.10 + 0.06 * Math.sin(f * 0.12);
      const gr = g.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VW * 0.62);
      gr.addColorStop(0, 'rgba(255,80,40,0)'); gr.addColorStop(1, `rgba(255,80,40,${k})`);
      g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    }
    if (s.stage === 0) { // 朝の光
      const k = 0.06 + Math.sin(f * 0.01) * 0.02;
      g.fillStyle = `rgba(255,240,200,${k})`;
      for (let i = 0; i < 3; i++) { g.beginPath(); const x0 = 120 + i * 110; g.moveTo(x0, 0); g.lineTo(x0 + 40, 0); g.lineTo(x0 - 60, VH); g.lineTo(x0 - 120, VH); g.fill(); }
    } else if (s.stage === 2) { g.fillStyle = 'rgba(60,90,130,0.12)'; g.fillRect(0, 0, VW, VH); }
    if (s.stage === 4 || s.outT > 0) { // 夜・停電: 明かりのまわりだけ明るい
      const out = s.outT > 0, el = out ? 600 - s.outT : 0, fl = out && (el < 24 ? (el >> 2) % 2 === 0 : s.outT < 24 ? (s.outT >> 2) % 2 === 1 : false);
      if (!dark) { dark = document.createElement('canvas'); dark.width = VW; dark.height = VH; }
      const d = dark.getContext('2d');
      d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, VW, VH); d.fillStyle = out ? (fl ? 'rgba(10,8,20,0.25)' : 'rgba(6,4,14,0.86)') : 'rgba(16,8,36,0.5)'; d.fillRect(0, 0, VW, VH);
      d.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a) => { const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.fillRect(x - r, y - r, r * 2, r * 2); };
      hole(OX + s.p.x, OY + s.p.y, out ? 58 + Math.sin(f * 0.21) * 2 : 70, 0.95);
      for (const t of s.tiles) if ((t.kind === 'pot' || t.kind === 'pan' || t.kind === 'fry') && t.item && t.item.st !== 'burn') hole(OX + t.c * T + 12, OY + t.r * T + 9, 34 + Math.sin(f * 0.3 + t.c) * 2, 0.8);
      else if (t.kind === 'serve') hole(OX + t.c * T + 12, OY + t.r * T + 12, 40, 0.7);
      if (!out) for (let i = 0; i < 4; i++) hole(24, OY + 30 + i * 52, 40, 0.8);
      g.drawImage(dark, 0, 0);
      if (out) { const x = OX + s.p.x, y = OY + s.p.y - 14; g.fillStyle = '#5a3a20'; g.fillRect(x + 6, y + 2, 1, 4); g.fillStyle = 'rgba(255,210,120,0.95)'; g.fillRect(x + 4, y + 6, 5, 5); g.fillStyle = '#7a4a28'; g.fillRect(x + 4, y + 5, 5, 1); g.fillRect(x + 4, y + 11, 5, 1); }
    }
  }

  function drawChef(s) {
    const p = s.p, x = Math.round(OX + p.x), y = Math.round(OY + p.y), f = s.f;
    if (p.dash > 0) trail.push({ x, y, life: 10 });
    for (let i = trail.length - 1; i >= 0; i--) { const q = trail[i]; if (--q.life <= 0) { trail.splice(i, 1); continue; } g.fillStyle = `rgba(120,170,230,${q.life / 25})`; g.fillRect(q.x - 6, q.y - 13, 12, 19); }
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

  return { draw, reset: () => { bgStage = -1; pops.length = 0; steam.length = 0; chips.length = 0; floats.length = 0; guests.clear(); trail.length = 0; shakeT = 0; } };
}

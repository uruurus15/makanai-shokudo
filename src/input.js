// input.js — キーボードとゲームパッドをビット列にまとめる
import { K } from './data.js';

const KEYMAP = {
  ArrowLeft: K.L, ArrowRight: K.R, ArrowUp: K.U, ArrowDown: K.D,
  KeyA: K.L, KeyD: K.R, KeyW: K.U, KeyS: K.D,
  Space: K.A, KeyJ: K.A, KeyZ: K.A, KeyE: K.A,
  KeyK: K.B, KeyX: K.B, ShiftLeft: K.B, ShiftRight: K.B,
  KeyL: K.C, KeyC: K.C, KeyQ: K.C,
};
const held = new Set(), tapped = new Set();
const listeners = [];
let padPrev = 0;
export function onKey(fn) { listeners.push(fn); }
function emit(code, e) { for (const fn of listeners) fn(code, e); }

window.addEventListener('keydown', e => {
  if (e.repeat) { if (KEYMAP[e.code] !== undefined || e.code === 'Escape') e.preventDefault(); return; }
  held.add(e.code); tapped.add(e.code);
  emit(e.code, e);
  if (KEYMAP[e.code] !== undefined || e.code === 'Escape' || e.code === 'Enter') e.preventDefault();
});
window.addEventListener('keyup', e => { held.delete(e.code); });
window.addEventListener('blur', () => { held.clear(); });

// 標準配置のゲームパッドだけ（USB スピーカーなどの偽パッドを無視）
const PAD = [[14, K.L], [15, K.R], [12, K.U], [13, K.D], [0, K.A], [2, K.B], [1, K.B], [3, K.C]];
function pollPad() {
  let b = 0;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p || p.mapping !== 'standard') continue;
    for (const [i, bit] of PAD) if (p.buttons[i] && p.buttons[i].pressed) b |= bit;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (ax < -0.5) b |= K.L; if (ax > 0.5) b |= K.R; if (ay < -0.5) b |= K.U; if (ay > 0.5) b |= K.D;
    // 押した瞬間だけ知らせる（メニュー用）
    const ev = [[9, 'Escape'], [0, 'PadA'], [1, 'PadB'], [12, 'PadUp'], [13, 'PadDown'], [14, 'PadLeft'], [15, 'PadRight']];
    let now = 0;
    ev.forEach(([i], k) => { if (p.buttons[i] && p.buttons[i].pressed) now |= 1 << k; });
    ev.forEach(([, code], k) => { if ((now & (1 << k)) && !(padPrev & (1 << k))) emit(code, null); });
    padPrev = now;
    return b;
  }
  padPrev = 0;
  return b;
}

export function readInput() {
  let b = 0;
  for (const c of held) if (KEYMAP[c] !== undefined) b |= KEYMAP[c];
  for (const c of tapped) if (KEYMAP[c] !== undefined) b |= KEYMAP[c];
  tapped.clear();
  return b | pollPad();
}
export function clearInput() { held.clear(); tapped.clear(); }

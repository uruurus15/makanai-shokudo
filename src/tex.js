// tex.js — 画面の飾りの地: 木の板・和紙・のれんの布（data URL で CSS へ渡す）
import { mk, noise, h2, mix, clamp01, lite, dark } from './art.js';
export function woodTex(w, h, c0, planks, seed = 1, vert = false) {
  const m = mk(w, h, 1), im = m.g.createImageData(w, h), D = im.data, n = noise(256, 4, seed, 5), L = vert ? w : h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = vert ? y : x, v = vert ? x : y, p = Math.floor(v / (L / planks)), q = (v % (L / planks)) / (L / planks), warp = n[((v * 3) % 256) * 256 + ((u + p * 71) >> 2) % 256] * 9, gr = n[((Math.floor(v * 7 + warp * 6 + p * 37)) % 256) * 256 + ((u >> 3) + p * 90) % 256], ed = Math.min(q, 1 - q) * (L / planks), k = clamp01(0.28 + gr * 0.62 + (h2(p, seed) - 0.5) * 0.14 - (planks > 1 && ed < 1.2 ? 0.45 : planks > 1 && ed < 2.6 && q < 0.5 ? -0.16 : 0)), c = k < 0.5 ? mix(c0[0], c0[1], k * 2) : mix(c0[1], c0[2], k * 2 - 1), o = (y * w + x) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; }
  m.g.putImageData(im, 0, 0); return m.c.toDataURL();
}
export function paperTex(w, h, tone, seed = 1) { // 和紙: むらと繊維
  const m = mk(w, h, 1), g = m.g, im = g.createImageData(w, h), D = im.data, a = noise(256, 4, seed, 4), b = noise(256, 64, seed + 2, 2); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y % 256) * 256 + x % 256, c = mix(tone[0], tone[1], clamp01(a[i] * 0.75 + b[i] * 0.35)), o = (y * w + x) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; } g.putImageData(im, 0, 0);
  for (let i = 0; i < w * h / 700; i++) { const x = h2(i, 1, seed) * w, y = h2(i, 2, seed) * h, r = h2(i, 3, seed) * 6.28, l = 4 + h2(i, 4, seed) * 12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(r) * l, y + Math.sin(r) * l, x + Math.cos(r + 0.8) * l * 1.6, y + Math.sin(r + 0.8) * l * 1.6); g.strokeStyle = i % 3 ? 'rgba(255,255,255,0.4)' : 'rgba(150,110,60,0.2)'; g.lineWidth = 0.7; g.stroke(); } return m.c.toDataURL();
}
export function clothTex(w, h, c, seed = 1) { // 藍の布: 織り目
  const m = mk(w, h, 1), im = m.g.createImageData(w, h), D = im.data, a = noise(256, 5, seed, 4), hi = lite(c, 0.2), lo = dark(c, 0.3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y % 256) * 256 + x % 256, k = clamp01(0.2 + a[i] * 0.55 + ((x ^ y) & 1) * 0.1 + (h2(x >> 1, y, seed) - 0.5) * 0.12 + (h2(x, y >> 1, seed + 1) - 0.5) * 0.12), q = mix(lo, hi, k), o = (y * w + x) * 4; D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; D[o + 3] = 255; } m.g.putImageData(im, 0, 0); return m.c.toDataURL();
}

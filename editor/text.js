// Teks, kapsyen dan bentuk dilukis pada kanvas 2D, kemudian menjadi tekstur lapisan.
import { clamp } from './core.js';
export const FONTS = ['Montserrat', 'Anton', 'Bebas Neue', 'Poppins', 'Oswald', 'Archivo Black', 'Playfair Display', 'Pacifico', 'Permanent Marker', 'Space Mono'];
export const newText = (t, o = {}) => ({ t, font: 'Montserrat', size: 84, color: '#ffffff', bold: true, align: 'center', stroke: '#000000', sw: 0, shadow: .5, bg: '#000000', ba: 0, wrap: .86, lh: 1.15, hl: '', upper: false, ...o });
export const TPRESET = {
  'Bersih': { font: 'Montserrat', color: '#ffffff', sw: 0, shadow: .5, ba: 0, hl: '' },
  'Garis tebal': { font: 'Archivo Black', color: '#ffffff', stroke: '#111111', sw: 14, shadow: 0, ba: 0, hl: '' },
  'Karaoke': { font: 'Montserrat', color: '#ffffff', stroke: '#111111', sw: 12, shadow: 0, ba: 0, hl: '#ffd21f' },
  'Label merah': { font: 'Poppins', color: '#ffffff', sw: 0, shadow: 0, bg: '#d62f2f', ba: 1, hl: '' },
  'Kertas': { font: 'Space Mono', color: '#1c1c1c', sw: 0, shadow: 0, bg: '#f3efe4', ba: 1, hl: '' },
  'Poster': { font: 'Anton', color: '#ffe14a', stroke: '#111111', sw: 6, shadow: .8, ba: 0, upper: true, hl: '' },
  'Mewah': { font: 'Playfair Display', color: '#f6e7c8', sw: 0, shadow: .6, ba: 0, hl: '' },
  'Santai': { font: 'Pacifico', color: '#ffffff', stroke: '#e0457b', sw: 10, shadow: 0, ba: 0, hl: '' },
};
export const boxes = new Map(); // id -> {w,h} dalam pecahan bingkai, untuk pilih/seret
export function drawText(cv, p, c, t, X, prev) {
  const W = cv.width, H = cv.height, u = Math.min(W, H) / 1080, a = c.anim || {};
  let vis = 1, mode = '';
  for (const [q, f] of [[a.in, t / (a.in?.d || 1)], [a.out, (c.dur - t) / (a.out?.d || 1)]]) if (q && (q.type === 'type' || q.type === 'word') && f < 1) { vis = clamp(f, 0, 1); mode = q.type; }
  const T = c.text, words = T ? T.t.split(/\s+/).filter(Boolean) : []; let act = -1;
  if (T?.hl) { if (c.words?.length) act = c.words.findLastIndex(w => t >= w.t - .001); else { const tot = words.reduce((s, w) => s + w.length + 2, 0); let q = t / c.dur * tot; act = words.findIndex(w => (q -= w.length + 2) < 0); } }
  const n = T ? [...T.t].length : 0, cut = mode === 'type' ? Math.round(vis * n) : mode === 'word' ? Math.ceil(vis * words.length) : -1;
  const key = [W, H, X.x, X.y, X.s, X.r, act, mode, cut, JSON.stringify(T || c.shape), fontTick].join('|'); if (key === prev) return key;
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.translate(W * (.5 + X.x), H * (.5 + X.y)); g.rotate(X.r * Math.PI / 180); g.scale(X.s * u, X.s * u);
  if (c.kind === 'shape') {
    const s = c.shape, w = s.w, h = s.h; g.beginPath(); if (s.type === 'rect') g.roundRect(-w / 2, -h / 2, w, h, Math.min(s.rad || 0, w / 2, h / 2)); else if (s.type === 'circle') g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); else if (s.type === 'line') g.roundRect(-w / 2, -h / 2, w, h, h / 2);
    else if (s.type === 'arrow') { g.moveTo(-w / 2, -h * .16); g.lineTo(w * .12, -h * .16); g.lineTo(w * .12, -h / 2); g.lineTo(w / 2, 0); g.lineTo(w * .12, h / 2); g.lineTo(w * .12, h * .16); g.lineTo(-w / 2, h * .16); g.closePath(); }
    else for (let i = 0; i < 10; i++) { const r = i % 2 ? .42 : 1, q = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(q) * w / 2 * r, Math.sin(q) * h / 2 * r); } g.closePath();
    if (s.line) { g.lineWidth = s.line; g.strokeStyle = s.color; g.stroke(); } else { g.fillStyle = s.color; g.fill(); } boxes.set(c.id, { w: w * u / W, h: h * u / H }); return key;
  }
  const up = s => T.upper ? s.toUpperCase() : s, sz = T.size; g.font = `${T.ital ? 'italic ' : ''}${T.bold ? 800 : 500} ${sz}px "${T.font}", "Helvetica Neue", Arial, sans-serif`; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.textAlign = 'left';
  const maxW = T.wrap * W / u, sp = g.measureText(' ').width, lines = []; let wi = 0;
  for (const para of T.t.split('\n')) { let L = { w: 0, k: [] }; for (const w of para.split(/\s+/).filter(Boolean)) { const m = g.measureText(up(w)).width; if (L.k.length && L.w + sp + m > maxW) { lines.push(L); L = { w: 0, k: [] }; } const x = L.k.length ? L.w + sp : 0; L.k.push({ s: up(w), x, m, i: wi++ }); L.w = x + m; } lines.push(L); }
  const lh = sz * T.lh, bw = Math.max(1, ...lines.map(l => l.w)), y0 = -(lines.length - 1) * lh / 2; boxes.set(c.id, { w: (bw + sz * .4) * u / W, h: (lines.length * lh + sz * .2) * u / H });
  const lx = l => T.align === 'left' ? -bw / 2 : T.align === 'right' ? bw / 2 - l.w : -l.w / 2;
  let ch = 0; const show = k => { if (mode === 'word') return k.i < cut ? k.s : ''; if (mode === 'type') { const r = [...k.s].slice(0, Math.max(0, cut - ch)).join(''); ch += [...k.s].length + 1; return r; } return k.s; };
  if (T.ba > 0) { g.globalAlpha = T.ba; g.fillStyle = T.bg; lines.forEach((l, i) => { if (l.w && !(mode && l.k[0].i >= (mode === 'word' ? cut : words.length * vis))) { g.beginPath(); g.roundRect(lx(l) - sz * .32, y0 + i * lh - lh * .56, l.w + sz * .64, lh * 1.12, sz * .16); g.fill(); } }); g.globalAlpha = 1; }
  lines.forEach((l, i) => l.k.forEach(k => { k.v = show(k); k.X = lx(l) + k.x; k.Y = y0 + i * lh; }));
  const all = lines.flatMap(l => l.k).filter(k => k.v);
  if (T.shadow > 0) { g.shadowColor = `rgba(0,0,0,${T.shadow})`; g.shadowBlur = 14 * u * X.s; g.shadowOffsetY = 5 * u * X.s; }
  if (T.sw > 0) { g.lineWidth = T.sw * 2; g.strokeStyle = T.stroke; for (const k of all) g.strokeText(k.v, k.X, k.Y); g.shadowColor = 'transparent'; }
  for (const k of all) { g.fillStyle = T.hl && k.i === act ? T.hl : T.color; g.fillText(k.v, k.X, k.Y); } g.shadowColor = 'transparent';
  return key;
}
let fontTick = 0;
export async function loadFonts(p) { const s = new Set(p.tracks.flatMap(t => t.clips).filter(c => c.text).map(c => c.text.font)); await Promise.all([...s].flatMap(f => [500, 800].map(w => document.fonts.load(`${w} 40px "${f}"`).catch(() => { })))); fontTick++; }

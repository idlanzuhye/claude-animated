// Hand-lettered words that sit between the painted background and the characters.
// The words and their times come from build/<slug>/words.json (not in the repo: the lyrics are copyrighted); only the layout is here.
import type { Word } from "../lib/film";
import { clamp, easeOut, pop, prog } from "../lib/film";
import { C, drop, rnd, rr, seed, type G } from "./ink";
import type { Ctx } from "./scenes";

type Fx = "drip" | "shake" | "wind" | "swing" | "heavy" | "fire" | "gold" | "fade";
/** first word, last word, centre x, baseline y, size, effect */
type Row = [number, number, number, number, number, Fx?];
/** per scene: when the words leave (seconds), then the rows */
const LAYOUT: Record<number, [number, Row[]]> = {
  0: [9e9, [[0, 0, 540, 700, 160, "drip"], [1, 1, 850, 880, 150]]],
  1: [9e9, [[2, 2, 540, 235, 130], [3, 3, 540, 410, 165], [4, 4, 540, 585, 165]]],
  2: [9e9, [[5, 6, 540, 215, 180], [7, 7, 540, 395, 170, "shake"]]],
  3: [15.3, [[7, 7, 540, 260, 170, "shake"]]],
  4: [9e9, [[8, 8, 540, 250, 220, "wind"], [9, 9, 540, 385, 115, "wind"], [10, 10, 540, 570, 185, "wind"]]],
  5: [9e9, [[11, 12, 540, 672, 112], [13, 13, 540, 822, 165, "swing"]]],
  6: [9e9, [[14, 15, 540, 220, 145], [16, 17, 540, 385, 150], [18, 18, 540, 610, 230, "heavy"]]],
  8: [9e9, [[19, 19, 540, 215, 180], [20, 20, 585, 415, 185, "fire"], [21, 22, 370, 600, 112], [23, 23, 370, 765, 122]]],
  9: [9e9, [[24, 24, 540, 235, 150], [25, 26, 540, 370, 120], [27, 27, 540, 560, 210, "gold"]]],
  10: [9e9, [[28, 28, 540, 180, 110], [29, 29, 540, 350, 200, "gold"]]],
  11: [9e9, [[30, 31, 540, 230, 150], [32, 33, 540, 420, 175], [34, 34, 540, 600, 160, "fade"]]],
  12: [55.4, [[34, 34, 540, 320, 160, "fade"], [35, 35, 540, 580, 250, "drip"]]],
};
const font = (s: number) => `400 ${s}px 'Permanent Marker'`;

export const lyrics = (g: G, scene: number, words: Word[], c: Ctx) => {
  const [out, rows] = LAYOUT[scene] ?? [0, []];
  const gone = 1 - prog(c.t, out - 0.4, out);
  if (gone <= 0) return;
  for (const [a, b, cx, y, size0, fx] of rows) {
    const list = words.slice(a, b + 1);
    if (!list.length || c.t < list[0].s - 0.1) continue;
    const text = list.map((w) => w.w.toUpperCase()).join(" ");
    g.font = font(100);
    const track = 0.02, w100 = [...text].reduce((n, ch) => n + g.measureText(ch).width + 100 * track, 0), size = Math.min(size0, (cx === 540 ? 990 : 720) / w100 * 100);
    g.save(); g.font = font(size); g.textAlign = "center"; g.lineJoin = "round";
    g.translate(cx, y); g.rotate(-0.025 + c.sway * 0.008);
    let x = (-w100 * size) / 200, wi = 0, li = 0;
    for (const ch of text) {
      const cw = g.measureText(ch).width + size * track, mid = x + cw / 2; x += cw;
      if (ch === " ") { wi++; li = 0; continue; }
      const w = list[wi], n = w.w.length, i = li++, at = w.s - 0.08 + Math.min(0.045, (w.e - w.s) * 0.5 / n) * i, q = c.t - at;
      if (q <= 0) continue;
      const k = pop(c.t, at, 1.9, 9), live = c.t < w.e + 0.15;
      let dx = 0, dy = -(1 - k) * size * 0.25, rot = (1 - k) * 0.35 * (i % 2 ? 1 : -1), sc = 1.45 - 0.45 * k, al = clamp(q * 9), col: string = C.white;
      if (fx === "drip") col = "#D8362F";
      if (fx === "shake") { const m = 5 + c.hit * 9; dx += Math.sin(c.t * 47 + i * 2.1) * m * 0.6; dy += Math.cos(c.t * 53 + i * 1.7) * m * 0.5; col = "#F0C9A8"; }
      if (fx === "wind") { rot += 0.05 * Math.sin(c.t * 5 + i * 0.8); dy += Math.sin(c.t * 4 + i * 0.7) * 9; dx += (1 - easeOut(clamp(q * 2.2))) * 380; sc = 1; }
      if (fx === "swing") { rot += Math.sin(c.t * 3.2 + i * 0.9) * 0.13; dy += Math.sin(c.t * 6.4 + i * 0.7) * 13; col = "#E2483F"; }
      if (fx === "heavy") { const f = clamp(q / 0.24); dy = -(1 - f * f) * 520 + (f >= 1 ? Math.exp(-(q - 0.24) * 9) * Math.sin(q * 40) * 14 : 0); sc = 1; rot = i % 2 ? 0.025 : -0.03; }
      if (fx === "fire") { dy += Math.sin(c.t * 12 + i * 2) * 5; col = ["#F9C846", "#F2A93B", "#F6B63F", "#EE8F2E"][(c.boil + i) % 4]; }
      if (fx === "gold") { col = "#F2C230"; dy -= Math.max(0, Math.sin(c.t * 6.4 - i * 0.75)) * 12; }
      if (fx === "fade") { const d = scene === 12 ? clamp((c.t - w.e - 0.4 - i * 0.16) / 1.2) : 0; al *= 1 - d; dx += d * 60; dy -= d * 50; }
      if (live && !fx) col = "#F0C04A";
      seed(i * 13 + a * 5 + c.boil); dx += rr(-1.3, 1.3); dy += rr(-1.3, 1.3);
      g.save(); g.globalAlpha = al * gone; g.translate(mid + dx, dy); g.rotate(rot); g.scale(sc, sc);
      if (fx === "fire") { g.shadowColor = "#E2571E"; g.shadowBlur = 45; }
      g.lineWidth = size * 0.17; g.strokeStyle = C.ink; g.strokeText(ch, 0, 0); g.shadowBlur = 0; g.fillStyle = col; g.fillText(ch, 0, 0); g.restore();
      if (fx === "drip" && q > 0.5 && i % 3 !== 1) { seed(i * 7 + a); const p = (q * rr(0.5, 0.8) + rnd()) % 1; g.save(); g.globalAlpha = (1 - p) * gone; drop(g, mid, 14 + p * p * 190, 9); g.restore(); }
    }
    g.restore();
  }
};

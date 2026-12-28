// Backgrounds and props, all drawn in code. First half shared with the "Lukaku Berdarah" film.
import { lerp } from "../lib/film";
import { C, curve, hatch, obj, oval, path, pen, poly, rect, rnd, rr, seed, solid, wash, type G, type P } from "./ink";

export const W = 1080, H = 1920;
export const all = rect(-160, -260, W + 320, H + 520);
export const sky = (g: G, top: string, bot: string, a = 0.75, y1 = H) => {
  g.save(); g.globalCompositeOperation = "multiply"; const q = g.createLinearGradient(0, -200, 0, y1); q.addColorStop(0, top); q.addColorStop(1, bot);
  g.globalAlpha = a; g.fillStyle = q; g.fillRect(-160, -260, W + 320, y1 + 260);
  for (let i = 0; i < 34; i++) { g.globalAlpha = rr(0.03, 0.09); g.fillStyle = rnd() > 0.5 ? top : bot; path(g, curve(oval(rr(-100, W + 100), rr(-200, y1), rr(90, 330), rr(40, 130), 9).map(([x, y]) => [x + rr(-30, 30), y + rr(-24, 24)]), true)); g.fill(); }
  g.restore();
};
export const glow = (g: G, x: number, y: number, r: number, col: string, a: number) => { g.save(); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(0.5, col + "66"); q.addColorStop(1, col + "00"); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
export const shadow = (g: G, x: number, y: number, r: number) => { g.save(); g.globalAlpha = 0.28; g.fillStyle = C.ink; path(g, oval(x, y, r, r * 0.17)); g.fill(); g.restore(); };
export const palm = (g: G, x: number, y: number, h: number, lean: number) => {
  const top: P = [x + lean, y - h]; const w = h * 0.026;
  obj(g, [...curve([[x - w, y], [x + lean * 0.25 - w, y - h * 0.5], [top[0] - w * 0.6, top[1]]]), ...curve([[top[0] + w * 0.6, top[1]], [x + lean * 0.25 + w, y - h * 0.5], [x + w * 1.5, y]])], C.wood, 4);
  for (let i = 1; i < 12; i++) { const k = i / 12, px = x + lean * k * k, py = y - h * k; pen(g, curve([[px - w * 0.7, py], [px + w * 0.7, py + 5]]), 2); }
  for (let i = 0; i < 9; i++) { const a = -3.5 + i * 0.49, L = h * rr(0.3, 0.38), e: P = [top[0] + Math.cos(a) * L, top[1] + Math.sin(a) * L * 0.6 + L * 0.42], m: P = [top[0] + Math.cos(a) * L * 0.6, top[1] + Math.sin(a) * L * 0.62]; const c = curve([top, m, e]);
    wash(g, [...c, ...curve([e, [m[0], m[1] + L * 0.2], top])], "#5F7357", 0.8); pen(g, c, 3.5); for (let j = 2; j < c.length; j++) pen(g, [c[j], [c[j][0] + rr(-12, 5), c[j][1] + L * 0.2]], 2); }
  for (const d of [-1, 1]) obj(g, oval(top[0] + d * 13, top[1] + 18, 14, 16), "#7b6a3a", 3);
};
export const bush = (g: G, x: number, y: number, w: number, h: number, col = "#5F7357") => { const p: P[] = [[x, y]]; for (let i = 0; i <= 8; i++) p.push([x + (w * i) / 8, y - h * (0.45 + 0.55 * Math.sin((i / 8) * 3.14)) * rr(0.75, 1.1)]); p.push([x + w, y]); const c = curve(p, true); obj(g, c, col, 3.5, 0.85); hatch(g, c, 20, 0.25); };
export const planks = (g: G, x: number, y: number, w: number, h: number, n: number, col: string) => { obj(g, rect(x, y, w, h), col, 5); for (let i = 1; i < n; i++) pen(g, curve([[x, y + (h * i) / n], [x + w, y + (h * i) / n + rr(-3, 3)]], false, 40), 2.6); for (let i = 0; i < n * 2.2; i++) { const a = x + rr(0, w * 0.8), b = y + rr(0, h); pen(g, curve([[a, b], [a + rr(20, 70), b + rr(-2, 2)]]), 1.5, "#5a4028"); } };
export const rain = (g: G, t: number, a: number, col = "#5B6B80") => { g.save(); g.strokeStyle = col; g.lineCap = "round"; for (let i = 0; i < 130; i++) { seed(i + 900); const sp = rr(1500, 2300), x0 = rr(-100, 1300), y = ((rnd() * 2300 + t * sp) % 2300) - 200, L = rr(35, 85); g.globalAlpha = a * rr(0.35, 0.95); g.lineWidth = rr(2, 4.5); g.beginPath(); g.moveTo(x0 - y * 0.12, y); g.lineTo(x0 - (y + L) * 0.12, y + L); g.stroke(); } g.restore(); };
export const leaves = (g: G, t: number, n: number, sp: number, col = "#8a6a3c", y0 = 0, y1 = H) => { for (let i = 0; i < n; i++) { seed(i + 50); const p = rr(0.6, 1.3), x = ((rnd() * 1500 + t * sp * p) % 1500) - 200, y = lerp(y0, y1, rnd()) + Math.sin(t * 2 * p + i) * 50, a = t * 3 * p + i, r = rr(10, 20); solid(g, curve([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x - Math.sin(a) * r * 0.4, y + Math.cos(a) * r * 0.4], [x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.sin(a) * r * 0.4, y - Math.cos(a) * r * 0.4]], true, 8), col, 3); } };

// ---- kampung house, first and last scene ----
export const houseFar = (lit: boolean) => (g: G) => {
  sky(g, "#2C3A52", lit ? "#8D8B86" : "#5C6572", 0.92, 1500);
  if (lit) { glow(g, 850, 210, 330, "#F6E7B4", 0.75); g.fillStyle = "#F8EFCF"; path(g, oval(850, 210, 74)); g.fill(); pen(g, oval(850, 210, 74), 3.5, C.ink, true); for (let i = 0; i < 40; i++) { g.fillStyle = "#F8EFCF"; path(g, oval(rr(-100, 1180), rr(-200, 700), rr(1.5, 4))); g.fill(); } }
  for (let i = 0; i < 6; i++) wash(g, curve(oval(rr(0, W), rr(60, 460), rr(160, 330), rr(26, 60), 10), true), "#39465c", 0.4);
  bush(g, -170, 1330, 520, 330, "#4a5b4c"); bush(g, 720, 1330, 540, 370, "#4a5b4c"); palm(g, 60, 1380, 1050, 90); palm(g, 1010, 1380, 860, -60);
};
export const house = (lit: boolean) => (g: G) => {
  obj(g, rect(-160, 1310, W + 320, 900), "#7d7a5a", 0, 0.95); pen(g, curve([[-160, 1312], [400, 1318], [1240, 1308]]), 4);
  for (const x of [150, 330, 750, 930]) planks(g, x - 20, 1100, 40, 270, 1, "#5a4028");
  g.save(); g.globalAlpha = 0.5; g.fillStyle = C.ink; g.fillRect(172, 1118, 740, 190); g.restore();
  planks(g, 90, 640, 900, 470, 12, "#9A7048");
  const roof = poly([[540, 250], [1090, 670], [-10, 670]]); obj(g, roof, "#6b5238", 7, 1); for (let r = 0; r < 9; r++) { const y = 330 + r * 38, hw = ((y - 250) / 420) * 540; for (let x = 540 - hw; x < 540 + hw - 20; x += 30) pen(g, curve([[x, y], [x + 13, y + 24]]), 2.4); }
  hatch(g, rect(90, 672, 900, 60), 11, 0.55); 
  // door and shutters
  obj(g, rect(420, 740, 240, 368), lit ? C.gold : "#2b2a2c", 6, lit ? 0.9 : 1); if (lit) glow(g, 540, 930, 260, "#FFE9A8", 0.8);
  for (const x of [170, 750]) { obj(g, rect(x, 780, 160, 170), lit ? "#E0B65A" : "#2b2a2c", 5); planks(g, x - 46, 775, 44, 180, 5, "#6E7C5E"); planks(g, x + 162, 775, 44, 180, 5, "#6E7C5E"); pen(g, curve([[x + 80, 780], [x + 80, 950]]), 4); for (let i = 0; i < 6; i++) pen(g, curve([[x + 14 + i * 27, 890], [x + 14 + i * 27, 950]]), 3); pen(g, curve([[x, 890], [x + 160, 890]]), 4); }
  // steps
  for (let i = 0; i < 6; i++) { const y = 1108 + i * 66, w = 340 + i * 26; planks(g, 540 - w / 2, y + 22, w, 46, 1, "#5a4028"); planks(g, 540 - w / 2 - 12, y, w + 24, 26, 1, "#B98B5C"); }
  // jar, slippers
  obj(g, curve([[790, 1500], [775, 1440], [800, 1392], [880, 1392], [905, 1440], [890, 1500]], true), "#9b5b3c", 5); pen(g, oval(840, 1392, 42, 11), 4, C.ink, true);
  for (let i = 0; i < 60; i++) { const x = rr(-140, 1220), y = rr(1340, 1980); if (x > 300 && x < 790 && y < 1540) continue; pen(g, curve([[x, y], [x + rr(-10, 10), y - rr(14, 34)]]), 2.4, "#3c4030"); }
};
export const curtain = (g: G, x: number, w: number, h: number, col: string) => { obj(g, rect(x, -260, w, h + 260), col, 6, 1); for (let i = 1; i < w / 46; i++) { const a = x + i * 46 + rr(-6, 6); pen(g, curve([[a, -250], [a + rr(-8, 8), h * 0.5], [a + rr(-6, 6), h]]), rr(3, 6)); wash(g, rect(a, -260, 18, h + 260), "#2a1010", 0.35); } };


export const FONT_INK = "'Permanent Marker'";
/** Brush lettering with an ink outline; k = 0..1 entrance */
export const brush = (g: G, s: string, x: number, y: number, size: number, col: string = C.white, k = 1, rot = 0, edge = 0.16) => {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(1.3 - 0.3 * k, 1.3 - 0.3 * k); g.globalAlpha = Math.min(1, k * 2); g.font = `${size}px ${FONT_INK}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (edge) { g.lineWidth = size * edge; g.strokeStyle = C.ink; g.strokeText(s, 0, 0); } g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
};
/** The oil lamp that stands for his hope. Origin = the ring it hangs from. */
export const lamp = (g: G, x: number, y: number, s: number, t: number, lit = 1) => {
  const f = 1 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 21);
  if (lit > 0) glow(g, x, y + 78 * s, 330 * s * f, "#FFD77A", 0.85 * lit);
  g.save(); g.translate(x, y); g.scale(s, s);
  pen(g, curve([[-30, 44], [-26, 10], [0, 0], [26, 10], [30, 44]]), 5); solid(g, poly([[-20, 28], [20, 28], [34, 48], [-34, 48]], 14), "#8A6240", 5);
  solid(g, curve([[-27, 50], [27, 50], [36, 84], [27, 120], [-27, 120], [-36, 84]], true, 10), lit > 0 ? "#FBE7AE" : "#8f9391", 5);
  if (lit > 0) { solid(g, curve([[0, 62 - 6 * f], [13, 88], [9, 108], [-9, 108], [-13, 88]], true, 7), "#E58A2B", 0); solid(g, curve([[0, 80], [6, 95], [0, 107], [-6, 95]], true, 5), "#FFF3C4", 0); }
  solid(g, poly([[-34, 120], [34, 120], [42, 144], [-42, 144]], 14), "#8A6240", 5); g.restore();
};
export const cloudBubble = (g: G, x: number, y: number, w: number, h: number, col = "#FBF4DF") => { const p: P[] = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832, k = i % 2 ? 1.07 : 0.95; p.push([x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]); } solid(g, curve(p, true, 12), col, 7); };
/** Window with night outside */
export const windowNight = (g: G, x: number, y: number, w: number, h: number, moon = true) => {
  obj(g, rect(x - 22, y - 22, w + 44, h + 44), C.wood, 6, 1); g.fillStyle = "#26344B"; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < 26; i++) { g.fillStyle = "#F8EFCF"; path(g, oval(x + rnd() * w, y + rnd() * h, rr(1.5, 3.5))); g.fill(); } if (moon) { glow(g, x + w * 0.68, y + h * 0.3, w * 0.6, "#F6E7B4", 0.7); g.fillStyle = "#F8EFCF"; path(g, oval(x + w * 0.68, y + h * 0.3, w * 0.14)); g.fill(); } g.restore();
  pen(g, curve([[x + w / 2, y], [x + w / 2, y + h]]), 9); pen(g, curve([[x, y + h / 2], [x + w, y + h / 2]]), 9); pen(g, rect(x, y, w, h), 5, C.ink, true); planks(g, x - 40, y + h + 22, w + 80, 26, 1, "#B98B5C");
};
export const room = (wall: string, floor = "#5f4129", y0 = 1240) => (g: G) => { obj(g, all, wall, 0, 0.95); for (let i = 0; i < 12; i++) pen(g, curve([[-150 + i * 118, -250], [-150 + i * 118 + rr(-4, 4), y0]], false, 60), 2.2); obj(g, rect(-160, y0, W + 320, 1000), floor, 6, 1); for (let i = 0; i < 9; i++) pen(g, curve([[-160, y0 + 44 + i * i * 8 + i * 22], [1240, y0 + 44 + i * i * 8 + i * 22]], false, 60), 2.6); obj(g, rect(-160, y0 - 34, W + 320, 34), "#4A2F1C", 4, 1); };
export const field = (g: G, y: number, col: string, n = 80) => { obj(g, rect(-160, y, W + 320, 2200 - y), col, 5, 0.95); for (let i = 0; i < n; i++) { const x = rr(-140, 1220), q = rr(y + 30, 1960); pen(g, curve([[x, q], [x + rr(-8, 8), q - rr(16, 38)]]), 2.4, "#3c4030"); } };
export const road = (g: G, y: number, col = "#C9B083", half = 60) => { obj(g, poly([[540 - half, y], [540 + half, y], [1080, 2180], [0, 2180]]), col, 6, 0.8); };
export const clouds = (g: G, n: number, y0: number, y1: number, col: string, a = 0.4) => { for (let i = 0; i < n; i++) wash(g, curve(oval(rr(0, W), rr(y0, y1), rr(130, 330), rr(18, 44), 10), true), col, a); };
export const bird = (g: G, x: number, y: number, s: number, f: number, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); const w = Math.sin(f) * 70;
  solid(g, curve([[-8, -6], [-40, -w * 0.7], [-84, -w - 10], [-46, 4]], true, 10), "#E8DDC4", 5);
  solid(g, curve([[-70, 12], [-30, -12], [20, -20], [52, -8], [30, 16], [-20, 22]], true, 10), C.white, 5); solid(g, poly([[50, -12], [74, -4], [50, 2]], 9), C.gold, 3); solid(g, oval(36, -8, 4, 5, 7), C.ink, 0);
  solid(g, curve([[14, -8], [-6, -w * 0.8], [-34, -w * 1.2 - 14], [-26, 2]], true, 10), C.white, 5); g.restore();
};

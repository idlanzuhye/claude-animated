import { clamp, easeInOut, easeOut, lerp, pop, prog } from "../lib/film";
import { C, curve, drop, hatch, heart, heartPts, obj, oval, path, pen, person, poly, rect, rnd, rr, seed, solid, wash, type G, type P } from "./ink";

/** t = seconds in film, u = seconds in scene, sway = -1..1 on the beat, hit = 1 on the beat then decays, v = singing 0..1, boil = redraw index */
export type Ctx = { t: number; u: number; sway: number; hit: number; v: number; boil: number };
export type Scene = { at: number; cut?: "bleed" | "cut"; tint?: string; cam: (c: Ctx) => [number, number, number]; bg: [number, (g: G) => void][]; act: (g: G, c: Ctx) => void; front?: (g: G, c: Ctx) => void };
const W = 1080, H = 1920;
const all = rect(-160, -260, W + 320, H + 520);
const sky = (g: G, top: string, bot: string, a = 0.75, y1 = H) => {
  g.save(); g.globalCompositeOperation = "multiply"; const q = g.createLinearGradient(0, -200, 0, y1); q.addColorStop(0, top); q.addColorStop(1, bot);
  g.globalAlpha = a; g.fillStyle = q; g.fillRect(-160, -260, W + 320, y1 + 260);
  for (let i = 0; i < 34; i++) { g.globalAlpha = rr(0.03, 0.09); g.fillStyle = rnd() > 0.5 ? top : bot; path(g, curve(oval(rr(-100, W + 100), rr(-200, y1), rr(90, 330), rr(40, 130), 9).map(([x, y]) => [x + rr(-30, 30), y + rr(-24, 24)]), true)); g.fill(); }
  g.restore();
};
const glow = (g: G, x: number, y: number, r: number, col: string, a: number) => { g.save(); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(0.5, col + "66"); q.addColorStop(1, col + "00"); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
const shadow = (g: G, x: number, y: number, r: number) => { g.save(); g.globalAlpha = 0.28; g.fillStyle = C.ink; path(g, oval(x, y, r, r * 0.17)); g.fill(); g.restore(); };
const palm = (g: G, x: number, y: number, h: number, lean: number) => {
  const top: P = [x + lean, y - h]; const w = h * 0.026;
  obj(g, [...curve([[x - w, y], [x + lean * 0.25 - w, y - h * 0.5], [top[0] - w * 0.6, top[1]]]), ...curve([[top[0] + w * 0.6, top[1]], [x + lean * 0.25 + w, y - h * 0.5], [x + w * 1.5, y]])], C.wood, 4);
  for (let i = 1; i < 12; i++) { const k = i / 12, px = x + lean * k * k, py = y - h * k; pen(g, curve([[px - w * 0.7, py], [px + w * 0.7, py + 5]]), 2); }
  for (let i = 0; i < 9; i++) { const a = -3.5 + i * 0.49, L = h * rr(0.3, 0.38), e: P = [top[0] + Math.cos(a) * L, top[1] + Math.sin(a) * L * 0.6 + L * 0.42], m: P = [top[0] + Math.cos(a) * L * 0.6, top[1] + Math.sin(a) * L * 0.62]; const c = curve([top, m, e]);
    wash(g, [...c, ...curve([e, [m[0], m[1] + L * 0.2], top])], "#5F7357", 0.8); pen(g, c, 3.5); for (let j = 2; j < c.length; j++) pen(g, [c[j], [c[j][0] + rr(-12, 5), c[j][1] + L * 0.2]], 2); }
  for (const d of [-1, 1]) obj(g, oval(top[0] + d * 13, top[1] + 18, 14, 16), "#7b6a3a", 3);
};
const bush = (g: G, x: number, y: number, w: number, h: number, col = "#5F7357") => { const p: P[] = [[x, y]]; for (let i = 0; i <= 8; i++) p.push([x + (w * i) / 8, y - h * (0.45 + 0.55 * Math.sin((i / 8) * 3.14)) * rr(0.75, 1.1)]); p.push([x + w, y]); const c = curve(p, true); obj(g, c, col, 3.5, 0.85); hatch(g, c, 20, 0.25); };
const planks = (g: G, x: number, y: number, w: number, h: number, n: number, col: string) => { obj(g, rect(x, y, w, h), col, 5); for (let i = 1; i < n; i++) pen(g, curve([[x, y + (h * i) / n], [x + w, y + (h * i) / n + rr(-3, 3)]], false, 40), 2.6); for (let i = 0; i < n * 2.2; i++) { const a = x + rr(0, w * 0.8), b = y + rr(0, h); pen(g, curve([[a, b], [a + rr(20, 70), b + rr(-2, 2)]]), 1.5, "#5a4028"); } };
const rain = (g: G, t: number, a: number, col = "#5B6B80") => { g.save(); g.strokeStyle = col; g.lineCap = "round"; for (let i = 0; i < 130; i++) { seed(i + 900); const sp = rr(1500, 2300), x0 = rr(-100, 1300), y = ((rnd() * 2300 + t * sp) % 2300) - 200, L = rr(35, 85); g.globalAlpha = a * rr(0.35, 0.95); g.lineWidth = rr(2, 4.5); g.beginPath(); g.moveTo(x0 - y * 0.12, y); g.lineTo(x0 - (y + L) * 0.12, y + L); g.stroke(); } g.restore(); };
const leaves = (g: G, t: number, n: number, sp: number, col = "#8a6a3c", y0 = 0, y1 = H) => { for (let i = 0; i < n; i++) { seed(i + 50); const p = rr(0.6, 1.3), x = ((rnd() * 1500 + t * sp * p) % 1500) - 200, y = lerp(y0, y1, rnd()) + Math.sin(t * 2 * p + i) * 50, a = t * 3 * p + i, r = rr(10, 20); solid(g, curve([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x - Math.sin(a) * r * 0.4, y + Math.cos(a) * r * 0.4], [x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.sin(a) * r * 0.4, y - Math.cos(a) * r * 0.4]], true, 8), col, 3); } };

// ---- kampung house, first and last scene ----
const houseFar = (lit: boolean) => (g: G) => {
  sky(g, "#2C3A52", lit ? "#8D8B86" : "#5C6572", 0.92, 1500);
  if (lit) { glow(g, 850, 210, 330, "#F6E7B4", 0.75); g.fillStyle = "#F8EFCF"; path(g, oval(850, 210, 74)); g.fill(); pen(g, oval(850, 210, 74), 3.5, C.ink, true); for (let i = 0; i < 40; i++) { g.fillStyle = "#F8EFCF"; path(g, oval(rr(-100, 1180), rr(-200, 700), rr(1.5, 4))); g.fill(); } }
  for (let i = 0; i < 6; i++) wash(g, curve(oval(rr(0, W), rr(60, 460), rr(160, 330), rr(26, 60), 10), true), "#39465c", 0.4);
  bush(g, -170, 1330, 520, 330, "#4a5b4c"); bush(g, 720, 1330, 540, 370, "#4a5b4c"); palm(g, 60, 1380, 1050, 90); palm(g, 1010, 1380, 860, -60);
};
const house = (lit: boolean) => (g: G) => {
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
const sitter = (g: G, c: Ctx, extra: object = {}) => {
  shadow(g, 540, 1408, 120);
  person(g, { x: 540, y: 1240, s: 1.12, tilt: c.sway * 0.06, rot: c.sway * 0.02, fL: [-52, 140], fR: [52, 140], kL: 1, kR: -1, leg: 78, hL: [90, -84], hR: [146, -80], eL: 1, eR: -1, look: [0.45, 0.5], open: c.v * 0.9, tear: c.u * 0.45, ...extra });
};

const curtain = (g: G, x: number, w: number, h: number, col: string) => { obj(g, rect(x, -260, w, h + 260), col, 6, 1); for (let i = 1; i < w / 46; i++) { const a = x + i * 46 + rr(-6, 6); pen(g, curve([[a, -250], [a + rr(-8, 8), h * 0.5], [a + rr(-6, 6), h]]), rr(3, 6)); wash(g, rect(a, -260, 18, h + 260), "#2a1010", 0.35); } };

export const SCENES: Scene[] = [
  // 1. Steps at night, the wounded heart in his hands
  { at: 0, cam: ({ u }) => [0, lerp(-40, 60, easeInOut(prog(u, 0, 4.7))), lerp(1, 1.34, easeInOut(prog(u, 0, 4.7)))], bg: [[0.5, houseFar(true)], [1, house(true)]],
    act: (g, c) => {
      sitter(g, c); const b = 34 + c.hit * 5; heart(g, 672, 1158, b, 1);
      const d = (c.u % 0.98) / 0.98; if (d > 0.15) drop(g, 690, lerp(1205, 1408, ((d - 0.15) / 0.85) ** 2), 8);
      solid(g, curve(oval(690, 1414, 16 + c.u * 7, 5 + c.u * 1.6, 12), true), C.blood, 3);
      for (let i = 0; i < 14; i++) { seed(i + 20); const x = rr(40, 1040) + Math.sin(c.t * 0.8 + i) * 40, y = rr(700, 1650) + Math.cos(c.t * 0.6 + i * 2) * 40; glow(g, x, y, 26, "#FFE07A", 0.5 + 0.5 * Math.sin(c.t * 3 + i * 1.7)); }
    } },

  // 2. The family that does not want him
  { at: 4.75, cut: "bleed", cam: ({ u }) => [lerp(0, -10, prog(u, 0, 5)), lerp(-60, 30, easeInOut(prog(u, 0, 5))), lerp(1.16, 1.0, easeOut(prog(u, 0, 4.5)))],
    bg: [[0.8, (g) => {
      obj(g, all, "#B9855A", 0, 0.55); for (let i = 0; i < 15; i++) { wash(g, rect(-150 + i * 96, -250, 42, 1500), "#9C5A40", 0.4); }
      obj(g, rect(-160, 1195, W + 320, 900), "#6b4327", 5, 1); for (let i = 0; i < 9; i++) pen(g, curve([[-160, 1240 + i * i * 9 + i * 20], [1240, 1240 + i * i * 9 + i * 20]], false, 60), 2.6); obj(g, rect(-160, 1160, W + 320, 38), "#4A2F1C", 4, 1);
      for (const x of [-60, 850]) { obj(g, rect(x, 300, 290, 640), "#8fa0ad", 6, 0.7); for (const k of [97, 193]) pen(g, curve([[x + k, 300], [x + k, 940]]), 6); for (const k of [510, 720]) pen(g, curve([[x, k], [x + 290, k]]), 6); obj(g, curve([[x - 30, 250], [x + 110, 270], [x + 70, 620], [x - 20, 960], [x - 40, 960]], true), C.red, 5, 1); obj(g, curve([[x + 320, 250], [x + 180, 270], [x + 220, 620], [x + 310, 960], [x + 330, 960]], true), C.red, 5, 1); obj(g, rect(x - 60, 225, 410, 40), C.gold, 5, 0.9); }
      // framed ancestor portrait
      obj(g, rect(400, 330, 280, 330), C.gold, 7, 1); obj(g, rect(430, 360, 220, 270), "#8d8a72", 5, 0.8); solid(g, curve(oval(540, 470, 46, 50, 12), true), "#EDE3CB", 5); solid(g, poly([[498, 440], [506, 398], [574, 398], [582, 440]]), "#211D22", 4); solid(g, curve([[455, 628], [470, 560], [540, 530], [610, 560], [625, 628]], true), "#34445E", 5); pen(g, curve([[518, 492], [540, 484], [562, 492]]), 4);
      // chandelier
      pen(g, curve([[540, -250], [540, 60]]), 7); obj(g, curve([[380, 90], [540, 60], [700, 90], [640, 160], [540, 185], [440, 160]], true), C.gold, 5, 1); for (let i = 0; i < 7; i++) { const x = 390 + i * 50; obj(g, rect(x - 7, 48, 14, 42), "#f3e6c6", 3); glow(g, x, 40, 60, "#FFE9A8", 0.9); pen(g, curve([[x, 120], [x, 200 - Math.abs(i - 3) * 14]]), 2.5); }
    }], [1, (g) => {
      obj(g, curve(oval(540, 1470, 620, 170, 26), true), C.red, 6, 0.9); pen(g, oval(540, 1470, 560, 140, 40), 4, C.gold, true); pen(g, oval(540, 1470, 500, 115, 40), 3, C.gold, true);
      // sofa
      obj(g, curve([[150, 1130], [160, 860], [300, 790], [540, 740], [780, 790], [920, 860], [930, 1130]], true), "#7C2F2B", 7, 1); pen(g, curve([[185, 1100], [195, 880], [320, 822], [540, 776], [760, 822], [885, 880], [895, 1100]]), 7, C.gold);
      seed(5); for (let i = 0; i < 14; i++) pen(g, oval(rr(260, 820), rr(850, 1040), 6), 3, C.gold, true);
      obj(g, rect(190, 1080, 700, 130), "#8f3a34", 6, 1); for (const x of [120, 850]) obj(g, curve([[x, 1300], [x - 8, 1040], [x + 55, 990], [x + 118, 1040], [x + 110, 1300]], true), "#7C2F2B", 6, 1); obj(g, rect(190, 1200, 700, 70), "#6a2824", 6, 1); for (const x of [170, 910]) obj(g, rect(x - 18, 1296, 36, 44), C.gold, 5);
    }]],
    act: (g, c) => {
      person(g, { kind: "girl", x: 890, y: 960 + 20, s: 1.02, tilt: 0.16 + c.sway * 0.03, look: [-0.4, 0.8], hL: [-14, -60], hR: [16, -60], tear: c.u * 0.5, fL: [-24, 300], fR: [24, 300] });
      const no = Math.sin(c.u * 6.4), stern = clamp((c.u - 0.8) * 2);
      person(g, { kind: "mum", x: 650, y: 1090, s: 1.12, tilt: -0.05 + 0.04 * Math.sin(c.u * 3), look: [-0.8 + 0.2 * no, -0.2], brow: "angry", mouth: "sad", hL: [-26, -40], hR: [30, -46], fL: [-34, 170], fR: [34, 170], open: 0 });
      person(g, { kind: "dad", x: 400, y: 1090, s: 1.16, tilt: 0.07 * no * stern, look: [0.25 * no * stern, 0.5], brow: "angry", hL: [-60, -18], hR: [lerp(60, 118, stern), lerp(-20, -178 + no * 5, stern)], eR: -1, fL: [-50, 168], fR: [50, 168], leg: 86, open: stern * (0.35 + 0.35 * Math.sin(c.u * 11)) });
    },
    front: (g, c) => {
      const s = clamp((c.u - 1.2) / 1.2), x = 560, y = 1590 + s * 26;
      shadow(g, x, 1850, 170); person(g, { x, y, s: 1.55, back: true, tilt: s * 0.13 + c.sway * 0.03, rot: 0.01, hL: [-74, 0 + s * 14], hR: [96, lerp(-96, -4, easeInOut(s))], eR: -1 });
      // flowers sink with his hand
      const hx = x + 96 * 1.55, hy = y + lerp(-96, -4, easeInOut(s)) * 1.55; g.save(); g.translate(hx, hy); g.rotate(lerp(0.15, 2.2, easeInOut(s))); for (const a of [-0.35, 0, 0.35]) { const q: P = [Math.sin(a) * 118, -Math.cos(a) * 118]; pen(g, curve([[0, 26], q]), 6, "#4f6646"); solid(g, curve(oval(q[0], q[1], 27, 25, 8).map(([m, n], i) => [m + (i % 2 ? 6 : -4), n]), true, 8), a ? C.rose : C.red, 5); pen(g, curve([[q[0] - 9, q[1]], [q[0], q[1] - 8], [q[0] + 8, q[1] + 3], [q[0] - 3, q[1] + 8]], false, 6), 3); } solid(g, poly([[-26, -34], [26, -34], [9, 26], [-9, 26]], 14), "#F3E6C6", 4); g.restore();
      for (let i = 0; i < 7; i++) { const k = c.u - 2 - i * 0.33; if (k < 0) continue; const f = Math.min(1, k / 1.1); solid(g, oval(hx + 30 + Math.sin(k * 4 + i) * 26 * (1 - f * 0.4) + i * 14, lerp(hy + 60, 1840 + i * 9, f), 11, 7, 8), C.red, 3); }
    } },

  // 3. The sayings hit him like blades
  { at: 9.75, cut: "cut", cam: ({ u, hit }) => [hit * 5, 0, lerp(1.0, 1.13, prog(u, 0, 3.8)) + hit * 0.012],
    bg: [[0.5, (g) => { obj(g, all, "#7a3a34", 0, 0.85); for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283, b = a + rr(0.02, 0.07); wash(g, poly([[540 + Math.cos(a) * 300, 880 + Math.sin(a) * 300], [540 + Math.cos(a) * 1500, 880 + Math.sin(a) * 1500], [540 + Math.cos(b) * 1500, 880 + Math.sin(b) * 1500]], 200), "#2a1412", 0.75); } for (let i = 0; i < 90; i++) { const a = rr(0, 6.283), r = rr(420, 900); pen(g, curve([[540 + Math.cos(a) * r, 880 + Math.sin(a) * r], [540 + Math.cos(a) * (r + rr(60, 300)), 880 + Math.sin(a) * (r + rr(60, 300))]], false, 60), rr(2, 5)); } glow(g, 540, 850, 520, "#EFE5CC", 0.75); }]],
    act: (g, c) => {
      const flinch = c.hit * 0.05;
      person(g, { x: 540, y: 1560, s: 2.75, tilt: -flinch + c.sway * 0.03, brow: "angry", mouth: "sad", open: c.v, hL: [-104, 10], hR: [lerp(100, 14, easeOut(prog(c.u, 1.6, 2.3))), lerp(10, -96, easeOut(prog(c.u, 1.6, 2.3)))], eR: -1, fL: [-34, 180], fR: [34, 180], hairWind: 0.4 * Math.sin(c.t * 7) });
      // paper speech bubbles with pointed tails
      [[0.0, 150, 480, 0.5, 1], [0.7, 930, 620, 2.75, 1], [1.4, 170, 1010, -0.12, 1.1], [2.1, 920, 1120, 3.5, 1], [2.8, 560, 330, 1.57, 0.95]].forEach(([d, x, y, a, z], i) => {
        const k = c.u - d; if (k < 0) return; const e = easeOut(prog(k, 0, 0.28)), sh = k < 0.7 ? Math.sin(k * 60) * 7 * (1 - k / 0.7) : 0;
        g.save(); g.translate(x - Math.cos(a) * (1 - e) * 900 + sh, y - Math.sin(a) * (1 - e) * 900); g.scale(z, z);
        const tip: P = [Math.cos(a) * 262, Math.sin(a) * 235], n: P = [-Math.sin(a) * 40, Math.cos(a) * 40], m: P = [Math.cos(a) * 70, Math.sin(a) * 40];
        solid(g, poly([[m[0] + n[0], m[1] + n[1]], tip, [m[0] - n[0], m[1] - n[1]]]), "#F8F0DA", 7); solid(g, curve(oval(0, 0, 158, 98, 16), true), "#F8F0DA", 7); g.fillStyle = "#F8F0DA"; path(g, poly([[m[0] + n[0] * 0.86, m[1] + n[1] * 0.86], [m[0] + Math.cos(a) * 40, m[1] + Math.sin(a) * 40], [m[0] - n[0] * 0.86, m[1] - n[1] * 0.86]])); g.fill();
        seed(i + 3); for (const r of [-36, 0, 36]) { const q: P[] = []; const w = r ? 78 : 112; for (let b = -w; b <= w; b += 13) q.push([b, r + rr(-11, 11)]); pen(g, curve(q, false, 9), 5); }
        solid(g, oval(tip[0], tip[1], 15, 13), C.blood, 3); if (k > 0.4) drop(g, tip[0], tip[1] + 20 + ((k * 170) % 210), 9); g.restore();
      });
    } },

  // 4. The gate shuts behind him
  { at: 13.6, cut: "cut", cam: ({ u }) => [0, lerp(-70, 40, prog(u, 0, 3.2)), lerp(1.0, 1.12, easeInOut(prog(u, 0, 3.2)))],
    bg: [[0.5, (g) => {
      sky(g, "#B07A58", "#E3C28F", 0.8, 1300); glow(g, 540, 420, 520, "#F6D27C", 0.7);
      obj(g, rect(170, 520, 740, 640), "#E8D7B0", 6, 0.6); obj(g, poly([[540, 270], [960, 530], [120, 530]]), C.red, 7, 1); for (const x of [230, 390, 640, 800]) obj(g, rect(x, 600, 56, 540), "#F3E8CD", 5, 0.3); for (const x of [302, 712]) for (const y of [620, 860]) { obj(g, rect(x, y, 74, 140), "#40506a", 5); pen(g, curve([[x + 37, y], [x + 37, y + 140]]), 4); } obj(g, rect(465, 850, 150, 310), "#5a3a22", 6, 1); obj(g, oval(540, 420, 44), "#40506a", 5);
      bush(g, -170, 1200, 420, 330); bush(g, 850, 1200, 420, 360);
    }], [1, (g) => {
      obj(g, rect(-160, 1190, W + 320, 1000), "#A08A5C", 5, 0.8); obj(g, poly([[330, 1190], [750, 1190], [1000, 2150], [80, 2150]]), "#CDB588", 5, 0.8); for (let i = 0; i < 50; i++) { const x = rr(-140, 1220), y = rr(1230, 1980); pen(g, curve([[x, y], [x + rr(8, 34), y + rr(-3, 3)]]), 2.4); }
      for (const x of [-170, 830]) { obj(g, rect(x, 800, 420, 440), "#D7C49A", 6, 0.8); for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) pen(g, curve([[x + q * 76 + (r % 2) * 38, 820 + r * 60], [x + q * 76 + (r % 2) * 38 + 60, 820 + r * 60]]), 2.2); }
      for (const x of [215, 775]) { obj(g, rect(x, 690, 90, 560), "#E8D7B0", 7, 0.8); obj(g, rect(x - 14, 660, 118, 40), "#C9A56A", 6); obj(g, oval(x + 45, 622, 38), C.gold, 6, 1); }
    }]],
    act: (g, c) => {
      const k = pop(c.u, 0.9, 1.6, 6), shut = c.u < 0.9 ? 0.16 * easeInOut(prog(c.u, 0, 0.9)) : lerp(0.16, 1, clamp(k, 0, 1.03));
      for (const d of [-1, 1]) { const hx = d < 0 ? 305 : 775, w = 235 * Math.max(0.12, shut) * -d; for (let i = 0; i <= 6; i++) { const x = hx + (w * i) / 6; pen(g, curve([[x, 745 - Math.sin((i / 6) * 1.57) * 60], [x, 1215]], false, 80), 11); solid(g, poly([[x - 9, 750 - Math.sin((i / 6) * 1.57) * 60], [x, 712 - Math.sin((i / 6) * 1.57) * 60], [x + 9, 750 - Math.sin((i / 6) * 1.57) * 60]], 12), C.gold, 3); } for (const y of [820, 1010, 1195]) pen(g, curve([[hx, y], [hx + w, y]], false, 60), 12); }
      const wk = Math.sin(c.u * 6.4), y = 1330 + c.u * 62, s = 1.25 + c.u * 0.13;
      shadow(g, 540, y + 188 * s, 90 * s); person(g, { x: 540 + wk * 5, y: y - Math.abs(wk) * 7, s, tilt: 0.1 * c.sway, look: [0, 0.9], rot: wk * 0.02, hL: [-70, -8 - wk * 16], hR: [70, -8 + wk * 16], fL: [-28, 180 - Math.max(0, wk) * 32], fR: [28, 180 - Math.max(0, -wk) * 32], open: c.v * 0.7 }); leaves(g, c.t, 9, 260);
    } },

  // 5. Fork in the road, storm coming
  { at: 16.8, cut: "bleed", cam: ({ u }) => [0, lerp(120, -40, easeInOut(prog(u, 0, 3.9))), lerp(1.22, 1.0, easeInOut(prog(u, 0, 3.9)))],
    bg: [[0.4, (g) => { sky(g, "#2B3340", "#A79B86", 0.95, 1150); for (let i = 0; i < 17; i++) { const x = rr(-60, 1140), y = rr(-60, 560), r = rr(130, 260), n = 6, pf = Array.from({ length: n }, (_, j): P[] => curve(oval(x + (j / (n - 1) - 0.5) * r * 1.9, y + rr(-0.1, 0.1) * r - Math.sin((j / (n - 1)) * 3.14) * r * 0.28, r * rr(0.36, 0.46), r * rr(0.28, 0.36), 12), true)), col = i % 2 ? "#5d6878" : "#707a88"; pf.forEach((c) => pen(g, c, 9, C.ink, true)); pf.forEach((c) => { g.fillStyle = col; path(g, c); g.fill(); }); wash(g, curve(oval(x, y + r * 0.14, r * 0.95, r * 0.16, 12), true), "#3a4454", 0.6); } }], [0.7, (g) => { for (const [x, y, w, h] of [[-170, 1090, 700, 260], [420, 1090, 820, 330]]) bush(g, x, y, w, h, "#68705e"); }],
      [1, (g) => {
        obj(g, rect(-160, 1070, W + 320, 1100), "#8b8558", 5, 0.95);
        obj(g, curve([[330, 2150], [430, 1650], [420, 1420], [250, 1240], [-160, 1130], [-160, 1180], [160, 1300], [540, 1330], [900, 1290], [1240, 1180], [1240, 1130], [820, 1240], [660, 1420], [660, 1650], [760, 2150]], true), "#D2BC8E", 5, 0.8);
        obj(g, curve([[440, 1420], [320, 1255], [540, 1275], [770, 1250], [650, 1420], [545, 1440]], true), "#D2BC8E", 0, 0.8);
        for (let i = 0; i < 90; i++) { const x = rr(-140, 1220), y = rr(1110, 1960); if (Math.abs(x - 540) < 260 && y > 1230) continue; pen(g, curve([[x, y], [x + rr(4, 20), y - rr(20, 50)]]), 2.6, "#3c4030"); }
        planks(g, 522, 760, 36, 520, 1, "#6b4a2c"); for (const d of [-1, 1]) { const y = d < 0 ? 800 : 920; obj(g, poly([[540 - d * 40, y], [540 + d * 210, y], [540 + d * 265, y + 45], [540 + d * 210, y + 90], [540 - d * 40, y + 90]]), "#B98B5C", 6, 1); for (const q of [28, 60]) pen(g, curve([[540, y + q], [540 + d * 190, y + q + 2]]), 2.4); }
        // dead tree
        pen(g, curve([[960, 1150], [945, 900], [980, 700], [1040, 540]]), 26); for (const [a, b, x, y] of [[950, 900, 830, 740], [975, 740, 880, 560], [1000, 650, 1130, 560]]) pen(g, curve([[a, b], [(a + x) / 2 + 10, (b + y) / 2 + 20], [x, y]]), 12);
      }]],
    act: (g, c) => {
      const f = Math.max(0, 1 - Math.abs(c.u - 1.55) * 7) + Math.max(0, 1 - Math.abs(c.u - 1.85) * 9);
      if (c.u > 1.45 && c.u < 2.05) { seed(4); const b: P[] = [[250, 180]]; for (let i = 1; i < 9; i++) b.push([250 + rr(-70, 60) - i * 6, 180 + i * 105]); pen(g, poly(b).slice(0, 30), 17, "#FFF6D0"); }
      if (f > 0) { g.save(); g.globalAlpha = f * 0.55; g.fillStyle = "#FFF9E0"; g.fillRect(-300, -400, 1700, 2800); g.restore(); }
      const look = c.u < 1.2 ? 0 : c.u < 2.4 ? -1 : 1; shadow(g, 540, 1762, 130);
      person(g, { x: 540, y: 1510, s: 1.36, back: true, tilt: look * 0.16, hL: [-74, 0], hR: c.u > 2.1 ? [58, -262 + Math.sin(c.u * 16) * 7] : [74, 0], eR: c.u > 2.1 ? -1 : -1 }); leaves(g, c.t, 22, 760, "#7a6236", 500, 1700);
    } },

  // 6. A puppet in somebody's game
  { at: 20.75, cut: "bleed", cam: ({ u, sway }) => [sway * 8, lerp(-50, 20, prog(u, 0, 4.7)), lerp(1.0, 1.12, easeInOut(prog(u, 0, 4.7)))],
    bg: [[0.7, (g) => { obj(g, all, "#4a3434", 0, 1); obj(g, poly([[430, -260], [650, -260], [1010, 1480], [70, 1480]]), "#E9CF93", 0, 0.8); glow(g, 540, 900, 640, "#F3DFA6", 0.75); }],
      [1, (g) => { curtain(g, -160, 330, 1480, C.red); curtain(g, 910, 330, 1480, C.red); obj(g, rect(-160, 1480, W + 320, 700), "#8A6240", 7, 1); for (let i = -6; i < 7; i++) pen(g, curve([[540 + i * 90, 1482], [540 + i * 190, 2180]], false, 60), 3); obj(g, curve(oval(540, 1590, 370, 62), true), "#E9CF93", 0, 0.7);
        for (let i = 0; i < 7; i++) { const x = -160 + i * 200; obj(g, curve([[x, -260], [x + 200, -260], [x + 200, 60], [x + 100, 150], [x, 60]], true), "#872f2b", 6, 1); pen(g, curve([[x, 62], [x + 100, 152], [x + 200, 62]]), 9, C.gold); } }]],
    act: (g, c) => {
      const j = Math.sin((c.t / 0.98) * 3.1416 * 2), bob = -Math.abs(j) * 40, cx = 540 + c.sway * 34, bar = 560 + j * 14, tw = 0.16 * j;
      const px = 540 + c.sway * 20, py = 1330 + bob, s = 1.3;
      const hl: P = [-112, -120 - 70 * Math.max(0, j)], hr: P = [112, -120 - 70 * Math.max(0, -j)], fl: P = [-52, 168 - 66 * Math.max(0, -j)], fr: P = [52, 168 - 66 * Math.max(0, j)], rot = c.sway * 0.07;
      const w = (q: P): P => [px + (q[0] * Math.cos(rot) - q[1] * Math.sin(rot)) * s, py + (q[0] * Math.sin(rot) + q[1] * Math.cos(rot)) * s], b = (x: number, y = 0): P => [cx + Math.cos(tw) * x - Math.sin(tw) * y, bar + Math.sin(tw) * x + y];
      shadow(g, px, 1590, 130 + bob); person(g, { x: px, y: py, s, rot, tilt: -c.sway * 0.2, hL: hl, hR: hr, eL: 1, eR: -1, fL: fl, fR: fr, brow: "sad", mouth: "sad", open: c.v * 0.6, look: [0, 0.1] });
      for (const [a, q] of [[b(-215), hl], [b(215), hr], [b(-120, 20), [fl[0] * 0.8, fl[1] - 80]], [b(120, 20), [fr[0] * 0.8, fr[1] - 80]], [b(0), [0, -340]]] as [P, P][]) { g.strokeStyle = C.ink; g.lineWidth = 3.5; g.beginPath(); g.moveTo(...a); g.lineTo(...w(q)); g.stroke(); }
      // the hand from above
      g.save(); g.translate(cx, bar); g.rotate(tw); solid(g, rect(-245, -15, 490, 30), "#B98B5C", 7); solid(g, poly([[-20, -64], [20, -64], [24, 58], [-24, 58]], 20), "#A5774A", 6);
      solid(g, curve([[-95, -900], [105, -900], [122, -330], [-112, -330]], true), "#A8423C", 9); for (const y of [-352, -318]) solid(g, curve(oval(5, y, 112, 21), true), C.gold, 6);
      solid(g, curve([[-88, -306], [98, -306], [120, -170], [104, -70], [40, -48], [-50, -50], [-108, -84], [-112, -180]], true), C.white, 9);
      for (const x of [-84, -36, 12, 60]) solid(g, curve([[x - 23, -96], [x + 23, -96], [x + 25, -10], [x, 26], [x - 25, -10]], true, 10), C.white, 7); solid(g, curve([[96, -190], [150, -130], [150, -60], [112, -14], [84, -40], [98, -100]], true), C.white, 7); g.restore();
    } },

  // 7. The burden dragged uphill
  { at: 25.4, cut: "cut", cam: ({ u }) => [lerp(-75, 25, prog(u, 0, 5.4)), 0, lerp(1.14, 1.02, easeOut(prog(u, 0, 4)))],
    bg: [[0.35, (g) => { sky(g, "#B96950", "#F0CB87", 0.9, 1500); glow(g, 760, 640, 460, "#FBE3A0", 0.9); g.fillStyle = "#F7DC94"; path(g, oval(760, 640, 130)); g.fill(); pen(g, oval(760, 640, 130), 4, C.ink, true); for (let i = 0; i < 7; i++) wash(g, curve(oval(rr(0, W), rr(120, 560), rr(120, 300), rr(18, 40), 10), true), "#8f4e44", 0.45); const m = curve([[-170, 1300], [60, 900], [230, 1010], [430, 780], [650, 1010], [840, 880], [1250, 1200], [1250, 1850], [-170, 1850]], true); obj(g, m, "#8a7f7a", 4, 0.9); hatch(g, m, 26, 0.25); }],
      [1, (g) => { const h: P[] = [...curve([[-170, 1640], [300, 1480], [760, 1250], [1260, 960]]), [1260, 2200], [-170, 2200]]; obj(g, h, "#94834f", 7, 0.95); for (let i = 0; i < 100; i++) { const x = rr(-150, 1240), y = 1560 - (x + 170) * 0.42 + rr(120, 900); pen(g, curve([[x, y], [x + rr(6, 22), y - rr(16, 40)]]), 2.5, "#4a4428"); } for (let i = 0; i < 9; i++) { const x = rr(-100, 1160), y = 1700 - x * 0.4 + rr(100, 500), c = curve(oval(x, y, rr(24, 52), rr(16, 30), 8), true); obj(g, c, C.grey, 4); } }]],
    act: (g, c) => {
      const tug = Math.max(0, Math.sin(c.t * 6.41)), pr = c.u * 26 + tug * 9, sl = -0.46;
      g.save(); g.translate(330 + pr, 1466 - pr * 0.49); g.rotate(sl);
      // crate with him inside
      person(g, { x: 0, y: -90, s: 1.22, rot: c.sway * 0.04 - 0.04 - tug * 0.05, tilt: 0.06 + c.sway * 0.05, look: [0.5, 0.3], hL: [-108, -46], hR: [108, -46], fL: [-20, 60], fR: [20, 60], leg: 40, open: c.v * 0.8, mouth: "sad" });
      const box = rect(-170, -150, 340, 190); solid(g, box, "#B98B5C", 8); for (const y of [-102, -54, -6]) pen(g, curve([[-168, y], [168, y]], false, 50), 4); for (const x of [-150, 130]) solid(g, rect(x, -150, 24, 190), "#9A7048", 5); for (const x of [-108, 108]) solid(g, curve(oval(x * 1.22, -152, 22, 18, 9), true, 8), C.white, 6); g.restore();
      // the one who pulls
      const gx = 800 + pr * 0.9, gy = 1028 - pr * 0.45, wk = Math.sin(c.t * 6.41);
      const hand: P = [gx - 86 * 1.12, gy - 60 * 1.12]; pen(g, curve([[330 + pr + 148, 1466 - pr * 0.49 - 128], [(330 + pr + 148 + hand[0]) / 2, (1338 - pr * 0.49 + hand[1]) / 2 + 26 * (1 - tug)], hand]), 9, "#6b4a2c");
      person(g, { kind: "girl", x: gx, y: gy, s: 1.12, rot: 0.3 + tug * 0.08, tilt: -0.12, look: [0.7, 0.3], brow: "angry", hL: [-70, -84], hR: [-52, -66], eL: 1, eR: -1, fL: [-62 + wk * 26, 164], fR: [10 - wk * 26, 160], hairWind: -0.5 });
      for (let i = 0; i < 4; i++) { const k = (c.u * 0.9 + i * 0.25) % 1; g.save(); g.globalAlpha = 0.5 * (1 - k); solid(g, curve(oval(160 + pr - k * 120, 1545 - pr * 0.49 - k * 50, 16 + k * 40, 12 + k * 28, 9), true), "#D8C69A", 3); g.restore(); }
      for (let i = 0; i < 3; i++) { const k = (c.u * 1.1 + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; drop(g, gx + 170 + i * 16 + k * 30, gy - 330 + k * 90 - i * 24, 8, "#A9C3D6"); g.restore(); }
    } },

  // 8. Instrumental: the heart itself
  { at: 30.8, cut: "bleed", cam: ({ u, hit }) => [0, 0, 1 + u * 0.05 + hit * 0.02],
    bg: [[1, (g) => { obj(g, all, "#d8c8a0", 0, 0.5); for (let i = 0; i < 12; i++) wash(g, curve(oval(rr(-50, 1130), rr(-100, 2000), rr(40, 230), rr(30, 150), 9), true), rnd() > 0.5 ? "#9C3A35" : "#8A6240", rr(0.06, 0.2)); }]],
    act: (g, c) => {
      g.save(); g.globalAlpha = 0.85; for (let i = 0; i < 9; i++) { seed(i + 77); const a = rr(0, 6.28), d = rr(0, 90), r = easeOut(prog(c.u, 0.25 + i * 0.1, 2.4)) * rr(80, 230); if (r > 2) { g.fillStyle = C.blood; path(g, curve(oval(540 + Math.cos(a) * d, 1500 + Math.sin(a) * d * 0.4, r, r * 0.34, 11).map(([x, y]) => [x + rr(-12, 12), y + rr(-5, 5)]), true)); g.fill(); } } g.restore();
      const b = 1 + c.hit * 0.09; heart(g, 540, 830, 290 * b, easeOut(prog(c.u, 0.1, 1.3)));
      for (let i = 0; i < 4; i++) { const k = c.u - 0.15 - i * 0.55; if (k > 0 && k < 0.62) drop(g, 540 + (i % 2 ? 26 : -8), 1130 + 940 * k * k, 26); }
    } },

  // 9. "Api jauh dari panggang": the fire here, the grill up there
  { at: 33.0, cut: "bleed", cam: ({ u }) => { const k = easeInOut(prog(u, 1.3, 2.9)), o = easeInOut(prog(u, 3.7, 5.2)); return [lerp(lerp(-215, 205, k), 0, o), lerp(lerp(520, -330, k), 0, o), lerp(1.75, 1.0, o)]; },
    bg: [[0.6, (g) => { sky(g, "#1F2A3C", "#8b7a7c", 0.95, 1900); for (let i = 0; i < 60; i++) { g.fillStyle = "#F8EFCF"; path(g, oval(rr(-120, 1200), rr(-200, 1100), rr(1.5, 4.5))); g.fill(); } for (let i = 0; i < 6; i++) wash(g, curve(oval(rr(0, W), rr(200, 1200), rr(150, 320), rr(20, 44), 10), true), "#39465c", 0.5); obj(g, curve([[-170, 1700], [100, 1420], [400, 1560], [700, 1440], [1250, 1600], [1250, 2200], [-170, 2200]], true), "#4b5564", 3.5, 1); }],
      [1, (g) => {
        const cl: P[] = [[560, 760], [1250, 745], [1250, 2200], [860, 2200], [800, 1800], [850, 1500], [760, 1250], [780, 1000], [650, 880]]; const c = curve(cl, true, 30); obj(g, c, "#7d6a55", 8, 1); hatch(g, c, 26, 0.4, 0.4); for (let i = 0; i < 26; i++) { const x = rr(800, 1160), y = rr(860, 1900); pen(g, curve([[x, y], [x + rr(20, 70), y + rr(10, 50)], [x + rr(30, 90), y + rr(60, 110)]]), rr(3, 5)); }
        const gr = curve([[-170, 1610], [250, 1590], [620, 1620], [720, 1700], [700, 2200], [-170, 2200]], true); obj(g, gr, "#6d6648", 7, 1); for (let i = 0; i < 40; i++) { const x = rr(-140, 640), y = rr(1650, 1960); pen(g, curve([[x, y], [x + rr(-8, 8), y - rr(14, 34)]]), 2.5); }
      }]],
    act: (g, c) => {
      const fl = (k: number, h: number, col: string, w: number) => { const q = (i: number) => Math.sin(c.t * 11 + i * 1.9 + k) * 13; solid(g, curve([[395 - w, 1610], [395 - w * 0.9 + q(1), 1610 - h * 0.45], [395 - w * 0.45, 1610 - h * 0.35], [395 + q(2), 1610 - h], [395 + w * 0.42, 1610 - h * 0.4], [395 + w * 0.85 + q(3), 1610 - h * 0.55], [395 + w, 1610]], true), col, k ? 0 : 6); };
      glow(g, 395, 1530, 420 + 20 * Math.sin(c.t * 13), "#F2A93B", 0.7); fl(0, 200, "#C5502B", 82); fl(1, 130, "#E9A23A", 52); fl(2, 70, "#F9E3A0", 26); for (const a of [-0.25, 0.25]) { g.save(); g.translate(395, 1624); g.rotate(a); solid(g, rect(-100, -14, 200, 28), "#5a4028", 6); g.restore(); }
      for (let i = 0; i < 12; i++) { seed(i); const k = (c.t * rr(0.4, 0.8) + rnd()) % 1; g.save(); g.globalAlpha = 1 - k; g.fillStyle = "#F2A93B"; path(g, oval(395 + rr(-60, 60) + Math.sin(k * 7 + i) * 30, 1500 - k * 420, 5)); g.fill(); g.restore(); }
      person(g, { x: 170, y: 1440, s: 0.98, tilt: 0.06 + c.sway * 0.05, rot: 0.02, look: [c.u > 1.2 ? 0.8 : 0.7, c.u > 1 ? -0.8 : 0.5], open: c.v * 0.9, hL: [-70, -14], hR: c.u > 1 ? [118, -176] : [96, -84], eR: 1, eL: 1 });
      // the grill and its fish, cold, far above
      const y0 = 752; for (const x of [650, 850]) pen(g, curve([[x - 16, y0 + 4], [x, y0 - 96], [x + 16, y0 + 4]]), 9); pen(g, curve([[628, y0 - 100], [872, y0 - 100]], false, 40), 9);
      g.save(); g.translate(750, y0 - 118); g.rotate(Math.sin(c.t * 1.6) * 0.03); solid(g, curve([[-82, 0], [-40, -32], [30, -30], [68, -4], [104, -34], [98, 0], [106, 32], [68, 8], [30, 30], [-40, 30]], true, 10), "#AEB9BF", 6); solid(g, oval(-52, -7, 6, 6, 8), C.ink, 0); pen(g, curve([[-30, -22], [-22, 0], [-30, 20]]), 4); for (const x of [0, 24]) pen(g, curve([[x, -15], [x + 8, 0], [x, 15]]), 3.5); g.restore();
      for (let i = 0; i < 3; i++) { const k = (c.t * 0.35 + i / 3) % 1; g.save(); g.globalAlpha = 0.7 * Math.sin(k * 3.14); pen(g, curve([[700 + i * 46, 590 - k * 60], [710 + i * 46, 570 - k * 60], [700 + i * 46, 550 - k * 60]]), 4, "#C6D5E2"); g.restore(); }
      person(g, { kind: "girl", x: 965, y: 566, s: 0.96, tilt: -0.05 + 0.03 * Math.sin(c.t * 2), look: [-0.8, 0.5], brow: "sad", mouth: "flat", hL: [-104, -52], hR: [64, -20], hairWind: 0.35 * Math.sin(c.t * 2) + 0.3 });
    } },

  // 10. Daydream: famous
  { at: 38.9, cut: "bleed", cam: ({ u, hit }) => [0, lerp(40, -30, easeInOut(prog(u, 0, 4))), lerp(1.12, 1.0, easeOut(prog(u, 1.4, 2.6))) + hit * 0.012],
    bg: [[0.6, (g) => { obj(g, all, "#27324a", 0, 1); for (const [x, a, col] of [[120, 0.42, "#E9B94F"], [380, 0.13, "#D98A5A"], [700, -0.13, "#D98A5A"], [960, -0.42, "#E9B94F"]] as [number, number, string][]) { g.save(); g.translate(x, -120); g.rotate(-a); const q = g.createLinearGradient(0, 0, 0, 1700); q.addColorStop(0, col); q.addColorStop(1, col + "00"); g.globalAlpha = 0.75; g.fillStyle = q; path(g, [[-26, 0], [26, 0], [210, 1700], [-210, 1700]]); g.fill(); g.restore(); } obj(g, rect(-160, 40, W + 320, 34), C.grey, 6, 1); for (let i = 0; i < 8; i++) { obj(g, rect(20 + i * 140, 74, 62, 72), "#3b3b40", 5, 1); obj(g, oval(51 + i * 140, 150, 34, 13), "#FFF0B8", 4, 0.3); glow(g, 51 + i * 140, 160, 110, "#FFE9A8", 0.7); } }],
      [1, (g) => { curtain(g, -160, 250, 1500, "#8C2F2C"); curtain(g, 990, 250, 1500, "#8C2F2C"); obj(g, curve([[60, 1500], [140, 1440], [940, 1440], [1020, 1500], [1020, 1590], [60, 1590]], true), "#8A6240", 7, 1); for (let i = 0; i < 13; i++) glow(g, 100 + i * 73, 1548, 34, "#FFE9A8", 1); }]],
    act: (g, c) => {
      const k = pop(c.u, 1.9, 2, 7), star = c.u > 1.9, s = 1.42 * (star ? 0.86 + 0.14 * k : 1);
      if (star) { g.save(); g.translate(540, 1050); g.rotate(c.t * 0.25); for (let i = 0; i < 14; i++) { g.rotate(6.283 / 14); g.globalAlpha = 0.4 * clamp(k); g.fillStyle = "#F6D77E"; path(g, [[-14, 200], [14, 200], [70, 900 * clamp(k)], [-70, 900 * clamp(k)]]); g.fill(); } g.restore(); }
      shadow(g, 540, 1462, 130);
      person(g, { kind: star ? "star" : "man", x: 540, y: 1200, s, tilt: c.sway * 0.09, rot: c.sway * 0.04, open: c.v, mouth: "smile", brow: "up", shut: !star, hL: star ? [-120, -250 - c.hit * 22] : [-62, -18], eL: star ? 1 : 1, hR: [34, -196], eR: -1, fL: [-46, 180], fR: [46, 180] });
      const hx = 540 + 34 * s, hy = 1200 - 196 * s; g.save(); g.translate(hx, hy); g.rotate(-0.5); solid(g, rect(-9, -4, 18, 66), "#3b3b40", 5); solid(g, oval(0, -18, 21, 23), C.grey, 6); pen(g, curve([[-19, -16], [19, -16]]), 3); g.restore();
      if (star) for (let i = 0; i < 30; i++) { seed(i + 300); const q = c.u - 1.9, x = 540 + rr(-520, 520) * easeOut(prog(q, 0, 0.8)), y = 900 - rr(200, 900) * easeOut(prog(q, 0, 0.7)) + q * q * 130; const a = q * rr(3, 9); g.save(); g.translate(x, y); g.rotate(a); solid(g, rect(-10, -6, 20, 12), [C.gold, C.red, C.sage, C.rose][i % 4], 2.5); g.restore(); }
    },
    front: (g, c) => { for (let i = 0; i < 15; i++) { seed(i + 40); const row = i % 2, x = -20 + i * 80, b = Math.abs(Math.sin(c.t * 3.2 + rr(0, 0.7))) * 38 * (c.u > 1.9 ? 1 : 0.3), y = 1760 + row * 70 - b, up = c.u > 1.9; if (up) for (const d of [-1, 1]) { pen(g, curve([[x + d * 46, y + 70], [x + d * 66, y - 30], [x + d * 52, y - 110]]), 15, "#17191f"); solid(g, oval(x + d * 52, y - 118, 16, 16, 8), "#17191f", 0); } solid(g, curve([[x - 85, y + 330], [x - 70, y + 90], [x, y + 52], [x + 70, y + 90], [x + 85, y + 330]], true), "#17191f", 0); solid(g, oval(x, y, 58, 60), "#17191f", 0); }
      for (let i = 0; i < 4; i++) { const f = (c.u * 1.7 + i * 0.37) % 1.4; seed(Math.floor(c.u * 1.7 + i * 0.37) + i * 9); if (f < 0.13 && c.u > 1.9) glow(g, rr(60, 1020), rr(1560, 1740), 150, "#FFFFFF", 1); } } },

  // 11. Daydream: rich, and suddenly welcome
  { at: 42.85, cut: "cut", cam: ({ u }) => [0, lerp(-40, 30, prog(u, 0, 4)), lerp(1.14, 1.0, easeOut(prog(u, 0, 3)))],
    bg: [[0.6, (g) => { sky(g, "#D9A05A", "#F3DDA4", 0.75, 1900); for (let i = 0; i < 9; i++) { const a = 3.3 + i * 0.36; wash(g, poly([[540, 900], [540 + Math.cos(a) * 1500, 900 + Math.sin(a) * 1500], [540 + Math.cos(a + 0.17) * 1500, 900 + Math.sin(a + 0.17) * 1500]], 300), C.gold, 0.55); } for (const x of [40, 900]) { obj(g, rect(x, 260, 140, 1100), "#F3E8CD", 6, 0.35); for (const q of [35, 70, 105]) pen(g, curve([[x + q, 300], [x + q, 1330]], false, 60), 3); obj(g, rect(x - 26, 200, 192, 64), C.gold, 6, 0.9); } }],
      [1, (g) => { obj(g, rect(-160, 1380, W + 320, 800), "#A9784A", 6, 0.9); obj(g, curve([[330, 1080], [330, 560], [420, 430], [540, 370], [660, 430], [750, 560], [750, 1080]], true), C.gold, 8, 1); obj(g, curve([[380, 1070], [380, 590], [450, 490], [540, 450], [630, 490], [700, 590], [700, 1070]], true), C.red, 6, 1); obj(g, oval(540, 385, 36), C.red, 6, 1); obj(g, rect(330, 1050, 420, 90), C.gold, 7, 1);
        seed(12); for (let r = 0; r < 8; r++) for (let i = 0; i < 16 - r; i++) { const x = 540 + (i - (15 - r) / 2) * 74 + rr(-16, 16), y = 1520 - r * 52 + rr(-10, 10); obj(g, oval(x, y, 47, 30), "#DDA830", 4.5, 0.95); pen(g, oval(x, y - 2, 31, 18), 2.6, "#7a5514", true); } }]],
    act: (g, c) => {
      person(g, { kind: "star", x: 540, y: 1100, s: 1.32, tilt: c.sway * 0.08, open: c.v * 0.8, mouth: "smile", brow: "up", hL: [-118, -70], hR: [118, -190 - c.hit * 14], eR: -1, eL: 1, fL: [-66, 118], fR: [66, 118], leg: 74 });
      const bow = (Math.sin(c.u * 3.2) + 1) / 2, a = 0.08 + bow * 0.2; const ft = (x: number, q: number): P => [x * Math.cos(q) + 180 * Math.sin(q), 180 * Math.cos(q) - x * Math.sin(q)];
      person(g, { kind: "dad", x: 175, y: 1450, s: 1.05, rot: a, fL: ft(-30, a), fR: ft(30, a), tilt: 0.06, look: [0.7, -0.4], brow: "up", mouth: "smile", hL: [26, -128], hR: [52, -128], eL: 1, eR: -1 }); person(g, { kind: "mum", x: 905, y: 1450, s: 1.05, rot: -a, fL: ft(-28, -a), fR: ft(28, -a), tilt: -0.06, look: [-0.7, -0.4], brow: "up", mouth: "smile", hL: [-52, -128], hR: [-26, -128], eL: 1, eR: -1 });
      for (let i = 0; i < 34; i++) { seed(i + 500); const sp = rr(560, 900), y = ((rnd() * 2300 + c.t * sp) % 2300) - 250, x = rr(-40, 1120), q = Math.abs(Math.cos(c.t * rr(5, 9) + i)); solid(g, oval(x, y, Math.max(5, 25 * q), 25, 14), "#E3B23C", 5); if (q > 0.4) pen(g, oval(x, y, 15 * q, 15, 12), 2.5, "#7a5514", true); }
    },
    front: (g, c) => { const k = prog(c.u, 3.55, 4.05); if (k > 0) { g.save(); g.globalAlpha = k * k; g.fillStyle = "#EFE5CC"; g.fillRect(-400, -500, 2000, 3000); g.restore(); } } },

  // 12. She leaves anyway
  { at: 46.9, cut: "cut", cam: ({ u }) => [0, lerp(0, 40, prog(u, 0, 4.4)), lerp(1.0, 1.12, easeInOut(prog(u, 0, 4.4)))],
    bg: [[0.4, (g) => { sky(g, "#5d6b80", "#D8A582", 0.9, 1150); glow(g, 540, 1000, 420, "#F4C98B", 0.85); for (let i = 0; i < 8; i++) wash(g, curve(oval(rr(0, W), rr(80, 800), rr(130, 330), rr(18, 44), 10), true), "#4f5a6e", 0.4); bush(g, -170, 1080, 640, 150, "#6f7a72"); bush(g, 600, 1080, 660, 170, "#6f7a72"); }],
      [1, (g) => { obj(g, rect(-160, 1060, W + 320, 1120), "#8a8a5a", 5, 0.95); obj(g, poly([[480, 1060], [600, 1060], [1080, 2180], [0, 2180]]), "#C9B083", 6, 0.8); for (let i = 0; i < 8; i++) { const y = 1090 + i * i * 17, w = 5 + i * 3; obj(g, poly([[540 - w, y], [540 + w, y], [540 + w * 1.4, y + 14 + i * 9], [540 - w * 1.4, y + 14 + i * 9]], 20), "#EFE0B8", 2.5, 0.2); } palm(g, 130, 1420, 900, -60); palm(g, 960, 1330, 740, 60); palm(g, 330, 1160, 330, -14); for (let i = 0; i < 70; i++) { const x = rr(-140, 1220), y = rr(1110, 1960); if (Math.abs(x - 540) < 70 + (y - 1060) * 0.48) continue; pen(g, curve([[x, y], [x + rr(-8, 8), y - rr(16, 38)]]), 2.4, "#3c4030"); } }]],
    act: (g, c) => {
      const k = prog(c.u, 0, 4.5), wk = Math.sin(c.u * 6.4), s = lerp(0.92, 0.42, easeOut(k) * 0.6 + k * 0.4), y = lerp(1430, 1130, k), x = lerp(715, 556, k);
      shadow(g, x, y, 62 * s); person(g, { kind: "girl", back: true, x: x + wk * 4 * s, y: y - 185 * s - Math.abs(wk) * 5 * s, s, tilt: c.u > 1.7 && c.u < 2.5 ? -0.13 : 0, hL: [-66, -10 + wk * 8], hR: [70, 0], fL: [-24, 180 - Math.max(0, wk) * 20], fR: [24, 180 - Math.max(0, -wk) * 20], hairWind: 0.4 * wk });
      const bx = x + 72 * s, by = y - 175 * s; solid(g, rect(bx - 36 * s, by + 14 * s, 78 * s, 100 * s), "#8A6240", 6 * s + 1); pen(g, curve([[bx - 15 * s, by + 14 * s], [bx, by - 6 * s], [bx + 17 * s, by + 14 * s]]), 6 * s + 1); for (const q of [-18, 24]) pen(g, curve([[bx + q * s, by + 16 * s], [bx + q * s, by + 112 * s]]), 4 * s + 1, C.gold);
      leaves(g, c.t, 13, 240, "#8a6a3c", 300, 1800);
    },
    front: (g, c) => { const r = easeOut(prog(c.u, 0.5, 1.4)), f = easeInOut(prog(c.u, 3.1, 4)), y = 1640 + f * 40; person(g, { x: 270, y: y + 50, s: 1.75, back: true, tilt: f * 0.16 + c.sway * 0.03, rot: 0.02 * c.sway, hL: [-74, 0], hR: [lerp(74, lerp(158, 78, f), r), lerp(0, lerp(-252, -4, f), r)], eR: -1 }); } },

  // 13. Same steps, in the rain, light out
  { at: 51.3, cut: "bleed", cam: ({ u }) => [0, lerp(70, -30, easeInOut(prog(u, 0, 5.4))), lerp(1.42, 1.0, easeInOut(prog(u, 0.2, 5.4)))], bg: [[0.5, houseFar(false)], [1, house(false)]],
    act: (g, c) => {
      sitter(g, c, { shut: c.u > 3.4, tilt: 0.05 + c.sway * 0.05 + prog(c.u, 3, 4.2) * 0.1, look: [0.4, 0.6 + prog(c.u, 3, 4) * 0.3] }); heart(g, 672, 1158, 34 + c.hit * 3 * (1 - prog(c.u, 2.5, 4.5)), 1);
      solid(g, curve(oval(690, 1414, 56, 12, 14), true), C.blood, 3); const d = (c.u % 1.4) / 1.4; if (d > 0.3 && c.u < 4.3) drop(g, 690, lerp(1205, 1408, ((d - 0.3) / 0.7) ** 2), 8);
      // the bouquet, withered, left on the step
      g.save(); g.translate(400, 1424); g.rotate(-1.75); for (const a of [-0.3, 0, 0.3]) { const q: P = [Math.sin(a) * 74, -Math.cos(a) * 74]; pen(g, curve([[0, 20], q]), 5, "#5d5a3c"); solid(g, oval(q[0], q[1], 15, 13, 8), "#7a4a40", 4); } solid(g, poly([[-16, -20], [16, -20], [6, 20], [-6, 20]], 12), "#CDBE9A", 3.5); g.restore();
      for (let i = 0; i < 22; i++) { seed(i + 60); const k = (c.t * 1.7 + rnd()) % 1, x = rr(-40, 1120), y = rr(1540, 1880); g.save(); g.globalAlpha = 0.65 * (1 - k); pen(g, oval(x, y, 8 + k * 32, 3 + k * 10, 14), 2.5, "#DDE4EA", true); g.restore(); }
    },
    front: (g, c) => rain(g, c.t, 0.85, "#C2CDD8") },
];
export { heartPts, hatch };

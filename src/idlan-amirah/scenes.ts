import { clamp, easeInOut, easeOut, lerp, pop, prog, track } from "../lib/film";
import { C, curve, hatch, heart, obj, oval, path, pen, person, poly, rect, rnd, rr, seed, solid, wash, type G, type P, type Pose } from "./ink";
import { all, bird, brush, bush, cloudBubble, clouds, curtain, field, glow, H, house, houseFar, lamp, leaves, palm, planks, rain, road, room, shadow, sky, W, windowNight } from "./props";

/** t = seconds in film, u = seconds in scene, v = level of the voice 0..1 (moves the mouth), boil = redraw index */
export type Ctx = { t: number; u: number; v: number; boil: number };
export type Layer = [number, (g: G) => void];
/** cam = point looked at (from the centre), zoom, roll */
export type Scene = { at: number; cut?: "bleed"; cam: (c: Ctx) => [number, number, number, number?]; bg: Layer[]; act: (g: G, c: Ctx) => void; front?: (g: G, c: Ctx) => void };
const E = (t: number, a: number, b: number) => easeInOut(prog(t, a, b));

// ---------- the hall ----------
const hallFar: Layer = [0.75, (g) => {
  obj(g, all, "#3b2f3c", 0, 1); obj(g, rect(120, -260, 840, 1460), "#7C2F2B", 6, 0.95);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; wash(g, poly([[540, 640], [540 + Math.cos(a) * 1500, 640 + Math.sin(a) * 1500], [540 + Math.cos(a + 0.13) * 1500, 640 + Math.sin(a + 0.13) * 1500]], 200), "#5a1f1e", 0.5); }
  obj(g, oval(540, 640, 330, 330, 60), "#D9A62E", 7, 0.9); obj(g, oval(540, 640, 292, 292, 56), "#EAD9AE", 5, 0.5); glow(g, 540, 640, 520, "#FFE9B0", 0.55);
  obj(g, rect(-160, 30, W + 320, 30), C.grey, 6, 1); for (let i = 0; i < 7; i++) { const x = 60 + i * 160; obj(g, rect(x - 28, 60, 56, 66), "#3b3b40", 5, 1); obj(g, oval(x, 130, 31, 12), "#FFF0B8", 4, 0.3); glow(g, x, 140, 110, "#FFE9A8", 0.7); }
}];
const hall: Layer = [1, (g) => {
  curtain(g, -160, 300, 1260, C.red); curtain(g, 940, 300, 1260, C.red); obj(g, rect(-160, 1240, W + 320, 360), "#8A6240", 7, 1); for (let i = -6; i < 7; i++) pen(g, curve([[540 + i * 90, 1242], [540 + i * 150, 1600]], false, 60), 3);
  obj(g, rect(-160, 1545, W + 320, 700), "#3a2a20", 7, 1); obj(g, curve(oval(540, 1400, 330, 62), true), "#E9CF93", 0, 0.75);
  for (const x of [165, 915]) { obj(g, poly([[x - 46, 1300], [x + 46, 1300], [x + 34, 1400], [x - 34, 1400]]), "#9b5b3c", 5, 1); for (let i = 0; i < 9; i++) { const a = -2.7 + i * 0.29, e: P = [x + Math.cos(a) * 118, 1290 + Math.sin(a) * 150]; const m: P = [x + Math.cos(a) * 80, 1290 + Math.sin(a) * 120]; wash(g, [...curve([[x, 1300], m, e]), [m[0] + 16, m[1] + 16]], "#4f6646", 0.95); pen(g, curve([[x, 1300], m, e]), 4); } }
}];
type Name = "rest" | "open" | "up" | "fist" | "heart" | "low" | "out" | "two" | "both" | "point" | "pray";
const GES: Record<Name, number[]> = {
  rest: [-96, -42, 96, -42], open: [-176, -206, 176, -206], up: [-96, -42, 92, -306], fist: [-96, -42, 128, -262], heart: [-96, -42, -8, -112], low: [-150, -92, 150, -92], out: [-96, -42, 190, -150], two: [-96, -42, 104, -290], both: [-108, -296, 108, -296], point: [-120, -120, 204, -112], pray: [-20, -120, 20, -120],
};
const speaker = (g: G, c: Ctx, keys: [number, Name][], o: Partial<Pose> = {}) => {
  const ks: number[][] = []; keys.forEach(([at, n], i) => { if (i) ks.push([at - 0.16, ...GES[keys[i - 1][1]]]); ks.push([i ? at + 0.24 : at - 1, ...GES[n]]); });
  const [lx, ly, rx, ry] = track(c.t, ks), now = keys[Math.max(0, keys.findLastIndex(([a]) => c.t >= a - 0.02))][1], b = c.v * 9, sw = Math.sin(c.t * 1.9), s = 1.35;
  const x = 540 + sw * 5, y = 1062 + Math.sin(c.t * 3.1) * 2;
  person(g, { kind: "speaker", x, y, s, rot: sw * 0.012, tilt: Math.sin(c.t * 1.37) * 0.045 + c.v * 0.02 * Math.sin(c.t * 9), look: [Math.sin(c.t * 0.83) * 0.45, 0.05], open: c.v * 0.95, mouth: "flat", hL: [lx, ly - (ly < -50 ? b : 0)], hR: [rx, ry - (ry < -50 ? b : 0)], fgR: now === "up" ? [1, -1.5] : now === "two" ? [2, -1.5] : now === "point" ? [1, 0.35] : undefined, ...o });
  // rostrum
  const top = poly([[352, 1006], [728, 1006], [748, 1046], [332, 1046]]); solid(g, poly([[372, 1040], [708, 1040], [680, 1420], [400, 1420]], 60), "#7a5230", 8); hatch(g, poly([[610, 1046], [706, 1046], [678, 1416], [600, 1416]], 60), 14, 0.35); solid(g, top, "#A5774A", 8);
  solid(g, curve(oval(540, 1190, 74, 74, 16), true, 12), C.gold, 6); solid(g, poly(Array.from({ length: 10 }, (_, i): P => { const a = -1.571 + i * 0.6283, r = i % 2 ? 22 : 52; return [540 + Math.cos(a) * r, 1190 + Math.sin(a) * r]; }), 14), C.white, 4); solid(g, rect(384, 1392, 312, 34), "#5a3a22", 6);
  pen(g, curve([[664, 1006], [672, 930], [636, 872]]), 8); g.save(); g.translate(630, 862); g.rotate(-0.7); solid(g, rect(-10, -4, 20, 34), "#3b3b40", 5); solid(g, oval(0, -14, 19, 21), C.grey, 5); g.restore();
};
const beams = (g: G, c: Ctx) => { for (const [x, a, p] of [[60, -0.42, 0], [1020, 0.42, 1.6]]) { g.save(); g.translate(x, -140); g.rotate(a + Math.sin(c.t * 0.5 + p) * 0.05); const q = g.createLinearGradient(0, 0, 0, 1500); q.addColorStop(0, "#FFE9A8"); q.addColorStop(1, "#FFE9A800"); g.globalAlpha = 0.34; g.fillStyle = q; path(g, [[-26, 0], [26, 0], [230, 1500], [-230, 1500]]); g.fill(); g.restore(); } };
const crowd = (g: G, c: Ctx, idlan = false) => {
  for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) { seed(i * 5 + row * 90 + 40); const x = -30 + i * 164 + row * 80 + Math.sin(c.t * 0.9 + rr(0, 6)) * 4, y = 1652 + row * 128 + rr(-12, 12), col = row ? "#15161c" : "#23222b"; if (idlan && row && i === 4) continue; solid(g, curve([[x - 98, y + 330], [x - 82, y + 96], [x, y + 54], [x + 82, y + 96], [x + 98, y + 330]], true), col, 0); solid(g, oval(x, y, 62, 66), col, 0); }
};
type Shot = "wide" | "mid" | "close" | "low" | "side";
const stage = (at: number, end: number, shot: Shot, keys: [number, Name][], o: Partial<Pose> | ((c: Ctx) => Partial<Pose>) = {}): Scene => ({
  at, bg: [hallFar, hall],
  cam: (c) => { const k = prog(c.t, at, end), e = easeInOut(k), sh = Math.sin(c.t * 1.1) * 3; return shot === "wide" ? [sh, lerp(20, -60, e), lerp(1, 1.2, e)] : shot === "mid" ? [sh, lerp(-110, -130, k), lerp(1.38, 1.52, k)] : shot === "close" ? [sh, lerp(-195, -205, k), lerp(1.85, 2.05, k)] : shot === "low" ? [-20 + sh, -150, lerp(1.62, 1.78, k), -0.05] : [30 + sh, -165, lerp(1.62, 1.75, k), 0.05]; },
  act: (g, c) => { beams(g, c); speaker(g, c, keys, typeof o === "function" ? o(c) : o); },
  front: shot === "wide" ? (g, c) => crowd(g, c) : undefined,
});

// ---------- shared places ----------
const nightRoom: Layer = [0.85, (g) => { room("#5f6a80", "#54402f")(g); windowNight(g, 600, 420, 330, 430); obj(g, rect(110, 560, 250, 320), "#7a5a3c", 6, 1); obj(g, rect(136, 586, 198, 268), "#c9bb95", 4, 0.8); pen(g, curve([[170, 780], [220, 690], [260, 740], [300, 670]]), 4); }];
const mat: Layer = [1, (g) => { obj(g, poly([[250, 1400], [830, 1400], [930, 1580], [150, 1580]]), "#7C2F2B", 6, 0.95); pen(g, poly([[290, 1420], [790, 1420], [868, 1560], [212, 1560]]), 4, C.gold, true); obj(g, curve([[480, 1550], [480, 1480], [540, 1440], [600, 1480], [600, 1550]], true), C.gold, 3, 0.7); }];
const goldAir: Layer = [0.4, (g) => { sky(g, "#E3A85C", "#F8E6B4", 0.8, 1500); glow(g, 540, 640, 760, "#FFF1C2", 0.9); clouds(g, 9, 60, 800, "#d28c55", 0.3); }];
const duskFar: Layer = [0.4, (g) => { sky(g, "#5d6b80", "#D8A582", 0.9, 1150); glow(g, 540, 1000, 420, "#F4C98B", 0.85); clouds(g, 8, 80, 800, "#4f5a6e"); bush(g, -170, 1080, 640, 150, "#6f7a72"); bush(g, 600, 1080, 660, 170, "#6f7a72"); }];
const dawnFar: Layer = [0.4, (g) => { sky(g, "#E9A96A", "#FBE8B6", 0.8, 2100); glow(g, 540, 1010, 760, "#FFF0B8", 1); g.fillStyle = "#FFF3C8"; path(g, oval(540, 985, 150)); g.fill(); pen(g, oval(540, 985, 150), 4, C.ink, true); clouds(g, 8, 80, 760, "#c9784c", 0.35); bush(g, -170, 1090, 560, 150, "#7f8f68"); bush(g, 690, 1090, 560, 170, "#7f8f68"); }];
const openRoad: Layer = [1, (g) => { field(g, 1070, "#8f9560", 90); road(g, 1070); palm(g, 120, 1400, 820, -50); palm(g, 965, 1330, 700, 55); }];
const village: Layer[] = [[0.5, (g) => { sky(g, "#8fb0b8", "#F3E2B4", 0.75, 1300); clouds(g, 7, 100, 700, "#7d97a5", 0.35); bush(g, -170, 1180, 600, 330); bush(g, 560, 1180, 700, 380); palm(g, 130, 1230, 860, 60); palm(g, 930, 1230, 760, -50); }], [1, (g) => { field(g, 1150, "#9aa066", 90); obj(g, curve([[-160, 1420], [400, 1380], [1240, 1440], [1240, 1640], [500, 1600], [-160, 1660]], true), "#D2BC8E", 5, 0.8); }]];
const blank = (col: string, col2: string): Layer => [0.6, (g) => { obj(g, all, col, 0, 0.9); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, b = a + rr(0.02, 0.07); wash(g, poly([[540 + Math.cos(a) * 340, 860 + Math.sin(a) * 340], [540 + Math.cos(a) * 1500, 860 + Math.sin(a) * 1500], [540 + Math.cos(b) * 1500, 860 + Math.sin(b) * 1500]], 200), col2, 0.6); } glow(g, 540, 840, 600, "#EFE5CC", 0.6); }];

// ---------- poses ----------
/** Feet and hands of a walk, a = phase; drawn from the front, the back or (side) in profile */
const walk = (a: number, side = false, k = 1): Partial<Pose> => { const s = Math.sin(a) * k; return side ? { fL: [-6 - s * 52, 180 - Math.max(0, Math.cos(a)) * 26 * k], fR: [6 + s * 52, 180 - Math.max(0, -Math.cos(a)) * 26 * k], kL: -1, kR: -1, hL: [-62 + s * 44, -22], hR: [62 - s * 44, -22] } : { hL: [-72, -8 - s * 14], hR: [72, -8 + s * 14], fL: [-28, 180 - Math.max(0, s) * 30], fR: [28, 180 - Math.max(0, -s) * 30], rot: s * 0.018 }; };
const sit: Partial<Pose> = { fL: [-74, 74], fR: [74, 74], kL: 1, kR: -1, leg: 70 };
const kneel: Partial<Pose> = { fL: [-58, 96], fR: [58, 96], kL: 1, kR: -1, leg: 76 };
const hold = (x: number, y: number, s: number, h: P): P => [x + h[0] * s, y + h[1] * s];
const amirah = (g: G, o: Partial<Pose> & { x: number; y: number }) => person(g, { kind: "girl", brow: "flat", mouth: "flat", ...o });
const couple = (g: G, c: Ctx, x: number, y: number, s: number, old = false) => { const w = old ? c.u * 4 : 0; person(g, { back: true, x: x - 78 * s, y: y - Math.abs(Math.sin(w)) * 4, s, hair: old ? "#B9B4AA" : undefined, ...walk(w), hR: [80, -14] }); amirah(g, { back: true, x: x + 82 * s, y: y + 6 - Math.abs(Math.cos(w)) * 4, s: s * 0.95, scarf: old ? "#D9D2C4" : undefined, ...walk(w + 1.6), hL: [-84, -10] }); };
const motes = (g: G, c: Ctx, n: number, col = "#FFE07A") => { for (let i = 0; i < n; i++) { seed(i + 20); const k = (c.t * rr(0.05, 0.13) + rnd()) % 1; glow(g, rr(20, 1060) + Math.sin(c.t * 0.8 + i) * 40, lerp(1700, 150, k), 24, col, 0.9 * Math.sin(k * 3.14)); } };

const HILL = curve([[-170, 1590], [240, 1490], [640, 1190], [830, 940], [1260, 930]]), PEAK = curve([[-170, 1720], [260, 1560], [700, 1290], [1260, 900]]);
const ground = (h: P[], x: number) => { const i = Math.max(1, h.findIndex((p) => p[0] >= x)), [a, b] = [h[i - 1], h[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
const slope: Layer[] = [[0.4, (g) => { sky(g, "#56627a", "#c9a58c", 0.92, 1900); clouds(g, 11, 60, 900, "#3f4a60", 0.45); }], [1, (g) => { const h: P[] = [...HILL, [1260, 2200], [-170, 2200]]; obj(g, h, "#7d7450", 7, 0.95); hatch(g, h, 34, 0.18); for (let i = 0; i < 80; i++) { const x = rr(-150, 1240), y = 1640 + rr(0, 340); pen(g, curve([[x, y], [x + rr(6, 22), y - rr(16, 40)]]), 2.5, "#4a4428"); } obj(g, rect(872, 600, 190, 336), "#5a3a22", 7, 1); obj(g, rect(892, 624, 150, 312), "#8A6240", 5, 1); obj(g, oval(1020, 790, 10), C.gold, 4); glow(g, 967, 770, 300, "#FFE9A8", 0.4); }]];
const doorBg: Layer[] = [[0.7, (g) => { obj(g, all, "#4c4a5a", 0, 1); for (let r = 0; r < 26; r++) for (let q = -1; q < 8; q++) pen(g, rect(q * 170 + (r % 2) * 85 - 60, -240 + r * 78, 164, 72), 2.4, "#2a2833", true); }], [1, (g) => { obj(g, curve([[190, 1560], [190, 260], [300, 40], [540, -60], [780, 40], [890, 260], [890, 1560]], true, 40), "#2f2a30", 9, 1); obj(g, curve([[236, 1560], [236, 290], [330, 100], [540, 10], [750, 100], [844, 290], [844, 1560]], true, 40), "#7a4e2c", 7, 1); for (const x of [338, 440, 540, 640, 742]) pen(g, curve([[x, 110 - Math.abs(x - 540) * -0.35], [x, 1555]], false, 60), x === 540 ? 9 : 4); for (const y of [360, 860, 1340]) { obj(g, rect(236, y, 608, 48), "#4b4a50", 6, 1); for (let i = 0; i < 9; i++) obj(g, oval(272 + i * 67, y + 24, 9), C.grey, 3); } for (const x of [490, 590]) pen(g, oval(x, 960, 34, 42), 12, C.gold, true); obj(g, rect(-160, 1555, W + 320, 700), "#5b5450", 7, 1); for (let i = 0; i < 24; i++) pen(g, curve([[rr(-100, 1100), rr(1580, 1900)], [rr(-100, 1100), rr(1580, 1900)]].map((p, j) => (j ? [p[0], p[1]] : p)) as P[], false, 90), 1.2, "#3a3532"); }]];
const roomDay: Layer = [1, (g) => { room("#b9a47c", "#7a5636")(g); obj(g, rect(90, 300, 900, 620), "#5a3a22", 8, 1); obj(g, rect(122, 332, 836, 556), "#33483f", 5, 1); g.save(); g.globalAlpha = 0.12; for (let i = 0; i < 12; i++) { g.fillStyle = C.white; path(g, curve(oval(rr(180, 900), rr(380, 840), rr(60, 170), rr(12, 40), 9), true)); g.fill(); } g.restore(); obj(g, rect(160, 890, 760, 24), "#8A6240", 5, 1); obj(g, rect(210, 876, 60, 16), C.white, 3); }];

export const SCENES: Scene[] = [
  { ...stage(0, 4, "wide", [[0, "rest"], [0.35, "low"], [2.3, "heart"]]), cam: ({ u }) => [0, lerp(60, -80, easeInOut(prog(u, 0, 4))), lerp(1, 1.34, easeInOut(prog(u, 0, 4)))] },

  // his prayer: her name rises before his own
  { at: 4.0, cut: "bleed", cam: ({ u }) => [0, lerp(80, -10, E(u, 0, 7)), lerp(1.24, 1.04, E(u, 0, 7))], bg: [nightRoom, mat],
    act: (g, c) => {
      glow(g, 540, 1180, 460, "#FFE3A0", 0.4 + 0.05 * Math.sin(c.t * 2)); shadow(g, 540, 1440, 170);
      person(g, { x: 540, y: 1320, s: 1.25, ...sit, tilt: 0.04 * Math.sin(c.t), look: [0, -0.35], shut: true, brow: "sad", mouth: "smile", hL: [-30, -112], hR: [30, -112], eL: 1, eR: -1 });
      const a = E(c.t, 7.9, 9.8), b = E(c.t, 9.7, 11.2);
      const tag = (k: number, x: number, y: number, s: number, f: () => void) => { if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k * 2.5); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
      tag(b, 800, lerp(1080, 930, b), 0.5, () => { cloudBubble(g, 0, 0, 150, 112); person(g, { x: 0, y: 52, s: 0.32 }); });
      tag(a, 540, lerp(1060, 560, a), 1 + 0.03 * Math.sin(c.t * 3), () => { glow(g, 0, 0, 330, "#FFD98A", 0.9); cloudBubble(g, 0, 0, 190, 150); g.save(); g.beginPath(); g.ellipse(0, 0, 180, 140, 0, 0, 7); g.clip(); amirah(g, { x: 0, y: 178, s: 0.72, mouth: "smile", brow: "up" }); g.restore(); });
      motes(g, c, 12);
    } },

  stage(11.7, 14.75, "mid", [[11.7, "rest"], [12.2, "out"], [13.3, "low"]]),

  // Idlan
  { at: 14.75, cam: ({ u }) => [0, lerp(0, 24, prog(u, 0, 5.4)), lerp(1.14, 1.02, easeOut(prog(u, 0, 1.4))) + u * 0.012], bg: village,
    act: (g, c) => {
      const poor = E(c.t, 16.7, 17.2), alone = E(c.t, 18.6, 19.2);
      for (let i = 0; i < 4; i++) { const x = -260 + (c.t - 18.3) * 430 - i * 210; if (x > -200 && x < 1300) { shadow(g, x, 1400, 70); person(g, { kind: "guy", bald: true, top: "#3a3f4c", legs: "#2c3038", brow: "flat", mouth: "flat", look: [0.8, -0.2], x, y: 1190 - Math.abs(Math.sin(c.t * 7 + i)) * 6, s: 1.12, ...walk(c.t * 7 + i, true) }); } }
      shadow(g, 540, 1560, 130);
      person(g, { x: 540, y: 1290, s: 1.42, look: [lerp(0, -0.5, alone), lerp(0, 0.5, poor) - 0.2 * alone], tilt: 0.04 * Math.sin(c.t * 1.5), brow: poor > 0.5 ? "sad" : "up", mouth: poor > 0.5 ? "flat" : "smile", hL: [lerp(-70, -92, poor), lerp(-6, -10, poor)], hR: [lerp(lerp(118, 70, E(c.t, 16.1, 16.5)), 92, poor), lerp(lerp(-250 + Math.sin(c.t * 9) * 12, -6, E(c.t, 16.1, 16.5)), -10, poor)], eR: -1 });
      if (poor > 0.05) for (const d of [-1, 1]) solid(g, curve([[540 + d * 60, 1296], [540 + d * (60 + 62 * poor), 1290], [540 + d * (60 + 74 * poor), 1330], [540 + d * 58, 1330]], true, 10), "#F0E6CC", 5);
      brush(g, "Namanya...", 540, 560, 70, C.white, pop(c.t, 14.95, 1.6, 9) * (1 - prog(c.t, 18.2, 18.5)), -0.04); brush(g, "IDLAN", 540, 690, 190, "#F0C04A", pop(c.t, 15.72, 1.8, 8) * (1 - prog(c.t, 18.2, 18.5)), -0.04);
    } },

  stage(20.1, 22.85, "close", [[20.1, "heart"], [20.9, "up"]], { look: [0, 0.1] }),

  // HARAPAN: the lamp is lit
  { at: 22.85, cam: ({ u }) => [0, lerp(60, 0, easeOut(prog(u, 0, 1))), 1.05 + u * 0.03], bg: [[0.6, (g) => { obj(g, all, "#1d2536", 0, 1); for (let i = 0; i < 70; i++) { g.fillStyle = "#F8EFCF"; path(g, oval(rr(-120, 1200), rr(-200, 1500), rr(1.5, 4.5))); g.fill(); } }]],
    act: (g, c) => {
      const k = easeOut(prog(c.t, 22.92, 23.5)); glow(g, 540, 1000, 950 * k, "#F2A93B", 0.65 * k);
      person(g, { x: 540, y: 1420, s: 1.9, look: [0, 0.75], brow: "up", mouth: "smile", hL: [-32, -88], hR: [32, -88], eL: 1, eR: -1 });
      lamp(g, 540, 1130, 1.35, c.t, k); for (const d of [-1, 1]) solid(g, curve(oval(540 + d * 54, 1300, 38, 34, 10), true, 9), C.white, 8);
      brush(g, "HARAPAN", 540, 500, 170, "#F6CB57", pop(c.t, 22.95, 1.8, 8), -0.03); motes(g, c, 16);
    } },

  // he hands it to her
  { at: 25.9, cut: "bleed", cam: ({ u }) => [0, 0, 1.08 + u * 0.035], bg: [duskFar, openRoad],
    act: (g, c) => {
      const k = E(c.t, 26.3, 27.7), s = 1.28, y = 1290; for (const x of [300, 780]) shadow(g, x, 1530, 120);
      const lx = lerp(300 + 110 * s, 780 - 104 * s, k), ly = y - 92 * s - Math.sin(k * 3.14) * 24;
      amirah(g, { x: 780, y, s: s * 0.97, look: [-0.7, 0.3], tilt: -0.05, mouth: "smile", brow: "up", hL: [lerp(-60, -106, E(c.t, 26.5, 27.1)), lerp(-14, -96, E(c.t, 26.5, 27.1))], hR: [-46, -84] });
      person(g, { x: 300, y, s, look: [0.7, 0.1], tilt: 0.06, brow: "up", mouth: "smile", hL: [lerp(66, -66, E(c.t, 27.7, 28.4)), lerp(-88, -10, E(c.t, 27.7, 28.4))], hR: [lerp(112, k > 0.95 ? 80 : 140, k), -94], eR: 1, eL: c.t > 28 ? 1 : 1 });
      lamp(g, lx, ly, 0.95, c.t, 1); motes(g, c, 12);
    } },

  // the house, the children
  { at: 29.5, cut: "bleed", cam: ({ u }) => [0, lerp(-90, 40, E(u, 0, 3)), lerp(1.02, 1.16, E(u, 0, 4.2))], bg: [goldAir, [1, house(true)]],
    act: (g, c) => {
      const y = 1500; for (const x of [370, 710]) shadow(g, x, y + 200, 100);
      person(g, { x: 370, y, s: 1.08, brow: "up", mouth: "smile", tilt: 0.05 + 0.03 * Math.sin(c.t * 2), look: [0.5, 0.2], hL: [-66, -8], hR: [70, -10] }); amirah(g, { x: 710, y, s: 1.04, brow: "up", mouth: "smile", tilt: -0.05, look: [-0.5, 0.2], hL: [-70, -10], hR: [60, -20] });
      [[540, 0.6, "#C9793E", 32.55, "man"], [900, 0.5, "#D9A62E", 32.8, "girl"], [180, 0.52, "#5C7E8C", 33.05, "man"]].forEach(([x, s, top, at, kind], i) => { const k = pop(c.t, at as number, 2, 7); if (k <= 0) return; const j = Math.abs(Math.sin(c.t * 5 + i * 2)) * 34 * clamp(k), q = (s as number) * k; shadow(g, x as number, 1712, 56); person(g, { kind: kind as "man", x: x as number, y: 1705 - 185 * q - j, s: q, top: top as string, legs: kind === "girl" ? (top as string) : undefined, scarf: "#F3E6C6", brow: "up", mouth: "smile", open: 0.4, hL: [-120, -240], hR: [120, -240], eL: 1, eR: -1 }); });
      motes(g, c, 10);
    } },
  // growing old
  { at: 33.75, cut: "bleed", cam: ({ u }) => [0, lerp(20, -20, prog(u, 0, 3)), 1.12 - u * 0.03], bg: [dawnFar, [1, (g) => { field(g, 1180, "#a59a5c", 90); obj(g, curve([[70, 1500], [110, 1100], [60, 760], [130, 740], [170, 1080], [210, 1500]], true), C.wood, 7, 1); for (const [x, y, w, h] of [[-190, 760, 520, 330], [60, 640, 420, 300], [-150, 560, 420, 260]]) bush(g, x, y, w, h, "#7a8a52"); planks(g, 270, 1290, 600, 44, 1, "#A5774A"); planks(g, 290, 1120, 560, 40, 1, "#A5774A"); planks(g, 290, 1200, 560, 34, 1, "#A5774A"); for (const x of [320, 780]) planks(g, x, 1100, 32, 380, 1, "#6b4a2c"); }]],
    act: (g, c) => {
      const br = Math.sin(c.t * 1.8) * 0.02, f: Partial<Pose> = { fL: [-30, 168], fR: [30, 168], leg: 86 };
      person(g, { x: 460, y: 1268, s: 1.18, ...f, hair: "#C9C4B8", brow: "up", mouth: "smile", shut: c.u % 2.2 > 1.9, tilt: 0.12 + br, look: [0.4, 0.3], hL: [-46, -26], hR: [66, -44], eR: -1 }); amirah(g, { x: 672, y: 1268, s: 1.12, ...f, scarf: "#EFE6D2", brow: "up", mouth: "smile", shut: c.u % 2.2 < 0.2, tilt: -0.14 - br, look: [-0.4, 0.3], hL: [-70, -44], hR: [40, -30] });
      leaves(g, c.t, 10, 190, "#C98A3C", 300, 1500);
    } },

  // the night he almost gave up
  { at: 36.55, cut: "bleed", cam: ({ u }) => [lerp(-20, 20, prog(u, 0, 5.5)), lerp(-40, 60, E(u, 0, 5)), lerp(1.0, 1.25, E(u, 0, 5.4))], bg: [[0.85, (g) => { nightRoom[1](g); g.save(); g.globalAlpha = 0.45; g.fillStyle = "#161c2b"; g.fillRect(-160, -260, W + 320, H + 520); g.restore(); }]],
    act: (g, c) => {
      const lit = E(c.t, 40.7, 41.3); g.save(); g.beginPath(); g.rect(604, 424, 322, 422); g.clip(); rain(g, c.t, 0.9, "#B7C6D8"); g.restore();
      lamp(g, 230, 1330, 1.1, c.t, 0.16 + 0.12 * Math.sin(c.t * 9) * Math.sin(c.t * 5.3)); if (lit) glow(g, 640, 1390, 480 * lit, "#BFE0F0", 0.7 * lit);
      shadow(g, 500, 1530, 190); person(g, { x: 500, y: 1400, s: 1.3, rot: 0.03, tilt: lerp(0.24, 0.12, lit) + 0.015 * Math.sin(c.t * 2.2), shut: lit < 0.5, look: [lerp(0.1, 0.6, lit), 0.75], fL: [-46, 98], fR: [46, 98], kL: 1, kR: -1, leg: 92, hL: [-14, -44], hR: [18, -40], eL: 1, eR: -1, tear: c.u * 0.4 });
      g.save(); g.translate(720, 1500); g.rotate(-0.18 + (lit > 0 && c.t < 41.6 ? Math.sin(c.t * 70) * 0.04 : 0)); solid(g, rect(-44, -76, 88, 150), "#22252d", 7); solid(g, rect(-33, -60, 66, 116), lit > 0.4 ? "#DDF2F7" : "#3a4350", 3); if (lit > 0.4) heart(g, 0, -4, 17, 0); g.restore();
    } },
  // her two words
  { at: 42.0, cut: "bleed", cam: ({ u }) => [0, 0, 1.03 + u * 0.04], bg: [blank("#C98A5E", "#a55d3c")],
    act: (g, c) => { glow(g, 540, 1150, 760, "#FFE3A0", 0.7); amirah(g, { x: 540, y: 1640, s: 2.3, open: c.v * 0.8, brow: "up", mouth: "smile", tilt: 0.03 * Math.sin(c.t * 2), hL: [-22, -96], hR: [22, -96], hairWind: 0.2 * Math.sin(c.t * 2) });
      brush(g, "\"Idlan...", 540, 330, 96, C.white, pop(c.t, 42.2, 1.6, 9), -0.03); brush(g, "jangan", 540, 480, 150, "#F6CB57", pop(c.t, 43.2, 1.8, 8), -0.03); brush(g, "mengalah\"", 540, 640, 150, "#F6CB57", pop(c.t, 43.48, 1.8, 8), -0.03); motes(g, c, 10); } },

  stage(44.25, 48.65, "mid", [[44.25, "rest"], [44.95, "two"], [46.1, "low"], [47.2, "two"]]),

  // the note becomes a pillar
  { at: 48.65, cut: "bleed", cam: ({ t }) => { const k = E(t, 52.6, 54.6); return [0, lerp(160, -150, k), lerp(1.2, 1.0, k)]; }, bg: [[0.4, (g) => { sky(g, "#4b5870", "#d9b48a", 0.92, 1700); clouds(g, 10, -100, 1100, "#3c485e", 0.4); glow(g, 540, 300, 700, "#FFE3A0", 0.6); }], [1, (g) => field(g, 1560, "#7b7a56", 60)]],
    act: (g, c) => {
      const up = easeInOut(prog(c.t, 52.6, 54.3)), top = 1610 - up * 640, fall = prog(c.t, 48.8, 51.0), stand = E(c.t, 52.4, 53.6), shake = up > 0 && up < 1 ? Math.sin(c.t * 60) * 4 : 0;
      if (up > 0) { const x = 540 + shake, h = 1640 - top; solid(g, rect(x - 120, top + 40, 240, h), "#D9CCAC", 9); for (const q of [-76, -26, 26, 76]) pen(g, curve([[x + q, top + 50], [x + q, 1640]], false, 60), 5, "#7d715a"); solid(g, rect(x - 170, top, 340, 46), "#E8DCBC", 8); if (up > 0.5) { g.save(); g.beginPath(); g.rect(x - 116, top + 48, 232, h); g.clip(); g.save(); g.translate(x, top + 318); g.rotate(-1.571); brush(g, "jangan mengalah", 0, 0, 56, "#9C3A35", 1, 0, 0); g.restore(); g.restore(); } for (let i = 0; i < 8; i++) { seed(i); const k = (c.t * 1.4 + rnd()) % 1; g.save(); g.globalAlpha = (1 - k) * 0.7 * (up < 1 ? 1 : 0); solid(g, curve(oval(540 + rr(-220, 220) * (1 + k * 0.4), 1650 - k * 40, 20 + k * 46, 14 + k * 26, 9), true), "#CDBE9A", 3); g.restore(); } }
      const y = top - lerp(120, 262, stand); person(g, { x: 540 + shake, y, s: 1.4, tilt: lerp(0.26, -0.02, stand), look: [0, lerp(0.8, -0.3, stand)], brow: stand > 0.5 ? "up" : "sad", mouth: stand > 0.5 ? "smile" : "sad", shut: c.t < 50.9, fL: [lerp(-56, -36, stand), lerp(80, 180, stand)], fR: [lerp(56, 36, stand), lerp(80, 180, stand)], leg: 91.5, hL: [lerp(-34, -84, stand), lerp(-10, -20, stand)], hR: [lerp(34, 110, stand), lerp(-10, -270, stand)], eR: -1 });
      if (c.t < 52.7) { const x = 540 + Math.sin(fall * 9) * 190 * (1 - fall * 0.7), q = lerp(560, top - 210, easeOut(fall)); g.save(); g.translate(x, q); g.rotate(Math.sin(fall * 9 + 1) * 0.4 * (1 - fall)); solid(g, rect(-62, -42, 124, 84), "#FBF4DF", 6); pen(g, curve([[-60, -40], [0, 8], [60, -40]]), 4); heart(g, 0, 6, 13, 0); g.restore(); }
    } },

  stage(55.3, 59.4, "close", [[55.3, "rest"], [56.9, "heart"], [57.6, "low"]], (c) => ({ brow: "sad", tilt: 0.05 * Math.sin(c.t * 0.9) - 0.06 * E(c.t, 57.4, 58.2) })),

  // the lamp goes to someone else
  { at: 59.4, cam: ({ u, t }) => [lerp(0, 60, E(t, 60.9, 63)), lerp(20, 0, u / 5), 1.06 + u * 0.028], bg: [duskFar, openRoad],
    act: (g, c) => {
      const w = E(c.t, 59.6, 62.3), g2 = E(c.t, 62.5, 63.4), x = lerp(500, 660, w), y = 1190; shadow(g, 860, y + 205, 90); shadow(g, x, y + 205, 90);
      person(g, { kind: "guy", x: 872, y, s: 1.1, brow: "up", mouth: "smile", look: [-0.7, 0.2], hL: [lerp(-66, -96, g2), lerp(-10, -90, g2)], hR: [70, -8] });
      amirah(g, { x, y: y - Math.abs(Math.sin(c.t * 6)) * 5 * (w < 1 ? 1 : 0), s: 1.06, look: [0.7, 0.1], brow: "flat", mouth: "flat", tilt: 0.05, ...(w < 1 ? walk(c.t * 6, false, 0.8) : {}), hL: [-60, -12], hR: [96, -84], eR: 1, hairWind: -0.3 });
      lamp(g, lerp(x + 100, 872 - 98, g2), y - 88, 0.85, c.t, 1);
    },
    front: (g, c) => { person(g, { x: 230, y: 1700, s: 1.75, back: true, tilt: 0.05 + E(c.t, 61.5, 63) * 0.12, hL: [-74, 0], hR: [lerp(150, 76, E(c.t, 61.6, 62.6)), lerp(-200, -2, E(c.t, 61.6, 62.6))], eR: -1 }); leaves(g, c.t, 8, 260, "#8a6a3c", 300, 1500); } },

  // question from the stage, answer in the story, three times
  stage(64.3, 65.98, "low", [[64.3, "rest"], [64.5, "out"]], { brow: "angry" }),
  { at: 65.98, cam: ({ u }) => [0, 40, 1.1 + u * 0.08], bg: [duskFar, openRoad],
    act: (g, c) => { shadow(g, 760, 1475, 100); amirah(g, { back: true, x: 760, y: 1280, s: 1.18, hL: [-62, -14], hR: [62, -14], hairWind: 0.4 }); shadow(g, 330, 1500, 150); const r = Math.sin(c.t * 8) * 8; person(g, { x: 330, y: 1400, s: 1.28, ...kneel, rot: 0.08, look: [0.8, -0.4], open: 0.55 + 0.3 * Math.sin(c.t * 12), hL: [60, -128 + r], hR: [142, -166 - r], eL: 1, eR: 1, tear: c.u * 1.2 }); } },
  stage(67.05, 68.75, "side", [[67.05, "rest"], [67.25, "low"]], { brow: "angry" }),
  { at: 68.75, cam: ({ u }) => [0, 40, 1.1 + u * 0.08], bg: [[0.5, houseFar(false)], [1, house(true)]],
    act: (g, c) => { const b = 0.16 + 0.3 * E(c.t, 68.9, 69.5), ft = (x: number): P => [x * Math.cos(b) + 180 * Math.sin(b), 180 * Math.cos(b) - x * Math.sin(b)]; shadow(g, 420, 1700, 120); person(g, { x: 420, y: 1465, s: 1.28, rot: b, fL: ft(-30), fR: ft(30), tilt: 0.12, look: [0.3, 0.8], shut: true, hL: [36, -84], hR: [104, -84], eL: 1, eR: 1 });
      const hx = 420 + 1.28 * (104 * Math.cos(b) + 84 * Math.sin(b)), hy = 1465 + 1.28 * (104 * Math.sin(b) - 84 * Math.cos(b)); g.save(); g.translate(hx, hy); g.rotate(0.7); for (const a of [-0.35, 0, 0.35]) { const q: P = [Math.sin(a) * 104, -Math.cos(a) * 104]; pen(g, curve([[0, 20], q]), 6, "#4f6646"); solid(g, curve(oval(q[0], q[1], 24, 22, 8), true, 8), a ? C.rose : C.red, 5); } solid(g, poly([[-24, -30], [24, -30], [9, 24], [-9, 24]], 14), "#F3E6C6", 4); g.restore(); } },
  stage(70.15, 72.02, "low", [[70.15, "rest"], [70.35, "fist"]], { brow: "angry" }),
  { at: 72.02, cam: ({ u }) => [0, -20, 1.06 + u * 0.025], bg: slope,
    act: (g, c) => {
      const p = track(c.t, [[72.0, 0.1], [72.75, 0.66], [72.9, 0.66], [73.2, 0.16], [73.95, 0.84], [74.1, 0.84], [74.45, 0.24], [75.3, 0.9]])[0], x = lerp(130, 800, p), y = ground(HILL, x), down = (c.t > 72.88 && c.t < 73.22) || (c.t > 74.08 && c.t < 74.47);
      person(g, { x, y: y - 170, s: 0.98, rot: down ? -0.35 : 0.24, look: [0.8, -0.4], brow: "angry", open: down ? 0.8 : 0.2, ...(down ? { hL: [-120, -240], hR: [120, -230], eL: 1, eR: -1, fL: [-20, 160], fR: [70, 150] } : walk(c.t * 17, true, 1)) });
      if (down) for (let i = 0; i < 5; i++) { seed(i + c.boil); solid(g, curve(oval(x + rr(20, 140), y - rr(0, 60), rr(14, 34), rr(10, 22), 9), true), "#CDBE9A", 3); }
    } },

  // the door that stays shut
  { at: 75.2, cut: "bleed", cam: ({ u }) => [0, lerp(330, 0, E(u, 0.2, 4.6)), lerp(1.75, 1.0, E(u, 0.2, 4.6))], bg: doorBg,
    act: (g, c) => { const kn = c.t < 80.6 ? Math.max(0, Math.sin(c.t * 9)) : 0, tired = E(c.t, 79.9, 80.7); shadow(g, 540, 1722, 90); person(g, { x: 540, y: 1560, s: 0.88, back: true, tilt: tired * 0.16, hL: [lerp(-52, -72, tired), lerp(-190, -4, tired)], hR: [lerp(48, 72, tired), lerp(-226 - kn * 26, -4, tired)], eL: 1, eR: -1 }); if (kn > 0.75) for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.5; pen(g, curve([[582 + Math.cos(a) * 34, 1326 + Math.sin(a) * 34], [582 + Math.cos(a) * 68, 1326 + Math.sin(a) * 68]]), 6, C.white); } } },

  // he steps back, still glowing inside
  { at: 81.0, cam: ({ u }) => [0, lerp(-20, 50, u / 4), 1.0 + u * 0.035], bg: [[0.5, houseFar(true)], [0.75, house(true)]],
    act: (g, c) => { const s = 1.15 + c.u * 0.12, y = 1360 + c.u * 26, gl = E(c.t, 83.3, 84.2), b = 1 + 0.08 * Math.sin(c.t * 7); shadow(g, 540, y + 188 * s, 95 * s); person(g, { x: 540, y: y - Math.abs(Math.sin(c.u * 5)) * 6, s, look: [0, 0.8], tilt: 0.05 * Math.sin(c.u * 2.5), ...walk(c.u * 5) }); if (gl > 0) { glow(g, 540 - 14 * s, y - 100 * s, 240 * gl * b, "#FFB25A", 0.9 * gl); heart(g, 540 - 14 * s, y - 100 * s, 30 * s * gl * b, 1); } } },

  // opening the cage
  { at: 85.15, cut: "bleed", cam: ({ u, t }) => [lerp(0, 40, E(t, 87.4, 90)), lerp(60, -60, E(t, 87.4, 90)), 1.12 - 0.08 * E(u, 1.8, 5)], bg: [goldAir, [1, (g) => { field(g, 1430, "#a4a05e", 90); bush(g, 760, 1460, 460, 220, "#7f8f58"); }]],
    act: (g, c) => {
      const op = E(c.t, 86.4, 87.3), f = prog(c.t, 87.4, 91.6), x = 400, y = 1390, s = 1.38, [hx, hy] = hold(x, y, s, [112, -150]); shadow(g, x, y + 262, 130);
      person(g, { x, y, s, look: [lerp(0.6, 0.8, f), lerp(0.1, -1, E(c.t, 87.5, 88.6))], tilt: -0.1 * E(c.t, 87.5, 88.6) + 0.04, brow: c.t > 88.4 ? "up" : "sad", mouth: c.t > 88.4 ? "smile" : "flat", hL: [-66, -6], hR: [112, -150], eR: 1, tear: c.t > 89 ? c.u * 0.35 : undefined });
      const cx = hx + 20, cy = hy + 14; pen(g, curve([[cx - 12, cy + 10], [cx, cy - 12], [cx + 12, cy + 10]]), 7, C.gold); for (let i = 0; i <= 6; i++) { const q = (i / 6 - 0.5) * 2; if (op > 0.1 && i > 3 && i < 6) continue; pen(g, curve([[cx, cy + 10], [cx + q * 78, cy + 60], [cx + q * 92, cy + 210]]), 6, "#8A6240"); } for (const q of [62, 210]) pen(g, oval(cx, cy + q, q < 100 ? 78 : 94, 15, 20), 7, "#8A6240", true);
      if (op > 0.05) { const a = op * 1.5; for (const q of [0, 34, 68]) pen(g, curve([[cx + 88 + Math.sin(a) * q, cy + 74 - q * 0.1], [cx + 92 + Math.sin(a) * q, cy + 200 - q * 0.1]]), 6, "#8A6240"); for (const q of [74, 200]) pen(g, curve([[cx + 88, cy + q], [cx + 90 + Math.sin(a) * 68, cy + q - 7]]), 6, "#8A6240"); }
      const e = easeInOut(f), bx = lerp(cx, 900, e) + Math.sin(f * 6) * 60 * f, by = lerp(cy + 160, 330, e); if (f > 0) glow(g, bx, by, 240, "#FFF3C8", 0.8); bird(g, bx, by, 0.72 + f * 0.75, f > 0 ? c.t * 15 : 0.2, f > 0 ? -0.35 : 0);
    } },

  stage(91.85, 94.45, "close", [[91.85, "rest"], [92.2, "low"], [93.6, "heart"]], (c) => ({ brow: "sad", tilt: c.t > 93.5 ? Math.sin((c.t - 93.5) * 9) * 0.09 : 0.03, look: c.t > 93.5 ? [Math.sin((c.t - 93.5) * 9) * 0.35, 0.2] : [0.1, 0.1] })),

  // passing her house
  { at: 94.45, cut: "bleed", cam: ({ u }) => [lerp(-50, 20, E(u, 0, 5)), lerp(0, 50, E(u, 1, 5.5)), 1.04 + 0.16 * E(u, 1.5, 5.6)], bg: [[0.5, houseFar(true)], [1, house(true)]],
    act: (g, c) => { const w = prog(c.t, 94.45, 96.4), x = lerp(-120, 330, easeOut(w)), mv = 1 - w, h = E(c.t, 96.4, 97), y = 1520; g.save(); g.beginPath(); g.rect(750, 780, 160, 108); g.clip(); amirah(g, { x: 832, y: 1010, s: 0.62, look: [0.4, 0.2], mouth: "smile" }); g.restore(); pen(g, curve([[830, 780], [830, 890]]), 4); shadow(g, x, y + 240, 110); person(g, { x, y: y - Math.abs(Math.sin(c.t * 5)) * 6 * mv, s: 1.3, look: [0.75, -0.25], brow: "sad", tilt: 0.04 + h * 0.03, ...walk(c.t * 5, true, mv), hR: [lerp(66, -6, h), lerp(-16, -108, h)], eR: -1, tear: h > 0.5 ? c.u * 0.4 : undefined }); if (h > 0) glow(g, x - 6, y - 140, 180 + 20 * Math.sin(c.t * 7), "#FFB25A", 0.55 * h); } },
  { at: 100.05, cam: ({ u }) => [0, 0, 1.02 + u * 0.03], bg: [[0.4, houseFar(true)], [0.7, (g) => field(g, 1330, "#6d7055", 60)]],
    act: (g, c) => { const p = E(c.t, 101.3, 102); person(g, { x: 540, y: 1540, s: 2.1, shut: c.t > 101.5, look: [0, lerp(0.2, 0.5, p)], tilt: 0.05 * p + 0.02 * Math.sin(c.t * 1.5), brow: "sad", mouth: c.t > 101.8 ? "smile" : "flat", hL: [lerp(-84, -30, p), lerp(-10, -108, p)], hR: [lerp(84, 30, p), lerp(-10, -108, p)], eL: 1, eR: -1, tear: c.t > 102.2 ? c.u * 0.35 : undefined }); if (p > 0) glow(g, 540, 1300, 420 * p, "#FFE3A0", 0.5); motes(g, c, 14); } },

  // look at Idlan
  { ...stage(103.65, 107.05, "wide", [[103.65, "rest"], [104.3, "open"], [105.9, "point"]], { brow: "up" }), cam: ({ t }) => [lerp(0, 90, E(t, 105.8, 106.8)), lerp(-60, 210, E(t, 105.6, 106.7)), lerp(1.24, 1.1, E(t, 103.7, 105.6))],
    front: (g, c) => { crowd(g, c, true); const k = E(c.t, 105.9, 106.35); if (k > 0) { g.save(); const q = g.createLinearGradient(0, 200, 0, 1950); q.addColorStop(0, "#FFF0B800"); q.addColorStop(1, "#FFE9A8"); g.globalAlpha = 0.55 * k; g.fillStyle = q; path(g, [[760, -200], [820, -200], [960, 2000], [560, 2000]]); g.fill(); g.restore(); } person(g, { back: true, x: 756, y: 2090, s: 1.3, tilt: 0.02 * Math.sin(c.t * 2) }); } },
  // he stands up
  { at: 107.05, cam: ({ u }) => [0, lerp(120, 0, easeOut(prog(u, 0, 0.7))), lerp(1.24, 1.05, easeOut(prog(u, 0, 0.8)))], bg: [[0.6, (g) => { obj(g, all, "#2b2836", 0, 1); for (let i = 0; i < 9; i++) pen(g, curve([[-150 + i * 150, -250], [-150 + i * 150, 1100]], false, 60), 3); glow(g, 540, 700, 800, "#FFE9A8", 0.55); }], [0.9, (g) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const x = -20 + i * 186 + (r % 2) * 90, y = 1030 + r * 150; if (Math.abs(x - 540) < 120 && r > 0) continue; person(g, { kind: "guy", bald: true, x, y: y + 160, s: 0.9 + r * 0.1, top: ["#3a3f4c", "#4a3b42", "#3f4a44"][(i + r) % 3], legs: "#2c3038", brow: "flat", mouth: "flat", look: [x < 540 ? 0.7 : -0.7, -0.1], hL: [-40, -20], hR: [40, -20] }); } }]],
    act: (g, c) => { const k = easeOut(prog(c.u, 0.05, 0.6)); g.save(); const q = g.createLinearGradient(0, -200, 0, 1700); q.addColorStop(0, "#FFF6D0"); q.addColorStop(1, "#FFE9A800"); g.globalAlpha = 0.6; g.fillStyle = q; path(g, [[490, -260], [590, -260], [840, 1800], [240, 1800]]); g.fill(); g.restore(); person(g, { x: 540, y: lerp(1560, 1290, k), s: 1.55, brow: "angry", mouth: "flat", look: [0, -0.2], hL: [-98, -46], hR: [98, -46], eL: 1, eR: -1, hairWind: 0.3 * Math.sin(c.t * 9) }); },
    front: (g, c) => { for (let i = 0; i < 6; i++) { const x = -20 + i * 220; seed(i); solid(g, curve([[x - 118, 2050], [x - 96, 1740], [x, 1690], [x + 96, 1740], [x + 118, 2050]], true), "#17181f", 0); solid(g, oval(x + Math.sin(c.t + i) * 3, 1630, 74, 78), "#17181f", 0); } } },
  // study
  { at: 108.1, cam: ({ u }) => [0, 0, 1.06 + u * 0.05], bg: [[0.85, (g) => { room("#8a7a5e")(g); windowNight(g, 90, 380, 300, 400); for (let r = 0; r < 3; r++) { planks(g, 560, 560 + r * 200, 460, 24, 1, "#6b4a2c"); let x = 575; while (x < 980) { const w = rr(24, 46), h = rr(110, 160); obj(g, rect(x, 560 + r * 200 - h, w, h), [C.red, C.navy, C.sage, C.gold, "#7a5a6e"][Math.floor(rr(0, 5))], 4, 1); x += w + 3; } } }]],
    act: (g, c) => { person(g, { x: 500, y: 1300, s: 1.45, look: [0.1, 0.8], tilt: 0.06 + 0.02 * Math.sin(c.t * 4), brow: "flat", mouth: "flat", hL: [-80, -58], hR: [66 + Math.sin(c.t * 22) * 7, -48 + Math.cos(c.t * 17) * 3], eR: -1 }); lamp(g, 850, 1062, 1.05, c.t, 1); solid(g, poly([[60, 1236], [1020, 1236], [1100, 1330], [-20, 1330]]), "#A5774A", 8); solid(g, rect(20, 1330, 1040, 330), "#7a5230", 8); for (const d of [-1, 1]) { solid(g, curve([[500, 1222], [500 + d * 90, 1196], [500 + d * 184, 1216], [500 + d * 200, 1290], [500 + d * 96, 1268], [500, 1292]], true, 14), "#FBF4DF", 6); for (const q of [0, 18, 36]) pen(g, curve([[500 + d * 26, 1226 + q], [500 + d * 164, 1218 + q]]), 2.5); } solid(g, curve(oval(500 + 66 * 1.45 + Math.sin(c.t * 22) * 9, 1232, 27, 25, 9), true, 8), C.white, 6); pen(g, curve([[606 + Math.sin(c.t * 22) * 9, 1244], [650 + Math.sin(c.t * 22) * 9, 1150]]), 9, "#9C3A35"); solid(g, rect(130, 1190, 190, 44), C.red, 5); solid(g, rect(146, 1148, 164, 42), C.navy, 5); } },
  // the Arab lands
  { at: 109.5, cam: ({ u }) => [lerp(-40, 40, u / 2.4), 0, 1.06 + u * 0.03], bg: [[0.35, (g) => { sky(g, "#E0925A", "#FBE3AE", 0.85, 1300); glow(g, 780, 520, 480, "#FFF0B8", 1); g.fillStyle = "#FFF3C8"; path(g, oval(780, 520, 110)); g.fill(); pen(g, oval(780, 520, 110), 4, C.ink, true); }], [0.6, (g) => {
      for (const x of [130, 520]) { obj(g, rect(x, 560, 62, 640), "#EAD9B4", 5, 0.8); obj(g, rect(x - 14, 700, 90, 24), "#EAD9B4", 4, 0.8); obj(g, curve([[x - 6, 560], [x + 4, 500], [x + 31, 440], [x + 58, 500], [x + 68, 560]], true, 12), "#6f9a8a", 5, 1); pen(g, curve([[x + 31, 440], [x + 31, 396]]), 5); }
      obj(g, rect(200, 900, 312, 320), "#EAD9B4", 6, 0.8); obj(g, curve([[214, 900], [220, 780], [356, 660], [492, 780], [498, 900]], true, 16), "#6f9a8a", 6, 1); pen(g, curve([[356, 660], [356, 606]]), 5); for (const x of [250, 356, 462]) obj(g, curve([[x - 30, 1200], [x - 30, 1060], [x, 1010], [x + 30, 1060], [x + 30, 1200]], true, 12), "#7a5a3c", 4, 1);
      for (let i = 0; i < 6; i++) { const x = 640 + i * 90, h = rr(120, 260); obj(g, rect(x, 1210 - h, 86, h), "#DDBf8c", 5, 0.9); obj(g, rect(x + 28, 1210 - h + 34, 24, 36), "#6b4a2c", 3, 1); } }], [1, (g) => { obj(g, [...curve([[-170, 1260], [200, 1190], [620, 1250], [1250, 1180]]), [1250, 2200], [-170, 2200]], "#D9B070", 6, 0.9); obj(g, [...curve([[-170, 1500], [400, 1420], [900, 1500], [1250, 1440]]), [1250, 2200], [-170, 2200]], "#C99A58", 5, 0.8); palm(g, 960, 1330, 620, 40); palm(g, 90, 1330, 420, -30); }]],
    act: (g, c) => { const x = lerp(330, 600, prog(c.u, 0, 2.4)); g.save(); g.translate(lerp(-120, 1000, prog(c.u, 0, 2.2)), lerp(470, 220, prog(c.u, 0, 2.2))); g.rotate(-0.22); solid(g, curve([[-120, 6], [-90, -18], [70, -20], [120, 2], [80, 20], [-80, 22]], true), C.white, 6); solid(g, poly([[-20, 6], [30, 6], [-30, 76], [-54, 76]], 18), C.sage, 5); solid(g, poly([[-112, -8], [-78, -16], [-108, -60], [-130, -60]], 14), C.sage, 5); for (let i = 0; i < 5; i++) solid(g, oval(-40 + i * 26, -4, 6, 6, 7), C.navy, 0); g.restore(); shadow(g, x, 1560, 130); person(g, { x, y: 1310 - Math.abs(Math.sin(c.t * 7)) * 8, s: 1.36, pack: true, look: [0.6, -0.35], brow: "up", mouth: "smile", ...walk(c.t * 7, true), hR: [96, -262], eR: -1 }); } },
  // manners
  { at: 111.75, cam: ({ u }) => [0, 20, 1.1 + u * 0.05], bg: [[0.8, (g) => { room("#a98f66", "#7a5636")(g); obj(g, rect(330, 320, 420, 460), "#D9C79A", 7, 0.7); pen(g, curve([[540, 320], [540, 780]]), 6); for (const d of [-1, 1]) obj(g, curve([[540 + d * 230, 290], [540 + d * 130, 300], [540 + d * 170, 560], [540 + d * 220, 830], [540 + d * 250, 830]], true), C.red, 5, 0.9); }]],
    act: (g, c) => { const b = 0.12 + 0.36 * E(c.u, 0.05, 0.6), ft = (x: number): P => [x * Math.cos(b) + 180 * Math.sin(b), 180 * Math.cos(b) - x * Math.sin(b)]; planks(g, 640, 1310, 280, 40, 1, "#A5774A"); for (const x of [660, 880]) planks(g, x, 1350, 24, 200, 1, "#6b4a2c"); planks(g, 890, 1060, 26, 290, 1, "#6b4a2c"); shadow(g, 360, 1580, 120);
      person(g, { kind: "mum", x: 780, y: 1290, s: 1.18, fL: [-40, 190], fR: [30, 190], look: [-0.7, 0.4], brow: "up", mouth: "smile", tilt: -0.08, hL: [-118, -92], hR: [-90, -150], eL: 1, eR: 1 });
      person(g, { x: 370, y: 1345, s: 1.25, rot: b, fL: ft(-34), fR: ft(34), tilt: 0.16, look: [0.5, 0.6], shut: true, mouth: "smile", brow: "flat", hL: [98, -116], hR: [116, -128], eL: 1, eR: 1 }); } },
  // mending himself
  { at: 113.25, cam: ({ u }) => [0, 0, 1.04 + u * 0.05], bg: [blank("#B7A073", "#8A6240")],
    act: (g, c) => { const k = prog(c.u, 0.1, 1.1); person(g, { x: 540, y: 1560, s: 2.15, look: [0, 0.8], brow: "flat", mouth: "smile", tilt: 0.04, hL: [-62, -70], hR: [70 + Math.sin(c.u * 14) * 10, -120 + Math.cos(c.u * 14) * 16], eR: -1 }); glow(g, 540, 1370, 300 * k, "#FFD77A", 0.8); heart(g, 540, 1370, 112, 1 - k * 0.98); const a: P = [540 + 70 * 2.15 + Math.sin(c.u * 14) * 21, 1560 - 120 * 2.15 + Math.cos(c.u * 14) * 34]; for (let i = 0; i < Math.floor(k * 6); i++) pen(g, curve([[516, 1330 + i * 22], [566, 1322 + i * 22]]), 6, C.gold); pen(g, curve([[550, 1350 + k * 80], [620, 1330], a]), 3.5, C.gold); pen(g, curve([a, [a[0] - 52, a[1] + 34]]), 6, "#C9CED2"); } },

  stage(114.7, 117.42, "low", [[114.7, "rest"], [114.9, "fist"], [115.7, "open"], [116.4, "both"]], { brow: "angry" }),
  // madrasah
  { at: 117.42, cut: "bleed", cam: ({ u }) => [0, lerp(40, -20, easeOut(prog(u, 0, 1.6))), 1.14 - 0.1 * easeOut(prog(u, 0.6, 1.5))], bg: [dawnFar, [1, (g) => { field(g, 1290, "#9aa066", 80); road(g, 1290, "#D2BC8E", 90); obj(g, rect(130, 760, 820, 540), "#F0E3C2", 7, 0.6); obj(g, curve([[330, 760], [336, 620], [540, 440], [744, 620], [750, 760]], true, 20), "#6f9a8a", 7, 1); pen(g, curve([[540, 440], [540, 370]]), 6); for (const x of [120, 880]) { obj(g, rect(x, 640, 80, 660), "#F0E3C2", 6, 0.6); obj(g, curve([[x - 8, 640], [x + 4, 580], [x + 40, 520], [x + 76, 580], [x + 88, 640]], true, 12), "#6f9a8a", 5, 1); } for (const x of [290, 790]) obj(g, curve([[x - 56, 1200], [x - 56, 1010], [x, 930], [x + 56, 1010], [x + 56, 1200]], true, 14), "#7f98a0", 5, 1); obj(g, curve([[440, 1300], [440, 1040], [540, 930], [640, 1040], [640, 1300]], true, 16), "#F6CB57", 7, 1); glow(g, 540, 1130, 330, "#FFF0B8", 1); }]],
    act: (g, c) => { solid(g, rect(250, 790, 580, 112), "#5a3a22", 7); brush(g, "MADRASAH", 540, 848, 92, "#F6CB57", pop(c.t, 118.25, 1.8, 8), 0, 0.1); const y = lerp(1560, 1470, prog(c.u, 0, 2)); shadow(g, 540, y + 190, 90); person(g, { back: true, pack: true, x: 540, y: y - Math.abs(Math.sin(c.t * 6)) * 6, s: 1.0, ...walk(c.t * 6) }); } },
  // the three lessons
  { at: 119.35, cam: ({ u, t }) => [0, lerp(-30, 20, u / 6), 1.0 + u * 0.018 + 0.04 * E(t, 124, 125)], bg: [roomDay],
    act: (g, c) => { const ln = (s: string, y: number, at: number, z: number, col: string) => { const k = prog(c.t, at, at + 0.4); if (k <= 0) return; g.save(); g.beginPath(); g.rect(130, y - 90, 820 * k, 180); g.clip(); brush(g, s, 540, y, z, col, 1, -0.02, 0); g.restore(); };
      ln("SABAR", 440, 120.45, 116, "#F3EEDC"); ln("REDA", 600, 122.25, 116, "#F3EEDC"); ln("SIAPA DIRI KITA?", 764, 124.15, 90, "#F6CB57");
      const sh = E(c.t, 124, 124.6); shadow(g, 540, 1530, 190); person(g, { x: 540, y: 1410, s: 1.3, ...sit, look: [0, lerp(0.6, -0.6, sh)], brow: sh > 0.5 ? "up" : "flat", mouth: "smile", tilt: 0.04 * Math.sin(c.t * 1.6), hL: [-62, -30], hR: [lerp(62, -4, sh), lerp(-30, -108, sh)], eR: -1 });
      for (const d of [-1, 1]) pen(g, curve([[540 - d * 96, 1470], [540 + d * 96, 1600]], false, 40), 17, "#6b4a2c"); for (const d of [-1, 1]) solid(g, curve([[540, 1462], [540 + d * 76, 1430], [540 + d * 150, 1448], [540 + d * 158, 1500], [540 + d * 80, 1482], [540, 1508]], true, 12), "#FBF4DF", 6); lamp(g, 220, 1340, 1.0, c.t, 1); } },

  stage(125.7, 129.35, "mid", [[125.7, "rest"], [126.4, "heart"], [128.1, "up"]], { brow: "up", mouth: "smile" }),
  // climbing with his own lamp
  { at: 129.35, cut: "bleed", cam: ({ u }) => [lerp(-60, 40, u / 6), lerp(60, -40, u / 6), 1.12], bg: [[0.35, (g) => { sky(g, "#34435e", "#E2A878", 0.92, 1900); glow(g, 900, 900, 620, "#FFD98A", 0.8); clouds(g, 9, 100, 900, "#2c3950", 0.4); const m = curve([[-170, 1400], [100, 1010], [300, 1130], [520, 880], [760, 1100], [1250, 900], [1250, 1900], [-170, 1900]], true); obj(g, m, "#6d6d80", 4, 0.9); hatch(g, m, 28, 0.22); }], [1, (g) => { const h: P[] = [...PEAK, [1260, 2200], [-170, 2200]]; obj(g, h, "#6b6350", 7, 1); hatch(g, h, 30, 0.25); for (let i = 0; i < 12; i++) { const x = rr(-100, 1160), y = 1690 - x * 0.5 + rr(120, 500); obj(g, curve(oval(x, y, rr(24, 60), rr(16, 34), 8), true), C.grey, 4); } }]],
    act: (g, c) => { const x = lerp(230, 690, prog(c.u, 0, 6)), y = ground(PEAK, x) - 222, w = c.t * 5; person(g, { x, y: y - Math.abs(Math.sin(w)) * 6, s: 1.3, rot: 0.16, tilt: -0.08, look: [0.8, -0.4], brow: "angry", mouth: "flat", hairWind: -0.6 + 0.2 * Math.sin(c.t * 9), ...walk(w, true), hR: [118, -196], eR: -1, hL: [-84, -40] }); const cs = Math.cos(0.16), sn = Math.sin(0.16); lamp(g, x + 1.3 * (118 * cs + 196 * sn), y + 1.3 * (118 * sn - 196 * cs) + 6, 0.95, c.t, 1); leaves(g, c.t, 12, -420, "#8a7a5c", 400, 1500); } },
  // for himself
  { at: 135.4, cut: "bleed", cam: ({ u }) => [0, lerp(60, -40, E(u, 0, 2.8)), lerp(1.22, 1.0, E(u, 0, 2.8))], bg: [dawnFar, [1, (g) => { const h = curve([[-170, 1900], [150, 1650], [380, 1460], [540, 1420], [700, 1460], [940, 1660], [1250, 1880], [1250, 2300], [-170, 2300]], true); obj(g, h, "#6b6350", 8, 1); hatch(g, h, 28, 0.25); }]],
    act: (g, c) => { const k = E(c.u, 0.1, 0.8); for (let i = 0; i < 12; i++) { g.save(); g.beginPath(); g.rect(-400, -600, 1900, 2020); g.clip(); g.translate(540, 985); g.rotate(c.t * 0.12 + i * 0.5236); g.globalAlpha = 0.22 * k; g.fillStyle = "#FFF3C8"; path(g, [[-10, 170], [10, 170], [80, 1200], [-80, 1200]]); g.fill(); g.restore(); } const [hx, hy] = hold(540, 1190, 1.32, [lerp(80, 142, k), lerp(-10, -290, k)]); person(g, { x: 540, y: 1190, s: 1.32, brow: "up", mouth: "smile", shut: c.u > 1.4, look: [0, -0.3], tilt: -0.03, hL: [lerp(-74, -150, k), lerp(-10, -120, k)], hR: [lerp(80, 142, k), lerp(-10, -290, k)], eR: -1, eL: 1, hairWind: 0.4 * Math.sin(c.t * 5) }); lamp(g, hx, hy, 0.9, c.t, 1); motes(g, c, 14); } },

  // some walk with us to the end
  { at: 138.2, cut: "bleed", cam: ({ u }) => [0, lerp(20, 40, u / 5), 1.0 + u * 0.035], bg: [duskFar, openRoad], act: (g, c) => { const s = lerp(1.05, 0.72, prog(c.u, 0, 4.8)), y = lerp(1400, 1245, prog(c.u, 0, 4.8)); shadow(g, 540, y + 190 * s, 190 * s); couple(g, c, 540, y, s, true); leaves(g, c.t, 9, 180, "#C98A3C", 300, 1500); } },
  // some only teach us how to walk
  { at: 142.75, cut: "bleed", cam: ({ u }) => [lerp(0, 70, u / 5), 20, 1.06 + u * 0.02], bg: [dawnFar, openRoad],
    act: (g, c) => { const go = E(c.t, 145.2, 145.8), x = lerp(500, 600, prog(c.t, 142.8, 145.2)) + 150 * E(c.t, 145.4, 147.5), wob = (1 - go) * Math.sin(c.t * 5) * 0.09, ax = lerp(270, 370, prog(c.t, 142.8, 145.2)), fade = 1 - E(c.t, 146.0, 147.4) * 0.9, y = 1300; shadow(g, x, y + 235, 110);
      g.save(); g.globalAlpha = fade; amirah(g, { x: ax, y, s: 1.2, look: [0.7, 0.3], brow: "up", mouth: "smile", tilt: 0.05, ...(go < 0.1 ? walk(c.t * 4, false, 0.7) : {}), hL: [-60, -14], hR: [lerp(112, lerp(90, 120, 0.5 + 0.5 * Math.sin(c.t * 8)), go), lerp(-90, -240, go)], eR: -1 }); g.restore();
      person(g, { x, y: y - Math.abs(Math.sin(c.t * 5)) * 6, s: 1.28, rot: wob, look: [0.7, lerp(0.7, -0.2, go)], brow: go > 0.5 ? "up" : "sad", mouth: go > 0.5 ? "smile" : "flat", ...walk(c.t * 5, true, 0.75), ...(go < 0.6 ? { hL: [lerp(-84, -62, go), lerp(-70, -20, go)], hR: [120, -130 + wob * 400] } : {}) }); } },

  stage(147.6, 149.55, "mid", [[147.6, "heart"], [148.3, "pray"]], (c) => ({ brow: "sad", mouth: "smile", shut: c.t > 148.5, tilt: 0.02, look: [0, 0.2 + 0.5 * E(c.t, 148.3, 149)] })),
  // keep walking
  { at: 149.55, cut: "bleed", cam: ({ u }) => [0, lerp(60, 10, E(u, 0, 4)), lerp(1.16, 1.0, E(u, 0, 4))], bg: [dawnFar, openRoad],
    act: (g, c) => { const k = prog(c.u, 0, 4.4), s = lerp(1.3, 0.8, k), y = lerp(1420, 1255, k); shadow(g, 540, y + 190 * s, 95 * s); person(g, { back: true, pack: true, x: 540, y: y - Math.abs(Math.sin(c.t * 5)) * 6 * s, s, ...walk(c.t * 5), hR: [92, -60], eR: -1 }); lamp(g, 540 + 92 * s, y - 56 * s, 0.85 * s, c.t, 1); motes(g, c, 14); brush(g, "Teruskan", 540, 400, 124, C.white, pop(c.t, 150.15, 1.6, 8), -0.03); brush(g, "melangkah", 540, 550, 150, "#F6CB57", pop(c.t, 151.1, 1.6, 8), -0.03); } },
];

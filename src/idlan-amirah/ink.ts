// Pen-and-watercolour drawing kit on Canvas 2D: wobbly ink, paper washes, one IK stickman rig.
export type G = CanvasRenderingContext2D;
export type P = [number, number];
export const C = { paper: "#EFE5CC", white: "#FDFAF0", ink: "#1B1715", wood: "#8A6240", red: "#9C3A35", navy: "#1F2A3C", sage: "#8FA080", gold: "#D9A62E", blood: "#B3201E", khaki: "#B79C6E", grey: "#8D8A84", rose: "#C98A7C", dusk: "#6E7C92" };

let s = 1;
export const seed = (n: number) => { s = (n * 2654435761) >>> 0; };
export const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const rr = (a: number, b: number) => a + (b - a) * rnd();

/** Smooth curve through points */
export const curve = (pts: P[], closed = false, step = 16): P[] => {
  const n = pts.length, out: P[] = [];
  if (n < 3 && !closed) {
    const [a, b] = pts, k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let i = 0; i <= k; i++) out.push([a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k]);
    return out;
  }
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) {
      const u = j / k, f = (m: 0 | 1) => 0.5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u ** 3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
};
/** Straight-edged polygon, subdivided so that the wobble shows */
export const poly = (pts: P[], step = 40): P[] => pts.flatMap((a, i) => curve([a, pts[(i + 1) % pts.length]], false, step).slice(0, -1));
export const oval = (x: number, y: number, rx: number, ry = rx, n = 36): P[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * rx, y + Math.sin((i / n) * 6.2832) * ry]);
export const rect = (x: number, y: number, w: number, h: number): P[] => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

export const path = (g: G, p: P[], closed = true) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (closed) g.closePath(); };

/** Pen stroke with uneven pressure */
export const pen = (g: G, p: P[], w = 4, col = C.ink, closed = false, wob = 1.3) => {
  g.save(); g.strokeStyle = col; g.lineCap = g.lineJoin = "round";
  const q = closed ? [...p, p[0]] : p, a = rr(0, 6), b = rr(0, 6);
  const j = q.map(([x, y], i): P => [x + Math.sin(i * 0.37 + a) * wob + rr(-0.4, 0.4) * wob, y + Math.cos(i * 0.31 + b) * wob + rr(-0.4, 0.4) * wob]);
  if (closed) j[j.length - 1] = j[0];
  for (let i = 1; i < j.length; i++) {
    g.lineWidth = w * (0.82 + 0.28 * Math.sin(i * 0.45 + a) + rr(-0.06, 0.06));
    g.beginPath(); g.moveTo(...j[i - 1]); g.lineTo(...j[i]); g.stroke();
  }
  g.restore();
};
/** Transparent watercolour: uneven edge, pooled pigment at the rim */
export const wash = (g: G, p: P[], col: string, a = 0.7) => {
  g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = g.strokeStyle = col;
  for (let k = 0; k < 3; k++) { g.globalAlpha = a * 0.42; path(g, p.map(([x, y]) => [x + rr(-4, 4), y + rr(-4, 4)])); g.fill(); }
  path(g, p); g.clip();
  g.globalAlpha = a * 0.3; g.lineWidth = 16; path(g, p); g.stroke();
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  for (let k = 0; k < 7; k++) { g.globalAlpha = a * rr(0.05, 0.16); path(g, curve(oval(x0 + rnd() * w, y0 + rnd() * h, rr(0.1, 0.35) * w, rr(0.08, 0.3) * h, 9).map(([x, y]) => [x + rr(-18, 18), y + rr(-18, 18)]), true)); g.fill(); }
  g.restore();
};
/** Opaque object: hides what is behind it, then wash and outline */
export const obj = (g: G, p: P[], col: string, w = 4, a = 0.8) => {
  g.fillStyle = C.paper; path(g, p); g.fill(); wash(g, p, col, a); if (w) pen(g, p, w, C.ink, true);
};
/** Flat opaque fill for moving things (steady colour from frame to frame) */
export const solid = (g: G, p: P[], col: string, w = 6) => { g.fillStyle = col; path(g, p); g.fill(); if (w) pen(g, p, w, C.ink, true); };
export const hatch = (g: G, p: P[], gap = 16, a = 0.3, dir = 0.7) => {
  g.save(); path(g, p); g.clip(); g.globalAlpha = a;
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = y1 - y0;
  for (let x = x0 - h * dir; x < x1; x += gap * rr(0.7, 1.3)) pen(g, curve([[x, y1], [x + h * dir, y0]], false, 60), 1.8);
  g.restore();
};
export const heartPts = (x: number, y: number, r: number): P[] => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 6.2832; return [x + (r * 16 * Math.sin(a) ** 3) / 16, y - (r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16]; });
export const heart = (g: G, x: number, y: number, r: number, crack = 1) => {
  solid(g, heartPts(x, y, r), C.blood, Math.max(4, r * 0.09));
  g.save(); g.globalAlpha = 0.55; pen(g, curve([[x - r * 0.7, y - r * 0.35], [x - r * 0.55, y - r * 0.6], [x - r * 0.3, y - r * 0.62]]), r * 0.08, C.white); g.restore();
  const z: P[] = [[x + r * 0.02, y - r * 0.3], [x - r * 0.12, y - r * 0.05], [x + r * 0.12, y + r * 0.15], [x - r * 0.08, y + r * 0.42], [x + r * 0.04, y + r * 0.7]];
  const n = Math.max(2, Math.ceil(z.length * crack));
  if (crack > 0) for (let i = 1; i < n; i++) pen(g, curve([z[i - 1], z[i]]), r * 0.09);
  g.save(); g.translate(x + r * 0.42, y - r * 0.12); g.rotate(-0.6);
  solid(g, rect(-r * 0.36, -r * 0.13, r * 0.72, r * 0.26), "#E6CFA0", Math.max(3, r * 0.05)); solid(g, rect(-r * 0.12, -r * 0.13, r * 0.24, r * 0.26), "#F3E6C6", Math.max(2, r * 0.03)); g.restore();
};
export const drop = (g: G, x: number, y: number, r: number, col = C.blood) => solid(g, curve([[x, y - r * 1.9], [x + r * 0.75, y - r * 0.3], [x + r * 0.7, y + r * 0.55], [x, y + r], [x - r * 0.7, y + r * 0.55], [x - r * 0.75, y - r * 0.3]], true, 6), col, Math.max(2, r * 0.25));

// ---------- characters ----------
export type Pose = {
  kind?: "man" | "girl" | "dad" | "mum" | "speaker" | "guy"; top?: string; legs?: string; hair?: string; scarf?: string; bald?: boolean; pack?: boolean; /** raised fingers: [count, angle] */ fgL?: [number, number]; fgR?: [number, number]; x: number; y: number; s?: number; rot?: number; tilt?: number; flip?: boolean; back?: boolean;
  look?: P; hL?: P; hR?: P; fL?: P; fR?: P; eL?: number; eR?: number; kL?: number; kR?: number; leg?: number;
  brow?: "sad" | "angry" | "flat" | "up"; mouth?: "sad" | "flat" | "smile"; open?: number; shut?: boolean; tear?: number; hairWind?: number;
};
const joint = (a: P, b: P, l: number, bend: number): P => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, l * l - (d * d) / 4));
  return [(a[0] + b[0]) / 2 - (dy / d) * h * bend, (a[1] + b[1]) / 2 + (dx / d) * h * bend];
};
/** Elbow side: an arm that is raised or stretched out always hangs its elbow outwards or down */
const bend = (x: number, y: number, e: number) => { const k = Math.max(0, Math.min(1, Math.max((-150 - y) / 65, (x - 115) / 35))) * (x > 20 ? 1 : 0); return e + (1 - e) * k; };
const limb = (g: G, p: P[], w: number, col: string) => { const c = p.length > 2 ? [...curve([p[0], p[1]]).slice(0, -1), ...curve([p[1], p[2]])] : curve(p); pen(g, c, w + 11, C.ink, false, 0.8); g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; path(g, c, false); g.stroke(); g.restore(); };
const LOOK = { man: { top: "#94A885", leg: "#70593F" }, speaker: { top: "#2B3A56", leg: "#2B3A56" }, guy: { top: "#7A5A6E", leg: "#3d3a40" }, girl: { top: "#B4645A", leg: "#B4645A" }, dad: { top: "#34445E", leg: "#34445E" }, mum: { top: "#B98A78", leg: "#B98A78" } };

/** Origin = middle of the hips. Standing height: feet at y = +185, head centre at y = -262. */
export const person = (g: G, o: Pose) => {
  const { kind = "man", s: k = 1, rot = 0, tilt = 0, look = [0, 0], hL = [-78, -20], hR = [78, -20], fL = [-34, 180], fR = [34, 180], eL = 1, eR = -1, kL = 1, kR = -1, leg = 91.5, brow = "sad", mouth = "sad", open = 0, back = false, wind = 0 } = { ...o, wind: o.hairWind ?? 0 };
  const L = { top: o.top ?? LOOK[kind].top, leg: o.legs ?? LOOK[kind].leg }, HAIR = o.hair ?? (kind === "guy" ? "#4A3020" : "#2A2220"), SCARF = o.scarf ?? "#E3C1A6", female = kind === "girl" || kind === "mum", long = kind !== "man";
  g.save(); g.translate(o.x, o.y); g.scale(o.flip ? -k : k, k); g.rotate(rot);
  const hipL: P = [-22, 0], hipR: P = [22, 0], shL: P = [-50, -160], shR: P = [50, -160];
  const shoe = (f: P, d: number) => solid(g, curve([[f[0] - 17 * d, f[1] + 4], [f[0] - 14 * d, f[1] - 13], [f[0] + 12 * d, f[1] - 13], [f[0] + 25 * d, f[1] + 3], [f[0] + 14 * d, f[1] + 11], [f[0] - 13 * d, f[1] + 11]], true, 8), female ? C.red : "#4A342A", 5);
  // legs
  if (female) {
    shoe(fL, -1); shoe(fR, 1);
    const b = Math.max(fL[1], fR[1]) - 14;
    solid(g, curve([[-46, 0], [46, 0], [Math.max(52, fR[0] + 22), b * 0.55], [fR[0] + 28, b], [(fL[0] + fR[0]) / 2, b + 5], [fL[0] - 28, b], [Math.min(-52, fL[0] - 22), b * 0.55]], true), L.leg, 6);
    for (const q of [-0.4, 0.35]) pen(g, curve([[q * 40, 60], [q * 70 + (fL[0] + fR[0]) / 2, b - 8]]), 2.5);
  } else {
    limb(g, [hipL, joint(hipL, fL, leg, kL), fL], 34, L.leg); limb(g, [hipR, joint(hipR, fR, leg, kR), fR], 34, L.leg);
    shoe(fL, -1); shoe(fR, 1);
  }
  const arm = (a: P, h: P, e: number, fg?: [number, number]) => {
    const m = joint(a, h, 82, e);
    if (long) { const q: P = [m[0] + (h[0] - m[0]) * 0.82, m[1] + (h[1] - m[1]) * 0.82]; pen(g, curve([m, h]), 13); limb(g, [a, m, q], 27, L.top); }
    else { pen(g, [...curve([a, m]), ...curve([m, h])], 13); limb(g, [a, [a[0] + (m[0] - a[0]) * 0.62, a[1] + (m[1] - a[1]) * 0.62]], 34, L.top); }
    if (fg) for (let i = 0; i < fg[0]; i++) { const q = fg[1] + (i - (fg[0] - 1) / 2) * 0.42, a0: P = [h[0] + Math.cos(q) * 10, h[1] + Math.sin(q) * 10], b0: P = [h[0] + Math.cos(q) * 44, h[1] + Math.sin(q) * 44]; pen(g, curve([a0, b0]), 18, C.ink, false, 0.5); pen(g, curve([a0, b0]), 9, C.white, false, 0.5); }
    solid(g, curve(oval(h[0], h[1], 19, 18, 9), true, 8), C.white, 5.5);
    if (!back) { const d = Math.atan2(h[1] - m[1], h[0] - m[0]); pen(g, curve([[h[0] + Math.cos(d) * 6, h[1] + Math.sin(d) * 6], [h[0] + Math.cos(d) * 17, h[1] + Math.sin(d) * 17]]), 3); }
  };
  if (back) { arm(shL, hL, bend(-hL[0], hL[1], -eL) * -1, o.fgL); arm(shR, hR, bend(hR[0], hR[1], eR), o.fgR); }
  if (o.pack && !back) for (const d of [-1, 1]) solid(g, curve([[d * 40, -180], [d * 76, -150], [d * 74, -30], [d * 40, -10]], true), "#6B4A2C", 6);
  // torso
  const hem = kind === "dad" ? 48 : female ? 70 : 12, hw = female ? 62 : 48;
  pen(g, curve([[0, -165], [0, -205]]), 14);
  solid(g, curve([[-30, -186], [30, -186], [60, -168], [54, -90], [hw, hem], [0, hem + 5], [-hw, hem], [-54, -90], [-60, -168]], true), L.top, 7);
  g.save(); g.globalAlpha = 0.16; g.fillStyle = C.ink; path(g, curve([[20, -180], [58, -166], [52, -90], [hw - 3, hem - 3], [18, hem], [34, -80]], true)); g.fill(); g.restore();
  if (!back) {
    if (kind === "man") { pen(g, curve([[-24, -186], [0, -158], [24, -186]]), 5); pen(g, curve([[0, -156], [1, 8]]), 3.5); for (const y of [-120, -80, -40]) solid(g, oval(9, y, 4, 4, 7), C.white, 2.5); solid(g, rect(-40, -128, 24, 26), "#9DAE8D", 3); }
    if (kind === "speaker") { solid(g, poly([[-24, -188], [0, -84], [24, -188]]), C.white, 4); solid(g, poly([[-9, -166], [9, -166], [13, -100], [0, -84], [-13, -100]], 12), C.red, 3.5); pen(g, curve([[0, -84], [0, 8]]), 4); for (const d of [-1, 1]) solid(g, poly([[d * 24, -188], [d * 42, -150], [d * 32, -138], [d * 2, -82]], 18), "#22304a", 4); solid(g, oval(8, -56, 4.5, 4.5, 7), C.gold, 2.5); solid(g, poly([[34, -128], [50, -132], [48, -116], [36, -112]], 9), C.white, 3); }
    if (kind === "guy") { pen(g, curve([[-22, -186], [0, -166], [22, -186]]), 5); for (const y of [-120, -70, -20]) pen(g, curve([[-52, y], [50, y]]), 3, "#4d3546"); }
    if (o.pack) for (const d of [-1, 1]) pen(g, curve([[d * 28, -184], [d * 40, -120], [d * 46, -60]]), 11, "#6B4A2C");
    if (kind === "dad") { pen(g, curve([[0, -186], [0, -110]]), 4); for (const y of [-165, -142, -120]) solid(g, oval(0, y, 4.5, 4.5, 7), C.gold, 2.5); }
    if (female) { pen(g, curve([[-20, -186], [0, -170], [20, -186]]), 4); seed(7); for (let i = 0; i < 12; i++) { const x = rr(-40, 40), y = rr(-140, 55); solid(g, oval(x, y, 5, 5, 6), kind === "girl" ? "#E9C9A6" : "#EBD9B4", 0); } }
  }
  if (o.pack && back) { solid(g, curve([[-44, -166], [44, -166], [54, -60], [46, 0], [-46, 0], [-54, -60]], true), "#8A6240", 6); solid(g, rect(-30, -70, 60, 48), "#6B4A2C", 5); }
  if (kind === "dad") { solid(g, rect(-50, -28, 100, 72), "#7C2F2B", 5); for (const y of [-10, 10, 28]) pen(g, curve([[-46, y], [46, y]]), 3, C.gold); }
  if (!back) { arm(shL, hL, bend(-hL[0], hL[1], -eL) * -1, o.fgL); arm(shR, hR, bend(hR[0], hR[1], eR), o.fgR); }
  // head
  g.translate(0, -200); g.rotate(tilt); g.translate(0, -62);
  const r = 74, [lx, ly] = [look[0] * 20, look[1] * 14];
  if (kind === "mum") solid(g, oval(0, -78, 36, 30), "#2A2220", 5);
  const veil = kind === "girl", vw = wind * 26;
  if (veil) { solid(g, curve([[-84, 8], [-70, -56], [0, -90], [70, -56], [84, 8], [80, 70], [92 + vw, 128], [30, 158], [0, 172], [-30, 158], [-92 + vw, 128], [-80, 70]], true), SCARF, 7); for (const q of [-1, 1]) pen(g, curve([[q * 40, 74], [q * 26, 112], [q * 6 + vw * 0.3, 150]]), 3, "#8a6a58"); }
  if (veil && !back) solid(g, curve(oval(0, 6, 62, 64, 16), true, 10), C.white, 6);
  else if (!veil) solid(g, curve(oval(0, 0, r, r, 16), true, 10), C.white, 8);
  if (back) {
    if (veil) pen(g, curve([[0, -60], [4, 20], [0 + vw * 0.5, 130]]), 3, "#8a6a58");
    else if (!o.bald && kind !== "dad") hairBack(g, HAIR);
    if (kind === "speaker") songkok(g);
  } else {
    // face
    const ex = 25;
    for (const d of [-1, 1]) {
      if (o.shut) pen(g, curve([[lx + d * ex - 13, ly - 2], [lx + d * ex, ly + 7], [lx + d * ex + 13, ly - 2]], false, 5), 6); else { g.fillStyle = C.ink; path(g, oval(lx + d * ex, ly, 7.5, 12)); g.fill(); }
      const a = brow === "sad" ? -11 : brow === "angry" ? 12 : 0, up = brow === "up" ? -10 : 0;
      pen(g, curve([[lx + d * (ex - 14), ly - 27 + a + up], [lx + d * (ex + 15), ly - 27 - a * 0.7 + up]]), 6.5);
    }
    const my = ly + 34;
    if (open > 0.12) { solid(g, oval(lx, my + 3, 12 + open * 6, 4 + open * 17), "#4A1512", 5.5); }
    else pen(g, curve(mouth === "smile" ? [[lx - 21, my - 4], [lx, my + 9], [lx + 21, my - 4]] : mouth === "flat" ? [[lx - 16, my + 1], [lx + 16, my + 1]] : [[lx - 19, my + 9], [lx, my - 3], [lx + 19, my + 9]], false, 7), 6);
    if (o.tear !== undefined) { const u = o.tear % 1; solid(g, oval(lx + ex + 7 + u * 6, ly + 17 + u * 38, 6, 9, 10), "#A9C3D6", 3); }
    if (kind === "dad") solid(g, curve([[lx - 30, my - 2], [lx - 12, my - 17], [lx, my - 11], [lx + 12, my - 17], [lx + 30, my - 2], [lx, my - 5]], true, 8), "#2A2220", 3);
    if (!o.bald && (kind === "man" || kind === "guy")) hairMan(g, wind, HAIR);
    if (kind === "speaker") { solid(g, curve([[-76, 6], [-77, -34], [-60, -44], [-60, -6]], true, 9), HAIR, 4); solid(g, curve([[76, 6], [77, -34], [60, -44], [60, -6]], true, 9), HAIR, 4); songkok(g); }
    if (kind === "mum") { solid(g, curve([[-76, 4], [-66, -48], [0, -82], [66, -48], [76, 4], [48, -36], [0, -52], [-48, -36]], true, 10), "#2A2220", 6); for (const d of [-1, 1]) solid(g, oval(d * 74, 28, 7, 10, 8), C.gold, 3.5); }
  }
  if (kind === "dad") { solid(g, poly([[-68, -34], [-60, -98], [60, -98], [68, -34]], 20), "#211D22", 7); pen(g, curve([[-56, -80], [54, -80]]), 2.5, "#77707a"); }
  g.restore();
};
const songkok = (g: G) => { solid(g, poly([[-70, -34], [-61, -104], [61, -104], [70, -34]], 20), "#1E1B22", 7); pen(g, curve([[-56, -88], [54, -88]]), 2.5, "#77707a"); };
const hairMan = (g: G, w: number, col: string) => { const d = w * 14; solid(g, poly([[-76, 6], [-80, -30], [-66, -62], [-52 + d, -92], [-34, -80], [-12 + d, -106], [6, -86], [34 + d, -102], [42, -78], [66 + d, -76], [66, -52], [80, -30], [75, 4], [58, -32], [40, -26], [26, -46], [6, -32], [-12, -48], [-30, -28], [-46, -42], [-58, -22]], 22), col, 6); };
const hairBack = (g: G, col: string) => solid(g, poly([[-77, 20], [-82, -28], [-66, -62], [-52, -92], [-34, -82], [-12, -106], [6, -86], [34, -102], [42, -80], [66, -76], [66, -56], [82, -28], [77, 20], [62, 50], [40, 58], [20, 76], [0, 64], [-22, 76], [-40, 58], [-62, 50]], 22), col, 6);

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
  kind?: "man" | "star" | "girl" | "dad" | "mum"; x: number; y: number; s?: number; rot?: number; tilt?: number; flip?: boolean; back?: boolean;
  look?: P; hL?: P; hR?: P; fL?: P; fR?: P; eL?: number; eR?: number; kL?: number; kR?: number; leg?: number;
  brow?: "sad" | "angry" | "flat" | "up"; mouth?: "sad" | "flat" | "smile"; open?: number; shut?: boolean; tear?: number; hairWind?: number;
};
const joint = (a: P, b: P, l: number, bend: number): P => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, l * l - (d * d) / 4));
  return [(a[0] + b[0]) / 2 - (dy / d) * h * bend, (a[1] + b[1]) / 2 + (dx / d) * h * bend];
};
const limb = (g: G, p: P[], w: number, col: string) => { const c = p.length > 2 ? [...curve([p[0], p[1]]).slice(0, -1), ...curve([p[1], p[2]])] : curve(p); pen(g, c, w + 11, C.ink, false, 0.8); g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; path(g, c, false); g.stroke(); g.restore(); };
const LOOK = { man: { top: "#94A885", leg: "#70593F" }, star: { top: "#DDAE3B", leg: "#DDAE3B" }, girl: { top: "#A8423C", leg: "#A8423C" }, dad: { top: "#34445E", leg: "#34445E" }, mum: { top: "#B98A78", leg: "#B98A78" } };

/** Origin = middle of the hips. Standing height: feet at y = +185, head centre at y = -262. */
export const person = (g: G, o: Pose) => {
  const { kind = "man", s: k = 1, rot = 0, tilt = 0, look = [0, 0], hL = [-78, -20], hR = [78, -20], fL = [-34, 180], fR = [34, 180], eL = 1, eR = -1, kL = 1, kR = -1, leg = 91.5, brow = "sad", mouth = "sad", open = 0, back = false, wind = 0 } = { ...o, wind: o.hairWind ?? 0 };
  const L = LOOK[kind], female = kind === "girl" || kind === "mum", long = kind !== "man";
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
  const arm = (a: P, h: P, e: number) => {
    const m = joint(a, h, 82, e);
    if (long) { const q: P = [m[0] + (h[0] - m[0]) * 0.82, m[1] + (h[1] - m[1]) * 0.82]; pen(g, curve([m, h]), 13); limb(g, [a, m, q], 27, L.top); }
    else { pen(g, [...curve([a, m]), ...curve([m, h])], 13); limb(g, [a, [a[0] + (m[0] - a[0]) * 0.62, a[1] + (m[1] - a[1]) * 0.62]], 34, L.top); }
    solid(g, curve(oval(h[0], h[1], 19, 18, 9), true, 8), C.white, 5.5);
    if (!back) { const d = Math.atan2(h[1] - m[1], h[0] - m[0]); pen(g, curve([[h[0] + Math.cos(d) * 6, h[1] + Math.sin(d) * 6], [h[0] + Math.cos(d) * 17, h[1] + Math.sin(d) * 17]]), 3); }
  };
  if (back) { arm(shL, hL, eL); arm(shR, hR, eR); }
  if (kind === "girl" && !back) hairLong(g, tilt, wind);
  // torso
  const hem = kind === "dad" ? 48 : female ? 70 : 12, hw = female ? 62 : 48;
  pen(g, curve([[0, -165], [0, -205]]), 14);
  solid(g, curve([[-30, -186], [30, -186], [60, -168], [54, -90], [hw, hem], [0, hem + 5], [-hw, hem], [-54, -90], [-60, -168]], true), L.top, 7);
  g.save(); g.globalAlpha = 0.16; g.fillStyle = C.ink; path(g, curve([[20, -180], [58, -166], [52, -90], [hw - 3, hem - 3], [18, hem], [34, -80]], true)); g.fill(); g.restore();
  if (!back) {
    if (kind === "man") { pen(g, curve([[-24, -186], [0, -158], [24, -186]]), 5); pen(g, curve([[0, -156], [1, 8]]), 3.5); for (const y of [-120, -80, -40]) solid(g, oval(9, y, 4, 4, 7), C.white, 2.5); solid(g, rect(-40, -128, 24, 26), "#9DAE8D", 3); }
    if (kind === "star") { solid(g, poly([[-20, -186], [0, -100], [20, -186]]), C.white, 4); solid(g, poly([[-13, -178], [0, -168], [13, -178], [13, -160], [0, -168], [-13, -160]], 9), C.red, 3); pen(g, curve([[0, -100], [0, 8]]), 4); pen(g, curve([[-22, -186], [-34, -140], [0, -96], [34, -140], [22, -186]]), 4.5); }
    if (kind === "dad") { pen(g, curve([[0, -186], [0, -110]]), 4); for (const y of [-165, -142, -120]) solid(g, oval(0, y, 4.5, 4.5, 7), C.gold, 2.5); }
    if (female) { pen(g, curve([[-20, -186], [0, -170], [20, -186]]), 4); seed(7); for (let i = 0; i < 12; i++) { const x = rr(-40, 40), y = rr(-140, 55); solid(g, oval(x, y, 5, 5, 6), kind === "girl" ? "#E9C9A6" : "#EBD9B4", 0); } }
  }
  if (kind === "dad") { solid(g, rect(-50, -28, 100, 72), "#7C2F2B", 5); for (const y of [-10, 10, 28]) pen(g, curve([[-46, y], [46, y]]), 3, C.gold); }
  if (!back) { arm(shL, hL, eL); arm(shR, hR, eR); }
  // head
  g.translate(0, -200); g.rotate(tilt); g.translate(0, -62);
  const r = 74, [lx, ly] = [look[0] * 20, look[1] * 14];
  if (kind === "mum") solid(g, oval(0, -78, 36, 30), "#2A2220", 5);
  solid(g, curve(oval(0, 0, r, r, 16), true, 10), C.white, 8);
  if (back) {
    if (kind === "girl") { const w = wind * 34; solid(g, curve([[-78, 10], [-70, -50], [0, -84], [70, -50], [78, 10], [74 + w, 100], [50 + w * 1.4, 170], [0 + w * 1.6, 182], [-50 + w * 1.4, 168], [-74 + w, 100]], true), "#2A2220", 7); g.save(); g.globalAlpha = 0.4; for (const q of [-40, 0, 36]) pen(g, curve([[q * 0.6, -50], [q, 40], [q + w, 150]]), 3, "#8a7a70"); g.restore(); }
    else hairBack(g);
  } else {
    // face
    const ex = 25;
    for (const d of [-1, 1]) {
      if (kind === "star") { solid(g, rect(lx + d * 29 - 23, ly - 14, 46, 28), "#1B1715", 5); pen(g, curve([[lx + d * 29 - 12, ly + 6], [lx + d * 29 + 2, ly - 8]]), 3, C.white); continue; }
      if (o.shut) pen(g, curve([[lx + d * ex - 13, ly - 2], [lx + d * ex, ly + 7], [lx + d * ex + 13, ly - 2]], false, 5), 6); else { g.fillStyle = C.ink; path(g, oval(lx + d * ex, ly, 7.5, 12)); g.fill(); }
      const a = brow === "sad" ? -11 : brow === "angry" ? 12 : 0, up = brow === "up" ? -10 : 0;
      pen(g, curve([[lx + d * (ex - 14), ly - 27 + a + up], [lx + d * (ex + 15), ly - 27 - a * 0.7 + up]]), 6.5);
    }
    if (kind === "star") pen(g, curve([[lx - 8, ly - 5], [lx + 8, ly - 5]]), 6);
    const my = ly + 34;
    if (open > 0.12) { solid(g, oval(lx, my + 3, 12 + open * 6, 4 + open * 17), "#4A1512", 5.5); }
    else pen(g, curve(mouth === "smile" ? [[lx - 21, my - 4], [lx, my + 9], [lx + 21, my - 4]] : mouth === "flat" ? [[lx - 16, my + 1], [lx + 16, my + 1]] : [[lx - 19, my + 9], [lx, my - 3], [lx + 19, my + 9]], false, 7), 6);
    if (o.tear !== undefined) { const u = o.tear % 1; solid(g, oval(lx + ex + 7 + u * 6, ly + 17 + u * 38, 6, 9, 10), "#A9C3D6", 3); }
    if (kind === "dad") solid(g, curve([[lx - 30, my - 2], [lx - 12, my - 17], [lx, my - 11], [lx + 12, my - 17], [lx + 30, my - 2], [lx, my - 5]], true, 8), "#2A2220", 3);
    if (kind === "man" || kind === "star") hairMan(g, wind);
    if (kind === "girl") { solid(g, curve([[-77, 18], [-74, -40], [-30, -80], [30, -80], [74, -40], [77, 18], [58, -14], [24, -44], [4, -50], [-30, -36], [-60, -8]], true, 10), "#2A2220", 6); solid(g, oval(56, -46, 15, 15, 9), C.rose, 4); }
    if (kind === "mum") { solid(g, curve([[-76, 4], [-66, -48], [0, -82], [66, -48], [76, 4], [48, -36], [0, -52], [-48, -36]], true, 10), "#2A2220", 6); for (const d of [-1, 1]) solid(g, oval(d * 74, 28, 7, 10, 8), C.gold, 3.5); }
  }
  if (kind === "dad") { solid(g, poly([[-68, -34], [-60, -98], [60, -98], [68, -34]], 20), "#211D22", 7); pen(g, curve([[-56, -80], [54, -80]]), 2.5, "#77707a"); }
  g.restore();
};
const hairLong = (g: G, tilt: number, wind: number) => { g.save(); g.translate(0, -200); g.rotate(tilt); g.translate(0, -62); const w = wind * 34; solid(g, curve([[-80, 0], [-60, -60], [60, -60], [80, 0], [84 + w, 90], [62 + w * 1.5, 160], [w, 130], [-62 + w * 1.5, 160], [-84 + w, 90]], true), "#2A2220", 7); g.restore(); };
const hairMan = (g: G, w: number) => { const d = w * 14; solid(g, poly([[-76, 6], [-80, -30], [-66, -62], [-52 + d, -92], [-34, -80], [-12 + d, -106], [6, -86], [34 + d, -102], [42, -78], [66 + d, -76], [66, -52], [80, -30], [75, 4], [58, -32], [40, -26], [26, -46], [6, -32], [-12, -48], [-30, -28], [-46, -42], [-58, -22]], 22), "#2A2220", 6); };
const hairBack = (g: G) => solid(g, poly([[-77, 20], [-82, -28], [-66, -62], [-52, -92], [-34, -82], [-12, -106], [6, -86], [34, -102], [42, -80], [66, -76], [66, -56], [82, -28], [77, 20], [62, 50], [40, 58], [20, 76], [0, 64], [-22, 76], [-40, 58], [-62, 50]], 22), "#2A2220", 6);

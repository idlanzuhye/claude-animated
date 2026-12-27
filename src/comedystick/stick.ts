import { clamp } from "../lib/film";

export const INK = "#17120F";

export type Eyes = "biasa" | "separuh" | "beliak" | "pejam" | "pusar" | "gembira";
/** a i o = vowels, m = closed while talking; the rest are moods for when nobody speaks */
export type Mouth = "a" | "i" | "o" | "m" | "senyum" | "sengih" | "rata" | "masam";
export type Look = {
  skin: string; hair: "jambul" | "kembang" | "lurus" | "cacak" | "sanggul" | "botak" | "tudung"; hairColor: string;
  shirt: string; pants: string; shoes: string; trim?: string;
  motif?: "poket" | "butang" | "jalur" | "bintang"; towel?: boolean; glasses?: boolean; misai?: boolean; blush?: boolean;
};
export type Pose = {
  eyes: Eyes; mouth: Mouth;
  /** -1 worried .. 1 angry */
  brow: number;
  /** -1 left .. 1 right: the face slides across the head */
  turn: number;
  /** [shoulder, elbow] degrees. 0 hangs down, 90 points outward, 180 up. L = left of the screen */
  armL: [number, number]; armR: [number, number];
  /** walk phase in steps; null stands still */
  step: number | null;
  sit: boolean;
  /** 0..1 */
  sweat: number; anger: number; soot: number;
};
export const REST: Pose = { eyes: "biasa", mouth: "senyum", brow: 0, turn: 0, armL: [14, 6], armR: [14, 6], step: null, sit: false, sweat: 0, anger: 0, soot: 0 };

/** Our host. Original design: a towel round the neck and one stubborn quiff. */
export const HOS: Look = { skin: "#F3CFA4", hair: "jambul", hairColor: "#3A231A", shirt: "#F2A51E", trim: "#FFF3D6", pants: "#2F5D8C", shoes: "#C8402F", motif: "poket", towel: true };
export const KAWAN: Record<"kembang" | "tudung" | "atok" | "budak" | "doktor", Look> = {
  kembang: { skin: "#B97B4F", hair: "kembang", hairColor: "#1E1512", shirt: "#D8478E", trim: "#FFD9EA", pants: "#3B2A63", shoes: "#F6F1E4", motif: "butang", blush: true },
  tudung: { skin: "#F0C79B", hair: "tudung", hairColor: "#1F9C94", shirt: "#1F9C94", trim: "#D8F5EF", pants: "#6B3FA0", shoes: "#3A231A", motif: "bintang", blush: true },
  atok: { skin: "#D9A878", hair: "botak", hairColor: "#E9E6E0", shirt: "#F7F3EA", trim: "#C9C2B4", pants: "#7A3B2E", shoes: "#4A3A2C", motif: "butang", glasses: true, misai: true },
  budak: { skin: "#E8B98A", hair: "cacak", hairColor: "#1B1512", shirt: "#3FA34D", trim: "#FFE86B", pants: "#26408B", shoes: "#F2A51E", motif: "jalur", blush: true },
  doktor: { skin: "#F3D2AC", hair: "sanggul", hairColor: "#4A2618", shirt: "#FAFAF5", trim: "#5CB8C4", pants: "#38586B", shoes: "#26323A", motif: "poket", glasses: true },
};

/** texture size, and where the feet and head centre are inside it */
export const BOX = { w: 1024, h: 1300, feet: 1262, head: 430 };
const R = 238, OUT = 26;

export const drawStick = (g: CanvasRenderingContext2D, k: Look, p: Pose) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, BOX.w, BOX.h);
  g.lineCap = g.lineJoin = "round";
  const walk = p.step === null ? 0 : Math.sin(p.step * Math.PI);
  const lift = p.step === null ? 0 : Math.abs(Math.cos(p.step * Math.PI)) * 12;
  g.translate(BOX.w / 2, (p.sit ? 90 : 0) - lift);

  const shape = (fill: string | null, path: () => void, lw = OUT) => {
    g.beginPath(); path();
    if (lw) { g.strokeStyle = INK; g.lineWidth = lw * 2; g.stroke(); }
    if (fill) { g.fillStyle = fill; g.fill(); }
  };
  const line = (pts: number[][], w: number, color = INK) => {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = color; g.lineWidth = w; g.stroke();
  };

  // legs
  for (const s of [-1, 1]) {
    const hip = [s * 44, 930], sw = walk * s;
    const foot = p.sit ? [s * 62, BOX.feet - 126] : [s * 50 + sw * 78, BOX.feet - 36 - Math.max(0, sw) * 44 + lift];
    const knee = p.sit ? [s * 92, 960] : [(hip[0] + foot[0]) / 2 + Math.max(0, sw) * 34, (hip[1] + foot[1]) / 2 - Math.max(0, sw) * 12];
    line([hip, knee, foot], 25);
    shape(k.shoes, () => g.ellipse(foot[0] + s * 14, foot[1], 42, 21, 0, 0, 7), 11);
  }

  const arm = (s: -1 | 1, [a, b]: [number, number]) => {
    const r1 = (a * Math.PI) / 180, r2 = ((a + b) * Math.PI) / 180;
    const S = [s * 122, 722], E = [S[0] + s * Math.sin(r1) * 118, S[1] + Math.cos(r1) * 118];
    const H = [E[0] + s * Math.sin(r2) * 122, E[1] + Math.cos(r2) * 122];
    line([S, E, H], 25);
    g.beginPath(); g.arc(H[0], H[1], 25, 0, 7); g.fillStyle = INK; g.fill();
  };
  /** a hand folded back over the body or face is drawn last */
  const over = ([a, b]: [number, number]) => b > 95 || b < -60;
  if (!over(p.armL)) arm(-1, p.armL);
  if (!over(p.armR)) arm(1, p.armR);

  // body
  const torso = () => g.roundRect(-128, 640, 256, 315, [70, 70, 112, 112]);
  shape(k.shirt, torso);
  g.save();
  g.beginPath(); torso(); g.clip();
  g.fillStyle = k.pants; g.fillRect(-140, 868, 280, 100);
  line([[-140, 868], [140, 868]], 11);
  const trim = k.trim ?? "#fff";
  if (k.motif === "jalur") for (const y of [742, 800]) line([[-140, y], [140, y]], 22, trim);
  if (k.motif === "butang") { line([[0, 680], [0, 862]], 6); for (const y of [730, 780, 830]) { g.beginPath(); g.arc(0, y, 9, 0, 7); g.fillStyle = trim; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); } }
  if (k.motif === "poket") { g.beginPath(); g.roundRect(26, 762, 66, 62, 8); g.fillStyle = trim; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); }
  if (k.motif === "bintang") { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 44, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, 788 + Math.sin(a) * r); } g.closePath(); g.fillStyle = trim; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); }
  g.fillStyle = "rgba(0,0,0,.13)"; g.fillRect(72, 640, 80, 330);
  g.restore();
  for (const s of [-1, 1]) shape(k.shirt, () => g.ellipse(s * 128, 714, 32, 50, s * -0.25, 0, 7), 13);
  if (k.towel) {
    for (const s of [-1, 1]) {
      shape("#FBF8F0", () => { g.moveTo(s * 36, 650); g.lineTo(s * 108, 650); g.lineTo(s * 100, 806); g.lineTo(s * 46, 806); g.closePath(); }, 9);
      line([[s * 49, 776], [s * 98, 776]], 11, "#D93A2B");
    }
  }

  // hair behind the head
  const hy = BOX.head, tilt = p.turn * 0.04;
  g.save();
  g.translate(0, hy + 215); g.rotate(tilt); g.translate(0, -hy - 215);
  if (k.hair === "kembang") shape(k.hairColor, () => { for (let i = 0; i < 13; i++) { const a = Math.PI * (0.93 + (i / 12) * 1.14); g.moveTo(Math.cos(a) * 262 + 78, hy - 45 + Math.sin(a) * 245); g.arc(Math.cos(a) * 262, hy - 45 + Math.sin(a) * 245, 78, 0, 7); } }, 20);
  if (k.hair === "lurus") shape(k.hairColor, () => g.roundRect(-262, hy - 200, 524, 480, [240, 240, 40, 40]));
  if (k.hair === "sanggul") shape(k.hairColor, () => g.arc(0, hy - R - 40, 78, 0, 7), 22);
  if (k.hair === "tudung") shape(k.hairColor, () => { g.arc(0, hy, R + 26, Math.PI, 0); g.quadraticCurveTo(R + 40, hy + 260, 120, hy + 330); g.lineTo(-120, hy + 330); g.quadraticCurveTo(-R - 40, hy + 260, -R - 26, hy); });

  const head = () => g.ellipse(0, hy, R, R * 0.98, 0, 0, 7);
  shape(k.skin, head, k.hair === "tudung" ? 10 : OUT);
  g.save();
  g.beginPath(); head(); g.clip();
  g.beginPath(); g.ellipse(-46, hy - 40, R * 1.06, R * 1.05, 0, 0, 7); g.rect(400, 0, -800, 900);
  g.fillStyle = "rgba(90,30,10,.14)"; g.fill("evenodd");
  if (p.soot > 0) { g.fillStyle = `rgba(40,30,25,${0.6 * p.soot})`; for (const [x, y, a, b] of [[-120, -60, 80, 46], [110, 60, 96, 52], [-60, 130, 74, 36], [70, -140, 90, 40]]) { g.beginPath(); g.ellipse(x, hy + y, a, b, 0.4, 0, 7); g.fill(); } }
  // fringe, clipped to the head
  const f = p.turn * 26;
  const cap = (path: () => void) => { g.beginPath(); path(); g.fillStyle = k.hairColor; g.fill(); g.strokeStyle = INK; g.lineWidth = 14; g.stroke(); };
  if (["kembang", "lurus", "sanggul"].includes(k.hair)) cap(() => { g.moveTo(-300, hy - 40); g.quadraticCurveTo(-150 + f, hy - 90, -50 + f, hy - 168); g.quadraticCurveTo(110 + f, hy - 80, 300, hy - 50); g.lineTo(300, 0); g.lineTo(-300, 0); g.closePath(); });
  if (k.hair === "jambul") cap(() => { g.moveTo(-300, hy + 10); g.lineTo(-206, hy - 40); g.quadraticCurveTo(-190 + f, hy - 150, -96 + f, hy - 176); g.lineTo(-40 + f, hy - 132); g.lineTo(-8 + f, hy - 180); g.quadraticCurveTo(140 + f, hy - 176, 214, hy - 40); g.lineTo(300, hy + 10); g.lineTo(300, 0); g.lineTo(-300, 0); g.closePath(); });
  if (k.hair === "cacak") cap(() => { g.moveTo(-300, hy - 20); g.lineTo(-205, hy - 70); g.quadraticCurveTo(-60 + f, hy - 168, 205, hy - 88); g.lineTo(300, hy - 20); g.lineTo(300, 0); g.lineTo(-300, 0); g.closePath(); });
  if (k.hair === "botak") for (const s of [-1, 1]) cap(() => g.ellipse(s * 238, hy - 10, 50, 86, 0, 0, 7));
  g.restore();
  // hair in front, breaking the silhouette
  if (k.hair === "jambul") {
    // three swept tufts, biggest in front
    shape(k.hairColor, () => { g.moveTo(-120, hy - 196); g.quadraticCurveTo(-130, hy - 262, -196, hy - 284); g.quadraticCurveTo(-90, hy - 306, -40, hy - 246); g.quadraticCurveTo(-34, hy - 312, -92, hy - 348); g.quadraticCurveTo(40, hy - 346, 58, hy - 248); g.quadraticCurveTo(84, hy - 286, 66, hy - 320); g.quadraticCurveTo(150, hy - 280, 128, hy - 192); g.quadraticCurveTo(0, hy - 226, -120, hy - 196); g.closePath(); }, 18);
    g.beginPath(); g.moveTo(-118, hy - 186); g.quadraticCurveTo(0, hy - 214, 122, hy - 184); g.lineTo(100, hy - 214); g.quadraticCurveTo(0, hy - 238, -100, hy - 212); g.closePath(); g.fillStyle = k.hairColor; g.fill();
  }
  if (k.hair === "cacak") shape(k.hairColor, () => { g.moveTo(-216, hy - 104); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.13 + i * 0.123), b = a + 0.19; g.lineTo(Math.cos(a) * 325, hy + Math.sin(a) * 322); g.lineTo(Math.cos(b) * 236, hy + Math.sin(b) * 232); } g.quadraticCurveTo(0, hy - 210, -216, hy - 104); g.closePath(); }, 18);

  // face
  const fx = p.turn * 62, ey = hy + 6;
  const wide = p.eyes === "beliak";
  if (k.blush) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx + s * 138, hy + 70, 34, 20, 0, 0, 7); g.fillStyle = "rgba(235,90,90,.38)"; g.fill(); }
  for (const s of [-1, 1]) {
    const x = fx + s * 72;
    if (wide) { g.beginPath(); g.ellipse(x, ey, 40, 48, 0, 0, 7); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); g.beginPath(); g.arc(x + p.turn * 8, ey, 11, 0, 7); g.fillStyle = INK; g.fill(); }
    else if (p.eyes === "biasa") { g.beginPath(); g.ellipse(x, ey, 17, 28, 0, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(x + 5, ey - 10, 6, 0, 7); g.fillStyle = "#fff"; g.fill(); }
    else if (p.eyes === "separuh") { g.beginPath(); g.arc(x, ey, 25, 0, Math.PI); g.fillStyle = INK; g.fill(); line([[x - 38, ey], [x + 38, ey]], 12); }
    else if (p.eyes === "pejam") line([[x - 28, ey + 6], [x + 28, ey + 6]], 12);
    else if (p.eyes === "gembira") { g.beginPath(); g.arc(x, ey + 16, 28, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = INK; g.lineWidth = 13; g.stroke(); }
    else { g.beginPath(); g.arc(x, ey, 44, 0, 7); g.fillStyle = "#fff"; g.fill(); g.beginPath(); for (let i = 0; i < 60; i++) { const a = i * 0.3, r = i * 0.7; g.lineTo(x + Math.cos(a) * r, ey + Math.sin(a) * r); } g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); }
    if (k.glasses) { g.beginPath(); g.arc(x, ey, 56, 0, 7); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); }
    // brow: inner end dips when angry, rises when worried
    const by = ey - (wide ? 88 : 66) - (k.glasses ? 14 : 0);
    line([[x - s * 36, by + p.brow * 22], [x + s * 36, by - p.brow * 14]], 15, k.hair === "botak" ? "#8F8981" : INK);
  }
  if (k.glasses) line([[fx - 17, ey], [fx + 17, ey]], 10);

  const my = hy + 108;
  const inside = (path: () => void, tongue = true) => {
    g.save(); g.beginPath(); path(); g.fillStyle = "#5A1512"; g.fill(); g.clip();
    if (tongue) { g.beginPath(); g.ellipse(fx, my + 46, 44, 26, 0, 0, 7); g.fillStyle = "#E9605A"; g.fill(); }
    g.restore(); g.beginPath(); path(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke();
  };
  const curve = (d: number) => { g.beginPath(); g.moveTo(fx - 46, my); g.quadraticCurveTo(fx, my + d, fx + 46, my); g.strokeStyle = INK; g.lineWidth = 13; g.stroke(); };
  switch (p.mouth) {
    case "a": inside(() => g.ellipse(fx, my + 8, 48, 42, 0, 0, 7)); break;
    case "o": inside(() => g.ellipse(fx, my + 8, 27, 34, 0, 0, 7), false); break;
    case "i": inside(() => g.roundRect(fx - 54, my - 12, 108, 38, 19)); g.fillStyle = "#fff"; g.fillRect(fx - 40, my - 7, 80, 12); break;
    case "sengih": inside(() => { g.moveTo(fx - 66, my - 16); g.lineTo(fx + 66, my - 16); g.quadraticCurveTo(fx + 48, my + 52, fx, my + 52); g.quadraticCurveTo(fx - 48, my + 52, fx - 66, my - 16); g.closePath(); }); g.fillStyle = "#fff"; g.fillRect(fx - 54, my - 10, 108, 15); break;
    case "senyum": curve(42); break;
    case "masam": curve(-40); break;
    default: curve(0);
  }
  if (k.misai) { g.beginPath(); for (const s of [-1, 1]) g.ellipse(fx + s * 34, my - 34, 44, 19, s * 0.25, 0, 7); g.fillStyle = "#F2EFE8"; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); }
  if (p.sweat > 0) for (const [x, y, z] of [[205, -70, 1], [-208, -20, 0.8]]) {
    g.save(); g.globalAlpha = clamp(p.sweat); g.translate(x, hy + y + p.sweat * 26); g.scale(z, z);
    g.beginPath(); g.moveTo(0, -44); g.bezierCurveTo(12, -14, 27, 0, 27, 18); g.arc(0, 18, 27, 0, Math.PI); g.bezierCurveTo(-27, 0, -12, -14, 0, -44); g.closePath();
    g.fillStyle = "#8FD8F2"; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.restore();
  }
  if (p.anger > 0) { g.globalAlpha = clamp(p.anger); for (const i of [0, 1, 2]) line([[178 + i * 30, hy - 236 + i * 36], [220 + i * 30, hy - 288 + i * 36]], 14, "#E0301E"); g.globalAlpha = 1; }
  g.restore();
  if (over(p.armL)) arm(-1, p.armL);
  if (over(p.armR)) arm(1, p.armR);
};

import { clamp, easeInOut } from "../lib/film";

export const C = {
  paper: "#F8ECD3", ink: "#1B1F3B", coral: "#FF5A3C", kunyit: "#FFB81C", teal: "#0F9A8E", leaf: "#5DAE4B", blush: "#FF9C86", white: "#FFFDF6",
};

export type Pose = {
  /** 0..1 how much of the pencil outline exists */
  draw: number;
  /** 0..1 colour flood */
  fill: number;
  /** -1..1 wing position */
  flap: number;
  /** 0..1 eyelids */
  blink: number;
  /** 0..1 mouth */
  open: number;
  /** pupil offset, -1..1 */
  look: [number, number];
  /** swing of the moon and tassels, radians */
  swing: number;
};

/** Eyzii: a wau bulan (Malaysian moon kite) with a face. Drawn in a 1024 box around the centre. */
export const drawEyzi = (g: CanvasRenderingContext2D, size: number, p: Pose) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, size, size);
  g.setTransform(size / 1110, 0, 0, size / 1110, size / 2, size / 2); // margin for swinging tassels
  g.lineCap = g.lineJoin = "round";
  const steps = 7;
  /** one inked part: the outline appears first, in order, then its colour */
  const part = (order: number, path: Path2D, color: string | null, len = 1700, lw = 13) => {
    const k = clamp(p.draw * steps - order);
    if (color && p.fill > 0) {
      g.save();
      g.beginPath();
      g.arc(0, 0, 720 * easeInOut(p.fill), 0, 7);
      g.clip();
      g.fillStyle = color;
      g.fill(path);
      g.restore();
    }
    if (k > 0) {
      g.save();
      g.setLineDash(k < 1 ? [len * k, len * 2] : []);
      g.strokeStyle = C.ink;
      g.lineWidth = lw;
      g.stroke(path);
      g.restore();
    }
  };
  const poly = (f: (q: Path2D) => void) => { const q = new Path2D(); f(q); return q; };

  // moon and its tassels, hanging from the spine
  g.save();
  g.translate(0, 150);
  g.rotate(p.swing * 0.5);
  part(0, poly((q) => { q.moveTo(0, -60); q.lineTo(0, 190); }), null, 300, 15);
  part(4, poly((q) => { q.moveTo(-215, 40); q.bezierCurveTo(-190, 300, 190, 300, 215, 40); q.bezierCurveTo(120, 190, -120, 190, -215, 40); q.closePath(); }), C.teal);
  if (p.fill > 0.5) {
    g.fillStyle = C.kunyit;
    for (const x of [-96, 0, 96]) { g.beginPath(); g.arc(x, 192 - Math.abs(x) * 0.17, 15, 0, 7); g.fill(); }
  }
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 215, 40);
    g.rotate(p.swing * 1.4);
    part(5, poly((q) => { q.moveTo(0, 0); q.quadraticCurveTo(s * 14, 40, 0, 78); }), null, 100, 9);
    part(5, poly((q) => q.ellipse(0, 100, 20, 28, 0, 0, 7)), C.coral, 200, 9);
    g.restore();
  }
  g.restore();

  // wings
  for (const s of [-1, 1]) {
    const y = -170 - p.flap * 95;
    part(1, poly((q) => { q.moveTo(0, -165); q.bezierCurveTo(s * 170, -300, s * 330, y - 95, s * 470, y); q.bezierCurveTo(s * 360, y + 150, s * 190, 130, 0, 90); q.closePath(); }), C.coral, 1500);
    // batik: two leaves and dots that follow the wing
    if (p.fill > 0.3) {
      g.save();
      g.globalAlpha = clamp((p.fill - 0.3) * 3);
      g.fillStyle = C.kunyit;
      for (const [d, r] of [[245, 1], [340, 0.72]]) {
        g.save();
        g.translate(s * d, -65 + (y + 50) * ((d / 470) ** 2) * 0.62);
        g.rotate(s * (0.35 - p.flap * 0.25));
        g.scale(r, r);
        g.beginPath(); g.ellipse(0, 0, 58, 25, 0, 0, 7); g.fill();
        g.fillStyle = C.coral; g.beginPath(); g.ellipse(0, 0, 25, 9, 0, 0, 7); g.fill();
        g.fillStyle = C.kunyit; g.beginPath(); g.arc(0, -46, 10, 0, 7); g.arc(0, 46, 10, 0, 7); g.fill();
        g.restore();
      }
      g.restore();
    }
    g.save();
    g.translate(s * 470, y);
    g.rotate(p.swing * 1.6);
    part(5, poly((q) => { q.moveTo(0, 0); q.quadraticCurveTo(s * 12, 40, 0, 74); }), null, 90, 9);
    part(5, poly((q) => q.ellipse(0, 98, 20, 28, 0, 0, 7)), C.kunyit, 200, 9);
    g.restore();
  }

  // crest
  part(2, poly((q) => { q.moveTo(0, -190); q.bezierCurveTo(-75, -260, -45, -350, 0, -405); q.bezierCurveTo(45, -350, 75, -260, 0, -190); q.closePath(); }), C.teal, 500);
  // face
  part(3, poly((q) => q.ellipse(0, -40, 188, 178, 0, 0, 7)), C.white, 1250);
  const eye = clamp(p.draw * steps - 6);
  if (eye > 0) {
    for (const s of [-1, 1]) {
      g.fillStyle = C.ink;
      g.beginPath();
      g.ellipse(s * 74 + p.look[0] * 14, -62 + p.look[1] * 12, 30 * eye, Math.max(4, 41 * eye * (1 - p.blink)), 0, 0, 7);
      g.fill();
      if (p.blink < 0.5) {
        g.fillStyle = C.white;
        g.beginPath(); g.arc(s * 74 + p.look[0] * 14 + 10, -78 + p.look[1] * 12, 11 * eye, 0, 7); g.fill();
      }
      if (p.fill > 0.5) { g.fillStyle = C.blush; g.beginPath(); g.ellipse(s * 122, 6, 28, 18, 0, 0, 7); g.fill(); }
    }
    g.strokeStyle = C.ink;
    g.lineWidth = 11;
    const m = poly((q) => { q.moveTo(-44, 12); q.quadraticCurveTo(0, 28 + 0 * p.open, 44, 12); q.quadraticCurveTo(36, 28 + 74 * p.open, 0, 32 + 60 * p.open); q.quadraticCurveTo(-36, 28 + 74 * p.open, -44, 12); q.closePath(); });
    g.fillStyle = "#7A1E2C";
    g.fill(m);
    g.stroke(m);
  }
};

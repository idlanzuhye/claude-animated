import "@fontsource-variable/montserrat/wght.css";
import "@fontsource/permanent-marker/400.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut, pop, prog, type FilmProps } from "../lib/film";
import { C, curve, oval, path, rnd, rr, seed, type G } from "./ink";
import { SCENES, type Ctx, type Layer } from "./scenes";

const W = 1080, H = 1920, PX = 160, PY = 260, R = 1.25; // layers carry a margin, and extra pixels for zooms
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const layers = new Map<Layer, HTMLCanvasElement>(), keep: Record<string, HTMLCanvasElement> = {};
const layer = (l: Layer) => {
  let c = layers.get(l);
  if (c) { layers.delete(l); layers.set(l, c); return c; } // most recently used last
  if (layers.size > 8) layers.delete(layers.keys().next().value!);
  c = canvas((W + 2 * PX) * R, (H + 2 * PY) * R); const g = c.getContext("2d")!, i = SCENES.findIndex((s) => s.bg.includes(l));
  g.scale(R, R); g.translate(PX, PY); seed(i * 31 + SCENES[i].bg.indexOf(l) + 1); l[1](g); layers.set(l, c);
  return c;
};
/** Old paper: fibres, blotches, dark edges. Multiplied over the whole frame so everything sits on one sheet. */
const grain = () => {
  if (keep.grain) return keep.grain;
  const c = canvas(W, H), g = c.getContext("2d")!; seed(99);
  const n = g.createImageData(W, H); for (let i = 0; i < n.data.length; i += 4) { const v = 255 - rnd() * 17 - (rnd() > 0.992 ? 34 : 0); n.data[i] = v; n.data[i + 1] = v - 2; n.data[i + 2] = v - 7; n.data[i + 3] = 255; } g.putImageData(n, 0, 0);
  g.globalCompositeOperation = "multiply";
  for (let i = 0; i < 60; i++) { g.globalAlpha = rr(0.015, 0.045); g.fillStyle = "#8A6240"; path(g, curve(oval(rr(0, W), rr(0, H), rr(40, 260), rr(30, 200), 9).map(([x, y]) => [x + rr(-20, 20), y + rr(-20, 20)]), true)); g.fill(); }
  const q = g.createRadialGradient(W / 2, H / 2, 620, W / 2, H / 2, 1180); q.addColorStop(0, "rgba(90,60,30,0)"); q.addColorStop(1, "rgba(70,42,20,0.42)"); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, W, H);
  return (keep.grain = c);
};
const drawScene = (g: G, i: number, c: Ctx) => {
  const S = SCENES[i], ctx = { ...c, u: c.t - S.at }, [x, y, z, roll = 0] = S.cam(ctx);
  g.save(); g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  // x, y = the point of the drawing (from its centre) that the camera looks at
  const at = (d: number, f: () => void) => { const k = 1 + (z - 1) * d; g.save(); g.translate(W / 2, H / 2); g.rotate(roll); g.scale(k, k); g.translate(-W / 2 - x * d, -H / 2 - y * d); f(); g.restore(); };
  S.bg.forEach((l) => at(l[0], () => g.drawImage(layer(l), -PX, -PY, W + 2 * PX, H + 2 * PY)));
  at(1, () => { seed(c.boil + 11); S.act(g, ctx); });
  if (S.front) at(1.12, () => { seed(c.boil + 23); S.front!(g, ctx); });
  g.restore();
};

/** Condensed capitals with an ink outline, one phrase at a time, the spoken word in yellow. */
const Subs: React.FC<FilmProps & { t: number }> = ({ words, project, t }) => {
  const line = words.findLast((l) => t >= l.start - 0.08);
  if (!line || t > line.end + 0.35 || project.lines.find((l) => l.id === line.id)?.caption === false) return null;
  const cards: (typeof line.words)[] = [[]];
  for (const w of line.words) { const now = cards[cards.length - 1], s = now.map((x) => x.w).join(" "); if (now.length && ((s + " " + w.w).length > 18 || /[.!?,]$/.test(s))) cards.push([w]); else now.push(w); }
  const card = cards[Math.max(0, cards.findLastIndex((c) => t >= c[0].s - 0.08))], k = pop(t, card[0].s - 0.12, 2, 11);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1465, display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: 20, transform: `scale(${0.86 + 0.14 * k})`, opacity: clamp(k * 2), fontFamily: "'Montserrat Variable'", fontWeight: 900, fontSize: 72, lineHeight: 1.12, letterSpacing: "-0.02em", textTransform: "uppercase", WebkitTextStroke: "16px #17130f", paintOrder: "stroke fill" }}>
      {card.map((w, j) => <span key={j} style={{ color: t >= w.s - 0.03 && t < (card[j + 1]?.s ?? w.e + 0.4) - 0.03 ? "#FFD21F" : "#FFFFFF" }}>{w.w}</span>)}
    </div>
  );
};

export const IdlanAmirah: React.FC<FilmProps> = (props) => {
  const { music, project } = props, frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps, ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("font")), [ready, setReady] = useState(false);
  useEffect(() => { Promise.all([document.fonts.load("400 100px 'Permanent Marker'"), document.fonts.load("900 74px 'Montserrat Variable'")]).then(() => setReady(true)); }, []);
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const e = (n: number) => music.energy[frame + n] ?? 0, c: Ctx = { t, u: 0, v: clamp((e(-1) * 0.25 + e(0) * 0.5 + e(1) * 0.25 - 0.08) * 1.15), boil: Math.floor(t * 8) % 4 };
    const i = Math.max(0, SCENES.findLastIndex((s) => t >= s.at - 1e-6)), S = SCENES[i], k = prog(t, S.at, S.at + 0.5);
    drawScene(g, S.cut && k < 1 ? i - 1 : i, c);
    if (S.cut && k < 1) { // the new picture soaks through like ink in wet paper
      const m = (keep.tmp ??= canvas(W, H)), q = m.getContext("2d")!; q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, W, H); drawScene(q, i, c);
      if (k < 0.93) { q.globalCompositeOperation = "destination-in"; seed(i * 7 + 3); q.fillStyle = "#000"; q.beginPath();
        for (let n = 0; n < 16; n++) { const x = n ? rr(0, W) : W / 2, y = n ? (Math.floor(n / 2) + rnd()) * (H / 8) : H / 2, r = easeInOut(clamp(k * 1.5 - rr(0, 0.45))) * 620; const pts = curve(oval(x, y, r, r, 18).map(([a, d]) => { const w = 1 + rr(-0.16, 0.16); return [x + (a - x) * w, y + (d - y) * w]; }), true); pts.forEach(([a, d], z) => (z ? q.lineTo(a, d) : q.moveTo(a, d))); q.closePath(); }
        q.fill("nonzero"); }
      g.drawImage(m, 0, 0);
    }
    g.globalAlpha = easeInOut(prog(t, project.seconds - 0.7, project.seconds)) * 0.9; g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    g.globalCompositeOperation = "multiply"; g.drawImage(grain(), 0, 0); g.globalCompositeOperation = "source-over";
    if (ready) continueRender(h);
  });
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <canvas ref={ref} width={W} height={H} style={{ width: W, height: H }} />
      <Subs {...props} t={t} />
      <div style={{ position: "absolute", top: 150, right: 56, fontFamily: "'Montserrat Variable'", fontWeight: 700, fontSize: 28, color: "#FFFFFF", opacity: 0.72, textShadow: "0 0 6px #000a, 0 1px 2px #000c" }}>{(project as { watermark?: string }).watermark}</div>
    </AbsoluteFill>
  );
};

import "@fontsource/permanent-marker/400.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut, easeOut, pop, prog, type FilmProps, type Word } from "../lib/film";
import { C, curve, oval, path, rnd, rr, seed, type G } from "./ink";
import { lyrics } from "./lyrics";
import { SCENES, type Ctx } from "./scenes";

const W = 1080, H = 1920, PX = 160, PY = 260, R = 1.25; // layers carry a margin, and extra pixels for zooms
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const cache = new Map<string, HTMLCanvasElement>();
const layer = (i: number, j: number) => {
  const key = `${i}-${j}`;
  if (!cache.has(key)) {
    if (cache.size > 8) cache.delete([...cache.keys()].find((k) => k !== "grain" && k !== "tmp")!);
    const c = canvas((W + 2 * PX) * R, (H + 2 * PY) * R), g = c.getContext("2d")!;
    g.scale(R, R); g.translate(PX, PY); seed(i * 31 + j + 1); SCENES[i].bg[j][1](g); cache.set(key, c);
  }
  return cache.get(key)!;
};
/** Old paper: fibres, blotches, stains, dark edges. Multiplied over the whole frame so everything sits on one sheet. */
const grain = () => {
  if (!cache.has("grain")) {
    const c = canvas(W, H), g = c.getContext("2d")!; seed(99);
    const n = g.createImageData(W, H); for (let i = 0; i < n.data.length; i += 4) { const v = 255 - rnd() * 17 - (rnd() > 0.992 ? 34 : 0); n.data[i] = v; n.data[i + 1] = v - 2; n.data[i + 2] = v - 7; n.data[i + 3] = 255; } g.putImageData(n, 0, 0);
    g.globalCompositeOperation = "multiply";
    for (let i = 0; i < 60; i++) { g.globalAlpha = rr(0.015, 0.045); g.fillStyle = "#8A6240"; path(g, curve(oval(rr(0, W), rr(0, H), rr(40, 260), rr(30, 200), 9).map(([x, y]) => [x + rr(-20, 20), y + rr(-20, 20)]), true)); g.fill(); }
    for (let i = 0; i < 900; i++) { g.globalAlpha = rr(0.05, 0.16); g.strokeStyle = "#6b5238"; g.lineWidth = 1; const x = rr(0, W), y = rr(0, H), a = rr(0, 6.3), l = rr(6, 26); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const q = g.createRadialGradient(W / 2, H / 2, 620, W / 2, H / 2, 1180); q.addColorStop(0, "rgba(90,60,30,0)"); q.addColorStop(1, "rgba(70,42,20,0.42)"); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, W, H); cache.set("grain", c);
  }
  return cache.get("grain")!;
};
const drawScene = (g: G, i: number, c: Ctx, sung: Word[]) => {
  const S = SCENES[i], ctx = { ...c, u: c.t - S.at }, [x, y, z] = S.cam(ctx);
  g.save(); g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  // x, y = the point of the drawing (from its centre) that the camera looks at
  const at = (d: number, f: () => void) => { const k = 1 + (z - 1) * d; g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-W / 2 - x * d, -H / 2 - y * d); f(); g.restore(); };
  S.bg.forEach(([d], j) => at(d, () => g.drawImage(layer(i, j), -PX, -PY, W + 2 * PX, H + 2 * PY)));
  lyrics(g, i, sung, c);
  at(1, () => { seed(c.boil + 11); S.act(g, ctx); });
  if (S.front) at(1.12, () => { seed(c.boil + 23); S.front!(g, ctx); });
  g.restore();
};

export const LukakuBerdarah: React.FC<FilmProps> = ({ music, project, words }) => {
  const sung = words.flatMap((l) => l.words);
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps, ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("font"));
  const [ready, setReady] = useState(false);
  useEffect(() => { document.fonts.load("400 100px 'Permanent Marker'").then(() => setReady(true)); }, []);
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const p = music.period, b = (t - (music.beats[0] ?? 0)) / p, since = (b - Math.floor(b)) * p;
    const c: Ctx = { t, u: 0, sway: Math.sin(b * Math.PI), hit: Math.exp(-since * 7), v: music.energy[frame] ?? 0, boil: Math.floor(t * 8) % 4 };
    const i = SCENES.findLastIndex((s) => t >= s.at), S = SCENES[i], k = prog(t, S.at, S.at + 0.55);
    if (S.cut === "bleed" && k < 1 && i > 0) {
      drawScene(g, i - 1, c, sung);
      // the new picture soaks through like ink in wet paper
      if (!cache.has("tmp")) cache.set("tmp", canvas(W, H));
      const m = cache.get("tmp")!, q = m.getContext("2d")!; q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, W, H); drawScene(q, i, c, sung); q.globalCompositeOperation = "destination-in"; seed(i * 7 + 3); q.fillStyle = "#000"; q.beginPath();
      for (let n = 0; n < 16; n++) { const x = n ? rr(0, W) : W / 2, y = n ? (Math.floor(n / 2) + rnd()) * (H / 8) : H / 2, r = easeInOut(clamp(k * 1.5 - rr(0, 0.45))) * 620; const pts = curve(oval(x, y, r, r, 18).map(([a, d]) => { const w = 1 + rr(-0.16, 0.16); return [x + (a - x) * w, y + (d - y) * w]; }), true); pts.forEach(([a, d], z) => (z ? q.lineTo(a, d) : q.moveTo(a, d))); q.closePath(); }
      q.fill("nonzero"); if (k > 0.93) { q.globalCompositeOperation = "source-over"; drawScene(q, i, c, sung); } g.drawImage(m, 0, 0);
    } else drawScene(g, i, c, sung);
    const inn = 1 - prog(t, 0, 0.5), out = easeInOut(prog(t, project.seconds - 0.9, project.seconds - 0.05)); g.globalAlpha = Math.max(inn, out); g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    g.globalCompositeOperation = "multiply"; g.drawImage(grain(), 0, 0); g.globalCompositeOperation = "source-over";
    if (ready) continueRender(h);
  });
  const a = pop(t, 0.35, 1.4, 7), o = 1 - easeOut(prog(t, 2.8, 3.3)), line = (s: string, d: number, size: number, col: string) => { const k = pop(t, d, 1.6, 8); return <div style={{ fontSize: size, color: col, opacity: clamp(k * 2), transform: `scale(${1.25 - 0.25 * k})`, WebkitTextStroke: "14px #1B1715", paintOrder: "stroke fill" }}>{s}</div>; };
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <canvas ref={ref} width={W} height={H} style={{ width: W, height: H }} />
      {t < 3.3 && a > 0 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: o, fontFamily: "'Permanent Marker'", lineHeight: 1.12, textAlign: "center", rotate: "-3deg" }}>
          {line("Kerana Pepatah", 0.35, 92, "#FDFAF0")}
          {line("Lukaku Berdarah", 0.7, 108, "#E2483F")}
          {line("UK'S", 1.2, 60, "#F0C04A")}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

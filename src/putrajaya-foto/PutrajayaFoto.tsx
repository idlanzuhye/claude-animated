import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut, easeOut, lerp, prog, rnd, useFont, type FilmProps } from "../lib/film";
import { MONT } from "../fakta/paper";
import { Big, Captions, Debate, End, Film, Tun } from "../fakta-putrajaya/Putrajaya";

/** Photographs only, no WebGL: depth comes from a cut-out moving over its own filled-in background. */
const HIT = 0.22, STOP = 61.95, BURST = 63.62;
const CUTS = [5.45, 10.6, 13.62, 14.62, 15.75, 18.3, 21.45, 24.5, 30.6, 33.55, 37.4, 40.36, 46.75, 49.8, 52.65, 56.72, 58.8, 61.7, 65.9, 70.05, 72.02, 74.05, 78];
const FLASH = [40.47, 43.7, 46.77, 49.9];
const flash = (t: number) => FLASH.reduce((m, f) => (t < f ? m : Math.max(m, Math.exp(-(t - f) * 9), t > f + 0.16 ? 0.7 * Math.exp(-(t - f - 0.16) * 7) : 0)), 0);
const GRADE = "contrast(1.1) saturate(.86) sepia(.16) brightness(.9)";
const full: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

type Move = { t: number; a: number; b: number; from?: number; to?: number; x?: [number, number]; y?: [number, number]; at?: string; pos?: string; grade?: string; r?: [number, number] };
/** One photograph under a slow camera; `at` is the point the camera travels towards. */
const Shot: React.FC<Move & { src: string; children?: ReactNode; style?: CSSProperties }> = ({ src, t, a, b, from = 1.06, to = 1.2, x = [0, 0], y = [0, 0], at = "50% 50%", pos = "50% 50%", grade = GRADE, r = [0, 0], style }) => {
  const k = prog(t, a, b), sway = Math.sin(t * 1.1) * 3;
  return <Img src={staticFile(src)} style={{ ...full, objectFit: "cover", objectPosition: pos, filter: grade, transformOrigin: at, transform: `translate(${lerp(x[0], x[1], k) + sway}px, ${lerp(y[0], y[1], k) + Math.cos(t * 0.9) * 3}px) rotate(${lerp(r[0], r[1], k)}deg) scale(${lerp(from, to, k)})`, ...style }} />;
};
/** Subject and background at two speeds. */
const Deep: React.FC<Move & { name: string; gain?: number; dx?: number; between?: ReactNode; bgGrade?: string }> = ({ name, gain = 0.12, dx = 0, between, bgGrade, ...m }) => {
  const { from = 1.06, to = 1.16, x = [0, 0] } = m;
  return <><Shot {...m} src={`${name}-bg.jpg`} from={from} to={to} grade={bgGrade ?? m.grade} />{between}<Shot {...m} src={`${name}-fg.webp`} from={from + 0.01} to={to + gain} x={[x[0] - dx, x[1] + dx]} /></>;
};
/** Travelling into a photograph: the edges pass by faster than the centre. */
const Dolly: React.FC<Move & { src: string; gain?: number }> = ({ gain = 0.35, ...m }) => {
  const mask = `radial-gradient(75% 48% at ${m.at ?? "50% 50%"}, transparent 25%, #000 85%)`;
  return <><Shot {...m} /><Shot {...m} to={(m.to ?? 1.2) + gain} style={{ maskImage: mask, WebkitMaskImage: mask }} /></>;
};

const canvasUrl = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { let u = ""; return () => { if (!u) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); u = c.toDataURL(); } return u; }; };
const fogUrl = canvasUrl(900, 400, (g) => { for (let i = 0; i < 70; i++) { const x = rnd(i * 3.1) * 900, y = 200 + (rnd(i * 5.7) - 0.5) * 210, r = 60 + rnd(i * 7.3) * 110; for (const o of [-900, 0, 900]) { const q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, "rgba(255,255,255,.13)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(x + o - r, y - r, r * 2, r * 2); } } });
const Fog: React.FC<{ t: number; y: number; h: number; o: number; v?: number; c?: string }> = ({ t, y, h, o, v = 40, c }) => <div style={{ position: "absolute", left: 0, right: 0, top: y, height: h, opacity: o, backgroundImage: `url(${fogUrl()})`, backgroundSize: `${h * 2.25}px ${h}px`, backgroundPositionX: t * v, filter: c }} />;
const Rays: React.FC<{ t: number; at: string; o: number; c?: string }> = ({ t, at, o, c = "255,205,130" }) => <AbsoluteFill style={{ opacity: o, mixBlendMode: "screen", background: `conic-gradient(from ${t * 1.6}deg at ${at}, ${Array.from({ length: 14 }, (_, i) => `rgba(${c},${i % 2 ? 0 : 0.15 + rnd(i * 9) * 0.35}) ${i * 25.7}deg`).join(",")}, rgba(${c},.3) 360deg)`, maskImage: `radial-gradient(90% 60% at ${at}, #000, transparent)`, WebkitMaskImage: `radial-gradient(90% 60% at ${at}, #000, transparent)` }} />;
/** Drifting dust, or sparks thrown from a point when `burst` is set. */
const Dust: React.FC<{ t: number; n: number; c?: string; o?: number; burst?: { at: number; x: number; y: number; v: number }; seed?: number; size?: number }> = ({ t, n, c = "#ffe2ae", o = 0.7, burst, seed = 1, size = 3 }) => (
  <svg width={1080} height={1920} style={full}>{Array.from({ length: n }, (_, i) => {
    const r = (q: number) => rnd(i * 13.7 + q * 3.3 + seed); let x: number, y: number, a = 1;
    if (burst) { const d = t - burst.at; if (d < 0) return null; const th = r(1) * Math.PI * 2, v = burst.v * (0.2 + r(2) ** 1.6), e = (1 - Math.exp(-d * 2.2)) / 2.2; x = burst.x + Math.cos(th) * v * e; y = burst.y + Math.sin(th) * v * e * 0.9 + 90 * d * d; a = clamp(1.25 - d / (1.2 + r(3) * 1.6)); }
    else { x = (r(1) * 1180 + t * (8 + r(2) * 26)) % 1180 - 50; y = 1950 - ((r(3) * 2000 + t * (14 + r(4) * 34)) % 2000); a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.5 + r(5)) + i)); }
    return a > 0.01 && <circle key={i} cx={x} cy={y} r={size * (0.5 + r(6) * 1.3)} fill={c} opacity={a * o} />;
  })}</svg>
);
const Rain: React.FC<{ t: number; n?: number; o?: number }> = ({ t, n = 90, o = 0.42 }) => <svg width={1080} height={1920} style={{ ...full, opacity: o }}>{Array.from({ length: n }, (_, i) => { const v = 2100 + rnd(i) * 1500, l = 46 + rnd(i + 40) * 90, y = ((rnd(i * 3) * 2200 + t * v) % 2200) - 160, x = rnd(i * 7) * 1300 - y * 0.09; return <line key={i} x1={x} y1={y} x2={x - l * 0.09} y2={y + l} stroke="#c9d8ea" strokeWidth={1 + rnd(i + 9) * 1.8} opacity={0.35 + rnd(i * 5) * 0.65} />; })}</svg>;
/** A falling line that draws itself */
const Fall: React.FC<{ t: number; a: number; b: number; y0: number; y1: number; seed: number }> = ({ t, a, b, y0, y1, seed }) => {
  const k = easeInOut(prog(t, a, b)); if (k <= 0) return null;
  const p = Array.from({ length: 30 }, (_, i) => { const u = i / 29; return [-20 + u * 1080, lerp(y0, y1, u ** 1.5) + (rnd(i * 3 + seed) - 0.5) * 90 * (1 - u * 0.4)]; }), n = k * 29, q = p.slice(0, Math.floor(n) + 1), i = Math.floor(n);
  if (i < 29) q.push([lerp(p[i][0], p[i + 1][0], n % 1), lerp(p[i][1], p[i + 1][1], n % 1)]);
  const d = q.map((v, j) => `${j ? "L" : "M"}${v[0]} ${v[1]}`).join(""), e = q[q.length - 1];
  return <svg width={1080} height={1920} style={full}><path d={d} fill="none" stroke="#ff2b2b" strokeWidth={26} opacity={0.22} strokeLinejoin="round" /><path d={d} fill="none" stroke="#ff4a45" strokeWidth={9} strokeLinejoin="round" /><circle cx={e[0]} cy={e[1]} r={16} fill="#ffd9c0" /></svg>;
};
const Tint: React.FC<{ bg: string; o?: number; m?: CSSProperties["mixBlendMode"] }> = ({ bg, o = 1, m = "normal" }) => <AbsoluteFill style={{ background: bg, opacity: o, mixBlendMode: m }} />;

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const s = (a: number, b: number) => t >= a && t < b;
  if (t < 5.45) { // the hammer falls on the city
    const k = prog(t, 0, HIT), drop = k ** 3, q = Math.max(0, t - HIT), shake = Math.exp(-q * 6) * +(t > HIT) * 26;
    const grow = 1.62 + (1 - drop) * 0.9 + q * 0.022;
    return <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 70) * shake}px, ${Math.cos(t * 83) * shake}px)` }}>
      <Shot src="malam.jpg" t={t} a={0} b={5.45} from={1.12} to={1.28} pos="37% 50%" y={[-150, -190]} grade="contrast(1.1) brightness(1.5) saturate(.75) sepia(.35) blur(3px)" />
      <Tint bg="linear-gradient(rgba(60,8,6,.75), rgba(90,20,10,.25) 40%, rgba(10,4,3,.9) 78%)" />
      <Fog t={t} y={820} h={620} o={0.28} c="sepia(1) saturate(2)" />
      <Img src={staticFile("gavel-fg.webp")} style={{ position: "absolute", left: 60, top: 520, width: 1180, filter: "contrast(1.12) saturate(.95) brightness(1.05) drop-shadow(0 40px 40px rgba(0,0,0,.7))", transformOrigin: "25% 78%", transform: `translate(${lerp(10, -14, prog(t, 0.2, 5.4))}px, ${(1 - drop) * -260}px) rotate(${(1 - drop) * -9}deg) scale(${grow})` }} />
      <Dust t={t} n={110} burst={{ at: HIT, x: 380, y: 1330, v: 1500 }} size={4} /><Dust t={t} n={36} o={0.5} />
    </AbsoluteFill>;
  }
  if (t < 10.6) return <Tun t={t} />;
  if (t < 13.62) return <><Dolly src="jalan.jpg" t={t} a={10.6} b={13.7} from={1.08} to={1.35} at="50% 58%" gain={0.5} grade="contrast(1.12) saturate(.8) sepia(.35) brightness(.88)" /><Tint bg="radial-gradient(50% 30% at 50% 50%, rgba(255,190,110,.75), transparent)" m="screen" o={0.8} /><Rays t={t} at="50% 50%" o={0.6} /><Fog t={t} y={900} h={500} o={0.35} c="sepia(.6)" /><Dust t={t} n={40} /></>;
  if (t < 14.62) return <><Shot src="getah.jpg" t={t} a={13.6} b={14.7} from={1.3} to={1.18} at="55% 40%" y={[-50, 30]} /><Rays t={t} at="15% 5%" o={0.5} /><Dust t={t} n={24} /></>;
  if (t < 15.75) return <><Shot src="sawit.jpg" t={t} a={14.6} b={15.8} from={1.08} to={1.2} x={[40, -30]} grade="contrast(1.15) saturate(.8) sepia(.3) brightness(.85)" /><Rays t={t} at="50% 20%" o={0.5} /><Dust t={t} n={24} seed={5} /></>;
  if (t < 18.3) return <><Shot src="sawitudara.jpg" t={t} a={15.7} b={18.4} from={1.32} to={1.08} r={[-3, 1]} pos="40% 50%" grade="contrast(1.3) saturate(.8) sepia(.3) brightness(.8)" /><Fog t={t} y={100} h={800} o={0.55} v={70} /><Fog t={t + 9} y={900} h={900} o={0.4} v={-45} /></>;
  if (t < 21.45) return <><Dolly src="kl.jpg" t={t} a={18.3} b={21.5} from={1.06} to={1.2} gain={0.1} at="58% 48%" pos="38% 50%" grade="contrast(1.12) saturate(.7) sepia(.4) brightness(.86)" /><Fog t={t} y={760} h={620} o={0.4} c="sepia(.7)" /><Tint bg="linear-gradient(rgba(90,25,12,.55), transparent 60%)" /></>;
  if (t < 24.5) return <><Shot src="jam.jpg" t={t} a={21.4} b={24.6} from={1.1} to={1.26} pos="66% 50%" at="50% 60%" grade="contrast(1.2) saturate(.8) sepia(.3) brightness(.72)" /><Tint bg="linear-gradient(rgba(150,45,20,.55), rgba(120,20,10,.25) 60%, rgba(10,4,3,.5))" /><Tint bg="radial-gradient(38% 12% at 72% 55%, rgba(255,40,20,.75), transparent), radial-gradient(30% 10% at 20% 60%, rgba(255,40,20,.55), transparent)" m="screen" o={0.45 + 0.4 * Math.max(0, Math.sin(t * 5.2))} /><Fog t={t} y={1000} h={520} o={0.35} c="sepia(.8)" /></>;
  if (t < 30.6) {
    const k = easeInOut(prog(t, 25.2, 27.7)), z = "M170 1010 L760 930 L1010 1130 L330 1290 Z", L = 2290;
    return <><Shot src="tanahudara.jpg" t={t} a={24.5} b={30.6} from={1.08} to={1.3} at="55% 58%" pos="50% 50%" grade="contrast(1.35) saturate(.9) sepia(.3) brightness(.75)" /><Fog t={t} y={420} h={700} o={0.4} v={50} />
      <svg width={1080} height={1920} style={{ ...full, transformOrigin: "55% 58%", transform: `scale(${lerp(1, 1.1, prog(t, 24.5, 30.6))})` }}><path d={z} fill="#f2c879" opacity={0.2 * prog(t, 27.6, 28.2)} />{[[30, 0.2], [14, 0.4], [6, 1]].map(([w, o]) => <path key={w} d={z} fill="none" stroke="#ffd98a" strokeWidth={w} opacity={o} strokeLinejoin="round" strokeDasharray={L} strokeDashoffset={L * (1 - k)} />)}</svg><Dust t={t} n={26} /></>;
  }
  if (t < 33.55) { const glow = (1 - easeInOut(prog(t, 32.2, 33.5))) * (0.8 + 0.12 * Math.sin(t * 17) + 0.08 * Math.sin(t * 29)); return <><Shot src="lampu.jpg" t={t} a={30.6} b={33.6} from={1.04} to={1.16} at="55% 62%" grade={`contrast(1.1) sepia(.35) brightness(${0.42 + glow * 0.75})`} /><Tint bg="radial-gradient(48% 28% at 57% 62%, rgba(255,150,50,.85), rgba(255,110,30,.25) 55%, transparent)" m="screen" o={glow * 0.8} /><Dust t={t} n={22} o={0.35} /></>; }
  if (t < 37.4) { const g = easeInOut(prog(t, 34.2, 36.6)); return <><Deep name="rumah" t={t} a={33.5} b={37.5} from={1.3} to={1.12} gain={0.03} dx={-10} pos="46% 50%" grade={`grayscale(${0.35 + g * 0.65}) contrast(1.15) sepia(.2) brightness(${0.75 - g * 0.22})`} between={<Fog t={t} y={760} h={640} o={0.3 + g * 0.3} />} /><Fog t={t} y={1050} h={600} o={0.25 + g * 0.35} v={60} /></>; }
  if (t < 40.36) return <><Shot src="tebang.jpg" t={t} a={37.4} b={40.4} from={1.24} to={1.08} y={[50, -20]} grade="contrast(1.25) sepia(.55) saturate(1.5) hue-rotate(-14deg) brightness(.75)" /><Fog t={t} y={880} h={620} o={0.75} v={190} c="sepia(1) saturate(3.4) hue-rotate(-18deg) brightness(.8)" /><Dust t={t} n={70} c="#ffb47a" size={4} /></>;
  if (t < 46.75) { const f = flash(t); return <><Shot src="kilat.jpg" t={t} a={40.3} b={46.8} from={1.1} to={1.34} at="55% 50%" pos="56% 50%" grade={`contrast(1.15) saturate(.75) brightness(${0.72 + f * 1.5})`} /><Fog t={t} y={250} h={700} o={0.25 + f * 0.4} v={110} c="brightness(.6)" /><Fall t={t} a={43.4} b={46.1} y0={760} y1={1300} seed={3} /><Rain t={t} /></>; }
  if (t < 49.8) return <><Shot src="kl.jpg" t={t} a={46.7} b={49.9} from={1.26} to={1.1} pos="38% 50%" grade={`grayscale(1) contrast(1.35) brightness(${0.5 + flash(t)})`} /><Tint bg="linear-gradient(#a3141c, #3a070a)" m="multiply" o={0.85} /><Fall t={t} a={47.3} b={49.2} y0={800} y1={1330} seed={8} /><Rain t={t} n={60} /></>;
  if (t < 52.65) return <><Deep name="kren2" t={t} a={49.8} b={52.7} from={1.12} to={1.18} gain={0.16} dx={18} at="48% 90%" pos="46% 50%" r={[-1.2, 1]} grade={`contrast(1.2) saturate(.95) brightness(${0.85 + flash(t) * 0.8})`} bgGrade={`contrast(1.2) saturate(.6) brightness(${0.6 + flash(t) * 1.4})`} between={<><Fog t={t} y={150} h={800} o={0.32} v={130} c="brightness(.55)" /><Fog t={t + 6} y={900} h={800} o={0.25} v={80} c="brightness(.6)" /></>} /><Rays t={t} at="75% 25%" o={0.35 * prog(t, 50.4, 51.4)} /><Rain t={t} n={70} o={0.32} /></>;
  if (t < 58.8) return <Debate t={t} />;
  if (t < 61.7) { const k = easeInOut(prog(t, 58.8, 61.5)); return <><Shot src="malam.jpg" t={t} a={58.8} b={61.7} from={1.2} to={1.3} pos="37% 50%" y={[-60, -60]} grade="contrast(1.1) brightness(1.7) saturate(.7) sepia(.5)" /><Tint bg="linear-gradient(rgba(110,12,10,.7), rgba(70,8,8,.45) 50%, rgba(8,3,2,.85))" /><Img src={staticFile("gavel-fg.webp")} style={{ position: "absolute", left: 60, top: 560, width: 1180, filter: "contrast(1.1) brightness(.85) drop-shadow(0 50px 50px rgba(0,0,0,.8))", transformOrigin: "22% 60%", transform: `translate(${lerp(0, 40, k)}px, 0) rotate(${lerp(1.5, -1.5, k)}deg) scale(${lerp(1.35, 1.95, k)})` }} /><Dust t={t} n={36} c="#ff9b6a" /></>; }
  if (t < 65.9) { const open = easeOut(prog(t, BURST, BURST + 0.5)), k = prog(t, 61.7, 65.9), lit = 0.22 + open * 0.85; return <>
    <Img src={staticFile("tun97.jpg")} style={{ ...full, objectFit: "cover", filter: `blur(30px) sepia(.7) saturate(1.3) brightness(${0.25 + open * 0.4})`, transform: "scale(1.3)" }} />
    <Rays t={t} at="50% 48%" o={open * 0.95} /><Dust t={t} n={170} burst={{ at: BURST, x: 540, y: 900, v: 1900 }} size={5} c="#ffd98a" />
    <AbsoluteFill style={{ perspective: 1500 }}><div style={{ position: "absolute", left: 130, top: 580, width: 820, height: 680, background: "#efe6d4", padding: 20, filter: `brightness(${lit})`, overflow: "hidden", boxShadow: `0 50px 110px rgba(0,0,0,.8), 0 0 ${open * 90}px rgba(255,200,110,.55)`, transform: `rotateY(${lerp(9, -7, k)}deg) rotateZ(${lerp(-1.6, 0.6, k)}deg) scale(${lerp(0.96, 1.06, k)})` }}><div style={{ width: "100%", height: "100%", overflow: "hidden" }}><Img src={staticFile("tun97.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "contrast(1.06) saturate(.85) sepia(.12)", transformOrigin: "14% 28%", transform: `scale(${lerp(1.3, 1.75, easeInOut(k))})` }} /></div></div></AbsoluteFill>
    <Dust t={t} n={60} burst={{ at: BURST, x: 540, y: 1200, v: 1500 }} size={6} seed={9} />
  </>; }
  if (t < 70.05) return <><Shot src="sky.jpg" t={t} a={65.9} b={70.1} from={1.5} to={1.1} at="50% 38%" grade="contrast(1.12) saturate(.85) sepia(.28) brightness(.86)" /><Fog t={t} y={300} h={700} o={0.3} v={50} c="sepia(.5)" /><Rays t={t} at="85% 5%" o={0.5} /><Dust t={t} n={24} /></>;
  if (t < 72.02) return <><Shot src="bulatan.jpg" t={t} a={70} b={72.1} from={1.3} to={1.14} r={[-5, 1]} grade="contrast(1.15) saturate(.85) sepia(.2) brightness(.9)" /><Fog t={t} y={200} h={900} o={0.35} v={90} /></>;
  if (t < 74.05) return <><Shot src="masjid.jpg" t={t} a={72} b={74.1} from={1.1} to={1.22} at="50% 80%" y={[-30, 10]} pos="58% 50%" grade="contrast(1.12) saturate(.9) sepia(.25) brightness(.85)" /><Rays t={t} at="10% 20%" o={0.45} /></>;
  if (t < 78) { const w = easeInOut(prog(t, 75.2, 76.05)); return <>
    <Shot src="sawitudara.jpg" t={t} a={74} b={76.2} from={1.1} to={1.28} pos="40% 50%" grade="contrast(1.3) saturate(.8) sepia(.35) brightness(.78)" /><Fog t={t} y={200} h={800} o={0.4} v={60} />
    <AbsoluteFill style={{ clipPath: `polygon(0 ${lerp(112, -14, w)}%, 100% ${lerp(100, -26, w)}%, 100% 130%, 0 130%)` }}><Shot src="aerial.jpg" t={t} a={75} b={78.1} from={1.26} to={1.06} grade="contrast(1.14) saturate(.95) sepia(.16) brightness(.95)" /></AbsoluteFill>
    {w > 0 && w < 1 && <svg width={1080} height={1920} style={full}><line x1={0} y1={lerp(112, -14, w) * 19.2} x2={1080} y2={lerp(100, -26, w) * 19.2} stroke="#ffe0a0" strokeWidth={10} /><line x1={0} y1={lerp(112, -14, w) * 19.2} x2={1080} y2={lerp(100, -26, w) * 19.2} stroke="#ffb14a" strokeWidth={46} opacity={0.3} /></svg>}
  </>; }
  return <><Shot src="bulatan.jpg" t={t} a={78} b={86} from={1.12} to={1.3} r={[0, 4]} grade="contrast(1.1) saturate(.7) sepia(.35) brightness(.6)" /><Fog t={t} y={300} h={900} o={0.25} v={40} c="sepia(.6)" /><Dust t={t} n={30} /></>;
};

const CREDIT: [number, number, string][] = [
  [0, 5.45, "Gambar hiasan: Mukherjeesaikat CC BY-SA 3.0; USAF/Grace Lee"], [5.45, 10.6, "Foto arkib, Pejabat PM, 17 Mac 1995: XTLOH, CC BY-SA 4.0"], [10.6, 13.62, "Gambar hiasan: Chongkian, CC BY-SA 4.0"], [13.62, 14.62, "Ladang getah Johor, 1985: Spielvogel, CC0"], [14.62, 15.75, "Gambar hiasan: Craig"],
  [15.75, 18.3, "Gambar hiasan: Andy Mitchell, CC BY-SA 2.0"], [18.3, 21.45, "Gambar hiasan: thomasgl"], [21.45, 24.5, "Gambar hiasan: Countryball mys123, CC BY 4.0"], [24.5, 30.6, "Gambar hiasan: Ben Sutherland, CC BY 2.0"], [30.6, 33.55, "Gambar hiasan: Narasimha1972, CC BY-SA 4.0"], [33.55, 37.4, "Gambar hiasan: CEphoto, Uwe Aranas, CC BY-SA 3.0"],
  [37.4, 40.36, "Gambar hiasan: Wee Hong, CC BY-SA 4.0"], [40.36, 46.75, "Gambar hiasan: HadeefQusy, CC BY 4.0"], [46.75, 49.8, "Gambar hiasan: thomasgl"], [49.8, 52.65, "Gambar hiasan: Gafirita J. U., CC BY-SA 4.0"], [52.65, 56.72, "Foto: Mukherjeesaikat, CC BY-SA 3.0 (diubah warna)"], [58.8, 61.7, "Gambar hiasan: Mukherjeesaikat CC BY-SA 3.0; USAF/Grace Lee"],
  [61.7, 65.9, "Foto arkib, Langkawi 1997: MSgt M. D. Krause"], [65.9, 70.05, "Perdana Putra. Foto: @seefromthesky, CC0"], [70.05, 72.02, "Putrajaya. Foto: Marufish, CC BY-SA 2.0"], [72.02, 74.05, "Masjid Putra. Foto: Santaria Fi, CC BY 4.0"], [74.05, 75.6, "Gambar hiasan: Andy Mitchell, CC BY-SA 2.0"], [75.6, 78, "Putrajaya. Foto: Marufish, CC BY-SA 2.0"], [78, 86, "Foto: Marufish, CC BY-SA 2.0"],
];

/** The scenes are timed to the first voice-over. `masa` pairs [new time, first time] so another voice drives the same film. */
const warp = (t: number, m?: [number, number][]) => {
  if (!m?.length) return t;
  const i = clamp(m.findLastIndex(([a]) => a <= t), 0, m.length - 2), [a, x] = m[i], [b, y] = m[i + 1];
  return x + ((t - a) / (b - a)) * (y - x);
};

export const PutrajayaFoto: React.FC<FilmProps> = ({ project, words }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), real = frame / fps, t = warp(real, (project as { masa?: [number, number][] }).masa);
  if (!useFont(MONT)) return null;
  const near = Math.min(...CUTS.map((c) => (t < c ? (c - t) * 2.4 : t - c))), dip = 0.55 * (1 - clamp(near / 0.13));
  const punch = 1 + 0.05 * Math.exp(-Math.min(...CUTS.map((c) => (t < c ? 9 : t - c))) * 7);
  const blast = t > BURST ? Math.exp(-(t - BURST) * 4.5) * 0.85 : t < 1.2 && t > HIT ? Math.exp(-(t - HIT) * 9) * 0.5 : 0;
  const count = (a: number, b: number, to: number) => to * easeOut(prog(t, a, b)), on = (a: number, b: number) => t >= a && t < b;
  const credit = CREDIT.find(([a, b]) => on(a, b))?.[2];
  return (
    <AbsoluteFill style={{ background: "#0d0b0a", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${punch})` }}><Scene t={t} /></AbsoluteFill>
      {on(STOP, BURST) && <Tint bg="radial-gradient(60% 40% at 50% 48%, transparent, rgba(0,0,0,.9))" o={0.4} />}
      <Film t={t} frame={frame} />
      <Tint bg="#000" o={dip} />
      {on(40, 52) && <Tint bg="#dfe8f6" o={flash(t) * 0.28} />}
      <Tint bg="radial-gradient(70% 45% at 50% 50%, #fff0c8, #ffb04a 60%, transparent)" o={blast} m="screen" />

      {on(0, 5.45) && <Big t={t} a={0.2} b={5.45} y={250} size={150} small="BANDAR INI PERNAH NAK">DILELONG</Big>}
      {on(5.45, 10.6) && <Big t={t} a={6.3} y={196} size={92} small="TUN DR">MAHATHIR</Big>}
      {on(10.6, 13.62) && <Big t={t} a={11.3} y={270} size={88} plain>DULU, DI SINI…</Big>}
      {on(13.62, 14.62) && <Big t={t} a={13.7} y={250} size={150}>GETAH</Big>}
      {on(14.62, 15.75) && <Big t={t} a={14.68} y={250} size={150}>SAWIT</Big>}
      {on(15.75, 18.3) && <Big t={t} a={16.72} y={270} size={138} small="NAMANYA">{"PRANG\nBESAR"}</Big>}
      {on(18.3, 24.5) && <Big t={t} a={19.6} y={250} size={118} small="KUALA LUMPUR">MAKIN SESAK</Big>}
      {on(24.5, 30.6) && <><Big t={t} a={27.95} y={250} size={236} small="ANGGARAN KOS, US$">{count(27.95, 28.75, 8.1).toFixed(1)}</Big><Big t={t} a={28.95} y={600} size={104}>BILION</Big></>}
      {on(33.55, 37.4) && <Big t={t} a={33.65} y={250} size={104} plain small="YANG BERKORBAN">{"RATUSAN\nPEKERJA"}</Big>}
      {on(37.4, 40.36) && <Big t={t} a={37.75} y={250} size={190} small="OGOS">1995</Big>}
      {on(40.36, 46.75) && <><Big t={t} a={41.75} b={43.5} y={260} size={118} red>KRISIS ASIA</Big><Big t={t} a={44.3} y={230} size={250} red small="NILAI RINGGIT">{`-${Math.round(count(44.3, 45.9, 40))}%`}</Big></>}
      {on(46.75, 49.8) && <Big t={t} a={47.5} y={230} size={220} red small="EKONOMI 1998">{`-${count(47.5, 49, 6.7).toFixed(1)}%`}</Big>}
      {on(49.8, 52.65) && <Big t={t} a={50.5} y={250} size={110}>{"TERUS\nBERGERAK"}</Big>}
      {on(58.8, 61.7) && <Big t={t} a={59} y={250} size={100} plain small="KALAU MENANG">PUTRAJAYA…</Big>}
      {on(61.7, 65.9) && <Big t={t} a={64.2} y={230} size={128} small="PUTRAJAYA">{"MILIK\nRAKYAT"}</Big>}
      {on(65.9, 70.05) && <Big t={t} a={67.85} y={230} size={190} small="PEJABAT PM PINDAH">1999</Big>}
      {on(70.05, 74.05) && <Big t={t} a={72.1} y={250} size={92} small="2001">{"WILAYAH\nPERSEKUTUAN"}</Big>}
      {on(74.05, 78) && <><Big t={t} a={74.5} b={75.6} y={270} size={92} plain>DARI LADANG</Big><Big t={t} a={76} y={250} size={124} small="HARI INI">PUTRAJAYA</Big></>}
      {t >= 78 && <End t={t} />}
      {credit && <div style={{ position: "absolute", left: 0, right: 0, top: 1592, textAlign: "center", fontFamily: MONT, fontWeight: 600, fontSize: 23, color: "#EFE8DC", opacity: 0.75, textShadow: "0 1px 6px #000" }}>{credit}</div>}
      <Captions lines={words} t={real} />
      <div style={{ position: "absolute", right: 56, top: 128, fontFamily: MONT, fontWeight: 700, fontSize: 26, color: "#fff", opacity: 0.7, textShadow: "0 1px 8px rgba(0,0,0,.8)" }}>{(project as { watermark?: string }).watermark}</div>
    </AbsoluteFill>
  );
};

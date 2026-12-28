import { ThreeCanvas } from "@remotion/three";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut, easeOut, lerp, pop, prog, rnd, useFont, type FilmProps, type Line } from "../lib/film";
import { MONT } from "../fakta/paper";
import { BURST, CUT, flash, HIT, STOP, World } from "./world";

const GOLD = "#F2C879", RED = "#C4252F", CREAM = "#EFE8DC", INK = "#0d0b0a";
const full: CSSProperties = { position: "absolute", inset: 0 };

/** Metal-gold headline: letters rise out of a blur while the tracking opens. */
export const Big: React.FC<{ t: number; a: number; b?: number; y: number; size: number; children: string; red?: boolean; plain?: boolean; small?: string; track?: number }> = ({ t, a, b = 999, y, size, children, red, plain, small, track = 0.05 }) => {
  if (t < a - 0.02 || t > b) return null;
  const k = easeOut(prog(t, a, a + 0.45)), out = prog(t, b - 0.25, b), slow = (t - a) * 0.008;
  const fill = plain ? CREAM : red ? "linear-gradient(#ff6a5c, #c4252f 55%, #7c1018)" : "linear-gradient(#fff3d2 8%, #f2c879 42%, #b57f33 60%, #f7dca0 88%)";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: MONT, fontWeight: 900, fontSize: size, lineHeight: 1.02, letterSpacing: `${lerp(track * 4, track, k) * 0.35 + slow * 0.25}em`, opacity: k * (1 - out), filter: `blur(${(1 - k) * 14 + out * 10}px) drop-shadow(0 6px 22px rgba(0,0,0,.75))`, transform: `scale(${lerp(1.18, 1, k) + slow})` }}>
      {small && <div style={{ fontSize: Math.max(30, size * 0.24), fontWeight: 700, letterSpacing: "0.3em", color: CREAM, marginBottom: 12, paddingLeft: "0.3em" }}>{small}</div>}
      <span style={{ background: fill, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", padding: "0 0.1em", whiteSpace: "pre" }}>{children}</span>
    </div>
  );
};

/** Real photograph with a slow push, graded to the film. */
const Photo: React.FC<{ file: string; t: number; a: number; len: number; pos?: string; from?: number; to?: number; x?: [number, number]; grade?: string }> = ({ file, t, a, len, pos = "50% 50%", from = 1.05, to = 1.2, x = [0, 0], grade = "contrast(1.08) saturate(.9) sepia(.18) brightness(.92)" }) => {
  const k = prog(t, a, a + len);
  return <Img src={staticFile(file)} style={{ ...full, width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, transform: `scale(${lerp(from, to, k)}) translateX(${lerp(x[0], x[1], k)}px)`, filter: grade }} />;
};
export const Tun: React.FC<{ t: number }> = ({ t }) => {
  const k = prog(t, CUT[1], CUT[2]), g = easeInOut(prog(t, 8.1, 10.0));
  const pts = useMemo(() => Array.from({ length: 34 }, (_, i) => { const u = i / 33; return [40 + u * 1000, 1085 + Math.sin(u * 9) * 18 + (rnd(i * 7) - 0.5) * 40 + (u > 0.35 ? ((u - 0.35) / 0.65) ** 1.3 * 300 : 0)]; }), []);
  const n = g * 33, vis = pts.slice(0, Math.floor(n) + 1), f = n % 1, i = Math.floor(n);
  if (i < 33) vis.push([lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]);
  const d = vis.map((p, j) => `${j ? "L" : "M"}${p[0]} ${p[1]}`).join(""), end = vis[vis.length - 1];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(80% 50% at 50% 40%, #3a1310, #0d0808 75%)", perspective: 1500 }}>
      <Img src={staticFile("tun95.jpg")} style={{ ...full, width: "100%", height: "100%", objectFit: "cover", filter: "blur(34px) brightness(.32) sepia(.5)", transform: `scale(${1.25 + k * 0.08})` }} />
      <div style={{ position: "absolute", left: 210, top: 385, width: 660, height: 760, transform: `translateY(${lerp(16, -14, k)}px) rotateY(${lerp(-13, 7, easeInOut(k))}deg) rotateX(2deg) scale(${lerp(0.96, 1.1, k)})`, background: "#efe6d4", padding: 20, boxShadow: "0 60px 120px rgba(0,0,0,.8)" }}>
        <div style={{ width: "100%", height: "100%", overflow: "hidden", position: "relative" }}>
          <Img src={staticFile("tun95.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 12%", filter: "contrast(1.05) saturate(.82) sepia(.14)" }} />
          <div style={{ ...full, background: `linear-gradient(105deg, transparent ${lerp(-30, 80, k)}%, rgba(255,226,170,.26) ${lerp(-15, 95, k)}%, transparent ${lerp(0, 110, k)}%)` }} />
        </div>
      </div>
      <svg width={1080} height={1920} style={full}>
        {g > 0 && <><path d={`${d}L${end[0]} 1920L60 1920Z`} fill="url(#r)" opacity={0.55} /><path d={d} fill="none" stroke={RED} strokeWidth={26} opacity={0.35} style={{ filter: "blur(12px)" }} /><path d={d} fill="none" stroke="#ff4a45" strokeWidth={10} strokeLinejoin="round" /><circle cx={end[0]} cy={end[1]} r={17} fill="#ffd9c0" /></>}
        <defs><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b3212b" stopOpacity={0.75} /><stop offset="1" stopColor="#b3212b" stopOpacity={0} /></linearGradient></defs>
      </svg>
      <Big t={t} a={6.3} y={196} size={92} small="TUN DR">MAHATHIR</Big>
    </AbsoluteFill>
  );
};

/** "Membazir!" and the 1999 report, set as a quotation card and not as a fake newspaper. */
export const Debate: React.FC<{ t: number }> = ({ t }) => {
  const c = t > 56.72, k = prog(t, 52.65, 56.7), z = easeInOut(prog(t, 57.5, 58.8));
  const hot = easeOut(prog(t, 58.05, 58.5));
  if (!c) return (
    <AbsoluteFill style={{ background: "#120606" }}>
      <Photo file="malam.jpg" t={t} a={52.6} len={4.2} pos="37% 50%" from={1.05} to={1.2} grade="grayscale(1) contrast(1.05) brightness(2.6)" />
      <AbsoluteFill style={{ background: "linear-gradient(#d01a25, #8a0f18)", mixBlendMode: "multiply" }} />
      <AbsoluteFill style={{ background: "radial-gradient(70% 45% at 50% 45%, transparent, rgba(8,2,2,.6))" }} />
      {Array.from({ length: 7 }, (_, i) => { const s = pop(t, 53.45 + i * 0.09, 1.8, 7); return s > 0.01 && <div key={i} style={{ position: "absolute", left: [50, 600, 330, 40, 690, 120, 560][i], top: [420, 370, 610, 860, 900, 1130, 1160][i] + Math.sin(t * 2 + i) * 9, transform: `scale(${s}) rotate(${[-12, 9, -5, 8, -9, 6, -7][i]}deg)`, fontFamily: MONT, fontWeight: 900, fontSize: [62, 54, 70, 50, 44, 56, 48][i], color: "#ff8a7a", opacity: t > 55.4 ? 0.12 : 0.5 }}>{i % 2 ? "MEMBAZIR" : "MEMBAZIR!"}</div>; })}
      <Big t={t} a={55.42} y={760} size={158} red={false} plain small="KATA PEMBANGKANG">MEMBAZIR!</Big>
      <AbsoluteFill style={{ background: "#fff", opacity: 0.5 * Math.exp(-Math.max(0, t - 55.42) * 12) * +(t > 55.42) + 0 * k }} />
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={{ background: "radial-gradient(75% 45% at 50% 42%, #43180f, #0c0706 80%)", perspective: 1400 }}>
      <div style={{ position: "absolute", left: 90, top: 430, width: 900, transform: `rotateX(${lerp(24, 4, easeOut(prog(t, 56.7, 57.4)))}deg) rotateZ(${lerp(-4, -1.5, prog(t, 56.7, 58.9))}deg) scale(${lerp(0.94, 1.13, z)})`, opacity: easeOut(prog(t, 56.72, 57)), background: "linear-gradient(160deg, #efe4cc, #cdbb98)", boxShadow: "0 70px 130px rgba(0,0,0,.85)", padding: "58px 60px 62px", color: "#1a1412", fontFamily: MONT }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 29, fontWeight: 800, letterSpacing: "0.08em", borderBottom: "5px solid #1a1412", paddingBottom: 20 }}><span>LAPORAN BERITA</span><span>JULAI 1999</span></div>
        <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.2, marginTop: 40 }}>“…yang dilaporkan berkata akan <span style={{ background: `linear-gradient(90deg, ${RED} ${hot * 100}%, transparent ${hot * 100}%)`, color: hot > 0.5 ? "#fff" : "#1a1412", padding: "0 .12em" }}>melelong</span> Putrajaya jika berjaya membentuk Kerajaan.”</div>
        <div style={{ fontSize: 28, fontWeight: 600, marginTop: 40, opacity: 0.8 }}>Berita Harian, 21 Julai 1999, merujuk Presiden PAS ketika itu</div>
      </div>
    </AbsoluteFill>
  );
};

const Reveal: React.FC<{ t: number }> = ({ t }) => {
  if (t < 70.05) return null;
  if (t < 74.05) {
    const second = t > 72.02;
    return <AbsoluteFill style={{ background: INK }}>
      {second ? <Photo file="masjid.jpg" t={t} a={72} len={2.1} from={1.18} to={1.06} /> : <Photo file="sky.jpg" t={t} a={70} len={2.1} from={1.05} to={1.16} x={[24, -24]} />}
      <AbsoluteFill style={{ background: "linear-gradient(rgba(10,6,4,.72), transparent 34%, transparent 55%, rgba(10,6,4,.8))" }} />
    </AbsoluteFill>;
  }
  // the plantation is wiped away by the city that stands there now
  const k = easeInOut(prog(t, 75.2, 76.05));
  return <AbsoluteFill style={{ clipPath: `polygon(0 ${lerp(112, -14, k)}%, 100% ${lerp(100, -26, k)}%, 100% 130%, 0 130%)` }}>
    <Photo file="aerial.jpg" t={t} a={75} len={3.2} from={1.22} to={1.06} grade="contrast(1.12) saturate(.95) sepia(.16) brightness(.95)" />
    <AbsoluteFill style={{ background: "linear-gradient(rgba(10,6,4,.7), transparent 36%, transparent 55%, rgba(10,6,4,.8))" }} />
  </AbsoluteFill>;
};

const Icon: React.FC<{ kind: number; s: number; on: number }> = ({ kind, s, on }) => (
  <svg width={150} height={150} viewBox="0 0 100 100" style={{ transform: `scale(${s})`, filter: `drop-shadow(0 0 ${on * 26}px rgba(242,200,121,.9)) drop-shadow(0 8px 16px rgba(0,0,0,.6))` }}>
    <circle cx={50} cy={50} r={47} fill={on > 0.5 ? GOLD : "rgba(20,12,9,.82)"} stroke={GOLD} strokeWidth={3} />
    <g fill={on > 0.5 ? "#1a100a" : GOLD}>
      {kind === 0 && <path d="M50 74C24 56 24 42 28 35c5-9 17-8 22 2 5-10 17-11 22-2 4 7 4 21-22 39z" />}
      {kind === 1 && <path d="M28 30h44a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H50L36 76V64h-8a6 6 0 0 1-6-6V36a6 6 0 0 1 6-6z" />}
      {kind === 2 && <path d="M56 27l24 21-24 21V57c-16 0-26 5-33 16 1-20 12-33 33-35z" />}
    </g>
  </svg>
);
export const End: React.FC<{ t: number }> = ({ t }) => {
  const a = easeOut(prog(t, 78.7, 79.15)), b = easeOut(prog(t, 80.05, 80.5)), cta = easeInOut(prog(t, 81.0, 81.5));
  const card = (k: number, c: string, word: string, side: number, sub: string) => (
    <div style={{ position: "absolute", left: 70, top: side < 0 ? 330 : 640, width: 940, height: 280, transform: `translateX(${(1 - k) * side * 700}px) scale(${1 - cta * 0.04})`, opacity: k, background: c, boxShadow: "0 40px 80px rgba(0,0,0,.6)", border: "3px solid rgba(255,226,170,.55)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: MONT }}>
      <div style={{ fontWeight: 900, fontSize: 116, letterSpacing: ".01em", color: side < 0 ? "#1d1208" : "#fff", lineHeight: 1 }}>{word}</div>
      <div style={{ fontWeight: 700, fontSize: 32, letterSpacing: ".04em", marginTop: 14, color: side < 0 ? "#3a240c" : "#ffd9d0" }}>{sub}</div>
    </div>
  );
  return <>
    <AbsoluteFill style={{ background: "rgba(12,7,5,.34)" }} />
    <Big t={t} a={78.2} y={196} size={78} plain>BAGI KAU?</Big>
    {card(a, "linear-gradient(120deg, #fbe3ad, #dba750)", "BERBALOI", -1, "komen 1")}
    {card(b, "linear-gradient(120deg, #cf2b34, #7d0f18)", "MEMBAZIR", 1, "komen 2")}
    <div style={{ position: "absolute", left: 0, right: 0, top: 1040, display: "flex", justifyContent: "center", gap: 56, opacity: cta }}>
      {[81.45, 82.25, 82.85].map((at, i) => <Icon key={i} kind={i} on={easeOut(prog(t, at, at + 0.12))} s={0.86 + 0.14 * cta + 0.24 * Math.exp(-Math.max(0, t - at) * 6) * +(t > at)} />)}
    </div>
  </>;
};

export const Captions: React.FC<{ lines: Line[]; t: number }> = ({ lines, t }) => {
  const line = lines.find((l) => t >= l.start - 0.08 && t < l.end + 0.28);
  if (!line) return null;
  const cards: number[][] = [[]];
  line.words.forEach((w, i) => { const c = cards[cards.length - 1], txt = c.map((j) => line.words[j].w).join(" "); const over = (txt + " " + w.w).length; if (c.length && (over > (/[.!?]$/.test(w.w) ? 25 : 21) || /[.!?]$/.test(txt) || (/,$/.test(txt) && txt.length > 8))) cards.push([i]); else c.push(i); });
  const n = Math.max(0, cards.findLastIndex((c) => t >= line.words[c[0]].s - 0.06)), card = cards[n], k = easeOut(prog(t, line.words[card[0]].s - 0.1, line.words[card[0]].s + 0.1));
  const now = Math.max(card[0], line.words.findLastIndex((w) => t >= w.s - 0.03)), size = Math.min(76, 1500 / card.map((j) => line.words[j].w).join(" ").length);
  return <div style={{ position: "absolute", left: 40, right: 40, top: 1420, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.01em", whiteSpace: "nowrap", opacity: k, transform: `translateY(${(1 - k) * 14}px)`, textShadow: "0 0 3px #000, 0 3px 4px rgba(0,0,0,.95), 0 0 26px rgba(0,0,0,.9)" }}>
    {card.map((j, m) => <span key={j} style={{ color: j === now ? GOLD : "#fff" }}>{m ? " " : ""}{line.words[j].w}</span>)}
  </div>;
};

const Credit: React.FC<{ n: number; t: number; photo: boolean }> = ({ n, t, photo }) => {
  const c = n === 1 ? "Foto arkib, Pejabat PM, 17 Mac 1995: XTLOH, CC BY-SA 4.0" : n === 8 && t < 56.72 ? "Foto: Mukherjeesaikat, CC BY-SA 3.0 (diubah warna)" : n === 10 && t > 75.6 ? "Foto udara: Marufish, CC BY-SA 2.0"
    : n === 10 && t > 72.02 && t < 74.05 ? "Masjid Putra. Foto: Santaria Fi, CC BY 4.0" : n === 10 && t > 70.05 && t < 72.02 ? "Perdana Putra. Foto: @seefromthesky, CC0" : photo ? "" : "Ilustrasi 3D";
  return c ? <div style={{ position: "absolute", left: 0, right: 0, top: 1592, textAlign: "center", fontFamily: MONT, fontWeight: 600, fontSize: 23, color: CREAM, opacity: 0.75, textShadow: "0 1px 6px #000" }}>{c}</div> : null;
};

const noise = (() => { let u = ""; return () => { if (u) return u; const c = document.createElement("canvas"); c.width = c.height = 360; const g = c.getContext("2d")!, d = g.createImageData(360, 360); for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i * 0.137) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return (u = c.toDataURL()); }; })();
/** Grain, vignette, a drifting light leak */
export const Film: React.FC<{ t: number; frame: number }> = ({ t, frame }) => <>
  <AbsoluteFill style={{ background: "radial-gradient(95% 72% at 50% 46%, transparent 45%, rgba(5,3,2,.62))" }} />
  <AbsoluteFill style={{ background: "linear-gradient(rgba(10,6,4,.5), rgba(10,6,4,.3) 22%, transparent 36%)" }} />
  <AbsoluteFill style={{ background: "linear-gradient(transparent 62%, rgba(6,4,3,.55) 76%, rgba(6,4,3,.7))" }} />
  <AbsoluteFill style={{ background: `radial-gradient(60% 34% at ${50 + Math.sin(t * 0.31) * 55}% ${18 + Math.sin(t * 0.23) * 14}%, rgba(255,150,70,.17), transparent)`, mixBlendMode: "screen" }} />
  <AbsoluteFill style={{ backgroundImage: `url(${noise()})`, backgroundPosition: `${(rnd(frame) * 360) | 0}px ${(rnd(frame + 9) * 360) | 0}px`, opacity: 0.13, mixBlendMode: "overlay" }} />
</>;

export const Putrajaya: React.FC<FilmProps> = ({ project, words }) => {
  const frame = useCurrentFrame(), { fps, width, height } = useVideoConfig(), t = frame / fps, ready = useFont(MONT);
  if (!ready) return null;
  const n = CUT.findLastIndex((c) => t >= c), stage = n === 8 && t > 58.8;
  const photo = n === 1 || (n === 8 && !stage) || (n === 10 && t > 70.05 && t < 74.05) || (n === 10 && t > 76.1);
  // cuts breathe: a short dip and a warm flash
  const near = Math.min(...[...CUT.slice(1), 46.75, 49.8, 56.72, 58.8, 70.05, 72.02, 74.05].map((c) => (t < c ? (c - t) * 2.4 : t - c)));
  const dip = 0.55 * (1 - clamp(near / 0.13)), white = n === 7 ? flash(t) * 0.34 : 0, blast = t > BURST ? Math.exp(-(t - BURST) * 4.5) * 0.85 : t < 1.2 && t > HIT ? Math.exp(-(t - HIT) * 9) * 0.45 : 0;
  const held = t > STOP && t < BURST ? 0.35 : 0;
  const count = (a: number, b: number, to: number) => (to * easeOut(prog(t, a, b)));
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true }} style={{ ...full, visibility: photo ? "hidden" : "visible" }}>{!photo && <World t={t} />}</ThreeCanvas>
      {n === 1 && <Tun t={t} />}
      {n === 8 && !stage && <Debate t={t} />}
      {n === 10 && <Reveal t={t} />}
      {held > 0 && <AbsoluteFill style={{ background: "radial-gradient(60% 40% at 50% 48%, transparent, rgba(0,0,0,.9))", opacity: held }} />}
      <Film t={t} frame={frame} />
      <AbsoluteFill style={{ background: "#000", opacity: dip }} />
      <AbsoluteFill style={{ background: "#dfe8f6", opacity: white }} />
      <AbsoluteFill style={{ background: "radial-gradient(70% 45% at 50% 50%, #fff0c8, #ffb04a 60%, transparent)", opacity: blast, mixBlendMode: "screen" }} />

      {n === 0 && <Big t={t} a={0.2} b={5.45} y={250} size={150} small="BANDAR INI PERNAH NAK">DILELONG</Big>}
      {n === 2 && <><Big t={t} a={11.5} b={16} y={270} size={70} plain>DULU, DI SINI…</Big><Big t={t} a={16.72} y={270} size={122} small="NAMANYA">{"PRANG\nBESAR"}</Big></>}
      {n === 3 && <Big t={t} a={19.6} y={250} size={118} small="KUALA LUMPUR">MAKIN SESAK</Big>}
      {n === 4 && <Big t={t} a={27.95} y={250} size={236} small="ANGGARAN KOS, US$">{`${count(27.95, 28.75, 8.1).toFixed(1)}`}</Big>}
      {n === 4 && <Big t={t} a={28.95} y={600} size={104}>BILION</Big>}
      {n === 5 && <Big t={t} a={33.65} y={250} size={96} plain small="YANG BERKORBAN">{"RATUSAN\nPEKERJA"}</Big>}
      {n === 6 && <Big t={t} a={37.75} y={250} size={190} small="OGOS">1995</Big>}
      {n === 7 && t < 46.75 && <><Big t={t} a={41.75} b={43.5} y={260} size={118} red>KRISIS ASIA</Big><Big t={t} a={44.3} y={230} size={250} red small="NILAI RINGGIT">{`-${Math.round(count(44.3, 45.9, 40))}%`}</Big></>}
      {n === 7 && t >= 46.75 && t < 49.8 && <Big t={t} a={47.5} y={230} size={220} red small="EKONOMI 1998">{`-${count(47.5, 49, 6.7).toFixed(1)}%`}</Big>}
      {n === 7 && t >= 49.8 && <Big t={t} a={50.5} y={250} size={98}>{"TERUS\nBERGERAK"}</Big>}
      {stage && t < CUT[9] && <Big t={t} a={59.0} b={60.9} y={250} size={86} plain small="KALAU MENANG">PUTRAJAYA…</Big>}
      {n === 9 && <Big t={t} a={64.2} y={250} size={128} small="PUTRAJAYA">{"MILIK\nRAKYAT"}</Big>}
      {n === 10 && t < 70.05 && <Big t={t} a={67.85} y={250} size={190} small="PEJABAT PM PINDAH">1999</Big>}
      {n === 10 && t > 70.05 && t < 74.05 && <Big t={t} a={72.1} y={250} size={92} small="2001">{"WILAYAH\nPERSEKUTUAN"}</Big>}
      {n === 10 && t > 74.05 && <><Big t={t} a={74.5} b={75.6} y={270} size={92} plain>DARI LADANG</Big><Big t={t} a={76.0} y={250} size={112} small="HARI INI">PUTRAJAYA</Big></>}
      {n === 11 && <End t={t} />}
      <Credit n={n} t={t} photo={photo} />
      <Captions lines={words} t={t} />
      <div style={{ position: "absolute", right: 56, top: 128, fontFamily: MONT, fontWeight: 700, fontSize: 26, color: "#fff", opacity: 0.7, textShadow: "0 1px 8px rgba(0,0,0,.8)" }}>{(project as { watermark?: string }).watermark}</div>
    </AbsoluteFill>
  );
};

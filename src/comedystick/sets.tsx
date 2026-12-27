import { rnd } from "../lib/film";
import { Flat, ink, useT, type V } from "./engine";
import { INK } from "./stick";

type G = CanvasRenderingContext2D;
const blade = (g: G, x: number, y: number, a: number, l: number, w: number, c: string) => {
  g.save(); g.translate(x, y); g.rotate(a);
  ink(g, c, () => { g.moveTo(0, 0); g.quadraticCurveTo(-w, -l * 0.55, 0, -l); g.quadraticCurveTo(w, -l * 0.55, 0, 0); });
  g.beginPath(); g.moveTo(0, -l * 0.12); g.lineTo(0, -l * 0.86); g.globalAlpha = 0.45; g.lineWidth *= 0.5; g.stroke(); g.restore();
};

/** broad leaves, fanned out */
export const Semak: React.FC<{ p: V; s?: number; seed?: number; c?: string[] }> = ({ p, s = 1, seed = 1, c = ["#2F7D3B", "#4C9F3F", "#236B3C"] }) => {
  const t = useT();
  return <Flat w={2.6} h={1.8} p={p} k={s} r={[0, 0, Math.sin(t * 1.4 + seed) * 0.02]} draw={(g, W, H) => { for (let i = 0; i < 11; i++) { const j = (i * 5) % 11; blade(g, W / 2 + (j - 5) * 12, H - 6, (j - 5) * 0.23, H * (0.62 + rnd(seed + j) * 0.3), 44, c[j % c.length]); } }} />;
};
/** a round-crowned tree */
export const Pokok: React.FC<{ p: V; s?: number; c?: string; trunk?: string }> = ({ p, s = 1, c = "#4C9F3F", trunk = "#7A4A2B" }) => {
  const t = useT();
  return <Flat w={3} h={4} p={p} k={s} px={160} r={[0, 0, Math.sin(t * 1.1 + p[0]) * 0.012]} draw={(g, W, H) => {
    ink(g, trunk, () => { g.moveTo(W * 0.42, H); g.quadraticCurveTo(W * 0.47, H * 0.7, W * 0.45, H * 0.45); g.lineTo(W * 0.56, H * 0.45); g.quadraticCurveTo(W * 0.54, H * 0.7, W * 0.6, H); g.closePath(); });
    const b = [[0.5, 0.2, 0.17], [0.27, 0.33, 0.19], [0.73, 0.33, 0.19], [0.5, 0.42, 0.2]];
    for (const [x, y, r] of b) ink(g, c, () => g.arc(W * x, H * y, W * r, 0, 7));
    for (const [x, y, r] of b) ink(g, c, () => g.arc(W * x, H * y, W * r - 6, 0, 7), 0);
    g.globalAlpha = 0.25; for (const [x, y, r] of b) ink(g, "#fff", () => g.ellipse(W * (x - 0.05), H * (y - 0.045), W * r * 0.45, W * r * 0.3, -0.5, 0, 7), 0);
  }} />;
};

const PX = 90;
const ground = (c: string, dark: string) => (g: G, W: number, H: number) => {
  g.fillStyle = c; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.beginPath(); g.ellipse(rnd(i) * W, rnd(i + 500) * H, 6 + rnd(i + 90) * 26, 3 + rnd(i + 40) * 7, 0, 0, 7); g.fillStyle = dark; g.globalAlpha = 0.16 + rnd(i + 7) * 0.2; g.fill(); }
};
const Floor: React.FC<{ w: number; d: number; z?: number; draw: (g: G, W: number, H: number) => void }> = ({ w, d, z = 0, draw }) => <Flat w={w} h={d} p={[0, 0, z]} r={[-Math.PI / 2, 0, 0]} px={PX} draw={draw} lit center shadow={false} />;

/** Outdoors: ground, hedge, trees, hills. Change the colours to change the place and the hour. */
export const Luar: React.FC<{ tanah?: string; gelap?: string; bukit?: string; daun?: string[]; pokok?: string; children?: React.ReactNode }> = ({ tanah = "#D9A441", gelap = "#A86F1E", bukit = "#7FB79A", daun, pokok = "#4C9F3F", children }) => (
  <>
    <Floor w={26} d={18} z={-2} draw={ground(tanah, gelap)} />
    <Flat w={34} h={7} p={[0, -0.3, -11]} px={50} shadow={false} draw={(g, W, H) => { for (const [x, y, r] of [[0.15, 1.1, 0.75], [0.5, 1.25, 0.95], [0.85, 1.12, 0.8]]) ink(g, bukit, () => g.ellipse(W * x, H * y, W * 0.27, H * r, 0, 0, 7)); }} />
    <Pokok p={[-3.4, 0, -4.6]} s={1.35} c={pokok} /><Pokok p={[3.7, 0, -5.4]} s={1.5} c={pokok} /><Pokok p={[0.7, 0, -7.4]} s={1.3} c={pokok} />
    {[-5, -3.2, -1.5, 0.2, 1.9, 3.6, 5.3].map((x, i) => <Semak key={i} p={[x, 0, -3.9 - (i % 2) * 0.5]} s={0.85 + rnd(i) * 0.35} seed={i * 3} c={daun} />)}
    {children}
  </>
);

/** Indoors: a floor, three walls and a ceiling. lantai: kotak = checkerboard, papan = boards, polos = plain */
export const Bilik: React.FC<{ dinding?: string; panel?: string; lantai?: "kotak" | "papan" | "polos"; warnaLantai?: [string, string]; siling?: string; w?: number; d?: number; h?: number; children?: React.ReactNode }> = ({ dinding = "#F2E3B8", panel = "#4FA79B", lantai = "kotak", warnaLantai = ["#F4EFE2", "#2B2A33"], siling = "#EFE9DA", w = 7, d = 7, h = 4.2, children }) => {
  const wall = (g: G, W: number, H: number) => {
    g.fillStyle = dinding; g.fillRect(0, 0, W, H);
    const y = H * 0.68;
    g.fillStyle = panel; g.fillRect(0, y, W, H - y);
    g.lineWidth = 3; g.globalAlpha = 0.45; for (let x = 0; x < W; x += PX * 0.45) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, H); g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = 9; g.fillStyle = "#fff8"; g.fillRect(0, y - 12, W, 12);
    for (const q of [y, y - 14, H - 3]) { g.beginPath(); g.moveTo(0, q); g.lineTo(W, q); g.lineWidth = 6; g.stroke(); }
    g.lineWidth = 12; g.strokeRect(0, 0, W, H);
  };
  const floor = (g: G, W: number, H: number) => {
    const [a, b] = warnaLantai;
    g.fillStyle = a; g.fillRect(0, 0, W, H);
    if (lantai === "kotak") { const s = PX * 0.7; g.fillStyle = b; for (let y = 0; y * s < H; y++) for (let x = y % 2; x * s < W; x += 2) g.fillRect(x * s, y * s, s, s); }
    if (lantai === "papan") { g.strokeStyle = b; g.lineWidth = 4; for (let y = 0, i = 0; y < H; y += PX * 0.5, i++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); for (let x = rnd(i) * 200; x < W; x += 230) { g.moveTo(x, y); g.lineTo(x, y + PX * 0.5); } g.stroke(); } }
    g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(0, 0, W, H);
  };
  return (
    <>
      <Floor w={w} d={d} z={0} draw={floor} />
      <Flat w={w} h={h} p={[0, 0, -d / 2]} px={PX} draw={wall} lit shadow={false} />
      {[-1, 1].map((s) => <Flat key={s} w={d} h={h} p={[(s * w) / 2, 0, 0]} r={[0, (-s * Math.PI) / 2, 0]} px={PX} draw={wall} lit shadow={false} />)}
      <Flat w={w} h={d} p={[0, h, 0]} r={[Math.PI / 2, 0, 0]} px={PX} center shadow={false} draw={(g, W, H) => { g.fillStyle = siling; g.fillRect(0, 0, W, H); g.lineWidth = 3; g.globalAlpha = 0.35; for (let x = 0; x < W; x += PX) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.moveTo(0, x); g.lineTo(W, x); g.stroke(); } }} />
      {children}
    </>
  );
};

/** Inside something (stomach, pipe, cave, skin): nested openings with real parallax. warna = near to far */
export const Rongga: React.FC<{ warna?: string[]; cecair?: string; children?: React.ReactNode }> = ({ warna = ["#8E2F45", "#B94A5C", "#DB7479", "#F2A79B"], cecair = "#B8CF3A", children }) => {
  const t = useT();
  return (
    <>
      <Flat w={16} h={14} p={[0, 1.6, -5]} px={24} center shadow={false} draw={(g, W, H) => { g.fillStyle = warna[3]; g.fillRect(0, 0, W, H); }} />
      {[2, 1, 0].map((i) => (
        <Flat key={i} w={16} h={14} p={[0, 1.6, [1.1, -1.4, -3.6][i]]} px={90} center shadow={false} k={1 + Math.sin(t * 2.2 - i * 0.7) * 0.012} draw={(g, W, H) => {
          const hole = () => { for (let a = 0; a <= 72; a++) { const q = (a / 72) * Math.PI * 2, r = (2.15 + i * 0.12 + Math.sin(q * 7 + i * 2) * 0.13) * 90; g.lineTo(W / 2 + Math.cos(q) * r * 0.92, H / 2 + Math.sin(q) * r * 1.3); } g.closePath(); };
          g.beginPath(); g.rect(0, 0, W, H); hole(); g.fillStyle = warna[i]; g.fill("evenodd");
          g.beginPath(); hole(); g.lineWidth = 15; g.stroke();
          for (let j = 0; j < 26; j++) { const q = j * 0.242 + i, r = (2.75 + rnd(j + i * 40) * 0.8) * 90; g.save(); g.translate(W / 2 + Math.cos(q) * r * 0.92, H / 2 + Math.sin(q) * r * 1.3); g.rotate(q); ink(g, "rgba(255,255,255,.14)", () => g.ellipse(0, 0, 30, 15, 0, 0, 7), 0); g.restore(); }
        }} />
      ))}
      {cecair && [0, 1].map((i) => <Flat key={`c${i}`} w={9} h={2.4} p={[Math.sin(t * 1.7 + i * 2) * 0.16, -2.15 + i * -0.18, -2.2 + i * 2.2]} px={90} shadow={false} draw={(g, W, H) => ink(g, cecair, () => { g.moveTo(-20, H + 20); g.lineTo(-20, 40); for (let x = 0; x <= W + 20; x += 10) g.lineTo(x, 34 + Math.sin(x / 38 + i * 2) * 15); g.lineTo(W + 20, H + 20); g.closePath(); }, 11)} />)}
      {children}
    </>
  );
};

/** comic explosion. Give `k` = pop(t, at) */
export const Letup: React.FC<{ p: V; k: number; s?: number }> = ({ p, k, s = 1 }) => (
  <Flat w={3} h={3} p={p} k={k * s} center draw={(g, W, H) => { for (const [r, c] of [[0.47, "#D3241A"], [0.35, "#F58A1F"], [0.22, "#FFE23A"]] as [number, string][]) ink(g, c, () => { for (let i = 0; i < 24; i++) { const q = (i / 24) * Math.PI * 2, d = W * r * (i % 2 ? 0.62 : 0.86 + rnd(i) * 0.14); g.lineTo(W / 2 + Math.cos(q) * d, H / 2 + Math.sin(q) * d); } g.closePath(); }, 11); }} />
);

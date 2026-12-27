import "@fontsource-variable/montserrat/wght.css";
import { useMemo } from "react";
import { easeInOut, prog, rnd } from "../lib/film";

export const MONT = "'Montserrat Variable', sans-serif";
export const C: Record<string, string> = { navy: "#0E1726", red: "#E33844", yellow: "#FCD40A", cream: "#EFECE1", white: "#FFFFFF", grey: "#7D8694", sky: "#C3CEDC", stone: "#D5D1C8" };
export const col = (c?: string, d = "navy") => C[c ?? d] ?? c ?? C[d];
export const isDark = (bg?: string) => bg === "navy" || bg === "red";
export const W = 1080, H = 1920;
export const SHADOW = "0 16px 26px rgba(10,16,28,.28)";

/** A torn paper edge along x (0..len): rough fibres on top of a slow wander. */
const edge = (len: number, seed: number, amp = 1) => {
  const pts: [number, number][] = [];
  for (let x = -20, i = 0; x <= len + 40; x += 13, i++) {
    const wander = Math.sin(x / 170 + seed) * 11 + Math.sin(x / 71 + seed * 2.7) * 6;
    pts.push([x, (wander + (rnd(seed * 91 + i) - 0.5) * 13) * amp]);
  }
  return pts;
};
const path = (pts: [number, number][], len: number, depth: number, dy = 0) =>
  `M${pts.map(([x, y]) => `${x.toFixed(0)} ${(y + dy).toFixed(1)}`).join("L")}L${len + 40} ${depth}L-40 ${depth}Z`;

/** Coloured sheet with a torn, white-fibred top edge. Sits at `y`, fills downwards. */
export const Sheet: React.FC<{ color: string; seed: number; width?: number; height?: number; style?: React.CSSProperties }> = ({ color, seed, width = W, height = H, style }) => {
  const [a, b] = useMemo(() => [path(edge(width, seed), width, height), path(edge(width, seed + 5.3, 0.8), width, height, -15)], [seed, width, height]);
  return (
    <svg width={width} height={height} style={{ position: "absolute", overflow: "visible", ...style }}>
      <path d={b} fill="rgba(10,16,28,.20)" transform="translate(0 -9)" />
      <path d={b} fill="#FBFAF5" />
      <path d={a} fill={color} />
    </svg>
  );
};

/** Moves a whole scene in as a sheet of paper; the torn edge leads. */
export const TearIn: React.FC<{ t: number; t0: number; from: string; color: string; seed: number; children: React.ReactNode }> = ({ t, t0, from, color, seed, children }) => {
  const k = easeInOut(prog(t, t0, t0 + 0.5));
  if (from === "cut" || k >= 1) return <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{children}</div>;
  const k2 = easeInOut(prog(t, t0 + 0.12, t0 + 0.62)); // "double": a yellow sheet runs ahead of the scene
  const at = (q: number) => 1 - q;
  const move = (q: number) => from === "left" ? `translateX(${-at(q) * (W + 90)}px)` : from === "right" ? `translateX(${at(q) * (W + 90)}px)` : from === "down" ? `translateY(${-at(q) * (H + 90)}px)` : `translateY(${at(q) * (H + 90)}px)`;
  const lead = (c: string): React.ReactNode => {
    if (from === "right") return <Sheet color={c} seed={seed} width={H} height={200} style={{ left: 0, top: 0, transformOrigin: "0 0", transform: `translate(0px, ${H}px) rotate(-90deg)` }} />;
    if (from === "left") return <Sheet color={c} seed={seed} width={H} height={200} style={{ left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${W}px, 0px) rotate(90deg)` }} />;
    if (from === "down") return <Sheet color={c} seed={seed} height={200} style={{ left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${W}px, ${H}px) rotate(180deg)` }} />;
    return <Sheet color={c} seed={seed} height={200} style={{ left: 0, top: 0 }} />;
  };
  const q = from === "double" ? k2 : k;
  return (
    <>
      {from === "double" && (
        <div style={{ position: "absolute", inset: 0, transform: move(k) }}>{lead(C.yellow)}<div style={{ position: "absolute", inset: 0, top: 30, background: C.yellow }} /></div>
      )}
      <div style={{ position: "absolute", inset: 0, transform: move(q) }}>
        {lead(color)}
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", clipPath: from === "left" ? "inset(0 24px 0 0)" : from === "right" ? "inset(0 0 0 24px)" : from === "down" ? "inset(0 0 24px 0)" : "inset(24px 0 0 0)" }}>{children}</div>
      </div>
    </>
  );
};

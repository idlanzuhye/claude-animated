import "@fontsource-variable/bricolage-grotesque/standard.css";
import { useEffect, useState } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";

export type Word = { w: string; s: number; e: number };
export type Line = { id: string; start: number; end: number; words: Word[] };
export type FilmProps = {
  project: { fps: number; seconds: number; width: number; height: number; lines: { id: string; caption?: boolean }[] };
  words: Line[];
  music: { period: number; beats: number[]; energy: number[] };
  /** only for scene films such as Fakta: written by studio/audio/timeline.py */
  scenes?: unknown[];
};

export const FONT = "'Bricolage Grotesque Variable', sans-serif";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0..1 progress of t through [a, b] */
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOut = (k: number) => 1 - (1 - k) ** 3;
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** overshoots, then settles at 1 */
export const pop = (t: number, at: number, freq = 2.6, damp = 7) =>
  t <= at ? 0 : 1 - Math.exp(-damp * (t - at)) * Math.cos(2 * Math.PI * freq * (t - at));

/** Keyframes [time, ...values] through a smooth curve with continuous velocity. */
export const track = (t: number, keys: number[][]): number[] => {
  const n = keys.length - 1;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n][0]) return keys[n].slice(1);
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const [p0, p1, p2, p3] = [keys[Math.max(0, i - 1)], keys[i], keys[i + 1], keys[Math.min(n, i + 2)]];
  const h = p2[0] - p1[0];
  const u = (t - p1[0]) / h;
  return p1.slice(1).map((_, j) => {
    const c = j + 1;
    // zero velocity at the ends and wherever a key repeats its neighbour, so holds really hold
    const m1 = i === 0 || p0[c] === p1[c] ? 0 : (p2[c] - p0[c]) / (p2[0] - p0[0]);
    const m2 = i + 1 === n || p2[c] === p3[c] ? 0 : (p3[c] - p1[c]) / (p3[0] - p1[0]);
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1[c] + (u3 - 2 * u2 + u) * h * m1 + (-2 * u3 + 3 * u2) * p2[c] + (u3 - u2) * h * m2;
  });
};

/** Seconds, and the beat grid of the music. */
export const useTime = (music: FilmProps["music"]) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { t: frame / fps, B: (k: number) => k * music.period, energy: music.energy[frame] ?? 0.5 };
};

/** Holds the render until the font can be drawn, on canvas textures as well. */
export const useFont = (font = FONT) => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("font"));
  useEffect(() => {
    document.fonts.load(`800 100px ${font}`).then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [handle, font]);
  return ready;
};

/** Deterministic pseudo-random number, 0..1 */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

import "@fontsource/mali/latin-700.css";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { clamp, FONT, pop, rnd, useFont, type FilmProps } from "../lib/film";
import { BOX, drawStick, INK, REST, type Look, type Mouth, type Pose } from "./stick";

export type V = [number, number, number];
type Words = FilmProps["words"];
const Ctx = createContext<{ t: number; words: Words }>({ t: 0, words: [] });
export const useT = () => useContext(Ctx).t;

/** Start of a spoken word, so pictures land on it: when(words, "l3", "tipu") */
export const when = (words: Words, line: string, word?: string) => {
  const l = words.find((x) => x.id === line);
  if (!l) return 0;
  if (!word) return l.start;
  const w = l.words.find((x) => x.w.toLowerCase().startsWith(word.toLowerCase()));
  if (!w) throw new Error(`perkataan "${word}" tiada dalam baris ${line}`);
  return w.s;
};

/** Mouth shape from the vowels of the word being spoken. Null in silence. */
export const viseme = (words: Words, t: number): Mouth | null => {
  for (const l of words) {
    if (t < l.start || t > l.end) continue;
    const i = l.words.findLastIndex((w) => t >= w.s);
    const w = l.words[i];
    if (!w || t > w.e + 0.04) return null;
    const v = w.w.toLowerCase().match(/[aeiou]/g) ?? ["a"];
    const x = clamp((t - w.s) / Math.max(0.08, w.e - w.s), 0, 0.999) * v.length;
    if (x % 1 > 0.72) return "m";
    const c = v[Math.floor(x)];
    return c === "a" ? "a" : c === "o" || c === "u" ? "o" : "i";
  }
  return null;
};

const tex = (c: HTMLCanvasElement) => { const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; };

/** A character standing with its feet at `p`. `h` = height in world units. `talk` lip-syncs to the voice. */
export const Stick: React.FC<{ look: Look; p: V; h?: number; pose?: Partial<Pose>; talk?: boolean; seed?: number; r?: number; ry?: number; flip?: boolean }> = ({ look, p, h = 2.2, pose = {}, talk, seed = 1, r = 0, ry = 0, flip }) => {
  const { t, words } = useContext(Ctx);
  const [g, map] = useMemo(() => { const c = document.createElement("canvas"); c.width = BOX.w; c.height = BOX.h; return [c.getContext("2d")!, tex(c)] as const; }, []);
  useEffect(() => () => map.dispose(), [map]);
  const full: Pose = { ...REST, ...pose };
  if (talk) full.mouth = viseme(words, t) ?? full.mouth;
  const blink = (t + rnd(seed) * 2.6) % 2.7 < 0.1;
  if (blink && ["biasa", "separuh", "beliak"].includes(full.eyes)) full.eyes = "pejam";
  drawStick(g, look, full);
  map.needsUpdate = true;
  const H = h * (BOX.h / (BOX.feet - (BOX.head - 262)));
  const W = (H * BOX.w) / BOX.h, foot = ((BOX.h - BOX.feet) / BOX.h) * H;
  // breathing and a little nod on speech: never a frozen frame
  const beat = Math.sin(t * 3.1 + seed * 2) * 0.008 + (talk && viseme(words, t) ? Math.abs(Math.sin(t * 9)) * 0.016 : 0);
  return (
    <group position={p} rotation={[0, ry, r + Math.sin(t * 1.9 + seed) * 0.012]} scale={[(flip ? -1 : 1) * (1 - beat), 1 + beat, 1]}>
      <mesh position={[0, H / 2 - foot, 0]} castShadow>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={map} transparent alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Any drawn cut-out. `draw` works in pixels on a (w*px, h*px) canvas; it is drawn once, so animate with p / r / k. `p` is the centre of the bottom edge. */
export const Flat: React.FC<{ w: number; h: number; p: V; draw: (g: CanvasRenderingContext2D, W: number, H: number) => void; r?: V; k?: number; px?: number; lit?: boolean; shadow?: boolean; center?: boolean }> = ({ w, h, p, draw, r, k = 1, px = 220, lit, shadow = true, center }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas"); c.width = Math.round(w * px); c.height = Math.round(h * px);
    const g = c.getContext("2d")!; g.lineCap = g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 0.045 * px;
    draw(g, c.width, c.height);
    return tex(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  if (k <= 0.001) return null;
  return (
    <group position={p} rotation={r} scale={k}>
      <mesh position={[0, center ? 0 : h / 2, 0]} castShadow={shadow} receiveShadow={lit}>
        <planeGeometry args={[w, h]} />
        {lit ? <meshLambertMaterial map={map} transparent alphaTest={0.35} side={THREE.DoubleSide} /> : <meshBasicMaterial map={map} transparent alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />}
      </mesh>
    </group>
  );
};
/** fill, then ink the current path */
export const ink = (g: CanvasRenderingContext2D, fill: string | null, path: () => void, lw?: number) => {
  g.beginPath(); path();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw !== 0) { g.save(); g.strokeStyle = INK; if (lw) g.lineWidth = lw; g.stroke(); g.restore(); }
};

export type Shot = {
  /** seconds; the shot lasts until the next one starts */
  at: number;
  /** camera position and target. Low camera + small roll = the comic look */
  cam: V; look: V; fov?: number;
  /** share of the distance the camera travels toward its target during the shot */
  push?: number;
  /** degrees */
  roll?: number;
  /** seconds of impact shake, starting at this time */
  shake?: number;
  bg?: string;
  light?: { sun?: number; ambient?: number; color?: string; pos?: V };
  view: ReactNode;
};

const Rig: React.FC<{ s: Shot; k: number; t: number }> = ({ s, k, t }) => {
  const cam = useThree((x) => x.camera) as THREE.PerspectiveCamera;
  const a = new THREE.Vector3(...s.cam), b = new THREE.Vector3(...s.look);
  cam.position.copy(a.lerp(b, (s.push ?? 0.1) * k));
  const q = s.shake !== undefined && t >= s.shake ? Math.exp(-7 * (t - s.shake)) * 0.09 : 0;
  cam.position.x += Math.sin(t * 95) * q + Math.sin(t * 1.3) * 0.01;
  cam.position.y += Math.cos(t * 83) * q;
  cam.fov = s.fov ?? 42;
  cam.up.set(0, 1, 0);
  cam.lookAt(b);
  cam.rotateZ((((s.roll ?? 1.5) * Math.PI) / 180) * (0.7 + 0.3 * k));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return null;
};

/** rounded plank with one to three words. `x`, `y` in % of the frame; y is kept off the captions and the platform's buttons */
export type Label = { at: number; to: number; text: string; x: number; y: number; bg?: string; fg?: string; tilt?: number; size?: number; stamp?: boolean };
const Labels: React.FC<{ items: Label[]; t: number }> = ({ items, t }) => (
  <AbsoluteFill style={{ fontFamily: FONT }}>
    {items.filter((l) => t >= l.at && t < l.to).map((l) => {
      const k = pop(t, l.at, 2.6, 9), s = l.stamp ? 1 + 1.6 * Math.exp(-16 * (t - l.at)) : k;
      return (
        <div key={l.text + l.at} style={{
          position: "absolute", left: `${l.x}%`, top: `${clamp(l.y, 9, 58)}%`, whiteSpace: "nowrap", fontWeight: 800, fontSize: l.size ?? 92, lineHeight: 1, padding: "20px 38px 24px", borderRadius: 20,
          transform: `translate(-50%,-50%) rotate(${l.tilt ?? -5}deg) scale(${s * (1 + 0.025 * (t - l.at))})`, opacity: l.stamp ? Math.min(1, (t - l.at) * 14) : 1,
          ...(l.stamp ? { color: "#D3241A", border: "13px solid #D3241A", background: "rgba(255,248,230,.86)" } : { color: l.fg ?? "#FFF8E6", background: l.bg ?? "#D3241A", border: `9px solid ${INK}`, boxShadow: "10px 16px 0 rgba(20,10,5,.38)" }),
        }}>{l.text}</div>
      );
    })}
  </AbsoluteFill>
);

/** one or two lowercase words at a time, handwritten, 70% down */
const Kapsyen: React.FC<{ words: Words; t: number }> = ({ words, t }) => {
  const l = words.find((x) => t >= x.start - 0.03 && t < x.end + 0.12);
  if (!l) return null;
  const cards: (typeof l.words)[] = [];
  for (const w of l.words) {
    const c = cards[cards.length - 1];
    if (c && c.length < 2 && !/[.,!?]$/.test(c[0].w) && (c[0].w + w.w).length <= 11) c.push(w); else cards.push([w]);
  }
  const c = cards[Math.max(0, cards.findLastIndex((x) => t >= x[0].s - 0.03))];
  const k = clamp((t - c[0].s + 0.03) / 0.1);
  return (
    <div style={{ position: "absolute", top: "69%", width: "100%", textAlign: "center", fontFamily: "Mali", fontWeight: 700, fontSize: 104, lineHeight: 1.1, color: "#fff", WebkitTextStroke: `20px ${INK}`, paintOrder: "stroke fill", transform: `scale(${0.86 + 0.14 * k})` }}>
      {c.map((w) => w.w.toLowerCase().replace(/[.,]$/, "")).join(" ")}
    </div>
  );
};

const FADE = 4; // frames of dissolve between shots

export const StickFilm: React.FC<FilmProps & { shots: Shot[]; labels?: Label[] }> = ({ words, shots, labels = [] }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const ready = useFont();
  const [mali, setMali] = useState(false);
  const [handle] = useState(() => delayRender("Mali"));
  useEffect(() => { document.fonts.load("700 100px Mali").then(() => { setMali(true); continueRender(handle); }); }, [handle]);
  if (!ready || !mali) return null;
  const start = shots.map((s) => Math.round(s.at * fps));
  const now = Math.max(0, start.findLastIndex((s) => frame >= s));
  const fade = now ? clamp((frame - start[now] + 1) / (FADE + 1)) : 1;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {(fade < 1 ? [now - 1, now] : [now]).map((i) => {
        const s = shots[i], end = start[i + 1] ?? durationInFrames;
        const L = s.light ?? {};
        return (
          <AbsoluteFill key={i} style={{ opacity: i === now ? fade : 1, background: s.bg ?? "#BFE3DC" }}>
            <ThreeCanvas width={width} height={height} shadows flat camera={{ fov: 42, near: 0.05, far: 120, position: s.cam }} gl={{ alpha: true, antialias: true }}>
              <Ctx.Provider value={{ t, words }}>
                <Rig s={s} t={t} k={(frame - start[i]) / Math.max(1, end - start[i])} />
                <ambientLight intensity={L.ambient ?? 1.9} />
                <directionalLight position={L.pos ?? [-4, 7, 5]} intensity={L.sun ?? 1.7} color={L.color ?? "#FFF1D0"} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02}>
                  <orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 0.1, 30]} />
                </directionalLight>
                {s.view}
              </Ctx.Provider>
            </ThreeCanvas>
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 68% at 50% 46%, transparent 52%, rgba(35,12,0,.5) 100%)" }} />
      <Labels items={labels} t={t} />
      <Kapsyen words={words} t={t} />
    </AbsoluteFill>
  );
};

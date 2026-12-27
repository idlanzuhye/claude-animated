import { useMemo } from "react";
import * as THREE from "three";
import { FONT, rnd } from "../lib/film";
import { C } from "./eyzi";

const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

const cache = new Map<string, THREE.MeshToonMaterial>();
/** shared cel-shaded material */
export const toon = (color: string) => {
  if (!cache.has(color)) cache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }));
  return cache.get(color)!;
};

export const canvasTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

const box = new THREE.BoxGeometry(1, 1, 1);
const ball = new THREE.SphereGeometry(1, 28, 20);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 20);
const cone = new THREE.ConeGeometry(1, 1, 20);
const pyramid = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
type V = [number, number, number];
type M = { p?: V; s?: V | number; r?: V; c: string };
const mk = (g: THREE.BufferGeometry) => ({ p, s, r, c }: M) => <mesh geometry={g} material={toon(c)} position={p} scale={s} rotation={r} castShadow receiveShadow />;
export const Box = mk(box), Ball = mk(ball), Cyl = mk(cyl), Cone = mk(cone), Pyramid = mk(pyramid);

export const Palm: React.FC<{ p: V; h?: number; seed?: number; t: number }> = ({ p, h = 1.7, seed = 1, t }) => {
  const lean = (rnd(seed) - 0.5) * 0.9;
  const sway = Math.sin(t * 1.7 + seed) * 0.05;
  return (
    <group position={p} rotation={[0, rnd(seed + 3) * 6, sway]}>
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} c="#A9714B" p={[lean * (i / 4) ** 2 * 0.8 * h * 0.5, (h / 4) * (i + 0.5), 0]} s={[0.075 - i * 0.008, h / 3.7, 0.075 - i * 0.008]} r={[0, 0, -lean * (i / 5)]} />
      ))}
      <group position={[lean * 0.4 * h, h, 0]}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
            <Ball c={i % 2 ? "#3F9650" : C.leaf} p={[0.36, 0.02 - 0.05 * (i % 2), 0]} s={[0.42, 0.035, 0.12]} r={[0, 0, -0.45 + sway * 2]} />
          </group>
        ))}
        <Ball c="#7B4B2E" p={[0.06, -0.05, 0.05]} s={0.075} />
        <Ball c="#7B4B2E" p={[-0.06, -0.06, 0]} s={0.075} />
      </group>
    </group>
  );
};

export const House: React.FC<{ p: V; r?: number; roof?: string; wall?: string }> = ({ p, r = 0, roof = C.coral, wall = "#FFE2A8" }) => (
  <group position={p} rotation={[0, r, 0]}>
    {[[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]].map(([x, z], i) => <Cyl key={i} c="#7B4B2E" p={[x, 0.13, z]} s={[0.04, 0.26, 0.04]} />)}
    <Box c={wall} p={[0, 0.5, 0]} s={[1.05, 0.5, 0.8]} />
    <Box c="#7B4B2E" p={[0, 0.46, 0.41]} s={[0.2, 0.4, 0.02]} />
    <Box c={C.teal} p={[-0.32, 0.54, 0.41]} s={[0.2, 0.2, 0.02]} />
    <Box c={C.teal} p={[0.32, 0.54, 0.41]} s={[0.2, 0.2, 0.02]} />
    <Pyramid c={roof} p={[0, 0.98, 0]} s={[0.98, 0.5, 0.8]} />
    {[0, 1, 2].map((i) => <Box key={i} c="#B98A5E" p={[0, 0.06 + i * 0.08, 0.68 - i * 0.09]} s={[0.26, 0.05, 0.1]} />)}
  </group>
);

export const Cloud: React.FC<{ p: V; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    {([[0, 0, 0, 0.62], [0.62, -0.1, 0.05, 0.44], [-0.62, -0.12, 0, 0.46], [0.22, 0.3, -0.1, 0.42], [-1.05, -0.25, 0, 0.26], [1.05, -0.25, 0, 0.26]] as number[][]).map(([x, y, z, r], i) => (
      <mesh key={i} geometry={ball} material={toon("#FFFDF6")} position={[x, y, z]} scale={[r, r * 0.8, r]} />
    ))}
  </group>
);

const windows = () => canvasTexture(128, 256, (g) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) {
    if (rnd(x * 7.3 + y * 13.7) < 0.35) continue;
    g.fillStyle = "#fff"; g.fillRect(8 + x * 20, 6 + y * 16, 11, 9);
  }
});

export const useTower = (night: number) => {
  const map = useMemo(windows, []);
  const mats = useMemo(() => ["#33407A", "#46539A", "#5A4A8F", "#2B6C86"].map((color) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, emissive: "#FFC95A", emissiveMap: map })), [map]);
  for (const m of mats) m.emissiveIntensity = 0.12 + night * 1.1;
  return mats;
};

export const Tower: React.FC<{ p: V; w: number; h: number; d?: number; mat: THREE.Material; round?: boolean }> = ({ p, w, h, d = w, mat, round }) => (
  <mesh geometry={round ? cyl : box} material={mat} position={[p[0], p[1] + h / 2, p[2]]} scale={round ? [w / 2, h, d / 2] : [w, h, d]} castShadow receiveShadow />
);

/** Chunky paper-cut lettering: one texture, stacked in depth. Real 3D, so it takes parallax and hides behind things. */
export const Letters: React.FC<{ text: string; color: string; size: number; p: V; r?: V; k?: number; depth?: number; side?: string }> = ({ text, color, size, p, r, k = 1, depth = 0.3, side = C.ink }) => {
  const { front, back, w } = useMemo(() => {
    const m = document.createElement("canvas").getContext("2d")!;
    const f = `800 300px ${FONT}`;
    m.font = f;
    const width = Math.ceil(m.measureText(text).width) + 60;
    const make = (fill: string, stroke: string) => canvasTexture(width, 340, (g) => {
      g.font = f; g.textBaseline = "alphabetic"; g.lineJoin = "round";
      g.strokeStyle = stroke; g.lineWidth = 30; g.strokeText(text, 30, 275);
      g.fillStyle = fill; g.fillText(text, 30, 275);
    });
    return { front: make(color, side), back: make(side, side), w: width / 340 };
  }, [text, color, side]);
  if (k <= 0.001) return null;
  const N = 9;
  return (
    <group position={p} rotation={r} scale={size * k}>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} position={[0, 0, -(depth / N) * i]} castShadow={i === 0}>
          <planeGeometry args={[w, 1]} />
          <meshBasicMaterial map={i ? back : front} alphaTest={0.5} fog={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

export const roundedSlab = (w: number, h: number, r: number, depth: number, bevel = 0.08) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 });
};

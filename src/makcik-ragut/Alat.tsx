// Street props and effects. Everything depends on props only, so any frame can be drawn alone.
import { useMemo } from "react";
import * as THREE from "three";
import { clamp, rnd } from "../lib/film";
import { Teks } from "./Kenderaan";

const std = (color: string, roughness = 0.8) => <meshStandardMaterial color={color} roughness={roughness} />;
type G = Omit<React.ComponentProps<"group">, "children">;

/** Asphalt with kerbs, pavement and a dashed line, running along z. `scroll` moves the dashes for a chase. */
export const Jalan: React.FC<{ w?: number; length?: number; walk?: number; scroll?: number } & G> = ({ w = 7, length = 80, walk = 2.4, scroll = 0, ...g }) => {
  const n = Math.floor(length / 6), off = ((scroll % 6) + 6) % 6;
  return (
    <group {...g}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow><planeGeometry args={[w, length]} />{std("#4b4d52", 0.95)}</mesh>
      {Array.from({ length: n }, (_, i) => <mesh key={i} rotation-x={-Math.PI / 2} position={[0, 0.03, -length / 2 + i * 6 + 1.5 + off]} receiveShadow><planeGeometry args={[0.13, 2.6]} />{std("#eeeae0")}</mesh>)}
      {[1, -1].map((k) => (
        <group key={k}>
          <mesh rotation-x={-Math.PI / 2} position={[k * (w / 2 - 0.25), 0.03, 0]} receiveShadow><planeGeometry args={[0.1, length]} />{std("#e6c34b")}</mesh>
          <mesh position={[k * (w / 2 + walk / 2), 0.07, 0]} receiveShadow><boxGeometry args={[walk, 0.14, length]} />{std("#b9b1a4", 0.95)}</mesh>
          <mesh position={[k * (w / 2 + 0.07), 0.08, 0]} receiveShadow><boxGeometry args={[0.14, 0.17, length]} />{std("#d9d5cb")}</mesh>
        </group>
      ))}
    </group>
  );
};

export const Pokok: React.FC<{ seed?: number; s?: number } & G> = ({ seed = 1, s = 1, ...g }) => (
  <group {...g} scale={s}>
    <mesh position-y={1.4} castShadow><cylinderGeometry args={[0.1, 0.17, 2.8, 9]} />{std("#6d5138")}</mesh>
    {Array.from({ length: 11 }, (_, i) => {
      const a = i * 2.4 + seed, r = 0.95 * Math.sqrt(i / 11);
      return <mesh key={i} position={[Math.cos(a) * r, 3.2 + rnd(i + seed) * 1.15, Math.sin(a) * r]} scale={0.62 + 0.4 * rnd(i * 3 + seed)} castShadow receiveShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={["#4f7d3a", "#5f9145", "#41702f"][i % 3]} roughness={0.95} flatShading /></mesh>;
    })}
  </group>
);
export const Lampu: React.FC<{ flip?: boolean } & G> = ({ flip, ...g }) => (
  <group {...g}>
    <mesh position-y={3.2} castShadow><cylinderGeometry args={[0.05, 0.09, 6.4, 10]} />{std("#5b6066", 0.5)}</mesh>
    <mesh position={[flip ? -0.7 : 0.7, 6.4, 0]} castShadow><boxGeometry args={[1.5, 0.08, 0.16]} />{std("#5b6066", 0.5)}</mesh>
  </group>
);

/** Strings of red lanterns over the street, along z. */
export const Tanglung: React.FC<{ rows?: number; w?: number; t: number; gap?: number; from?: number }> = ({ rows = 7, w = 8, t, gap = 4, from = 2 }) => (
  <group>{Array.from({ length: rows }, (_, r) => (
    <group key={r} position={[0, 4.6, from - r * gap]}>
      {Array.from({ length: 7 }, (_, i) => {
        const x = (i / 6 - 0.5) * w, y = -0.7 * (1 - (x / (w / 2)) ** 2);
        return (
          <group key={i} position={[x, y, 0]} rotation-z={0.08 * Math.sin(t * 2 + i + r)}>
            <mesh position-y={-0.28} scale={[1, 0.82, 1]} castShadow><sphereGeometry args={[0.24, 18, 12]} /><meshStandardMaterial color="#d3202a" emissive="#c01818" emissiveIntensity={0.45} roughness={0.6} /></mesh>
            {[-0.09, -0.47].map((h) => <mesh key={h} position-y={h}><cylinderGeometry args={[0.1, 0.1, 0.05, 12]} />{std("#e8b53a", 0.4)}</mesh>)}
            <mesh position-y={-0.62}><cylinderGeometry args={[0.025, 0.05, 0.26, 6]} />{std("#e8b53a")}</mesh>
          </group>
        );
      })}
    </group>
  ))}</group>
);
export const Gerbang: React.FC<{ text: string } & G> = ({ text, ...g }) => (
  <group {...g}>
    {[1, -1].map((k) => <mesh key={k} position={[k * 4.1, 2.9, 0]} castShadow><boxGeometry args={[0.45, 5.8, 0.45]} />{std("#a8202a", 0.5)}</mesh>)}
    <mesh position={[0, 5.5, 0]} castShadow><boxGeometry args={[9.2, 1.05, 0.35]} />{std("#1c6b45", 0.5)}</mesh>
    <Teks text={text} w={7.6} h={0.86} bg="#1c6b45" fg="#ffe08a" size={0.62} position={[0, 5.5, 0.19]} />
    <mesh position={[0, 6.35, 0]} rotation-y={Math.PI / 4} scale={[7.2, 0.8, 1.1]} castShadow><cylinderGeometry args={[0.6, 1, 1, 4]} />{std("#2c8a5a", 0.5)}</mesh>
  </group>
);
export const Gerai: React.FC<{ color: string; seed: number } & G> = ({ color, seed, ...g }) => (
  <group {...g}>
    {[[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]].map(([x, z], i) => <mesh key={i} position={[x, 1.15, z]} castShadow><cylinderGeometry args={[0.03, 0.03, 2.3, 6]} />{std("#888")}</mesh>)}
    <mesh position={[0, 2.45, 0]} rotation-y={Math.PI / 4} scale={[1.9, 0.5, 1.35]} castShadow><coneGeometry args={[1, 1, 4]} />{std(color)}</mesh>
    <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[2.1, 0.9, 1.1]} />{std("#d8cdb8")}</mesh>
    {Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[-0.9 + (i % 7) * 0.3, 1.02, i < 7 ? -0.25 : 0.25]} castShadow><boxGeometry args={[0.2, 0.18 + 0.2 * rnd(i + seed), 0.28]} />{std(["#d8432f", "#2f6fb5", "#eebf3f", "#3f9a5e", "#7a4fa0", "#f0e8d8"][Math.floor(rnd(i * 7 + seed) * 6)])}</mesh>)}
  </group>
);

export const Beg: React.FC = () => (
  <group position={[0, -0.32, 0]}>
    <mesh castShadow><boxGeometry args={[0.34, 0.25, 0.13]} /><meshStandardMaterial color="#c2185b" roughness={0.45} /></mesh>
    <mesh position-y={0.17}><torusGeometry args={[0.12, 0.014, 8, 22]} /><meshStandardMaterial color="#e9b949" metalness={0.8} roughness={0.3} /></mesh>
    <mesh position={[0, 0.02, 0.07]}><boxGeometry args={[0.07, 0.05, 0.01]} /><meshStandardMaterial color="#e9b949" metalness={0.8} roughness={0.3} /></mesh>
  </group>
);
/** Open-face helmet around the head bone. */
export const Topi: React.FC<{ color: string; at?: [number, number, number]; tilt?: number }> = ({ color, at = [0, 0.09, 0.0], tilt = 0 }) => (
  <group position={at} rotation-x={tilt}>
    <mesh castShadow><sphereGeometry args={[0.155, 28, 18, 0, Math.PI * 2, 0, 1.75]} /><meshPhysicalMaterial color={color} clearcoat={1} roughness={0.3} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.03, 0.03]} rotation-x={0.2}><sphereGeometry args={[0.158, 24, 10, -Math.PI * 0.08, Math.PI * 1.16, 1.05, 0.28]} /><meshStandardMaterial color="#111" side={THREE.DoubleSide} /></mesh>
  </group>
);

const puff = () => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(0.45, "rgba(255,255,255,.4)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};
/** Rising smoke (`burst` false) or one cloud of dust thrown outwards at t=0. */
export const Asap: React.FC<{ t: number; color?: string; n?: number; size?: number; life?: number; burst?: boolean; up?: number; alpha?: number } & G> =
  ({ t, color = "#d8d2c6", n = 16, size = 0.6, life = 1.3, burst, up = 1.4, alpha = 0.55, ...g }) => {
    const map = useMemo(puff, []);
    if (t < 0) return null;
    return <group {...g}>{Array.from({ length: n }, (_, i) => {
      const a0 = burst ? t : t - (i / n) * life, a = burst ? a0 : a0 < 0 ? -1 : a0 % life, k = a / life;
      if (k < 0 || k > 1) return null;
      const dir = rnd(i + 3) * 6.28, out = (burst ? 2.2 * (1 - (1 - k) ** 2) : 0.5 * k) * (0.4 + rnd(i + 9));
      return <sprite key={i} position={[Math.cos(dir) * out, up * k * (0.5 + rnd(i + 5)), Math.sin(dir) * out]} scale={size * (0.5 + 1.6 * k)}><spriteMaterial map={map} color={color} transparent opacity={alpha * (1 - k) * Math.min(1, k * 8)} depthWrite={false} /></sprite>;
    })}</group>;
  };
/** Pieces or sparks thrown from a point at t=0. */
export const Serpihan: React.FC<{ t: number; n?: number; colors: string[]; size?: number; speed?: number; glow?: boolean; seed?: number } & G> =
  ({ t, n = 24, colors, size = 0.09, speed = 5, glow, seed = 0, ...g }) => t < 0 || t > 1.8 ? null : (
    <group {...g}>{Array.from({ length: n }, (_, i) => {
      const r = (k: number) => rnd(i * 5 + k + seed), a = r(1) * 6.28, v = speed * (0.3 + r(2)), y = 0.1 + v * (0.4 + r(3)) * t - 4.9 * t * t;
      return y < -0.6 && glow ? null : (
        <mesh key={i} position={[Math.cos(a) * v * t * 0.8, Math.max(glow ? -9 : -0.45, y), Math.sin(a) * v * t * 0.8]} rotation={[t * 9 * r(4), t * 11 * r(1), 0]} scale={size * (0.4 + r(4)) * (glow ? clamp(1.4 - t) : 1)} castShadow={!glow}>
          <boxGeometry args={glow ? [0.4, 1.4, 0.4] : [1, 0.35, 1.3]} />
          <meshStandardMaterial color={colors[i % colors.length]} emissive={glow ? colors[i % colors.length] : "#000"} emissiveIntensity={glow ? 6 : 0} roughness={0.4} />
        </mesh>
      );
    })}</group>
  );

/** Electric feeder pillar. `hit` 0..1: dented and leaning. */
export const KotakElektrik: React.FC<{ hit?: number } & G> = ({ hit = 1, ...g }) => (
  <group {...g}>
    <mesh position-y={0.1} castShadow receiveShadow><boxGeometry args={[1.5, 0.2, 0.75]} />{std("#a5a199")}</mesh>
    <group position-y={0.2} rotation={[0.16 * hit, 0, -0.1 * hit]}>
      <mesh position-y={0.75} castShadow receiveShadow><boxGeometry args={[1.3, 1.5, 0.55]} />{std("#a9b3a4", 0.5)}</mesh>
      <mesh position-y={1.54} castShadow><boxGeometry args={[1.44, 0.09, 0.68]} />{std("#8d978a", 0.5)}</mesh>
      {[-0.32, 0.32].map((x) => (
        <group key={x} position={[x + (x > 0 ? 0.3 : -0.3), 0.75, 0.29]} rotation-y={x > 0 ? 0.95 * hit : -0.1 * hit}>
          <mesh position-x={x > 0 ? -0.3 : 0.3} castShadow><boxGeometry args={[0.6, 1.36, 0.03]} />{std("#b7c1b1", 0.5)}</mesh>
          {x < 0 && <Teks text={"BAHAYA\n415 V"} w={0.42} h={0.46} bg="#ffd21f" fg="#111" border="#111" size={0.66} position={[0.3, 0.15, 0.02]} />}
        </group>
      ))}
      <mesh position={[0.32, 0.75, 0.277]}><boxGeometry args={[0.58, 1.3, 0.01]} />{std("#20242a")}</mesh>
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0.14 + i * 0.12, 0.8, 0.3]}><boxGeometry args={[0.03, 0.9 - i * 0.12, 0.03]} />{std(["#d33", "#e8c22e", "#36c", "#333"][i])}</mesh>)}
    </group>
  </group>
);

export const Hospital: React.FC<G> = (g) => (
  <group {...g}>
    <mesh position={[0, 7, -5]} castShadow receiveShadow><boxGeometry args={[34, 14, 9]} />{std("#eef1ef")}</mesh>
    {[0, 1, 2, 3].map((r) => Array.from({ length: 11 }, (_, i) => <mesh key={`${r}-${i}`} position={[-15 + i * 3, 4.4 + r * 2.7, -0.47]}><planeGeometry args={[2, 1.4]} /><meshStandardMaterial color="#5f8596" roughness={0.15} metalness={0.3} /></mesh>))}
    <mesh position={[0, 3.2, 1.2]} castShadow><boxGeometry args={[13, 0.45, 4.6]} />{std("#1f8a70")}</mesh>
    {[-6, 6].map((x) => <mesh key={x} position={[x, 1.6, 3]} castShadow><cylinderGeometry args={[0.16, 0.16, 3.2, 12]} />{std("#dfe5e2")}</mesh>)}
    <mesh position={[0, 1.5, -0.45]}><planeGeometry args={[6, 2.9]} /><meshStandardMaterial color="#38505c" roughness={0.1} /></mesh>
    <Teks text="HOSPITAL" w={9} h={1.9} bg="#1f8a70" size={0.7} position={[0, 4.45, 3.55]} />
  </group>
);
export const Kon: React.FC<G> = (g) => (
  <group {...g}>
    <mesh position-y={0.03} castShadow><boxGeometry args={[0.36, 0.05, 0.36]} />{std("#e4581b")}</mesh>
    <mesh position-y={0.36} castShadow><coneGeometry args={[0.14, 0.68, 20]} />{std("#ee6322", 0.5)}</mesh>
    <mesh position-y={0.36}><cylinderGeometry args={[0.062, 0.1, 0.16, 20]} />{std("#fff")}</mesh>
  </group>
);
export const Parcel: React.FC<{ s?: number; seed?: number } & G> = ({ s = 0.5, seed = 0, ...g }) => (
  <group {...g}>
    <mesh position-y={s * 0.36} castShadow receiveShadow><boxGeometry args={[s, s * 0.72, s * 0.9]} />{std(["#c79a62", "#b98a52", "#d3aa74"][seed % 3], 0.9)}</mesh>
    <mesh position-y={s * 0.36}><boxGeometry args={[s * 0.13, s * 0.73, s * 0.91]} />{std("#e9dcbd", 0.5)}</mesh>
  </group>
);
/** Red delivery van, open at the back (+z), loaded with parcels. */
export const Van: React.FC<G> = (g) => (
  <group {...g}>
    {[1, -1].map((k) => <mesh key={k} position={[k * 0.86, 1.2, -1]} castShadow receiveShadow><boxGeometry args={[0.06, 1.6, 3.6]} />{std("#d6202b", 0.35)}</mesh>)}
    <mesh position={[0, 2.02, -1]} castShadow><boxGeometry args={[1.78, 0.07, 3.6]} />{std("#d6202b", 0.35)}</mesh>
    <mesh position={[0, 0.45, -1]} castShadow><boxGeometry args={[1.7, 0.12, 3.6]} />{std("#3a3a3d")}</mesh>
    <mesh position={[0, 1.2, -2.2]}><boxGeometry args={[1.7, 1.6, 0.05]} />{std("#5a1418")}</mesh>
    <mesh position={[0, 2.62, 0.95]} rotation-x={-0.5} castShadow><boxGeometry args={[1.76, 0.06, 1.3]} />{std("#d6202b", 0.35)}</mesh>
    {[1, -1].map((k) => <mesh key={k} position={[k * 0.8, 0.34, -2.1]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.34, 0.34, 0.22, 26]} />{std("#1a1a1c")}</mesh>)}
    {[1, -1].map((k) => <mesh key={k} position={[k * 0.8, 0.34, 0.1]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.34, 0.34, 0.22, 26]} />{std("#1a1a1c")}</mesh>)}
    {[1, -1].map((k) => <mesh key={k} position={[k * 0.83, 0.95, 0.82]}><boxGeometry args={[0.1, 0.3, 0.05]} /><meshStandardMaterial color="#a51018" emissive="#ff2020" emissiveIntensity={0.4} /></mesh>)}
    {Array.from({ length: 13 }, (_, i) => <Parcel key={i} seed={i} s={0.48 + 0.12 * rnd(i)} position={[-0.52 + (i % 3) * 0.52, 0.51 + Math.floor(i / 3) * 0.37, 0.25 - 0.3 * rnd(i + 4)]} rotation-y={0.3 * (rnd(i + 2) - 0.5)} />)}
  </group>
);

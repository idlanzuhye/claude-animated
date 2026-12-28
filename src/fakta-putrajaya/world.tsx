import { useMemo, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clamp, easeInOut, easeOut, lerp, prog, rnd, track } from "../lib/film";

/** Scene boundaries in seconds; every one sits in a pause of the voice. */
export const CUT = [0, 5.45, 10.6, 18.3, 24.5, 30.6, 37.4, 40.36, 52.65, 61.7, 65.9, 78.0] as const;
export const HIT = 0.22, STOP = 61.95, BURST = 63.62;
const GOLD = "#E9B95E";

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
const mats = new Map<string, THREE.MeshStandardMaterial>();
/** Shared material: drawing 2,500 frames must not make 2,500 materials. */
const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => { const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, std(color, o)); return mats.get(k)!; };
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
const once = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };

/** A round soft dot for dust, sparks, glows */
const dot = once(() => canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(0.25, "rgba(255,255,255,.65)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
const ground = (a: string, b: string, seed: number, rows = false) => canvasTex(1024, 1024, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 5200; i++) { g.globalAlpha = 0.05 + rnd(seed + i) * 0.13; g.fillStyle = rnd(seed + i * 3) > 0.5 ? b : "#000"; const r = 2 + rnd(i + seed * 7) * (i % 9 ? 9 : 46); g.beginPath(); g.ellipse(rnd(i * 1.7 + seed) * 1024, rnd(i * 2.3 + seed) * 1024, r, r * 0.6, i, 0, 7); g.fill(); }
  if (rows) { g.globalAlpha = 0.35; g.strokeStyle = "#000"; g.lineWidth = 5; for (let i = 0; i < 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke(); } }
});

const place = (n: number, f: (i: number) => { p: [number, number, number]; s?: number | [number, number, number]; r?: number; c?: string } | null) => {
  const m: THREE.Matrix4[] = [], c: (THREE.Color | null)[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const x = f(i); if (!x) continue;
    const s = x.s ?? 1;
    m.push(new THREE.Matrix4().compose(new THREE.Vector3(...x.p), q.setFromAxisAngle(up, x.r ?? 0).clone(), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
    c.push(x.c ? new THREE.Color(x.c) : null);
  }
  return { m, c };
};
/** Instances with fixed places; built once. */
const Many: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; at: ReturnType<typeof place>; shadow?: boolean }> = ({ geo, mat, at, shadow = true }) => {
  const mesh = useMemo(() => {
    const o = new THREE.InstancedMesh(geo, mat, at.m.length);
    at.m.forEach((m, i) => { o.setMatrixAt(i, m); if (at.c[i]) o.setColorAt(i, at.c[i]!); });
    o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false;
    return o;
  }, [geo, mat, at, shadow]);
  return <primitive object={mesh} />;
};

/** Points moving as a pure function of time. f writes x, y, z for particle i. */
const Dots: React.FC<{ n: number; t: number; f: (i: number, t: number) => [number, number, number]; size: number; color: string; opacity?: number }> = ({ n, t, f, size, color, opacity = 1 }) => {
  const [geo, mat] = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return [g, new THREE.PointsMaterial({ map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })] as const;
  }, [n]);
  const a = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) a.setXYZ(i, ...f(i, t));
  a.needsUpdate = true; mat.size = size; mat.color.set(color); mat.opacity = opacity;
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};
const Glow: React.FC<{ p: [number, number, number]; s: number; c: string; o?: number }> = ({ p, s, c, o = 1 }) => (
  <sprite position={p} scale={[s, s, 1]}><spriteMaterial map={dot()} color={c} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>
);

// ---------- models ----------
const trunkGeo = once(() => new THREE.CylinderGeometry(0.17, 0.27, 2.3, 6).translate(0, 1.15, 0));
const trunkMat = once(() => std("#4a3524"));
/** Oil palm crown: long feathery fronds that arch over, two rings */
const palmGeo = once(() => {
  const parts: THREE.BufferGeometry[] = [];
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < (ring ? 7 : 13); i++) {
    const L = ring ? 2.3 : 3.1, g = new THREE.PlaneGeometry(1.05, 1, 2, 6).translate(0, 0.5, 0), p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let v = 0; v < p.count; v++) {
      const y = p.getY(v), x = p.getX(v), a0 = ring ? 0.25 : 0.62, arch = ring ? 1.0 : 1.75, n = 8;
      let h = 0, d = 0; for (let q = 0; q < n; q++) { const th = a0 + arch * y * ((q + 0.5) / n); h += (Math.cos(th) * y * L) / n; d += (Math.sin(th) * y * L) / n; }
      p.setXYZ(v, x, 2.25 + h - Math.abs(x) * 0.55, d);
      new THREE.Color(ring ? "#a9b46a" : i % 2 ? "#73894a" : "#5f7a40").multiplyScalar(0.55 + 0.45 * y).toArray(c, v * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.rotateY((i / (ring ? 7 : 13)) * Math.PI * 2 + ring * 0.4); g.computeVertexNormals(); parts.push(g);
  }
  return mergeGeometries(parts);
});
const palmMat = once(() => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, alphaTest: 0.32, map: canvasTex(128, 512, (g) => {
  g.fillStyle = "rgba(255,255,255,0)"; g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 6); g.stroke();
  for (let i = 0; i < 40; i++) { const y = 480 - i * 11.8, w = 60 * Math.sin(Math.PI * Math.min(1, 0.22 + (i / 40) * 0.74)); g.lineWidth = 6.5; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + d * w * 0.6, y - 14, 64 + d * w, y - 30 + 22 * rnd(i + d)); g.stroke(); } }
}) }));
const Palms: React.FC<{ at: ReturnType<typeof place> }> = ({ at }) => <><Many geo={trunkGeo()} mat={trunkMat()} at={at} /><Many geo={palmGeo()} mat={palmMat()} at={at} /></>;

const windows = once(() => {
  const lit = (w: number, h: number, on: boolean) => canvasTex(512, 1024, (g) => {
    g.fillStyle = on ? "#000" : "#c9bca6"; g.fillRect(0, 0, 512, 1024);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = rnd(x * 13 + y * 71 + 5); g.fillStyle = on ? (k > 0.62 ? `rgba(255,${190 + k * 40},${110 + k * 50},${k})` : "#000") : "#2f3a44";
      g.fillRect((x + 0.12) * (512 / w), (y + 0.22) * (1024 / h), (512 / w) * 0.76, (1024 / h) * 0.52);
    }
  });
  return { map: lit(9, 24, false), glow: lit(9, 24, true) };
});
const towerMat = once(() => { const w = windows(), side = new THREE.MeshStandardMaterial({ map: w.map, emissiveMap: w.glow, emissive: new THREE.Color("#ffb45e"), emissiveIntensity: 1, roughness: 0.55, metalness: 0.1 }), top = std("#8b8172"); return [side, side, top, top, side, side]; });

const Lattice: React.FC<{ a: [number, number, number]; b: [number, number, number]; w: number; mat: THREE.Material }> = ({ a, b, w, mat }) => {
  const geo = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), n = Math.max(2, Math.round(L / w)), parts: THREE.BufferGeometry[] = [];
    const rod = (p: THREE.Vector3, q: THREE.Vector3, r: number) => { const v = q.clone().sub(p); parts.push(new THREE.BoxGeometry(r, v.length(), r).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())).translate(...p.clone().lerp(q, 0.5).toArray())); };
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * w / 2, 0, z * w / 2));
    c.forEach((o) => rod(o, o.clone().setY(L), w * 0.13));
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) rod(c[k].clone().setY((i / n) * L), c[(k + 1) % 4].clone().setY(((i + 1) / n) * L), w * 0.07);
    return mergeGeometries(parts).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a);
  }, [a, b, w]);
  return <mesh geometry={geo} material={mat} castShadow />;
};
const craneMat = once(() => std("#e0a83c", { roughness: 0.5, metalness: 0.35, emissive: new THREE.Color("#5a3500"), emissiveIntensity: 0.35 }));
const Crane: React.FC<{ p: [number, number, number]; h: number; yaw: number; up: number; lamp?: number }> = ({ p, h, yaw, up, lamp = 0 }) => {
  const m = craneMat();
  const A = useMemo(() => ({ base: [0, 0, 0] as [number, number, number], top: [0, h, 0] as [number, number, number], j0: [0, 0, -3.4] as [number, number, number], j1: [0, 0, 9.6] as [number, number, number] }), [h]);
  if (up <= 0) return null;
  return (
    <group position={p} scale={[1, up, 1]}>
      <Lattice a={A.base} b={A.top} w={0.75} mat={m} />
      <group position={[0, h, 0]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.5, 0.2]} material={m} castShadow><boxGeometry args={[1, 1, 1.2]} /></mesh>
        <group position={[0, 1.1, 0]}><Lattice a={A.j0} b={A.j1} w={0.6} mat={m} /></group>
        <mesh position={[0, 0.7, -3]} material={mat("#4a4038")} castShadow><boxGeometry args={[1, 1.3, 1.1]} /></mesh>
        <mesh position={[0, 1.1 - h * 0.28, 7.6]} material={mat("#241f1b")}><boxGeometry args={[0.05, h * 0.56, 0.05]} /></mesh>
        <mesh position={[0, 1.1 - h * 0.56, 7.6]} material={mat("#7d6a55")} castShadow><boxGeometry args={[1.7, 0.35, 0.8]} /></mesh>
        {lamp > 0 && <Glow p={[0, 1.7, 9.5]} s={2.2} c="#ff4030" o={lamp} />}
      </group>
    </group>
  );
};

const domeGeo = once(() => new THREE.LatheGeometry([...new THREE.SplineCurve([[0.96, 0], [1.05, 0.22], [1.04, 0.5], [0.9, 0.85], [0.6, 1.14], [0.27, 1.32], [0.08, 1.45]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26), new THREE.Vector2(0.03, 1.9), new THREE.Vector2(0, 2)], 44));
const facade = once(() => {
  const draw = (on: boolean) => canvasTex(1024, 512, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, "#d8b592"); q.addColorStop(1, "#b98f6d"); g.fillStyle = on ? "#000" : q; g.fillRect(0, 0, 1024, 512);
    if (!on) { g.fillStyle = "rgba(90,55,35,.35)"; for (const y of [0, 86, 300, 470]) g.fillRect(0, y, 1024, 9); g.fillStyle = "rgba(255,236,208,.45)"; for (const y of [10, 96, 310]) g.fillRect(0, y, 1024, 5); }
    for (let i = 0; i < 12; i++) { const x = i * 85.3 + 19, lit = rnd(i * 7 + 1) > 0.25; 
      if (!on) { g.fillStyle = "rgba(255,232,200,.4)"; g.fillRect(x - 17, 0, 9, 512); }
      g.fillStyle = on ? (lit ? "#ffb765" : "#1c0f06") : "#1f5a52"; g.beginPath(); g.moveTo(x, 290); g.lineTo(x, 150); g.arc(x + 24, 150, 24, Math.PI, 0); g.lineTo(x + 48, 290); g.fill();
      g.fillRect(x, 330, 48, 120); g.fillRect(x + 4, 34, 40, 38);
      g.fillStyle = on ? "#000" : "#123c38"; g.fillRect(x + 21, 126, 5, 330); g.fillRect(x, 208, 48, 5); }
  });
  return { map: draw(false), glow: draw(true) };
});
/** A government block with a green dome, after photographs of Perdana Putra */
const Hall: React.FC<{ p: [number, number, number]; s: number; k: number; glow?: number }> = ({ p, s, k, glow = 0.7 }) => {
  const m = useMemo(() => { const w = facade(), mk = (x: number) => { const a = w.map.clone(), b = w.glow.clone(); for (const v of [a, b]) { v.wrapS = THREE.RepeatWrapping; v.repeat.set(x, 1); v.needsUpdate = true; } return new THREE.MeshStandardMaterial({ map: a, emissiveMap: b, emissive: new THREE.Color("#ffb45e"), roughness: 0.65 }); };
    return { wing: mk(1), mid: mk(0.42), tower: mk(0.25), stone: std("#c79f7c"), green: std("#58a894", { roughness: 0.42, metalness: 0.25 }), roof: std("#7fb5a4", { roughness: 0.5 }), hip: new THREE.CylinderGeometry(0.62, 1, 1, 4, 1).rotateY(Math.PI / 4).scale(Math.SQRT1_2, 1, Math.SQRT1_2) }; }, []);
  const up = (a: number) => Math.max(0.001, easeOut(prog(k, a, a + 0.4)));
  if (k <= 0) return null;
  for (const x of [m.wing, m.mid, m.tower]) x.emissiveIntensity = glow;
  const Block3 = ({ x, z, w, h, d, a, mt }: { x: number; z: number; w: number; h: number; d: number; a: number; mt: THREE.Material }) => <mesh position={[x, (h / 2) * up(a), z]} scale={[1, up(a), 1]} material={[mt, mt, m.stone, m.stone, mt, mt]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>;
  const Dome = ({ x, y, z = 0, r, a }: { x: number; y: number; z?: number; r: number; a: number }) => <group position={[x, y, z]} scale={up(a)}><mesh material={m.stone} position={[0, r * 0.18, 0]} castShadow><cylinderGeometry args={[r * 0.98, r * 1.04, r * 0.5, 28]} /></mesh><mesh geometry={domeGeo()} material={m.green} position={[0, r * 0.42, 0]} scale={r} castShadow /></group>;
  return (
    <group position={p} scale={s}>
      {[-1, 1].map((q) => <group key={q}><Block3 x={q * 4.7} z={0} w={5.4} h={2.5} d={3} a={0} mt={m.wing} /><mesh geometry={m.hip} material={m.roof} position={[q * 4.7, 2.5 + 0.35 * up(0.2), 0]} scale={[7.9, 0.7 * up(0.2), 4.5]} castShadow />
        <Block3 x={q * 7.2} z={0.3} w={1.7} h={3} d={3.7} a={0.1} mt={m.tower} /><mesh geometry={m.hip} material={m.roof} position={[q * 7.2, 3 + 0.3 * up(0.25), 0.3]} scale={[2.6, 0.6 * up(0.25), 5.4]} castShadow />
        <Block3 x={q * 1.75} z={1.1} w={1.05} h={3.7} d={1.6} a={0.2} mt={m.tower} /><Dome x={q * 1.75} y={3.7} z={1.1} r={0.52} a={0.55} /></group>)}
      <Block3 x={0} z={0.2} w={4.2} h={3.9} d={3.6} a={0.15} mt={m.mid} />
      <mesh position={[0, 3.9 + 0.35 * up(0.35), 0]} material={m.stone} scale={up(0.35)} castShadow><boxGeometry args={[3, 0.7, 3]} /></mesh>
      <Dome x={0} y={4.55} r={1.22} a={0.55} />
      <mesh position={[0, 0.12, 3.2]} material={m.stone} receiveShadow><boxGeometry args={[4.4, 0.24, 3]} /></mesh>
    </group>
  );
};
const Mosque: React.FC<{ p: [number, number, number]; s: number; k: number }> = ({ p, s, k }) => {
  const pink = useMemo(() => std("#c9705f", { roughness: 0.45, metalness: 0.15 }), []), wall = useMemo(() => std("#d9a184", { emissive: new THREE.Color("#ff9a50"), emissiveIntensity: 0.14 }), []);
  if (k <= 0) return null;
  const u = Math.max(0.001, easeOut(k));
  return (
    <group position={p} scale={[s, s * u, s]}>
      <mesh position={[0, 1, 0]} material={wall} castShadow><boxGeometry args={[4.6, 2, 4.6]} /></mesh>
      <mesh geometry={domeGeo()} material={pink} position={[0, 2, 0]} scale={2} castShadow />
      {[[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([x, z]) => <mesh key={x + "," + z} geometry={domeGeo()} material={pink} position={[x, 2, z]} scale={0.5} castShadow />)}
      <mesh position={[3.4, 4.2, 1]} material={wall} castShadow><cylinderGeometry args={[0.28, 0.42, 8.4, 8]} /></mesh>
      <mesh geometry={domeGeo()} material={pink} position={[3.4, 8.4, 1]} scale={0.42} castShadow />
    </group>
  );
};

// ---------- the one piece of land ----------
const inLake = (x: number, z: number, m = 0) => { const d = x + Math.sin(z * 0.16) * 4.2 + 3; return Math.abs(d) < 5.2 + m; };
const N = 34, GAP = 2.5, HALF = (N * GAP) / 2;
const palms = once(() => [0, 1, 2, 3].map((g) => place(N * N, (i) => {
  const x = (i % N) * GAP - HALF + (Math.floor(i / N) % 2) * GAP * 0.5, z = Math.floor(i / N) * GAP - HALF;
  if (Math.floor(rnd(i * 5 + 2) * 4) !== g || Math.abs(x - 7) < 2.6) return null;
  return { p: [x + (rnd(i) - 0.5) * 0.5, 0, z + (rnd(i + 900) - 0.5) * 0.5], r: rnd(i * 3) * 6.3, s: 0.8 + rnd(i * 7) * 0.4 };
})));
const towers = once(() => [0, 1, 2, 3, 4].map((g) => place(620, (i) => {
  const x = (rnd(i * 1.3 + 4) - 0.5) * 78, z = (rnd(i * 2.9 + 8) - 0.5) * 78;
  if (i % 5 !== g || inLake(x, z, 3.2) || (Math.abs(x - 11) < 9 && Math.abs(z + 5) < 7) || (Math.abs(x - 8) < 7 && Math.abs(z - 9) < 6)) return null;
  const h = 1.6 + rnd(i * 11) ** 3 * 8;
  if (Math.abs(Math.round(z / 3.4) * 3.4 - 9) < 5 && x > 0 && x < 15 || z > 24 && x > -2 && x < 16) return null;
  return { p: [Math.round(x / 3.4) * 3.4, h / 2, Math.round(z / 3.4) * 3.4], s: [1.9 + rnd(i) * 0.7, h, 1.9 + rnd(i + 5) * 0.7], c: ["#fff1dc", "#e8d2b0", "#d8c8b4", "#f0dfc6"][i % 4] };
})));
const box = once(() => new THREE.BoxGeometry(1, 1, 1));
const parkTrees = once(() => place(420, (i) => { const x = (rnd(i * 4.1) - 0.5) * 84, z = (rnd(i * 6.7 + 1) - 0.5) * 84; return inLake(x, z, 1) || !(inLake(x, z, 4) || i % 3 === 0) ? null : { p: [x, 0.5, z], s: 0.55 + rnd(i) * 0.5, c: i % 2 ? "#46683a" : "#5b7d3f" }; }));
const tree = once(() => new THREE.IcosahedronGeometry(0.9, 1)), treeMat = once(() => std("#ffffff"));

type LandProps = { t: number; palm: number; earth: number; cranes: number; city: number; night?: number; spin?: number; still?: boolean };
/** palm 1 = plantation, 0 = cleared. earth = red soil. city 0..1 grows the buildings and fills the lake. */
export const Land: React.FC<LandProps> = ({ t, palm, earth, cranes, city, night = 0.4, spin = 0.35 }) => {
  const g = useMemo(() => ({
    grass: std("#8b8f5a", { map: ground("#4c4a25", "#7b8a3d", 3, true) }), soil: std("#ffffff", { map: ground("#8a3f22", "#c2703f", 9) }), lawn: std("#ffffff", { map: ground("#4d5c36", "#7c8a52", 5) }),
    water: std("#4d7f95", { roughness: 0.16, metalness: 0.6, transparent: true, emissive: new THREE.Color("#7a4a2c"), emissiveIntensity: 0.32 }), road: std("#3a3531"),
    lake: (() => { const s = new THREE.Shape(), L: THREE.Vector2[] = [], R: THREE.Vector2[] = []; for (let z = -46; z <= 46; z += 2) { const c = -3 - Math.sin(z * 0.16) * 4.2; L.push(new THREE.Vector2(c - 5.2, -z)); R.unshift(new THREE.Vector2(c + 5.2, -z)); } s.setFromPoints([...L, ...R]); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); })(),
  }), []);
  towerMat()[0].emissiveIntensity = night * 1.6;
  const floor = city > 0.25 ? g.lawn : earth > 0.5 ? g.soil : g.grass;
  g.water.opacity = clamp(city * 4 - 1);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor} receiveShadow><planeGeometry args={[HALF * 2 + 6, HALF * 2 + 6]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} material={g.grass} receiveShadow><planeGeometry args={[900, 900]} /></mesh>
      {palm > 0 && palms().map((at, i) => { const k = clamp(palm * 4 - i); return k > 0 ? <group key={i} scale={[1, k, 1]} position={[0, (1 - k) * -1.2, 0]}><Palms at={at} /></group> : null; })}
      {earth > 0.5 && city < 0.6 && [0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[-14 + i * 6.3, 0.2, 9 - (i % 3) * 9]} rotation={[0, i, 0]} material={g.soil} castShadow receiveShadow><coneGeometry args={[2.2 + rnd(i), 1.3 + rnd(i + 3), 7]} /></mesh>)}
      {cranes > 0 && [[-9, -8, 15], [6, -14, 18], [13, 5, 13], [-15, 10, 12], [2, 4, 10]].map(([x, z, h], i) => <Crane key={i} p={[x, 0, z]} h={h} yaw={i * 1.3 + t * spin * (i % 2 ? -1 : 1)} up={cranes > 1 ? 2 - cranes : easeOut(clamp(cranes * 2.2 - i * 0.3))} lamp={(0.4 + 0.6 * Math.max(0, Math.sin(t * 4 + i))) * (night > 0.5 ? 1 : 0.35)} />)}
      {earth > 0.5 && city < 0.9 && [[-4, -13, 5], [11, -4, 6.5], [-10, 3, 4], [6, 10, 3.4]].map(([x, z, h], i) => { const k = easeOut(clamp(cranes * 1.7 - 0.5 - i * 0.12)); return k > 0 && city <= 0.3 ? <group key={i} position={[x, 0, z]}>{Array.from({ length: 5 }, (_, f) => f / 5 < k && <group key={f} position={[0, (f * h) / 5, 0]}><mesh material={mat("#8d8378")} castShadow receiveShadow><boxGeometry args={[4, 0.22, 4]} /></mesh>{[-1.7, 1.7].flatMap((a) => [-1.7, 1.7].map((b) => <mesh key={a + "," + b} position={[a, h / 10, b]} material={mat("#766d63")} castShadow><boxGeometry args={[0.28, h / 5, 0.28]} /></mesh>))}</group>)}</group> : null; })}
      {city > 0 && <>
        <mesh geometry={g.lake} material={g.water} position={[0, 0.06, 0]} receiveShadow />
        {[-20, 16].map((z) => <mesh key={z} position={[-3 - Math.sin(z * 0.16) * 4.2, 0.7, z]} material={mat("#d9c7a5")} castShadow><boxGeometry args={[15 * clamp(city * 3 - 1), 0.25, 1.5]} /></mesh>)}
        {towers().map((at, i) => { const k = easeOut(clamp(city * 2.6 - 0.5 - i * 0.22)); return k > 0 ? <group key={i} scale={[1, k, 1]}><Many geo={box()} mat={towerMat()} at={at} /></group> : null; })}
        {city > 0.4 && <group scale={[1, clamp(city * 3 - 1.2), 1]}><Many geo={tree()} mat={treeMat()} at={parkTrees()} /></group>}
        <Hall p={[11, 0, -6]} s={1} k={clamp(city * 1.8 - 0.35)} />
        <Mosque p={[7.6, 0, 9]} s={0.8} k={clamp(city * 2 - 0.7)} />
      </>}
    </group>
  );
};

// ---------- lights and camera ----------
/** Its lowest colour is the fog itself, so land and sky meet without a line. three.js draws fog after tone mapping, so these colours stay in sRGB too. */
const Sky: React.FC<{ m: Mood; at: THREE.Vector3 }> = ({ m, at }) => {
  const [geo, sm] = useMemo(() => [new THREE.SphereGeometry(420, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { lo: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, top: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, k: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 lo, mid, top, sun, dir; uniform float k; void main(){ vec3 n = normalize(d); float h = n.y; vec3 c = mix(lo, mid, smoothstep(0.0, 0.2, h)); c = mix(c, top, smoothstep(0.14, 0.62, h)); float s = max(0., dot(n, normalize(dir))); c += sun * k * (pow(s, 5.) * .3 + pow(s, 40.) * .5 + pow(s, 900.) * 3.) * smoothstep(0.0, 0.22, h); gl_FragColor = vec4(c, 1.); }` })] as const, []);
  const u = sm.uniforms; for (const [k, c] of [["lo", m.fog], ["mid", m.mid], ["top", m.top], ["sun", m.sun]] as const) u[k].value.set(c).convertLinearToSRGB(); u.dir.value.set(...m.p); u.k.value = m.disc ?? 0;
  return <mesh geometry={geo} material={sm} position={at} renderOrder={-10} />;
};
type Mood = { top: string; mid: string;  fog: string; near: number; far: number; sun: string; p: [number, number, number]; k: number; sky: string; low: string; amb: number; expo?: number; span?: number; disc?: number };
export const Rig: React.FC<{ m: Mood; cam: number[]; fov?: number; shake?: number; t: number; env?: number; roll?: number }> = ({ m, cam, fov = 42, shake = 0, t, env = 0.25, roll = 0 }) => {
  const { camera, scene, gl } = useThree();
  const map = useMemo(() => new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture, [gl]);
  const c = camera as THREE.PerspectiveCamera;
  const j = (s: number) => (Math.sin(t * 61 + s) + Math.sin(t * 43 + s * 3)) * 0.5 * shake, w = (s: number) => Math.sin(t * 0.7 + s) * 0.05 + Math.sin(t * 1.13 + s * 2) * 0.03;
  c.fov = fov; c.near = 0.1; c.far = 600;
  c.position.set(cam[0] + j(1) + w(1), cam[1] + j(2) + w(4), cam[2] + j(3));
  c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(cam[3] + j(4) * 0.6, cam[4] + j(5) * 0.6, cam[5]); c.updateProjectionMatrix(); c.updateMatrixWorld();
  scene.environment = map; scene.environmentIntensity = env; scene.fog = new THREE.Fog(m.fog, m.near, m.far);
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = m.expo ?? 1.1;
  const s = m.span ?? 45;
  return <>
    <Sky m={m} at={c.position.clone()} />
    <hemisphereLight args={[m.sky, m.low, m.amb]} />
    <directionalLight key={s} position={m.p} color={m.sun} intensity={m.k} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.05} shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-near={0.5} shadow-camera-far={220} />
  </>;
};

// ---------- gavel ----------
const woodTex = once(() => canvasTex(512, 512, (g) => { g.fillStyle = "#5a2614"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 240; i++) { g.globalAlpha = 0.12 + rnd(i) * 0.25; g.strokeStyle = rnd(i + 9) > 0.5 ? "#2b0f07" : "#8d4526"; g.lineWidth = 1 + rnd(i + 4) * 4; const y = rnd(i * 3) * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + rnd(i) * 26 - 13, 340, y - rnd(i + 2) * 26 + 13, 512, y); g.stroke(); } }));
export const Gavel: React.FC<{ a: number; dissolve?: number }> = ({ a, dissolve = 0 }) => {
  const m = useMemo(() => ({ wood: std("#ffffff", { map: woodTex(), roughness: 0.32 }), gold: std(GOLD, { metalness: 1, roughness: 0.22 }), head: new THREE.LatheGeometry([[0, -1.5], [0.92, -1.5], [1, -1.4], [1, -1.05], [0.86, -0.95], [0.8, 0], [0.86, 0.95], [1, 1.05], [1, 1.4], [0.92, 1.5], [0, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)), 40) }), []);
  if (dissolve >= 1) return null;
  m.wood.emissive.set("#ffb040"); m.wood.emissiveIntensity = dissolve * 2.4;
  // pivot at the end of the handle; a = angle above the block
  return (
    <group position={[6.2, 1.5, 0]} rotation={[0, 0, -a]} scale={1 - dissolve * 0.15}>
      <group position={[-6.2, 0.95, 0]}>
        <mesh geometry={m.head} material={m.wood} castShadow />
        {[-0.72, 0.72].map((y) => <mesh key={y} position={[0, y, 0]} material={m.gold} castShadow><cylinderGeometry args={[0.9, 0.9, 0.16, 40]} /></mesh>)}
        <mesh position={[3.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.wood} castShadow><cylinderGeometry args={[0.24, 0.2, 5.6, 20]} /></mesh>
        <mesh position={[6.3, 0, 0]} material={m.gold} castShadow><sphereGeometry args={[0.36, 24, 16]} /></mesh>
      </group>
    </group>
  );
};
const Block: React.FC = () => { const wood = useMemo(() => std("#ffffff", { map: woodTex(), roughness: 0.35 }), []), gold = useMemo(() => std(GOLD, { metalness: 1, roughness: 0.25 }), []); return <group><mesh position={[0, 0.38, 0]} material={wood} castShadow receiveShadow><cylinderGeometry args={[1.75, 2, 0.76, 48]} /></mesh><mesh position={[0, 0.72, 0]} material={gold} receiveShadow><cylinderGeometry args={[1.79, 1.79, 0.1, 48]} /></mesh></group>; };
const MiniCity: React.FC<{ p: [number, number, number]; s: number; jump?: number }> = ({ p, s, jump = 0 }) => {
  towerMat()[0].emissiveIntensity = 1.5;
  const at = useMemo(() => place(46, (i) => { const x = ((i % 8) - 3.5) * 1.9, z = -Math.floor(i / 8) * 1.9 - 2.4, h = 1.2 + rnd(i * 5) * 3.6; return { p: [x, h / 2, z], s: [1.1, h, 1.1], c: "#f3dfbd" }; }), []);
  return <group position={[p[0], p[1] + jump, p[2]]} scale={s}><mesh position={[0, -0.15, -3]} material={mat("#2a211b", { roughness: 0.4 })} castShadow receiveShadow><boxGeometry args={[19, 0.3, 16]} /></mesh><Many geo={box()} mat={towerMat()} at={at} /><Hall p={[0, 0, 1]} s={1} k={1} glow={0.55} /></group>;
};
const table = once(() => std("#2c1712", { roughness: 0.28, metalness: 0.1 }));
const STUDIO: Mood = { top: "#1d0a07", mid: "#4a1710", fog: "#0b0807", near: 12, far: 46, sun: "#ffd9a0", p: [-7, 13, 9], k: 4.2, sky: "#7a3a30", low: "#120806", amb: 0.55, span: 13, expo: 1.15 };

const Stage: React.FC<{ t: number }> = ({ t }) => {
  const opening = t < CUT[1], end = t > CUT[8];
  // angle of the hammer
  const a = opening
    ? (t < HIT ? lerp(0.75, 0, prog(t, 0, HIT) ** 2.2) : 0.13 * Math.exp(-(t - HIT) * 7) * Math.abs(Math.sin((t - HIT) * 15)) + easeInOut(prog(t, 2.2, 5.6)) * 0.2)
    : t < STOP - 0.28 ? lerp(0.2, 0.68, easeInOut(prog(t, 58.9, 61.4))) : t < STOP ? lerp(0.68, 0.13, prog(t, STOP - 0.28, STOP) ** 2) : 0.13 + 0.03 * Math.exp(-(t - STOP) * 6) * Math.sin((t - STOP) * 40);
  const cam = opening
    ? track(t, [[0, -3.2, 3.0, 12.2, 0.2, 3.3, 0], [HIT, -3.2, 2.8, 11.9, 0.2, 3.3, 0], [5.6, -1.2, 4.4, 15.2, 0, 3.9, -2]])
    : t < CUT[9] ? track(t, [[58.8, -3.6, 2.2, 14, 0.2, 4.2, 0], [61.7, -2.2, 1.7, 11.4, 0.2, 4.4, 0]])
    : track(t, [[61.7, -3.4, 1.5, 8.6, 0.1, 2.3, 0], [BURST, -3, 1.6, 7.9, 0.1, 2.2, 0], [65.9, -0.6, 4.6, 15, 0, 4.1, -2]]);
  const shake = opening ? 0.22 * Math.exp(-Math.max(0, t - HIT) * 5) * +(t > HIT) : 0.16 * Math.exp(-Math.max(0, t - BURST) * 4) * +(t > BURST);
  const dis = end ? prog(t, BURST - 0.12, BURST + 0.1) : 0, b0 = opening ? HIT : BURST, bt = t - b0;
  const warm = end && t > BURST ? easeOut(prog(t, BURST, BURST + 0.6)) : 0;
  return <>
    <Rig m={{ ...STUDIO, k: STUDIO.k + warm * 2.4, amb: STUDIO.amb + warm * 0.9 }} cam={cam} shake={shake} t={t} env={0.32 + warm * 0.3} fov={40} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={table()} receiveShadow><planeGeometry args={[90, 90]} /></mesh>
    <Block />
    <Gavel a={a} dissolve={dis} />
    <MiniCity p={[0, 0.3, -6.4]} s={0.5} jump={opening && t > HIT ? 0.25 * Math.exp(-bt * 6) * Math.abs(Math.sin(bt * 13)) : 0} />
    <pointLight position={[0, 5, -7]} color="#ff5a3a" intensity={50} distance={24} />
    <Dots n={90} t={t} size={0.09} color="#e9b46a" opacity={0.5} f={(i, T) => [(rnd(i) - 0.5) * 16 + Math.sin(T * 0.4 + i) * 0.4, 0.3 + ((rnd(i + 50) * 8 + T * 0.18) % 8), (rnd(i + 99) - 0.5) * 14]} />
    {bt > 0 && bt < 3.2 && <Dots n={opening ? 420 : 1300} t={bt} size={opening ? 0.13 : 0.17} color={opening ? "#ffbf66" : "#ffce78"} opacity={Math.exp(-bt * (opening ? 1.5 : 0.75))} f={(i, T) => {
      const th = rnd(i * 3) * 6.283, v = (opening ? 3 : 2) + rnd(i + 7) * (opening ? 9 : 8), drag = (1 - Math.exp(-T * 2.2)) / 2.2;
      if (opening) return [Math.cos(th) * (1.7 + v * drag), 0.75 + Math.max(-0.7, rnd(i + 31) * 4.5 * drag - T * T * 0.8), Math.sin(th) * (1.7 + v * drag)];
      const along = rnd(i + 13) * 7 - 1, ph = rnd(i + 77) * 3.14 - 0.5; // starts on the shape of the hammer
      return [along * 0.9 + Math.cos(th) * v * drag * 0.8, 2.3 + (rnd(i + 5) - 0.5) * (along < 1 ? 2.6 : 0.5) + Math.sin(ph) * v * drag * 0.7 - T * T * 0.25, (rnd(i + 21) - 0.5) * (along < 1 ? 1.8 : 0.4) + Math.sin(th) * v * drag * 0.8];
    }} />}
    {bt > 0 && bt < 0.7 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.8, 0]} scale={1.6 + easeOut(bt / 0.7) * 11}><ringGeometry args={[0.93, 1, 72]} /><meshBasicMaterial color="#ffc070" transparent opacity={(1 - bt / 0.7) * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>}
  </>;
};

// ---------- city traffic ----------
const Traffic: React.FC<{ t: number }> = ({ t }) => {
  const u = t - CUT[3];
  const at = useMemo(() => ({
    side: place(60, (i) => { const L = i % 2 ? 1 : -1, z = -Math.floor(i / 2) * 6.2 + 8, h = 9 + rnd(i * 7) * 24; return { p: [L * (13.5 + rnd(i) * 3), h / 2, z], s: [6.5, h, 5.2], c: ["#cdbba2", "#a99a88", "#e2cda8"][i % 3] }; }),
  }), []);
  const cars = useMemo(() => Array.from({ length: 120 }, (_, i) => ({ lane: i % 6, k: Math.floor(i / 6), c: ["#5b1c1c", "#d8cfc0", "#2a2a2e", "#7a705f", "#8d1f26", "#3e4650"][Math.floor(rnd(i * 9) * 6)], j: rnd(i * 5) })), []);
  const body = useMemo(() => {
    const paint = (g: THREE.BufferGeometry, v: number) => { const n = g.attributes.position.count; g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(v), 3)); return g; };
    const taper = (w: number, w2: number, h: number, l: number, l2: number, y: number) => { const g = new THREE.BoxGeometry(1, h, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (top ? w2 : w), p.getY(i) + y, p.getZ(i) * (top ? l2 : l)); } g.computeVertexNormals(); return g; };
    const wheels = [-1, 1].flatMap((a) => [-1.2, 1.2].map((b) => paint(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).rotateZ(Math.PI / 2).translate(a * 0.8, 0.34, b), 0.03)));
    return mergeGeometries([paint(taper(1.8, 1.7, 0.6, 4.1, 3.9, 0.66), 1), paint(taper(1.62, 1.28, 0.5, 2.5, 1.5, 1.2), 0.05), paint(taper(1.3, 1.24, 0.07, 1.52, 1.4, 1.48), 0.9), ...wheels]);
  }, []);
  towerMat()[0].emissiveIntensity = 1.7;
  const pos = (c: (typeof cars)[0]): [number, number, number] => { const away = c.lane < 3; return [(c.lane - 2.5) * 2.6 + (away ? -0.7 : 0.7), 0, 9 - c.k * 5.4 - c.j * 0.9 + (away ? -1 : 1) * (u * 0.55 + 0.25 * Math.sin(u * 1.1 + c.lane * 2 + c.k * 0.5))]; };
  const mesh = useMemo(() => { const o = new THREE.InstancedMesh(body, std("#ffffff", { roughness: 0.28, metalness: 0.45, vertexColors: true }), cars.length); cars.forEach((c, i) => o.setColorAt(i, new THREE.Color(c.c))); o.castShadow = false; o.frustumCulled = false; return o; }, [body, cars]);
  const P = cars.map(pos); P.forEach((p, i) => mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(...p))); mesh.instanceMatrix.needsUpdate = true;
  const lamps = (away: boolean) => P.filter((_, i) => cars[i].lane < 3 === away);
  const R = lamps(true), Wh = lamps(false);
  return <>
    <Rig m={{ top: "#1a0d18", mid: "#a8432a", fog: "#3b1712", near: 14, far: 105, sun: "#ff9a5c", p: [-20, 24, -60], k: 1.1, sky: "#8a3a2c", low: "#0c0707", amb: 0.55, expo: 1.15 }} cam={track(t, [[18.3, 0.5, 11, 19, 0, 5, -22], [21.6, 0.2, 6.4, 15.5, 0, 4.6, -20], [24.5, -0.1, 4.2, 12.5, 0, 4.8, -22]])} t={t} fov={50} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]} material={mat("#1d1715", { roughness: 0.42, metalness: 0.2 })}><planeGeometry args={[60, 200]} /></mesh>
    <Many geo={box()} mat={towerMat()} at={at.side} shadow={false} />
    <primitive object={mesh} />
    <Dots n={R.length * 2} t={t} size={2.1} color="#ff2414" opacity={1} f={(i) => { const p = R[i >> 1]; return [p[0] + (i % 2 ? 0.65 : -0.65), 0.72, p[2] + 2.05]; }} />
    <Dots n={Wh.length * 2} t={t} size={2.1} color="#ffd39a" opacity={0.95} f={(i) => { const p = Wh[i >> 1]; return [p[0] + (i % 2 ? 0.65 : -0.65), 0.68, p[2] + 2.05]; }} />
    <Glow p={[0, 9, -95]} s={90} c="#ff6a30" o={0.5} />
  </>;
};

// ---------- workers' houses ----------
export const OFF = [31.9, 33.4, 34.6, 35.8];
const Houses: React.FC<{ t: number }> = ({ t }) => {
  const g = useMemo(() => ({ wall: std("#8d7a5e"), roof: std("#5a2a1f", { roughness: 0.7 }), wood: std("#4a3626"), soil: std("#ffffff", { map: ground("#3a2a1c", "#5f4a30", 21) }), roofG: new THREE.CylinderGeometry(0.001, 2.75, 1.5, 4, 1).rotateY(Math.PI / 4).scale(1.15, 1, 0.95) }), []);
  const H = [[-2.7, 1.5, 0.35], [2.9, -2.5, -0.35], [-3.2, -7.5, 0.3], [2.8, -12, -0.3]];
  return <>
    <Rig m={{ top: "#05080e", mid: "#16222e", fog: "#0e1318", near: 9, far: 46, sun: "#8fa9c8", p: [-9, 16, -8], k: 1.25, sky: "#3b4c60", low: "#0d0b0a", amb: 0.8, span: 24, expo: 1.2 }} cam={track(t, [[30.6, 0.2, 2.8, 10.4, 0, 2.6, -4], [37.4, 0.5, 4.8, 15.5, 0, 3.2, -4]])} t={t} fov={46} env={0.1} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={g.soil} receiveShadow><planeGeometry args={[120, 120]} /></mesh>
    <Palms at={useMemo(() => place(90, (i) => { const x = (rnd(i * 3.3) - 0.5) * 46, z = -rnd(i * 5.1) * 34 + 4; return Math.abs(x) < 6.6 ? null : { p: [x, 0, z], s: 1.25 + rnd(i) * 0.7, r: i }; }), [])} />
    {H.map(([x, z, r], i) => {
      const on = t < OFF[i] ? 1 - 0.12 * Math.max(0, Math.sin(t * 9 + i * 4)) : t < OFF[i] + 0.22 ? (Math.floor((t - OFF[i]) * 30) % 2) * 0.6 : 0;
      return <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
        {[-1.4, 1.4].flatMap((a) => [-1, 1].map((b) => <mesh key={a + "," + b} position={[a, 0.35, b]} material={g.wood} castShadow><boxGeometry args={[0.16, 0.7, 0.16]} /></mesh>))}
        <mesh position={[0, 1.5, 0]} material={g.wall} castShadow receiveShadow><boxGeometry args={[3.4, 1.7, 2.6]} /></mesh>
        <mesh geometry={g.roofG} position={[0, 3.05, 0]} material={g.roof} castShadow />
        <mesh position={[0.1, 1.28, 1.31]} material={g.wood}><planeGeometry args={[0.66, 1.25]} /></mesh>
        {[-1.05, 1.1].map((a) => <group key={a} position={[a, 1.6, 1.32]}><mesh><planeGeometry args={[0.66, 0.66]} /><meshBasicMaterial color={new THREE.Color("#1a1714").lerp(new THREE.Color("#ffb654"), on)} fog={false} toneMapped={false} /></mesh><mesh position={[0, 0, 0.01]} material={g.wood}><planeGeometry args={[0.06, 0.66]} /></mesh>{on > 0.05 && <Glow p={[0, 0, 0.25]} s={2.7} c="#ff9a3c" o={on * 0.5} />}</group>)}
        {on > 0.05 && <pointLight position={[0, 1.4, 2.4]} color="#ff9c44" intensity={on * 9} distance={7} />}
      </group>;
    })}
    <Dots n={70} t={t} size={0.1} color="#ff9a4a" opacity={0.55} f={(i, T) => [(rnd(i) - 0.5) * 12 + Math.sin(T * 0.6 + i) * 0.5, (rnd(i + 5) * 7 + T * 0.35) % 7, 4 - rnd(i + 8) * 16]} />
  </>;
};

// ---------- storm ----------
export const FLASH = [40.47, 43.7, 46.77, 49.9];
export const flash = (t: number) => FLASH.reduce((a, f) => Math.max(a, t < f ? 0 : Math.exp(-(t - f) * 9) + (t > f + 0.13 ? 0.7 * Math.exp(-(t - f - 0.13) * 8) : 0)), 0);
const Rain: React.FC<{ t: number; c: number[] }> = ({ t, c }) => {
  const n = 900, geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3)); return g; }, []);
  const a = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) { const x = c[0] + (rnd(i) - 0.5) * 34, z = c[2] - 3 - rnd(i + 7) * 30, y = c[1] + 14 - ((rnd(i + 3) * 26 + t * (30 + rnd(i) * 9)) % 26); a.setXYZ(i * 2, x + y * 0.09, y, z); a.setXYZ(i * 2 + 1, x + y * 0.09 + 0.1, y + 1.15, z); }
  a.needsUpdate = true;
  return <lineSegments geometry={geo} frustumCulled={false}><lineBasicMaterial color="#b9c4d0" transparent opacity={0.34} fog={false} /></lineSegments>;
};
const coinMat = once(() => std("#c98f36", { metalness: 0.85, roughness: 0.42 }));
const Coins: React.FC<{ t: number; c: number[] }> = ({ t, c }) => {
  const mesh = useMemo(() => { const o = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), coinMat(), 46); o.frustumCulled = false; return o; }, []);
  for (let i = 0; i < 46; i++) { const T = t - 43.2 - rnd(i * 3) * 2.6, y = c[1] + 9 - T * 7 - T * T * 1.2; mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(c[0] + (rnd(i) - 0.5) * 9, T < 0 ? -99 : y, c[2] - 9 - rnd(i + 9) * 11), new THREE.Quaternion().setFromEuler(new THREE.Euler(t * (3 + rnd(i) * 5) + i, i, t * 2 + i)), new THREE.Vector3(1, 1, 1))); }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const DAWN: Mood = { top: "#4d4a63", mid: "#e0a06c", disc: 1, fog: "#b9835a", near: 14, far: 88, sun: "#ffd19a", p: [-46, 20, -40], k: 3.6, sky: "#d9a678", low: "#3a2a18", amb: 0.8, expo: 1.05 };

export const World: React.FC<{ t: number }> = ({ t }) => {
  let n = CUT.findLastIndex((c) => t >= c), body: ReactNode = null;
  if (n === 0 || n === 9 || (n === 8 && t > 58.8)) body = <Stage t={t} />;
  else if (n === 2) {
    body = <>
      <Rig m={DAWN} t={t} cam={track(t, [[10.6, 7.3, 2.2, 42, 6.9, 3.6, 10], [13.4, 7.0, 3.2, 26, 6.9, 4, -6], [15.4, 7, 7, 17, 6, 3.4, -14], [18.3, 4, 21, 24, 3, 3, -14]])} fov={48} />
      <Land t={t} palm={1} earth={0} cranes={0} city={0} />
      <Dots n={60} t={t} size={0.16} color="#ffdca0" opacity={0.6} f={(i, T) => [7 + (rnd(i) - 0.5) * 9 + Math.sin(T + i) * 0.3, 0.5 + rnd(i + 3) * 5, 30 - rnd(i + 6) * 44]} />
      <Glow p={[-34, 17, -62]} s={74} c="#ffb060" o={0.55} />
    </>;
  } else if (n === 3) body = <Traffic t={t} />;
  else if (n === 4) {
    const k = easeInOut(prog(t, 24.9, 27.4)), X = 13.5, Z = 17, pts: [number, number, number, number][] = [[-X, -Z, X, -Z], [X, -Z, X, Z], [X, Z, -X, Z], [-X, Z, -X, -Z]];
    body = <>
      <Rig m={{ ...DAWN, fog: "#1d1712", near: 60, far: 170, k: 1.5, amb: 0.45, sun: "#ffcf96", p: [-34, 40, 20] }} t={t} cam={track(t, [[24.5, 3, 34, 30, 1, 0, -6], [27.6, 1, 70, 12, 0, 0, -8], [30.6, 0, 78, 8, 0, 0, -8]])} fov={46} shake={t > 28.05 ? 0.5 * Math.exp(-(t - 28.05) * 6) : 0} roll={0.0} />
      <Land t={t} palm={1} earth={0} cranes={0} city={0} />
      {pts.map(([x0, z0, x1, z1], i) => { const q = clamp(k * 4 - i), x = lerp(x0, x1, q), z = lerp(z0, z1, q); return q > 0 ? <group key={i}>
        {[[0.5, 1], [1.9, 0.25]].map(([w, o]) => <mesh key={w} position={[(x0 + x) / 2, 4.2, (z0 + z) / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[Math.abs(x - x0) + w, Math.abs(z - z0) + w]} /><meshBasicMaterial color="#ffc35a" transparent opacity={o} fog={false} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>)}
        {q < 1 && <Glow p={[x, 4.4, z]} s={11} c="#ffd9a0" />}
      </group> : null; })}
      {k >= 1 && <mesh position={[0, 4, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[X * 2, Z * 2]} /><meshBasicMaterial color="#ffb040" transparent opacity={0.1 + 0.3 * Math.exp(-(t - 27.4) * 2)} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></mesh>}
    </>;
  } else if (n === 5) body = <Houses t={t} />;
  else if (n === 6) {
    const a = lerp(0.35, 1.25, prog(t, 37.4, 40.4));
    body = <>
      <Rig m={{ top: "#5b4650", mid: "#d8935c", disc: 0.6, fog: "#b5744a", near: 24, far: 110, sun: "#ffc88c", p: [-30, 30, 14], k: 3.6, sky: "#e0a070", low: "#5a2a18", amb: 0.85 }} t={t} cam={[Math.sin(a) * 33, lerp(6, 13, prog(t, 37.4, 40.4)), Math.cos(a) * 33, 0, 6, -2]} fov={50} shake={0.12 * Math.max(Math.exp(-Math.max(0, t - 38.4) * 7) * +(t > 38.4), 0)} />
      <Land t={t} palm={clamp(1 - (t - 37.4) * 2.2)} earth={t > 37.55 ? 1 : 0} cranes={prog(t, 37.8, 40.1)} city={0} spin={0.5} />
      <Dots n={160} t={t} size={3.4} color="#a65a34" opacity={0.17} f={(i, T) => [(rnd(i) - 0.5) * 60 + (T - 37) * 3, rnd(i + 3) * 5, (rnd(i + 6) - 0.5) * 60]} />
    </>;
  } else if (n === 7) {
    const cam = t < 46.75 ? track(t, [[40.36, 16, 9, 34, 0, 7, -4], [46.75, 6, 6.5, 25, 0, 8, -6]]) : t < 49.8 ? track(t, [[46.75, -24, 24, 26, 0, 3, -2], [49.8, -20, 21, 23, 0, 3, -2]]) : track(t, [[49.8, 12, 4.5, 6, 5.4, 15, -13], [52.7, 9.5, 6, 3, 5.6, 17, -13]]);
    const f = flash(t);
    body = <>
      <Rig m={{ top: "#0a0d12", mid: "#2b333d", fog: "#171b21", near: 18, far: 92, sun: f > 0.05 ? "#e6eeff" : "#8fa0b8", p: [18, 34, -12], k: 1.3 + f * 7, sky: "#5a6878", low: "#1a0f0c", amb: 0.75 + f * 1.2, expo: 1.15 }} t={t} cam={cam} fov={48} shake={0.05 + f * 0.12} env={0.18} />
      <Land t={t} palm={0} earth={1} cranes={1} city={0} night={0.8} spin={0.42} />
      <Rain t={t} c={cam} />
      {t > 43.2 && t < 46.75 && <Coins t={t} c={cam} />}
    </>;
  } else if (n === 10 && t < 70.05) {
    const k = prog(t, 66.0, 69.6), a = lerp(0.9, 0.1, easeInOut(prog(t, 65.9, 70.1)));
    body = <>
      <Rig m={{ top: "#4a5878", mid: "#e8aa74", disc: 1, fog: "#c98a5c", near: 40, far: 150, sun: "#ffd09a", p: [-40, 26, 22], k: 3.5, sky: "#f0b98a", low: "#4a3828", amb: 0.9, expo: 1.08 }} t={t} cam={[Math.sin(a) * 40 + 3, lerp(7, 24, easeInOut(prog(t, 65.9, 70.1))), Math.cos(a) * 40, 3, 3, -2]} fov={48} />
      <Land t={t} palm={0} earth={1} cranes={1 + prog(t, 67.6, 69)} city={k} night={0.55} spin={1.6} />
      <Glow p={[-30, 26, -90]} s={110} c="#ffb060" o={0.4} />
    </>;
  } else if (n === 10 && t > 74.05 && t < 76.1) {
    body = <><Rig m={DAWN} t={t} cam={track(t, [[74, 6, 10, 28, 5, 4, -8], [76.2, 5, 14, 26, 4, 3, -8]])} fov={48} /><Land t={t} palm={1} earth={0} cranes={0} city={0} /><Glow p={[-34, 17, -62]} s={74} c="#ffb060" o={0.5} /></>;
  } else if (n === 11) {
    body = <><Rig m={{ top: "#0d0a12", mid: "#6b2c1a", fog: "#1a0f0b", near: 26, far: 100, sun: "#ffc27a", p: [-30, 26, 20], k: 2.2, sky: "#b0623c", low: "#1a0d08", amb: 0.65, expo: 1.05 }} t={t} cam={[Math.sin((t - 78) * 0.045 + 0.1) * 42, 21, Math.cos((t - 78) * 0.045 + 0.1) * 42, 2, 3, 0]} fov={46} /><Land t={t} palm={0} earth={1} cranes={0} city={1} night={1.2} /></>;
  }
  return <>{body}</>;
};

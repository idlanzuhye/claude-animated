// Vehicles built from code. 1 unit = 1 metre, wheels on y=0, front faces +z. No real logos: shapes and plates only.
import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FONT } from "../lib/film";

type V3 = [number, number, number];
export const cat = (color: string) => <meshPhysicalMaterial color={color} roughness={0.38} metalness={0.15} clearcoat={1} clearcoatRoughness={0.12} side={THREE.DoubleSide} />;
const hitam = <meshStandardMaterial color="#17181b" roughness={0.75} />;
const kaca = <meshPhysicalMaterial color="#10171d" roughness={0.06} metalness={0.3} clearcoat={1} side={THREE.DoubleSide} />;
const krom = <meshStandardMaterial color="#c9ced3" roughness={0.25} metalness={0.9} />;

/** A flat sign or number plate. Extra lines are split on \n. */
export const Teks: React.FC<{ text: string; w: number; h: number; bg?: string; fg?: string; size?: number; border?: string } & Omit<React.ComponentProps<"mesh">, "children">> =
  ({ text, w, h, bg = "#111", fg = "#fff", size = 0.62, border, ...mesh }) => {
    const map = useMemo(() => {
      const c = document.createElement("canvas"), H = 256;
      c.height = H; c.width = Math.round((H * w) / h);
      const g = c.getContext("2d")!, lines = text.split("\n");
      g.fillStyle = bg; g.fillRect(0, 0, c.width, H);
      if (border) { g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(12, 12, c.width - 24, H - 24); }
      g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `800 ${(H * size) / lines.length}px ${FONT}`;
      lines.forEach((l, i) => g.fillText(l, c.width / 2, (H * (i + 0.5)) / lines.length * 0.92 + H * 0.05, c.width * 0.9));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      return t;
    }, [text, w, h, bg, fg, size, border]);
    return <mesh {...mesh}><planeGeometry args={[w, h]} /><meshStandardMaterial map={map} roughness={0.6} /></mesh>;
  };

const Kotak: React.FC<{ s: V3; children: React.ReactNode } & Omit<React.ComponentProps<"mesh">, "children">> = ({ s, children, ...m }) =>
  <mesh castShadow receiveShadow {...m}><boxGeometry args={s} />{children}</mesh>;

export const Tayar: React.FC<{ r: number; w: number; spin: number } & Omit<React.ComponentProps<"group">, "children">> = ({ r, w, spin, ...g }) => (
  <group {...g}>
    <group rotation-x={spin}>
      <mesh rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[r, r, w, 32]} /><meshStandardMaterial color="#1a1a1c" roughness={0.9} /></mesh>
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[r * 0.66, r * 0.66, w + 0.012, 28]} /><meshStandardMaterial color="#33363a" roughness={0.6} metalness={0.5} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => <mesh key={i} rotation-x={(i * Math.PI) / 5}><boxGeometry args={[w + 0.03, r * 1.28, r * 0.17]} />{krom}</mesh>)}
    </group>
  </group>
);

type Spec = { W: number; H: number; belt: number; body: number[][]; cabin: number[][]; panes: number[][][]; front: number; back: number; axle: [number, number]; r: number };
// side view: [z, y], front to the right
const SEDAN: Spec = {
  W: 1.62, H: 1.5, belt: 0.93, front: 2.02, back: -2.05, axle: [1.28, -1.22], r: 0.3,
  body: [[-2.05, 0.3], [-2.08, 0.62], [-2.02, 0.98], [-1.45, 1.03], [-0.4, 0.99], [0.95, 0.96], [1.7, 0.83], [1.96, 0.68], [2.02, 0.45], [1.96, 0.26]],
  cabin: [[-1.72, 0.97], [-1.12, 1.4], [-0.55, 1.5], [0.12, 1.48], [0.5, 1.33], [1.16, 0.93]],
  panes: [[[-1.36, 1.02], [-0.96, 1.36], [-0.5, 1.42], [-0.42, 1.0]], [[-0.34, 1.0], [-0.4, 1.42], [0.1, 1.4], [0.38, 1.28], [0.86, 0.98]]],
};
const HATCH: Spec = {
  W: 1.7, H: 1.52, belt: 0.95, front: 1.9, back: -1.93, axle: [1.2, -1.22], r: 0.31,
  body: [[-1.88, 0.3], [-1.94, 0.62], [-1.88, 1.0], [-1.2, 1.03], [0.9, 0.98], [1.58, 0.86], [1.84, 0.7], [1.9, 0.46], [1.84, 0.26]],
  cabin: [[-1.88, 0.98], [-1.66, 1.42], [-1.1, 1.52], [0.05, 1.49], [0.42, 1.36], [1.12, 0.95]],
  panes: [[[-1.5, 1.05], [-1.42, 1.38], [-0.55, 1.43], [-0.45, 1.01]], [[-0.36, 1.01], [-0.45, 1.43], [0.03, 1.41], [0.32, 1.31], [0.82, 1.0]]],
};

const half = (s: Spec, y: number) => (s.W / 2) * (y < s.belt ? 1 - 0.05 * Math.max(0, 0.55 - y) : 1 - (0.24 * (y - s.belt)) / (s.H - s.belt));
const taper = (s: Spec, g: THREE.BufferGeometry) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i), y = p.getY(i), x = p.getZ(i), nose = Math.max(0, Math.abs(z) - 1.35);
    p.setXYZ(i, x * half(s, y) * (1 - 0.26 * nose * nose), y, z);
  }
  return g;
};
const side = (pts: number[][], hole?: Spec) => {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach((p) => sh.lineTo(p[0], p[1]));
  if (hole) for (const a of hole.axle) { sh.lineTo(a + hole.r * 1.18, 0.26); sh.absarc(a, hole.r, hole.r * 1.2, -0.12, Math.PI + 0.12, false); }
  sh.closePath();
  return sh;
};
const solid = (s: Spec, pts: number[][], arches: boolean) => {
  // several slices across, so the taper bends the surface instead of shearing it
  const g = new THREE.ExtrudeGeometry(side(pts, arches ? s : undefined), { depth: 1.84, steps: 6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -0.92);
  const out = taper(s, g);
  out.computeVertexNormals();
  return out;
};

export type KeretaProps = { kind: "bezza" | "myvi"; color: string; plate: string; spin?: number; lamp?: number; brake?: number; marah?: number; polis?: number; crash?: number };
export const Kereta: React.FC<KeretaProps & Omit<React.ComponentProps<"group">, "children">> =
  ({ kind, color, plate, spin = 0, lamp = 0.4, brake = 0.3, marah = 0, polis, crash = 0, ...group }) => {
    const s = kind === "bezza" ? SEDAN : HATCH;
    const geo = useMemo(() => {
      const panes = mergeGeometries(s.panes.flatMap((p) => [1, -1].map((k) => {
        const g = new THREE.ShapeGeometry(side(p)); const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) { const z = q.getX(i), y = q.getY(i); q.setXYZ(i, k * (half(s, y) * 1.0 + 0.012), y, z); }
        g.computeVertexNormals();
        return g;
      })));
      const screen = (a: number[], b: number[]) => { // windscreens follow the slope from a (low) to b (high)
        const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]), n = [d[1] / l, -d[0] / l].map((v) => v * 0.062 * Math.sign(a[0]));
        const [wa, wb] = [half(s, a[1]) * 0.9, half(s, b[1]) * 0.93], g = new THREE.BufferGeometry();
        const P = (x: number, q: number[]) => [x, q[1] + n[1], q[0] + n[0]];
        g.setAttribute("position", new THREE.Float32BufferAttribute([P(-wa, a), P(wa, a), P(wb, b), P(-wa, a), P(wb, b), P(-wb, b)].flat(), 3));
        g.computeVertexNormals();
        return g;
      };
      const c = s.cabin, n = c.length;
      const mix = (p: number[], q: number[], k: number) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      return { body: solid(s, s.body, true), cabin: solid(s, s.cabin, false), panes, wind: screen(mix(c[n - 1], c[n - 2], 0.12), mix(c[n - 1], c[n - 2], 0.97)), rear: screen(mix(c[0], c[1], 0.2), mix(c[0], c[1], 0.95)) };
    }, [s]);
    const f = s.front, b = s.back, w = s.W / 2;
    return (
      <group {...group}>
        <mesh geometry={geo.body} castShadow receiveShadow>{cat(color)}</mesh>
        <mesh geometry={geo.cabin} castShadow receiveShadow>{cat(color)}</mesh>
        <mesh geometry={geo.panes}>{kaca}</mesh>
        <mesh geometry={geo.wind}>{kaca}</mesh>
        <mesh geometry={geo.rear}>{kaca}</mesh>
        <Kotak s={[s.W * 0.86, 0.12, f - b - 0.3]} position={[0, 0.25, 0]}>{hitam}</Kotak>
        {/* front: grille mouth, lamps, plate. The mouth opens and the brows come down when the car is angry */}
        <Kotak s={[0.86 + marah * 0.1, 0.13 + marah * 0.15, 0.08]} position={[0, 0.46, f + 0.03]}>{hitam}</Kotak>
        {marah > 0.02 && [-3, -2, -1, 0, 1, 2, 3].map((i) => <mesh key={i} position={[i * 0.12, 0.46 + 0.1 * marah, f + 0.08]} rotation-x={Math.PI}><coneGeometry args={[0.05, 0.11 * marah, 4]} /><meshStandardMaterial color="#fff" /></mesh>)}
        <Kotak s={[0.5, 0.035, 0.05]} position={[0, 0.655, f + 0.012]}>{krom}</Kotak>
        {[1, -1].map((k) => (
          <group key={k}>
            <mesh position={[k * w * 0.67, 0.69, f - 0.09]} rotation={[-0.35, k * 0.42, 0]} scale={[0.23, 0.105, 0.09]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#f7fbff" emissive={marah > 0.3 ? "#ff5a2a" : "#fff6dc"} emissiveIntensity={lamp * 2.2} roughness={0.1} /></mesh>
            {marah > 0.02 && <mesh position={[k * w * 0.62, 0.87 + 0.1 * (1 - marah), f - 0.02]} rotation={[0, k * 0.3, k * 0.5 * marah]} castShadow><boxGeometry args={[0.46, 0.085, 0.09]} /><meshStandardMaterial color="#0d0d0f" roughness={0.6} /></mesh>}
            <Kotak s={[0.28, 0.17, 0.06]} position={[k * w * 0.7, 0.8, b - 0.015]} rotation-y={-k * 0.35}><meshStandardMaterial color="#b5121b" emissive="#ff1a1a" emissiveIntensity={brake} roughness={0.2} /></Kotak>
            <Kotak s={[0.17, 0.11, 0.1]} position={[k * (w + 0.09), 1.0, 0.72]}>{cat(color)}</Kotak>
            {[-0.38, 0.72].map((z) => <mesh key={z} position={[k * (w + 0.079), 0.66, z]}><boxGeometry args={[0.012, 0.56, 0.014]} /><meshStandardMaterial color="#222" /></mesh>)}
            {[-0.62, 0.3].map((z) => <mesh key={z} position={[k * (w + 0.09), 0.82, z]}><boxGeometry args={[0.03, 0.03, 0.17]} />{krom}</mesh>)}
            {s.axle.map((z) => <Tayar key={z} r={s.r} w={0.2} spin={spin} position={[k * (w - 0.06), s.r, z]} />)}
          </group>
        ))}
        <Teks text={plate} w={0.5} h={0.125} size={0.8} position={[0, 0.34, f + 0.085]} />
        <Teks text={plate} w={0.5} h={0.125} size={0.8} position={[0, 0.6, b - 0.07]} rotation-y={Math.PI} />
        {crash > 0 && <Kotak s={[0.7, 0.3, 0.12]} position={[0.3, 0.6, b - 0.02]} rotation={[0.3, 0.2, 0.25]} scale={crash}><meshStandardMaterial color="#2a2a2c" roughness={0.9} /></Kotak>}
        {polis !== undefined && <>
          <Kotak s={[1.0, 0.06, 0.24]} position={[0, s.H + 0.08, -0.3]}>{hitam}</Kotak>
          {[1, -1].map((k) => <Kotak key={k} s={[0.44, 0.13, 0.22]} position={[k * 0.27, s.H + 0.16, -0.3]}><meshStandardMaterial color="#1c3fae" emissive="#2f6bff" emissiveIntensity={Math.sin(polis * 22 + (k > 0 ? 0 : Math.PI)) > 0 ? 5 : 0.15} /></Kotak>)}
          {[1, -1].map((k) => <Kotak key={k} s={[0.012, 0.2, 2.5]} position={[k * (w + 0.083), 0.68, 0]}><meshStandardMaterial color="#1d3f97" /></Kotak>)}
          {[1, -1].map((k) => <Teks key={k} text="POLIS" w={0.78} h={0.2} bg="#1d3f97" position={[k * (w + 0.093), 0.68, 0.1]} rotation-y={(k * Math.PI) / 2} />)}
        </>}
      </group>
    );
  };

const tube = (pts: V3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), 24, r, 10);
/** Underbone motorcycle. Grips at [±0.31, 1.03, 0.42], pegs at [±0.2, 0.3, 0.1], seat at y 0.78. */
export const Motor: React.FC<{ color: string; plate: string; spin?: number; box?: string; lamp?: number } & Omit<React.ComponentProps<"group">, "children">> = ({ color, plate, spin = 0, box, lamp = 1.5, ...group }) => {
  const geo = useMemo(() => {
    const plan = (pts: number[][], w: number) => {
      const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
      s.splineThru(pts.slice(1).map((p) => new THREE.Vector2(p[0], p[1]))); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2);
    };
    return {
      tail: plan([[-0.85, 0.72], [-0.5, 0.75], [0.0, 0.62], [0.12, 0.42], [-0.15, 0.4], [-0.55, 0.52]], 0.13),
      spine: plan([[0.0, 0.62], [0.25, 0.55], [0.5, 0.9], [0.56, 0.82], [0.4, 0.42], [0.05, 0.38]], 0.09),
      shield: plan([[0.3, 0.32], [0.38, 0.6], [0.5, 0.92], [0.55, 0.88], [0.47, 0.56], [0.4, 0.34]], 0.36),
      seat: plan([[-0.75, 0.77], [-0.4, 0.83], [0.02, 0.72], [0.05, 0.66], [-0.4, 0.74], [-0.74, 0.73]], 0.17),
      fork: mergeGeometries([1, -1].map((k) => tube([[k * 0.085, 0.86, 0.5], [k * 0.085, 0.28, 0.68]], 0.025))),
      bar: tube([[-0.38, 1.02, 0.4], [-0.2, 1.05, 0.47], [0, 0.98, 0.5], [0.2, 1.05, 0.47], [0.38, 1.02, 0.4]], 0.016),
      pipe: tube([[0.09, 0.32, 0.25], [0.13, 0.24, 0], [0.15, 0.3, -0.4], [0.15, 0.4, -0.75]], 0.04),
      guard: new THREE.TorusGeometry(0.31, 0.045, 8, 20, 1.9).rotateY(Math.PI / 2),
    };
  }, []);
  return (
    <group {...group}>
      {[0.68, -0.58].map((z) => (
        <group key={z} position={[0, 0.28, z]} rotation-x={spin}>
          <mesh rotation-y={Math.PI / 2} castShadow><torusGeometry args={[0.235, 0.045, 12, 36]} /><meshStandardMaterial color="#19191b" roughness={0.9} /></mesh>
          <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.05, 0.05, 0.13, 14]} />{krom}</mesh>
          {[0, 1, 2].map((i) => <mesh key={i} rotation-x={(i * Math.PI) / 3}><boxGeometry args={[0.03, 0.43, 0.035]} />{krom}</mesh>)}
        </group>
      ))}
      {(["tail", "spine", "shield"] as const).map((k) => <mesh key={k} geometry={geo[k]} castShadow>{cat(color)}</mesh>)}
      <mesh geometry={geo.seat} castShadow>{hitam}</mesh>
      <mesh geometry={geo.fork} castShadow>{krom}</mesh>
      <mesh geometry={geo.bar}>{hitam}</mesh>
      <mesh geometry={geo.pipe} castShadow>{krom}</mesh>
      <mesh geometry={geo.guard} position={[0, 0.29, 0.68]} rotation-x={-0.6} scale={[1.6, 1, 1]}>{cat(color)}</mesh>
      <Kotak s={[0.2, 0.2, 0.3]} position={[0, 0.33, 0.1]}><meshStandardMaterial color="#6d7175" metalness={0.7} roughness={0.45} /></Kotak>
      <mesh position={[0, 0.98, 0.56]} scale={[0.15, 0.13, 0.1]} castShadow><sphereGeometry args={[1, 20, 14]} />{cat(color)}</mesh>
      <mesh position={[0, 0.97, 0.625]} scale={[0.095, 0.08, 0.05]}><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color="#fff" emissive="#fff4d6" emissiveIntensity={lamp} /></mesh>
      <Kotak s={[0.14, 0.07, 0.04]} position={[0, 0.7, -0.89]}><meshStandardMaterial color="#c0131c" emissive="#ff2020" emissiveIntensity={0.8} /></Kotak>
      <Teks text={plate} w={0.24} h={0.12} position={[0, 0.55, -0.88]} rotation-y={Math.PI} />
      {[1, -1].map((k) => <mesh key={k} position={[k * 0.33, 1.2, 0.42]}><boxGeometry args={[0.13, 0.08, 0.02]} />{hitam}</mesh>)}
      {box && <Kotak s={[0.46, 0.44, 0.44]} position={[0, 1.02, -0.68]}><meshStandardMaterial color={box} roughness={0.7} /></Kotak>}
    </group>
  );
};

/** Box lorry with an open cab, so the driver shows. Driver sits at [0.45, 0.62, 2.05]. */
export const Lori: React.FC<{ spin?: number; children?: React.ReactNode } & Omit<React.ComponentProps<"group">, "children">> = ({ spin = 0, children, ...group }) => {
  const c = "#2f7fc1";
  return (
    <group {...group}>
      <Kotak s={[0.9, 0.2, 6.0]} position={[0, 0.62, 0]}>{hitam}</Kotak>
      <Kotak s={[2.12, 2.15, 4.1]} position={[0, 1.88, -0.95]}><meshStandardMaterial color="#eceae4" roughness={0.6} /></Kotak>
      {[1, -1].map((k) => <Kotak key={k} s={[0.02, 0.34, 4.1]} position={[k * 1.07, 1.35, -0.95]}><meshStandardMaterial color="#e2762a" /></Kotak>)}
      {[-2.9, -1.9, -0.9, 0.1, 1.0].map((z) => [1, -1].map((k) => <Kotak key={`${z}${k}`} s={[0.03, 2.15, 0.06]} position={[k * 1.075, 1.88, z]}><meshStandardMaterial color="#cfccc4" /></Kotak>))}
      {/* cab */}
      <Kotak s={[1.94, 0.12, 1.55]} position={[0, 0.62, 2.0]}>{hitam}</Kotak>
      <Kotak s={[1.94, 1.75, 0.08]} position={[0, 1.5, 1.27]}>{cat(c)}</Kotak>
      <Kotak s={[1.96, 0.1, 1.42]} position={[0, 2.38, 1.92]}>{cat(c)}</Kotak>
      <Kotak s={[1.96, 0.78, 0.14]} position={[0, 0.98, 2.74]}>{cat(c)}</Kotak>
      <Kotak s={[1.96, 0.26, 0.2]} position={[0, 0.54, 2.78]}>{hitam}</Kotak>
      <mesh position={[0, 1.86, 2.68]} rotation-x={-0.13}><planeGeometry args={[1.8, 0.98]} /><meshPhysicalMaterial color="#9fc0cf" transparent opacity={0.2} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {[1, -1].map((k) => (
        <group key={k}>
          <Kotak s={[0.07, 0.82, 1.42]} position={[k * 0.96, 1.0, 2.0]}>{cat(c)}</Kotak>
          <Kotak s={[0.08, 1.06, 0.08]} position={[k * 0.94, 1.87, 2.68]} rotation-x={-0.13}>{cat(c)}</Kotak>
          <Kotak s={[0.06, 0.26, 0.14]} position={[k * 1.2, 1.42, 2.78]}>{hitam}</Kotak>
          <mesh position={[k * 0.68, 0.84, 2.82]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.13, 0.13, 0.05, 24]} /><meshStandardMaterial color="#fff" emissive="#fff3cf" emissiveIntensity={1.2} /></mesh>
          {/* the indicator that nobody switched on */}
          <Kotak s={[0.12, 0.13, 0.06]} position={[k * 0.89, 0.84, 2.82]}><meshStandardMaterial color="#8a4d12" roughness={0.3} /></Kotak>
          {[2.0, -1.75].map((z) => <Tayar key={z} r={0.42} w={0.28} spin={spin} position={[k * 0.88, 0.42, z]} />)}
        </group>
      ))}
      <mesh position={[0.45, 1.32, 2.5]} rotation-x={-1.0}><torusGeometry args={[0.2, 0.018, 10, 30]} />{hitam}</mesh>
      <Kotak s={[0.5, 0.42, 0.45]} position={[0.45, 0.82, 1.75]}><meshStandardMaterial color="#3a3a3e" /></Kotak>
      <Teks text="LORI 1" w={0.52} h={0.13} size={0.8} position={[0, 0.72, 2.82]} />
      {children}
    </group>
  );
};

/** Small propeller plane, nose at z = 2.7, about 5.4 m long. */
export const Kapal: React.FC<{ prop?: number } & Omit<React.ComponentProps<"group">, "children">> = ({ prop = 0, ...group }) => {
  const hull = useMemo(() => new THREE.LatheGeometry([[0.02, -2.9], [0.13, -2.7], [0.3, -1.6], [0.58, -0.3], [0.62, 0.7], [0.56, 1.6], [0.46, 2.35], [0.2, 2.6], [0.02, 2.65]].map(([r, y]) => new THREE.Vector2(r, y)), 28).rotateX(Math.PI / 2), []);
  return (
    <group {...group}>
      <mesh geometry={hull} castShadow receiveShadow>{cat("#f4f4f0")}</mesh>
      <mesh position={[0, 0.42, 0.75]} scale={[0.5, 0.44, 0.95]}><sphereGeometry args={[1, 28, 18]} />{kaca}</mesh>
      <Kotak s={[7.4, 0.1, 1.15]} position={[0, 0.82, 0.6]}>{cat("#d8352a")}</Kotak>
      <Kotak s={[2.5, 0.07, 0.65]} position={[0, 0.2, -2.45]}>{cat("#d8352a")}</Kotak>
      <Kotak s={[0.08, 1.05, 0.7]} position={[0, 0.65, -2.5]} rotation-x={-0.25}>{cat("#d8352a")}</Kotak>
      {[1, -1].map((k) => <mesh key={k} position={[k * 0.9, 0.35, 0.65]} rotation-z={k * -0.95} castShadow><cylinderGeometry args={[0.03, 0.03, 1.25, 8]} />{krom}</mesh>)}
      <mesh position={[0, 0, 2.7]} rotation-x={Math.PI / 2} castShadow><coneGeometry args={[0.15, 0.3, 18]} />{krom}</mesh>
      {[0, 1].map((i) => <Kotak key={i} s={[0.12, 1.7, 0.04]} position={[0, 0, 2.66]} rotation-z={prop + (i * Math.PI) / 2}>{hitam}</Kotak>)}
      {([[0.8, -0.72, 0.4], [-0.8, -0.72, 0.4], [0, -0.75, 2.0]] as V3[]).map((p, i) => <group key={i}><Tayar r={0.2} w={0.12} spin={0} position={p} /><mesh position={[p[0] * 0.75, -0.42, p[2]]} rotation-z={p[0] * 0.6}><cylinderGeometry args={[0.03, 0.03, 0.6, 8]} />{krom}</mesh></group>)}
    </group>
  );
};

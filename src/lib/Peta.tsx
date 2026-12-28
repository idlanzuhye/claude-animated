// 3D city from OpenStreetMap. Data: npm run peta -- <slug> ambil <nama> "<tempat>"  ->  import peta from "../../projects/<slug>/peta/<nama>.json"
// 1 unit = 1 metre, the chosen place is at 0,0,0, east = +x, north = -z. Put PetaKredit in every film that shows it (ODbL).
import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, easeOut, FONT, rnd } from "./film";

type Area = { p: number[][]; holes?: number[][][] };
export type PetaData = {
  name: string; lat: number; lon: number; radius: number; credit: string;
  buildings: (Area & { id: number; h: number; low?: number; n?: string; g?: number; r?: string; rh?: number })[];
  roads: { k: string; w: number; n?: string; b?: number; p: number[][] }[];
  water: Area[]; green: Area[];
};
export const PETA_WARNA = { ground: "#e9dfcb", building: "#fbf5e9", highlight: "#d9482b", road: "#ffffff", path: "#d8c9ab", water: "#6db7d6", green: "#a9c98a" };

/** Metres from the centre for a latitude and longitude: use for pins, routes and cameras. */
export const petaXZ = (d: { lat: number; lon: number }, lat: number, lon: number): [number, number] =>
  [(lon - d.lon) * 111320 * Math.cos((d.lat * Math.PI) / 180), -(lat - d.lat) * 110574];

const shape = ({ p, holes }: Area) => {
  const v = (q: number[][]) => q.map(([x, y]) => new THREE.Vector2(x, y));
  const s = new THREE.Shape(v(p));
  s.holes.push(...(holes ?? []).map((h) => new THREE.Path(v(h))));
  return s;
};
/** Round roofs, turned on a lathe: OSM only stores their outline, height and kind. */
const PROFILE: Record<string, (k: number) => [number, number]> = {
  dome: (k) => [Math.cos((k * Math.PI) / 2), Math.sin((k * Math.PI) / 2)],
  onion: (k) => [k < 0.35 ? 0.85 + 0.2 * Math.sin((k / 0.35) * Math.PI * 0.5) : 1.05 * Math.cos(((k - 0.35) / 0.65) * Math.PI * 0.5) ** 0.8, k],
  cone: (k) => [1 - k, k],
};
const solid = (b: PetaData["buildings"][number]) => {
  const low = b.low ?? 0, top = Math.max(low + 1, b.h);
  if (!b.r || !PROFILE[b.r] || b.holes) return new THREE.ExtrudeGeometry(shape(b), { depth: top - low, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low, 0);
  const xs = b.p.map((q) => q[0]), ys = b.p.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], rad = (x1 - x0 + y1 - y0) / 4;
  const rh = Math.min(b.rh ?? (b.r === "cone" ? rad : rad * 1.1), top - low), wall = top - low - rh;
  const pts = Array.from({ length: 17 }, (_, i) => PROFILE[b.r!](i / 16)).map(([r, y]) => new THREE.Vector2(Math.max(0, r) * rad, low + wall + y * rh));
  const cap = new THREE.LatheGeometry(pts, 40).translate((x0 + x1) / 2, 0, -(y0 + y1) / 2).toNonIndexed();
  if (wall < 0.1) return cap;
  return mergeGeometries([new THREE.ExtrudeGeometry(shape(b), { depth: wall, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low, 0), cap]);
};
const flat = (areas: Area[]) => areas.length ? new THREE.ShapeGeometry(areas.map(shape)).rotateX(-Math.PI / 2) : null;

/** Flat ribbons with mitred corners. `upTo` 0..1 draws only the first part of the line. */
export const ribbon = (line: number[][], width: number, upTo = 1) => {
  let pts = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.05);
  if (upTo < 1) {
    const len = pts.map((p, i) => (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0));
    let left = len.reduce((a, b) => a + b, 0) * Math.max(0, upTo);
    const cut = [pts[0]];
    for (let i = 1; i < pts.length && left > 0; left -= len[i], i++) {
      const k = Math.min(1, left / len[i]);
      cut.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]);
    }
    pts = cut;
  }
  const pos: number[] = [], nor: number[] = [], index: number[] = [];
  const dir = (a: number[], b: number[]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  if (pts.length > 1) pts.forEach((p, i) => {
    const a = dir(pts[Math.max(0, i - 1)], pts[Math.max(1, i)]), b = dir(pts[Math.min(i, pts.length - 2)], pts[Math.min(i + 1, pts.length - 1)]);
    const m = dir([0, 0], [a[0] + b[0], a[1] + b[1]]), w = width / 2 / Math.max(0.5, Math.abs(m[0] * a[0] + m[1] * a[1]));
    pos.push(p[0] - m[1] * w, 0, -(p[1] + m[0] * w), p[0] + m[1] * w, 0, -(p[1] - m[0] * w));
    nor.push(0, 1, 0, 0, 1, 0);
    if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
};

const TINT = ["#e9d6b4", "#d9b48f", "#c3ccd2", "#dfb9a4", "#b9cbc4", "#ece4d2", "#d4b67e", "#a9b8c4"];
/** Draws rows of windows on the walls, in metres, straight from the position. Far away they fade to an even tone, so nothing flickers. */
const windows = (glass: string, cell: [number, number]) => (m: { vertexShader: string; fragmentShader: string }) => {
  m.vertexShader = m.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vN = normal;");
  const c = new THREE.Color(glass);
  m.fragmentShader = m.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vN; float vGlass;")
    .replace("#include <color_fragment>", `#include <color_fragment>
      vGlass = 0.0;
      if (abs(vN.y) < 0.2) {
        vec2 w = vec2(dot(vP.xz, normalize(vec2(-vN.z, vN.x) + 1e-5)), vP.y) / vec2(${cell[0].toFixed(2)}, ${cell[1].toFixed(2)});
        vec2 f = abs(fract(w) - 0.5), a = fwidth(w) + 1e-4;
        vec2 e = smoothstep(vec2(0.36, 0.30) + a, vec2(0.36, 0.30) - a, f);
        float far = smoothstep(0.35, 1.2, max(a.x, a.y));
        vGlass = mix(e.x * e.y, 0.45, far);
        float r = fract(sin(dot(floor(w), vec2(12.99, 78.23))) * 43758.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}) * mix(0.55 + 0.8 * r, 0.95, far), vGlass);
      }`)
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, vGlass);");
};

const PATHS = /footway|path|cycleway|steps|pedestrian/;

/**
 * `rise`: 0..1, buildings grow outwards from the centre. `highlight`: building names (or part of them) in the accent colour.
 * `tingkap`: windows on every wall and varied wall colours (a drawing, not what the real building looks like).
 * `highlight` takes ids too; tingkap="biasa" leaves the highlighted ones plain.
 * `hide`: names or OSM ids to leave out: a landmark you model yourself, or a wrong record. Everything depends on props only.
 */
export const Peta: React.FC<{ data: PetaData; rise?: number; highlight?: (string | number)[]; hide?: (string | number)[]; colors?: Partial<typeof PETA_WARNA>; tingkap?: boolean | "biasa" }> =
  ({ data, rise = 1, highlight = [], hide = [], colors, tingkap = false }) => {
    const c = { ...PETA_WARNA, ...colors }, R = data.radius;
    const key = JSON.stringify([highlight, hide, tingkap]);
    const geo = useMemo(() => {
      const is = (n: string | undefined, list: string[]) => !!n && list.some((q) => n.toLowerCase().includes(q.toLowerCase()));
      const build = (hot: boolean) => {
        const parts = data.buildings.filter((b) => !hide.includes(b.id) && !is(b.n, hide.filter((h) => typeof h === "string")) && (highlight.includes(b.id) || is(b.n, highlight.filter((h) => typeof h === "string"))) === hot).map((b, i) => {
          const g = solid(b);
          g.deleteAttribute("uv");
          const n = g.attributes.position.count, shade = 0.9 + 0.1 * rnd(i + 1);
          const tint = tingkap && !hot ? new THREE.Color(TINT[Math.floor(rnd(i + 7) * TINT.length)]).multiplyScalar(shade).toArray() : [shade, shade, shade];
          g.setAttribute("color", new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, j) => tint[j % 3]), 3));
          g.setAttribute("far", new THREE.Float32BufferAttribute(new Float32Array(n).fill(clamp(Math.hypot(b.p[0][0], b.p[0][1]) / (R * 1.42))), 1));
          return g;
        });
        return parts.length ? mergeGeometries(parts) : null;
      };
      const road = (f: (r: PetaData["roads"][number]) => boolean) => {
        const parts = data.roads.filter(f).map((r) => ribbon(r.p, r.w)).filter((g) => g.index!.count);
        return parts.length ? mergeGeometries(parts) : null;
      };
      return { plain: build(false), hot: build(true), water: flat(data.water), green: flat(data.green), roads: road((r) => !PATHS.test(r.k)), paths: road((r) => PATHS.test(r.k)) };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data, key]);

    // Heights are scaled on the CPU so that shadows follow without a custom shader.
    const grown = useMemo(() => [geo.plain, geo.hot].map((g) => {
      if (!g || rise >= 1) return g;
      const out = g.clone(), y = out.attributes.position, far = g.attributes.far;
      for (let i = 0; i < y.count; i++) y.setY(i, y.getY(i) * Math.max(0.001, easeOut(clamp(rise * 1.6 - far.getX(i) * 0.6))));
      return out;
    }), [geo, rise]);

    const flatLayer = (g: THREE.BufferGeometry | null, color: string, y: number) => g && (
      <mesh geometry={g} position-y={y} receiveShadow><meshStandardMaterial color={color} roughness={0.95} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-y * 10} polygonOffsetUnits={-y * 10} /></mesh>
    );
    return (
      <group>
        <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[R * 2, R * 2]} /><meshStandardMaterial color={c.ground} roughness={1} /></mesh>
        {flatLayer(geo.green, c.green, 0.1)}
        {flatLayer(geo.water, c.water, 0.2)}
        {flatLayer(geo.paths, c.path, 0.3)}
        {flatLayer(geo.roads, c.road, 0.4)}
        {grown.map((g, i) => g && (
          <mesh key={i} geometry={g} castShadow receiveShadow><meshStandardMaterial key={`${tingkap}`} color={i ? c.highlight : c.building} vertexColors roughness={0.8} side={THREE.DoubleSide} {...(tingkap && !(i && tingkap === "biasa") && { onBeforeCompile: windows(i ? "#6f8796" : "#5d7484", i ? [1.6, 4] : [3.2, 3.4]), customProgramCacheKey: () => `tingkap${i}` })} /></mesh>
        ))}
      </group>
    );
  };

/** Sunlight whose shadow map covers `size` metres around `at`: about the map radius for an aerial view, 8 for a person. */
export const Matahari: React.FC<{ at?: [number, number, number]; size: number; from?: [number, number, number]; intensity?: number }> =
  ({ at = [0, 0, 0], size, from = [0.45, 0.75, 0.5], intensity = 2.4 }) => {
    const sun = useMemo(() => {
      const l = new THREE.DirectionalLight();
      l.castShadow = true;
      l.shadow.mapSize.set(4096, 4096);
      return l;
    }, []);
    sun.intensity = intensity;
    sun.target.position.set(...at);
    sun.position.set(at[0] + from[0] * 600, at[1] + from[1] * 600, at[2] + from[2] * 600);
    const c = sun.shadow.camera;
    c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 1500;
    c.updateProjectionMatrix();
    sun.shadow.normalBias = Math.max(0.02, size / 700);
    return <><primitive object={sun} /><primitive object={sun.target} /></>;
  };

/** Required by the licence wherever the map is visible. */
export const PetaKredit: React.FC<{ color?: string }> = ({ color = "rgba(40,30,20,.75)" }) => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 26, fontFamily: FONT, fontSize: 24, fontWeight: 600, color }}>© OpenStreetMap contributors</AbsoluteFill>
);

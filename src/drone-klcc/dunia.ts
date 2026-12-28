// KLCC at dusk, built once from OpenStreetMap. `update(t)` is a pure function of time.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { rnd } from "../lib/film";
import { flat, ribbon, solid, type PetaData } from "../lib/Peta";
import * as G from "./glsl";

type B = PetaData["buildings"][number];
type P2 = number[]; // x east, y north
const TOWERS: P2[] = [[-25, -27], [56, 42]];
export const BRIDGE = new THREE.Vector3(16, 170, -7);

const area = (p: P2[]) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i || p.length) - 1]; return s + a * y - x * b; }, 0)) / 2;
const mid = (p: P2[]): P2 => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const inside = ([x, y]: P2, r: P2[]) => r.reduce((c, [ax, ay], i) => { const [bx, by] = r[(i || r.length) - 1]; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !c : c; }, false);
const box = (p: P2[]) => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];

/** non-indexed position + normal + aB, so that everything merges into one draw call */
const tag = (g: THREE.BufferGeometry, seed: number, top: number, kind: number, base = 0) => {
  const out = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(out.attributes)) if (k !== "position" && k !== "normal") out.deleteAttribute(k);
  const n = out.attributes.position.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([seed, top, kind, base], i * 4);
  out.setAttribute("aB", new THREE.BufferAttribute(a, 4));
  return out;
};

function buildings(d: PetaData) {
  const parts: THREE.BufferGeometry[] = [];
  const isTwin = (b: B) => /Menara Berkembar Petronas|^Tower [12]$/.test(b.n ?? "");
  d.buildings.forEach((b, i) => {
    if (b.id === 137396365) return; // the skybridge is modelled below
    const seed = rnd(i + 1) * 40, [cx, cy] = mid(b.p), a = area(b.p), far118 = Math.hypot(cx + 1215, cy + 1790) < 70, klt = Math.hypot(cx + 877, cy + 552) < 40;
    if (isTwin(b)) {
      if (b.h > 372) return; // the crown is modelled below
      parts.push(tag(solid(b), seed, b.h, 3));
      const main = TOWERS.some(([x, y]) => Math.hypot(cx - x, cy - y) < 4);
      if (!main && b.h < 180) return;
      const from = main ? ({ 240: 30, 295: 240, 325: 295, 355: 325, 370: 355 } as Record<number, number>)[b.h] ?? 30 : 12;
      const r = Math.sqrt(a / Math.PI), k = (r + 0.85) / r, ring = b.p.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
      for (let y = Math.ceil(from / 4.06) * 4.06 + 1.1; y < b.h; y += 4.06) parts.push(tag(solid({ id: 0, p: ring, low: y, h: y + 1.02 }).scale(1, 1, 1), seed, b.h, 5));
      return;
    }
    let kind = b.h > 60 ? (rnd(i + 51) < 0.55 ? 1 : 2) : b.h > 22 ? (rnd(i + 51) < 0.35 ? 1 : 2) : a > 1500 ? 2 : 0;
    if (/Suria KLCC/.test(b.n ?? "")) kind = b.h > 100 ? 5 : 8;
    if (/Menara|Exchange|Petronas|Four Seasons|Wisma/.test(b.n ?? "") && b.h > 40) kind = 1;
    if (far118) kind = 4;
    if (klt) kind = 6;
    parts.push(tag(solid(b), seed, b.h, kind));
    if (b.h > 24 && a > 350 && kind < 3 && inside([cx, cy], b.p)) for (let k = 0; k < 3; k++) {
      const s = Math.sqrt(a), w = s * (0.12 + 0.16 * rnd(i * 3 + k)), h = 2.5 + 4 * rnd(i * 5 + k);
      parts.push(tag(new THREE.BoxGeometry(w, h, w * 0.8).translate(cx + (rnd(i + k * 9) - 0.5) * s * 0.4, b.h + h / 2, -cy + (rnd(i + k * 7 + 3) - 0.5) * s * 0.4), seed, b.h + h, 7));
    }
  });
  // crowns: stepped tiers, the ball and the mast (451.9 m)
  for (const [x, y] of TOWERS) {
    const tier = (r: number, y0: number, y1: number, lobes = 16) => {
      const s = Array.from({ length: 96 }, (_, i) => { const t = (i / 96) * Math.PI * 2, q = r * (1 + 0.07 * Math.cos(t * lobes)); return [x + q * Math.cos(t), y + q * Math.sin(t)]; });
      parts.push(tag(solid({ id: 0, p: s, low: y0, h: y1 }), 3, y1, 3));
      const o = s.map(([a, b]) => [x + (a - x) * 1.09, y + (b - y) * 1.09]);
      for (let h = y0 + 1; h < y1; h += 2.6) parts.push(tag(solid({ id: 0, p: o, low: h, h: h + 0.7 }), 3, y1, 5));
    };
    tier(10, 370, 377); tier(8, 377, 384); tier(6.2, 384, 391); tier(4.6, 391, 398, 8); tier(3.2, 398, 405, 8); tier(2, 405, 411, 8);
    const mast = [[1.5, 411], [1.1, 416], [1.0, 417], [2.0, 418], [2.6, 420], [2.0, 422], [0.9, 423.2], [0.75, 424], [0.55, 436], [0.3, 451], [0, 451.9]].map(([r, h]) => new THREE.Vector2(r, h));
    parts.push(tag(new THREE.LatheGeometry(mast, 20).translate(x, 0, -y), 3, 452, 5));
  }
  const bridge = (len: number, y0: number, h: number, w: number, kind: number) => parts.push(tag(new THREE.BoxGeometry(len, h, w).rotateY(Math.atan2(TOWERS[1][1] - TOWERS[0][1], TOWERS[1][0] - TOWERS[0][0])).translate(BRIDGE.x, y0 + h / 2, BRIDGE.z), 9, y0 + h, kind));
  bridge(60, 170, 9.5, 5.2, 9); bridge(60, 179.5, 0.5, 6, 5); bridge(60, 169.4, 0.6, 6, 5);
  // skybridge legs: from the towers up to the middle of the bridge
  const along = new THREE.Vector3(TOWERS[1][0] - TOWERS[0][0], 0, -(TOWERS[1][1] - TOWERS[0][1])).normalize();
  for (const s of [-1, 1]) for (const o of [-1.6, 1.6]) {
    const a = BRIDGE.clone().addScaledVector(along, s * 1.5), b = BRIDGE.clone().addScaledVector(along, s * 25).setY(121), side = new THREE.Vector3(-along.z, 0, along.x).multiplyScalar(o);
    const g = new THREE.CylinderGeometry(0.55, 0.55, a.distanceTo(b), 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()));
    const c = a.add(b).multiplyScalar(0.5).add(side);
    parts.push(tag(g.translate(c.x, c.y, c.z), 5, 60, 5));
  }
  // masts that OpenStreetMap leaves out: KL Tower 421 m, Merdeka 118 678.9 m
  parts.push(tag(new THREE.CylinderGeometry(0.4, 2.4, 61, 10).translate(-877, 390, 552), 5, 421, 6));
  parts.push(tag(new THREE.CylinderGeometry(0.3, 2.4, 45, 10).translate(-1202, 656, 1768), 5, 679, 4));
  // invented suburbs past the edge of the map, only ever seen in the haze
  for (let i = 0; i < 5200; i++) {
    const r = 2500 + 5200 * rnd(i * 2 + 9) ** 1.2, t = rnd(i * 2 + 10) * Math.PI * 2, x = Math.cos(t) * r * 1.15, z = Math.sin(t) * r * 1.15;
    if (Math.max(Math.abs(x), Math.abs(z)) < 2560) continue;
    const c = rnd(Math.floor(x / 420) * 13 + Math.floor(z / 420) * 7), tall = rnd(i + 77) < c * 0.35, h = tall ? 45 + 110 * rnd(i + 5) : 8 + 14 * rnd(i + 6), w = tall ? 22 : 18 + 40 * rnd(i + 8);
    parts.push(tag(new THREE.BoxGeometry(w, h, 16 + 14 * rnd(i + 3)).rotateY(rnd(i) * 3).translate(x, h / 2, z), rnd(i + 4) * 40, h, tall ? 2 : 0));
  }
  return mergeGeometries(parts)!;
}

/** roads with distance along, side and width for the street lights in the shader */
function roads(d: PetaData, f: (k: string) => boolean) {
  const parts = d.roads.filter((r) => f(r.k)).map((r) => {
    const g = ribbon(r.p, r.w), p = g.attributes.position, n = p.count, a = new Float32Array(n * 3);
    let s = 0;
    for (let i = 0; i < n; i += 2) {
      const at = (k: number) => [(p.getX(k) + p.getX(k + 1)) / 2, (p.getZ(k) + p.getZ(k + 1)) / 2];
      if (i) { const [x, z] = at(i), [u, v] = at(i - 2); s += Math.hypot(x - u, z - v); }
      a.set([s, -1, r.w, s, 1, r.w], i * 3);
    }
    g.setAttribute("aR", new THREE.BufferAttribute(a, 3));
    return g;
  }).filter((g) => g.index!.count);
  return mergeGeometries(parts)!;
}

/** walks along a line and calls back every `step` metres */
const walk = (p: P2[], step: number, cb: (x: number, y: number, dx: number, dy: number) => void, start = step / 2) => {
  let left = start;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, l = Math.hypot(dx, dy);
    while (left < l) { cb(ax + (dx * left) / l, ay + (dy * left) / l, dx / l, dy / l); left += step; }
    left -= l;
  }
};

const LAKE_TREE_GAP = [[215, 160], [178, 130]]; // the drone's way across the bank, x and z
function trees(d: PetaData, lake: P2[]) {
  // one tree: a trunk and leaf cards facing outwards on a crown
  const card: number[] = [], nor: number[] = [], uv: number[] = [];
  for (let i = 0; i < 64; i++) {
    const y = 1 - (2 * (i + 0.5)) / 64, t = i * 2.39996, r = Math.sqrt(1 - y * y), rad = 0.24 + 0.1 * rnd(i + 200);
    const n = new THREE.Vector3(r * Math.cos(t), y, r * Math.sin(t)), c = n.clone().multiply(new THREE.Vector3(rad, rad * 0.95, rad)).add(new THREE.Vector3(0, 0.66, 0));
    const f = n.clone().add(new THREE.Vector3(rnd(i) - 0.5, rnd(i + 40) - 0.5, rnd(i + 80) - 0.5).multiplyScalar(1.3)).normalize();
    const a = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0.1, 1, 0.2)).normalize(), b = new THREE.Vector3().crossVectors(f, a), s = 0.17 + 0.07 * rnd(i + 9);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const q = c.clone().addScaledVector(a, (u * 2 - 1) * s).addScaledVector(b, (v * 2 - 1) * s);
      card.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(u, v);
    }
  }
  const trunk = new THREE.CylinderGeometry(0.014, 0.026, 0.6, 6).translate(0, 0.3, 0).toNonIndexed(), k = trunk.attributes.position.count;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...card, ...trunk.attributes.position.array], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([...nor, ...trunk.attributes.normal.array], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([...uv, ...new Array(k * 2).fill(-1)], 2));
  const near = (p: { p: P2[] }, m: number) => { const b = box(p.p); return b[0] < 750 + m && b[1] > -650 - m && b[2] < 650 + m && b[3] > -750 - m; };
  const bl = d.buildings.filter((b) => near(b, 0)).map((b) => ({ p: b.p, b: box(b.p) })), wt = d.water.filter((b) => near(b, 0)).map((b) => ({ p: b.p, b: box(b.p) }));
  const rd = d.roads.filter((r) => near(r, 0)).flatMap((r) => r.p.slice(1).map((q, i) => [...r.p[i], ...q, r.w / 2 + 1.2]));
  const seg = (x: number, y: number, [ax, ay, bx, by]: number[]) => { const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); return Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)); };
  const hit = (x: number, y: number, l: { p: P2[]; b: number[] }[]) => l.some(({ p, b }) => x > b[0] - 3 && x < b[1] + 3 && y > b[2] - 3 && y < b[3] + 3 && inside([x, y], p));
  const T: number[] = [], C: number[] = [];
  const put = (x: number, y: number, s: number, i: number) => { T.push(x, 0, -y, s); C.push(rnd(i + 0.3), 0.85 + 0.5 * rnd(i + 0.7), 0); };
  let i = 0;
  for (const gr of d.green) {
    if (!near(gr, 0)) continue;
    const b = box(gr.p), park = inside([280, -300], gr.p), step = park ? 8.2 : 11;
    for (let x = Math.max(b[0], -650); x < Math.min(b[1], 750); x += step) for (let y = Math.max(b[2], -750); y < Math.min(b[3], 650); y += step) {
      i++;
      const q = x + (rnd(i) - 0.5) * step * 0.9, w = y + (rnd(i + 0.5) - 0.5) * step * 0.9;
      if (rnd(i + 0.2) < (park ? 0.2 : 0.35) || !inside([q, w], gr.p) || hit(q, w, bl) || hit(q, w, wt) || rd.some((s) => Math.abs(s[0] - q) < 200 && seg(q, w, s) < s[4])) continue;
      const way = seg(q, w, [LAKE_TREE_GAP[0][0], -LAKE_TREE_GAP[0][1], LAKE_TREE_GAP[1][0], -LAKE_TREE_GAP[1][1]]);
      if (way < 13) continue;
      const bank = lake.reduce((m, p, k) => Math.min(m, seg(q, w, [...lake[(k || lake.length) - 1], ...p])), 99);
      put(q, w, bank < 12 ? 7 + 5 * rnd(i + 0.9) : 10 + 9 * rnd(i + 0.9), i);
    }
  }
  // street trees
  d.roads.filter((r) => near(r, 0) && /primary|secondary|tertiary|residential|trunk/.test(r.k)).forEach((r, k) => walk(r.p, 16, (x, y, dx, dy) => {
    i++; const o = (r.w / 2 + 3.5) * (rnd(i) < 0.5 ? 1 : -1), q = x - dy * o, w = y + dx * o;
    if (rnd(i + 0.4) < 0.45 || hit(q, w, bl) || rd.some((s) => Math.abs(s[0] - q) < 200 && seg(q, w, s) < s[4] - 0.6)) return;
    put(q, w, 7 + 5 * rnd(i + k), i);
  }));
  g.setAttribute("aT", new THREE.InstancedBufferAttribute(new Float32Array(T), 4));
  g.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(C), 3));
  g.instanceCount = C.length / 3;
  return g;
}

const JETS = Array.from({ length: 17 }, (_, i) => [115 + i * 3.4, -(127 - i * 1.45), i] as const);
const PER_JET = 520;

export function dunia(d: PetaData) {
  const group = new THREE.Group(), clock = { value: 0 }, px = { value: 1000 };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, order: number, C: typeof THREE.Mesh = THREE.Mesh) => { const o = new C(g, m); o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };
  const mat = (vertexShader: string, fragmentShader: string, o: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, ...o, uniforms: { uT: clock, uH: px, ...o.uniforms } });

  add(new THREE.SphereGeometry(1, 48, 32), mat(G.SKY_V, G.SKY_F, { side: THREE.BackSide, depthTest: false, depthWrite: false }), -100);
  // the flat layers are painted in order without depth, then one plane writes the depth of the ground
  const layer = (g: THREE.BufferGeometry | null, kind: number, order: number) => {
    if (!g) return null;
    if (!g.attributes.aR) g.setAttribute("aR", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return add(g, mat(G.FLAT_V, G.FLAT_F, { side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { uKind: { value: kind } } }), order);
  };
  const lakeArea = d.water.find((w) => inside([150, -120], w.p))!;
  layer(new THREE.CircleGeometry(15000, 64).rotateX(-Math.PI / 2), 0, -90);
  layer(flat(d.green), 1, -89);
  layer(flat(d.water.filter((w) => w !== lakeArea)), 4, -88);
  const still = layer(flat([lakeArea]), 4, -88)!;
  const PATH = /footway|path|cycleway|steps|pedestrian/;
  layer(roads(d, (k) => PATH.test(k)), 3, -86);
  layer(roads(d, (k) => !PATH.test(k) && k !== "rail"), 2, -85);
  add(new THREE.CircleGeometry(15000, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false }), -80);

  const lake = new Reflector(flat([lakeArea])!.rotateX(Math.PI / 2), {
    textureWidth: 720, textureHeight: 1280, multisample: 0, clipBias: 0,
    shader: { name: "tasik", uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 } }, vertexShader: G.LAKE_V, fragmentShader: G.LAKE_F },
  });
  lake.rotation.x = -Math.PI / 2; lake.position.y = 0.03; lake.renderOrder = -70; lake.frustumCulled = false;
  (lake.material as THREE.ShaderMaterial).depthTest = false;
  group.add(lake);

  add(buildings(d), mat(G.CITY_V, G.CITY_F, { side: THREE.DoubleSide }), 0);
  add(trees(d, lakeArea.p), mat(G.TREE_V, G.TREE_F, { side: THREE.DoubleSide }), 1);

  // points of light: rgb, size in metres; dir = where a car lamp shines
  const pos: number[] = [], col: number[] = [], dir: number[] = [];
  const dot = (x: number, y: number, z: number, c: number[], s: number, f = [0, 0, 0]) => { pos.push(x, y, z); col.push(...c, s); dir.push(...f); };
  d.roads.forEach((r, k) => {
    const big = /motorway|trunk|primary|secondary/.test(r.k), mini = /tertiary|residential|unclassified/.test(r.k), inPark = PATH.test(r.k) && r.p.some(([x, y]) => x > 60 && x < 700 && y < -70 && y > -470);
    if (big || mini) walk(r.p, big ? 34 : 42, (x, y, dx, dy) => { const o = (r.w / 2 + 0.8) * (rnd(x + k) < 0.5 ? 1 : -1); dot(x - dy * o, big ? 10 : 7, -(y + dx * o), rnd(k + 3) < 0.35 ? [2.2, 2.1, 1.9] : [2.8, 1.45, 0.5], big ? 1.5 : 1.1); });
    else if (inPark) walk(r.p, 19, (x, y, dx, dy) => dot(x - dy * 1.6, 3.6, -(y + dx * 1.6), [2.4, 1.5, 0.75], 0.55));
  });
  walk([...lakeArea.p, lakeArea.p[0]], 6.5, (x, y) => dot(x, 0.7, -y, [2.6, 1.35, 0.5], 0.34));
  const beacons: number[] = [];
  d.buildings.forEach((b, i) => { if (b.h > 120 && !b.low && (b.h > 450 || (rnd(i + 11) < 0.7 && !/Berkembar|^Tower/.test(b.n ?? "")))) { const [x, y] = mid(b.p); beacons.push(pos.length / 3); dot(x, b.h + 1, -y, [3.2, 0.12, 0.06], 1.5); } });
  // traffic keeps left; big roads are one-way lines in OpenStreetMap
  const cars: { p: P2[]; at: number[]; len: number; s: number; v: number; o: number; i: number }[] = [];
  d.roads.forEach((r, k) => {
    if (!/motorway|trunk|primary|secondary|tertiary/.test(r.k)) return;
    const at = [0]; for (let i = 1; i < r.p.length; i++) at.push(at[i - 1] + Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]));
    const len = at.at(-1)!, n = Math.round((len / 24) * (0.5 + rnd(k)));
    for (let q = 0; q < n; q++) { const h = rnd(k * 31 + q), lanes = Math.max(1, Math.floor(r.w / 3.5)); cars.push({ p: r.p, at, len, s: h * len, v: 9 + 8 * rnd(k + q * 3), o: (Math.floor(rnd(q + k * 7) * lanes) - (lanes - 1) / 2) * 3.3, i: pos.length / 3 }); dot(0, 0, 0, [2.6, 2.4, 2.0], 0.75, [1, 0, 0]); dot(0, 0, 0, [2.6, 0.14, 0.05], 0.75, [1, 0, 0]); }
  });
  const jet0 = pos.length / 3;
  for (let i = 0; i < JETS.length * PER_JET; i++) dot(0, 0, 0, [0.085, 0.10, 0.12], 0.26);
  const lights = new THREE.BufferGeometry();
  const aPos = new THREE.Float32BufferAttribute(pos, 3), aCol = new THREE.Float32BufferAttribute(col, 4), aDir = new THREE.Float32BufferAttribute(dir, 3);
  lights.setAttribute("position", aPos); lights.setAttribute("aS", aCol); lights.setAttribute("aD", aDir);
  add(lights, mat(G.DOT_V, G.DOT_F, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), 5, THREE.Points as unknown as typeof THREE.Mesh);

  return {
    group,
    /** `mirror`: the lake reflects the real scene (costs a second render) */
    update(t: number, mirror: boolean, pixels: number) {
      clock.value = t; px.value = pixels;
      lake.visible = mirror; still.visible = !mirror;
      (lake.material as THREE.ShaderMaterial).uniforms.uT.value = t;
      for (const c of cars) {
        const s = (c.s + c.v * t) % c.len; let k = 1;
        while (k < c.at.length - 1 && c.at[k] < s) k++;
        const [ax, ay] = c.p[k - 1], [bx, by] = c.p[k], l = c.at[k] - c.at[k - 1] || 1, u = (s - c.at[k - 1]) / l, dx = (bx - ax) / l, dy = (by - ay) / l;
        const x = ax + (bx - ax) * u - dy * c.o, y = ay + (by - ay) * u + dx * c.o;
        aPos.setXYZ(c.i, x + dx * 2, 0.8, -(y + dy * 2)); aPos.setXYZ(c.i + 1, x - dx * 2, 0.9, -(y - dy * 2));
        aDir.setXYZ(c.i, dx, 0.35, -dy); aDir.setXYZ(c.i + 1, -dx, 0.35, dy);
      }
      beacons.forEach((i, k) => aCol.setW(i, 1.5 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 2.6 + rnd(k) * 1.2)) ** 2)));
      JETS.forEach(([x, y, j], q) => {
        const h = 6 + 7 * (0.5 + 0.5 * Math.sin(t * 1.5 - Math.abs(q - 8) * 0.45)), v = Math.sqrt(2 * 9.8 * h), life = (2 * v) / 9.8;
        for (let i = 0; i < PER_JET; i++) {
          const n = jet0 + j * PER_JET + i, a = ((t + rnd(n) * life) % life), e = a / life, s = 0.10 + 1.1 * e * e, r = s * (rnd(n + 0.5) - 0.5), w = s * (rnd(n + 0.6) - 0.5), f = 1 - 0.16 * rnd(n + 0.8);
          aPos.setXYZ(n, x + r * 2, Math.max(0.05, (v * a - 4.9 * a * a) * f), -y + w * 2);
        }
      });
      aPos.needsUpdate = aCol.needsUpdate = aDir.needsUpdate = true;
    },
  };
}

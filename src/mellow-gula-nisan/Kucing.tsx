// Cartoon cat on two legs, all code. Feet on y=0, faces +z, about 1.15 m tall. Every pose is a function of its props.
import { useMemo } from "react";
import * as THREE from "three";
import { clamp, rnd } from "../lib/film";

export type V3 = [number, number, number];
type Coat = { base: string; stripe: string; pale: string; iris: string };
export const MELLOW: Coat = { base: "#f0a04b", stripe: "#c9692a", pale: "#fff0da", iris: "#4fae5a" };
export const MAK: Coat = { base: "#b9b4b8", stripe: "#7d7784", pale: "#f7f2ef", iris: "#d79a2b" };
const WOLF: Coat = { base: "#6d7480", stripe: "#3c414c", pale: "#b7bcc6", iris: "#ffd21f" };

const cache = new Map<string, THREE.CanvasTexture>();
/** Fur: thousands of short strokes over a base colour, plus tabby stripes. `half` paints the cat's right side as wolf. */
const fur = (kind: "head" | "body" | "limb", c: Coat, half: boolean) => {
  const key = kind + c.base + half;
  const old = cache.get(key);
  if (old) return old;
  const W = 1024, H = 512, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  // sphere: u=.25 is +z, wolf side x<0 is u<.25 or u>.75. lathe: u=0 is +z, x<0 is u>.5
  const side = (x: number) => half && (kind === "head" ? x / W < 0.25 || x / W > 0.75 : kind === "body" ? x / W > 0.5 : false);
  for (let x = 0; x < W; x++) { g.fillStyle = side(x) ? WOLF.base : c.base; g.fillRect(x, 0, 1, H); }
  const bar = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = side(x) ? WOLF.stripe : c.stripe;
    g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill();
  };
  if (kind === "head") {
    for (const d of [-46, 0, 46]) bar(W * 0.25 + d, 105 - Math.abs(d) * 0.3, 10, 52 - Math.abs(d) * 0.4);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bar(W * 0.25 + s * (205 + i * 8), 235 + i * 42, 48, 9);
    for (let i = 0; i < 5; i++) bar(W * 0.75, 100 + i * 60, 170, 13);
  } else if (kind === "body") {
    for (let i = 0; i < 6; i++) { bar(W * 0.3, 80 + i * 68, 95, 13); bar(W * 0.7, 80 + i * 68, 95, 13); }
  } else for (let i = 0; i < 4; i++) bar(W / 2, 90 + i * 90, W, 17);
  for (let i = 0; i < 15000; i++) {
    const x = rnd(i) * W, y = rnd(i + 0.37) * H, l = 7 + rnd(i + 0.71) * 12, k = rnd(i + 0.13);
    g.strokeStyle = k > 0.5 ? `rgba(255,246,228,${0.05 + k * 0.12})` : `rgba(60,25,10,${0.04 + k * 0.16})`;
    g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i + 0.9) - 0.5) * 7, y + l); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
};

const mats = new Map<string, THREE.Material>();
const furMat = (kind: "head" | "body" | "limb", c: Coat, half = false) => {
  const key = "f" + kind + c.base + half;
  if (!mats.has(key)) {
    const map = fur(kind, c, half);
    mats.set(key, new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: 0.92, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ffe2bd") }));
  }
  return mats.get(key)!;
};
export const mat = (color: string, rough = 0.7, emissive = 0) => {
  const key = color + rough + emissive;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, emissive: color, emissiveIntensity: emissive }));
  return mats.get(key)!;
};

const ball = new THREE.SphereGeometry(1, 40, 28);
const cone = new THREE.ConeGeometry(1, 1, 20);
const tuft = new THREE.ConeGeometry(1, 1, 5);
const hex = new THREE.CylinderGeometry(1, 0.8, 0.35, 6);
const limb = new THREE.CapsuleGeometry(1, 3.2, 8, 20);
const stick = new THREE.CylinderGeometry(1, 0.35, 1, 5);
const smile = new THREE.TorusGeometry(1, 0.16, 8, 20, Math.PI);
const ring = new THREE.TorusGeometry(1, 0.13, 10, 40);
const torso = new THREE.LatheGeometry(
  new THREE.SplineCurve([[0.001, 0.13], [0.13, 0.15], [0.205, 0.25], [0.2, 0.38], [0.155, 0.52], [0.11, 0.62], [0.001, 0.68]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40), 48);

export const M: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: V3; s?: V3 | number; r?: V3; shadow?: boolean }> = ({ g, m, p = [0, 0, 0], s = 1, r = [0, 0, 0], shadow = true }) => (
  <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={shadow} receiveShadow />
);

/** Green lizard scales, always at the same places; they pop in one after another as `k` goes 0..1. */
const Scales: React.FC<{ k: number; n: number; seed: number; at: (a: number, b: number) => { p: THREE.Vector3; n: THREE.Vector3 }; size: number }> = ({ k, n, seed, at, size }) => {
  const list = useMemo(() => Array.from({ length: n }, (_, i) => {
    const { p, n: up } = at(rnd(seed + i), rnd(seed + i + 0.5));
    return { p, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up.normalize()), s: size * (0.7 + 0.6 * rnd(seed + i + 0.2)), c: ["#5fae4a", "#7cc65a", "#3f8f56"][i % 3] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [n, seed]);
  return <>{list.map((d, i) => {
    const v = clamp(k * n * 1.2 - i);
    return v > 0 && <mesh key={i} geometry={hex} material={mat(d.c, 0.28)} position={d.p} quaternion={d.q} scale={d.s * v} />;
  })}</>;
};

export type CatProps = {
  coat: Coat; t: number; mak?: boolean;
  open?: number; blink?: number; wide?: number; brow?: number; // brow: + worried, - angry
  head?: V3; armL?: V3; armR?: V3; walk?: number; sit?: boolean; lean?: number;
  scales?: number; wolf?: number; tongue?: number; bundle?: boolean;
};

export const Kucing: React.FC<CatProps & { position?: V3; ry?: number; size?: number }> = ({
  coat, t, mak, open = 0, blink, wide = 0, brow = 0, head = [0, 0, 0], armL = [0, 0, 0.25], armR = [0, 0, -0.25], walk, sit, lean = 0,
  scales = 0, wolf = 0, tongue = 0, bundle, position = [0, 0, 0], ry = 0, size = 1,
}) => {
  const half = wolf > 0.5, w = clamp(wolf);
  const c = (t + (mak ? 1.3 : 0)) % 2.9;
  const shut = blink ?? Math.max(0, 1 - Math.abs(c - 2.4) / 0.09);
  const breathe = Math.sin(t * 2.6) * 0.008;
  const ph = walk ?? 0, step = walk === undefined ? 0 : 0.62;
  const legA = sit ? -1.45 : Math.sin(ph) * step, legB = sit ? -1.45 : -Math.sin(ph) * step;
  const bob = walk === undefined ? 0 : Math.abs(Math.cos(ph)) * 0.028;
  const swing = walk === undefined ? 0 : Math.sin(ph) * 0.5;
  const tail = useMemo(() => {
    const pts = Array.from({ length: 7 }, (_, i) => new THREE.Vector3(Math.sin(t * 2.2 - i * 0.6) * 0.035 * i, 0.22 + 0.075 * i * (sit ? 0.45 : 1), -0.17 - 0.065 * i + 0.006 * i * i));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, half ? 0.055 : 0.036, 12);
  }, [t, half, sit]);
  const tailTip: V3 = [Math.sin(t * 2.2 - 3.6) * 0.21, 0.22 + 0.45 * (sit ? 0.45 : 1), -0.344];
  const wolfLimb = half ? furMat("limb", WOLF) : furMat("limb", coat);
  const skin = furMat("limb", coat);
  const pale = mat(coat.pale, 0.95), wpale = half ? mat(WOLF.pale, 0.95) : pale;
  const ear = (s: 1 | -1) => {
    const lup = half && s < 0, h = lup ? 0.25 * (0.7 + 0.3 * w) : 0.17;
    return (
      <group position={[s * 0.17, 0.2, 0]} rotation={[0, 0, -s * (lup ? 0.28 : 0.42) + Math.sin(t * 5 + s) * 0.015]}>
        <M g={cone} m={lup ? wolfLimb : skin} p={[0, h / 2, 0]} s={[0.09, h, 0.05]} />
        <M g={cone} m={mat(lup ? "#8d6a72" : "#f3a7a0", 0.8)} p={[0, h / 2 - 0.012, 0.022]} s={[0.058, h * 0.76, 0.04]} />
      </group>
    );
  };
  const eye = (s: 1 | -1) => {
    const lup = half && s < 0, big = 1 + wide * 0.22, lid = Math.max(0.07, 1 - shut);
    return (
      <group position={[s * 0.112, 0.022, 0.213]} rotation={[-0.05, s * 0.36, 0]} scale={[big, big * lid, 1]}>
        <M g={ball} m={mat("#2b1a16", 0.5)} s={[0.075, 0.084, 0.03]} shadow={false} />
        <M g={ball} m={mat("#fffdf6", 0.25)} p={[0, 0, 0.006]} s={[0.069, 0.077, 0.032]} shadow={false} />
        <M g={ball} m={mat(lup ? WOLF.iris : coat.iris, 0.2, lup ? 0.7 : 0.15)} p={[-s * 0.008, -0.002, 0.014]} s={wide > 0.4 ? [0.043, 0.048, 0.03] : [0.056, 0.064, 0.03]} shadow={false} />
        <M g={ball} m={mat("#120b0c", 0.1)} p={[-s * 0.01, -0.002, 0.022]} s={lup ? [0.013, 0.043, 0.026] : wide > 0.4 ? [0.021, 0.026, 0.026] : [0.036, 0.048, 0.027]} shadow={false} />
        <M g={ball} m={mat("#ffffff", 0.1, 1)} p={[0.02, 0.027, 0.043]} s={[0.014, 0.016, 0.008]} shadow={false} />
        <M g={ball} m={mat("#ffffff", 0.1, 0.8)} p={[-0.018, -0.022, 0.043]} s={0.007} shadow={false} />
      </group>
    );
  };
  const arm = (s: 1 | -1, r: V3, sw: number) => {
    const lup = half && s < 0, m = lup ? wolfLimb : skin;
    return (
      <group position={[s * 0.135, 0.54, 0.01]} rotation={[r[0] + sw, r[1], r[2]]}>
        <M g={limb} m={m} p={[0, -0.12, 0]} s={[0.047, 0.047, 0.047]} />
        <M g={ball} m={lup ? wpale : pale} p={[0, -0.255, 0.004]} s={[0.058, 0.054, 0.058]} />
        {lup && [-1, 0, 1].map((i) => <M key={i} g={cone} m={mat("#2a2a30", 0.3)} p={[i * 0.028, -0.32, 0.018]} r={[Math.PI, 0, 0]} s={[0.01, 0.06, 0.01]} />)}
        {lup && [0, 1, 2, 3].map((i) => <M key={"t" + i} g={tuft} m={m} p={[-0.045, -0.05 - i * 0.045, 0]} r={[0, 0, 2.3]} s={[0.018, 0.07, 0.018]} />)}
        {!lup && <Scales k={scales} n={9} seed={s * 40 + 90} size={0.017} at={(a, b) => { const q = a * 6.3, n = new THREE.Vector3(Math.sin(q), 0, Math.cos(q)); return { p: n.clone().multiplyScalar(0.046).setY(-0.03 - b * 0.18), n }; }} />}
      </group>
    );
  };
  const leg = (s: 1 | -1, r: number) => (
    <group position={[s * 0.095, 0.2, sit ? 0.06 : 0]} rotation={[r, sit ? s * 0.25 : 0, 0]}>
      <M g={limb} m={half && s < 0 ? wolfLimb : skin} p={[0, -0.075, 0]} s={[0.062, 0.042, 0.062]} />
      <M g={ball} m={half && s < 0 ? wpale : pale} p={[0, -0.158, 0.036]} s={[0.066, 0.042, 0.095]} />
    </group>
  );
  return (
    <group position={position} rotation-y={ry} scale={size}>
      <group position-y={bob} rotation={[lean, 0, walk === undefined ? 0 : Math.sin(ph) * 0.05]}>
        <mesh geometry={torso} material={furMat("body", coat, half)} castShadow receiveShadow scale={[1 + breathe, 1, 1 + breathe]} />
        <M g={ball} m={pale} p={[0, 0.36, 0.093]} s={[0.125, 0.185, 0.115]} />
        <Scales k={scales} n={20} seed={7} size={0.02} at={(a, b) => { const q = a * 3.4 - 1.7, y = 0.24 + b * 0.27, r = y > 0.42 ? 0.165 : 0.208; const n = new THREE.Vector3(Math.sin(q), 0.1, Math.cos(q)); return { p: new THREE.Vector3(Math.sin(q) * r, y, Math.cos(q) * r), n }; }} />
        <mesh geometry={tail} material={half ? wolfLimb : skin} castShadow />
        <M g={ball} m={half ? wpale : mat(coat.stripe, 0.9)} p={tailTip} s={half ? [0.07, 0.09, 0.07] : 0.038} />
        {leg(1, legA)}{leg(-1, legB)}
        {arm(1, armL, -swing)}{arm(-1, armR, swing)}
        {!mak && <><M g={ring} m={mat("#2f6fd0", 0.5)} p={[0, 0.605, 0.01]} r={[Math.PI / 2, 0, 0]} s={[0.118, 0.118, 0.16]} /><M g={ball} m={mat("#ffcf3a", 0.25, 0.1)} p={[0, 0.575, 0.142]} s={0.034} /></>}
        {mak && <>
          {/* batik apron with a frill */}
          <M g={ball} m={mat("#c23b5e", 0.85)} p={[0, 0.34, 0.1]} s={[0.15, 0.19, 0.122]} />
          {Array.from({ length: 9 }, (_, i) => { const x = (i % 3 - 1) * 0.07, y = 0.25 + Math.floor(i / 3) * 0.085; return <M key={i} g={ball} m={mat(i % 2 ? "#ffd166" : "#fff3e0", 0.8)} p={[x, y, 0.1 + 0.122 * Math.sqrt(Math.max(0, 1 - (x / 0.15) ** 2 - ((y - 0.34) / 0.19) ** 2))]} s={[0.018, 0.018, 0.006]} shadow={false} />; })}
          <M g={ring} m={mat("#8f2645", 0.8)} p={[0, 0.42, 0]} r={[Math.PI / 2, 0, 0]} s={[0.19, 0.19, 0.1]} />
        </>}
        {bundle && <group position={[-0.17, 0.62, -0.05]} rotation={[0.55, 0, -0.1]}>
          <M g={stick} m={mat("#7a4a25", 0.9)} p={[0, 0.05, -0.1]} r={[Math.PI / 2, 0, 0]} s={[0.013, 0.62, 0.013]} />
          <M g={ball} m={mat("#d43d3d", 0.85)} p={[0, 0.0, -0.4]} s={[0.1, 0.095, 0.1]} />
          <M g={tuft} m={mat("#d43d3d", 0.85)} p={[0, 0.09, -0.4]} r={[Math.PI, 0, 0]} s={[0.05, 0.08, 0.05]} />
        </group>}

        <group position={[0, 0.83, 0.02]} rotation={head}>
          <M g={ball} m={furMat("head", coat, half)} s={[0.29, 0.245, 0.25]} />
          {ear(1)}{ear(-1)}{eye(1)}{eye(-1)}
          {[1, -1].map((s) => <M key={s} g={ball} m={mat(half && s < 0 ? WOLF.stripe : coat.stripe, 0.9)} p={[s * 0.115, 0.135 + wide * 0.018, 0.208]} r={[0, s * 0.4, s * (-brow * 0.45 + 0.08)]} s={[0.045, 0.011, 0.014]} shadow={false} />)}
          {/* muzzle: the wolf side is longer */}
          <M g={ball} m={mat("#6b1f28", 0.7)} p={[0, -0.112 - open * 0.03, 0.222]} s={[0.03 + open * 0.022, 0.004 + open * 0.05, 0.03]} shadow={false} />
          {open > 0.15 && <M g={ball} m={mat("#ef7f86", 0.5)} p={[0, -0.138 - open * 0.03, 0.234]} s={[0.026, 0.02 * open + 0.005, 0.022]} shadow={false} />}
          <M g={ball} m={pale} p={[0.046, -0.076, 0.226]} s={[0.065, 0.05, 0.052]} />
          <M g={ball} m={wpale} p={[-0.046, -0.076, half ? 0.255 : 0.226]} s={half ? [0.065, 0.052, 0.085] : [0.065, 0.05, 0.052]} />
          <M g={ball} m={mat(half ? "#2a2024" : "#ea7f83", 0.35)} p={[0, -0.04, half ? 0.318 : 0.272]} s={half ? [0.036, 0.026, 0.026] : [0.027, 0.019, 0.017]} />
          {half && [[-0.07, 0.31], [-0.022, 0.325]].map(([x, z]) => <M key={x} g={cone} m={mat("#fffef5", 0.2, 0.1)} p={[x, -0.128, z]} r={[Math.PI, 0, 0]} s={[0.013, 0.055, 0.013]} />)}
          {half && Array.from({ length: 9 }, (_, i) => { const q = -0.75 + i * 0.2; return <M key={i} g={tuft} m={wolfLimb} p={[-0.275 * Math.cos(q), 0.225 * Math.sin(q) - 0.02, 0.0]} r={[0, 0, Math.PI / 2 - q + 0.5]} s={[0.034, 0.12 + 0.03 * (i % 2), 0.034]} />; })}
          {[1, -1].map((s) => [-1, 0, 1].map((i) => <M key={s + "w" + i} g={stick} m={mat("#fffaf0", 0.5)} p={[s * 0.185, -0.075 + i * 0.022, 0.235]} r={[0, s * 0.35, s * (Math.PI / 2 + i * 0.13)]} s={[0.0028, 0.19, 0.0028]} shadow={false} />))}
          {mak && <>
            {[1, -1].map((s) => <M key={s} g={ring} m={mat("#7b2d3f", 0.3)} p={[s * 0.115, 0.018, 0.262]} r={[0, s * 0.3, 0]} s={[0.088, 0.088, 0.06]} />)}
            <M g={ball} m={mat("#7b2d3f", 0.3)} p={[0, 0.03, 0.286]} s={[0.03, 0.008, 0.008]} />
            {[0, 1, 2, 3, 4].map((i) => <M key={i} g={ball} m={mat("#ff6f91", 0.7)} p={[0.2 + Math.cos(i * 1.257) * 0.035, 0.21 + Math.sin(i * 1.257) * 0.035, 0.09]} s={[0.026, 0.026, 0.014]} />)}
            <M g={ball} m={mat("#ffd166", 0.6)} p={[0.2, 0.21, 0.1]} s={0.02} />
          </>}
          {tongue > 0.01 && <group position={[0.0, -0.115, 0.255]} rotation={[0.12, 0.25, 0]}>
            <mesh material={mat("#ff5f7e", 0.35)} position={[0, 0, tongue * 0.24]} rotation={[Math.PI / 2, 0, 0]} scale={[0.016, tongue * 0.48, 0.01]} castShadow><cylinderGeometry args={[1, 1, 1, 12]} /></mesh>
            {[1, -1].map((s) => <M key={s} g={ball} m={mat("#ff5f7e", 0.35)} p={[s * 0.016, 0, tongue * 0.49]} r={[0, s * 0.5, 0]} s={[0.01, 0.009, 0.035]} />)}
          </group>}
          <Scales k={scales} n={26} seed={21} size={0.019} at={(a, b) => {
            const left = a > 0.4, q = left ? 0.62 + a * 0.75 : -1.0 - a * 1.1, v = left ? -0.42 + b * 0.55 : 0.05 + b * 0.55;
            const n = new THREE.Vector3(Math.sin(q) * Math.cos(v), Math.sin(v), Math.cos(q) * Math.cos(v));
            return { p: new THREE.Vector3(n.x * 0.29, n.y * 0.245, n.z * 0.25), n: new THREE.Vector3(n.x / 0.29, n.y / 0.245, n.z / 0.25) };
          }} />
        </group>
      </group>
    </group>
  );
};

import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clamp, easeInOut, easeOut, lerp, pop, prog, rnd, track, type FilmProps } from "../lib/film";
import { C, drawEyzi, type Pose } from "./eyzi";
import { Ball, Box, canvasTexture, Cloud, Cone, Cyl, House, Letters, Palm, roundedSlab, toon, Tower, useTower } from "./kit";

type P = { t: number; B: (k: number) => number; energy: number; words: FilmProps["words"] };
const GRASS = "#8CC63F";

/** Eyzii's path through the film: time, x, y, z, size, bank */
const flight = (B: P["B"]) => [
  [0, 0, 6.12, 27.1, 2.65, 0],
  [B(15), 0, 6.12, 27.1, 2.65, 0],
  [B(16), 0, 6.3, 27.3, 2.65, 0],
  [B(17.2), -0.15, 5.9, 25.8, 2.4, 0.2],
  [10.9, -1.1, 3.0, 15.4, 2.1, -0.35],
  [12.0, 0.95, 2.5, 8.6, 1.9, 0.4],
  [13.0, -0.8, 2.6, 3.4, 1.8, -0.3],
  [B(24), 0, 2.2, 0.4, 1.8, 0],
  [B(26), -0.45, 2.0, 0.4, 1.8, 0.3],
  [B(28), 0.5, 2.15, 0.4, 1.8, -0.3],
  [B(30), 0, 1.95, 0.6, 1.9, 0],
  [B(33), 0, 2.6, 0.6, 2.1, 0],
  [B(36), 1.2, 6.6, 2, 4.8, -0.25],
  [B(39), 0, 8.5, 3, 6.6, 0],
  [30, 0, 8.9, 3, 6.6, 0],
];
/** camera: time, position, target */
const shots = (B: P["B"]) => [
  [0, 0.5, 5.7, 34.4, 0, 6, 26],
  [B(3), -0.35, 6.2, 34.1, 0, 6, 26],
  [B(7), 0, 6, 33.7, 0, 6, 26],
  [B(8), 0, 6, 30.35, 0, 6, 26],
  [B(8) + 0.001, 0, 6, 33.1, 0, 6, 26],
  [B(13), 0, 6, 34.1, 0, 6, 26],
  [B(16), 0, 6, 34.1, 0, 6, 26],
  [B(17.2), 0.1, 6.1, 32.6, -0.1, 5.5, 25],
  [10.9, 0.5, 4.4, 22.6, -0.6, 2.7, 14],
  [12.0, -0.3, 3.4, 15.8, 0.3, 2.1, 6],
  [13.0, 0.3, 3.1, 11, -0.2, 2.5, 1],
  [B(24), 0, 2.2, 8.4, 0, 2.9, -2],
  [B(26), -1.5, 1.9, 7.9, 0, 2.9, -2],
  [B(28), 1.5, 1.7, 7.7, 0, 2.9, -2],
  [B(30), 0, 1.4, 7.5, 0, 3, -2],
  [B(33), 0, 2.4, 9.5, 0, 2.9, -2],
  [B(36), 5, 17, 25, 0, 3, 0],
  [B(39), 0, 27, 34, 0, 5.4, 0],
  [30, 4, 28, 35, 0, 5.4, 0],
];

const Eyzii: React.FC<P> = ({ t, B, words }) => {
  const { camera } = useThree();
  const [canvas, map] = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 1536;
    const m = new THREE.CanvasTexture(c);
    m.colorSpace = THREE.SRGBColorSpace;
    m.anisotropy = 8;
    return [c, m] as const;
  }, []);
  if (t < B(8)) return null;
  const [x, y, z, size, bank] = track(t, flight(B));
  const alive = B(13);
  const flying = t > B(16);
  const talk = words.some((l) => t > l.start && t < l.end) ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13)) : 0.45;
  const beat = Math.abs(Math.sin((Math.PI * t) / B(1)));
  const wink = Math.max(0, 1 - Math.abs(t - B(45)) / 0.12);
  const idle = [8.6, 11.6, 14.6, 18.2, 21.7, 24.9, 28.3].some((b) => Math.abs(t - b) < 0.07) ? 1 : 0;
  const pose: Pose = {
    draw: prog(t, B(8) + 0.05, alive - 0.35),
    fill: prog(t, alive, alive + 0.38),
    flap: t < alive ? 0 : Math.sin((t - alive) * (flying ? 9 : 6)) * (flying && t < B(24) ? 0.9 : 0.45) + pop(t, alive) * 0.2,
    blink: Math.max(idle, wink),
    open: t < alive ? 0 : clamp(talk),
    look: t < B(15) ? [0, 0] : [clamp(-bank * 2, -1, 1), t > B(33) ? 0.5 : -0.4],
    swing: t < alive ? 0 : Math.sin(t * 4.2) * 0.22 - bank * 0.5,
  };
  drawEyzi(canvas.getContext("2d")!, 1536, pose);
  map.needsUpdate = true;
  const hop = t > alive && t < B(16) ? beat * 0.22 : 0;
  const squash = t > alive ? pop(t, alive, 3, 6) : 1;
  const q = camera.quaternion.clone();
  if (t < B(16)) q.identity();
  // paper cut-out: it turns a little away from the camera, so its thickness shows
  q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t < alive ? 0 : Math.sin(t * 1.9) * 0.3 * clamp((t - alive) * 2), bank + (flying ? Math.sin(t * 2.3) * 0.06 : 0))));
  const pos = new THREE.Vector3(x, y + hop + (flying ? Math.sin(t * 3) * 0.05 * size : 0), z);
  const tie = new THREE.Vector3(0, -0.17, 0).applyQuaternion(q).multiplyScalar(size).add(pos);
  return (
    <>
      <group position={pos} quaternion={q} scale={[size * lerp(1.12, 1, squash), size * lerp(0.86, 1, squash), size]}>
        {[4, 3, 2, 1, 0].map((i) => (
          <mesh key={i} position={[0, 0, -i * 0.012]} castShadow={i === 0 && flying}>
            <planeGeometry args={[1, 1]} />
            {i && pose.fill < 1 ? <meshBasicMaterial visible={false} /> : <meshBasicMaterial map={map} color={i ? C.ink : "#fff"} alphaTest={i ? 0.5 : 0.02} transparent={!i} side={THREE.DoubleSide} fog={false} toneMapped={false} />}
          </mesh>
        ))}
      </group>
      {t > B(17) && <Line from={tie} to={new THREE.Vector3(0, 0.1, 10.2)} k={easeOut(prog(t, B(17), B(20)))} w={0.012 + 0.03 * prog(t, B(33), B(37))} />}
    </>
  );
};

/** the kite line, back to the phone */
const Line: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; k: number; w: number }> = ({ from, to, k, w }) => {
  const end = from.clone().lerp(to, k);
  const mid = from.clone().lerp(end, 0.55);
  mid.y -= from.distanceTo(end) * 0.12;
  const curve = new THREE.QuadraticBezierCurve3(from, mid, end);
  return (
    <mesh material={toon(C.paper)}>
      <tubeGeometry args={[curve, 40, w, 6, false]} />
    </mesh>
  );
};

const pageTexture = () => canvasTexture(1100, 1950, (g) => {
  g.fillStyle = C.paper; g.fillRect(0, 0, 1100, 1950);
  g.strokeStyle = "#E3CFA6"; g.lineWidth = 2;
  for (let i = 25; i < 1950; i += 50) { g.beginPath(); g.moveTo(0, i); g.lineTo(1100, i); g.stroke(); if (i < 1100) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1950); g.stroke(); } }
  // construction lines of the sketch
  g.strokeStyle = "#9DB9C9"; g.lineWidth = 4; g.setLineDash([16, 14]);
  g.beginPath(); g.moveTo(550, 420); g.lineTo(550, 1500); g.moveTo(130, 925); g.lineTo(970, 925); g.stroke();
  g.beginPath(); g.arc(550, 937, 390, 0, 7); g.stroke();
});

const Page: React.FC<P & { map: THREE.Texture }> = ({ t, B, map }) => {
  if (t < B(8) || t > B(19)) return null;
  const k = prog(t, B(16), B(17.7));
  const fall = k * k;
  const drawing = prog(t, B(8) + 0.1, B(13) - 0.35);
  const away = easeOut(prog(t, B(13) - 0.4, B(13) + 0.1));
  const a = drawing * 34;
  return (
    <>
      <group position={[0, 1.75 - fall * 5, 25.2 - fall * 2.5]} rotation={[-k * 1.75, 0, k * 0.12]} scale={1.115}>
        <mesh position={[0, 3.9, 0]}>
          <planeGeometry args={[4.4, 7.8]} />
          <meshBasicMaterial map={map} toneMapped={false} fog={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {t < B(14) && (
        <group position={[Math.sin(a) * 1.0 * (1 - drawing * 0.6) + away * 3, 6.2 + Math.cos(a * 0.77) * 1.0 * (1 - drawing * 0.5) - away * 1.5, 26.3]} rotation={[0.5, 0, -0.65 + Math.sin(a) * 0.12]}>
          <Cone c="#F3D9B1" p={[0, 0.13, 0]} s={[0.09, 0.26, 0.09]} r={[Math.PI, 0, 0]} />
          <Cone c={C.ink} p={[0, 0.045, 0]} s={[0.032, 0.09, 0.032]} r={[Math.PI, 0, 0]} />
          <Cyl c={C.kunyit} p={[0, 0.95, 0]} s={[0.09, 1.4, 0.09]} />
          <Cyl c={C.paper} p={[0, 1.7, 0]} s={[0.095, 0.12, 0.095]} />
          <Cyl c={C.coral} p={[0, 1.85, 0]} s={[0.09, 0.2, 0.09]} />
        </group>
      )}
      {t > B(13) && Array.from({ length: 26 }, (_, i) => {
        const s = t - B(13);
        const ang = rnd(i) * Math.PI * 2, v = 2.2 + rnd(i + 50) * 2.6;
        const M = [Box, Ball, Cone][i % 3];
        const c = [C.coral, C.kunyit, C.teal, C.ink][i % 4];
        const r = 0.055 + rnd(i + 9) * 0.05;
        return <M key={i} c={c} p={[Math.cos(ang) * v * easeOut(clamp(s)) * 0.8, 6.2 + Math.sin(ang) * v * easeOut(clamp(s)) * 0.9 - s * s * 3.4, 26.4 + rnd(i + 5) * 1.6]} s={M === Ball ? r : [r * 1.8, r * 1.8, r * 1.8]} r={[s * 5 + i, s * 4, i]} />;
      })}
    </>
  );
};

const Hook: React.FC<P & { map: THREE.Texture }> = ({ t, B, words, map }) => {
  const body = useMemo(() => roundedSlab(2.05, 4.25, 0.32, 0.16, 0.05), []);
  const screen = useMemo(() => {
    const g = roundedSlab(1.92, 4.12, 0.26, 0.001, 0);
    // map the page 1:1 with the full-screen page, so the push-in ends on the same drawing paper
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.6 + 0.5, p.getY(i) / 4.61 + 0.5);
    return g;
  }, []);
  if (t >= B(8)) return null;
  const at = (line: number, w: number, d: number) => (words[line]?.words[w]?.s ?? d) - 0.08;
  const in2 = at(0, 2, 1.4);
  const in3 = at(1, 0, 3);
  const drop = prog(t, B(3), B(4));
  const phone = pop(t, in2 - 0.1, 1.5, 6);
  const lit = easeOut(prog(t, B(4), B(4) + 0.35));
  const spin = (1 - easeOut(prog(t, in2 - 0.1, B(5)))) * 2.6 + Math.sin(t * 2) * 0.12 * (1 - prog(t, B(6), B(7.4)));
  const bounce = Math.abs(Math.sin((Math.PI * (t + B(1) * 0.5)) / B(2))) * 0.55;
  const spark = t < B(3) ? [0, 6.05 + bounce, 27] : [0, lerp(6.6, 6.2, drop), lerp(27, 26.3, drop)];
  const out1 = 1 - easeOut(prog(t, in2 - 0.16, in2));
  const out2 = 1 - easeOut(prog(t, in3 - 0.2, in3 - 0.02));
  const out3 = 1 - easeOut(prog(t, B(7.2), B(7.2) + 0.2));
  const word = (s: number, o: number) => pop(t, s, 2.4, 9) * o;
  return (
    <>
      <Letters text="SATU" color={C.coral} size={1.12} p={[0, 7.75, 25.5]} r={[0, 0.12, 0.04]} k={word(-0.12, out1)} />
      <Letters text="IDEA." color={C.kunyit} size={1.15} p={[0, 4.75, 25.7]} r={[0, -0.12, -0.03]} k={word(at(0, 1, 0.9), out1)} />
      <Letters text="SATU" color={C.coral} size={0.78} p={[0, 8.28, 25.6]} r={[0, 0.1, 0.03]} k={word(in2, out2)} />
      <Letters text="TELEFON." color={C.coral} size={0.64} p={[0, 4.35, 27.1]} r={[0, -0.1, -0.03]} k={word(at(0, 3, 1.7), out2)} />
      <Letters text="NAK JADI" color={C.teal} size={0.72} p={[0, 8.28, 25.6]} r={[0, -0.1, 0.03]} k={word(in3, out3)} />
      <Letters text="ANIMASI?" color={C.teal} size={0.64} p={[0, 4.35, 27.1]} r={[0, 0.1, -0.03]} k={word(at(1, 2, 3.8), out3)} />
      {t > in2 - 0.1 && (
        <group position={[0, lerp(1, 6, phone), 26]} rotation={[0, spin, (1 - phone) * 0.4]} scale={lerp(0.82, 1, easeInOut(prog(t, B(7), B(7.9))))}>
          <mesh geometry={body} material={toon(C.ink)} position={[0, 0, -0.16]} />
          <mesh geometry={screen} position={[0, 0, 0.052]}><meshBasicMaterial color="#343A6B" toneMapped={false} /></mesh>
          {lit > 0 && <mesh geometry={screen} position={[0, 0, 0.056]}><meshBasicMaterial map={map} transparent opacity={lit} toneMapped={false} /></mesh>}
          <Box c={C.ink} p={[0, 1.88, 0.062]} s={[0.5, 0.14, 0.01]} />
          <Box c="#343A6B" p={[-0.62, 1.55, -0.24]} s={[0.55, 0.55, 0.08]} />
        </group>
      )}
      {drop < 1 && (
        <group position={spark as [number, number, number]} scale={(1 - drop * 0.75) * (0.85 + 0.15 * pop(t, B(1)))}>
          <Ball c={C.kunyit} s={0.44} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + t * 1.4;
            return <Box key={i} c={C.coral} p={[Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0]} s={[0.24, 0.09, 0.09]} r={[0, 0, a]} />;
          })}
        </group>
      )}
      {drop >= 1 && [0, 1, 2].map((i) => {
        const k = prog(t, B(4) + i * 0.12, B(4) + 0.6 + i * 0.12);
        return k > 0 && k < 1 && (
          <mesh key={i} position={[0, 6.2, 26.3]} scale={0.3 + easeOut(k) * 1.5}>
            <ringGeometry args={[1 - 0.09 * (1 - k), 1, 48]} />
            <meshBasicMaterial color={C.kunyit} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
};

const CITY = Array.from({ length: 26 }, (_, i) => {
  const row = i % 3, x = -4.3 + ((i * 1.37) % 8.6);
  return { x, z: -4.2 - row * 1.9 - rnd(i) * 0.5, w: 0.6 + rnd(i + 20) * 0.45, h: 1.3 + rnd(i + 40) * 2 + row * 0.5, i };
}).filter((b) => !(Math.abs(b.x) < 1.35 && b.z < -4.6));

const City: React.FC<P> = ({ t, B, energy }) => {
  const night = prog(t, B(22), B(26));
  const mats = useTower(night);
  const grow = (i: number) => pop(t, B(22) + (i % 9) * 0.07, 1.6, 5);
  // the skyline is an equaliser; it calms down for the end card
  const live = prog(t, B(25), B(26)) * (1 - 0.6 * prog(t, B(37), B(40)));
  const tt = Math.max(0.001, pop(t, B(23), 1.4, 5));
  return (
    <group>
      {CITY.map((b) => {
        const h = b.h * Math.max(0.001, grow(b.i)) * (1 + live * (energy * 1.1 - 0.45) * (0.5 + 0.5 * Math.sin(t * 9 + b.i * 2.1)) * 1.6);
        return <Tower key={b.i} p={[b.x, 0, b.z]} w={b.w} h={Math.max(0.01, h)} mat={mats[b.i % 4]} />;
      })}
      <group scale={[1, tt, 1]}>
        {[-0.78, 0.78].map((x) => (
          <group key={x} position={[x, 0, -6.4]}>
            <Tower p={[0, 0, 0]} w={1} h={3.5} mat={mats[3]} round />
            <Tower p={[0, 3.5, 0]} w={0.8} h={0.9} mat={mats[3]} round />
            <Tower p={[0, 4.4, 0]} w={0.58} h={0.6} mat={mats[3]} round />
            <Cone c="#CFE3E8" p={[0, 5.3, 0]} s={[0.22, 0.65, 0.22]} />
            <Cyl c="#CFE3E8" p={[0, 5.85, 0]} s={[0.03, 0.7, 0.03]} />
          </group>
        ))}
        <Box c="#CFE3E8" p={[0, 2.1, -6.4]} s={[0.9, 0.14, 0.2]} />
        <group position={[2.75, 0, -5.2]}>
          <Cyl c="#CFE3E8" p={[0, 1.7, 0]} s={[0.11, 3.4, 0.11]} />
          <Ball c={C.coral} p={[0, 3.5, 0]} s={[0.4, 0.27, 0.4]} />
          <Cyl c="#CFE3E8" p={[0, 4.1, 0]} s={[0.035, 1, 0.035]} />
        </group>
      </group>
    </group>
  );
};

const Kampung: React.FC<{ t: number }> = ({ t }) => (
  <>
    <House p={[-2.9, 0, 5.4]} r={0.5} />
    <House p={[2.9, 0, 3.4]} r={-0.5} roof={C.teal} wall="#FFF1CF" />
    <House p={[3.3, 0, 7.5]} r={-0.7} roof={C.kunyit} wall="#F7C9A8" />
    <House p={[-3.2, 0, 1.4]} r={0.6} roof={C.kunyit} />
    {[[-4.2, 7.4], [-1.9, 7.2], [4.2, 5.6], [1.9, 5.5], [-4.3, 3.4], [4.1, 1.6], [-1.9, 3.3], [2.1, 1.1], [-4.1, 0], [-2.2, 9], [2.3, 8.9], [4.3, 9.1]].map(([x, z], i) => <Palm key={i} p={[x, 0, z]} seed={i + 1} h={1.4 + rnd(i) * 0.7} t={t} />)}
    {[[-3.6, 8.8, 0.7], [3.9, 0, 0.8], [-4.4, -1.6, 0.9], [4.3, -2, 0.8]].map(([x, z, r], i) => <Ball key={i} c="#6DB33F" p={[x, 0, z]} s={[r, r * 0.55, r]} />)}
  </>
);

/** what lies beyond the phone while we are flying; it folds away when the camera pulls out */
const Beyond: React.FC<P> = ({ t, B }) => {
  const k = 1 - easeInOut(prog(t, B(33) + 0.1, B(36.5)));
  if (k <= 0.03) return null;
  return (
    <group scale={[k, Math.max(0.01, k), k]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={toon(GRASS)} receiveShadow><circleGeometry args={[95, 64]} /></mesh>
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2, r = 30 + rnd(i) * 16, s = 6 + rnd(i + 7) * 7;
        return <Ball key={i} c={["#4F9E63", "#5DAE4B", "#3E8C74"][i % 3]} p={[Math.cos(a) * r, -0.6, Math.sin(a) * r - 6]} s={[s, s * (0.4 + rnd(i + 3) * 0.3), s]} />;
      })}
      {Array.from({ length: 22 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return <Palm key={i} p={[side * (3 + rnd(i) * 7), 0, 11 + (i / 22) * 13]} seed={i + 30} h={1.6 + rnd(i + 2)} t={t} />;
      })}
      <River t={t} from={26.4} n={50} />
      <House p={[-3.6, 0, 13.4]} r={0.5} roof={C.teal} />
      <House p={[3.4, 0, 16]} r={-0.6} />
    </group>
  );
};

const River: React.FC<{ t: number; from?: number; n?: number }> = ({ t, from = 9.9, n = 40 }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const x = (z: number) => Math.sin(z * 0.55) * 0.75;
    const zs = Array.from({ length: n + 1 }, (_, i) => from - i * 0.33);
    s.moveTo(x(zs[0]) - 0.62, -zs[0]);
    zs.forEach((z) => s.lineTo(x(z) - 0.62, -z));
    [...zs].reverse().forEach((z) => s.lineTo(x(z) + 0.62, -z));
    return new THREE.ShapeGeometry(s);
  }, [from, n]);
  return (
    <>
      <mesh geometry={geo} material={toon("#38BFC4")} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow />
      {Array.from({ length: 9 }, (_, i) => {
        const z = from - 0.5 - ((i * 1.45 + t * 0.5) % (n * 0.33 - 0.6));
        return <Box key={i} c="#C9F2EE" p={[Math.sin(z * 0.55) * 0.75 + (rnd(i) - 0.5) * 0.6, 0.035, z]} s={[0.3, 0.012, 0.045]} />;
      })}
    </>
  );
};

const PhoneBase: React.FC<{ island: boolean }> = ({ island }) => {
  const [body, screen] = useMemo(() => [roundedSlab(10.7, 21.2, 1.5, 0.7, 0.14), roundedSlab(10.1, 20.6, 1.25, 0.001, 0)], []);
  return (
    <>
      <mesh geometry={body} material={toon(C.ink)} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.85, 0]} receiveShadow />
      <mesh geometry={screen} material={toon(GRASS)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow />
      {island && <Box c={C.ink} p={[0, 0.02, -9.6]} s={[2.4, 0.06, 0.6]} />}
      <Box c="#454C86" p={[5.5, -0.5, -3.4]} s={[0.12, 0.26, 2]} />
      <Box c="#454C86" p={[-5.5, -0.5, -4.6]} s={[0.12, 0.26, 1.2]} />
    </>
  );
};

const Shout: React.FC<P> = ({ t, B, words }) => (
  <>
    {(["GERAK", "BUNYI", "MUZIK"] as const).map((w, i) => {
      const s = words[i + 4]?.words[1]?.s ?? B(26 + i * 2);
      const end = i < 2 ? (words[i + 5]?.words[1]?.s ?? B(28 + i * 2)) - 0.12 : B(33);
      const k = pop(t, s - 0.06, 2.3, 8) * (1 - easeOut(prog(t, end - 0.1, end)));
      return <Letters key={w} text={w} color={[C.kunyit, C.coral, "#4FE0CF"][i]} side="#141736" size={1.32} depth={0.45} p={[0, 4.35, -2.6]} r={[0.05, [0.22, -0.22, 0.12][i], [0.05, -0.05, 0.03][i]]} k={k} />;
    })}
  </>
);

export const World: React.FC<P> = (p) => {
  const { t, B } = p;
  const { camera, scene } = useThree();
  const page = useMemo(pageTexture, []);
  const [x, y, z, tx, ty, tz] = track(t, shots(B));
  const hand = t > B(16) ? 0.035 : 0.012;
  camera.position.set(x + Math.sin(t * 1.3) * hand, y + Math.sin(t * 1.7 + 1) * hand, z);
  camera.lookAt(tx, ty, tz);
  camera.updateMatrixWorld();
  const night = prog(t, B(22), B(26));
  const far = t > B(33);
  scene.fog = t > B(8) && !far ? new THREE.Fog(new THREE.Color("#FBE3B0").lerp(new THREE.Color("#E8705A"), night), 16, 62) : null;
  const inWorld = t >= B(15.8);
  return (
    <>
      <hemisphereLight args={["#ffffff", "#C9A6B8", lerp(1.9, 1.35, night)]} />
      <directionalLight position={[7, 15, 10]} intensity={lerp(2.3, 1.7, night)} color={night > 0.5 ? "#FFD9C2" : "#FFF6E0"} castShadow={inWorld}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-far={50} shadow-bias={-0.0012} shadow-normalBias={0.03} />
      <Hook {...p} map={page} />
      <Page {...p} map={page} />
      {inWorld && (
        <>
          <PhoneBase island={t > B(35)} />
          <Beyond {...p} />
          <River t={t} />
          <Kampung t={t} />
          <City {...p} />
          <Shout {...p} />
          {([[-3, 6.4, 17, 0.9], [3.2, 5.2, 11, 0.8], [-3.6, 5.6, 4, 0.8], [3.8, 6.2, -1, 0.9], [-4.6, 6.6, -5, 1.1]] as const).map(([cx, cy, cz, s], i) => (
            <Cloud key={i} p={[cx + Math.sin(t * 0.4 + i) * 0.5 + (far ? Math.sign(cx) * easeInOut(prog(t, B(33), B(37))) * 2.2 : 0), cy - (far ? 3 * easeInOut(prog(t, B(33), B(37))) : 0), far && i === 0 ? lerp(17, 9, easeInOut(prog(t, B(33), B(37)))) : cz]} s={s} />
          ))}
        </>
      )}
      <Eyzii {...p} />
    </>
  );
};

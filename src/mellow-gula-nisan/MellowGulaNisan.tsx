// "Mellow dan Gula Nisan": six small sets, one on stage at a time. Times come from words.json, so a new voice take re-times the film.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Captions } from "../lib/Captions";
import { clamp, easeInOut, easeOut, FONT, lerp, pop, prog, rnd, useFont, useTime, type FilmProps } from "../lib/film";
import { Person, useRocketbox, type Rocketbox } from "../lib/Rocketbox";
import { Kucing, M, MAK, mat, MELLOW, type V3 } from "./Kucing";

const DR = "Medical_Male_03";
const CLIPS = ["m_idle_neutral_01", "m_gestic_talk_neutral_01", "m_gestic_shrug_01"];

const unit = new THREE.BoxGeometry(1, 1, 1);
const ball = new THREE.SphereGeometry(1, 40, 28);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 32);
const cone = new THREE.ConeGeometry(1, 1, 24);
const Box: React.FC<{ s: V3; p: V3; c: string; r?: V3; rough?: number; glow?: number; round?: number }> = ({ s, p, c, r, rough = 0.8, glow = 0, round }) => {
  const g = useMemo(() => (round ? new RoundedBoxGeometry(...s, 4, round) : unit), [round, ...s]); // eslint-disable-line react-hooks/exhaustive-deps
  return <M g={g} m={mat(c, rough, glow)} p={p} s={round ? 1 : s} r={r} />;
};

const drawn = new Map<string, THREE.CanvasTexture>();
const paint = (key: string, w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
  if (!drawn.has(key)) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    f(cv.getContext("2d")!);
    const x = new THREE.CanvasTexture(cv);
    x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8;
    drawn.set(key, x);
  }
  return drawn.get(key)!;
};
const Pic: React.FC<{ map: THREE.Texture; s: [number, number]; p: V3; r?: V3; glow?: boolean; o?: number }> = ({ map, s, p, r, glow, o = 1 }) => (
  <mesh position={p} rotation={r}><planeGeometry args={s} />
    {glow ? <meshBasicMaterial map={map} transparent opacity={o} depthWrite={false} fog={false} toneMapped={false} /> : <meshStandardMaterial map={map} transparent roughness={0.8} side={THREE.DoubleSide} />}
  </mesh>
);
const halo = (c: string) => paint("halo" + c, 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, c); q.addColorStop(0.4, c + "77"); q.addColorStop(1, c + "00"); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
const text = (s: string, bg: string, fg: string, w: number, h: number, px: number) => paint(s + bg, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${px}px ${FONT}`;
  s.split("\n").forEach((l, i, a) => g.fillText(l, w / 2, h / 2 + (i - (a.length - 1) / 2) * px * 1.1));
});
const wood = () => paint("wood", 512, 512, (g) => {
  for (let i = 0; i < 6; i++) { g.fillStyle = ["#b98352", "#c18c5a", "#b07a4a"][i % 3]; g.fillRect(0, i * 86, 512, 84); g.fillStyle = "#7f5430"; g.fillRect(0, i * 86 + 84, 512, 2); g.fillRect(rnd(i) * 512, i * 86, 2, 84); }
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(80,45,20,${rnd(i) * 0.12})`; g.fillRect(rnd(i + 0.3) * 512, rnd(i + 0.6) * 512, 40 + rnd(i + 0.8) * 90, 1.5); }
});
const report = () => paint("dna", 900, 1200, (g) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 900, 1200);
  g.fillStyle = "#0f8a8a"; g.fillRect(0, 0, 900, 190);
  g.textAlign = "center"; g.fillStyle = "#fff"; g.font = `800 82px ${FONT}`; g.fillText("KEPUTUSAN DNA", 450, 122);
  g.fillStyle = "#24303a"; g.font = `700 54px ${FONT}`; g.fillText("Nama: MELLOW", 450, 280);
  for (let i = 0; i < 44; i++) for (const s of [0, Math.PI]) { g.fillStyle = s ? "#5fae4a" : "#f0a04b"; g.beginPath(); g.arc(90 + i * 16.7, 400 + Math.sin(i * 0.36 + s) * 58, 11, 0, 7); g.fill(); }
  g.textAlign = "left"; g.font = `800 68px ${FONT}`;
  for (const [y, l, c] of [[590, "KUCING", "#f0a04b"], [830, "CICAK", "#5fae4a"]] as const) {
    g.fillStyle = "#24303a"; g.fillText(l, 80, y); g.textAlign = "right"; g.fillText("50%", 820, y); g.textAlign = "left";
    g.fillStyle = "#e6e2d6"; g.fillRect(80, y + 30, 740, 74); g.fillStyle = c; g.fillRect(80, y + 30, 370, 74);
  }
  g.save(); g.translate(450, 1060); g.rotate(-0.07); g.strokeStyle = g.fillStyle = "#cf2f3a"; g.lineWidth = 12; g.strokeRect(-330, -75, 660, 140); g.textAlign = "center"; g.font = `800 76px ${FONT}`; g.fillText("CICAK KUCING", 0, 30); g.restore();
});
const poster = () => paint("eye", 400, 560, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 400, 560); g.fillStyle = "#1d2733"; g.textAlign = "center"; ["M", "E O W", "M I A U", "C I C A K"].forEach((l, i) => { g.font = `800 ${150 - i * 34}px ${FONT}`; g.fillText(l, 200, 150 + i * 122 - i * i * 4); }); });

const Sun: React.FC<{ from: V3; c?: string; i?: number; size?: number }> = ({ from, c = "#fff0d8", i = 2.6, size = 4 }) => (
  <directionalLight position={from} color={c} intensity={i} castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.02} shadow-radius={5}
    shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-camera-near={0.5} shadow-camera-far={40} />
);
const Cam: React.FC<{ at: V3; to: V3; fov: number }> = ({ at, to, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = fov; camera.position.set(...at); camera.lookAt(...to); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  return null;
};

const Plant: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}><M g={cyl} m={mat("#d9734e")} p={[0, 0.16, 0]} s={[0.17, 0.32, 0.17]} />
    {Array.from({ length: 11 }, (_, i) => <group key={i} position={[0, 0.3, 0]} rotation={[0, i * 2.4, 0.25 + (i % 4) * 0.2 + Math.sin(t * 1.3 + i) * 0.02]}><M g={ball} m={mat(i % 2 ? "#4f9a55" : "#3c8047")} p={[0, 0.34, 0]} s={[0.07, 0.36, 0.018]} /></group>)}
  </group>
);

const Rumah: React.FC<{ t: number; petang?: boolean }> = ({ t, petang }) => (
  <>
    <hemisphereLight args={petang ? ["#ffd9b0", "#8a5a40", 1.0] : ["#ffffff", "#c9986c", 1.35]} />
    <Sun from={petang ? [-4, 3.6, 5] : [3.5, 5, 5]} c={petang ? "#ffb874" : "#fff1d8"} i={petang ? 2.6 : 2.5} />
    <pointLight position={[1.25, 1.75, -0.9]} color="#ffcf8a" intensity={petang ? 5 : 1.2} />
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[8, 7]} /><meshStandardMaterial map={wood()} roughness={0.55} /></mesh>
    <Box s={[8, 3.4, 0.1]} p={[0, 1.7, -1.7]} c="#8fc3b6" /><Box s={[8, 0.16, 0.05]} p={[0, 0.08, -1.63]} c="#fff6e6" />
    {/* window */}
    <group position={[-0.75, 1.75, -1.63]}>
      <Box s={[1.1, 1.05, 0.06]} p={[0, 0, 0]} c="#fff6e6" /><Box s={[0.96, 0.91, 0.02]} p={[0, 0, 0.035]} c={petang ? "#ff9e5e" : "#a9dcf5"} glow={0.75} />
      <Box s={[0.05, 0.94, 0.05]} p={[0, 0, 0.04]} c="#fff6e6" /><Box s={[1, 0.05, 0.05]} p={[0, 0, 0.04]} c="#fff6e6" />
      {[-1, 1].map((s) => <Box key={s} s={[0.26, 1.35, 0.09]} p={[s * 0.62, -0.05, 0.07]} c="#e2574c" round={0.04} />)}
    </group>
    {/* sofa */}
    <group position={[0, 0, -0.75]}>
      <Box s={[2.1, 0.3, 0.8]} p={[0, 0.2, 0]} c="#3f6fa8" round={0.07} /><Box s={[2.1, 0.75, 0.24]} p={[0, 0.55, -0.36]} c="#4a7db8" round={0.09} />
      {[-1, 1].map((s) => <Box key={s} s={[0.24, 0.5, 0.85]} p={[s * 1.08, 0.34, 0]} c="#3a679c" round={0.08} />)}
      <Box s={[0.4, 0.36, 0.14]} p={[-0.78, 0.55, -0.16]} r={[-0.25, 0.2, 0.15]} c="#ffce54" round={0.06} />
    </group>
    <M g={cyl} m={mat("#e8d3ad", 1)} p={[0, 0.012, 0.6]} s={[1.35, 0.02, 0.95]} /><M g={cyl} m={mat("#cf6a55", 1)} p={[0, 0.02, 0.6]} s={[1.1, 0.02, 0.75]} />
    <Plant p={[-1.55, 0, -0.7]} t={t} />
    <group position={[1.55, 0, -1.1]}><M g={cyl} m={mat("#6b4a35")} p={[0, 0.75, 0]} s={[0.02, 1.5, 0.02]} /><M g={cone} m={mat("#ffe0a3", 0.9, petang ? 0.8 : 0.25)} p={[0, 1.6, 0]} s={[0.24, 0.32, 0.24]} /></group>
    {[[0.45, 1.95, "#ffd166"], [0.95, 1.7, "#f2a6a0"]].map(([x, y, c]) => <group key={x as number} position={[x as number, y as number, -1.63]}><Box s={[0.4, 0.46, 0.04]} p={[0, 0, 0]} c="#7a5138" /><Box s={[0.32, 0.38, 0.02]} p={[0, 0, 0.02]} c={c as string} /><M g={ball} m={mat("#5a3b2c")} p={[0, -0.05, 0.03]} s={[0.09, 0.08, 0.01]} />{[-1, 1].map((s) => <M key={s} g={cone} m={mat("#5a3b2c")} p={[s * 0.055, 0.05, 0.03]} s={[0.03, 0.08, 0.01]} />)}</group>)}
  </>
);

const Pokok: React.FC<{ p: V3; k?: number }> = ({ p, k = 1 }) => (
  <group position={p} scale={k}><M g={cyl} m={mat("#7a5238")} p={[0, 0.6, 0]} s={[0.12, 1.2, 0.12]} />{[[0, 1.7, 0, 0.75], [0.45, 1.4, 0.1, 0.5], [-0.45, 1.45, 0.1, 0.52]].map(([x, y, z, r], i) => <M key={i} g={ball} m={mat(["#5aa857", "#6dbb63", "#4d984f"][i], 0.95)} p={[x, y, z]} s={r} />)}</group>
);

const HospitalLuar: React.FC<{ k: number }> = ({ k }) => (
  <>
    <hemisphereLight args={["#e8f6ff", "#b9a98c", 1.5]} /><Sun from={[5, 7, 7]} size={6} />
    <Box s={[40, 0.1, 40]} p={[0, -0.05, 0]} c="#8cc474" /><Box s={[2.6, 0.02, 14]} p={[0, 0.012, 3]} c="#e5ddcd" />
    <Box s={[7, 5, 3]} p={[0, 2.5, -4]} c="#fbfaf5" /><Box s={[7.3, 0.25, 3.3]} p={[0, 5.05, -4]} c="#2aa7a0" />
    {[-2.3, 2.3].map((x) => [1.3, 3.4].map((y) => <Box key={x + "" + y} s={[1.3, 1, 0.08]} p={[x, y, -2.48]} c="#8fd0ea" rough={0.2} glow={0.15} />))}
    <Box s={[1.7, 2, 0.1]} p={[0, 1, -2.47]} c="#5aa9c4" rough={0.15} /><Box s={[0.05, 2, 0.12]} p={[0, 1, -2.45]} c="#ffffff" />
    <Box s={[2.3, 0.18, 1.1]} p={[0, 2.2, -2.1]} c="#2aa7a0" />
    <Pic map={text("HOSPITAL\nKUCING", "#ffffff", "#d3323f", 700, 300, 128)} s={[2.4, 1.03]} p={[0, 2.95, -2.44]} />
    <Box s={[0.95, 0.27, 0.12]} p={[0, 4.15, -2.42]} c="#d3323f" glow={0.2} /><Box s={[0.27, 0.95, 0.12]} p={[0, 4.15, -2.42]} c="#d3323f" glow={0.2} />
    <Pokok p={[-2.3, 0, -0.8]} /><Pokok p={[2.5, 0, -1.3]} k={1.15} />
    {[[-3, 7.5, -14], [2.6, 9, -16]].map(([x, y, z], i) => <group key={i} position={[x + k * 0.6, y, z]}>{[0, 1, 2].map((j) => <M key={j} g={ball} m={mat("#ffffff", 1, 0.5)} p={[j * 1.2 - 1.2, j === 1 ? 0.4 : 0, 0]} s={[1.2, 0.8, 0.6]} shadow={false} />)}</group>)}
  </>
);

const Klinik: React.FC<{ t: number; data: Rocketbox; l3: number; talk: number }> = ({ t, data, l3, talk }) => (
  <>
    <hemisphereLight args={["#ffffff", "#b9d3d3", 1.5]} /><Sun from={[2.5, 4.5, 4]} c="#ffffff" i={2} />
    <Box s={[8, 0.1, 7]} p={[0, -0.05, 0]} c="#dfe9e8" rough={0.35} /><Box s={[8, 3.4, 0.1]} p={[0, 1.7, -1.6]} c="#e9f5f3" /><Box s={[8, 1, 0.04]} p={[0, 0.5, -1.53]} c="#7fcac3" />
    <Pic map={poster()} s={[0.55, 0.77]} p={[0.62, 1.95, -1.53]} />
    <Box s={[0.36, 0.1, 0.04]} p={[-0.05, 2.35, -1.53]} c="#d3323f" /><Box s={[0.1, 0.36, 0.04]} p={[-0.05, 2.35, -1.53]} c="#d3323f" />
    <Box s={[1.3, 0.12, 0.75]} p={[0.62, 0.72, 0]} c="#f7fbfb" round={0.05} /><Box s={[1.2, 0.08, 0.65]} p={[0.62, 0.62, 0]} c="#2aa7a0" />
    {[-1, 1].map((x) => [-1, 1].map((z) => <M key={x + "" + z} g={cyl} m={mat("#a9b4b8", 0.3)} p={[0.62 + x * 0.52, 0.3, z * 0.27]} s={[0.025, 0.6, 0.025]} />))}
    <Box s={[0.7, 0.9, 0.4]} p={[-1.5, 0.45, -1.3]} c="#ffffff" round={0.03} />
    {["#e2574c", "#4a7db8", "#ffce54"].map((c, i) => <M key={c} g={cyl} m={mat(c, 0.3)} p={[-1.7 + i * 0.18, 1, -1.25]} s={[0.05, 0.2, 0.05]} />)}
    <Person data={data} avatar={DR} t={t} position={[-0.42, 0, -0.15]} rotation-y={0.75}
      moves={[{ clip: "m_idle_neutral_01", at: 0 }, { clip: "m_gestic_talk_neutral_01", at: l3 - 0.3 }, { clip: "m_gestic_shrug_01", at: l3 + 0.85, loop: false, speed: 0.9 }]}
      face={{ AA_VI_10_aa: talk * 0.42, AK_44_MouthSmileLeft: 0.25, AK_45_MouthSmileRight: 0.25 }} />
  </>
);

const Malam: React.FC<{ t: number; rise: number; beam: number }> = ({ t, rise, beam }) => {
  const my = lerp(1.6, 4.1, rise);
  return (
    <>
      <fog attach="fog" args={["#1d2450", 9, 34]} />
      <hemisphereLight args={["#8fa4ff", "#2a2f58", 1.15]} /><Sun from={[-1.5, 6, -6]} c="#cfdcff" i={3} size={5} /><directionalLight position={[2.5, 3, 6]} color="#b8c4ff" intensity={1.25} />
      <M g={ball} m={mat("#39527a", 1)} p={[0, -7.98, 0]} s={8} />
      <M g={ball} m={mat("#27365f", 1)} p={[-9, -5.5, -16]} s={[12, 7.5, 6]} /><M g={ball} m={mat("#222e55", 1)} p={[8, -5.5, -18]} s={[13, 8, 6]} />
      <mesh position={[0.35, my, -13]} scale={2.1} geometry={ball}><meshBasicMaterial map={paint("moon", 512, 256, (g) => { g.fillStyle = "#fff6d5"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(205,185,135,${0.15 + rnd(i) * 0.25})`; g.beginPath(); g.arc(rnd(i + 0.2) * 512, 30 + rnd(i + 0.4) * 196, 5 + rnd(i + 0.6) * 20, 0, 7); g.fill(); } })} fog={false} toneMapped={false} /></mesh>
      <Pic map={halo("#8d86b8")} s={[11, 11]} p={[0.35, my, -13.5]} glow o={0.8 + beam * 0.2} />
      {Array.from({ length: 80 }, (_, i) => <mesh key={i} geometry={ball} position={[(rnd(i) - 0.5) * 22, 1.5 + rnd(i + 0.4) * 13, -19]} scale={(0.022 + rnd(i + 0.7) * 0.035) * (0.75 + 0.35 * Math.sin(t * 3 + i))}><meshBasicMaterial color="#fff9e0" fog={false} /></mesh>)}
      {[[-2.1, -2.6, 1], [2.5, -3.4, 1.2], [-3.3, -5, 1.4], [3.7, -5.5, 1.3]].map(([x, z, k], i) => <group key={i} position={[x, -0.35 - Math.abs(z) * 0.14, z]} scale={k}><M g={cyl} m={mat("#2c2438")} p={[0, 0.4, 0]} s={[0.08, 0.8, 0.08]} />{[0, 1, 2].map((j) => <M key={j} g={cone} m={mat("#1f4a4a", 0.95)} p={[0, 0.95 + j * 0.45, 0]} s={[0.6 - j * 0.14, 0.8, 0.6 - j * 0.14]} />)}</group>)}
      {Array.from({ length: 34 }, (_, i) => { const x = (rnd(i) - 0.5) * 4, z = (rnd(i + 0.5) - 0.6) * 3; return <M key={i} g={cone} m={mat("#4a6a86", 1)} p={[x, 0.05 - (x * x + z * z) / 16, z]} r={[0, 0, Math.sin(t * 1.5 + i) * 0.12]} s={[0.018, 0.16, 0.018]} />; })}
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} geometry={ball} position={[Math.sin(t * 0.5 + i * 2) * 1.3, 0.4 + rnd(i) * 1.3 + Math.sin(t + i) * 0.1, Math.cos(t * 0.4 + i * 3) * 0.6 - 0.9]} scale={0.011 * (1 + Math.sin(t * 4 + i * 2))}><meshBasicMaterial color="#e8ff8a" /></mesh>)}
    </>
  );
};

const Gula: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <group scale={k} rotation-y={Math.sin(t * 1.4) * 0.35} position-y={Math.sin(t * 2) * 0.02}>
    <M g={ball} m={mat("#4f9a55", 0.8)} p={[0, -0.17, 0]} s={[0.5, 0.03, 0.34]} /><M g={ball} m={mat("#6dbb63", 0.8)} p={[0, -0.16, 0]} s={[0.4, 0.03, 0.42]} r={[0, 0.7, 0]} />
    {([[-0.15, -0.08, 0.06], [0.16, -0.08, 0.03], [0.0, -0.08, -0.14], [0.01, 0.045, 0.0]] as V3[]).map((p, i) => <group key={i} position={p} rotation-y={i}><mesh castShadow receiveShadow material={mat("#8a4a1c", 0.32)}><cylinderGeometry args={[0.145, 0.158, 0.115, 40]} /></mesh><M g={cyl} m={mat("#a8622c", 0.3)} p={[0, 0.058, 0]} s={[0.128, 0.008, 0.128]} /></group>)}
  </group>
);

const Kelapa: React.FC<{ p: V3; lean: number; t: number; k?: number }> = ({ p, lean, t, k = 1 }) => (
  <group position={p} scale={k}>
    {Array.from({ length: 12 }, (_, i) => <M key={i} g={cyl} m={mat(i % 2 ? "#8a6547" : "#7b583d")} p={[lean * (i / 11) ** 2, 0.15 + i * 0.3, 0]} r={[0, 0, -lean * i * 0.028]} s={[0.12 - i * 0.004, 0.32, 0.12 - i * 0.004]} />)}
    <group position={[lean, 3.55, 0]}>{Array.from({ length: 9 }, (_, i) => <group key={i} rotation={[0, i * 0.7, 0]}>{Array.from({ length: 6 }, (_, j) => { const a = j * 0.26 - 0.35 + Math.sin(t * 1.2 + i) * 0.03; return <M key={j} g={ball} m={mat(i % 2 ? "#3f8a48" : "#52a052", 0.85)} p={[0.18 + j * 0.27, 0.18 - (j - 1.2) ** 2 * 0.055, 0]} r={[0, 0, -a]} s={[0.2, 0.018, 0.15 - j * 0.018]} />; })}</group>)}
      {[0, 1, 2].map((i) => <M key={i} g={ball} m={mat("#6f8f3a", 0.6)} p={[Math.cos(i * 2.1) * 0.15, -0.08, Math.sin(i * 2.1) * 0.15]} s={0.11} />)}</group>
  </group>
);

const Pantai: React.FC<{ t: number }> = ({ t }) => {
  const sea = useMemo(() => {
    const g = new THREE.PlaneGeometry(60, 40, 90, 60).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 1.1 + t * 1.4) * 0.05 + Math.sin(z * 1.7 - t * 1.9 + x * 0.4) * 0.05); }
    g.computeVertexNormals();
    return g;
  }, [t]);
  const wave = Math.sin(t * 1.1) * 0.25;
  return (
    <>
      <fog attach="fog" args={["#ffc79a", 14, 60]} />
      <hemisphereLight args={["#ffe3c4", "#d99a6c", 1.35]} /><Sun from={[3, 4.5, -7]} c="#ffb469" i={3} size={7} /><directionalLight position={[-3, 4, 7]} color="#ffd9bd" intensity={1.3} />
      <mesh position={[0.9, 2.6, -40]} scale={2.8} geometry={ball}><meshBasicMaterial color="#fff3c4" fog={false} toneMapped={false} /></mesh><Pic map={halo("#c98a4a")} s={[22, 22]} p={[0.9, 2.6, -41]} glow />
      <mesh geometry={sea} position={[0, -0.08, -21]}><meshStandardMaterial color="#3aa3b0" roughness={0.18} metalness={0.15} /></mesh>
      <M g={ball} m={mat("#f0cf98", 1)} p={[0, -30.02, 1]} s={[120, 30, 96]} />
      <Box s={[60, 0.03, 0.35]} p={[0, -0.0, -6.4 + wave]} c="#fffaf0" glow={0.2} /><Box s={[60, 0.02, 0.15]} p={[0, -0.0, -7.4 + wave * 0.6]} c="#eafcff" glow={0.2} />
      <Kelapa p={[-1.9, -0.05, -1.4]} lean={0.7} t={t} /><Kelapa p={[2.5, -0.1, -3]} lean={-0.6} t={t + 1} k={1.05} />
      <group position={[0.62, 0, -1.8]} rotation-y={-0.15}><Box s={[0.08, 1.35, 0.08]} p={[0, 0.65, 0]} c="#7a5138" /><Box s={[1.06, 0.42, 0.05]} p={[0, 1.2, 0.05]} c="#8d5d3b" /><Pic map={text("PANTAI TIMUR", "#a9714a", "#fff6e0", 900, 330, 116)} s={[1, 0.365]} p={[0, 1.2, 0.08]} /></group>
      <group position={[-2.6, 0.05, -11]} rotation={[0, 0.5, Math.sin(t) * 0.04]}><Box s={[2.4, 0.4, 0.7]} p={[0, 0.15, 0]} c="#2f6fd0" round={0.18} /><Box s={[2.44, 0.1, 0.74]} p={[0, 0.3, 0]} c="#ffce54" round={0.04} /><Box s={[0.7, 0.5, 0.5]} p={[-0.3, 0.6, 0]} c="#ffffff" round={0.04} /></group>
      {Array.from({ length: 12 }, (_, i) => <M key={i} g={ball} m={mat(["#fff3e0", "#f2a6a0", "#d9b98c"][i % 3], 0.6)} p={[(rnd(i) - 0.5) * 4, 0.0, rnd(i + 0.4) * 3 - 1.5]} s={[0.035, 0.018, 0.028]} />)}
    </>
  );
};

export const MellowGulaNisan: React.FC<FilmProps> = (props) => {
  const { width, height } = useVideoConfig();
  const { t } = useTime(props.music);
  const font = useFont();
  const data = useRocketbox([DR], CLIPS);
  const L = Object.fromEntries(props.words.map((l) => [l.id, l]));
  if (!L.l10) return null;
  const at = (id: string, word: string) => L[id].words.find((w) => w.w.toLowerCase().startsWith(word))!.s;
  /** mouth 0..1 while this line's words are spoken */
  const say = (id: string) => { const w = L[id].words.find((x) => t >= x.s && t < x.e); return w ? 0.25 + 0.75 * Math.abs(Math.sin((t - w.s) * 13)) * Math.min(1, (w.e - t) * 14) : 0; };

  const c2 = L.l1.end + 0.2, c3 = L.l3.start - 0.45, c4 = L.l3.end + 0.3, c5 = L.l5.start - 0.25, react = at("l5", "tapi") - 0.25;
  const c6 = L.l5.end + 0.25, c6b = at("l6", "mellow") - 0.1, c7 = L.l6.end + 0.65, turn = at("l7", "jadi"), c8 = L.l8.start - 0.35, c9 = L.l9.start - 0.25;
  const gula = at("l9", "cari") - 0.1, gulaEnd = at("l9", "itu") - 0.05, c10 = L.l9.end + 0.35, end = props.project.seconds;
  const shot = (a: number, b: number) => t >= a && t < b;
  const mix = (a: number, b: number, p: V3, q: V3) => p.map((v, i) => lerp(v, q[i], easeInOut(prog(t, a, b)))) as V3;

  const scratch = Math.sin(t * 24);
  const lick = Math.max(0, Math.sin(prog(t, at("l6", "kucing") + 0.35, at("l6", "kucing") + 0.95) * Math.PI));
  let cam: { at: V3; to: V3; fov: number } = { at: [0, 1, 4], to: [0, 0.7, 0], fov: 32 };
  let set: React.ReactNode = null, bg = "#8fc3b6";

  if (t < c2) {
    const close = t >= at("l1", "kulit") - 0.15;
    cam = close ? { at: mix(at("l1", "kulit"), c2, [1.1, 1.0, 3.1], [0.95, 0.98, 2.75]), to: [0.02, 0.66, 0.5], fov: 32 } : { at: mix(0, 3.5, [0.25, 1.0, 3.7], [0.1, 0.95, 3.0]), to: [0, 0.58, 0], fov: 32 };
    set = <><Rumah t={t} />
      <Kucing coat={MELLOW} t={t} position={[0, 0.03, 0.5]} ry={close ? 0.25 : 0} head={[0.05, 0, close ? 0.12 : -0.2 + scratch * 0.03]} brow={0.9} blink={close ? undefined : 0.35 + 0.3 * Math.abs(Math.sin(t * 3))}
        armL={close ? [-1.25, 0, -0.75 + scratch * 0.12] : [0, 0, 0.3]} armR={close ? [0, 0, -0.35] : [0, 0, -2.72 + scratch * 0.17]} scales={0.25 + 0.75 * prog(t, 2.4, at("l1", "bersisik") + 0.2)} open={close ? 0.15 : 0.3 + scratch * 0.1} /></>;
  } else if (t < c3) {
    const k = t - c2; bg = "#a9dcf5";
    cam = { at: [lerp(0.9, 0.6, k / 2.4), 1.15, 5.2], to: [0, 1.65, -1], fov: 40 };
    set = <><HospitalLuar k={k} /><Kucing coat={MELLOW} t={t} position={[0, 0.02, 1.6 - k * 0.85]} ry={Math.PI} walk={k * 11.5} scales={1} /></>;
  } else if (t < c4) {
    bg = "#e9f5f3";
    const me = t > at("l3", "mungkin") + 0.45;
    cam = me ? { at: mix(at("l3", "mungkin"), c4, [0.15, 1.45, 2.7], [0.2, 1.42, 2.35]), to: [0.62, 1.22, 0], fov: 32 } : { at: mix(c3, c4, [0.3, 1.5, 5.6], [0.2, 1.5, 5.0]), to: [0.16, 1.05, 0], fov: 33 };
    set = <>{data && <Klinik t={t} data={data} l3={L.l3.start} talk={say("l3")} />}
      <Kucing coat={MELLOW} t={t} position={[0.62, 0.66, 0]} ry={me ? -0.35 : -0.6} sit scales={1} head={me ? [0, -0.1 + Math.sin(t * 2) * 0.1, 0.22] : [-0.2, -0.3, 0]} brow={me ? 0.2 : 0.9} blink={me ? 0.35 : undefined} armL={[-0.5, 0, 0.12]} armR={[-0.5, 0, -0.12]} /></>;
  } else if (t < c6) {
    const mel = shot(react, at("l5", "buat") - 0.1), mum = t >= c5 && !mel;
    cam = !mum && !mel ? { at: mix(c4, c5, [0.2, 1.1, 5.6], [0, 1.05, 5.0]), to: [0.02, 0.68, 0.4], fov: 32 }
      : mel ? { at: mix(react, react + 1, [0.35, 1.05, 2.9], [0.25, 1.03, 2.7]), to: [-0.38, 0.76, 0.4], fov: 32 }
        : { at: mix(c5, c6, [-0.35, 1.1, 3.2], [-0.15, 1.08, 2.75]), to: [0.42, 0.84, 0.4], fov: 32 };
    const come = easeOut(prog(t, c4, c4 + 1.1));
    set = <><Rumah t={t} petang />
      <Kucing coat={MELLOW} t={t} position={[lerp(-1.3, -0.4, come), 0.03, 0.4]} ry={lerp(1.5, 0.75, prog(t, c4 + 0.8, c4 + 1.3))} walk={come < 0.99 ? come * 13 : undefined} scales={1}
        head={[mel ? -0.05 : 0.1, 0.1, mel ? 0.12 : 0]} brow={1} wide={mel ? 0.6 : 0} open={shot(L.l4.start + 1.2, L.l4.end) ? Math.abs(Math.sin(t * 9)) * 0.7 : mel ? 0.25 : 0} armL={come < 0.99 ? undefined : [-0.9 + Math.sin(t * 6) * 0.12, 0, 0.1]} armR={come < 0.99 ? undefined : [-0.9 - Math.sin(t * 6) * 0.12, 0, -0.1]} />
      <Kucing coat={MAK} mak t={t} position={[0.42, 0.03, 0.4]} ry={-0.6} size={1.12} open={say("l5")} brow={0.6} head={[0.06 + Math.sin(t * 2.3) * 0.04, shot(at("l5", "sebenarnya") - 0.1, at("l5", "rahsia") + 0.2) ? 0.35 + Math.sin(t * 3) * 0.2 : 0, 0.05]}
        armL={[-0.3, 0, 0.3]} armR={t > at("l5", "tapi") ? [-1.1 + Math.sin(t * 5) * 0.12, 0, 0.2] : [-1.15, 0, 0.62]} /></>;
  } else if (t < c6b) {
    // the report slides in, then the camera reads it
    const k = pop(t, c6 + 0.1, 1.2, 6);
    cam = { at: mix(c6, c6b, [0, 1.1, 3.6], [0, 1.0, 3.3]), to: [0, 0.8, 0.7], fov: 32 };
    set = <><Rumah t={t} /><Kucing coat={MELLOW} t={t} position={[0, 0.03, 0.0]} scales={1} wide={0.7} brow={0.8} /><Pic map={report()} s={[0.66, 0.88]} p={[0, lerp(-0.4, 0.97, k), 0.75]} r={[-0.06, Math.sin(t * 1.5) * 0.05, 0.02]} />
      {[-1, 1].map((s) => <M key={s} g={ball} m={mat(MELLOW.pale, 0.95)} p={[s * 0.33, lerp(-0.6, 0.75, k), 0.77]} s={[0.055, 0.06, 0.05]} />)}</>;
  } else if (t < c7) {
    const hit = at("l6", "cicak");
    const fly: V3 = [0.13 + Math.sin(t * 7) * 0.02, 0.745 + Math.sin(t * 11) * 0.015, 1.13];
    cam = { at: mix(c6b, hit + 0.3, [1.5, 1.0, 3.1], [1.9, 0.95, 2.6]), to: [0.02, 0.72, 0.6], fov: 32 };
    set = <><Rumah t={t} /><Kucing coat={MELLOW} t={t} position={[0, 0.03, 0.4]} ry={0.05} scales={1} wide={clamp(pop(t, hit))} brow={0.8} open={t > hit ? 0.55 : 0.2} tongue={lick} head={[0, t > hit ? 0 : -0.15, 0]} armL={[-0.5, 0, 0.5]} armR={[-0.5, 0, -0.5]} />
      {lick < 0.9 && t < at("l6", "kucing") + 0.66 && <group position={fly}><M g={ball} m={mat("#25252c", 0.4)} s={[0.016, 0.014, 0.02]} />{[-1, 1].map((s) => <M key={s} g={ball} m={mat("#dfeaf5", 0.2)} p={[s * 0.017, 0.012, 0]} r={[0, 0, s * (0.5 + Math.sin(t * 90) * 0.5)]} s={[0.018, 0.003, 0.009]} />)}</group>}</>;
  } else if (t < c10) {
    bg = "linear-gradient(#0b1033, #2b2f6b 60%, #4b4a8c)";
    const wolf = t > turn + 0.75 ? 1 : 0, power = prog(t, turn - 0.7, turn + 0.7) * (1 - wolf), shake = power * 0.02;
    const rise = easeOut(prog(t, c7, turn - 0.5));
    const g = shot(gula, gulaEnd), mum = t >= c9;
    const j: V3 = [Math.sin(t * 61) * shake, Math.sin(t * 73) * shake, 0];
    if (g) { bg = "radial-gradient(circle at 50% 42%, #ffdf8a, #e0813a 60%, #7c3516)"; cam = { at: [0, 0.55, 2.3], to: [0, -0.12, 0], fov: 32 }; }
    else if (mum) cam = t < gula ? { at: mix(c9, gula, [-0.2, 1.05, 5.2], [-0.1, 1.05, 4.7]), to: [0.05, 0.7, 0], fov: 32 } : { at: mix(gulaEnd, c10, [0.0, 1.05, 2.8], [0.1, 1.02, 2.4]), to: [0.46, 0.84, 0], fov: 32 };
    else if (t >= c8) cam = { at: mix(c8, c9, [0.1, 0.95, 2.9], [0, 0.92, 2.3]), to: [0, 0.74, 0], fov: 32 };
    else if (wolf) cam = { at: mix(turn + 0.7, c8, [0, 0.9, 2.6], [0.05, 0.85, 3.4]), to: [0, 0.75, 0], fov: 34 };
    else cam = { at: mix(c7, turn, [0, 0.95, 5.2], [0, 0.75, 3.7]).map((v, i) => v + j[i]) as V3, to: [0, lerp(1.45, 1.1, prog(t, c7, turn)), 0], fov: 36 };
    set = g ? <><hemisphereLight args={["#fff3da", "#c9803c", 1.6]} /><Sun from={[2, 4, 3]} size={1.5} /><Gula t={t} k={pop(t, gula + 0.05)} /></>
      : <><Malam t={t} rise={rise} beam={power} />
        {mum ? <><Kucing coat={MELLOW} t={t} position={[-0.38, 0, 0]} ry={0.7} wolf={1} scales={0.5} wide={0.5} brow={1} open={0.12} armL={[-0.7, 0, 0.1]} armR={[-0.7, 0, -0.1]} />
          <Kucing coat={MAK} mak t={t} position={[0.45, 0, 0]} ry={-0.45} size={1.12} open={say("l9")} brow={t > gulaEnd ? -0.5 : 0.3} head={[Math.sin(t * 4) * 0.05, 0, 0.04]} armR={[0, 0, -0.35]} armL={t < gula ? [-0.35, 0, 1.75 + Math.sin(t * 6) * 0.06] : [-1.5 + Math.sin(t * 8) * 0.13, 0, 0.1]} /></>
          : <Kucing coat={MELLOW} t={t} wolf={wolf} ry={t < turn - 0.9 ? Math.PI : lerp(Math.PI, 0, easeInOut(prog(t, turn - 0.9, turn - 0.2)))} position={[0, power * 0.16, 0]} scales={wolf ? 0.5 : 1} wide={t >= c8 ? 1 : power} brow={t >= c8 ? 1 : wolf ? -0.9 : 0.6}
            open={t >= c8 ? say("l8") * 1.2 + 0.1 : wolf ? 0.85 : power} head={wolf && t < c8 ? [-0.38, 0, 0] : [0, t >= c8 ? Math.sin(t * 14) * 0.07 : 0, 0]}
            armL={t >= c8 ? [-0.3, 0, 2.35 + Math.sin(t * 18) * 0.08] : wolf ? [-0.4, 0, 1.2] : [0, 0, 0.25 + power * 0.9]} armR={t >= c8 ? [-0.3, 0, -2.35 + Math.sin(t * 18) * 0.08] : wolf ? [-0.4, 0, -1.2] : [0, 0, -0.25 - power * 0.9]} />}
        {power > 0 && <Pic map={halo("#7f9dff")} s={[2.6, 2.6]} p={[0, 0.7, -0.45]} glow o={power} />}</>;
  } else {
    bg = "linear-gradient(#5f86c9, #ffb27a 55%, #ffd9a0)";
    const k = t - c10;
    cam = { at: mix(c10, end, [0.2, 1.0, 5.2], [0, 1.5, 5.8]), to: mix(c10, end, [0, 0.85, 0], [0, 1.25, -3]), fov: 38 };
    set = <><Pantai t={t} /><Kucing coat={MELLOW} t={t} position={[-0.3, 0.0, 2.0 - k * 0.72]} ry={Math.PI} walk={k * 9.8} wolf={1} scales={0.5} bundle armR={[-2.2, 0, 0.1]} /></>;
  }

  const flash = clamp(1 - Math.abs(t - turn - 0.75) / 0.22), title = pop(t, L.l10.end + 0.15, 1.6, 7);
  return (
    <AbsoluteFill style={{ background: bg }}>
      {data && font && (
        <ThreeCanvas width={width} height={height} shadows camera={{ fov: 32, near: 0.1, far: 120 }} gl={{ antialias: true, alpha: true }}>
          <Cam {...cam} />
          {set}
        </ThreeCanvas>
      )}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, transparent 55%, rgba(10,5,20,.38))" }} />
      <AbsoluteFill style={{ background: "#eef2ff", opacity: flash }} />
      {t > L.l10.end && <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, fontFamily: FONT, transform: `scale(${title})`, transformOrigin: "50% 25%" }}>
        <div style={{ background: "#7c3516", color: "#fff1cf", fontWeight: 800, fontSize: 104, lineHeight: 1, padding: "26px 48px 34px", borderRadius: 34, textAlign: "center" }}>BERSAMBUNG...</div>
        <div style={{ marginTop: 22, background: "#fff1cf", color: "#7c3516", fontWeight: 750, fontSize: 50, padding: "12px 34px 18px", borderRadius: 24 }}>Jumpa ke gula nisan tu?</div>
      </AbsoluteFill>}
      <Captions {...props} t={t} />
      <div style={{ position: "absolute", top: 150, right: 50, fontFamily: FONT, fontWeight: 700, fontSize: 32, color: "#fff", opacity: 0.85, textShadow: "0 0 3px #000, 0 0 8px rgba(0,0,0,.75), 0 2px 5px rgba(0,0,0,.7)" }}>@syifaa_afifah26</div>
    </AbsoluteFill>
  );
};

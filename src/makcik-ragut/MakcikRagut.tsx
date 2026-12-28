// "Makcik kena ragut": eight shots in real places. Each shot has its own local space: origin on the road, camera looking towards -z at the landmark.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useEffect, useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Captions } from "../lib/Captions";
import { clamp, easeInOut, easeOut, FONT, lerp, pop, prog, rnd, useFont, useTime, type FilmProps } from "../lib/film";
import { Matahari, Peta, PetaKredit, type PetaData } from "../lib/Peta";
import { Person, useRocketbox, type Reach, type Rocketbox } from "../lib/Rocketbox";
import petaling from "../../projects/makcik-ragut/peta/petaling-street.json";
import trx from "../../projects/makcik-ragut/peta/trx.json";
import klcc from "../../projects/makcik-ragut/peta/klcc.json";
import hospital from "../../projects/makcik-ragut/peta/hospital-putrajaya.json";
import putra from "../../projects/makcik-ragut/peta/masjid-putra.json";
import { Asap, Beg, Gerai, Gerbang, Hospital, Jalan, Kon, KotakElektrik, Lampu, Parcel, Pokok, Serpihan, Tanglung, Topi, Van } from "./Alat";
import { Kapal, Kereta, Lori, Motor, Teks } from "./Kenderaan";

type V3 = [number, number, number];
type S = { u: number; t: number; d: Rocketbox };
const WHO = { makcik: "Female_Adult_06", peragut: "Male_Adult_18", myvi: "Male_Adult_08", lori: "Male_Adult_14", jt: "Male_Adult_06", polis: "Police_Male_03", askar: "Military_Male_05", pilot: "Pilot_Male_01" };
const CLIPS = ["f_walk_neutral_01", "f_run_neutral_01", "f_gestic_talk_femalestressed_01", "m_run_fast_01", "m_gestic_talk_angry_01", "m_gestic_talk_angry_02", "m_gestic_talk_nervous_01", "m_gestic_shrug_01", "m_gestic_listen_sad_01", "m_gestic_listen_deny_01", "m_sit_chair_idle_neutral_01", "m_idle_neutral_01"];
const TAKUT = { AK_25_JawOpen: 0.45, AK_03_BrowInnerUp: 0.9, AK_21_EyeWideLeft: 0.8, AK_22_EyeWideRight: 0.8 };
const MARAH = { AK_01_BrowDownLeft: 1, AK_02_BrowDownRight: 1, AK_30_MouthFrownLeft: 0.6, AK_31_MouthFrownRight: 0.6 };
const SEDIH = { AK_03_BrowInnerUp: 1, AK_30_MouthFrownLeft: 1, AK_31_MouthFrownRight: 1, AK_19_EyeSquintLeft: 0.3, AK_20_EyeSquintRight: 0.3 };

const Kamera: React.FC<{ at: V3; to: V3; fov?: number; shake?: number; t: number; roll?: number }> = ({ at, to, fov = 50, shake = 0, t, roll = 0 }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const n = (k: number) => Math.sin(t * (1.1 + k * 0.37) * 2 + k * 5) * 0.012 + Math.sin(t * 61 + k * 9) * shake; // hand-held
  c.fov = fov;
  c.setViewOffset(1080, 1920, 0, 135, 1080, 1920); // action sits above the subtitles
  c.position.set(at[0] + n(1), at[1] + n(2), at[2] + n(3));
  c.lookAt(to[0] + n(4), to[1] + n(5), to[2]);
  c.rotateZ(roll + Math.sin(t * 47) * shake * 0.25);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  return null;
};
const Pantulan: React.FC = () => {
  const { gl, scene } = useThree();
  const tex = useMemo(() => new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture, [gl]);
  scene.environment = tex;
  scene.environmentIntensity = 0.32;
  useEffect(() => () => { scene.environment = null; }, [scene]);
  return null;
};

/** The real city, turned so that `toward` (map x, z) lies straight ahead and `spot` is the origin. */
const Tempat: React.FC<{ data: unknown; spot: [number, number]; toward: [number, number]; highlight?: (string | number)[]; tingkap?: boolean | "biasa"; hot?: string; hide?: (number | string)[]; ground?: string; children?: React.ReactNode }> =
  ({ data, spot, toward, highlight, hot = "#c3ced6", hide, tingkap = true, ground = "#b9ae9a", children }) => (
    <group rotation-y={Math.atan2(toward[0], -toward[1])} position-y={-0.43 /* map roads are drawn at 0.4 */}>
      <group position={[-spot[0], 0, -spot[1]]}>
        <Peta data={data as PetaData} tingkap={tingkap} highlight={highlight} hide={hide} colors={{ ground, road: "#5a5c61", path: "#c2b8a6", highlight: hot, green: "#8fb572", building: "#ffffff" }} />
        {children}
      </group>
    </group>
  );
const Cahaya: React.FC<{ from?: V3; size?: number; fog?: [string, number, number]; at?: V3 }> = ({ from = [0.5, 0.72, 0.62], size = 26, fog = ["#e6e3d8", 350, 1900], at }) => (
  <>
    <fog attach="fog" args={fog} />
    <hemisphereLight args={["#dcebff", "#a58560", 0.8]} />
    <Matahari from={from} size={size} at={at} intensity={2.5} />
  </>
);
const TiangLampu: React.FC<{ x: number; n?: number; gap?: number; off?: number }> = ({ x, n = 5, gap = 16, off = 0 }) => <>{Array.from({ length: n }, (_, i) => <group key={i} position={[0, 0.1, 4 - i * gap + off]}><Lampu position={[-x, 0, 0]} /><Lampu flip position={[x, 0, -6]} /></group>)}</>;

const Penunggang: React.FC<{ d: Rocketbox; t: number; who: string; face?: Record<string, number>; beg?: boolean; topi?: string; free?: number }> = ({ d, t, who, face, beg, topi, free = 0 }) => {
  const y = 0.32, z = -0.32, L = (x: number, a: number, b: number): V3 => [x, a - y, b - z];
  const up = (s: number): V3 => [s * 0.75, 1.55 + 0.1 * Math.sin(t * 14 + s), 0.35];
  const mixv = (a: V3, b: V3): V3 => a.map((v, i) => lerp(v, b[i], free)) as V3;
  const reach: Reach[] = [
    { limb: "L_arm", at: mixv(L(0.33, 1.05, 0.33), up(1)) }, { limb: "R_arm", at: mixv(L(-0.33, 1.05, 0.33), up(-1)) },
    { limb: "L_leg", at: L(0.21 + free * 0.3, 0.36, 0.08 + free * 0.3), pole: [0.35, 0.4, 1] }, { limb: "R_leg", at: L(-0.21 - free * 0.3, 0.36, 0.08 - free * 0.2), pole: [-0.35, 0.4, 1] },
  ];
  return <Person data={d} avatar={who} t={t} moves={[{ clip: "m_sit_chair_idle_neutral_01", at: 0 }]} position={[0, y, z]} reach={reach} face={face}
    hold={[...(beg ? [{ bone: "Bip01_L_Hand", node: <group rotation-x={0.5 + 0.3 * Math.sin(t * 17)}><Beg /></group> }] : []), ...(topi ? [{ bone: "Bip01_Head", node: <Topi color={topi} /> }] : [])]} />;
};

// 1. Petaling Street: he runs past and takes the bag
const Ragut: React.FC<S> = ({ u, t, d }) => {
  const grab = 1.62, after = Math.max(0, u - grab), mz = -3 + 1.3 * Math.min(u, grab) + 1.5 * Math.max(0, after - 0.35), k = clamp((u - grab + 0.3) / 0.3);
  const pz = -0.85 + 4.9 * (u - grab), px = lerp(-0.72, -0.3, easeInOut(clamp(after / 0.7)));
  return (
    <>
      <Kamera t={t} at={[0.75 - 0.25 * prog(u, 0, 2.7), 1.5, 5.0 - 0.7 * easeInOut(prog(u, 0, 1.5)) + 2.4 * easeInOut(prog(u, 1.45, 2.7))]} to={[-0.1, 1.42 + 0.25 * (1 - prog(u, 0, 1.2)), -2]} fov={48} shake={u > grab ? 0.012 * Math.exp(-after * 3) : 0} />
      <Cahaya size={20} fog={["#eadfca", 60, 700]} />
      <Tempat data={petaling} spot={[8, 52]} toward={[-14, -94]} hide={[1396185860, 1414219441, 1414219442, 1414219443, 1414219444]} />
      <Jalan w={5} walk={1.6} length={90} />
      <Tanglung t={t} rows={7} w={8.4} from={-19} />
      <Gerbang text="PETALING STREET" position={[0, 0, -15]} scale={0.86} />
      {Array.from({ length: 8 }, (_, i) => <group key={i}><Gerai color={["#c62f2f", "#2f6fae", "#e0a02a", "#35865a"][i % 4]} seed={i} position={[-3.55, 0.12, -1.2 - i * 3.6]} rotation-y={Math.PI / 2} /><Gerai color={["#2f6fae", "#e0a02a", "#35865a", "#c62f2f"][i % 4]} seed={i + 20} position={[3.55, 0.12, -2.6 - i * 3.6]} rotation-y={-Math.PI / 2} /></group>)}
      <Person data={d} avatar={WHO.makcik} t={u} position={[0.15, 0.03, mz]} rotation-y={0.12 - 0.3 * k} face={u > grab - 0.15 ? TAKUT : { AK_44_MouthSmileLeft: 0.35, AK_45_MouthSmileRight: 0.35 }}
        moves={[{ clip: "f_walk_neutral_01", at: 0 }, { clip: "f_gestic_talk_femalestressed_01", at: grab, fade: 0.2 }, { clip: "f_run_neutral_01", at: grab + 0.4, fade: 0.25 }]}
        reach={[{ limb: "R_arm", at: [-0.42, 1.38, 0.62], k: clamp(after / 0.16) }, { limb: "L_arm", at: [0.3, 1.62, 0.5], k: clamp(after / 0.25) }]}
        hold={u < grab ? [{ bone: "Bip01_R_Hand", node: <Beg /> }] : []} />
      <Person data={d} avatar={WHO.peragut} t={u} position={[px, 0.03, pz]} rotation-y={0.12 * clamp(after / 0.3)} moves={[{ clip: "m_run_fast_01", at: 0 }]} face={{ ...MARAH, AK_44_MouthSmileLeft: 0.8, AK_45_MouthSmileRight: 0.8 }}
        reach={[{ limb: "L_arm", at: lerp3([0.42, 0.95, 0.35], [0.3, 1.45, 0.45], clamp(after / 0.3)), k }]} hold={u >= grab ? [{ bone: "Bip01_L_Hand", node: <Beg /> }] : []} />
    </>
  );
};
const lerp3 = (a: V3, b: V3, k: number) => a.map((v, i) => lerp(v, b[i], k)) as V3;

// 2. Jalan Sultan, Merdeka 118 behind: away on the motorbike
const Lari: React.FC<S> = ({ u, t, d }) => {
  const v = 13, x = 0.35 * Math.sin(u * 3.1), lean = -0.13 * Math.cos(u * 3.1), go = u * v;
  return (
    <>
      <Kamera t={t} at={[1.5 - 0.7 * prog(u, 0, 2.6), 0.95, 5.3 - 1.7 * easeInOut(prog(u, 0.2, 2.4))]} to={[0.1, 1.75, -1]} fov={56} shake={0.007} roll={0.035 * Math.sin(u * 2.4)} />
      <Cahaya size={22} fog={["#e6e3d8", 200, 1500]} />
      <Tempat data={petaling} spot={[-25 - go * 0.98, 103.5 - go * 0.09]} toward={[1, 0.3]} highlight={["Merdeka"]} hot="#b9cbd8" />
      <Jalan w={7} walk={2} length={120} scroll={-go} />
      <group position={[0, 0, -(go % 16)]}><TiangLampu x={4.4} n={6} off={32} />{[0, 1, 2, 3, 4, 5].map((i) => <Pokok key={i} seed={i} s={0.9} position={[5.3 * (i % 2 ? 1 : -1), 0.1, 26 - i * 16]} />)}</group>
      <group position={[x, 0, 0]} rotation={[-0.06 * (1 - prog(u, 0, 0.7)), 0.05 * Math.cos(u * 3.1), lean]}>
        <Motor color="#1f4fa3" plate="LARI 1" spin={go / 0.28} />
        <Penunggang d={d} t={t} who={WHO.peragut} beg face={{ AK_44_MouthSmileLeft: 1, AK_45_MouthSmileRight: 1, AK_25_JawOpen: 0.25 }} />
      </group>
      <Asap t={u + 0.6} position={[0.15, 0.35, -1]} color="#cfcfcf" size={0.45} life={0.6} alpha={0.35} />
      <Person data={d} avatar={WHO.makcik} t={u} position={[-1.3, 0.03, -3.2 - u * 3.4]} rotation-y={0.12} face={TAKUT} moves={[{ clip: "f_run_neutral_01", at: 0 }]}
        reach={[{ limb: "R_arm", at: [-0.3, 1.85 + 0.12 * Math.sin(u * 13), 0.35] }, { limb: "L_arm", at: [0.3, 1.85 + 0.12 * Math.cos(u * 13), 0.35] }]} />
    </>
  );
};

// 3. TRX: into the back of the Bezza
const Langgar: React.FC<S> = ({ u, t, d }) => {
  const hit = 0.72, a = Math.max(0, u - hit), slow = a * 0.62, push = 0.9 * easeOut(clamp(a / 0.9)), rear = -1.5;
  const mx = u < hit ? rear - 0.95 - 13 * (hit - u) : rear - 0.95 + push * 0.8;
  const fly: V3 = [rear - 0.9 + 4.6 * slow, 0.32 + 6.1 * slow - 4.4 * slow * slow, 0.05];
  return (
    <>
      <Kamera t={t} at={[-0.3 + 0.5 * prog(u, 0, 2), 1.25, 10.6 - 1.7 * easeOut(prog(u, 0.6, 1.4))]} to={[0.15, 2.9, 0]} fov={55} shake={0.07 * Math.exp(-a * 4.5) * (a > 0 ? 1 : 0)} />
      <Cahaya size={22} fog={["#dfe6ea", 350, 1800]} />
      <Tempat data={trx} spot={[-88, 283]} toward={[168, -247]} highlight={["Exchange 106"]} hot="#a9c3d6" />
      <Jalan w={8} length={120} rotation-y={Math.PI / 2} />
      {[-9, -3.6, 4.2, 10].map((x, i) => <Pokok key={x} seed={i + 3} position={[x, 0.1, -5.9]} />)}
      <Lampu position={[1.6, 0.1, -4.6]} /><Lampu position={[-12, 0.1, -4.6]} />
      <group position={[0.55 + push, 0.05 * Math.abs(Math.sin(a * 13)) * Math.exp(-a * 3), 0]} rotation={[0, 0, 0.07 * Math.sin(a * 11) * Math.exp(-a * 3)]}>
        <Kereta kind="bezza" color="#c9ced4" plate="BEZZA" rotation-y={Math.PI / 2 - 0.12} spin={push / 0.3} brake={a > 0 ? 3 : 0.8} crash={a > 0 ? 1 : 0} />
      </group>
      <group position={[mx, 0, 0.15]} rotation-y={Math.PI / 2 - 0.05}>
        <group rotation-x={a > 0 ? 0.62 * Math.sin(clamp(slow / 0.75) * Math.PI) : 0} position-y={a > 0 ? 0.35 * Math.sin(clamp(slow / 0.75) * Math.PI) : 0}>
          <Motor color="#1f4fa3" plate="LARI 1" spin={(u * 13) / 0.28} />
          {a === 0 && <Penunggang d={d} t={t} who={WHO.peragut} beg face={TAKUT} />}
        </group>
      </group>
      {a > 0 && <group position={fly} rotation={[0, Math.PI / 2, 0]}><group rotation-x={slow * 3.3}><group position-y={-0.5}><Penunggang d={d} t={t * 1.4} who={WHO.peragut} beg face={TAKUT} free={easeOut(clamp(slow / 0.18))} /></group></group></group>}
      <Asap t={a > 0 ? slow : -1} burst n={20} size={1} life={1.1} color="#d9d2c4" position={[rear, 0.4, 0.4]} />
      <Serpihan t={a > 0 ? slow : -1} colors={["#c9ced4", "#1f4fa3", "#d11", "#222", "#ffe9a8"]} n={34} size={0.13} speed={5.5} position={[rear, 0.6, 0.3]} />
      <Serpihan t={a > 0 ? slow * 1.4 : -1} colors={["#ffb340", "#fff0b0"]} n={22} size={0.045} speed={7} glow position={[rear, 0.6, 0.4]} seed={50} />
    </>
  );
};

const klccJambatan = (() => { const a = new THREE.Vector2(106, -29), b = new THREE.Vector2(25, 40); return { mid: a.clone().add(b).multiplyScalar(0.5), len: a.distanceTo(b) - 40, rot: -Math.atan2(b.y - a.y, b.x - a.x) }; })();
const KLCC: React.FC<{ spot: [number, number]; toward: [number, number]; hide?: (number | string)[] }> = (p) => (
  <Tempat data={klcc} {...p} highlight={["Berkembar", 137331252, 137396348]} hot="#c6d2da">
    {/* the skybridge is missing in the map data */}
    <mesh position={[klccJambatan.mid.x, 173, klccJambatan.mid.y]} rotation-y={klccJambatan.rot} castShadow><boxGeometry args={[klccJambatan.len, 9, 6]} /><meshStandardMaterial color="#aebcc6" roughness={0.4} /></mesh>
  </Tempat>
);
const AMPANG = { spot: [-214, -112] as [number, number], toward: [279, 117] as [number, number] };

// 4. KLCC: the Bezza itself scolds the Myvi driver
const Marah: React.FC<S> = ({ u, t, d }) => {
  const m = pop(u, 0.75, 1.6, 7), hop = m * Math.abs(Math.sin(u * 8.5)), nod = 0.05 * m * Math.sin(u * 17);
  return (
    <>
      <Kamera t={t} at={[1.15 - 0.35 * prog(u, 0, 2.6), 1.15, 7.2 - 1.1 * easeInOut(prog(u, 0.3, 1.8))]} to={[0.25, 2.35, 0]} fov={58} shake={0.006 * m} />
      <Cahaya size={18} />
      <KLCC {...AMPANG} />
      <Jalan w={9} length={110} />
      <TiangLampu x={5.4} />
      {[0, 1, 2, 3, 4].map((i) => <group key={i}><Pokok seed={i} position={[-6.2, 0.1, -5 - i * 9]} /><Pokok seed={i + 9} position={[6.4, 0.1, -9 - i * 9]} /></group>)}
      <group position={[-0.75, 0.1 * hop, 0.4]} rotation={[nod, 0.42, 0.03 * m * Math.sin(u * 8.5)]}>
        <Kereta kind="bezza" color="#c9ced4" plate="BEZZA" marah={clamp(m)} lamp={0.4 + m * (Math.sin(u * 20) > 0 ? 1.4 : 0.1)} />
        <Asap t={u - 0.7} position={[0.45, 0.95, 1.3]} color="#ffffff" size={0.5} life={0.8} up={1.6} alpha={0.6} n={12} />
        <Asap t={u - 0.8} position={[-0.45, 0.95, 1.3]} color="#ffffff" size={0.5} life={0.8} up={1.6} alpha={0.6} n={12} />
      </group>
      <Kereta kind="myvi" color="#e8b21c" plate="MYVI" position={[2.35, 0, -2.6]} rotation-y={-0.35} />
      <Person data={d} avatar={WHO.myvi} t={u + 2} position={[1.2 + 0.12 * m, 0.03, 2.25]} rotation-y={-0.95} face={TAKUT} moves={[{ clip: "m_gestic_talk_nervous_01", at: 0 }]}
        reach={[{ limb: "L_arm", at: [0.3, 1.5 + 0.05 * Math.sin(u * 9), 0.42], k: clamp(m) }, { limb: "R_arm", at: [-0.3, 1.5 + 0.05 * Math.cos(u * 9), 0.42], k: clamp(m) }]} />
    </>
  );
};

// 5. Same road, a moment earlier: the lorry turns without a signal
const LoriBelok: React.FC<S> = ({ u, t, d }) => {
  const k = prog(u, 0, 2.4), e = easeInOut(k), z = -13 + 11.6 * easeOut(k), x = 1.8 - 1.35 * e, yaw = -0.42 * Math.sin(prog(u, 0.1, 2.3) * Math.PI) ;
  const ring = pop(u, 1.0, 2.4, 8);
  return (
    <>
      <Kamera t={t} at={[1.5, 1.25, 7.4 - 0.7 * k]} to={[-0.55, 2.5, -1]} fov={59} shake={0.004} />
      <Cahaya size={22} />
      <KLCC {...AMPANG} />
      <Jalan w={9} length={110} />
      <TiangLampu x={5.4} />
      {[0, 1, 2, 3, 4].map((i) => <group key={i}><Pokok seed={i} position={[-6.2, 0.1, -5 - i * 9]} /><Pokok seed={i + 9} position={[6.4, 0.1, -9 - i * 9]} /></group>)}
      <Kereta kind="myvi" color="#e8b21c" plate="MYVI" position={[-2.3, 0, -10 + 4.4 * easeOut(prog(u, 0, 1.3))]} rotation={[0.045 * Math.sin(prog(u, 0.2, 1.6) * Math.PI), 0.04, 0]} brake={3} lamp={1.4} spin={3 * easeOut(prog(u, 0, 1.3))} />
      <group position={[x, 0, z]} rotation={[0, yaw, 0.02 * Math.sin(u * 6)]}>
        <Lori spin={z / 0.42}>
          <Person data={d} avatar={WHO.lori} t={u} position={[0.45, 0.68, 1.72]} moves={[{ clip: "m_sit_chair_idle_neutral_01", at: 0 }]} face={{ AK_44_MouthSmileLeft: 0.7, AK_45_MouthSmileRight: 0.7 }}
            reach={[{ limb: "L_arm", at: lerp3([0.18, 0.88, 0.62], [0.5, 1.12, 0.42], easeInOut(prog(u, 1.0, 1.4))) }, { limb: "R_arm", at: [-0.17, 0.9, 0.62] }]} />
          {ring > 0 && <group position={[-0.89, 0.84, 2.95]}>
            <mesh scale={ring}><torusGeometry args={[0.24, 0.032, 10, 40]} /><meshBasicMaterial color="#ff2a2a" toneMapped={false} /></mesh>
            <Teks text="SIGNAL?" w={1.05} h={0.3} bg="#ff2a2a" size={0.72} position={[0.1, 0.52, 0.05]} scale={ring} />
          </group>}
        </Lori>
      </group>
    </>
  );
};

// 6. KLCC again: the parcel man waits for his food
const Lapar: React.FC<S> = ({ u, t, d }) => {
  const near = easeInOut(prog(u, 2.1, 3.3));
  return (
    <>
      <Kamera t={t} at={[lerp(0.9, 0.55, near), lerp(1.3, 1.2, near), lerp(5.9, 4.1, near) - u * 0.05]} to={[lerp(0.05, -0.05, near), lerp(2.0, 1.62, near), 0]} fov={lerp(56, 44, near)} />
      <Cahaya size={16} from={[0.55, 0.7, 0.55]} />
      <KLCC spot={[43, -301]} toward={[22.5, 306.5]} />
      <Jalan w={8} length={120} rotation-y={Math.PI / 2} position={[0, 0, -5.2]} />
      <mesh position={[0, 0.07, 2.4]} receiveShadow><boxGeometry args={[60, 0.14, 7.2]} /><meshStandardMaterial color="#c4bba9" roughness={0.95} /></mesh>
      <group position={[-1.55, 0.02, -2.1]} rotation-y={0.45}><Van /></group>
      {[-8, 5.2, 12].map((x, i) => <Pokok key={x} seed={i + 2} position={[x, 0.1, -10.5]} />)}
      <Lampu position={[3.3, 0.1, -0.8]} flip />
      <Parcel s={0.62} position={[0.2, 0.14, -0.12]} /><Parcel s={0.44} seed={1} position={[0.95, 0.14, -0.2]} rotation-y={0.4} /><Parcel s={0.36} seed={2} position={[0.97, 0.46, -0.2]} rotation-y={-0.2} /><Parcel s={0.5} seed={2} position={[-0.75, 0.14, 0.35]} rotation-y={0.7} />
      <Person data={d} avatar={WHO.jt} t={u + 3} position={[0.2, 0.14, 0.02]} rotation-y={0.12} moves={[{ clip: "m_sit_chair_idle_neutral_01", at: 0 }]} face={SEDIH}
        reach={[{ limb: "L_arm", at: [0.08, 0.83 + 0.02 * Math.sin(u * 5), 0.24], pole: [1, -0.4, -0.2] }, { limb: "R_arm", at: [-0.12, 1.12, 0.36], pole: [-0.6, -1, 0.2] }]}
        hold={[{ bone: "Bip01_R_Hand", node: <mesh position={[0.02, 0.07, 0.03]} rotation={[-0.5, 0.3, 0]} castShadow><boxGeometry args={[0.075, 0.155, 0.01]} /><meshStandardMaterial color="#15161a" roughness={0.2} /></mesh> }]} />
    </>
  );
};

// 7. Putrajaya: the police stop a soldier, and the food rider is stuck behind them
const Tahan: React.FC<S> = ({ u, t, d }) => {
  const stop = easeOut(prog(u, 0.15, 0.5)), step = 0.55 * (1 - easeOut(prog(u, 0, 0.7))), up = easeOut(prog(u, 0.55, 0.95));
  return (
    <>
      <Kamera t={t} at={[0.35 + 0.35 * prog(u, 0, 2.6), 1.45, 6.4 - 0.7 * prog(u, 0, 2.6)]} to={[0, 1.95, -1]} fov={52} />
      <Cahaya size={24} fog={["#e3e9ea", 120, 1200]} />
      <Tempat data={hospital} spot={[145, -42]} toward={[45, -72]} hide={[888033636, 888033638, 888033639]} ground="#b9c79c" />
      <Jalan w={9} length={140} rotation-y={Math.PI / 2} />
      <Hospital position={[0, 0, -15]} />
      {[-11, 9.5, 14].map((x, i) => <Pokok key={x} seed={i + 5} position={[x, 0.1, -8.5]} />)}
      <Kereta kind="bezza" color="#f2f4f6" plate="POLIS" polis={t} position={[-1.7, 0, -2.6]} rotation-y={0.85} />
      {[-1.6, 0.05, 1.7].map((x) => <Kon key={x} position={[x, 0.02, 1.25 + 0.12 * Math.abs(x)]} />)}
      <group position={[1.75, 0, -3.6 + 0.5 * (1 - stop)]} rotation-y={-0.3}><Motor color="#e8641b" plate="LAPAR" box="#f26a21" /><Penunggang d={d} t={t} who={WHO.jt} topi="#f26a21" face={SEDIH} /></group>
      <Person data={d} avatar={WHO.polis} t={u + 1} position={[-0.72, 0.03, 0.35]} rotation-y={1.05} face={{ ...MARAH, AK_25_JawOpen: 0.15 + 0.15 * Math.abs(Math.sin(u * 9)) }} moves={[{ clip: "m_gestic_talk_angry_01", at: 0 }]}
        reach={[{ limb: "R_arm", at: [-0.05, 1.42, 0.62], k: stop, pole: [-1, -0.5, 0] }]} />
      <Person data={d} avatar={WHO.askar} t={u} position={[0.72 + step, 0.03, 0.25]} rotation-y={-0.85} face={TAKUT} moves={[{ clip: "m_idle_neutral_01", at: 0 }]}
        reach={[{ limb: "L_arm", at: [0.42, 1.78, 0.18], k: up, pole: [1, -0.3, 0] }, { limb: "R_arm", at: [-0.42, 1.78, 0.18], k: up, pole: [-1, -0.3, 0] }]} />
    </>
  );
};

// 8. Putra Mosque behind: the pilot refuses, the box smokes, and the camera leaves
const Pilot: React.FC<S> = ({ u, t, d }) => {
  const away = easeInOut(prog(u, 3.55, 5.6)), look = easeInOut(prog(u, 1.55, 2.1)), zap = u - 1.95;
  const near: V3 = [lerp(0.35, -0.2, look), 1.5, lerp(4.6, 6.3, look)], nearTo: V3 = [lerp(0.35, -0.15, look), lerp(1.75, 1.95, look), -1];
  return (
    <>
      <Kamera t={t} at={lerp3(near, [22, 84, 108], away)} to={lerp3(nearTo, [-2, 8, -95], away)} fov={50} shake={zap > 0 && zap < 0.4 ? 0.015 : 0} />
      <Cahaya size={lerp(16, 330, away)} from={[0.55, 0.7, 0.6]} fog={["#f0e2cc", 500, 2200]} at={[0, 0, -100 * away]} />
      <Tempat data={putra} spot={[90, 120]} toward={[-46, -128]} tingkap="biasa" highlight={["Masjid Putra", 265385276, 8518762, 265385280, 265385291, 265385296, 122160150]} hot="#dd8f86" hide={[8518761, 615730749]} ground="#d9c9ae" />
      <mesh rotation-x={-Math.PI / 2} position-y={0.015} receiveShadow><planeGeometry args={[26, 16]} /><meshStandardMaterial color="#c9bda6" roughness={0.95} /></mesh>
      <group>
        <KotakElektrik position={[-0.95, 0, -0.55]} rotation-y={0.3} />
        <Kapal position={[-3.6, 1.0, -3.0]} rotation={[0.1, 0.92, 0.1]} prop={0.6 + 0.05 * Math.sin(u * 20)} />
        <Asap t={u + 1.3} position={[-1.1, 1.5, -0.6]} color="#4a4a4c" size={0.85} life={1.5} up={2.6} n={22} alpha={0.6} />
        {[0, 0.45, 0.95, 1.6].map((o, i) => <Serpihan key={o} t={zap - o} colors={["#ffd34d", "#fff6c9", "#7fd0ff"]} n={26} size={0.05} speed={4} glow seed={i * 31} position={[-0.55, 1.15, -0.15]} />)}
        {zap > 0 && rnd(Math.floor(u * 15)) > 0.55 && away < 0.3 && <pointLight position={[-0.5, 1.2, 0.3]} color="#9fd8ff" intensity={14} distance={6} />}
        <Person data={d} avatar={WHO.pilot} t={u} position={[0.72, 0, 0.35]} rotation-y={-0.12 + 0.12 * Math.sin(u * 5.2) * (1 - look)} face={{ ...MARAH, AK_38_MouthPucker: 0.3 }}
          moves={[{ clip: "m_gestic_listen_deny_01", at: 0 }, { clip: "m_gestic_shrug_01", at: 2.0, loop: false }, { clip: "m_gestic_listen_deny_01", at: 3.6 }]}
          reach={u < 1.9 ? [{ limb: "R_arm", at: [-0.14 + 0.2 * Math.sin(u * 10.5), 1.36, 0.46], k: clamp(u / 0.25) * clamp((1.9 - u) / 0.25), pole: [-1, -0.6, 0] }] : []} />
      </group>
    </>
  );
};

type Babak = { at: number; C: React.FC<S>; tempat?: string; sky: [string, string] };
const BABAK: Babak[] = [
  { at: 0, C: Ragut, tempat: "Petaling Street", sky: ["#79b4dc", "#f4e2c2"] },
  { at: 2.7, C: Lari, sky: ["#6fb0de", "#eee6d6"] },
  { at: 5.33, C: Langgar, tempat: "TRX", sky: ["#5da4da", "#dfe8ee"] },
  { at: 7.27, C: Marah, tempat: "KLCC", sky: ["#67aadc", "#e9e6da"] },
  { at: 9.92, C: LoriBelok, sky: ["#67aadc", "#e9e6da"] },
  { at: 12.27, C: Lapar, sky: ["#67aadc", "#e9e6da"] },
  { at: 17.1, C: Tahan, tempat: "Tepi hospital, Putrajaya", sky: ["#74b3de", "#e6ecec"] },
  { at: 19.62, C: Pilot, tempat: "Putrajaya", sky: ["#8fbfe0", "#f7dfc0"] },
];

const LabelTempat: React.FC<{ text: string; u: number }> = ({ text, u }) => {
  const k = pop(u, 0.05, 1.8, 9), out = 1 - prog(u, 1.75, 1.95);
  return out <= 0 ? null : (
    <div style={{ position: "absolute", left: 60, top: 250, display: "flex", alignItems: "center", gap: 16, background: "#fff", color: "#15171c", borderRadius: 18, padding: "12px 28px 14px 20px", fontFamily: FONT, fontWeight: 800, fontSize: 46, transform: `translateX(${(k - 1) * 260}px)`, opacity: Math.min(clamp(k * 1.5), out) }}>
      <svg width={36} height={46} viewBox="0 0 36 46"><path d="M18 1C8.6 1 1 8.5 1 17.8 1 30 18 45 18 45s17-15 17-27.200C35 8.500 27.400 1 18 1Z" fill="#d3202a" /><circle cx={18} cy={17.500} r={6.500} fill="#fff" /></svg>{text}
    </div>
  );
};
/** An invented food-order card: no real app is copied. */
const KadPesanan: React.FC<{ u: number }> = ({ u }) => {
  const k = pop(u, 2.55, 1.7, 8), min = Math.round(15 + 984 * easeInOut(prog(u, 2.9, 4.3)));
  return u < 2.5 ? null : (
    <div style={{ position: "absolute", left: 60, top: 260, width: 800, background: "#fff", borderRadius: 36, overflow: "hidden", fontFamily: FONT, color: "#1c1c1f", transform: `translateY(${(1 - k) * -420}px) rotate(${(1 - k) * -4}deg)`, boxShadow: "0 24px 60px rgba(0,0,0,.3)" }}>
      <div style={{ background: "#ee5a24", color: "#fff", fontWeight: 800, fontSize: 44, padding: "20px 36px 24px" }}>Pesanan makanan</div>
      <div style={{ padding: "22px 36px 32px" }}>
        <div style={{ fontSize: 36, fontWeight: 600 }}>Sampai dalam</div>
        <div style={{ fontSize: 104, fontWeight: 800, lineHeight: 1.05, color: min > 60 ? "#d3202a" : "#1c1c1f", fontVariantNumeric: "tabular-nums" }}>{min} minit</div>
        <div style={{ height: 16, borderRadius: 8, background: "#eee", marginTop: 16 }}><div style={{ width: `${62 - 50 * prog(u, 2.9, 4.3)}%`, height: 16, borderRadius: 8, background: "#ee5a24" }} /></div>
      </div>
    </div>
  );
};

export const MakcikRagut: React.FC<FilmProps> = (props) => {
  const { width, height } = useVideoConfig();
  const { t } = useTime(props.music);
  const font = useFont();
  const d = useRocketbox(Object.values(WHO), CLIPS);
  const i = BABAK.findLastIndex((b) => t >= b.at - 1e-6), b = BABAK[Math.max(0, i)], u = t - b.at;
  const mark = (props.project as { watermark?: string }).watermark;
  const flash = i > 0 ? Math.max(0, 1 - u / 0.1) * 0.35 : 0;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${b.sky[0]}, ${b.sky[1]} 72%)` }}>
      {d && font && (
        <ThreeCanvas key={i} width={width} height={height} shadows camera={{ fov: 50, near: 0.2, far: 4000 }} gl={{ antialias: true, alpha: true, logarithmicDepthBuffer: true }} style={{ filter: "contrast(1.06) saturate(1.12)" }}>
          <Pantulan />
          <b.C u={u} t={t} d={d} />
        </ThreeCanvas>
      )}
      <AbsoluteFill style={{ background: "radial-gradient(120% 75% at 50% 45%, transparent 60%, rgba(10,12,25,.38))" }} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      {b.tempat && <LabelTempat text={b.tempat} u={u} />}
      {b.C === Lapar && <KadPesanan u={u} />}
      {mark && <div style={{ position: "absolute", top: 170, right: 54, fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "rgba(255,255,255,.75)", textShadow: "0 1px 6px rgba(0,0,0,.45)" }}>{mark}</div>}
      <Captions {...props} t={t} />
      <PetaKredit color="rgba(255,255,255,.85)" />
    </AbsoluteFill>
  );
};

// Every tool in one short film: OpenStreetMap city, Rocketbox person, voice, music and SFX. A pattern to copy.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Captions } from "../lib/Captions";
import { easeInOut, prog, track, useFont, useTime, type FilmProps } from "../lib/film";
import { Matahari, Peta, PetaKredit, type PetaData } from "../lib/Peta";
import { Person, useRocketbox } from "../lib/Rocketbox";
import raw from "../../projects/ujian-gabungan/peta/masjid-putra.json";

const peta = raw as unknown as PetaData;
const WHO = "Male_Adult_17";
const MOVES = [{ clip: "m_idle_neutral_01", at: 0 }, { clip: "m_claphands_01", at: 5.2 }];
const SPOT: [number, number, number] = [90, 0.05, 120];

const Camera: React.FC<{ at: number[]; to: number[] }> = ({ at, to }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(at[0], at[1], at[2]);
  camera.lookAt(to[0], to[1], to[2]);
  camera.updateMatrixWorld();
  return null;
};

export const UjianGabungan: React.FC<FilmProps> = (props) => {
  const { width, height } = useVideoConfig();
  const { t } = useTime(props.music);
  const font = useFont();
  const data = useRocketbox([WHO], MOVES.map((m) => m.clip));
  const [x, y, z] = SPOT;
  // the last shot looks past him to the mosque, so the whole descent stays on that line
  // two moves joined by one ease: track() would swing through the ground after so fast a descent
  const near = easeInOut(prog(t, 3.2, 5.2));
  const aerial = track(t, [[0, 470, 430, 560, 0, 0, 0], [5.2, 300, 210, 380, 20, 20, 15]]);
  const close = track(t, [[3.2, x + 4.6, 1.5, z + 6.6, x - 0.5, 2.3, z - 0.6], [9, x + 3.5, 1.5, z + 5.2, x - 0.5, 2.2, z - 0.6]]);
  const c = aerial.map((v, i) => v + (close[i] - v) * near);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#8fc7e8, #fbe6c4)" }}>
      {data && font && (
        <ThreeCanvas width={width} height={height} shadows camera={{ fov: 38, near: 0.5, far: 4000 }} gl={{ antialias: true, alpha: true, logarithmicDepthBuffer: true }}>
          <Camera at={c.slice(0, 3)} to={c.slice(3)} />
          <fog attach="fog" args={["#f3dfc0", 800, 2600]} />
          <hemisphereLight args={["#ffffff", "#c9a77c", 1.7]} />
          <Matahari at={[x * near, 0, z * near]} size={420 + (30 - 420) * near} />
          <Peta data={peta} rise={prog(t, 0.1, 2.6)} highlight={["Masjid Putra"]} hide={[8518761]} colors={{ highlight: "#e0958a" }} />
          <Person data={data} avatar={WHO} t={t} moves={MOVES} position={SPOT} rotation-y={0.6} />
        </ThreeCanvas>
      )}
      <Captions {...props} t={t} />
      <PetaKredit />
    </AbsoluteFill>
  );
};

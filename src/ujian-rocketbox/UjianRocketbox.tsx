// Smallest film with Rocketbox people: one walks in, waves and talks; the other claps. Copy the pattern, not the content.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { easeInOut, prog, track, useTime, type FilmProps } from "../lib/film";
import { Person, useRocketbox } from "../lib/Rocketbox";

const WHO = "Female_Adult_01";
const MOVES = [
  { clip: "f_walk_neutral_01", at: 0 },
  { clip: "f_wave_01", at: 2.4, loop: false },
  { clip: "f_gestic_talk_neutral_01", at: 6 },
];
const HIM = "Male_Adult_17";
const HIS = [{ clip: "m_idle_neutral_01", at: 0 }, { clip: "m_claphands_01", at: 3.2 }, { clip: "m_idle_neutral_01", at: 6 }];

export const UjianRocketbox: React.FC<FilmProps> = ({ music }) => {
  const { width, height } = useVideoConfig();
  const { t } = useTime(music);
  const data = useRocketbox([WHO, HIM], [...new Set([...MOVES, ...HIS].map((m) => m.clip))]);
  const [x, y, z, tx, ty] = track(t, [[0, 0.3, 1.4, 5.8, 0, 0.95], [2.4, 0.1, 1.4, 5.2, 0, 1.0], [6, 0.1, 1.4, 5.2, 0, 1.0], [7.2, 0.6, 1.58, 1.3, 0.4, 1.52], [10, 0.5, 1.58, 1.2, 0.4, 1.52]]);
  const talk = t > 6.4 ? Math.max(0, Math.sin(t * 17) * 0.25 + Math.sin(t * 9.3) * 0.2) : 0;
  const smile = 0.9 * easeInOut(prog(t, 2.2, 2.8));
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#f3d9b1, #e08e5b)" }}>
      {data && (
        <ThreeCanvas width={width} height={height} shadows camera={{ fov: 36, near: 0.1, far: 50 }} gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => { gl.toneMappingExposure = 1.1; }}>
          <Camera at={[x, y, z]} to={[tx, ty, 0]} />
          <hemisphereLight args={["#fff4e0", "#a8653f", 1.6]} />
          <directionalLight position={[2.5, 4, 3]} intensity={2.6} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
            shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
          <directionalLight position={[-3, 2.5, -2]} intensity={1.4} color="#ffd0a0" />
          <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[40, 40]} /><shadowMaterial opacity={0.3} /></mesh>
          <Person data={data} avatar={WHO} t={t} moves={MOVES} position={[0.4, 0, -3.2 * (1 - Math.min(1, t / 2.6))]}
            face={{ AK_44_MouthSmileLeft: smile, AK_45_MouthSmileRight: smile, AA_VI_10_aa: talk, AA_VI_13_O: talk * 0.3 }} />
          <Person data={data} avatar={HIM} t={t} moves={HIS} position={[-0.5, 0, 0]} rotation-y={0.25} />
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};

const Camera: React.FC<{ at: [number, number, number]; to: [number, number, number] }> = ({ at, to }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...at);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
  return null;
};

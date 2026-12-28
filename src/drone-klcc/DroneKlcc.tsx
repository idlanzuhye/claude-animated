// KLCC at dusk, three drone shots cut on the music: over the lake, between the towers, round the crowns.
import { useFrame, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useMemo, useRef } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { clamp, lerp, useFont, useTime, type FilmProps } from "../lib/film";
import { PetaKredit, type PetaData } from "../lib/Peta";
import raw from "../../projects/drone-klcc/peta/klcc.json";
import { BRIDGE, dunia } from "./dunia";
import { BLUR_F, GRADE_F, QUAD_V } from "./glsl";

const peta = raw as unknown as PetaData;
type Shot = { p: number[]; to: number[]; fov: number; roll: number };
const soft = (k: number) => k * k * (3 - 2 * k);

/** Shot n at its own progress k; k may run slightly past 0..1 for the motion blur. */
const SHOTS: ((k: number) => Shot)[] = [
  (k) => { // skims the lake towards the towers
    const e = lerp(k, soft(clamp(k)), 0.25);
    return { p: [lerp(213, 174, e), 1.7 + 2.4 * k * k, lerp(158, 127, e)], to: [lerp(24, 16, k), lerp(98, 168, soft(clamp(k))), -7], fov: 78, roll: lerp(-2.5, 1.5, k) };
  },
  (k) => { // climbs over the skybridge, through the gap, into the sunset
    const d = lerp(168, -62, k + 0.05 * Math.sin(k * Math.PI * 2)), y = lerp(112, 204, soft(clamp(k * 1.12))), ux = 0.648, uz = 0.761;
    const x = BRIDGE.x + ux * d, z = BRIDGE.z + uz * d, pitch = lerp(0.34, -0.05, soft(clamp(k * 1.05)));
    return { p: [x, y, z], to: [x - ux * 100, y + 100 * Math.tan(pitch), z - uz * 100], fov: lerp(64, 74, k), roll: 6 * Math.sin(k * Math.PI * 1.5) };
  },
  (k) => { // slow orbit: Merdeka 118, then KL Tower
    const a = (lerp(27, 47, k) * Math.PI) / 180, r = lerp(430, 505, k), h = lerp(418, 436, k);
    return { p: [16 + r * Math.sin(a), h, -7 - r * Math.cos(a)], to: [lerp(-6, -30, k), lerp(322, 306, k), lerp(20, 24, k)], fov: 47, roll: -2 };
  },
];

const World: React.FC<{ t: number; cuts: number[]; end: number; fps: number }> = ({ t, cuts, end, fps }) => {
  const gl = useThree((s) => s.gl), camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, scene = useThree((s) => s.scene);
  const world = useMemo(() => dunia(peta), []);
  const fx = useMemo(() => {
    const s = gl.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType) });
    const pass = (fragmentShader: string, uniforms: Record<string, unknown>) => new ShaderPass(new THREE.ShaderMaterial({ vertexShader: QUAD_V, fragmentShader, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])) }), "tDiffuse");
    const blur = pass(BLUR_F, { tC: rt.texture, tZ: rt.depthTexture, uInv: new THREE.Matrix4(), uPrev: new THREE.Matrix4(), uShutter: 0.5 });
    const grade = pass(GRADE_F, { tDiffuse: null, uT: 0, uExp: 1.12, uAspect: s.x / s.y });
    const composer = new EffectComposer(gl, new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType }));
    composer.setPixelRatio(1);
    composer.setSize(s.x, s.y);
    [blur, new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), 0.34, 0.62, 0.85), grade].forEach((p) => composer.addPass(p));
    return { rt, composer, blur, grade, h: s.y };
  }, [gl]);
  const now = useRef({ t, cuts, end, fps });
  now.current = { t, cuts, end, fps };

  useFrame(() => {
    const { t, cuts, end, fps } = now.current, n = cuts.filter((c) => t >= c - 1e-4).length, from = n ? cuts[n - 1] : 0, len = (cuts[n] ?? end) - from;
    const aim = (time: number) => {
      const s = SHOTS[n]((time - from) / len);
      camera.fov = s.fov; camera.near = 1.2; camera.far = 16000; camera.updateProjectionMatrix();
      camera.position.fromArray(s.p); camera.up.set(0, 1, 0); camera.lookAt(s.to[0], s.to[1], s.to[2]); camera.rotateZ((s.roll * Math.PI) / 180);
      camera.updateMatrixWorld();
      return new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    };
    const u = fx.blur.uniforms;
    u.uPrev.value.copy(aim(t - 1 / fps));
    u.uInv.value.copy(aim(t)).invert();
    fx.grade.uniforms.uT.value = t;
    world.update(t, n === 0, fx.h / 2 / Math.tan((camera.fov * Math.PI) / 360));
    gl.setRenderTarget(fx.rt); gl.clear(); gl.render(scene, camera); gl.setRenderTarget(null);
    fx.composer.render(0);
  }, 1);
  return <primitive object={world.group} />;
};

export const DroneKlcc: React.FC<FilmProps> = ({ project, music }) => {
  const { width, height, fps } = useVideoConfig();
  const { t, B } = useTime(music);
  const font = useFont();
  // whole frames, so that the picture never cuts between two of them
  const cuts = [B(8), B(16)].map((c) => Math.round(c * fps) / fps);
  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      {font && (
        <ThreeCanvas width={width} height={height} flat linear camera={{ fov: 60, near: 1.2, far: 16000 }} gl={{ antialias: false, alpha: false }}>
          <World t={t} cuts={cuts} end={project.seconds} fps={fps} />
        </ThreeCanvas>
      )}
      <PetaKredit color="rgba(255,255,255,.55)" />
    </AbsoluteFill>
  );
};

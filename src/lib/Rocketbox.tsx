// Microsoft Rocketbox people (MIT). Files come from: npm run rocketbox -- ambil <names>
// project.json needs "rocketbox": ["Female_Adult_01", "f_wave_01"]; the pipeline then serves them to the film.
import { useEffect, useMemo, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

export type Rocketbox = { avatars: Record<string, GLTF>; clips: Record<string, { clip: THREE.AnimationClip; hip: number }> };
/** Which motion, when it starts, and how fast. `loop` defaults to true. Neighbours cross-fade over `fade` seconds. */
export type Move = { clip: string; at: number; speed?: number; loop?: boolean; fade?: number };

/** Holds the render until every file is ready. Call it outside ThreeCanvas; returns null until then. */
export const useRocketbox = (avatars: string[], clips: string[]): Rocketbox | null => {
  const [data, setData] = useState<Rocketbox | null>(null);
  const [handle] = useState(() => delayRender("rocketbox"));
  useEffect(() => {
    const loader = new GLTFLoader();
    const get = (dir: string, n: string) => loader.loadAsync(staticFile(`rocketbox/${dir}/${n}.glb`));
    (async () => {
      const a = await Promise.all(avatars.map(async (n) => [n, await get("avatars", n)] as const));
      const c = await Promise.all(clips.map(async (n) => {
        const g = await get("anim", n);
        return [n, { clip: g.animations[0], hip: g.scene.getObjectByName("Bip01")!.position.y }] as const;
      }));
      setData({ avatars: Object.fromEntries(a), clips: Object.fromEntries(c) });
      continueRender(handle);
    })().catch(cancelRender);
    // the lists are constants of the film
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handle]);
  return data;
};

/** Bends an arm or leg so that the hand or foot arrives at `at` (metres, in the person's own space). `pole` is where the elbow or knee points. */
export type Reach = { limb: "L_arm" | "R_arm" | "L_leg" | "R_leg"; at: [number, number, number]; k?: number; pole?: [number, number, number] };
/** Something carried: `node` is drawn at that bone, e.g. { bone: "Bip01_R_Hand", node: <Bag /> }. */
export type Hold = { bone: string; node: React.ReactNode };

const local = (root: THREE.Object3D, o: THREE.Object3D) => root.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
/** Turns `bone` about its own joint so that direction `a` becomes direction `b` (both in the space of `root`). */
const swing = (root: THREE.Object3D, bone: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, k: number) => {
  const q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(a.normalize(), b.normalize()), k);
  const parent = root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(bone.parent!.getWorldQuaternion(new THREE.Quaternion()));
  bone.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
  bone.updateMatrixWorld(true);
};
const reachFor = (root: THREE.Object3D, { limb, at, k = 1, pole }: Reach) => {
  if (k <= 0) return;
  const side = limb[0], arm = limb.endsWith("arm");
  const [A, B, C] = (arm ? ["UpperArm", "Forearm", "Hand"] : ["Thigh", "Calf", "Foot"]).map((n) => root.getObjectByName(`Bip01_${side}_${n}`)!);
  const [a, b, c] = [A, B, C].map((o) => local(root, o));
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c), to = new THREE.Vector3(...at).sub(a);
  const d = THREE.MathUtils.clamp(to.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.005), dir = to.normalize();
  const hint = new THREE.Vector3(...(pole ?? (arm ? [side === "L" ? 0.5 : -0.5, -1, -0.4] : [0, 0.2, 1])));
  hint.addScaledVector(dir, -hint.dot(dir)).normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const elbow = a.clone().addScaledVector(dir, x).addScaledVector(hint, h), end = a.clone().addScaledVector(dir, d);
  swing(root, A, b.sub(a), elbow.clone().sub(a), k);
  const b2 = local(root, B);
  swing(root, B, local(root, C).sub(b2), end.sub(b2), k);
};

/**
 * One person, 1 unit = 1 metre, feet on y=0, facing +z. The pose depends on `t` only.
 * `face`: 0..1 per shape, e.g. { AK_44_MouthSmileLeft: 0.6, AA_VI_10_aa: 0.8 }. Blinking is added unless `blink` is false.
 */
export const Person: React.FC<{
  data: Rocketbox; avatar: string; t: number; moves: Move[]; face?: Record<string, number>; blink?: boolean; reach?: Reach[]; hold?: Hold[];
} & Omit<React.ComponentProps<"group">, "children">> = ({ data, avatar, t, moves, face = {}, blink = true, reach = [], hold = [], ...group }) => {
  const rig = useMemo(() => {
    const scene = clone(data.avatars[avatar].scene);
    const meshes: THREE.SkinnedMesh[] = [];
    scene.traverse((o) => {
      if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false; // the bounds are those of the rest pose
      meshes.push(o as THREE.SkinnedMesh);
    });
    const hip = scene.getObjectByName("Bip01")!.position.y;
    const mixer = new THREE.AnimationMixer(scene);
    const actions = moves.map((m) => {
      const { clip, hip: from } = data.clips[m.clip];
      const own = clip.clone(); // its own copy: a clip has one action per mixer, and the hip height differs per person
      for (const k of own.tracks) if (k.name === "Bip01.position") {
        const v = k.values, n = v.length / 3, drift = [v[n * 3 - 3] - v[0], 0, v[n * 3 - 1] - v[2]];
        const travels = m.loop !== false && Math.hypot(drift[0], drift[2]) > 0.3; // some walks and runs move forward and would jump back at the loop
        k.values = v.map((x, i) => ((x - (travels ? (drift[i % 3] * k.times[Math.floor(i / 3)]) / k.times[n - 1] : 0)) * hip) / from);
      }
      return mixer.clipAction(own).play();
    });
    const limbs = ["L", "R"].flatMap((s) => ["UpperArm", "Forearm", "Thigh", "Calf"].map((n) => scene.getObjectByName(`Bip01_${s}_${n}`)!));
    return { scene, meshes, mixer, actions, limbs, rest: new Map<THREE.Object3D, THREE.Quaternion>() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, avatar, JSON.stringify(moves)]);

  moves.forEach((m, i) => {
    const a = rig.actions[i], d = a.getClip().duration, x = Math.max(0, t - m.at) * (m.speed ?? 1);
    a.time = m.loop === false ? Math.min(x, d - 1e-4) : x % d;
    const enter = (n: Move) => THREE.MathUtils.smoothstep(t, n.at, n.at + (n.fade ?? 0.35));
    a.setEffectiveWeight((i ? enter(m) : 1) * moves.slice(i + 1).reduce((w, n) => w * (1 - enter(n)), 1));
  });
  // the mixer writes only what changed, so undo last frame's reach first
  for (const [bone, q] of rig.rest) bone.quaternion.copy(q);
  rig.mixer.update(0);
  if (reach.length || hold.length) {
    for (const o of rig.limbs) rig.rest.set(o, o.quaternion.clone());
    rig.scene.updateMatrixWorld(true);
    for (const r of reach) reachFor(rig.scene, r);
  }

  const c = t % 3.1, shut = blink ? Math.max(0, 1 - Math.abs(c - 2.6) / 0.09) : 0;
  for (const m of rig.meshes) for (const [name, i] of Object.entries(m.morphTargetDictionary ?? {}))
    m.morphTargetInfluences![i] = Math.max(face[name] ?? 0, /EyeBlink/.test(name) ? shut : 0);

  return (
    <group {...group}>
      <primitive object={rig.scene} />
      {hold.map((h, i) => <group key={i} position={local(rig.scene, rig.scene.getObjectByName(h.bone)!)}>{h.node}</group>)}
    </group>
  );
};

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

/**
 * One person, 1 unit = 1 metre, feet on y=0, facing +z. The pose depends on `t` only.
 * `face`: 0..1 per shape, e.g. { AK_44_MouthSmileLeft: 0.6, AA_VI_10_aa: 0.8 }. Blinking is added unless `blink` is false.
 */
export const Person: React.FC<{
  data: Rocketbox; avatar: string; t: number; moves: Move[]; face?: Record<string, number>; blink?: boolean;
} & Omit<React.ComponentProps<"group">, "children">> = ({ data, avatar, t, moves, face = {}, blink = true, ...group }) => {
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
      for (const k of own.tracks) if (k.name === "Bip01.position") k.values = k.values.map((v) => (v * hip) / from);
      return mixer.clipAction(own).play();
    });
    return { scene, meshes, mixer, actions };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, avatar, JSON.stringify(moves)]);

  moves.forEach((m, i) => {
    const a = rig.actions[i], d = a.getClip().duration, x = Math.max(0, t - m.at) * (m.speed ?? 1);
    a.time = m.loop === false ? Math.min(x, d - 1e-4) : x % d;
    const enter = (n: Move) => THREE.MathUtils.smoothstep(t, n.at, n.at + (n.fade ?? 0.35));
    a.setEffectiveWeight((i ? enter(m) : 1) * moves.slice(i + 1).reduce((w, n) => w * (1 - enter(n)), 1));
  });
  rig.mixer.update(0);

  const c = t % 3.1, shut = blink ? Math.max(0, 1 - Math.abs(c - 2.6) / 0.09) : 0;
  for (const m of rig.meshes) for (const [name, i] of Object.entries(m.morphTargetDictionary ?? {}))
    m.morphTargetInfluences![i] = Math.max(face[name] ?? 0, /EyeBlink/.test(name) ? shut : 0);

  return <group {...group}><primitive object={rig.scene} /></group>;
};

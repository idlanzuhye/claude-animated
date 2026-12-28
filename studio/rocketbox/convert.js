// Runs inside headless Chromium (three's FBX loader and glTF exporter need a DOM). Bundled by rocketbox.mjs.
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// 175 blend shapes would make every character huge. These cover speech, blinking and the main emotions.
const FACE = /AA_VI_\d+_|AK_\d+_(EyeBlink|EyeWide|EyeSquint|BrowDown|BrowInnerUp|BrowOuterUp|MouthSmile|MouthFrown|CheekPuff|JawOpen|MouthPucker)/;

const bytes = async (url) => (await fetch(url)).arrayBuffer();
const parse = async (url) => {
  const g = new FBXLoader().parse(await bytes(url), "");
  g.traverse((o) => { o.name = o.name.replace(/^Bip02/, "Bip01"); }); // a few characters use the other prefix
  return g;
};
const out = async (scene, animations) => {
  const buf = await new GLTFExporter().parseAsync(scene, { binary: true, animations, onlyVisible: false });
  let s = "";
  const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};

/** textures: { "f001_body_color": url, ... } */
window.convertAvatar = async (fbx, textures) => {
  const g = await parse(fbx);
  const keys = Object.keys(textures);
  const tex = async (material, kind) => {
    const key = keys.find((k) => k.toLowerCase().startsWith(`${material}_${kind}`.toLowerCase()));
    if (!key) return null;
    const t = await new THREE.TextureLoader().loadAsync(textures[key]);
    t.colorSpace = kind === "color" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.userData.mimeType = kind === "color" && /opacity/i.test(key) ? "image/webp" : "image/jpeg";
    return t;
  };
  const report = { meshes: [], missing: [] };
  const meshes = [];
  g.traverse((o) => { if (o.isMesh) meshes.push(o); });
  // Some files hold several detail levels: keep the best one.
  const keep = meshes.some((m) => /hipoly/i.test(m.name)) ? meshes.filter((m) => !/(mid|low)poly/i.test(m.name)) : meshes;
  for (const m of meshes) if (!keep.includes(m)) m.removeFromParent();
  const lights = [];
  g.traverse((o) => { if (o.isLight) lights.push(o); });
  lights.forEach((l) => l.removeFromParent());

  for (const m of keep) {
    const mats = [];
    for (const old of [].concat(m.material)) {
      const map = await tex(old.name, "color");
      if (!map) report.missing.push(old.name);
      const hair = /opacity/i.test(old.name);
      mats.push(new THREE.MeshStandardMaterial({
        name: old.name, map, normalMap: await tex(old.name, "normal"), metalness: 0,
        roughness: /head/i.test(old.name) ? 0.62 : 0.82,
        side: hair ? THREE.DoubleSide : THREE.FrontSide, alphaTest: hair ? 0.35 : 0,
      }));
    }
    m.material = mats.length === 1 ? mats[0] : mats;

    const geo = m.geometry;
    const names = Object.entries(m.morphTargetDictionary ?? {}).filter(([n]) => FACE.test(n)).sort((a, b) => a[1] - b[1]);
    const morph = geo.morphAttributes.position;
    geo.morphAttributes = names.length ? { position: names.map(([, i]) => morph[i]) } : {};
    // One group per material, then share vertices: the FBX has three separate ones for every triangle.
    const index = [];
    const groups = mats.map((_, mi) => {
      const start = index.length;
      for (const r of geo.groups.length ? geo.groups : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }])
        if ((r.materialIndex ?? 0) === mi) for (let i = r.start; i < r.start + r.count; i++) index.push(geo.index ? geo.index.getX(i) : i);
      return { start, count: index.length - start, materialIndex: mi };
    }).filter((x) => x.count);
    geo.setIndex(index);
    const small = mergeVertices(geo, 1e-4);
    small.clearGroups();
    if (mats.length > 1) groups.forEach((x) => small.addGroup(x.start, x.count, x.materialIndex));
    small.morphTargetsRelative = geo.morphTargetsRelative;
    m.geometry = small;
    m.updateMorphTargets();
    m.morphTargetDictionary = Object.fromEntries(names.map(([n], i) => [n.replace(/^.*?(AA|AK)_/, "$1_"), i]));
    m.morphTargetInfluences = names.map(() => 0);
    report.meshes.push({ name: m.name, vertices: small.attributes.position.count, triangles: index.length / 3, face: names.length, bones: m.skeleton?.bones.length ?? 0 });
  }
  g.updateMatrixWorld(true);
  report.height = +(new THREE.Box3().setFromObject(g).max.y / 100).toFixed(2);
  const root = new THREE.Group();
  root.name = "Rocketbox";
  root.scale.setScalar(0.01); // centimetres -> metres
  root.add(...g.children.slice());
  return { glb: await out(root, []), report };
};

/** Keeps the skeleton and its motion only. Rotations fit every character; the hip position is scaled at run time. */
window.convertClip = async (fbx, name) => {
  const g = await parse(fbx);
  const clip = g.animations.reduce((a, b) => (b.tracks.length > a.tracks.length ? b : a));
  const bones = new Set();
  g.traverse((o) => { if (o.isBone && !/Nub$|Footsteps/.test(o.name)) bones.add(o.name); });
  clip.name = name;
  clip.tracks = clip.tracks.filter((t) => {
    t.name = t.name.replace(/^Bip02/, "Bip01");
    const [bone, prop] = t.name.split(".");
    return bones.has(bone) && (prop === "quaternion" || t.name === "Bip01.position");
  });
  clip.optimize();
  const root = new THREE.Group();
  root.name = "Rocketbox";
  root.add(...g.children.filter((c) => c.isBone));
  return { glb: await out(root, [clip]), report: { seconds: +clip.duration.toFixed(2), tracks: clip.tracks.length } };
};

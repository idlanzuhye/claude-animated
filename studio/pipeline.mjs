#!/usr/bin/env node
// Automated production pipeline. Usage:
//   npm run studio -- <slug>                 up to the preview: voice -> align -> timeline -> mix -> pegun -> draft
//   npm run studio -- <slug> render qa deliver --lulus   the real film, only after the user approved stills and draft
//   npm run studio -- <slug> <step> [step…]  only these steps
//   npm run studio -- <slug> sheet 1.2 4 9   contact sheet of these seconds (or 12 evenly spaced)
//   npm run studio -- <slug> pegun 1.2 4 9   full-size stills of these seconds (or 4 evenly spaced); steps may follow
//   npm run studio -- <slug> new             start a project from the demo's data
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [slug, ...argv] = process.argv.slice(2);
const approved = argv.includes("--lulus"), rest = argv.filter((a) => a !== "--lulus");
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug ?? "")) fail("guna: npm run studio -- <slug> [voice|align|timeline|mix|sheet|pegun|draft|render|qa|deliver|new]");
const build = path.join(root, "build", slug);
const projectFile = path.join(root, "projects", slug, "project.json");
const json = (f) => JSON.parse(readFileSync(f, "utf8"));

function fail(m) { console.error(`GAGAL: ${m}`); process.exit(1); }

function py(script) {
  const venv = path.join(root, ".venv/bin/python");
  const r = spawnSync(existsSync(venv) ? venv : fail("persekitaran Python tiada. Jalankan: npm run setup"),
    [path.join(root, "studio/audio", script), slug], { stdio: "inherit", cwd: root, env: { ...process.env, HF_HUB_OFFLINE: "1" } });
  if (r.status) fail(`${script} berhenti dengan kod ${r.status}`);
}

const shell = "/opt/pw-browsers/chromium_headless_shell";
const browserExecutable = existsSync(shell) ? shell : null; // otherwise Remotion downloads its own
const chromiumOptions = { gl: "swangle" }; // no GPU in the cloud: WebGL on the CPU

async function film() {
  for (const f of ["words.json", "music.json"]) if (!existsSync(path.join(build, f))) fail(`${f} tiada. Jalankan langkah voice, align dan mix dahulu`);
  const project = json(projectFile);
  const inputProps = { project, words: json(path.join(build, "words.json")), music: json(path.join(build, "music.json")) };
  if (project.scenes) {
    if (!existsSync(path.join(build, "timeline.json"))) fail("timeline.json tiada. Jalankan langkah timeline dahulu");
    inputProps.scenes = json(path.join(build, "timeline.json"));
  }
  const images = path.join(build, "aset");
  for (const n of project.rocketbox ?? []) {
    const f = ["avatars", "anim"].map((d) => `${d}/${n}.glb`).find((x) => existsSync(path.join(root, "assets/rocketbox", x)));
    if (!f) fail(`${n} tiada. Jalankan: npm run rocketbox -- ambil ${n}`);
    mkdirSync(path.join(images, "rocketbox", path.dirname(f)), { recursive: true });
    copyFileSync(path.join(root, "assets/rocketbox", f), path.join(images, "rocketbox", f));
  }
  writeFileSync(path.join(build, "props.json"), JSON.stringify(inputProps));
  const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: existsSync(images) ? images : null });
  const composition = await selectComposition({ serveUrl, id: project.composition, inputProps, browserExecutable, chromiumOptions });
  return { serveUrl, composition, inputProps, browserExecutable, chromiumOptions };
}

async function sheet(times) {
  const f = await film();
  const { fps, durationInFrames: n } = f.composition;
  const frames = (times.length ? times.map((t) => Math.round(t * fps)) : Array.from({ length: 12 }, (_, i) => Math.round(((i + 0.5) / 12) * n))).map((x) => Math.min(n - 1, x));
  const dir = path.join(build, "stills");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });
  const todo = frames.map((frame, i) => ({ frame, out: path.join(dir, `${String(i).padStart(3, "0")}.jpeg`) }));
  await Promise.all([0, 1, 2].map(async () => {
    for (let j; (j = todo.shift());) await renderStill({ ...f, puppeteerInstance: browser, frame: j.frame, output: j.out, imageFormat: "jpeg", scale: 0.4 });
  }));
  await browser.close({ silent: true });
  const cols = Math.min(6, frames.length);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, "%03d.jpeg"), "-vf", `tile=${cols}x${Math.ceil(frames.length / cols)}:padding=6`, "-frames:v", "1", path.join(build, "sheet.jpg")]);
  console.log("sheet:", path.join(build, "sheet.jpg"), frames.map((x) => (x / fps).toFixed(2)).join(" "));
}

/** Full-size stills to show the user before the real render. */
async function stills(times) {
  const f = await film();
  const { fps, durationInFrames: n } = f.composition;
  const dir = path.join(build, "pegun");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const at = times.length ? times : [0.1, 0.35, 0.65, 0.9].map((k) => (k * n) / fps);
  const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });
  for (const [i, t] of at.entries()) {
    const output = path.join(dir, `${i + 1}-${t.toFixed(1)}s.jpg`);
    await renderStill({ ...f, puppeteerInstance: browser, frame: Math.min(n - 1, Math.round(t * fps)), output, imageFormat: "jpeg", jpegQuality: 92 });
    console.log("pegun:", output);
  }
  await browser.close({ silent: true });
}

async function render(draft) {
  if (!draft && !(approved && existsSync(path.join(build, "draft.mp4"))))
    fail("render sebenar dikunci. Hantar gambar pegun dan draf dahulu (pegun draft), tunggu pengguna kata ok, kemudian ulang dengan --lulus");
  const f = await film();
  const silent = path.join(build, draft ? "draft-silent.mp4" : "silent.mp4");
  const t0 = Date.now();
  let last = 0;
  await renderMedia({
    ...f, codec: "h264", outputLocation: silent, imageFormat: "jpeg", jpegQuality: draft ? 70 : 95, crf: draft ? 28 : 17,
    pixelFormat: "yuv420p", colorSpace: "bt709", scale: draft ? 0.4 : 1, everyNthFrame: 1, concurrency: 4, muted: true, timeoutInMilliseconds: 120000,
    onProgress: ({ renderedFrames: r }) => { if (r - last >= 90) { last = r; console.log(`  ${r}/${f.composition.durationInFrames} bingkai, ${Math.round((Date.now() - t0) / 1000)}s`); } },
  });
  mux(draft, f.inputProps.project.title);
  console.log(`${draft ? "draf" : "render"} siap dalam ${Math.round((Date.now() - t0) / 1000)}s`);
}

/** Picture + mix. On its own ("mix mux qa deliver") it changes the sound without rendering again; only valid while the voice timing is the same. */
function mux(draft, title) {
  const silent = path.join(build, draft ? "draft-silent.mp4" : "silent.mp4"), out = path.join(build, draft ? "draft.mp4" : "final.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", silent, "-i", path.join(build, "mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-metadata", `title=${title}`, out]);
  console.log(`${out} (${(statSync(out).size / 1e6).toFixed(1)} MB)`);
}

function deliver() {
  const report = path.join(build, "qa.json");
  if (!existsSync(report) || !json(report).passed) fail("QA belum lulus, fail tidak dihantar");
  if (statSync(report).mtimeMs < statSync(path.join(build, "final.mp4")).mtimeMs) fail("final.mp4 lebih baharu daripada QA. Jalankan qa semula");
  const dir = path.join(root, "output", slug);
  mkdirSync(dir, { recursive: true });
  for (const [a, b] of [["final.mp4", `${slug}.mp4`], ["captions.srt", `${slug}.srt`], ["cover.jpg", "cover.jpg"], ["CREDITS.md", "CREDITS.md"], ["QA.md", "QA.md"]]) copyFileSync(path.join(build, a), path.join(dir, b));
  console.log("sedia untuk dimuat turun:", dir);
}

function create() {
  if (existsSync(projectFile)) fail(`projek ${slug} sudah wujud`);
  const id = slug.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("");
  const p = json(path.join(root, "projects/demo-eyzii/project.json"));
  mkdirSync(path.dirname(projectFile), { recursive: true });
  writeFileSync(projectFile, JSON.stringify({ ...p, slug, title: slug, composition: id, lines: [], cues: [] }, null, 2) + "\n");
  console.log(`dicipta: ${projectFile}\nSeterusnya: isi "lines" dan "cues", bina src/${slug}/${id}.tsx, daftarkan "${id}" dalam FILMS di src/Root.tsx`);
}

const STEPS = {
  new: create, voice: () => py("voice.py"), align: () => py("align.py"), timeline: () => py("timeline.py"), mix: () => py("mix.py"),
  draft: () => render(true), render: () => render(false), mux: () => mux(false, json(projectFile).title), qa: () => py("qa.py"), deliver,
};
if (rest[0] === "new") create();
else {
  if (!existsSync(projectFile)) fail(`${projectFile} tiada`);
  mkdirSync(build, { recursive: true });
  if (rest[0] === "sheet") await sheet(rest.slice(1).map(Number));
  else for (let i = 0, list = rest.length ? rest : ["voice", "align", "timeline", "mix", "pegun", "draft"]; i < list.length; i++) {
    const s = list[i];
    if (s === "pegun") {
      const times = [];
      while (i + 1 < list.length && !Number.isNaN(+list[i + 1])) times.push(+list[++i]);
      console.log("== pegun");
      await stills(times);
      continue;
    }
    if (!STEPS[s]) fail(`langkah tidak dikenali: ${s}`);
    console.log(`== ${s}`);
    await STEPS[s]();
  }
}

#!/usr/bin/env node
// Microsoft Rocketbox (MIT): 115 rigged people and 471 motions. The whole library is 13 GB, so take only what a film needs.
//   npm run rocketbox -- senarai [perkataan]              names of characters and motions
//   npm run rocketbox -- ambil Female_Adult_01 f_wave_01  download, check, convert to small GLB in assets/rocketbox/
//   npm run rocketbox -- helaian                          picture of all characters, to choose from
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const cache = path.join(root, ".cache/rocketbox"), assets = path.join(root, "assets/rocketbox");
const cat = JSON.parse(readFileSync(path.join(here, "katalog.json"), "utf8"));
const LIMIT = 200e6; // CLAUDE.md: ask before downloading more than this
const fail = (m) => { console.error(`GAGAL: ${m}`); process.exit(1); };
const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;
const [cmd, ...rest] = process.argv.slice(2);
const args = rest.filter((a) => !a.startsWith("--"));

const gitSha = (b) => createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex");
const local = (p) => path.join(cache, p);
const have = ({ path: p, size }) => existsSync(local(p)) && statSync(local(p)).size === size;
async function download(files) {
  const need = files.filter((f) => !have(f)), total = need.reduce((a, f) => a + f.size, 0);
  if (total > LIMIT && !rest.includes("--besar")) fail(`perlu memuat turun ${mb(total)}. Tanya pengguna dahulu, kemudian ulang dengan --besar`);
  if (total) console.log(`muat turun ${need.length} fail, ${mb(total)}`);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let f; (f = need.shift());) {
      const url = `https://raw.githubusercontent.com/${cat.repo}/${cat.commit}/${f.path.split("/").map(encodeURIComponent).join("/")}`;
      let b;
      for (let i = 0; !b; i++) {
        try { const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`); b = Buffer.from(await r.arrayBuffer()); }
        catch (e) { if (i === 3) throw new Error(`${f.path}: ${e.message}`); await new Promise((r) => setTimeout(r, 1000 * 2 ** i)); }
      }
      if (gitSha(b) !== f.sha) throw new Error(`${f.path}: checksum tidak sepadan`);
      mkdirSync(path.dirname(local(f.path)), { recursive: true });
      writeFileSync(local(f.path), b);
    }
  }));
}

const avatarFiles = (name) => {
  const { dir, files } = cat.avatars[name];
  const facial = Object.keys(files).some((f) => f.endsWith("_facial.fbx"));
  return Object.entries(files)
    .filter(([f]) => f.endsWith(".tga") || (f.endsWith(".fbx") && f.endsWith("_facial.fbx") === facial))
    .map(([f, [size, sha]]) => ({ path: `${dir}/${f}`, size, sha }));
};

async function take() {
  const unknown = args.filter((a) => !cat.avatars[a] && !cat.animations[a]);
  if (!args.length || unknown.length) fail(`nama tidak dikenali: ${unknown.join(", ") || "(kosong)"}. Lihat: npm run rocketbox -- senarai`);
  const todo = args.map((name) => ({ name, avatar: !!cat.avatars[name], files: cat.avatars[name] ? avatarFiles(name) : [cat.animations[name]] }));
  await download(todo.flatMap((x) => x.files));

  const js = (await build({ entryPoints: [path.join(here, "convert.js")], bundle: true, write: false, format: "iife", logLevel: "error" })).outputFiles[0].text;
  const exe = "/opt/pw-browsers/chromium";
  const browser = await chromium.launch({ executablePath: existsSync(exe) ? exe : undefined });
  try {
    for (const x of todo) {
      const page = await browser.newPage();
      const served = new Map();
      const serve = (key, body, contentType) => { served.set(`/${key}`, { body, contentType }); return `http://rocketbox.local/${key}`; };
      await page.route("http://rocketbox.local/**", (r) => {
        const hit = served.get(decodeURIComponent(new URL(r.request().url()).pathname));
        return hit ? r.fulfill(hit) : r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html>" });
      });
      await page.goto("http://rocketbox.local/");
      await page.addScriptTag({ content: js });
      const fbx = serve("model.fbx", readFileSync(local(x.files.find((f) => f.path.endsWith(".fbx")).path)), "application/octet-stream");
      let r;
      if (x.avatar) {
        const textures = {};
        for (const f of x.files.filter((f) => f.path.endsWith(".tga"))) {
          const key = path.basename(f.path, ".tga");
          const png = execFileSync("ffmpeg", ["-v", "error", "-i", local(f.path), "-vf", "scale='min(1024,iw)':-1:flags=lanczos", "-f", "image2pipe", "-c:v", "png", "-"], { maxBuffer: 64e6 });
          textures[key] = serve(`${key}.png`, png, "image/png");
        }
        r = await page.evaluate(([a, b]) => window.convertAvatar(a, b), [fbx, textures]);
        if (r.report.missing.length) console.log(`  AMARAN ${x.name}: tiada tekstur untuk ${r.report.missing.join(", ")}`);
      } else r = await page.evaluate(([a, b]) => window.convertClip(a, b), [fbx, x.name]);
      const out = path.join(assets, x.avatar ? "avatars" : "anim", `${x.name}.glb`), b = Buffer.from(r.glb, "base64");
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(out, b);
      console.log(`${path.relative(root, out)}  ${mb(b.length)}  ${JSON.stringify(r.report)}`);
      await page.close();
    }
  } finally { await browser.close(); }
}

function list() {
  const q = (args[0] ?? "").toLowerCase(), pick = (o) => Object.keys(o).filter((n) => n.toLowerCase().includes(q));
  const mark = (n, d) => (existsSync(path.join(assets, d, `${n}.glb`)) ? `${n}*` : n);
  const a = pick(cat.avatars), m = pick(cat.animations);
  console.log(`WATAK (${a.length}): ${a.map((n) => mark(n, "avatars")).join(" ")}\n\nGERAKAN (${m.length}): ${m.map((n) => mark(n, "anim")).join(" ")}\n\n* = sudah dalam repo`);
}

async function sheet() {
  const shots = Object.entries(cat.avatars).flatMap(([n, a]) => Object.entries(a.files).filter(([f]) => f.endsWith(".png")).map(([f, [size, sha]]) => ({ n, path: `${a.dir}/${f}`, size, sha })));
  await download(shots);
  const dir = path.join(cache, "helaian");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  shots.forEach(({ n, path: p }, i) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", local(p), "-filter_complex",
    `color=white:s=1280x720[b];[b][0:v]scale2ref[b][v];[b][v]overlay=shortest=1,crop=ih*0.62:ih:(iw-ow)*0.42:0,scale=-2:300,pad=200:330:(ow-iw)/2:0:white,drawtext=text='${n}':fontsize=14:x=(w-tw)/2:y=308`,
    "-frames:v", "1", path.join(dir, `${String(i).padStart(3, "0")}.png`)]));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, "%03d.png"), "-vf", `tile=10x${Math.ceil(shots.length / 10)}:color=white`, "-frames:v", "1", "-q:v", "4", path.join(assets, "watak.jpg")]);
  console.log(path.join(assets, "watak.jpg"), `${shots.length}/${Object.keys(cat.avatars).length} watak`);
}

const run = { senarai: list, ambil: take, helaian: sheet }[cmd];
if (!run) fail("guna: npm run rocketbox -- senarai [perkataan] | ambil <nama…> | helaian");
await Promise.resolve(run()).catch((e) => fail(e.message));

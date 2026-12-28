// What works in this container right now. Exit code 1 when the studio cannot produce a video.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
process.chdir(root);
const run = (c, ...a) => execFileSync(c, a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const pkg = (n) => JSON.parse(readFileSync(`node_modules/${n}/package.json`, "utf8")).version;
let bad = 0;
const check = (name, f, required = true) => {
  try { console.log(`  OK     ${name}: ${f()}`); }
  catch (e) { if (required) bad++; console.log(`  ${required ? "TIADA " : "pilihan"} ${name}${e.hint ? `: ${e.hint}` : ""}`); }
};
const need = (ok, hint) => { if (!ok) throw Object.assign(new Error(), { hint }); };

check("Node.js", () => { need(+process.versions.node.split(".")[0] >= 22, "perlu 22+"); return process.version; });
check("FFmpeg H.264 + AAC + libass", () => { const e = run("ffmpeg", "-hide_banner", "-encoders") + run("ffmpeg", "-hide_banner", "-filters"); need(/libx264/.test(e) && /subtitles/.test(e), "libx264/libass tiada"); return run("ffmpeg", "-version").split(" ")[2]; });
for (const n of ["remotion", "@remotion/three", "react", "three", "typescript", "hyperframes", "ffmpeg-skill"]) check(n, () => pkg(n));
check("Chromium", () => { need(existsSync("/opt/pw-browsers/chromium_headless_shell"), "Remotion akan memuat turun sendiri"); return "terpasang"; }, false);
check("Whisper + Kokoro (Python)", () => run(".venv/bin/python", "-c", "import faster_whisper, onnxruntime, librosa; print('faster-whisper', faster_whisper.__version__)"));
check("Model (checksum)", () => { execFileSync("sha256sum", ["-c", "--quiet", path.join(root, "studio/models.sha256")], { cwd: ".cache/models", stdio: "ignore" }); return "lengkap"; });
check("Skills", () => run("python3", "vendor/sync.py", "--check"));
check("Rocketbox", () => { const n = (d) => readdirSync(`assets/rocketbox/${d}`).filter((f) => f.endsWith(".glb")).length; return `${n("avatars")} watak, ${n("anim")} gerakan (lagi: npm run rocketbox)`; });
check("Peta OpenStreetMap", () => { const c = run("curl", "-s", "-o", "/dev/null", "-m", "10", "-A", "animation-studio-map-tool/1.0", "-w", "%{http_code}", "https://nominatim.openstreetmap.org/status"); need(c === "200", "pelayan tidak dapat dicapai sekarang; peta yang sudah disimpan masih boleh dirender"); return "boleh dicapai"; }, false);
check("ElevenLabs (kunci API)", () => {
  const c = run("curl", "-s", "-o", "/dev/null", "-m", "10", "-w", "%{http_code}", "-H", `xi-api-key: ${process.env.ELEVENLABS_API_KEY ?? "injected-by-proxy"}`, "https://api.elevenlabs.io/v1/models");
  need(c === "200", "tiada kunci; guna sambungan ElevenLabs (MCP) dalam sesi, atau suara Kokoro"); return "kunci diterima";
}, false);
check("motion-video-director (mattypark)", () => { need(existsSync(".claude/skills/motion-video-director/SKILL.md"), "npm run setup -- --external"); return "dipasang"; }, false);
check("ghost-editor", () => { need(existsSync(".claude/skills/ghost-editor/SKILL.md"), "npm run setup -- --ghost"); return "dipasang"; }, false);
console.log(bad ? `\n${bad} keperluan tiada. Jalankan: npm run setup` : "\nStudio sedia.");
process.exit(bad ? 1 : 0);

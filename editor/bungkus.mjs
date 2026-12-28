// node editor/bungkus.mjs <slug>  — tukar projects/<slug>/project.json kepada projek berlapis untuk Eyzii Edit.
// Adegan pilihan: "editor": {"adegan": [{"file": "...", "dur": 3, "p": {}, "anim": {}, "tr": {}}], "bg": "#rrggbb"}
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { newProject, newClip, newTrack, mainOf, place, pack, duration } from './core.js'; import { newText, TPRESET } from './text.js';
const slug = process.argv[2], here = import.meta.dirname, root = path.dirname(here); if (!/^[a-z0-9-]+$/.test(slug || '')) throw Error('Beri slug projek.');
const src = JSON.parse(fs.readFileSync(`${root}/projects/${slug}/project.json`)), out = `${here}/projek/${slug}`, idx = `${here}/projek/index.json`; fs.mkdirSync(out, { recursive: true });
const list = fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx)) : [], rev = (list.find(q => q.slug === slug)?.rev || 0) + 1;
const p = newProject(src.width || 1080, src.height || 1920); p.id = `claude-${slug}-${rev}`; p.name = src.title || slug; p.fps = src.fps || 30; p.bg = src.editor?.bg || '#161413'; p.set = 1;
const media = f => { const from = path.join(root, f); if (!fs.existsSync(from)) { console.warn('TIADA, dilangkau:', f); return null; } const n = path.basename(f), type = /\.(mp3|wav)$/i.test(n) ? 'audio' : /\.(jpe?g|png|webp)$/i.test(n) ? 'image' : /\.(mp4|webm)$/i.test(n) ? 'video' : null; if (!type) throw Error('Format tidak disokong: ' + n); if (fs.statSync(from).size > 30e6) throw Error('Melebihi 30 MB: ' + n); fs.copyFileSync(from, `${out}/${n}`); const id = `${p.id}-${n}`, dur = type === 'image' ? undefined : +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', from]); p.media[id] = { id, name: n, type, dur, src: `projek/${slug}/${n}` }; return p.media[id]; };
for (const { file, dur, ...o } of src.editor?.adegan || []) { const m = media(file); if (m) mainOf(p).clips.push(newClip(m.type, { ...o, media: m.id, dur: dur || m.dur || 3 })); }
const cap = newTrack('over'), vo = newTrack('audio'); cap.cap = true; p.tracks.push(cap, vo);
for (const [i, l] of (src.lines || []).entries()) {
  const m = l.file && media(l.file), next = src.lines[i + 1]?.at ?? Infinity, D = Math.min(m?.dur || l.text.split(/\s+/).length * .35, l.at + (m?.dur || 0) - next < .25 ? next - l.at : Infinity); // ekor MP3 yang senyap dipotong
  if (m) place(p, newClip('audio', { media: m.id, start: l.at, dur: D }), vo.id);
  const words = l.text.split(/\s+/), wt = words.map(w => w.length + 2), tot = wt.reduce((a, b) => a + b); let at = 0;
  for (let i = 0; i < words.length;) { let n = Math.min(4, words.length - i); if (words.length - i === 5) n = 3; const g = wt.slice(i, i + n), s = at / tot * D, ws = []; let q = at; for (const w of g) { ws.push({ t: q / tot * D - s }); q += w; } place(p, newClip('text', { start: l.at + s, dur: (q - at) / tot * D, cap: true, words: ws, text: newText(words.slice(i, i + n).join(' '), { ...TPRESET.Karaoke, size: 78, hl: '#e2b65c' }), p: { y: .2 } }), cap.id); at = q; i += n; }
}
if (src.watermark) place(p, newClip('text', { start: 0, dur: duration(p), text: newText(src.watermark, { ...TPRESET.Bersih, size: 30 }), p: { x: .34, y: -.44, o: .7 } }));
pack(p); fs.writeFileSync(`${out}/project.json`, JSON.stringify(p)); fs.writeFileSync(idx, JSON.stringify([{ slug, rev, id: p.id, name: p.name, dur: duration(p) }, ...list.filter(q => q.slug !== slug)], null, 1)); console.log(p.name, duration(p).toFixed(2) + 's', 'rev', rev, p.tracks.map(t => t.type + ':' + t.clips.length).join(' '));

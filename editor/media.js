// Media: import, simpanan IndexedDB, nyahkod bingkai (WebCodecs), lakaran kecil, eksport.
import * as MB from 'mediabunny';
import { srcTime, clamp, duration, uid } from './core.js';
import { Renderer, layersAt, parseCube } from './gl.js';
import { loadFonts } from './text.js';
import { mixdown, peaksOf } from './audio.js';

// ---- IndexedDB
let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('eyzii-edit', 1); r.onupgradeneeded = () => { r.result.createObjectStore('media'); r.result.createObjectStore('proj'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (s, m, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(s, m), r = f(t.objectStore(s)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const store = {
  get: (s, k) => tx(s, 'readonly', o => o.get(k)), all: s => tx(s, 'readonly', o => o.getAll()), put: (s, k, v) => tx(s, 'readwrite', o => o.put(v, k)), del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
};

// ---- Media dalam ingatan
export const lib = new Map(); // id -> {meta, blob, vt, at, img, audio, peaks, thumbs, lut}
const loading = new Map();
export function useMedia(meta, blob) {
  if (lib.has(meta.id)) return Promise.resolve(lib.get(meta.id));
  if (!loading.has(meta.id)) loading.set(meta.id, (async () => { try { blob ||= await store.get('media', meta.id).catch(() => null); if (!blob && meta.src) { const r = await fetch(meta.src); if (!r.ok) throw Error('Media tidak dapat dimuat turun.'); blob = await r.blob(); store.put('media', meta.id, blob).catch(() => { }); } if (!blob) return null; const m = await openBlob(blob, meta); lib.set(meta.id, m); return m; } finally { loading.delete(meta.id); } })());
  return loading.get(meta.id);
}
async function openBlob(blob, meta) {
  const m = { meta, blob };
  if (meta.type === 'lut') m.lut = parseCube(await blob.text());
  else if (meta.type === 'image') { const u = URL.createObjectURL(blob), im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 2560 / Math.max(im.naturalWidth, im.naturalHeight)), c = m.img = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k); c.height = Math.max(1, im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); meta.w = c.width; meta.h = c.height; }
  else {
    const inp = m.input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    m.vt = meta.type === 'video' ? await inp.getPrimaryVideoTrack() : null; m.at = await inp.getPrimaryAudioTrack();
    if (m.vt) { if (!await m.vt.canDecode()) throw Error(`Telefon ini tidak boleh membaca codec video ${await m.vt.getCodec() || 'ini'}.`); m.t0 = await m.vt.getFirstTimestamp(); meta.w = await m.vt.getDisplayWidth(); meta.h = await m.vt.getDisplayHeight(); }
    meta.dur ||= await inp.computeDuration(); meta.audio = !!m.at;
  }
  return m;
}
export async function importFile(file, project) {
  const n = file.name || 'fail', ext = n.split('.').pop().toLowerCase();
  let type = ext === 'cube' ? 'lut' : file.type.startsWith('image/') || /^(heic|heif|png|jpe?g|webp|gif)$/.test(ext) ? 'image' : file.type.startsWith('audio/') || /^(mp3|wav|m4a|aac|ogg|flac)$/.test(ext) ? 'audio' : 'video';
  const meta = { id: uid() + uid(), name: n, type };
  let m = await openBlob(file, meta); if (type === 'video' && !m.vt) { if (!m.at) throw Error('Tiada video atau audio dalam fail ini.'); meta.type = 'audio'; }
  lib.set(meta.id, m); project.media[meta.id] = meta;
  try { await store.put('media', meta.id, file); } catch { m.unsaved = true; }
  return m;
}

// ---- Audio penuh media -> AudioBuffer (mono jika lebih 5 minit untuk jimat ingatan)
export function audioOf(m) {
  return m.audioP ||= (async () => {
    if (!m.meta.audio) return null; let buf;
    try {
      if (!await m.at.canDecode()) throw 0; const rate = await m.at.getSampleRate(), ch = m.meta.dur > 300 ? 1 : Math.min(2, await m.at.getNumberOfChannels()), len = Math.ceil((m.meta.dur + .1) * rate);
      buf = new AudioBuffer({ length: len, numberOfChannels: ch, sampleRate: rate });
      for await (const { buffer: b, timestamp } of new MB.AudioBufferSink(m.at).buffers()) { let o = Math.round((timestamp - (m.t0 > 0 ? 0 : m.t0 || 0)) * rate); for (let c = 0; c < ch; c++) { let d = b.getChannelData(Math.min(c, b.numberOfChannels - 1)); if (ch === 1 && b.numberOfChannels > 1) { const r = b.getChannelData(1); d = d.map((x, i) => (x + r[i]) / 2); } const a = Math.max(0, -o), n = Math.min(d.length - a, len - o - a); if (n > 0) buf.getChannelData(c).set(d.subarray(a, a + n), o + a); } }
    } catch (e) { // iOS lama: tiada AudioDecoder
      if (m.blob.size > 4e8) throw Error('Fail terlalu besar untuk dibaca audionya pada versi iOS ini.');
      buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await m.blob.arrayBuffer());
    }
    m.audio = buf; m.peaks = peaksOf(buf); return buf;
  })().catch(e => { m.audioP = null; m.audioErr = e; console.warn(e); return null; });
}

// ---- Lakaran kecil garis masa
export async function thumbsOf(m) {
  if (m.thumbs) return m.thumbs; const H = 56;
  if (m.img) { const c = document.createElement('canvas'); c.height = H; c.width = Math.max(8, H * m.img.width / m.img.height); c.getContext('2d').drawImage(m.img, 0, 0, c.width, H); return m.thumbs = [{ t: 0, c }]; }
  if (!m.vt) return m.thumbs = []; m.thumbs = [];
  const n = clamp(Math.ceil(m.meta.dur / 1.5), 2, 40), w = Math.round(clamp(H * m.meta.w / m.meta.h, 20, 130) / 2) * 2, sink = new MB.CanvasSink(m.vt, { width: w, height: H, fit: 'cover' });
  const ts = Array.from({ length: n }, (_, i) => m.t0 + (i + .5) * m.meta.dur / n); let i = 0;
  for await (const f of sink.canvasesAtTimestamps(ts)) { if (f) m.thumbs.push({ t: ts[i], c: f.canvas }); i++; }
  return m.thumbs;
}

// ---- Penyuap bingkai: satu penyahkod bagi setiap klip yang aktif
class Feeder {
  constructor(m, box) {
    this.m = m; const k = Math.min(1, box / Math.max(m.meta.w, m.meta.h)), w = Math.max(2, Math.round(m.meta.w * k / 2) * 2), h = Math.max(2, Math.round(m.meta.h * k / 2) * 2);
    const o = { width: w, height: h, fit: 'fill' }; this.sink = new MB.CanvasSink(m.vt, { ...o, poolSize: 4 }); this.free = new MB.CanvasSink(m.vt, o); this.cur = null; this.n = 0;
  }
  async stop() { const it = this.it; this.it = null; this.next = null; await it?.return().catch(() => { }); }
  get(s, rev) { // Bersiri: satu permintaan pada satu masa
    return this.p = (this.p || Promise.resolve()).then(() => this.dead ? null : this._get(s, rev)).catch(e => { console.warn(e); return this.cur; });
  }
  async _get(s, rev) {
    s = clamp(s, 0, this.m.meta.dur - .001) + Math.max(0, this.m.t0); const e = .001;
    if (rev) { // songsang: nyahkod ketulan 0.6s dan main ke belakang
      if (!this.ch || s < this.ch.a - e || s > this.ch.b + e) { await this.stop(); const a = Math.max(this.m.t0, s - .6), f = []; for await (const x of this.free.canvases(a, s + .02)) f.push(x); this.ch = { a, b: s, f }; }
      return this.set(this.ch.f.findLast(x => x.timestamp <= s + e) || this.ch.f[0]);
    }
    this.ch = null;
    if (!this.it || (this.cur && s < this.cur.timestamp - e) || (this.cur && s > this.cur.timestamp + 1.5)) { await this.stop(); this.it = this.sink.canvases(s); const r = await this.it.next(); if (r.done) { await this.stop(); const f = await this.free.getCanvas(s); return this.set(f || this.cur); } this.set(r.value); this.done = false; }
    while (!this.done) { if (!this.next) { const r = await this.it.next(); if (r.done) { this.done = true; break; } this.next = r.value; } if (this.next.timestamp <= s + e) { this.set(this.next); this.next = null; } else break; }
    return this.cur;
  }
  set(f) { if (f && f !== this.cur) { this.cur = f; this.n++; } return this.cur; }
  kill() { this.dead = true; return (this.p || Promise.resolve()).then(() => this.stop()); }
}
export class FrameSource {
  constructor(renderer, box) { this.r = renderer; this.box = box; this.f = new Map(); renderer.getLut = id => lib.get(id)?.lut; }
  feeder(c) { const m = lib.get(c.media); if (!m?.vt) return null; let f = this.f.get(c.id); if (f && f.m !== m) { f.kill(); f = null; } if (!f) this.f.set(c.id, f = new Feeder(m, this.box)); return f; }
  /** Sediakan semua bingkai pada masa t. wait=false: jangan tunggu (main balik langsung). */
  async prepare(p, t, wait = true, ahead = 0) {
    const cs = new Set(); for (const l of layersAt(p, t)) { cs.add(l.a); if (l.b) cs.add(l.b); } const jobs = [], keep = new Set();
    for (const c of cs) if (c.kind === 'video') { keep.add(c.id); const f = this.feeder(c); if (f && (wait || !f.busy)) { f.busy = true; jobs.push(f.get(srcTime(c, t - c.start), c.rev).finally(() => f.busy = false)); } }
    if (ahead) for (const l of layersAt(p, t + ahead)) for (const c of [l.a, l.b]) if (c?.kind === 'video' && !cs.has(c)) { keep.add(c.id); const f = this.feeder(c); if (f && !f.warm) { f.warm = true; f.get(srcTime(c, t + ahead - c.start), c.rev); } }
    for (const [id, f] of this.f) if (!keep.has(id)) { this.f.delete(id); f.kill(); } if (wait) await Promise.all(jobs);
  }
  frames = c => {
    const m = lib.get(c.media); if (!m) return null; if (m.img) return this.r.upload('img' + c.media, m.img, 1);
    const f = this.f.get(c.id); if (!f?.cur) return null; return this.r.upload(c.id, f.cur.canvas, f.n + '/' + f.cur.timestamp);
  };
  clear() { for (const f of this.f.values()) f.kill(); this.f.clear(); }
}

// ---- Eksport
export async function exportVideo(p, o, onProgress, signal) {
  const L = Math.min(p.w, p.h), k = o.res / L, w = Math.round(p.w * k / 2) * 2, h = Math.round(p.h * k / 2) * 2, fps = o.fps, total = duration(p), n = Math.max(1, Math.round(total * fps));
  await loadFonts(p); await Promise.all(Object.values(p.media).map(m => useMedia(m)));
  const bitrate = Math.round(w * h * fps * [.06, .11, .2][o.q] * (fps > 40 ? .7 : 1)), chk = { width: w, height: h, quality: new MB.Quality({ bitrate: bitrate }) };
  let codec = o.codec === 'hevc' && await MB.canEncodeVideo('hevc', chk) ? 'hevc' : await MB.canEncodeVideo('avc', chk) ? 'avc' : null, mp4 = !!codec;
  if (!codec) codec = await MB.getFirstEncodableVideoCodec(['vp9', 'vp8', 'av1'], chk); if (!codec) throw Error(`Telefon ini tidak boleh mengekod ${w}×${h}. Cuba resolusi lebih rendah.`);
  onProgress(0, 'Menggabungkan audio'); const mix = await mixdown(p, o.lufs); if (signal.aborted) throw new DOMException('', 'AbortError');
  let ac = mp4 ? 'aac' : 'opus'; if (mix && mp4 && !await MB.canEncodeAudio('aac')) { onProgress(0, 'Memuatkan pengekod AAC'); (await import('@mediabunny/aac-encoder')).registerAacEncoder(); }
  const out = new MB.Output({ format: mp4 ? new MB.Mp4OutputFormat({ fastStart: 'in-memory' }) : new MB.WebMOutputFormat(), target: new MB.BufferTarget() });
  const cv = document.createElement('canvas'), r = new Renderer(cv); r.resize(w, h); const src = new FrameSource(r, Math.max(w, h));
  const vs = new MB.CanvasSource(cv, { codec, quality: new MB.Quality({ bitrate: bitrate }), keyFrameInterval: 2 }); out.addVideoTrack(vs, { frameRate: fps });
  let as; if (mix) { as = new MB.AudioBufferSource({ codec: ac, quality: new MB.Quality({ bitrate: 192000 }) }); out.addAudioTrack(as); }
  const T0 = performance.now();
  try {
    await out.start(); let aPos = 0; const step = 48000;
    const audioTo = async t => { while (mix && aPos < mix.length && aPos / 48000 < t) { const len = Math.min(step, mix.length - aPos), b = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: 48000 }); for (let c = 0; c < 2; c++) b.copyToChannel(mix.getChannelData(c).subarray(aPos, aPos + len), c); await as.add(b); aPos += len; } };
    for (let i = 0; i < n; i++) {
      if (signal.aborted) throw new DOMException('', 'AbortError'); const t = (i + .0001) / fps; await src.prepare(p, t); if (r.lost) throw Error('Ingatan grafik penuh. Cuba 1080p atau 720p.');
      r.draw(p, t, src.frames); await vs.add(i / fps, 1 / fps); await audioTo(i / fps + 1);
      if (i % 5 === 0) { const e = (performance.now() - T0) / 1000; onProgress(i / n, i > 20 ? `Lebih kurang ${Math.ceil(e / i * (n - i))} saat lagi` : 'Merender'); await new Promise(q => setTimeout(q)); }
    }
    await audioTo(Infinity); onProgress(1, 'Menutup fail'); await out.finalize();
  } catch (e) { await out.cancel().catch(() => { }); throw e; } finally { src.clear(); r.destroy(); }
  return { blob: new Blob([out.target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' }), ext: mp4 ? 'mp4' : 'webm', w, h, codec, lufs: mix?.lufs };
}

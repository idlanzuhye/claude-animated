// Enjin audio: regangan masa WSOLA, buang hingar, EQ, pemampat, gema, ducking, LUFS, pengesanan senyap & rentak.
import { srcTime, val, span, duration, clamp, spAt } from './core.js';
import { lib, audioOf } from './media.js';

export function peaksOf(b, per = 100) { const n = Math.ceil(b.duration * per), o = new Float32Array(n), d = b.getChannelData(0), k = b.sampleRate / per; for (let i = 0; i < n; i++) { let m = 0; for (let j = i * k | 0, e = Math.min(d.length, (i + 1) * k | 0); j < e; j += 3) { const a = Math.abs(d[j]); if (a > m) m = a; } o[i] = m; } return o; }

function fft(re, im, inv) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]];[im[i], im[j]] = [im[j], im[i]]; } } for (let L = 2; L <= n; L <<= 1) { const a = 2 * Math.PI / L * (inv ? 1 : -1), wr = Math.cos(a), wi = Math.sin(a), h = L >> 1; for (let i = 0; i < n; i += L) { let r = 1, q = 0; for (let k = i; k < i + h; k++) { const x = re[k + h] * r - im[k + h] * q, y = re[k + h] * q + im[k + h] * r; re[k + h] = re[k] - x; im[k + h] = im[k] - y; re[k] += x; im[k] += y; const z = r * wr - q * wi; q = r * wi + q * wr; r = z; } } } if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
const nap = () => new Promise(r => setTimeout(r));
/** Pengurangan spektrum: lantai hingar = persentil ke-15 bagi setiap jalur. */
export async function denoise(d, amt) {
  const N = 1024, H = 256, B = N / 2 + 1, F = Math.floor((d.length - N) / H) + 1; if (F < 8) return d; const w = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), re = new Float32Array(N), im = new Float32Array(N);
  const st = Math.max(1, Math.floor(F / 400)), S = Array.from({ length: B }, () => []); for (let f = 0; f < F; f += st) { for (let i = 0; i < N; i++) { re[i] = d[f * H + i] * w[i]; im[i] = 0; } fft(re, im); for (let k = 0; k < B; k++) S[k].push(Math.hypot(re[k], im[k])); }
  const floor = S.map(a => a.sort((x, y) => x - y)[Math.floor(a.length * .15)] * 1.6), out = new Float32Array(d.length), nrm = new Float32Array(d.length), g = new Float32Array(B).fill(1), min = 1 - amt * .96;
  for (let f = 0; f < F; f++) { for (let i = 0; i < N; i++) { re[i] = d[f * H + i] * w[i]; im[i] = 0; } fft(re, im); for (let k = 0; k < B; k++) { const m = Math.hypot(re[k], im[k]), q = Math.max(min, Math.min(1, 1 - (1.2 + amt) * floor[k] / (m + 1e-9))); g[k] = q > g[k] ? q * .6 + g[k] * .4 : q * .25 + g[k] * .75; re[k] *= g[k]; im[k] *= g[k]; if (k && k < N / 2) { re[N - k] *= g[k]; im[N - k] *= g[k]; } } fft(re, im, true); for (let i = 0; i < N; i++) { out[f * H + i] += re[i] * w[i]; nrm[f * H + i] += w[i] * w[i]; } if (f % 1500 === 0) await nap(); }
  for (let i = 0; i < out.length; i++) out[i] = nrm[i] > .05 ? out[i] / nrm[i] : d[i] * min; return out;
}
/** WSOLA: map(sampelKeluar) -> sampel sumber. Mengekalkan nada pada apa-apa laju, termasuk songsang. */
export async function stretch(chs, outLen, map, rate, rev) {
  if (rev) { chs = chs.map(c => c.slice().reverse()); } const N = Math.round(rate * .04) & ~1, H = N / 2, S = Math.round(rate * .01), L = chs[0].length, m = chs[1] ? chs[0].map((x, i) => x + chs[1][i]) : chs[0], win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / N)), out = chs.map(() => new Float32Array(outLen + N)); let prev = -1;
  for (let o = -H, q = 0; o < outLen; o += H, q++) {
    let t = Math.round(map(Math.max(0, o + H)) - H), best = t;
    if (prev >= 0) { const nat = prev + H; if (Math.abs(nat - t) < 2) best = nat; else { let bs = -1e9; const sc = c => { let a = 0, e = 1e-9; for (let i = 0; i < H; i += 8) { const x = m[nat + i] || 0, y = m[c + i] || 0; a += x * y; e += y * y; } return a / Math.sqrt(e); }; for (let c = t - S; c <= t + S; c += 6) { const v = sc(c); if (v > bs) { bs = v; best = c; } } const b0 = best; for (let c = b0 - 5; c <= b0 + 5; c++) { const v = sc(c); if (v > bs) { bs = v; best = c; } } } }
    for (let c = 0; c < chs.length; c++) { const d = chs[c], u = out[c]; for (let i = 0; i < N; i++) { const p = o + i, s = best + i; if (p >= 0 && s >= 0 && s < L) u[p] += d[s] * win[i]; } } prev = best; if (q % 2000 === 0) await nap();
  } return out.map(c => c.subarray(0, outLen));
}
const cache = new Map();
/** Sediakan penimbal untuk klip: {buf, off, rate} */
async function prepped(c) {
  const m = lib.get(c.media); if (!m) return null; const src = await audioOf(m); if (!src) return null; const pit = c.a.pit || 0, dn = c.a.dn || 0, sp = c.speed || 1;
  if (!pit && !dn && !c.curve && sp === 1 && !c.rev) return { buf: src, off: c.in, rate: 1 };
  const key = JSON.stringify([c.media, c.in, c.dur, sp, c.curve, c.rev, pit, dn]); if (cache.has(key)) return cache.get(key);
  const pr = (async () => {
    const R = src.sampleRate, a = Math.floor(c.in * R), b = Math.min(src.length, Math.ceil((c.in + span(c)) * R)); if (b - a < 256) return null; let ch = []; for (let i = 0; i < src.numberOfChannels; i++) ch.push(src.getChannelData(i).slice(a, b));
    if (dn) ch = await Promise.all(ch.map(d => denoise(d, dn))); const f = 2 ** (pit / 12), n = Math.ceil(c.dur * f * R), fwd = { ...c, rev: false, in: 0 };
    if (pit || c.curve || sp !== 1) ch = await stretch(ch, n, o => srcTime(fwd, o / R / f) * R, R, c.rev); else if (c.rev) ch.forEach(d => d.reverse());
    const buf = new AudioBuffer({ length: ch[0].length, numberOfChannels: ch.length, sampleRate: R }); ch.forEach((d, i) => buf.copyToChannel(d, i)); return { buf, off: 0, rate: f };
  })(); cache.set(key, pr); if (cache.size > 24) cache.delete(cache.keys().next().value); return pr;
}
export const audible = (tr, c) => !tr.mute && (c.kind === 'audio' || c.kind === 'video') && !c.mute && c.media;
const clipsOf = p => { const solo = p.tracks.some(t => t.solo); return p.tracks.filter(t => !solo || t.solo).flatMap(tr => tr.clips.filter(c => audible(tr, c)).map(c => ({ tr, c }))); };

/** Sampul suara (20 Hz) bagi klip yang bukan ducking. */
function speechEnv(p, cs) { const n = Math.ceil(duration(p) * 20) + 2, e = new Float32Array(n); for (const { c } of cs) { if (c.a.duck || p.media[c.media]?.sfx) continue; const pk = lib.get(c.media)?.peaks; if (!pk) continue; for (let i = Math.floor(c.start * 20); i < (c.start + c.dur) * 20 && i < n; i++) { const s = Math.floor(srcTime(c, i / 20 - c.start) * 100); let m = 0; for (let j = s; j < s + 6; j++) m = Math.max(m, pk[j] || 0); if (m * val(c, 'vol', i / 20 - c.start) > .04) e[i] = 1; } } let v = 0; const o = new Float32Array(n); for (let i = 0; i < n; i++) { const tg = Math.max(e[i], e[i + 1] || 0, e[i + 2] || 0, e[i + 3] || 0); v += (tg - v) * (tg > v ? .45 : .09); o[i] = v; } return o; }
let irs = new WeakMap(); const ir = x => { if (irs.has(x)) return irs.get(x); const b = x.createBuffer(2, x.sampleRate * 1.6, x.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } irs.set(x, b); return b; };

/** Bina graf audio penuh. x = AudioContext/OfflineAudioContext, t0 = masa projek, at = masa konteks. */
export async function schedule(x, p, t0, dest, at) {
  const cs = clipsOf(p); await Promise.all(cs.map(({ c }) => { const m = lib.get(c.media); return m && audioOf(m); })); const env = cs.some(q => q.c.a.duck) ? speechEnv(p, cs) : null, bufs = await Promise.all(cs.map(q => q.c.start + q.c.dur > t0 ? prepped(q.c).catch(() => null) : null)), nodes = []; if (typeof at === 'function') at = at();
  cs.forEach(({ tr, c }, i) => {
    const b = bufs[i]; if (!b) return; const lt = Math.max(0, t0 - c.start), left = c.dur - lt; if (left < .02) return; const when = at + Math.max(0, c.start - t0), s = x.createBufferSource(); s.buffer = b.buf; s.playbackRate.value = b.rate;
    let n = s; const link = q => { n.connect(q); n = q; }, bq = (type, f, g, q) => { const z = x.createBiquadFilter(); z.type = type; z.frequency.value = f; if (g != null) z.gain.value = g; if (q) z.Q.value = q; link(z); }, a = c.a;
    if (a.hp) bq('highpass', a.hp); if (a.eqL) bq('lowshelf', 180, a.eqL); if (a.eqM) bq('peaking', 1800, a.eqM, .8); if (a.eqH) bq('highshelf', 5500, a.eqH);
    if (a.vfx === 'phone') { bq('highpass', 400); bq('lowpass', 3000); } if (a.vfx === 'muffle') bq('lowpass', 600); if (a.vfx === 'robot') { const g = x.createGain(), o = x.createOscillator(); g.gain.value = 0; o.frequency.value = 55; o.connect(g.gain); o.start(when); o.stop(when + left + .1); nodes.push(o); link(g); }
    if (a.cmp) { const z = x.createDynamicsCompressor(); z.threshold.value = -12 - 24 * a.cmp; z.ratio.value = 2 + 6 * a.cmp; z.attack.value = .006; z.release.value = .18; link(z); }
    const g = x.createGain(), N = Math.max(2, Math.min(6000, Math.ceil(left * 40))), cv = new Float32Array(N), fi = Math.max(.008, a.fi || 0), fo = Math.max(.008, a.fo || 0);
    for (let j = 0; j < N; j++) { const t = lt + left * j / (N - 1); let v = val(c, 'vol', t) * tr.vol * clamp(t / fi, 0, 1) * clamp((c.dur - t) / fo, 0, 1); if (env && a.duck) v *= 1 - a.duck * .85 * (env[Math.floor((c.start + t) * 20)] || 0); cv[j] = v; } g.gain.setValueAtTime(0, 0); g.gain.setValueCurveAtTime(cv, when, left); link(g);
    if (x.createStereoPanner && (c.p.pan || c.kf?.pan?.length)) { const z = x.createStereoPanner(); z.pan.value = val(c, 'pan', lt); if (c.kf?.pan?.length) { const pc = Float32Array.from({ length: N }, (_, j) => val(c, 'pan', lt + left * j / (N - 1))); z.pan.setValueCurveAtTime(pc, when, left); } link(z); }
    n.connect(dest); if (a.rev) { const z = x.createConvolver(), w = x.createGain(); z.buffer = ir(x); w.gain.value = a.rev * .7; n.connect(z); z.connect(w); w.connect(dest); nodes.push(w); } if (a.ech) { const z = x.createDelay(1), f = x.createGain(), w = x.createGain(); z.delayTime.value = .28; f.gain.value = a.ech * .55; w.gain.value = a.ech * .7; n.connect(z); z.connect(f); f.connect(z); z.connect(w); w.connect(dest); nodes.push(w); }
    s.start(when, b.off + lt * b.rate, left * b.rate); nodes.push(s, n);
  }); return nodes;
}

// ---- Pemain langsung
export const live = { x: null };
export function unlock() { if (!live.x) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } const x = live.x = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); live.out = x.createGain(); const l = x.createDynamicsCompressor(); l.threshold.value = -2; l.ratio.value = 20; l.knee.value = 0; l.attack.value = .002; live.out.connect(l); l.connect(x.destination); live.an = x.createAnalyser(); live.an.fftSize = 1024; l.connect(live.an); } return live.x.resume(); }
export async function playFrom(p, t) { stop(); const id = live.id = {}, x = live.x; live.out.gain.value = p.master ?? 1; const ns = await schedule(x, p, t, live.out, () => { live.at = x.currentTime + .06; live.t0 = t; return live.at; }); if (live.id !== id) { kill(ns); return false; } live.nodes = ns; return true; }
const kill = ns => ns?.forEach(n => { try { n.stop?.(); } catch { } n.disconnect(); });
export function stop() { live.id = null; kill(live.nodes); live.nodes = null; }
export const clock = () => live.t0 + Math.max(0, live.x.currentTime - live.at);
export function level() { if (!live.an) return 0; const d = live.lv ||= new Float32Array(1024); live.an.getFloatTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return m; }

// ---- Ukuran dan campuran akhir
export function lufs(L, R) { // ITU-R BS.1770-4, 48 kHz
  const f = d => { let a1 = 0, a2 = 0, b1 = 0, b2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0; return Float32Array.from(d, x => { const y = 1.53512485958697 * x - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * y1 - .73248077421585 * y2; a2 = a1; a1 = x; y2 = y1; y1 = y; const z = y - 2 * b1 + b2 + 1.99004745483398 * z1 - .99007225036621 * z2; b2 = b1; b1 = y; z2 = z1; z1 = z; return z; }); };
  const l = f(L), r = f(R), H = 4800, q = []; for (let i = 0; i + H <= l.length; i += H) { let s = 0; for (let j = i; j < i + H; j++) s += l[j] * l[j] + r[j] * r[j]; q.push(s / H); } const B = []; for (let i = 0; i + 4 <= q.length; i++) B.push((q[i] + q[i + 1] + q[i + 2] + q[i + 3]) / 4);
  const dB = e => -.691 + 10 * Math.log10(e + 1e-12), mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), g = B.filter(e => dB(e) > -70); if (!g.length) return -Infinity; const th = dB(mean(g)) - 10; return dB(mean(g.filter(e => dB(e) > th)));
}
function limit(chs, ceil) { const K = 64, n = Math.ceil(chs[0].length / K), g = new Float32Array(n + 1).fill(1); for (let b = 0; b < n; b++) { let m = 0; for (const d of chs) for (let i = b * K; i < Math.min(d.length, (b + 1) * K); i++) m = Math.max(m, Math.abs(d[i])); if (m > ceil) g[b] = ceil / m; } const h = g.map((_, i) => { let m = 1; for (let j = Math.max(0, i - 5); j <= Math.min(n, i + 5); j++) m = Math.min(m, g[j]); return m; }), s = h.map((_, i) => { let a = 0, c = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n, i + 4); j++) { a += h[j]; c++; } return a / c; }); for (const d of chs) for (let i = 0; i < d.length; i++) { const b = i / K, j = b | 0; d[i] = clamp(d[i] * (s[j] + (s[Math.min(n, j + 1)] - s[j]) * (b - j)), -ceil, ceil); } }
export async function mixdown(p, target) {
  if (!clipsOf(p).length) return null; const x = new OfflineAudioContext(2, Math.max(1, Math.ceil(duration(p) * 48000)), 48000), g = x.createGain(); g.gain.value = p.master ?? 1; g.connect(x.destination); const n = await schedule(x, p, 0, g, 0); if (!n.length) return null; const b = await x.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1);
  const adj = () => { const m = lufs(L, R); if (target && isFinite(m)) { const k = 10 ** (clamp(target - m, -30, 24) / 20); for (let i = 0; i < L.length; i++) { L[i] *= k; R[i] *= k; } } limit([L, R], .87); }; adj(); if (target) adj(); b.lufs = lufs(L, R); return b;
}

// ---- Analisis
export function silences(pk, a, b, min = .45) { // julat senyap dalam saat sumber
  const s = Array.from(pk.slice(a * 100, b * 100)).sort((x, y) => x - y), fl = s[Math.floor(s.length * .1)] || 0, top = s[Math.floor(s.length * .95)] || 0, th = Math.max(.012, fl + (top - fl) * .12), out = []; let st = -1; const N = Math.min(pk.length, Math.floor(b * 100));
  for (let i = Math.floor(a * 100); i <= N; i++) { const q = i < N && pk[i] < th; if (q && st < 0) st = i; if (!q && st >= 0) { if ((i - st) / 100 >= min) out.push([st / 100, i / 100]); st = -1; } } return out;
}
export function beats(b) { // tempo melalui autokorelasi fluks tenaga, kemudian fasa
  const R = b.sampleRate, H = Math.round(R / 100), d = b.getChannelData(0), n = Math.min(12000, Math.floor(d.length / H)), e = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { let s = 0; for (let j = i * H; j < (i + 1) * H; j += 2) { lp += (d[j] - lp) * .04; s += lp * lp * 4 + d[j] * d[j] * .3; } e[i] = Math.log(1e-6 + s); } const f = e.map((v, i) => i ? Math.max(0, v - e[i - 1]) : 0), avg = f.reduce((a, v) => a + v, 0) / n; for (let i = 0; i < n; i++) f[i] = Math.max(0, f[i] - avg);
  let bl = 50, bs = -1; for (let L = 33; L <= 100; L += .25) { let s = 0; for (let i = 0; i + 2 * L + 1 < n; i++) if (f[i]) s += f[i] * (Math.max(f[Math.round(i + L)], f[Math.floor(i + L)]) + .5 * f[Math.round(i + 2 * L)]); s *= Math.exp(-.5 * (Math.log2(L / 50) / .9) ** 2); if (s > bs) { bs = s; bl = L; } } let ph = 0, pb = -1; for (let q = 0; q < bl; q++) { let s = 0; for (let i = q; i < n; i += bl) s += f[Math.round(i)] || 0; if (s > pb) { pb = s; ph = q; } }
  const out = []; for (let t = ph / 100; t < b.duration; t += bl / 100) out.push(t); return { bpm: Math.round(6000 / bl), times: out };
}

// ---- Kesan bunyi yang dijana sendiri (bebas hak cipta)
export const SFX = { whoosh: 'Whoosh', pop: 'Pop', klik: 'Klik', ding: 'Ding', boom: 'Boom', riser: 'Riser', tekan: 'Kamera', salah: 'Salah' };
export function synth(name) {
  const D = { whoosh: .6, pop: .14, klik: .05, ding: 1.2, boom: 1.4, riser: 1.8, tekan: .22, salah: .5 }[name], R = 48000, n = D * R | 0, d = new Float32Array(n); let lp = 0, ph = 0; const S = (f, i) => Math.sin(6.28318 * f * i / R), nz = () => Math.random() * 2 - 1;
  for (let i = 0; i < n; i++) { const t = i / R, u = i / n; let v = 0; if (name === 'whoosh') { lp += (nz() - lp) * (.03 + .35 * Math.sin(Math.PI * u) ** 2); v = lp * Math.sin(Math.PI * u) ** 1.5 * 1.3; } if (name === 'pop') { ph += (900 * Math.exp(-t * 28) + 160) / R; v = Math.sin(6.28318 * ph) * Math.exp(-t * 32); } if (name === 'klik') v = nz() * Math.exp(-t * 220) * .7 + S(2100, i) * Math.exp(-t * 140) * .3; if (name === 'ding') v = (S(1320, i) + .5 * S(2640, i) + .25 * S(3965, i)) * Math.exp(-t * 4) * .5; if (name === 'boom') { ph += (110 * Math.exp(-t * 7) + 34) / R; lp += (nz() - lp) * .05; v = Math.sin(6.28318 * ph) * Math.exp(-t * 2.8) + lp * Math.exp(-t * 7) * .8; } if (name === 'riser') { ph += (180 + 1500 * u * u) / R; lp += (nz() - lp) * (.05 + u * .5); v = (lp * .5 + Math.sin(6.28318 * ph) * .25) * u * u; } if (name === 'tekan') v = nz() * (Math.exp(-t * 90) + (t > .1 ? Math.exp(-(t - .1) * 70) : 0)) * .6; if (name === 'salah') v = Math.sign(S(t < .22 ? 220 : 165, i)) * .25 * (t > .2 && t < .23 ? 0 : 1) * Math.min(1, (D - t) * 20); d[i] = v * .8 * Math.min(1, i / 48); } return wav([d], R);
}
export function wav(chs, R) { const n = chs[0].length, C = chs.length, v = new DataView(new ArrayBuffer(44 + n * C * 2)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + n * C * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, C, true); v.setUint32(24, R, true); v.setUint32(28, R * C * 2, true); v.setUint16(32, C * 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * C * 2, true); for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < C; c++, o += 2) v.setInt16(o, clamp(chs[c][i], -1, 1) * 32767, true); return new Blob([v.buffer], { type: 'audio/wav' }); }

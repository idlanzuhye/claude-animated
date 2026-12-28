// Model projek: struktur data, sifat boleh-keyframe, masa sumber, sejarah.
export const uid = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const EPS = 1e-4;

// nama: [lalai, min, max, langkah, label]
export const PROPS = {
  x: [0, -1.5, 1.5, .002, 'Kedudukan X'], y: [0, -1.5, 1.5, .002, 'Kedudukan Y'],
  s: [1, .05, 6, .01, 'Skala'], r: [0, -180, 180, .5, 'Putaran'], o: [1, 0, 1, .01, 'Kelegapan'],
  cl: [0, 0, .95, .005, 'Pangkas kiri'], cr: [0, 0, .95, .005, 'Pangkas kanan'],
  ct: [0, 0, .95, .005, 'Pangkas atas'], cb: [0, 0, .95, .005, 'Pangkas bawah'],
  ex: [0, -3, 3, .02, 'Dedahan'], co: [0, -1, 1, .01, 'Kontras'], te: [0, -1, 1, .01, 'Suhu'], ti: [0, -1, 1, .01, 'Rona hijau-merah'],
  sa: [0, -1, 1, .01, 'Ketepuan'], vi: [0, -1, 1, .01, 'Kerancakan'], hi: [0, -1, 1, .01, 'Kawasan cerah'], sh: [0, -1, 1, .01, 'Bayang'],
  wh: [0, -1, 1, .01, 'Putih'], bl: [0, -1, 1, .01, 'Hitam'], fa: [0, 0, 1, .01, 'Pudar'],
  lX: [0, -1, 1, .01, 'Lift X'], lY: [0, -1, 1, .01, 'Lift Y'], lL: [0, -1, 1, .01, 'Lift'],
  mX: [0, -1, 1, .01, 'Gamma X'], mY: [0, -1, 1, .01, 'Gamma Y'], mL: [0, -1, 1, .01, 'Gamma'],
  gX: [0, -1, 1, .01, 'Gain X'], gY: [0, -1, 1, .01, 'Gain Y'], gL: [0, -1, 1, .01, 'Gain'],
  qh: [30, 0, 360, 1, 'Warna sasaran'], qw: [30, 5, 180, 1, 'Lebar julat'], qs: [.12, 0, 1, .01, 'Ketepuan minimum'],
  ah: [0, -180, 180, 1, 'Anjak rona'], as: [0, -1, 1, .01, 'Ketepuan kawasan'], al: [0, -1, 1, .01, 'Kecerahan kawasan'],
  li: [1, 0, 1, .01, 'Kekuatan LUT'],
  shp: [0, 0, 1, .01, 'Ketajaman'], blur: [0, 0, 1, .005, 'Kabur'], grain: [0, 0, 1, .01, 'Butiran filem'], vig: [0, -1, 1, .01, 'Vignet'],
  kT: [.18, .01, .6, .005, 'Toleransi'], kS: [.08, .005, .4, .005, 'Kelembutan tepi'], kP: [.6, 0, 1, .01, 'Buang pantulan warna'],
  mx: [.5, 0, 1, .005, 'Topeng X'], my: [.5, 0, 1, .005, 'Topeng Y'], mw: [.6, .02, 2, .005, 'Lebar topeng'], mh: [.6, .02, 2, .005, 'Tinggi topeng'],
  ma: [0, -180, 180, 1, 'Putar topeng'], mf: [.05, 0, 1, .005, 'Lembut tepi topeng'],
  fRgb: [0, 0, 1, .01, 'Pecah RGB'], fGli: [0, 0, 1, .01, 'Glitch'], fVhs: [0, 0, 1, .01, 'Pita VHS'], fPix: [0, 0, 1, .01, 'Piksel'],
  fShk: [0, 0, 1, .01, 'Gegar kamera'], fPul: [0, 0, 1, .01, 'Denyut zoom'], fWav: [0, 0, 1, .01, 'Ombak'], fGlo: [0, 0, 1, .01, 'Cahaya lembut'],
  fLek: [0, 0, 1, .01, 'Kebocoran cahaya'], fMir: [0, 0, 1, 1, 'Cermin'], fKal: [0, 0, 1, 1, 'Kaleidoskop'], fPos: [0, 0, 1, .01, 'Poster'],
  fFsh: [0, 0, 1, .01, 'Mata ikan'], fRad: [0, 0, 1, .01, 'Kabur zoom'],
  vol: [1, 0, 3, .01, 'Kelantangan'], pan: [0, -1, 1, .01, 'Kiri / kanan'],
};
export const GPU = Object.keys(PROPS).filter(k => k !== 'vol' && k !== 'pan');
// Sifat audio tanpa keyframe
export const APROPS = {
  fi: [0, 0, 5, .05, 'Fade masuk (saat)'], fo: [0, 0, 5, .05, 'Fade keluar (saat)'],
  dn: [0, 0, 1, .05, 'Kurangkan hingar'], pit: [0, -12, 12, 1, 'Nada (semiton)'],
  hp: [0, 0, 400, 10, 'Potong bas rendah (Hz)'], eqL: [0, -18, 18, .5, 'Bas'], eqM: [0, -18, 18, .5, 'Tengah'], eqH: [0, -18, 18, .5, 'Treble'],
  cmp: [0, 0, 1, .05, 'Pemampat'], rev: [0, 0, 1, .05, 'Gema bilik'], ech: [0, 0, 1, .05, 'Echo'], duck: [0, 0, 1, .05, 'Perlahan bila ada suara'],
};

const E = {
  lin: u => u, hold: () => 0, io: u => u * u * (3 - 2 * u), in: u => u * u * u, out: u => 1 - (1 - u) ** 3,
  back: u => { const c = 1.70158; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; },
  bounce: u => { const n = 7.5625, d = 2.75; return u < 1 / d ? n * u * u : u < 2 / d ? n * (u -= 1.5 / d) * u + .75 : u < 2.5 / d ? n * (u -= 2.25 / d) * u + .9375 : n * (u -= 2.625 / d) * u + .984375; },
};
export const ease = E;
export const EASES = { io: 'Lembut', lin: 'Lurus', in: 'Mula perlahan', out: 'Henti perlahan', back: 'Terlajak', bounce: 'Melantun', hold: 'Tahan' };

export function val(c, k, t) {
  const f = c.kf?.[k];
  if (!f?.length) return c.p[k] ?? PROPS[k][0];
  if (t <= f[0].t) return f[0].v;
  for (let i = 1; i < f.length; i++) if (t < f[i].t) {
    const a = f[i - 1], b = f[i];
    return a.v + (b.v - a.v) * E[a.e || 'io']((t - a.t) / (b.t - a.t));
  }
  return f.at(-1).v;
}
export function setKey(c, k, t, v) {
  const f = (c.kf ||= {})[k] ||= [];
  const i = f.findIndex(q => Math.abs(q.t - t) < .02);
  if (i >= 0) f[i].v = v; else { f.push({ t, v, e: 'io' }); f.sort((a, b) => a.t - b.t); }
}
export function setVal(c, k, t, v) { if (c.kf?.[k]?.length) setKey(c, k, t, v); else c.p[k] = v; }

// ---- Kelajuan. curve = [[u, laju]...] merentas klip; I(u) = kamiran laju 0..u
export const spAt = (cv, u) => { for (let i = 1; i < cv.length; i++) if (u <= cv[i][0]) { const a = cv[i - 1], b = cv[i]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0] || 1); } return cv.at(-1)[1]; };
export function integ(cv, u) {
  let s = 0;
  for (let i = 1; i < cv.length; i++) {
    const a = cv[i - 1], b = cv[i]; if (u <= a[0]) break;
    const e = Math.min(u, b[0]); s += (e - a[0]) * (a[1] + spAt([a, b], e)) / 2;
  }
  return s;
}
export const avgSpeed = c => c.curve ? integ(c.curve, 1) : c.speed || 1;
export const span = c => c.dur * avgSpeed(c);
export function srcTime(c, t) { // t = masa dalam klip; boleh di luar 0..dur (peralihan)
  let q;
  if (!c.curve) q = t * (c.speed || 1);
  else if (t < 0) q = t * c.curve[0][1];
  else if (t > c.dur) q = span(c) + (t - c.dur) * c.curve.at(-1)[1];
  else q = c.dur * integ(c.curve, t / c.dur);
  return c.rev ? c.in + span(c) - q : c.in + q;
}
const subCurve = (cv, a, b) => {
  const pts = [[a, spAt(cv, a)], ...cv.filter(p => p[0] > a + 1e-6 && p[0] < b - 1e-6), [b, spAt(cv, b)]];
  return pts.map(p => [(p[0] - a) / (b - a), p[1]]);
};
/** Potong klip kepada [a,b] (masa dalam klip). Mengubah klip terus. */
export function slice(c, a, b) {
  const s0 = srcTime(c, a), s1 = srcTime(c, b);
  if (c.curve) c.curve = subCurve(c.curve, a / c.dur, b / c.dur);
  if (c.media) c.in = Math.min(s0, s1);
  for (const k in c.kf || {}) {
    const f = c.kf[k]; if (!f.length) continue;
    const v0 = val(c, k, a), v1 = val(c, k, b);
    c.kf[k] = [{ t: 0, v: v0, e: f.findLast(q => q.t <= a)?.e || 'io' }, ...f.filter(q => q.t > a + .02 && q.t < b - .02).map(q => ({ ...q, t: q.t - a })), { t: b - a, v: v1, e: 'io' }];
  }
  if (c.words) c.words = c.words.filter(w => w.t < b && w.t >= a - .01).map(w => ({ ...w, t: Math.max(0, w.t - a) }));
  c.start += a; c.dur = b - a;
  return c;
}

export const newTrack = type => ({ id: uid(), type, clips: [], hide: false, mute: false, vol: 1 });
export const newProject = (w = 1080, h = 1920) => ({ id: uid(), name: 'Projek baharu', w, h, fps: 30, bg: '#000000', bgBlur: false, tracks: [newTrack('main')], media: {}, markers: [], master: 1 });
export const newClip = (kind, o = {}) => ({ id: uid(), kind, start: 0, dur: 3, in: 0, p: {}, a: {}, ...o });
export const visual = c => c.kind !== 'audio';
export const mainOf = p => p.tracks.find(t => t.type === 'main');
export const duration = p => Math.max(0, ...p.tracks.flatMap(t => t.clips.map(c => c.start + c.dur)));
export function find(p, id) { for (const tr of p.tracks) { const i = tr.clips.findIndex(c => c.id === id); if (i >= 0) return { tr, i, c: tr.clips[i] }; } return null; }
/** Lorong utama sentiasa bersambung; lorong kosong dibuang; peralihan dihadkan. */
export function pack(p) {
  let t = 0; const m = mainOf(p);
  m.clips.forEach((c, i) => { c.start = t; t += c.dur; const n = m.clips[i + 1]; if (c.tr) c.tr.d = clamp(c.tr.d, .1, n ? Math.min(2, c.dur * .9, n.dur * .9) : 2); });
  p.tracks = p.tracks.filter(tr => tr.type === 'main' || tr.clips.length);
  for (const tr of p.tracks) if (tr !== m) tr.clips.sort((a, b) => a.start - b.start);
}
/** Letak klip pada lorong yang ada ruang; cipta lorong jika perlu. */
export function place(p, c, prefer) {
  const type = c.kind === 'audio' ? 'audio' : 'over';
  const free = tr => tr.type === type && !tr.clips.some(q => q.id !== c.id && q.start < c.start + c.dur - EPS && q.start + q.dur > c.start + EPS);
  let tr = p.tracks.find(t => t.id === prefer && free(t)) || p.tracks.findLast(free);
  // Klip visual baharu mesti di atas apa yang dilindunginya
  if (type === 'over' && !prefer) { const top = p.tracks.findLastIndex(t => t.type === 'over' && !free(t)); if (tr && p.tracks.indexOf(tr) < top) tr = null; }
  if (!tr) { tr = newTrack(type); p.tracks.push(tr); }
  tr.clips.push(c); tr.clips.sort((a, b) => a.start - b.start);
  return tr;
}
export function splitAt(p, id, t) {
  const f = find(p, id); if (!f) return null; const { tr, i, c } = f, lt = t - c.start;
  if (lt < .05 || lt > c.dur - .05) return null;
  const b = structuredClone(c); b.id = uid();
  slice(b, lt, c.dur); slice(c, 0, lt); delete c.tr;
  if (c.anim) { delete b.anim?.in; delete c.anim.out; }
  b.a.fi = 0; c.a.fo = 0;
  tr.clips.splice(i + 1, 0, b); return b;
}

export class History {
  constructor(get, set) { this.get = get; this.set = set; this.reset(); }
  reset() { this.u = []; this.r = []; this.cur = JSON.stringify(this.get()); }
  commit() { const s = JSON.stringify(this.get()); if (s === this.cur) return false; this.u.push(this.cur); if (this.u.length > 100) this.u.shift(); this.r = []; this.cur = s; return true; }
  step(from, to) { if (!from.length) return false; to.push(this.cur); this.cur = from.pop(); this.set(JSON.parse(this.cur)); return true; }
  undo() { return this.step(this.u, this.r); }
  redo() { return this.step(this.r, this.u); }
}

export const fmt = (t, fps = 30) => { const f = Math.round(t * fps), s = Math.floor(f / fps); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${String(f % fps).padStart(2, '0')}`; };

// ---- SRT / VTT
export function parseSubs(txt) {
  const T = s => s.trim().replace(',', '.').split(':').reduce((a, b) => a * 60 + +b, 0), out = [];
  for (const blk of txt.replace(/\r/g, '').split(/\n\n+/)) {
    const L = blk.split('\n'), i = L.findIndex(l => l.includes('-->')); if (i < 0) continue;
    const [a, b] = L[i].split('-->').map(s => T(s.trim().split(/\s/)[0]));
    const text = L.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').trim(); if (text && b > a) out.push({ a, b, text });
  }
  return out;
}
export function toSrt(p) {
  const T = t => { const m = Math.round(t * 1000), z = (n, l = 2) => String(n).padStart(l, '0'); return `${z(Math.floor(m / 36e5))}:${z(Math.floor(m / 6e4) % 60)}:${z(Math.floor(m / 1e3) % 60)},${z(m % 1000, 3)}`; };
  return p.tracks.flatMap(t => t.clips).filter(c => c.cap).sort((a, b) => a.start - b.start).map((c, i) => `${i + 1}\n${T(c.start)} --> ${T(c.start + c.dur)}\n${c.text.t}\n`).join('\n');
}

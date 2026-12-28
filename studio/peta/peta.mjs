#!/usr/bin/env node
// Real places from OpenStreetMap, as small JSON in metres that src/lib/Peta.tsx turns into a 3D city.
//   npm run peta -- <slug> cari "Masjid Putra, Putrajaya"            what the name finds
//   npm run peta -- <slug> ambil <nama> "Masjid Putra, Putrajaya" [radius=500]
//   npm run peta -- <slug> ambil <nama> 2.9361,101.6887 [radius=500]
// Free public servers: one request at a time, cached, never in a loop. Data is ODbL: the film must show PetaKredit.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const cache = path.join(root, ".cache/peta");
const UA = { "user-agent": "animation-studio-map-tool/1.0" };
const SERVERS = ["https://overpass-api.de", "https://overpass.private.coffee", "https://maps.mail.ru/osm/tools/overpass"];
const fail = (m) => { console.error(`GAGAL: ${m}`); process.exit(1); };
const [slug, cmd, ...args] = process.argv.slice(2);
const USE = 'guna: npm run peta -- <slug> cari "tempat" | ambil <nama> "tempat"|lat,lon [radius]';
const okName = (s) => /^[a-z0-9][a-z0-9-]*$/.test(s ?? "");

async function cached(key, get) {
  const f = path.join(cache, `${createHash("sha1").update(key).digest("hex")}.json`);
  if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  const v = await get();
  mkdirSync(cache, { recursive: true });
  writeFileSync(f, JSON.stringify(v));
  return v;
}
const search = (q) => cached(`cari ${q}`, async () => {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "jsonv2", limit: "5" })}`, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`carian tempat: HTTP ${r.status}`);
  return r.json();
});
const overpass = (query) => cached(query, async () => {
  const why = [];
  for (const s of [...SERVERS, ...SERVERS]) {
    try {
      const r = await fetch(`${s}/api/interpreter`, { method: "POST", headers: UA, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(60000) });
      const text = await r.text();
      if (!r.ok || text[0] !== "{") throw new Error(`HTTP ${r.status}`);
      const j = JSON.parse(text);
      if (j.remark) throw new Error(j.remark); // a timeout answers 200 with partial data
      return j;
    } catch (e) { why.push(`${new URL(s).host}: ${e.message}`); await new Promise((r) => setTimeout(r, 3000)); }
  }
  throw new Error(`semua pelayan OpenStreetMap sibuk, cuba lagi sebentar\n  ${why.join("\n  ")}`);
});

/** Joins relation members into closed rings. */
function rings(ways) {
  const left = ways.map((w) => w.slice()), out = [], same = (a, b) => a[0] === b[0] && a[1] === b[1];
  while (left.length) {
    const r = left.pop();
    for (let hit = true; hit && !same(r[0], r.at(-1));) {
      hit = false;
      for (let i = 0; i < left.length; i++) {
        const w = left[i], end = r.at(-1);
        if (same(w[0], end)) r.push(...w.slice(1)); else if (same(w.at(-1), end)) r.push(...w.reverse().slice(1)); else continue;
        left.splice(i, 1); hit = true; break;
      }
    }
    if (r.length > 3 && same(r[0], r.at(-1))) out.push(r.slice(0, -1));
  }
  return out;
}
/** Sutherland-Hodgman: lakes and forests can be far larger than the picture. */
function clip(poly, R) {
  for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const inside = (p) => p[axis] * sign <= R, out = [];
    poly.forEach((b, i) => {
      const a = poly.at(i - 1), k = (R * sign - a[axis]) / (b[axis] - a[axis]);
      const x = () => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      if (inside(a) !== inside(b)) out.push(x());
      if (inside(b)) out.push(b);
    });
    poly = out;
    if (!poly.length) return poly;
  }
  return poly;
}
const inPoly = ([x, y], r) => r.reduce((c, [ax, ay], i) => { const [bx, by] = r.at(i - 1); return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !c : c; }, false);
const WIDTH = { motorway: 14, trunk: 12, primary: 11, secondary: 9, tertiary: 8, residential: 6, unclassified: 6, living_street: 5, service: 4, pedestrian: 4, footway: 2, path: 1.5, cycleway: 2, steps: 2 };
const ROUND = { dome: "dome", onion: "onion", cone: "cone", pyramidal: "cone" };
const roof = (t) => ROUND[t["roof:shape"]] ? { r: ROUND[t["roof:shape"]], ...(metres(t["roof:height"]) && { rh: +metres(t["roof:height"]).toFixed(1) }) } : {};
const metres = (s) => { const v = parseFloat(s); return Number.isFinite(v) ? (/ft|'/.test(s) ? v * 0.3048 : v) : null; };

async function take(name, place, radius = "500") {
  const R = +radius;
  if (!okName(name) || !place) fail(USE);
  if (!(R >= 50 && R <= 2500)) fail("radius mesti 50-2500 meter");
  const ll = place.match(/^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/);
  const hit = ll ? { lat: +ll[1], lon: +ll[2], display_name: place } : (await search(place))[0];
  if (!hit) fail(`tempat tidak ditemui: ${place}`);
  const lat = +hit.lat, lon = +hit.lon, kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110574;
  const box = [lat - R / ky, lon - R / kx, lat + R / ky, lon + R / kx].map((v) => v.toFixed(6)).join(",");
  console.log(`${hit.display_name}\nmengambil ${2 * R} x ${2 * R} m ...`);
  const { elements, osm3s } = await overpass(`[out:json][timeout:50][bbox:${box}];(wr[building];wr["building:part"];way[highway];way[railway~"^(rail|light_rail|monorail|subway)$"];wr[natural=water];wr[waterway=riverbank];wr[leisure~"^(park|garden|pitch|golf_course)$"];wr[landuse~"^(grass|forest|recreation_ground)$"];wr[natural~"^(wood|scrub|grassland)$"];);out geom;`);

  const xy = (g) => g.map((p) => [(p.lon - lon) * kx, (p.lat - lat) * ky]); // x east, y north
  const r1 = (ps) => ps.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]);
  const out = { name: hit.display_name, lat, lon, radius: R, date: osm3s?.timestamp_osm_base ?? null, credit: "© OpenStreetMap contributors", license: "ODbL 1.0", buildings: [], roads: [], water: [], green: [] };
  let guessed = 0;
  for (const e of elements) {
    const t = e.tags ?? {};
    if (t.highway || t.railway) {
      if (t.area === "yes" || t.tunnel === "yes" || !e.geometry) continue;
      const pts = xy(e.geometry).map(([x, y]) => [x, y]);
      // keep the runs that touch the square
      let run = [];
      const flush = () => { if (run.length > 1) out.roads.push({ k: t.railway ? "rail" : t.highway.replace("_link", ""), w: t.railway ? 3 : metres(t.width) ?? WIDTH[t.highway.replace("_link", "")] ?? 4, ...(t.name && { n: t.name }), ...(t.bridge && t.bridge !== "no" && { b: 1 }), p: r1(run) }); run = []; };
      pts.forEach((p, i) => { const near = [pts[i - 1], p, pts[i + 1]].some((q) => q && Math.max(Math.abs(q[0]), Math.abs(q[1])) <= R); if (near) run.push(p); else flush(); });
      flush();
      continue;
    }
    const part = (role) => rings((e.members ?? []).filter((m) => m.geometry && (role === "inner" ? m.role === "inner" : m.role !== "inner")).map((m) => xy(m.geometry)));
    const outer = e.type === "way" ? rings([xy(e.geometry ?? [])]) : part("outer"), inner = e.type === "way" ? [] : part("inner");
    const isB = !!(t.building || t["building:part"]);
    for (const ring of outer) {
      const p = isB ? ring : clip(ring, R);
      if (p.length < 3 || (isB && !p.some(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= R))) continue;
      const holes = inner.filter((h) => inPoly(h[0], ring)).map((h) => (isB ? h : clip(h, R))).filter((h) => h.length > 2).map(r1);
      const item = { p: r1(p), ...(holes.length && { holes }) };
      if (!isB) { (t.natural === "water" || t.waterway ? out.water : out.green).push(item); continue; }
      const real = metres(t.height) ?? (parseFloat(t["building:levels"]) * 3.3 || null);
      if (!real) guessed++;
      const area = Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p.at(i - 1); return s + a * y - x * b; }, 0)) / 2;
      const low = metres(t.min_height) ?? (parseFloat(t["building:min_level"]) * 3.3 || 0);
      out.buildings.push({ id: e.id, ...item, h: +(real ?? (area < 250 ? 7 : area < 1500 ? 12 : 18)).toFixed(1), ...(low && { low: +low.toFixed(1) }), ...(t.name && { n: t.name }), ...(!real && { g: 1 }), ...roof(t), ...(t["building:part"] && { part: 1 }) });
    }
  }
  // OSM convention: where a building is drawn in detail as parts, the outline itself is not a solid.
  const size = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p.at(i - 1); return s + a * y - x * b; }, 0)) / 2;
  const mid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const parts = out.buildings.filter((b) => b.part);
  out.buildings = out.buildings.filter((b) => {
    if (b.part) return true;
    const mine = parts.filter((q) => inPoly(mid(q.p), b.p));
    if (b.n) for (const q of mine) q.n ??= b.n;
    return !mine.length || mine.reduce((s, q) => s + size(q.p), 0) < size(b.p) * 0.5;
  });
  for (const b of parts) delete b.part;
  guessed = out.buildings.filter((b) => b.g).length;
  // open ground for a person to stand on: x (east), z (south), clear radius
  const seg = ([x, y], [ax, ay], [bx, by]) => { const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); return Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)); };
  const solid = [...out.buildings, ...out.water].map((b) => { const xs = b.p.map((q) => q[0]), ys = b.p.map((q) => q[1]); return { p: b.p, box: [Math.min(...xs) - 40, Math.max(...xs) + 40, Math.min(...ys) - 40, Math.max(...ys) + 40] }; }), spots = [];
  for (let x = -R * 0.6; x <= R * 0.6; x += 10) for (let y = -R * 0.6; y <= R * 0.6; y += 10) {
    let d = 40;
    for (const { p, box } of solid) { if (x < box[0] || x > box[1] || y < box[2] || y > box[3]) continue; if (inPoly([x, y], p)) { d = 0; break; } for (let i = 0; i < p.length; i++) d = Math.min(d, seg([x, y], p.at(i - 1), p[i])); }
    if (d >= 15) spots.push([x, -y, Math.round(d), Math.hypot(x, y)]);
  }
  spots.sort((a, b) => a[3] - b[3]);
  const open = spots.filter((a, i) => !spots.slice(0, i).some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 40)).slice(0, 5);
  if (!out.buildings.length && !out.roads.length) fail("tiada data peta di situ");
  const f = path.join(root, "projects", slug, "peta", `${name}.json`);
  mkdirSync(path.dirname(f), { recursive: true });
  const s = JSON.stringify(out);
  writeFileSync(f, s + "\n");
  console.log(`${path.relative(root, f)}  ${(s.length / 1e3).toFixed(0)} KB | bangunan ${out.buildings.length} (${guessed} ketinggian dianggar), jalan ${out.roads.length}, air ${out.water.length}, hijau ${out.green.length}`);
  if (open.length) console.log(`tempat lapang untuk watak (x, z): ${open.map((o) => `${Math.round(o[0])},${Math.round(o[1])} (${o[2]} m)`).join("  ")}`);
  const names = [...new Set(out.buildings.map((b) => b.n).filter(Boolean))];
  if (names.length) console.log(`bangunan bernama: ${names.slice(0, 25).join(", ")}`);
}

try {
  if (!okName(slug)) fail(USE);
  if (cmd === "cari" && args[0]) for (const h of await search(args.join(" "))) console.log(`${(+h.lat).toFixed(5)},${(+h.lon).toFixed(5)}  ${h.display_name}`);
  else if (cmd === "ambil") await take(...args);
  else fail(USE);
} catch (e) { fail(e.message); }

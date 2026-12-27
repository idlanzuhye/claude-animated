// Lapisan latar 2D untuk animasi. Guna: GEO=<modul geo> node lapis.mjs <folder keluar>. Setiap lapisan 1350x2400 (lebih 12.5% setiap sisi).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const geoDir = process.env.GEO;
const req = createRequire(geoDir + "/x.js");
const { geoMercator, geoPath } = await import(req.resolve("d3-geo"));
const topo = await import(req.resolve("topojson-client"));
const feature = topo.feature ?? topo.default.feature;
const land = (r) => { const w = req(`world-atlas/land-${r}.json`); return feature(w, w.objects.land); };
const K = "#2a1d17", RED = "#7a2a2c", GOLD = "#8f7750", CREAM = "#f1e6cc";
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5; return x - Math.floor(x); };

const defs = `<defs>
<radialGradient id="kelir" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#f3e8cd"/><stop offset=".4" stop-color="#dcc9a3"/><stop offset=".75" stop-color="#a98d68"/><stop offset="1" stop-color="#4f3a2a"/></radialGradient>
<radialGradient id="perang" cx="50%" cy="42%" r="80%"><stop offset="0" stop-color="#d8c4a0"/><stop offset=".4" stop-color="#a3835f"/><stop offset=".75" stop-color="#573c2b"/><stop offset="1" stop-color="#1f1410"/></radialGradient>
<radialGradient id="malam" cx="50%" cy="50%" r="75%"><stop offset="0" stop-color="#6d5a47"/><stop offset=".5" stop-color="#3b2e25"/><stop offset="1" stop-color="#15100d"/></radialGradient>
<radialGradient id="matahari"><stop offset="0" stop-color="#fbf3df"/><stop offset=".8" stop-color="#f3e6c6"/><stop offset="1" stop-color="#f3e6c6" stop-opacity="0"/></radialGradient>
<linearGradient id="ap" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff2b8"/><stop offset=".25" stop-color="#ffc04a"/><stop offset=".6" stop-color="#ff6a17"/><stop offset="1" stop-color="#b3220a" stop-opacity="0"/></linearGradient>
<radialGradient id="bara"><stop offset="0" stop-color="#fff3c4"/><stop offset=".2" stop-color="#ffb13d"/><stop offset=".55" stop-color="#e2470c" stop-opacity=".5"/><stop offset="1" stop-color="#e2470c" stop-opacity="0"/></radialGradient>
<linearGradient id="bilah" x1="0" x2="1"><stop offset="0" stop-color="#59606a"/><stop offset=".5" stop-color="#e9edf0"/><stop offset="1" stop-color="#6d747d"/></linearGradient>
<linearGradient id="emas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0ae"/><stop offset=".5" stop-color="#e9ab33"/><stop offset="1" stop-color="#94590d"/></linearGradient>
<linearGradient id="kayu" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5b2c12"/><stop offset="1" stop-color="#1c0a04"/></linearGradient>
<pattern id="kain" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0H8M0 0V8" stroke="#3a1002" stroke-opacity=".13" stroke-width="2"/></pattern>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter><filter id="soft"><feGaussianBlur stdDeviation="5"/></filter></defs>`;
const bg = (id) => `<rect width="1080" height="1920" fill="url(#${id})"/><rect width="1080" height="1920" fill="url(#kain)"/>`;
const g = (x, y, s, inner, extra = "") => `<g transform="translate(${x} ${y}) scale(${s}) ${extra}">${inner}</g>`;
const flip = "scale(-1 1)";
const txt = (s, y, size, fill = CREAM, x = 540, more = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${fill}" stroke="${K}" stroke-width="${size * .14}" paint-order="stroke" stroke-linejoin="round" ${more}>${s}</text>`;
const ground = `<path d="M0 1500Q270 1470 540 1492T1080 1482V1920H0Z" fill="${K}"/>`;
const glow = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bara)"/>`;

/* keris: hulu di atas, hujung di bawah. ~900 tinggi, asal di ganja */
const bladeD = "M-62 0C-30 60-74 110-44 170S-60 270-34 330S-46 430-22 490S-26 590 0 680C8 590 40 560 26 490S52 400 34 330S66 240 46 170S70 80 40 0Z";
const hilt = `<path d="M-112 -6Q-60 -46 0 -44L70 -40Q92 -22 74 0L-92 14Q-120 10-112 -6Z" fill="url(#emas)"/><path d="M-26 -42C-42 -110-20 -150-34 -196C-46 -240-10 -282 40 -270C92 -258 84 -210 48 -200C26 -190 34 -140 26 -42Z" fill="#4a1f0c" stroke="${GOLD}" stroke-width="5"/><path d="M-20 -80H28M-24 -110H30M-28 -140H32" stroke="${GOLD}" stroke-width="6"/>`;
const crackD = "M-6 120L16 178L-14 232L20 290L-8 352L14 410L-10 468";
const keris = (o = {}) => `<path d="${bladeD}" fill="${o.fill ?? "url(#bilah)"}" stroke="${K}" stroke-width="5"/><path d="M-6 20Q12 100-2 170T2 330T2 490T0 640" fill="none" stroke="#4d545c" stroke-width="4" opacity=".6"/>${o.crack ? `<path d="${crackD}" fill="none" stroke="${o.crack}" stroke-width="${o.cw ?? 9}" stroke-linejoin="bevel"/><path d="M16 178L44 160M-14 232L-46 250M20 290L40 300M-8 352L-34 372" stroke="${o.crack}" stroke-width="${(o.cw ?? 9) * .6}"/>` : ""}${hilt}`;

/* kapal Portugis, ~400 lebar, garis air pada y=0 */
const ship = (c = K, cross = RED) => `<path d="M-190 -70L-150 0H140Q190 -40 205 -112L120 -100L110 -60H-110L-120 -90Z" fill="${c}"/><path d="M-100 -60V-300M10 -60V-370M110 -80V-270M205 -112L290 -170" stroke="${c}" stroke-width="10"/><path d="M-160 -270H-46Q-26 -180-50 -105H-156Q-136 -180-160 -270ZM-62 -340H86Q112 -220 84 -110H-58Q-32 -220-62 -340ZM104 -260L190 -120H104Z" fill="${c}"/><path d="M12 -300V-150M-36 -230H62" stroke="${cross}" stroke-width="22"/><path d="M10 -370L54 -386L10 -400Z" fill="${cross}"/>`;
/* perahu/jong Asia */
const jong = (c = K) => `<path d="M-150 -50Q-120 0-70 0H80Q130 -10 160 -70Q80 -36 0 -36T-150 -50Z" fill="${c}"/><path d="M-60 -40V-230M50 -40V-280" stroke="${c}" stroke-width="8"/><path d="M-60 -225Q10 -190 0 -70L-90 -60ZM50 -275Q140 -220 124 -70L10 -60Z" fill="${c}"/><path d="M-78 -110L-2 -118M-68 -160L-4 -164M22 -120L124 -124M32 -180L120 -178" stroke="#e58a2c" stroke-width="4"/>`;

/* patung wayang: muka ke kanan, tapak pada y=0, ~620 tinggi */
const puppet = (o = {}) => { const c = o.c ?? K, h = o.hole ?? "#f0a03c";
  const head = { raja: `<path d="M-46 -486L-60 -540L-34 -522L-26 -584L-4 -540L8 -640L22 -540L44 -580L46 -520L66 -536L50 -484Z" fill="${c}"/><circle cx="8" cy="-520" r="8" fill="${h}"/><path d="M-36 -500H42" stroke="${h}" stroke-width="5" stroke-dasharray="8 7"/>`,
    tengkolok: `<path d="M-50 -478Q-66 -540-10 -544Q0 -600 44 -612Q30 -568 46 -540Q66 -520 54 -480Z" fill="${c}"/><path d="M-40 -496Q0 -520 48 -498" stroke="${h}" stroke-width="5" fill="none"/>`,
    serban: `<path d="M-56 -474Q-74 -548 0 -552Q72 -548 58 -474Z" fill="${c}"/><path d="M-44 -494Q0 -536 50 -500M-40 -524Q0 -500 46 -528" stroke="${h}" stroke-width="5" fill="none"/>`,
    topi: `<path d="M-90 -470Q-50 -490-46 -500Q-44 -552 6 -552Q50 -548 50 -500L96 -478Q40 -458-90 -470Z" fill="${c}"/><path d="M-40 -530Q-110 -590-130 -510Q-90 -530-46 -500Z" fill="${RED}"/>` }[o.head ?? "tengkolok"];
  return `<path d="M0 0V-300" stroke="${c}" stroke-width="8"/>${head}
  <path d="M-44 -484Q-52 -420-14 -400V-376H26V-402Q50 -404 48 -424L56 -432L50 -440L76 -452L52 -474L50 -486Z" fill="${c}"/><path d="M20 -462L42 -456L22 -450Z" fill="${h}"/>
  <path d="M-86 -372Q0 -400 78 -368L56 -230Q0 -214-56 -232Z" fill="${c}"/><path d="M-50 -350Q0 -310 52 -348M-44 -320Q0 -282 46 -318" stroke="${h}" stroke-width="6" fill="none" stroke-dasharray="10 8"/>
  <path d="M-62 -240H62L96 -60Q0 -30-92 -62Z" fill="${c}"/><path d="M-50 -196L0 -160L54 -196M-60 -150L0 -112L64 -150M-70 -104L0 -68L76 -104" stroke="${h}" stroke-width="6" fill="none"/><circle cx="0" cy="-214" r="9" fill="${h}"/>
  <path d="M-50 -66L-58 -8H-10L-18 -60ZM26 -60L30 -8H92L60 -64Z" fill="${c}"/>
  <path d="${o.arm ?? "M66 -352L150 -270L236 -330"}" stroke="${c}" stroke-width="26" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M-72 -350L-124 -250L-70 -190" stroke="${c}" stroke-width="26" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M-30 -220L-70 -130" stroke="${h}" stroke-width="8"/>${o.extra ?? ""}`; };

const elephant = `<path d="M-330 -330Q-300 -470-100 -470Q120 -490 190 -420Q230 -500 320 -470Q400 -440 396 -350Q398 -240 440 -160Q470 -110 510 -130Q520 -100 480 -84Q410 -80 380 -170Q352 -240 330 -270Q300 -250 262 -262Q230 -200 220 -160L226 0H120L112 -140Q0 -110-110 -150L-104 0H-214L-226 -170Q-262 -120-250 0H-330Q-350 -200-330 -330Z" fill="${K}"/><path d="M-332 -320Q-380 -260-364 -170" stroke="${K}" stroke-width="14" fill="none"/><path d="M210 -430Q150 -360 190 -270Q250 -260 270 -340Z" fill="${K}" stroke="#f0a03c" stroke-width="6"/><path d="M344 -270Q400 -230 470 -270Q410 -210 338 -238Z" fill="${CREAM}"/><circle cx="330" cy="-390" r="9" fill="#f0a03c"/><path d="M-170 -468Q-20 -490 110 -470L130 -270Q-20 -230-190 -270Z" fill="#7a1510" stroke="${GOLD}" stroke-width="7"/><path d="M-150 -400H110M-160 -330H116" stroke="${GOLD}" stroke-width="6" stroke-dasharray="14 10"/>`;
const gunungan = (c = K, h = "#f0a03c") => `<path d="M0 -1000C40 -860 260 -700 270 -420C276 -250 190 -160 170 0H-170C-190 -160-276 -250-270 -420C-260 -700-40 -860 0 -1000Z" fill="${c}"/><path d="M0 -900V-60" stroke="${h}" stroke-width="10"/>${[0, 1, 2, 3, 4, 5].map((i) => { const y = -170 - i * 115, w = 200 - i * 26; return `<path d="M0 ${y}Q${w * .5} ${y - 10} ${w} ${y - 70}M0 ${y}Q${-w * .5} ${y - 10} ${-w} ${y - 70}" stroke="${h}" stroke-width="7" fill="none"/><circle cx="${w}" cy="${y - 78}" r="12" fill="${h}"/><circle cx="${-w}" cy="${y - 78}" r="12" fill="${h}"/>`; }).join("")}`;
const house = (w = 1) => `<path d="M${-150 * w} -120L${-120 * w} -190Q0 -210 0 -300Q0 -210 ${120 * w} -190L${150 * w} -120Z" fill="${K}"/><path d="M${-110 * w} -120H${110 * w}V-40H${-110 * w}Z" fill="${K}"/><path d="M${-100 * w} -40V20M${-30 * w} -40V20M${40 * w} -40V20M${100 * w} -40V20" stroke="${K}" stroke-width="12"/><path d="M${-70 * w} -100H${-30 * w}V-60H${-70 * w}ZM${30 * w} -100H${70 * w}V-60H${30 * w}Z" fill="#e8d6ac"/>`;
const palace = `<path d="M-430 0V-150H430V0Z" fill="${K}"/><path d="M-500 -140Q-380 -200-350 -290H350Q380 -200 500 -140Z" fill="${K}"/><path d="M-330 -280Q-200 -330-170 -420H170Q200 -330 330 -280Z" fill="${K}"/><path d="M-150 -410Q-40 -440 0 -560Q40 -440 150 -410Z" fill="${K}"/>${[-320, -160, 0, 160, 320].map((x, i) => `<rect x="${x - 34}" y="-120" width="68" height="100" fill="${i > 1 ? "#1a110d" : "#ffb347"}"/>`).join("")}`;
const venice = `<path d="M-460 0V-130H-380V-190H-300V-130H-240V-330L-210 -420L-180 -330V-130H-60V-210Q-60 -300 20 -310V-350H30V-310Q110 -300 110 -210V-130H190V-240H270V-130H350V-180H430V0Z" fill="${K}"/>${[-420, -340, -270, -130, -90, 0, 50, 230, 300, 390].map((x) => `<path d="M${x - 12} -40V-80Q${x} -104 ${x + 12} -80V-40Z" fill="${GOLD}"/>`).join("")}`;
const gondola = `<path d="M-120 -30Q-60 10 60 6Q120 0 140 -60Q110 -20 40 -18T-120 -30Z" fill="${K}"/><path d="M-60 -20V-110M-60 -70L-110 10" stroke="${K}" stroke-width="10"/><circle cx="-60" cy="-122" r="14" fill="${K}"/>`;
const waves = (y, c = K, o = 1) => [0, 1, 2, 3].map((i) => `<path d="M-60 ${y + i * 90}${"q45 -40 90 0t90 0".repeat(7)}V1920H-60Z" fill="${c}" opacity="${o * (.35 + i * .2)}"/>`).join("");
const flames = (y, n = 11, s = 1) => Array.from({ length: n }, (_, i) => { const x = i * 1080 / (n - 1), h = (260 + rnd(i) * 420) * s; return `<path d="M${x - 90} ${y}Q${x - 80} ${y - h * .5} ${x + rnd(i + 5) * 60 - 30} ${y - h}Q${x + 80} ${y - h * .45} ${x + 90} ${y}Z" fill="#e4490d" opacity=".8"/><path d="M${x - 50} ${y}Q${x - 40} ${y - h * .3} ${x} ${y - h * .6}Q${x + 40} ${y - h * .3} ${x + 50} ${y}Z" fill="#ffc04a"/>`; }).join("");

/* peta sebenar (Natural Earth) */
const map = (w, box, routes, opts = {}) => { const [[l, b], [r, t]] = box; const pr = geoMercator().fitExtent(opts.ext ?? [[0, 300], [1080, 1400]], { type: "MultiPoint", coordinates: [[l, b], [r, t]] }); const p = geoPath(pr); pr.clipExtent([[-20, -20], [1100, 1940]]);
  return { pr, svg: `<path d="${p(land(w))}" fill="${opts.fill ?? "#6b5440"}" stroke="${opts.stroke ?? "#3a2a20"}" stroke-width="4"/>` + routes.map((c) => `<path d="${smooth(c.pts.map(pr))}" fill="none" stroke="${c.c}" stroke-width="${c.w ?? 12}" stroke-dasharray="${c.dash ?? "none"}" stroke-linecap="round"/>`).join("") }; };
const smooth = (p) => p.reduce((d, q, i) => { if (!i) return `M${q}`; const a = p[i - 2] ?? p[i - 1], b = p[i - 1], c = p[i + 1] ?? q; return d + `C${b[0] + (q[0] - a[0]) / 6} ${b[1] + (q[1] - a[1]) / 6} ${q[0] - (c[0] - b[0]) / 6} ${q[1] - (c[1] - b[1]) / 6} ${q}`; }, "");
const LIS = [-9.1, 38.7], MLK = [102.2, 2.2];
const cape = [LIS, [-18, 28], [-21, 12], [-22, -8], [-8, -30], [18, -37.5], [34, -33], [44, -16], [52, -2], [66, 10], [75, 9], [81, 4], [94, 6.2], [99, 4.6], MLK];
const pin = ([x, y], label, dy = -40, c = CREAM, s = 54, dx = 0) => `<circle cx="${x}" cy="${y}" r="16" fill="${c}" stroke="${K}" stroke-width="6"/>` + txt(label, y + dy, s, c, x + dx);
const m4 = map("110m", [[-28, -40], [112, 58]], [{ pts: cape, c: RED, w: 14 }], { ext: [[20, 330], [1060, 1380]] });
const strait = map("50m", [[93, -5], [111, 12]], [
  { pts: [[84, 8], [95, 6.4], [98.9, 4.7], [101, 2.75], MLK, [103.5, 1.12], [104.6, 1.4], [105.6, 4], [109, 9], [112, 14]], c: "#54402f", w: 8 }, { pts: [[84, 5], [94.6, 6.2], [98.7, 4.5], [100.9, 2.65], MLK], c: "#54402f", w: 8 }, { pts: [MLK, [103.5, 1.05], [104.9, .9], [106.9, -1.2], [107.6, -4.6], [110, -6]], c: "#54402f", w: 8 }], { ext: [[0, 330], [1080, 1420]] });
const south = map("50m", [[100.6, -.6], [105.6, 4.2]], [], { ext: [[0, 380], [1080, 1420]] });
const BIN = [104.5, 1.05], JHR = [103.85, 1.75];
const [mx, my] = strait.pr(MLK), S = (c) => south.pr(c);

const crowd = (y, c = K) => g(180, y, .55, puppet({ head: "serban", c })) + g(400, y + 20, .6, puppet({ head: "tengkolok", c, arm: "M66 -352L140 -300L200 -260" })) + g(660, y + 10, .58, puppet({ head: "serban", c }), flip) + g(900, y, .56, puppet({ head: "tengkolok", c }), flip);
const harbour = `${waves(1330)}${g(230, 1250, .9, jong())}${g(850, 1220, 1.05, jong(), flip)}${g(540, 1120, .55, jong())}`;
const book = `<g transform="rotate(-5)"><rect x="-250" y="-350" width="500" height="700" rx="8" fill="#2a0b06" stroke="${GOLD}" stroke-width="8"/><path d="M250 -340L282 -316V372L250 350Z" fill="#efe0bd"/><path d="M-250 350L-216 380H282L250 350Z" fill="#cdb98d"/><text text-anchor="middle" y="-140" font-size="150" font-weight="800" fill="${GOLD}">1511</text><text text-anchor="middle" y="-60" font-size="44" font-weight="700" fill="${CREAM}">Kejatuhan</text><text text-anchor="middle" y="-6" font-size="44" font-weight="700" fill="${CREAM}">Empayar Melaka</text><text text-anchor="middle" y="190" font-size="34" fill="#d9a35a">(kulit sebenar</text><text text-anchor="middle" y="234" font-size="34" fill="#d9a35a">diletak di sini)</text></g>`;
const table = `<rect y="1130" width="1080" height="790" fill="url(#kayu)"/><path d="M0 1130H1080M0 1300Q500 1280 1080 1310M0 1470Q600 1500 1080 1460" stroke="#1a0903" stroke-width="7" opacity=".7" fill="none"/>`;
const candle = g(930, 1180, 1, `${glow(0, -210, 260)}<rect x="-34" y="-150" width="68" height="160" fill="#f3dcae"/><path d="M0 -240Q36 -190 0 -160Q-36 -190 0 -240Z" fill="#fff3c4"/>`);


const api = (x, y, w, h, n = 7, sd = 1) => `<g transform="translate(${x} ${y})"><ellipse rx="${w * .8}" ry="${h * .8}" cy="${-h * .3}" fill="url(#bara)" opacity=".75"/>` + [1, .68, .4].map((k, j) => Array.from({ length: n }, (_, i) => { const c = (i / (n - 1) - .5) * w * (1 - j * .12), hh = h * k * (.45 + .75 * rnd(i * 3 + j * 7 + sd)) * (1 - Math.abs(i / (n - 1) - .5) * .7), ww = w / n * 1.05, b = (rnd(i + j * 9 + sd) - .5) * ww * 1.6; return `<path d="M${c - ww} 0C${c - ww * 1.1} ${-hh * .4} ${c + b - ww * .2} ${-hh * .5} ${c + b} ${-hh}C${c + b + ww * .25} ${-hh * .55} ${c + ww * 1.1} ${-hh * .35} ${c + ww} 0Z" fill="${["#d63c0a", "#ff8a1f", "#ffdf8a"][j]}" opacity="${[.72, .8, .85][j]}" filter="url(#lembut)"/>`; }).join("")).join("") + `</g>`;
const bara = (x, y, w, h, n = 40, sd = 3) => Array.from({ length: n }, (_, i) => { const a = rnd(i + sd), b = rnd(i * 2.3 + sd); return `<circle cx="${x + (a - .5) * w}" cy="${y - b * h}" r="${1.5 + rnd(i + 31) * 5 * (1 - b * .5)}" fill="${rnd(i + 8) > .5 ? "#ffb54a" : "#ff6a1c"}" opacity="${.35 + .65 * rnd(i + 17)}"/>`; }).join("");
const asap = (x, y, s, o = .5) => `<g fill="#1c1411" opacity="${o}" filter="url(#kabur)">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${x + (rnd(i + s) - .5) * 260 * s + i * 14}" cy="${y - i * 105 * s}" rx="${(110 + i * 26) * s}" ry="${(80 + i * 14) * s}"/>`).join("")}</g>`;
const pelita = (x, y, s = 1) => g(x, y, s, `<circle r="190" cy="-60" fill="url(#bara)"/><path d="M-46 0Q0 34 46 0L34 -14H-34Z" fill="${K}"/><path d="M0 -92Q26 -42 0 -14Q-26 -42 0 -92Z" fill="#ffd98a"/><path d="M0 -62Q12 -34 0 -18Q-12 -34 0 -62Z" fill="#fff8df"/>`);
const tanah = (y, c = K) => `<path d="M0 ${y}Q270 ${y - 16} 540 ${y - 4}T1080 ${y - 12}V1920H0Z" fill="${c}"/>`;
const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#matahari)"/>`;
const besar = (s, y, z, c = K, x = 540, rot = 0) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="CH" font-size="${z}" fill="${c}" transform="rotate(${rot} ${x} ${y})">${s}</text>`;
const nama = (s, x, y, z = 50, c = K, a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="CH" font-size="${z}" fill="${c}">${s}</text>`;
const wv = (y, c = "#5d4a3a") => [0, 1, 2, 3, 4].map((i) => `<path d="M${-60 - i * 22} ${y + i * 74}${"q45 -34 90 0t90 0".repeat(8)}V1920H-160Z" fill="${c}" opacity="${.3 + i * .13}"/>`).join("");
const lbl = (s, x, y, z, a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="CH" font-size="${z}" fill="${K}" stroke="#eadbb9" stroke-width="13" stroke-linejoin="round" paint-order="stroke" filter="none">${s}</text>`;
const dot = ([x, y], c = K, r = 15) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#f1e6cc" stroke-width="5"/>`;
const kota = (y, s = 1, o = 1) => `<g opacity="${o}">${g(540, y, .95 * s, palace)}${g(110, y, .8 * s, house())}${g(980, y, .85 * s, house())}${g(300, y + 8, .55 * s, house())}</g>`;
const map4 = map("110m", [[-28, -40], [112, 58]], [{ pts: cape, c: "#7a2a2c", w: 9, dash: "4 20" }], { ext: [[20, 330], [1060, 1380]] });
const mS = strait, mJ = map("50m", [[100.6, -.6], [105.6, 4.2]], [], { ext: [[0, 380], [1080, 1420]], fill: "#4a3a2e", stroke: "#8d7355" }), J = (c) => mJ.pr(c);
const L4 = map4.pr(LIS), M4 = map4.pr(MLK);

const kertas = (id) => `<rect x="-135" y="-240" width="1350" height="2400" fill="url(#${id})"/><rect x="-135" y="-240" width="1350" height="2400" fill="url(#kain)"/>`;
const bumi = (y, c = K) => `<path d="M-140 ${y + 4}L0 ${y}Q270 ${y - 16} 540 ${y - 4}T1080 ${y - 12}L1220 ${y - 6}V2170H-140Z" fill="${c}"/>`;
const ombak = (c, o) => `<path d="M-140 60${"q45 -34 90 0t90 0".repeat(8)}V1400H-140Z" fill="${c}" opacity="${o}"/>`;
const P0 = map("110m", [[-28, -40], [112, 58]], [], { ext: [[20, 330], [1060, 1380]] }); P0.pr.clipExtent([[-140, -250], [1220, 2170]]);
const jalan = (w, box, ext, o = {}) => { const m = map(w, box, [], { ext }); m.pr.clipExtent([[-140, -250], [1220, 2170]]); return `<path d="${geoPath(m.pr)(land(w))}" fill="${o.fill ?? "#7d654c"}" stroke="${o.stroke ?? "#4a382b"}" stroke-width="4"/>`; };
const mejaL = `<rect x="-140" y="1130" width="1360" height="1040" fill="#33251c"/><path d="M-140 1130H1220M-140 1300Q500 1280 1220 1312M-140 1470Q600 1500 1220 1458M-140 1680Q400 1650 1220 1690" stroke="#1a0f0a" stroke-width="7" opacity=".7" fill="none"/>`;
const lilin = g(930, 1150, 1, `<path d="M-38 10V-150Q0 -172 38 -150V10Q0 26 -38 10Z" fill="#cdbb95"/><path d="M0 -154V-184" stroke="#1d1411" stroke-width="6"/>`);
const pelitaB = (x, y, s) => g(x, y, s, `<path d="M-46 0Q0 34 46 0L34 -14H-34Z" fill="${K}"/>`);
const L = {
  kelir: kertas("kelir"), perang: kertas("perang"), malam: kertas("malam"), hitam: `<rect x="-135" y="-240" width="1350" height="2400" fill="#0d0908"/>`, hitam2: `<rect x="-135" y="-240" width="1350" height="2400" fill="#1d1613"/>`,
  suria: `<circle cx="540" cy="960" r="400" fill="url(#matahari)"/>`, bumi1: `<path d="M-140 1506Q300 1486 430 1494Q490 1452 540 1468T660 1494T1220 1486V2170H-140Z" fill="${K}"/>` + pelitaB(150, 1490, .8) + pelitaB(930, 1486, .8),
  bumi: bumi(1500), bumiG: bumi(1500, "#17100d"), venice: g(540, 1240, 1.12, venice.replace(/fill="#8f7750"/g, 'fill="#8f7750"')), gondola: g(540, 960, 1.5, gondola), ombak1: ombak("#6f5a46", .5), ombak2: ombak("#5d4a3a", .62), ombak3: ombak("#4a392d", .8), ombakG1: ombak("#33241c", .75), ombakG2: ombak("#1d1310", .95),
  peta4: jalan("110m", [[-28, -40], [112, 58]], [[20, 330], [1060, 1380]]), peta7: jalan("50m", [[93, -5], [111, 12]], [[0, 330], [1080, 1420]]), peta19: jalan("50m", [[100.6, -.6], [105.6, 4.2]], [[0, 380], [1080, 1420]], { fill: "#4a3a2e", stroke: "#8d7355" }),
  kampung: g(120, 1190, .8, house()) + g(980, 1180, .8, house()), kota: kota(1400), istana: g(540, 1330, 1.05, palace.replace(/fill="#ffb347"/g, 'fill="#1a110d"')), meja: mejaL + lilin, pelita: g(540, 960, 1, `<path d="M-46 0Q0 34 46 0L34 -14H-34Z" fill="#0b0706" stroke="#5a4433" stroke-width="3"/>`),
};
const sampel = (d, pr) => d.map(pr).map((p) => p.map((v) => +v.toFixed(1)));
const titik = { cape: sampel(cape, map4.pr), L4, M4, mlk7: [mx, my], laluan7: [[[84, 8], [95, 6.4], [98.9, 4.7], [101, 2.75], MLK], [[112, 14], [109, 9], [105.6, 4], [104.6, 1.4], [103.5, 1.12], MLK], [[110, -6], [107.6, -4.6], [106.9, -1.2], [104.9, .9], [103.5, 1.05], MLK]].map((r) => sampel(r, strait.pr)),
  mlk: J(MLK), bin: J(BIN), jhr: J(JHR), undur: sampel([MLK, [102.7, 1.5], [103.45, 1.02], [104.1, 1.08], BIN], J), serang: sampel([BIN, [104.1, 1.2], [103.5, 1.17], [102.9, 1.62], MLK], J) };
const out = process.argv[2]; const { chromium } = createRequire("/opt/")("playwright"); const { writeFileSync } = await import("node:fs"); mkdirSync(out, { recursive: true });
writeFileSync(out + "/titik.json", JSON.stringify(titik)); const b = await chromium.launch(), names = Object.keys(L);
await Promise.all([0, 1, 2].map(async () => { const p = await b.newPage({ viewport: { width: 1350, height: 2400 } }); for (let n; (n = names.shift());) { await p.setContent(`<style>body{margin:0;background:transparent}svg{display:block}</style><svg viewBox="-135 -240 1350 2400" width="1350" height="2400">${defs}${L[n]}</svg>`); await p.screenshot({ path: `${out}/${n}.png`, omitBackground: true }); } })); await b.close();

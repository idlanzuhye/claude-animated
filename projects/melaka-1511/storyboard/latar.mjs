// Latar 2D storyboard baharu (pudar, hanya api berwarna). GEO=<folder modul geo>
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
// [latar 2D, lapisan depan 2D, api (warna penuh)]
export const LATAR = {
 1: [bg("kelir") + besar("MELAYU", 330, 188, K, 515) + besar("LEMAH?", 525, 188, "#6d2023", 515), `<path d="M0 1500Q300 1486 430 1494Q490 1452 540 1468T660 1494T1080 1488V1920H0Z" fill="${K}"/>`, pelita(150, 1490, .8) + pelita(930, 1486, .8)],
 2: [bg("kelir") + sun(540, 900, 330) + g(540, 1500, 1.05, venice) + tanah(1500), `<text x="540" y="1575" text-anchor="middle" font-family="IM" font-size="74" fill="#f1e6cc">“...tangannya di leher Venice.”</text>`, ""],
 3: [bg("kelir") + sun(540, 830, 400) + g(540, 1240, 1.12, venice) + wv(1240), g(300, 1470, 1.5, gondola), [[-420, -340], [-270, -130], [0, 50], [230, 300]].flat().map((x) => `<circle cx="${540 + x * 1.12}" cy="${1240 - 66}" r="34" fill="url(#bara)" opacity=".8"/>`).join("")],
 4: [bg("kelir") + map4.svg + dot(L4) + dot(M4, "#7a2a2c") + nama("LISBON", L4[0] - 6, L4[1] - 42, 31, K, "end") + nama("MELAKA", 1000, M4[1] + 170, 60, K, "end"), "", ""],
 5: [bg("kelir") + sun(540, 640, 230) + wv(1230) + g(120, 1190, .8, house()) + g(980, 1180, .8, house()), tanah(1570), pelita(110, 1290, .55) + pelita(985, 1280, .55)],
 6: [bg("kelir") + sun(540, 700, 420) + besar("84", 830, 520) + nama("BAHASA", 540, 980, 112) + ["سلام", "வணக்கம்", "你好", "Salam", "સલામ", "Olá"].map((s, i) => `<text x="${[150, 850, 910, 170, 540, 560][i]}" y="${[330, 330, 1060, 1060, 250, 1090][i]}" text-anchor="middle" font-size="60" fill="#54402f">${s}</text>`).join(""), tanah(1590), ""],
 7: [bg("kelir") + mS.svg + dot([mx, my], "#7a2a2c", 19) + nama("SELAT MELAKA", 330, 1580, 70), nama("MELAKA", mx + 70, my - 90, 62, K, "start"), `<circle cx="${mx}" cy="${my}" r="130" fill="url(#bara)" opacity=".85"/>`],
 8: [bg("perang") + besar("1511", 420, 290, "#f1e6cc") + sun(540, 760, 210) + wv(1130, "#2a1d1a"), wv(1530, "#1b1210"), ""],
 9: [bg("perang") + `<g opacity=".5">${kota(1440, .8)}</g>` + tanah(1450, "#241815"), "", api(960, 1430, 190, 330, 5, 4) + bara(800, 1450, 700, 1000, 34)],
 10: [bg("kelir") + sun(700, 860, 260) + besar("GAGAL", 560, 225, K, 510, -4) + wv(1230), tanah(1620), ""],
 11: [bg("malam"), "", ""],
 12: [bg("malam") + g(540, 1330, 1.05, palace) + tanah(1500, "#120c0a"), "", pelita(905, 1475, .75) + `<g opacity=".9">${asap(180, 1440, .22, .9)}</g>`],
 13: [bg("kelir") + `<rect x="560" width="520" height="1920" fill="#3a2622" opacity=".35"/>` + tanah(1500), nama("SULTAN", 190, 540, 48) + nama("RAJA KAMPAR", 600, 610, 48), ""],
 14: [bg("malam") + tanah(1500, "#120c0a"), "", pelita(540, 1500, 1)],
 15: [bg("perang") + kota(1400, 1, .85) + tanah(1420, "#1a100e"), `<path d="M0 1400Q300 1376 540 1398T1080 1388V1920H0Z" fill="#0e0807"/>`, asap(300, 1250, 1.1, .35) + api(110, 1420, 330, 420, 8, 2) + api(560, 1420, 520, 430, 11, 5) + api(970, 1420, 330, 400, 8, 9) + bara(540, 1400, 1080, 1300, 90)],
 16: [bg("malam") + asap(330, 900, 1.3, .7) + asap(760, 860, 1.1, .6) + `<g>${kota(1080, .62)}</g>` + tanah(1095, "#17100d"), "", api(300, 1085, 260, 340, 8, 3) + api(560, 1080, 340, 460, 9, 6) + api(840, 1085, 260, 320, 8, 1) + bara(540, 1080, 1000, 900, 80)],
 17: [bg("malam") + asap(840, 900, 1.2, .5), "", `<g opacity=".9">${api(60, 1980, 420, 520, 8, 4)}</g>` + bara(300, 1900, 900, 1700, 90, 5)],
 18: [`<rect width="1080" height="1920" fill="#0d0908"/>` + `<path d="M0 1190Q540 1150 1080 1190V1920H0Z" fill="#1a1310"/>`, "", `<circle cx="540" cy="1140" r="330" fill="url(#bara)" opacity=".7"/>` + bara(540, 1090, 330, 800, 26)],
 19: [`<rect width="1080" height="1920" fill="#1d1613"/>` + mJ.svg + `<path d="${smooth([BIN, [104.1, 1.08], [103.45, 1.02], [102.7, 1.5], MLK].map(J))}" fill="none" stroke="#c9b48a" stroke-width="6" stroke-dasharray="18 16"/>`, nama("MELAKA", J(MLK)[0], J(MLK)[1] - 44, 58, "#f1e6cc") + nama("BINTAN", J(BIN)[0] - 6, J(BIN)[1] + 96, 58, "#f1e6cc") + nama("JOHOR", J(JHR)[0] - 6, J(JHR)[1] - 56, 66, "#f1e6cc"), `<path d="${smooth([MLK, [102.9, 1.62], [103.5, 1.17], [104.1, 1.2], BIN].map(J))}" fill="none" stroke="#ff7a1f" stroke-width="22" opacity=".45" filter="url(#glow)"/><path d="${smooth([MLK, [102.9, 1.62], [103.5, 1.17], [104.1, 1.2], BIN].map(J))}" fill="none" stroke="#ffb347" stroke-width="9"/>` + [[MLK, 60], [BIN, 130], [JHR, 170]].map(([c, r]) => `<circle cx="${J(c)[0]}" cy="${J(c)[1]}" r="${r}" fill="url(#bara)"/><circle cx="${J(c)[0]}" cy="${J(c)[1]}" r="11" fill="#fff3c4"/>`).join("")],
 20: [bg("malam") + besar("MELAYU", 470, 190, "#f1e6cc", 515) + besar("LEMAH?", 670, 190, "#f1e6cc", 515) + tanah(1500, "#120c0a"), "", bara(540, 1480, 700, 600, 16)],
 21: [bg("malam"), "", bara(540, 1500, 700, 1300, 60)],
 22: [bg("malam") + table.replace("url(#kayu)", "#33251c") + `<path d="M892 1160V1000Q930 978 968 1000V1160Q930 1176 892 1160Z" fill="#cdbb95"/><path d="M930 996V966" stroke="#1d1411" stroke-width="6"/>`, "", g(930, 1150, 1, `${glow(0, -210, 230)}<path d="M0 -245Q34 -190 0 -160Q-34 -190 0 -245Z" fill="#ffe2a0"/>`)],
 23: [bg("malam") + table.replace("url(#kayu)", "#33251c") + `<path d="M892 1160V1000Q930 978 968 1000V1160Q930 1176 892 1160Z" fill="#cdbb95"/><path d="M930 996V966" stroke="#1d1411" stroke-width="6"/>` + nama("TEKAN BEG KUNING", 510, 320, 80, "#f1e6cc"), `<path d="M650 1130Q600 1330 330 1420" fill="none" stroke="#f1e6cc" stroke-width="17" stroke-linecap="round"/><path d="M400 1352L318 1424L424 1456" fill="none" stroke="#f1e6cc" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>`, g(930, 1150, 1, `${glow(0, -210, 230)}<path d="M0 -245Q34 -190 0 -160Q-34 -190 0 -245Z" fill="#ffe2a0"/>`)],
};
export const DEFS = defs.replace("</defs>", `<filter id="lembut"><feGaussianBlur stdDeviation="3"/></filter><filter id="kabur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="34"/></filter></defs>`);

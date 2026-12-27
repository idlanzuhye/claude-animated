import { Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut, lerp, pop, prog, rnd } from "../lib/film";
import { C, col, MONT, SHADOW, Sheet } from "./paper";

/** Everything has t (absolute seconds, resolved from "on") and a centre x, y. */
export type Item = { type: string; t: number; x?: number; y?: number; w?: number; h?: number; rot?: number; [k: string]: any };
const f: React.CSSProperties = { fontFamily: MONT, fontWeight: 800, letterSpacing: "-0.01em" };
const ctr = (i: Item, extra = "", o: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: i.x ?? 540, top: i.y ?? 960, transform: `translate(-50%,-50%) ${extra} rotate(${i.rot ?? 0}deg)`, ...o });
const bw = (i: Item) => (i.bw ? "grayscale(1) contrast(1.18) brightness(1.05)" : undefined);

/** Small label that wipes open. */
export const Tag: React.FC<{ t: number; at: number; text: string; bg?: string; size?: number; style?: React.CSSProperties }> = ({ t, at, text, bg = "navy", size = 28, style }) => (
  <div style={{ ...f, fontSize: size, lineHeight: 1, padding: "0.42em 0.6em", whiteSpace: "nowrap", background: col(bg), color: bg === "navy" || bg === "red" || bg === "grey" ? "#fff" : C.navy, clipPath: `inset(0 ${(1 - easeOut(prog(t, at, at + 0.35))) * 100}% 0 0)`, ...style }}>{text}</div>
);

const offscreen: Record<string, [number, number]> = { bawah: [0, 1], atas: [0, -1], kiri: [-1, 0], kanan: [1, 0] };

const Cutout: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const k = easeOut(prog(t, i.t, i.t + 0.42)), w = i.w ?? 800;
  const [dx, dy] = offscreen[i.from ?? "bawah"];
  const settle = pop(t, i.t + 0.1, 1.6, 7);
  const life = t - i.t;
  const sway = Math.sin(life * 1.5) * (i.sway ?? 1.1);
  const swim = i.swim ? [i.swim[0] * life, i.swim[1] * life] : [0, 0];
  return (
    <>
      <div style={{ ...ctr(i), transform: `translate(-50%,-50%) translate(${dx * (1 - k) * 1000 + swim[0]}px, ${dy * (1 - k) * 1300 + swim[1] - life * 3}px) rotate(${(i.rot ?? 0) + sway + (1 - settle) * 5}deg) scale(${1 + life * 0.012})`, width: w, filter: "drop-shadow(0 16px 18px rgba(10,16,28,.35))" }}>
        <Img src={staticFile(i.file)} style={{ width: "100%", display: "block", filter: bw(i), transform: i.flip ? "scaleX(-1)" : undefined }} />
      </div>
      {i.label && <Tag t={t} at={i.t + 0.4} text={i.label} bg={i.labelBg} style={{ position: "absolute", left: i.lx ?? 60, top: i.ly ?? (i.y ?? 960) + 300 }} />}
    </>
  );
};

const Photo: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const list: Item[] = i.list ?? [i];
  const w = i.w ?? 860, h = i.h ?? 600;
  return (
    <>
      {list.map((p, k) => {
        if (t < p.t) return null;
        const q = pop(t, p.t, 2.2, 9);
        const rot = p.rot ?? i.rot ?? [-2.5, 3, -4, 2][k % 4];
        return (
          <div key={k} style={{ ...ctr(i), transform: `translate(-50%,-50%) translate(${(i.list ? (rnd(k + 3) - 0.5) * 50 : 0)}px, ${(1 - q) * -160}px) rotate(${rot + (1 - q) * 9}deg) scale(${lerp(1.35, 1, q)})`, opacity: clamp((t - p.t) * 9), width: w, height: h, border: "13px solid #fff", background: col(p.bg, "white"), boxShadow: SHADOW, boxSizing: "border-box" }}>
            <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
              <Img src={staticFile(p.file)} style={{ width: "100%", height: "100%", objectFit: p.fit ?? "cover", objectPosition: p.pos ?? "50% 50%", filter: bw(p), transform: `scale(${1 + (p.zoom ?? 1) * (0.03 + (t - p.t) * 0.014)})` }} />
            </div>
            {p.label && <Tag t={t} at={p.t + 0.3} text={p.label} bg={p.labelBg} size={34} style={{ position: "absolute", left: -26, bottom: 22 }} />}
          </div>
        );
      })}
    </>
  );
};

const ICONS: Record<string, string> = {
  jantung: "M50 92C20 68 4 50 4 30C4 14 16 5 28 5C38 5 46 11 50 20C54 11 62 5 72 5C84 5 96 14 96 30C96 50 80 68 50 92Z",
  titis: "M50 3C64 26 84 46 84 66C84 85 69 97 50 97C31 97 16 85 16 66C16 46 36 26 50 3Z",
  bintang: "M50 4L63 36L97 38L71 60L80 94L50 75L20 94L29 60L3 38L37 36Z",
  kilat: "M58 2L18 56L46 56L38 98L82 40L53 40Z",
  api: "M52 2C58 24 84 38 84 66C84 86 68 98 50 98C32 98 16 86 16 66C16 52 24 44 30 32C36 40 38 46 42 50C50 36 46 18 52 2Z",
};
/** Simple cut-paper shape. pulse: beats per second; stop: second or word when the pulse ends. */
const Shape: React.FC<{ name: string; c?: string; w: number; t: number; t0: number; pulse?: number; stop?: number }> = ({ name, c, w, t, t0, pulse, stop }) => {
  const b = pulse && t < (stop ?? Infinity) ? Math.exp(-6 * (((t - t0) * pulse) % 1)) * 0.17 : 0;
  return (
    <svg width={w} height={w} viewBox="0 0 100 100" style={{ overflow: "visible", transform: `scale(${1 + b})`, filter: "drop-shadow(0 8px 9px rgba(10,16,28,.3))" }}>
      <path d={ICONS[name]} fill={stop && t >= stop ? C.grey : col(c, "red")} stroke="#fff" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
};
const Icon: React.FC<{ i: Item; t: number }> = ({ i, t }) => (
  <div style={ctr(i, `scale(${pop(t, i.t, 2.2, 9)})`)}><Shape name={i.ikon} c={i.c} w={i.w ?? 220} t={t} t0={i.t} pulse={i.pulse} stop={i.stop?.t} /></div>
);

/** Cards that fall in one by one: photos, words or numbers. */
const Grid: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const list: Item[] = i.list, cols = i.cols ?? 3, gap = 18, w = i.w ?? 960;
  const cw = (w - gap * (cols - 1)) / cols, ch = i.ch ?? cw * 0.92, rows = Math.ceil(list.length / cols);
  const x0 = (i.x ?? 540) - w / 2, y0 = (i.y ?? 960) - (rows * ch + (rows - 1) * gap) / 2;
  return (
    <>
      {list.map((p, k) => {
        const at = p.t ?? i.t + k * 0.16;
        if (t < at) return null;
        const q = pop(t, at, 2.2, 9), bg = p.bg ?? ["yellow", "sky", "white"][k % 3];
        return (
          <div key={k} style={{ position: "absolute", left: x0 + (k % cols) * (cw + gap), top: y0 + Math.floor(k / cols) * (ch + gap), width: cw, height: ch, background: col(bg), overflow: "hidden", boxShadow: SHADOW, transform: `translateY(${(1 - q) * -120}px) rotate(${(1 - q) * (k % 2 ? 14 : -14)}deg) scale(${lerp(0.4, 1, q)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {p.file && <Img src={staticFile(p.file)} style={{ position: "absolute", inset: p.fit === "contain" ? 14 : 0, width: p.fit === "contain" ? cw - 28 : "100%", height: p.fit === "contain" ? ch - (p.label ? 74 : 28) : "100%", objectFit: p.fit ?? "cover", filter: bw(p) }} />}
            {p.ikon && <div style={{ marginBottom: p.label ? 58 : 0 }}><Shape name={p.ikon} c={p.c} w={Math.min(cw, ch) * 0.56} t={t} t0={at} pulse={p.pulse} /></div>}
            {p.text && <span style={{ ...f, fontWeight: 900, fontSize: p.size ?? cw * 0.5, color: bg === "navy" || bg === "red" ? "#fff" : C.navy }}>{p.text}</span>}
            {p.label && <div style={{ ...f, position: "absolute", bottom: 0, left: 0, right: 0, textAlign: "center", fontSize: 30, padding: "9px 4px", background: C.navy, color: "#fff" }}>{p.label}</div>}
          </div>
        );
      })}
    </>
  );
};

/** One giant glyph or a number that counts up. */
const Big: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const k = easeOut(prog(t, i.t, i.t + 0.28));
  const n = i.count ? Math.round(lerp(i.count[0], i.count[1], easeOut(prog(t, i.t, i.t + (i.dur ?? 1))))).toLocaleString("ms-MY") : "";
  return (
    <div style={{ ...ctr(i), transform: `translate(-50%,-50%) rotate(${i.rot ?? 0}deg) scale(${lerp(2.3, 1, k) + (t - i.t) * 0.012})`, opacity: k, ...f, fontWeight: 900, fontSize: i.size ?? 900, lineHeight: 0.86, letterSpacing: "-0.04em", color: col(i.c, "white"), whiteSpace: "pre", textAlign: "center" }}>
      {i.count ? (i.text ?? "#").replace("#", n) : i.text}
    </div>
  );
};

const SHAPES: Record<string, string> = {
  bulat: "M52 3C22 1 2 16 3 48C4 82 26 98 54 97C82 96 99 78 97 46C95 18 76 2 44 6",
  garis: "M1 60C26 42 66 38 99 46",
  coret: "M2 88C22 66 44 62 60 48C74 36 88 26 98 8",
  silang: "M8 8C30 34 66 66 92 92M92 6C70 34 34 64 8 94",
  "anak-panah": "M2 96C22 62 52 30 96 8M60 6L97 7L82 44",
};
const Mark: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const w = i.w ?? 500, h = i.h ?? 160;
  let n = 0;
  const parts = SHAPES[i.shape].replace(/-?[\d.]+/g, (v) => ((n++ % 2 ? h : w) * +v / 100).toFixed(1)).split(/(?=M)/);
  return (
    <svg width={w} height={h} style={{ ...ctr(i), overflow: "visible" }}>
      {parts.map((d, k) => (
        <path key={k} d={d} pathLength={1} fill="none" stroke={col(i.c, "red")} strokeWidth={i.stroke ?? 13} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 2" strokeDashoffset={1 - easeInOut(prog(t, i.t + k * 0.25, i.t + 0.4 + k * 0.25))} opacity={t > i.t + k * 0.25 ? 1 : 0} />
      ))}
    </svg>
  );
};

/** Quote strips torn from a page; *words* get the yellow marker. */
const Quote: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const q = pop(t, i.t, 1.8, 9), rows: string[] = i.rows, w = i.w ?? 900;
  return (
    <div style={{ ...ctr(i), width: w }}>
      <div style={{ position: "absolute", left: 40, right: 40, top: -150, height: 210 + rows.length * 96 + 150, background: "#fff", boxShadow: SHADOW, opacity: clamp((t - i.t) * 8), transform: `translateY(${(1 - q) * 300}px) rotate(2deg)`, padding: 50, boxSizing: "border-box" }}>
        {i.head && <div style={{ ...f, fontSize: 32, color: C.red, textAlign: "center", marginBottom: 26 }}>{i.head}</div>}
        {Array.from({ length: 22 }, (_, k) => <div key={k} style={{ height: 7, marginBottom: 15, width: `${86 + rnd(k) * 14}%`, background: "#DEDCD5" }} />).slice(0, Math.floor((rows.length * 96 + 190) / 23))}
      </div>
      {rows.map((r, k) => {
        const at = i.t + 0.35 + k * 0.3, s = easeOut(prog(t, at, at + 0.3)), m = easeInOut(prog(t, at + 0.25, at + 0.7));
        return (
          <div key={k} style={{ position: "relative", marginBottom: 16, opacity: s, transform: `translateX(${(1 - s) * (k % 2 ? 260 : -260)}px) rotate(${[-1.4, 0.8, -0.7][k % 3]}deg)`, textAlign: "center" }}>
            <span style={{ display: "inline-block", background: "#fff", padding: "13px 24px", boxShadow: "0 5px 14px rgba(10,16,28,.22)", fontFamily: MONT, fontWeight: 600, fontSize: i.size ?? 44, color: "#20242C", whiteSpace: "nowrap" }}>
              {r.split("*").map((x, j) => j % 2 ? <span key={j} style={{ padding: "2px 6px", background: `linear-gradient(${C.yellow},${C.yellow}) 0 0/${m * 100}% 100% no-repeat` }}>{x}</span> : x)}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/** One or two comparison cards; bullets appear on their words. */
const Panel: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const list: Item[] = i.list, w = i.w ?? 960, gap = 22, cw = (w - gap * (list.length - 1)) / list.length;
  const rows = Math.max(...list.map((p) => p.rows.length));
  return (
    <>
      {list.map((p, k) => {
        const at = p.t ?? i.t + k * 0.25, q = easeOut(prog(t, at, at + 0.4));
        return (
          <div key={k} style={{ position: "absolute", left: (i.x ?? 540) - w / 2 + k * (cw + gap), top: i.y ?? 900, width: cw, height: i.h ?? 110 + rows * (i.rowH ?? 74), background: "#fff", boxShadow: SHADOW, transform: `translateX(${(1 - q) * (k || list.length === 1 ? 1100 : -1100)}px) rotate(${(1 - q) * 8}deg)` }}>
            <div style={{ ...f, fontSize: i.headSize ?? 40, padding: "18px 24px", background: col(p.bg, k ? "red" : "navy"), color: p.bg === "yellow" ? C.navy : "#fff" }}>{p.head}</div>
            {p.rows.map((r: Item | string, j: number) => {
              const o = typeof r === "string" ? { text: r, t: at + 0.35 + j * 0.25 } : { ...r, t: r.t ?? at + 0.35 + j * 0.25 };
              const s = easeOut(prog(t, o.t, o.t + 0.25));
              return <div key={j} style={{ fontFamily: MONT, fontWeight: 700, fontSize: i.size ?? 36, lineHeight: 1.12, color: C.navy, margin: "18px 24px 0", paddingLeft: 18, borderLeft: `6px solid ${col(p.bg, k ? "red" : "navy")}`, opacity: s, transform: `translateX(${(1 - s) * 40}px)` }}>{o.text}</div>;
            })}
          </div>
        );
      })}
    </>
  );
};

/** Pictogram: n dots, the first `hi` change colour on `hiT`. arc = seats in a half circle. */
const Dots: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const n = i.n ?? 100, w = i.w ?? 860, pts: [number, number][] = [];
  if (i.arc) {
    const rows = 6, radii = Array.from({ length: rows }, (_, r) => 0.45 + (0.55 * r) / (rows - 1)), sum = radii.reduce((a, b) => a + b);
    let left = n;
    radii.forEach((r, k) => {
      const m = k === rows - 1 ? left : Math.round((n * r) / sum);
      left -= m;
      for (let j = 0; j < m; j++) { const a = Math.PI * (1 - j / (m - 1)); pts.push([w / 2 + (Math.cos(a) * r * w) / 2, w / 2 - (Math.sin(a) * r * w) / 2]); }
    });
    pts.sort((a, b) => Math.atan2(w / 2 - a[1], w / 2 - a[0]) - Math.atan2(w / 2 - b[1], w / 2 - b[0]));
  } else {
    const cols = i.cols ?? 12, s = w / cols;
    for (let k = 0; k < n; k++) pts.push([(k % cols + 0.5) * s, (Math.floor(k / cols) + 0.5) * s]);
  }
  const r = i.r ?? 17, h = Math.max(...pts.map((p) => p[1])) + r, hiT = i.hi?.t ?? i.t + 1.2, hi = i.hi?.n ?? 0;
  return (
    <svg width={w} height={h} style={{ ...ctr(i), overflow: "visible" }}>
      {pts.map(([x, y], k) => {
        const on = k < hi ? prog(t, hiT + (k / Math.max(1, hi)) * 0.8, hiT + 0.12 + (k / Math.max(1, hi)) * 0.8) : 0;
        return <circle key={k} cx={x} cy={y} r={r * pop(t, i.t + (k / n) * 0.7, 2, 10) * (1 + 0.22 * Math.sin(Math.PI * on) + 0.12 * on)} fill={on > 0.5 ? col(i.hi?.c, "red") : col(i.c, "navy")} />;
      })}
    </svg>
  );
};

/** Labels stacking down a thread: causes, steps, a timeline. */
const Strips: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const list: Item[] = i.list, y = i.y ?? 700, gap = i.gap ?? 150, bgs = ["yellow", "navy", "white", "red"], last = list.filter((p) => t >= p.t).length;
  const len = gap * (list.length - 1) + 60;
  const grow = list.reduce((a, p) => a + easeInOut(prog(t, p.t, p.t + 0.5)), 0) / list.length;
  return (
    <>
      <div style={{ position: "absolute", left: 536, top: y - 40, height: len, borderLeft: `8px dotted ${C.grey}` }} />
      <div style={{ position: "absolute", left: 535, top: y - 40, height: len * grow, width: 10, background: C.red }} />
      {list.slice(0, last).map((p, k) => {
        const q = pop(t, p.t, 1.7, 9), bg = p.bg ?? bgs[k % 4];
        return <div key={k} style={{ ...f, position: "absolute", left: 540 + (k % 2 ? 60 : -60), top: y + k * gap, fontSize: i.size ?? 66, padding: "18px 46px 22px", whiteSpace: "nowrap", background: col(bg), color: bg === "navy" || bg === "red" ? "#fff" : C.navy, boxShadow: SHADOW, transform: `translate(-50%,-50%) translateX(${(1 - q) * (k % 2 ? 900 : -900)}px) rotate(${(k % 2 ? 1.5 : -1.5) + (1 - q) * 8}deg)` }}>{p.text}</div>;
      })}
    </>
  );
};

/** The key word, repeated like a poster wall. */
const Echo: React.FC<{ i: Item; t: number }> = ({ i, t }) => (
  <>
    {[-2, -1, 0, 1, 2].map((k) => {
      const q = easeOut(prog(t, i.t + Math.abs(k) * 0.08, i.t + 0.3 + Math.abs(k) * 0.08)), s = i.size ?? 170;
      return <div key={k} style={{ ...f, fontWeight: 900, position: "absolute", left: 540 + (k ? Math.sin((t - i.t) * 1.3 + k) * 55 : 0), top: (i.y ?? 720) + k * s * 1.45, transform: `translate(-50%,-50%) scale(${lerp(k ? 1 : 1.8, 1, q)})`, opacity: q, fontSize: s, whiteSpace: "nowrap", color: k ? "rgba(14,23,38,.17)" : col(i.c, "white") }}>{i.text}</div>;
    })}
  </>
);

const Type: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const n = Math.floor(clamp((t - i.t) / (i.dur ?? i.text.length * 0.07)) * i.text.length);
  return <div style={{ ...ctr(i), ...f, fontSize: i.size ?? 92, lineHeight: 1.15, color: col(i.c, "white"), whiteSpace: "pre", textAlign: "center" }}>{i.text.slice(0, n)}<span style={{ color: C.red, opacity: Math.floor(t * 3) % 2 ? 0.25 : 1 }}>|</span></div>;
};

/** Balance: tilts from level to `tilt` degrees (positive = right side heavier). */
const Scale: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const a = (i.tilt ?? 0) * pop(t, i.t + 0.7, 0.55, 2.2) + Math.sin((t - i.t) * 2) * 0.8, k = pop(t, i.t, 1.6, 8), r = 360, rad = (a * Math.PI) / 180;
  const pan = (s: number, text: string, bg: string) => {
    const px = 480 + s * r * Math.cos(rad), py = 90 + s * r * Math.sin(rad);
    return (
      <g key={s}>
        <path d={`M${px} ${py}L${px - 105} ${py + 270}M${px} ${py}L${px + 105} ${py + 270}`} stroke={C.navy} strokeWidth={5} />
        <foreignObject x={px - 112} y={py + 128} width={224} height={142}><div style={{ ...f, height: "100%", boxSizing: "border-box", background: col(bg), color: bg === "yellow" || bg === "white" ? C.navy : "#fff", fontSize: 33, lineHeight: 1.05, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", border: "6px solid #fff" }}>{text}</div></foreignObject>
        <path d={`M${px - 130} ${py + 270}H${px + 130}Q${px} ${py + 350} ${px - 130} ${py + 270}Z`} fill={C.navy} />
      </g>
    );
  };
  return (
    <svg width={960} height={640} style={{ ...ctr(i, `scale(${k * (i.scale ?? 1)})`), overflow: "visible" }}>
      <path d="M480 90V600" stroke={C.navy} strokeWidth={30} /><path d="M330 620Q480 560 630 620Z" fill={C.navy} />
      <path d={`M${480 - r * Math.cos(rad)} ${90 - r * Math.sin(rad)}L${480 + r * Math.cos(rad)} ${90 + r * Math.sin(rad)}`} stroke={C.navy} strokeWidth={18} strokeLinecap="round" />
      <circle cx={480} cy={90} r={32} fill={C.yellow} stroke={C.navy} strokeWidth={8} />
      {pan(-1, i.left, i.leftBg ?? "navy")}{pan(1, i.right, i.rightBg ?? "red")}
    </svg>
  );
};

/** Flip calendar: runs through pages and stops on the last. */
const Calendar: React.FC<{ i: Item; t: number }> = ({ i, t }) => {
  const pages: string[] = i.pages, w = i.w ?? 560, d = (i.dur ?? 1.6) / Math.max(1, pages.length - 1), p = clamp((t - i.t - 0.3) / d, 0, pages.length - 1), k = Math.floor(p), u = p - k, q = pop(t, i.t, 1.8, 9);
  const page = (s: string) => <div style={{ ...f, fontWeight: 900, position: "absolute", inset: 0, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", lineHeight: 1, fontSize: Math.min(w * 0.36, (w * 1.35) / Math.max(...s.split("\n").map((x) => x.length))), color: C.navy, whiteSpace: "pre" }}>{s}</div>;
  return (
    <div style={{ ...ctr(i, `scale(${q})`), width: w, height: w * 0.92, boxShadow: `9px 9px 0 ${C.stone}, ${SHADOW}` }}>
      <div style={{ position: "absolute", inset: 0, bottom: "auto", height: w * 0.22, background: C.red }} />
      <div style={{ position: "absolute", inset: 0, top: w * 0.22, perspective: 1400 }}>
        {page(pages[Math.min(pages.length - 1, k + (u > 0 ? 1 : 0))])}
        {u > 0 && <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 0", transform: `rotateX(${easeInOut(u) * 88}deg)`, boxShadow: "0 10px 20px rgba(0,0,0,.2)" }}>{page(pages[k])}</div>}
      </div>
      {[0.24, 0.76].map((x) => <div key={x} style={{ position: "absolute", left: `${x * 100}%`, top: -26, width: 22, height: 66, marginLeft: -11, borderRadius: 11, background: C.navy }} />)}
    </div>
  );
};

const TagItem: React.FC<{ i: Item; t: number }> = ({ i, t }) => <Tag t={t} at={i.t} text={i.text} bg={i.bg} size={i.size ?? 30} style={{ position: "absolute", left: i.x ?? 60, top: i.y ?? 660 }} />;
const Paper: React.FC<{ i: Item; t: number }> = ({ i, t }) => <Sheet color={col(i.c, "red")} seed={i.seed ?? 3} style={{ left: 0, top: (i.y ?? 1700) + (1 - easeOut(prog(t, i.t, i.t + 0.45))) * 700 }} />;

export const ITEMS: Record<string, React.FC<{ i: Item; t: number }>> = {
  ikon: Icon, cutout: Cutout, photo: Photo, grid: Grid, big: Big, mark: Mark, quote: Quote, panel: Panel, dots: Dots, strips: Strips, echo: Echo, type: Type, scale: Scale, calendar: Calendar, tag: TagItem, paper: Paper,
};

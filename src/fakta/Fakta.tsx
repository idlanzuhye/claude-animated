import { useMemo } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeOut, lerp, pop, prog, useFont, type FilmProps, type Line } from "../lib/film";
import { ITEMS, type Item } from "./items";
import { C, col, H, isDark, MONT, setTema, Sheet, TearIn, W } from "./paper";

type Row = { text: string; t: number; c?: string; max?: number };
type Scene = {
  t0: number; t1: number; bg?: string; enter?: string; credit?: string; titleY?: number; capY?: number; title?: Row[]; items?: Item[];
  /** halftone photo behind everything */ latar?: { file: string; pos?: string; opacity?: number };
  /** full-colour photo on the top or bottom part, torn edge between */ panorama?: { file: string; y?: number; sisi?: "atas" | "bawah"; pos?: string };
  /** coloured paper along the bottom; rot tilts it into a diagonal split */ kertas?: { c: string; y?: number; rot?: number } | null;
  /** title goes behind the items, so the subject overlaps it */ tajukBelakang?: boolean;
};

const ruler = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
const widthAt100 = (s: string) => { ruler!.font = `900 100px ${MONT}`; return ruler!.measureText(s).width * 0.985; };

/** Title markup: *word* accent colour, zooms in. [word] yellow marker. ~word~ small. */
const parse = (text: string) => (text.match(/\*[^*]+\*|\[[^\]]+\]|~[^~]+~|\S+/g) ?? []).flatMap((x) => {
  const kind = x[0] === "*" ? "accent" : x[0] === "[" ? "mark" : x[0] === "~" ? "small" : "";
  return kind === "small" ? x.slice(1, -1).split(" ").map((s) => ({ s, kind })) : [{ s: kind ? x.slice(1, -1) : x, kind }];
});

const Title: React.FC<{ s: Scene; t: number }> = ({ s, t }) => {
  const dark = isDark(s.bg), base = dark ? C.white : C.navy, accent = s.bg === "navy" || s.bg === "red" ? C.yellow : C.red;
  const rows = useMemo(() => (s.title ?? []).map((r) => {
    const ws = parse(r.text).map((x) => ({ ...x, k: x.kind === "small" ? 0.55 : 1 }));
    const w100 = ws.reduce((a, x) => a + widthAt100(x.s) * x.k + (x.kind === "mark" ? 26 : 0), 0) + (ws.length - 1) * 24;
    return { ...r, ws, size: Math.min(r.max ?? 150, (950 / w100) * 100) };
  }), [s.title]);
  return (
    <div style={{ position: "absolute", left: 62, top: s.titleY ?? 165, fontFamily: MONT, fontWeight: 900, letterSpacing: "-0.015em" }}>
      {rows.map((r, i) => (
        <div key={i} style={{ display: "flex", alignItems: "baseline", gap: r.size * 0.24, height: r.size * 1.02, fontSize: r.size, lineHeight: 1.02, whiteSpace: "nowrap" }}>
          {r.ws.map((w, j) => {
            const at = r.t + j * 0.13, k = easeOut(prog(t, at, at + 0.26));
            const c = r.c ? col(r.c) : base;
            if (w.kind === "accent") return <span key={j} style={{ color: r.c ? c : accent, opacity: clamp((t - at) * 9), transform: `scale(${lerp(2.4, 1, k)})`, transformOrigin: "50% 60%", display: "inline-block" }}>{w.s}</span>;
            if (w.kind === "mark") return <span key={j} style={{ color: C.navy, padding: "0 0.12em", clipPath: `inset(0 ${(1 - k) * 100}% 0 0)`, background: `linear-gradient(transparent 8%, ${C.yellow} 8% 94%, transparent 94%)`, opacity: t > at ? 1 : 0 }}>{w.s}</span>;
            return <span key={j} style={{ fontSize: r.size * w.k, overflow: "hidden", display: "inline-block", height: "1.06em", verticalAlign: "baseline" }}><span style={{ display: "inline-block", color: c, transform: `translateY(${(1 - k) * 115}%)` }}>{w.s}</span></span>;
          })}
        </div>
      ))}
    </div>
  );
};

/** Two boxed lines, the spoken word in yellow. */
const Captions: React.FC<{ line?: Line; t: number; y: number }> = ({ line, t, y }) => {
  const cards = useMemo(() => {
    // clause by clause, rows of even length (never a lone last word), two rows to a card
    const ws = line?.words ?? [], out: { i: number; rows: number[][] }[] = [];
    const len = (a: number, b: number) => ws.slice(a, b).map((w) => w.w).join(" ").length;
    const wrap = (a: number, b: number): number[][] => {
      const n = Math.max(1, Math.ceil(len(a, b) / 21)), want = len(a, b) / n;
      const best: { cost: number; from: number }[] = [{ cost: 0, from: a }];
      for (let e = a + 1; e <= b; e++) {
        best[e - a] = { cost: Infinity, from: a };
        for (let f = a; f < e; f++) {
          const l = len(f, e), cost = best[f - a].cost + (l > 23 && e - f > 1 ? 1e4 : 0) + (l - want) ** 2 + 30;
          if (cost < best[e - a].cost) best[e - a] = { cost, from: f };
        }
      }
      const rows: number[][] = [];
      for (let e = b; e > a; e = best[e - a].from) rows.unshift(Array.from({ length: e - best[e - a].from }, (_, k) => best[e - a].from + k));
      return rows;
    };
    let from = 0;
    ws.forEach((w, i) => {
      if (i < ws.length - 1 && !(/[.!?,]$/.test(w.w) && len(from, i + 1) > 9 && len(i + 1, ws.length) > 9)) return;
      const rows = wrap(from, i + 1);
      for (let k = 0; k < rows.length; k += 2) out.push({ i: rows[k][0], rows: rows.slice(k, k + 2) });
      from = i + 1;
    });
    return out;
  }, [line]);
  if (!line) return null;
  const n = Math.max(0, cards.findLastIndex((c) => t >= line.words[c.i].s - 0.06)), card = cards[n];
  const k = easeOut(prog(t, line.words[card.i].s - 0.1, line.words[card.i].s + 0.08));
  const now = Math.max(card.i, line.words.findLastIndex((w) => t >= w.s - 0.03));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, transform: `translateY(${(1 - k) * 18}px)`, opacity: 0.4 + 0.6 * k, display: "flex", flexDirection: "column", alignItems: "center", fontFamily: MONT, fontWeight: 800, fontSize: 61, lineHeight: 1 }}>
      {card.rows.map((r, j) => (
        <div key={j} style={{ background: C.navy, padding: "10px 22px 15px", whiteSpace: "nowrap", marginTop: j ? -1 : 0 }}>
          {r.map((i, m) => <span key={i} style={{ color: i === now ? C.yellow : "#fff" }}>{m ? " " : ""}{line.words[i].w}</span>)}
        </div>
      ))}
    </div>
  );
};

const Halftone: React.FC<{ s: Scene; t: number }> = ({ s, t }) => {
  const l = s.latar!, bg = col(s.bg), dark = isDark(s.bg);
  return (
    <AbsoluteFill style={{ opacity: l.opacity ?? (dark ? 0.75 : 0.3), transform: `scale(${1.05 + (t - s.t0) * 0.01})`, isolation: "isolate" }}>
      <Img src={staticFile(l.file)} style={{ position: "absolute", width: W, height: H, objectFit: "cover", objectPosition: l.pos ?? "50% 50%", filter: `grayscale(1) contrast(1.4) brightness(${dark ? 1.35 : 1.1})` }} />
      <AbsoluteFill style={{ background: bg === "#0E1726" ? "#5F7FB4" : bg === "#E33844" ? "#F0606A" : dark ? `color-mix(in srgb, ${bg} 58%, #fff)` : bg, mixBlendMode: "multiply" }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle, transparent 38%, ${bg} 80%) 0 0/10px 10px`, opacity: 0.85 }} />
      <AbsoluteFill style={{ background: `linear-gradient(${bg}E6, transparent 45%)` }} />
    </AbsoluteFill>
  );
};

const View: React.FC<{ s: Scene; n: number; t: number; mark?: string }> = ({ s, n, t, mark }) => {
  const bg = col(s.bg, "cream"), dark = isDark(s.bg), life = t - s.t0;
  const pan = s.panorama, top = pan?.sisi !== "bawah", py = pan?.y ?? (top ? 560 : 620);
  const items = (s.items ?? []).filter((i) => t >= (i.t ?? s.t0)).map((i): Item => ({ ...i, t: i.t ?? s.t0 + 0.3 }));
  const draw = (back: boolean) => items.filter((i) => !!i.back === back).map((i, k) => { const X = ITEMS[i.type]; if (!X) throw new Error(`jenis item tidak dikenali: ${i.type}`); return <X key={i.type + k} i={i} t={t} />; });
  const zoom = 1 + life * 0.006;
  const paper = s.kertas === null ? null : s.kertas;
  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden", isolation: "isolate" }}>
      {s.latar && <Halftone s={s} t={t} />}
      {!s.latar && <div style={{ position: "absolute", right: 0, top: 0, width: 420, height: 230, opacity: dark ? 0.16 : 0.2, background: `radial-gradient(circle, ${dark ? "#fff" : C.navy} 2.2px, transparent 2.8px) 0 0/26px 26px`, maskImage: "linear-gradient(225deg, #000, transparent 75%)" }} />}
      {pan && (
        <div style={{ position: "absolute", left: 0, right: 0, top: top ? 0 : py, height: top ? py + 60 : H - py, overflow: "hidden" }}>
          <Img src={staticFile(pan.file)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pan.pos ?? "50% 50%", transform: `scale(${1.04 + life * 0.012})` }} />
        </div>
      )}
      {pan && (top ? <Sheet color={bg} seed={n + 2} style={{ left: 0, top: py }} /> : <Sheet color={bg} seed={n + 2} style={{ left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${W}px, ${py}px) rotate(180deg)` }} />)}
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 45%" }}>{draw(true)}</AbsoluteFill>
      {s.tajukBelakang && <Title s={s} t={t} />}
      {paper && <Sheet color={col(paper.c)} seed={n * 3 + 1} width={paper.rot ? W + 500 : W} style={{ left: paper.rot ? -250 : 0, transform: paper.rot ? `rotate(${paper.rot}deg)` : undefined, transformOrigin: "50% 0", top: (paper.y ?? 1690) + (1 - pop(t, s.t0 + 0.1, 1.2, 7)) * 120 }} />}
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 45%" }}>{draw(false)}</AbsoluteFill>
      {!s.tajukBelakang && <Title s={s} t={t} />}
      {mark && <div style={{ position: "absolute", right: 60, top: 128, fontFamily: MONT, fontWeight: 700, fontSize: 26, lineHeight: 1, color: pan && top ? "#fff" : dark ? "#fff" : C.navy, opacity: 0.7, textShadow: pan && top ? "0 1px 6px rgba(0,0,0,.7)" : undefined }}>{mark}</div>}
      {s.credit && <div style={{ position: "absolute", left: 60, top: Math.max(1580, (s.capY ?? 0) + 175), maxWidth: 800, fontFamily: MONT, fontWeight: 600, fontSize: 21, lineHeight: 1.25, padding: "4px 8px", color: dark ? "#fff" : C.navy, background: dark ? "rgba(14,23,38,.55)" : "rgba(239,236,225,.82)" }}>{s.credit}</div>}
    </AbsoluteFill>
  );
};

/** /faktamenarik: editorial paper collage, driven entirely by project.json. */
export const Fakta: React.FC<FilmProps> = ({ project, words, scenes }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  const ready = useFont(MONT);
  const list = scenes as Scene[], mark = (project as { watermark?: string }).watermark;
  setTema((project as { tema?: string }).tema);
  if (!ready || !list?.length) return null;
  const n = Math.max(0, list.findLastIndex((s) => t >= s.t0)), prev = t < list[n].t0 + 0.7 ? list[n - 1] : undefined;
  const line = words.findLast((l) => t >= l.start - 0.12);
  const hide = line && project.lines.find((l) => l.id === line.id)?.caption === false;
  const next = words[words.indexOf(line!) + 1];
  const show = line && !hide && t < Math.min(line.end + 0.45, next ? next.start - 0.12 : Infinity) ? line : undefined;
  return (
    <AbsoluteFill style={{ background: C.navy }}>
      {prev && <View s={prev} n={n - 1} t={t} mark={mark} />}
      <TearIn t={t} t0={list[n].t0} from={n ? list[n].enter ?? ["up", "right", "double", "left"][n % 4] : "cut"} color={col(list[n].bg, "cream")} seed={n * 2 + 1}>
        <View s={list[n]} n={n} t={t} mark={mark} />
      </TearIn>
      <Captions line={show} t={t} y={list[n].capY ?? 1385} />
    </AbsoluteFill>
  );
};

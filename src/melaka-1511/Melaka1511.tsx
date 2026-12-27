import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import type { FilmProps } from "../lib/film";
import { muat, mula } from "./dunia.js";
import { film } from "./syot.js";

/** Sari kata: krim, tanpa kotak atau garis tepi; perkataan menyala lembut ketika disebut. */
const SariKata: React.FC<{ words: FilmProps["words"]; t: number }> = ({ words, t }) => {
  const line = words.find((l) => t >= l.start - 0.05 && t < l.end + 0.25);
  if (!line) return null;
  if (line.id === "l03" && t >= line.words[4].s - 0.06) return null; // petikan sudah tertulis pada pentas
  const cards: (typeof line.words)[] = [[]];
  for (const w of line.words) {
    const now = cards[cards.length - 1], text = now.map((x) => x.w).join(" ");
    if (now.length && ((text + " " + w.w).length > 25 || /[.!?:]$/.test(text))) cards.push([w]);
    else now.push(w);
  }
  const card = cards[Math.max(0, cards.findLastIndex((c) => t >= c[0].s - 0.06))], k = Math.min(1, Math.max(0, (t - card[0].s + 0.12) / 0.16));
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 388 }}>
      <div style={{ position: "absolute", bottom: 330, width: 1080, height: 190, background: "radial-gradient(ellipse at center, rgba(18,11,8,.62), rgba(18,11,8,0) 68%)", opacity: k }} />
      <div style={{ opacity: k, transform: `translateY(${(1 - k) * 10}px)`, display: "flex", gap: 15, fontFamily: "AL", fontSize: 64, lineHeight: 1.1, whiteSpace: "nowrap", textShadow: "0 2px 14px rgba(18,11,8,.85)" }}>
        {card.map((w, j) => <span key={j} style={{ color: "#f6ecd4", opacity: t >= w.s - 0.04 ? 1 : 0.5 }}>{w.w}</span>)}
      </div>
    </AbsoluteFill>
  );
};

export const Melaka1511: React.FC<FilmProps> = ({ project, words }) => {
  const frame = useCurrentFrame(), box = useRef<HTMLDivElement>(null), t = frame / project.fps;
  const [lukis, setLukis] = useState<((t: number, f: number) => void) | null>(null);
  const [handle] = useState(() => delayRender("aset melaka-1511"));
  useEffect(() => {
    muat((n: string) => staticFile(`melaka-1511/${n}`)).then(() => { box.current!.appendChild(mula()); setLukis(() => film(project, words)); }).catch(cancelRender);
  }, []);
  useLayoutEffect(() => { if (lukis) { lukis(t, frame); continueRender(handle); } }, [lukis, frame]);
  return <AbsoluteFill style={{ background: "#0d0908" }}><div ref={box} style={{ position: "absolute", inset: 0 }} /><SariKata words={words} t={t} /></AbsoluteFill>;
};

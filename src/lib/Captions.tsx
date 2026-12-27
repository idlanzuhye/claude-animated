import { AbsoluteFill } from "remotion";
import { FONT, pop, type FilmProps } from "./film";

/** Word-timed subtitles inside the TikTok / Reels / Shorts safe zone. At most `max` characters per card. */
export const Captions: React.FC<FilmProps & { t: number; bottom?: number; max?: number }> = ({ project, words, t, bottom = 430, max = 26 }) => {
  const line = words.find((l) => t >= l.start - 0.05 && t < l.end + 0.2);
  if (!line || project.lines.find((l) => l.id === line.id)?.caption === false) return null;
  const cards: (typeof line.words)[] = [[]];
  for (const w of line.words) {
    const now = cards[cards.length - 1];
    const text = now.map((x) => x.w).join(" ");
    if (now.length && ((text + " " + w.w).length > max || /[.!?]$/.test(text))) cards.push([w]);
    else now.push(w);
  }
  const i = Math.max(0, cards.findLastIndex((c) => t >= c[0].s - 0.05));
  const card = cards[i];
  const k = pop(t, card[0].s - 0.12, 2, 11);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom }}>
      <div style={{ transform: `scale(${0.8 + 0.2 * k})`, opacity: Math.min(1, k * 2), background: "#1B1F3B", borderRadius: 26, padding: "14px 34px 20px", display: "flex", gap: 18, fontFamily: FONT, fontWeight: 750, fontSize: 66, letterSpacing: "-0.01em", lineHeight: 1.1, whiteSpace: "nowrap" }}>
        {card.map((w, j) => (
          <span key={j} style={{ color: t >= w.s && t < (card[j + 1]?.s ?? line.end + 1) ? "#FFC233" : t >= w.s ? "#FFF4DE" : "#9A9DB8" }}>{w.w}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

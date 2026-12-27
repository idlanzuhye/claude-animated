import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, interpolateColors, useVideoConfig } from "remotion";
import { Captions } from "../lib/Captions";
import { FONT, pop, prog, easeOut, useFont, useTime, type FilmProps } from "../lib/film";
import { C } from "./eyzi";
import { World } from "./World";

const Logo: React.FC<{ t: number; at: number }> = ({ t, at }) => (
  <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, fontFamily: FONT, color: C.paper }}>
    <div style={{ display: "flex", fontWeight: 800, fontSize: 316, lineHeight: 0.9, letterSpacing: "0.005em" }}>
      {"Eyzii".split("").map((c, i) => {
        const k = pop(t, at + i * 0.07, 2, 7);
        return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - k) * 260}px) rotate(${(1 - k) * 22}deg)`, opacity: Math.min(1, k * 3) }}>{c}</span>;
      })}
    </div>
    <div style={{ marginTop: 26, fontWeight: 700, fontSize: 68, letterSpacing: "-0.01em", color: C.kunyit, clipPath: `inset(-20px ${100 - 100 * easeOut(prog(t, at + 0.55, at + 1.1))}% -20px 0)` }}>AI Animation Studio</div>
  </AbsoluteFill>
);

export const DemoEyzii: React.FC<FilmProps> = (props) => {
  const { width, height } = useVideoConfig();
  const { t, B, energy } = useTime(props.music);
  const ready = useFont();
  const at = [0, B(8), B(16), B(22), B(26), 30];
  const top = interpolateColors(t, at, ["#FFE9BF", "#FFE9BF", "#46B7C8", "#46B7C8", "#23265A", "#23265A"]);
  const low = interpolateColors(t, at, ["#FFCF86", "#FFCF86", "#FBE3B0", "#FBE3B0", "#E8705A", "#E8705A"]);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${top} 0%, ${low} ${t > B(33) ? 100 : 62}%)` }}>
      {ready && (
        <ThreeCanvas width={width} height={height} shadows camera={{ fov: 40, near: 0.1, far: 200, position: [0, 6, 34] }} gl={{ alpha: true, antialias: true }}>
          <World t={t} B={B} energy={energy} words={props.words} />
        </ThreeCanvas>
      )}
      {t > B(38.5) && <Logo t={t} at={B(39)} />}
      <Captions {...props} t={t} />
    </AbsoluteFill>
  );
};

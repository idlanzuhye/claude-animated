import { clamp, easeInOut, easeOut, pop, prog, type FilmProps } from "../lib/film";
import { Flat, ink, Stick, StickFilm, when, type Label, type Shot, type V } from "../comedystick/engine";
import { Bilik, Letup, Luar, Rongga } from "../comedystick/sets";
import { HOS, INK, KAWAN } from "../comedystick/stick";
import { useCurrentFrame, useVideoConfig } from "remotion";

/** the gum: same prop in every shot, so the viewer follows one thing */
const Getah: React.FC<{ p: V; k?: number; r?: number; muka?: "sengih" | "takut"; squash?: number }> = ({ p, k = 1, r = 0, muka = "sengih", squash = 0 }) => (
  <group position={p} rotation={[0, 0, r]} scale={[k * (1 + squash), k * (1 - squash), k]}>
    <Flat key={muka} w={1.3} h={1.2} p={[0, 0, 0]} center draw={(g, W, H) => {
      ink(g, "#FF7FB6", () => { for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, d = 105 + Math.sin(a * 5) * 11; g.lineTo(W / 2 + Math.cos(a) * d * 1.08, H / 2 + Math.sin(a) * d); } g.closePath(); }, 15);
      ink(g, "rgba(255,255,255,.55)", () => g.ellipse(W / 2 - 48, H / 2 - 56, 26, 14, -0.6, 0, 7), 0);
      for (const s of [-1, 1]) { ink(g, "#fff", () => g.ellipse(W / 2 + s * 34, H / 2 - 10, 21, 25, 0, 0, 7), 7); ink(g, INK, () => g.arc(W / 2 + s * 32, H / 2 - 8, 8, 0, 7), 0); }
      if (muka === "sengih") ink(g, "#5A1512", () => { g.moveTo(W / 2 - 34, H / 2 + 30); g.lineTo(W / 2 + 34, H / 2 + 30); g.quadraticCurveTo(W / 2, H / 2 + 76, W / 2 - 34, H / 2 + 30); g.closePath(); }, 7);
      else ink(g, "#5A1512", () => g.ellipse(W / 2, H / 2 + 46, 16, 20, 0, 0, 7), 7);
    }} />
  </group>
);

export const ComedystickContoh: React.FC<FilmProps> = (props) => {
  const { words } = props;
  const { fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const at = (l: string, w?: string) => when(words, l, w);

  const telan = at("l1", "tertelan"), melekat = at("l2", "melekat"), tujuh = at("l2", "tujuh"), tipu = at("l3", "tipu");
  const hadam = at("l4", "hadam"), tolak = at("l5", "tolak"), keluar = at("l5", "keluar"), hari = at("l6", "hari"), siapa = at("l7", "tipu");
  const buih = t < telan ? 0.25 + 0.75 * easeOut(prog(t, 0, telan)) : 0;
  const gulp = clamp((t - telan) * 6);

  const shots: Shot[] = [
    { at: 0, cam: [0.5, 1.0, 5.2], look: [0, 1.35, 0], push: 0.2, roll: -2, shake: telan, view: (
      <Luar>
        <Stick look={HOS} p={[0, 0, 0]} h={2.3} pose={{ mouth: buih ? "o" : "o", eyes: gulp ? "beliak" : "gembira", brow: gulp ? -1 : 0, turn: 0.15, armL: gulp ? [40, 128] : [20, 30], armR: [30, 40], sweat: gulp }} />
        {buih > 0 && <Flat w={1} h={1} p={[0.05, 1.42, 0.12]} k={0.9 * buih} center draw={(g, W, H) => { ink(g, "#FF7FB6", () => g.arc(W / 2, H / 2, W * 0.45, 0, 7), 13); ink(g, "rgba(255,255,255,.6)", () => g.ellipse(W * 0.34, H * 0.3, 24, 13, -0.7, 0, 7), 0); }} />}
        {t >= telan && t < telan + 0.22 && <Letup p={[0.05, 1.42, 0.14]} k={0.45 + (t - telan) * 1.6} s={0.55} />}
      </Luar>) },
    { at: 1.3, cam: [-0.7, 1.45, 3.1], look: [0, 1.55, 0], push: 0.16, roll: 3, view: (
      <Luar><Stick look={HOS} p={[0, 0, 0]} h={2.3} talk pose={{ eyes: "beliak", mouth: "masam", brow: -1, turn: Math.sin(t * 5) * 0.3, armL: [34, 128], armR: [26, 20], sweat: 1 }} /></Luar>) },
    { at: at("l2") - 0.05, cam: [0, 0.4, 6.6], look: [0, 0.3, -1], push: 0.13, roll: -2, bg: "#F2A79B", shake: melekat, view: (
      <Rongga>
        {[-0.55, 0, 0.5].map((x, i) => <Flat key={i} w={0.22} h={1.7} p={[x, 0.75, -0.9]} r={[0, 0, -x * 0.55]} k={easeOut(prog(t, melekat, melekat + 0.2))} draw={(g, W, H) => ink(g, "#FF7FB6", () => { g.moveTo(6, H); g.quadraticCurveTo(W * 0.42, H * 0.5, 6, 0); g.lineTo(W - 6, 0); g.quadraticCurveTo(W * 0.58, H * 0.5, W - 6, H); g.closePath(); }, 9)} />)}
        <Getah p={[0, 3.4 - 2.85 * easeInOut(prog(t, at("l2") - 0.05, melekat)) + Math.sin(t * 7) * 0.03, -0.7]} k={1.35} r={Math.sin(t * 4) * 0.08} squash={t > melekat ? 0.28 * Math.exp(-6 * (t - melekat)) * Math.cos((t - melekat) * 22) : -0.1} />
      </Rongga>) },
    { at: at("l3") - 0.1, cam: [0.55, 1.3, 2.75], look: [0, 1.4, 0], push: 0.14, roll: -3, shake: tipu, view: (
      <Luar><Stick look={HOS} p={[0, 0, 0]} h={2.3} talk pose={{ eyes: "separuh", brow: 0.9, mouth: "masam", turn: -0.25, armL: [18, 8], armR: [62, 74], anger: clamp((t - tipu) * 8) }} /></Luar>) },
    { at: at("l4") - 0.05, cam: [0.4, 0, 6.2], look: [0, 0.1, -1], push: 0.12, roll: 2, bg: "#F2A79B", view: (
      <Rongga>
        <Getah p={[Math.sin(t * 1.6) * 0.5, -0.45 + Math.abs(Math.sin(t * 5.2)) * 0.75, -0.8]} k={1.25} r={Math.sin(t * 3) * 0.3} squash={0.14 * Math.cos(t * 10.4)} />
        {[0, 1, 2, 3, 4].map((i) => { const q = (t * 0.8 + i * 0.21) % 1; return <Flat key={i} w={0.3} h={0.3} p={[-1.3 + i * 0.65, -1.2 + q * 1.5, -0.4]} k={(0.5 + i * 0.12) * Math.sin(q * Math.PI)} center draw={(g, W, H) => ink(g, "#DDEB6A", () => g.arc(W / 2, H / 2, W * 0.4, 0, 7), 7)} />; })}
      </Rongga>) },
    { at: at("l5") - 0.05, cam: [-0.3, 0.3, 6.4], look: [0, 0.1, -1], push: 0.1, roll: -2, bg: "#F6C6A0", view: (
      <Rongga warna={["#7A3B5E", "#A8557A", "#CF7F98", "#F0B6B0"]} cecair="">
        <Flat w={3.5} h={3.4} p={[0, -1.6, -1.3]} px={285} shadow={false} draw={(g, W, H) => {
          const path = () => { g.moveTo(-40, H * 0.2); g.bezierCurveTo(W * 1.15, H * 0.05, W * 0.95, H * 0.55, W * 0.5, H * 0.52); g.bezierCurveTo(-W * 0.05, H * 0.5, W * 0.1, H * 0.98, W + 40, H * 0.82); };
          for (const [w, c] of [[152, INK], [124, "#F29C8E"], [70, "#FBC4B4"]] as [number, string][]) { g.beginPath(); path(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
        }} />
        {(() => { // same curve as the pipe, so the gum stays inside it
          const u = prog(t, at("l5") - 0.25, keluar + 0.45) * 2, i = u < 1 ? 0 : 1, q = u - i;
          const B = [[[-0.05, 0.2], [1.15, 0.05], [0.95, 0.55], [0.5, 0.52]], [[0.5, 0.52], [-0.05, 0.5], [0.1, 0.98], [1.05, 0.82]]][i];
          const c = (j: number) => (1 - q) ** 3 * B[0][j] + 3 * (1 - q) ** 2 * q * B[1][j] + 3 * (1 - q) * q * q * B[2][j] + q ** 3 * B[3][j];
          return <Getah muka={t > tolak ? "takut" : "sengih"} p={[(c(0) - 0.5) * 3.5, (1 - c(1)) * 3.4 - 1.6, -1.1]} k={0.5} r={-u * 5} squash={0.12 * Math.sin(t * 16)} />;
        })()}
      </Rongga>) },
    { at: at("l6") - 0.05, cam: [0.7, 1.25, 6.4], look: [0.05, 1.3, -0.6], push: 0.12, roll: 2, view: (
      <Bilik dinding="#BFE3E0" panel="#F2C14E" warnaLantai={["#F7F3E8", "#3C7C8C"]} w={5.4} d={7}>
        <Flat w={1.35} h={1.6} px={275} p={[0.82, 0, -0.5]} draw={(g, W, H) => { // toilet
          ink(g, "#F4F6F5", () => g.roundRect(W * 0.2, 14, W * 0.6, H * 0.42, 26), 15);
          ink(g, "#DDE5E4", () => { g.moveTo(W * 0.3, H * 0.62); g.lineTo(W * 0.7, H * 0.62); g.lineTo(W * 0.76, H - 10); g.lineTo(W * 0.24, H - 10); g.closePath(); }, 15);
          ink(g, "#FFFFFF", () => { g.moveTo(W * 0.1, H * 0.5); g.lineTo(W * 0.9, H * 0.5); g.quadraticCurveTo(W * 0.86, H * 0.78, W * 0.5, H * 0.78); g.quadraticCurveTo(W * 0.14, H * 0.78, W * 0.1, H * 0.5); g.closePath(); }, 15);
          ink(g, "#C8402F", () => g.roundRect(W * 0.07, H * 0.46, W * 0.86, 30, 15), 13);
          ink(g, "#C9D2D0", () => g.roundRect(W * 0.62, 44, 46, 17, 8), 8);
        }} />
        {t > at("l6", "keluar") && <Getah p={[0.82, 0.7 + 1.35 * pop(t, at("l6", "keluar"), 1.6, 5), -0.6]} k={0.62} r={Math.sin(t * 6) * 0.2} />}
        <Stick look={HOS} p={[-0.62, 0, 0]} h={2.1} talk pose={{ eyes: t > at("l6", "keluar") ? "gembira" : "biasa", mouth: "sengih", turn: 0.35, armR: [78 + Math.sin(t * 6) * 5, 12], armL: [22, 40] }} />
      </Bilik>) },
    { at: at("l7") - 0.05, cam: [-0.3, 1.1, 6.6], look: [0, 1.4, 0], push: 0.14, roll: -2, view: (
      <Luar>
        <Stick look={KAWAN.atok} p={[0.66, 0, -0.25]} h={2.05} seed={4} pose={{ eyes: t > siapa ? "beliak" : "biasa", mouth: t > siapa ? "o" : "senyum", brow: t > siapa ? -1 : 0, turn: -0.3, armL: [16, 6], armR: [30, 60], sweat: clamp((t - siapa) * 5) }} />
        <Stick look={HOS} p={[-0.66, 0, 0]} h={2.3} talk pose={{ eyes: "separuh", brow: 0.5, mouth: "senyum", turn: 0.4, armR: [82, 6 + Math.sin(t * 8) * 4], armL: [24, 60] }} />
      </Luar>) },
  ];

  const labels: Label[] = [
    { at: tujuh, to: at("l3") - 0.1, text: "7 TAHUN?!", x: 50, y: 17, bg: "#2B2F77", fg: "#FFE14D", size: 124 },
    { at: tipu, to: at("l4") - 0.05, text: "MITOS", x: 50, y: 15, stamp: true, size: 150, tilt: -8 },
    { at: hadam, to: at("l5") - 0.05, text: "TAK HADAM", x: 50, y: 17, bg: "#2B2F77", fg: "#FFE14D", size: 104 },
    { at: keluar, to: at("l6") - 0.05, text: "KELUAR!", x: 50, y: 17, size: 120, tilt: 5 },
    { at: hari, to: at("l7") - 0.05, text: "2-5 HARI", x: 46, y: 16, bg: "#1F8A5B", size: 128 },
    { at: siapa, to: 99, text: "ATOK?", x: 72, y: 17, size: 112, tilt: 6 },
  ];
  return <StickFilm {...props} shots={shots} labels={labels} />;
};

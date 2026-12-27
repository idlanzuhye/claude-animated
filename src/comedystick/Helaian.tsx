import type { FilmProps } from "../lib/film";
import { Stick, StickFilm } from "./engine";
import { Bilik } from "./sets";
import { HOS, KAWAN, type Pose } from "./stick";

const pose: Partial<Pose>[] = [
  {}, { eyes: "beliak", mouth: "o", brow: -1, sweat: 1, armL: [150, 20], armR: [150, 20] }, { eyes: "separuh", mouth: "senyum", brow: 0.6, armR: [40, 130] },
  { eyes: "gembira", mouth: "sengih", step: 0.5, turn: 0.5 }, { eyes: "pusar", mouth: "a", armL: [80, 0] }, { eyes: "beliak", mouth: "i", soot: 1, brow: -1, turn: -0.6 },
  { eyes: "separuh", mouth: "masam", brow: 1, anger: 1, armL: [40, -70], armR: [40, -70] },
];
const rows = [pose.slice(0, 4).map((p) => [HOS, p] as const), [...pose.slice(4).map((p) => [HOS, p] as const), [KAWAN.tudung, { sit: true }] as const],
  [[KAWAN.kembang, { mouth: "sengih" }], [KAWAN.atok, {}], [KAWAN.budak, { eyes: "gembira", mouth: "sengih" }], [KAWAN.doktor, { armR: [150, 0] }]] as [typeof HOS, Partial<Pose>][]];

/** pose sheet: look at this after changing the rig */
export const ComedystickHelaian: React.FC<FilmProps> = (props) => (
  <StickFilm {...props} words={[]} shots={[{ at: 0, cam: [0, 3.4, 11.5], look: [0, 3.4, 0], push: 0, roll: 0, view: (
    <Bilik w={9} h={9} lantai="papan" warnaLantai={["#C98B4E", "#7A4A2B"]}>
      {rows.flatMap((r, y) => r.map(([look, p], x) => <Stick key={`${x}${y}`} look={look} seed={x + y * 4} pose={p} h={1.9} p={[(x - 1.5) * 1.18, (2 - y) * 2.35, 0]} />))}
    </Bilik>) }]} />
);

import { Composition } from "remotion";
import { DemoEyzii } from "./demo-eyzii/DemoEyzii";
import { Fakta } from "./fakta/Fakta";
import { MellowGulaNisan } from "./mellow-gula-nisan/MellowGulaNisan";
import { UjianGabungan } from "./ujian-gabungan/UjianGabungan";
import { UjianRocketbox } from "./ujian-rocketbox/UjianRocketbox";
import type { FilmProps } from "./lib/film";

// Real values come from build/<slug>/props.json, written by studio/pipeline.mjs.
const empty: FilmProps = {
  project: { fps: 30, seconds: 30, width: 1080, height: 1920, lines: [] },
  words: [],
  music: { period: 0.577, beats: [], energy: [] },
};

const FILMS: Record<string, React.FC<FilmProps>> = {
  DemoEyzii,
  Fakta,
  MellowGulaNisan,
  UjianGabungan,
  UjianRocketbox,
};

export const Root: React.FC = () => (
  <>
    {Object.entries(FILMS).map(([id, component]) => (
      <Composition
        key={id}
        id={id}
        component={component}
        defaultProps={empty}
        fps={30}
        width={1080}
        height={1920}
        durationInFrames={900}
        calculateMetadata={({ props }) => ({
          fps: props.project.fps,
          width: props.project.width,
          height: props.project.height,
          durationInFrames: Math.round(props.project.seconds * props.project.fps),
        })}
      />
    ))}
  </>
);

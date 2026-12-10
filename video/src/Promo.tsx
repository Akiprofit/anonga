import React from "react";
import { AbsoluteFill, Audio, Sequence, getStaticFiles, interpolate, staticFile } from "remotion";
import { Fonts } from "./components/Fonts";
import { Hook } from "./scenes/Hook";
import { Brand } from "./scenes/Brand";
import { Decks } from "./scenes/Decks";
import { Generate } from "./scenes/Generate";
import { Play } from "./scenes/Play";
import { Review } from "./scenes/Review";
import { Privacy } from "./scenes/Privacy";
import { End } from "./scenes/End";
import { DURATION, VO } from "./timeline";
import { VO_FILES } from "./voFiles";
import { VO_MIX } from "./voMix";

const VO_LINES: { file: string; at: number; volume?: number }[] = [
  { file: "line1", at: VO.line1 },
  { file: "line2", at: VO.line2 },
  { file: "line3", at: VO.line3 },
  { file: "line4", at: VO.line4 },
  { file: "line5", at: VO.line5 },
  { file: "line5tl", at: VO.line5tl, volume: 0.96 },
  { file: "line7", at: VO.line7 },
  { file: "line8", at: VO.line8 },
  { file: "line9", at: VO.line9 },
];

const SFX: { file: string; at: number; volume: number }[] = [
  { file: "whoosh", at: 150, volume: 0.22 },
  { file: "chime", at: 151, volume: 0.16 },
  { file: "whoosh", at: 320, volume: 0.22 },
  { file: "pop", at: 344, volume: 0.2 },
  { file: "whoosh", at: 617, volume: 0.22 },
  { file: "pop", at: 662, volume: 0.18 },
  { file: "whoosh", at: 893, volume: 0.2 },
  { file: "tap", at: 939, volume: 0.28 },
  { file: "flip", at: 942, volume: 0.26 },
  { file: "whoosh", at: 1181, volume: 0.18 },
  { file: "pop", at: 1264, volume: 0.2 },
  { file: "whoosh", at: 1355, volume: 0.22 },
  { file: "chime", at: 1574, volume: 0.2 },
];

const audioPath = (line: { file: string }) =>
  `audio/vo/${VO_FILES[line.file] ?? `${line.file}.mp3`}`;

// The music bed sits under the narration and steps back while a line speaks,
// so the words stay legible without the score disappearing.
const MUSIC_LEVEL = 0.22;
const MUSIC_DUCK = 0.6;

const spokenWindows = (lines: typeof VO_LINES): [number, number][] =>
  lines.map((line) => {
    const mix = VO_MIX[line.file];
    const length = mix ? mix.endAt - mix.startFrom : 0;
    return [line.at, line.at + length] as [number, number];
  });

const musicLevel = (frame: number, windows: [number, number][]) => {
  const base = interpolate(
    frame,
    [0, 12, DURATION - 90, DURATION - 6],
    [0, MUSIC_LEVEL, MUSIC_LEVEL, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const duck = windows.reduce((lowest, [start, end]) => {
    if (end <= start) return lowest;
    const factor = interpolate(frame, [start - 8, start, end, end + 12], [1, MUSIC_DUCK, MUSIC_DUCK, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return Math.min(lowest, factor);
  }, 1);
  return base * duck;
};

export const Promo: React.FC = () => {
  // Voice takes are supplied separately (see VOICEOVER.md). Wire up only the
  // lines that actually exist in public/audio/vo, so a missing take never
  // breaks a render — the cut just plays without it until the file lands.
  const available = new Set(getStaticFiles().map((file) => file.name.replace(/\\/g, "/")));
  const voiceover = VO_LINES.filter((line) => available.has(audioPath(line)));
  const windows = spokenWindows(voiceover);

  return (
    <AbsoluteFill style={{ backgroundColor: "#263D32" }}>
      <Fonts />
      <Hook />
      <Brand />
      <Decks />
      <Generate />
      <Play />
      <Review />
      <Privacy />
      <End />

      <Audio src={staticFile("audio/music.wav")} volume={(frame) => musicLevel(frame, windows)} />

      {voiceover.map((line) => {
        const mix = VO_MIX[line.file];
        return (
          <Sequence key={line.file} from={line.at} durationInFrames={DURATION - line.at}>
            <Audio
              src={staticFile(audioPath(line))}
              startFrom={mix?.startFrom ?? 0}
              endAt={mix?.endAt}
              volume={(mix?.volume ?? 1) * (line.volume ?? 1)}
            />
          </Sequence>
        );
      })}

      {SFX.map((sfx, index) => (
        <Sequence key={`${sfx.file}-${index}`} from={sfx.at} durationInFrames={DURATION - sfx.at}>
          <Audio src={staticFile(`audio/sfx/${sfx.file}.wav`)} volume={sfx.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

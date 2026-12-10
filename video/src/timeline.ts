export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION = 1728; // 57.6 s

export type SceneTiming = { start: number; end: number };

export const SCENES = {
  hook: { start: 0, end: 150 },
  brand: { start: 150, end: 321 },
  decks: { start: 321, end: 618 },
  generate: { start: 618, end: 894 },
  play: { start: 894, end: 1182 },
  review: { start: 1182, end: 1356 },
  privacy: { start: 1356, end: 1572 },
  end: { start: 1572, end: 1728 },
} satisfies Record<string, SceneTiming>;

// Voiceover cues, in frames at 30 fps.
// Rewritten by `python scripts/retime_vo.py` after new voice files land.
// VO-CUES-START
export const VO = {
  line1: 17,
  line2: 164,
  line3: 332,
  line4: 627,
  line5: 905,
  line5tl: 980,
  line7: 1193,
  line8: 1370,
  line9: 1572,
} as const;
// VO-CUES-END

// Scene boundary cues for the sound design.
export const CUTS = [
  SCENES.brand.start,
  SCENES.decks.start,
  SCENES.generate.start,
  SCENES.play.start,
  SCENES.review.start,
  SCENES.privacy.start,
  SCENES.end.start,
];

// A play card coloured by the deck's folder colour.
//
// The card uses exactly two colours: the folder colour itself and one readable
// ink (near-black or near-white) for text, lines and buttons. Nothing is tinted
// or mixed into a second hue, so the card a deck plays with is the colour shown
// on its folder and nothing else.

import {
  DARK_INK,
  LIGHT_INK,
  contrastRatio,
  folderInkColor,
  mixColors,
  normalizeHexColor,
  withAlpha,
} from './folderColors.js';

// Pseudo theme id: "use the folder colour" rather than a named card theme.
export const FOLDER_CARD_THEME = 'folder';

// Every custom property the play card reads. Kept as one list so the play
// screen can be reset cleanly when switching back to a named theme.
export const CARD_COLOR_PROPERTIES = [
  '--c-bg1',
  '--c-bg2',
  '--c-ink',
  '--c-muted',
  '--c-accent',
  '--c-accent-soft',
  '--c-on-accent',
  '--c-btn1',
  '--c-btn2',
  '--c-line',
  '--c-shadow',
  '--c-font',
  '--c-ornament',
  '--c-pattern',
  '--c-pattern-size',
  '--c-back1',
  '--c-back2',
  '--c-back-ink',
  '--c-back-muted',
  '--c-back-glow',
  '--c-header',
];

const MIN_TEXT_CONTRAST = 4.5;

// Start from the ink that already contrasts best with the fill, then push it
// further until body text clears 4.5:1. Mid-tone colours (rose, coral, lime)
// otherwise land just under the threshold.
function readableInk(fill) {
  const onLightFill = folderInkColor(fill) === DARK_INK;
  const target = onLightFill ? '#000000' : '#ffffff';
  let ink = onLightFill ? DARK_INK : LIGHT_INK;
  for (let step = 0; step < 8 && contrastRatio(fill, ink) < MIN_TEXT_CONTRAST; step += 1) {
    ink = mixColors(ink, target, 0.28);
  }
  return ink;
}

export function cardPaletteFromColor(base) {
  const fill = normalizeHexColor(base);
  const ink = readableInk(fill);

  return {
    // The card is the colour, flat: both gradient stops are the original fill.
    '--c-bg1': fill,
    '--c-bg2': fill,
    // One ink for text, accents, chips and buttons; its transparent variants
    // are the same ink over the same fill, not a new colour.
    '--c-ink': ink,
    '--c-muted': ink,
    '--c-accent': ink,
    '--c-accent-soft': withAlpha(ink, 0.16),
    '--c-on-accent': fill,
    '--c-btn1': ink,
    '--c-btn2': ink,
    '--c-line': withAlpha(ink, 0.28),
    '--c-shadow': 'rgba(0, 0, 0, 0.35)',
    '--c-font': 'var(--font-display)',
    '--c-ornament': '"◆"',
    '--c-pattern': 'none',
    '--c-pattern-size': 'auto',
    // The answer side inverts the same two colours: ink behind the folder
    // colour, which is always readable because the pair already clears 4.5:1.
    '--c-back1': ink,
    '--c-back2': ink,
    '--c-back-ink': fill,
    '--c-back-muted': fill,
    '--c-back-glow': withAlpha(fill, 0.22),
    '--c-header': fill,
  };
}

export function cardPaletteStyle(base) {
  return Object.entries(cardPaletteFromColor(base))
    .map(([property, value]) => `${property}: ${value}`)
    .join('; ');
}

import { describe, it, expect } from 'vitest';
import {
  CARD_COLOR_PROPERTIES,
  FOLDER_CARD_THEME,
  cardPaletteFromColor,
  cardPaletteStyle,
} from '../src/features/cardColorTheme.js';
import {
  FOLDER_COLOR_PRESETS,
  DEFAULT_FOLDER_COLOR,
  contrastRatio,
} from '../src/features/folderColors.js';

// Every colour a user can reach: the twelve presets, the default, plus a few
// custom picks (very light, very dark, saturated mid-tones).
const SAMPLE_COLORS = [
  ...FOLDER_COLOR_PRESETS.map((preset) => preset.base),
  DEFAULT_FOLDER_COLOR,
  '#ffffff',
  '#000000',
  '#123456',
  '#c75b7a',
  '#9db83f',
];

const paletteOf = (color) => cardPaletteFromColor(color);

describe('cardColorTheme', () => {
  it('paints the card with the colour itself', () => {
    expect(paletteOf('#873b4b')['--c-bg1']).toBe('#873b4b');
    expect(paletteOf('#3a7ca5')['--c-bg1']).toBe('#3a7ca5');
  });

  it('uses exactly the folder colour and one ink, with no extra shades', () => {
    const palette = paletteOf('#873b4b');
    expect(palette['--c-bg1']).toBe('#873b4b');
    expect(palette['--c-bg2']).toBe('#873b4b');
    expect(palette['--c-accent']).toBe(palette['--c-ink']);
    expect(palette['--c-btn1']).toBe(palette['--c-ink']);
    expect(palette['--c-btn2']).toBe(palette['--c-ink']);
    expect(palette['--c-back1']).toBe(palette['--c-ink']);
    expect(palette['--c-back-ink']).toBe('#873b4b');
    expect(palette['--c-on-accent']).toBe('#873b4b');
  });

  it('exposes every property the play card reads', () => {
    const palette = paletteOf('#c9846f');
    CARD_COLOR_PROPERTIES.forEach((property) => {
      expect(palette[property], property).toBeTruthy();
    });
  });

  it('keeps body text readable on both stops of the front gradient', () => {
    SAMPLE_COLORS.forEach((color) => {
      const palette = paletteOf(color);
      const ink = palette['--c-ink'];
      const front = contrastRatio(ink, palette['--c-bg1']);
      const depth = contrastRatio(ink, palette['--c-bg2']);
      expect(front, `${color} ink on bg1`).toBeGreaterThanOrEqual(4.5);
      expect(depth, `${color} ink on bg2`).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('keeps secondary text legible', () => {
    SAMPLE_COLORS.forEach((color) => {
      const palette = paletteOf(color);
      expect(
        contrastRatio(palette['--c-muted'], palette['--c-bg1']),
        `${color} muted`,
      ).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('keeps the answer side readable', () => {
    SAMPLE_COLORS.forEach((color) => {
      const palette = paletteOf(color);
      expect(
        contrastRatio(palette['--c-back-ink'], palette['--c-back1']),
        `${color} back`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(palette['--c-back-muted'], palette['--c-back1']),
        `${color} back muted`,
      ).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('keeps button labels readable on the accent', () => {
    SAMPLE_COLORS.forEach((color) => {
      const palette = paletteOf(color);
      expect(
        contrastRatio(palette['--c-on-accent'], palette['--c-accent']),
        `${color} on accent`,
      ).toBeGreaterThanOrEqual(3);
    });
  });

  it('is deterministic and independent of appearance', () => {
    expect(paletteOf('#6b4fa0')).toEqual(paletteOf('#6B4FA0'));
  });

  it('produces inline style text', () => {
    const style = cardPaletteStyle('#2f6f6b');
    expect(style).toContain('--c-bg1: #2f6f6b');
    expect(style).toContain('--c-ink:');
  });

  it('falls back safely for an invalid colour', () => {
    const palette = paletteOf('not-a-colour');
    expect(palette['--c-bg1']).toBe(DEFAULT_FOLDER_COLOR);
  });

  it('reserves a pseudo theme id that is not a named theme', () => {
    expect(FOLDER_CARD_THEME).toBe('folder');
  });
});

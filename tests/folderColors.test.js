import { describe, it, expect } from 'vitest';
import {
  DEFAULT_FOLDER_COLOR,
  FOLDER_COLOR_PRESETS,
  contrastRatio,
  defaultFolderColor,
  folderCssProperties,
  folderInkColor,
  folderPalette,
  normalizeHexColor,
  resolveFolderColor,
} from '../src/features/folderColors.js';

const REQUIRED = [
  'Coral',
  'Teal',
  'Purple',
  'Lime',
  'Sage',
  'Blue',
  'Rose',
  'Orange',
  'Cream',
  'Forest',
  'Lavender',
  'Maroon',
];

describe('folder colours', () => {
  it('offers the required curated palette', () => {
    expect(FOLDER_COLOR_PRESETS.map((preset) => preset.name)).toEqual(REQUIRED);
  });

  it('keeps the official maroon variants', () => {
    const maroon = FOLDER_COLOR_PRESETS.find((preset) => preset.id === 'maroon');
    expect(maroon.base).toBe('#873b4b');
    expect(maroon.light).toBe('#873b4b');
    expect(maroon.dark).toBe('#a84f62');
    expect(resolveFolderColor('#873b4b', 'light')).toBe('#873b4b');
    expect(resolveFolderColor('#873b4b', 'dark')).toBe('#a84f62');
  });

  it('derives readable ink and muted text for every preset in both themes', () => {
    FOLDER_COLOR_PRESETS.forEach((preset) => {
      ['light', 'dark'].forEach((appearance) => {
        const palette = folderPalette(preset.base, appearance);
        expect(contrastRatio(palette.fill, palette.ink)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(palette.fill, palette.muted)).toBeGreaterThanOrEqual(4.5);
      });
    });
  });

  it('picks dark ink on cream and light ink on forest', () => {
    expect(folderInkColor('#dccbaa')).toBe('#1d1a16');
    expect(folderInkColor('#2f5d46')).toBe('#fff9ee');
  });

  it('exposes CSS variables that the folder surface consumes', () => {
    const properties = folderCssProperties('#873b4b', 'dark');
    expect(properties['--folder-fill']).toBe('#a84f62');
    expect(properties['--folder-ink']).toBe('#fff9ee');
    expect(properties['--folder-tab-fill']).toMatch(/^#[0-9a-f]{6}$/);
    expect(properties['--folder-line']).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('normalises bad values instead of throwing', () => {
    expect(normalizeHexColor('nope')).toBe(DEFAULT_FOLDER_COLOR);
    expect(normalizeHexColor('#ABCDEF')).toBe('#abcdef');
  });

  it('has sensible defaults for built-in and synthetic folders', () => {
    expect(defaultFolderColor('favorites')).toBe('#c9846f');
    expect(defaultFolderColor('handmade')).toBe('#2f6f6b');
    expect(defaultFolderColor('collections')).toBe('#3a7ca5');
    expect(defaultFolderColor('custom_1', { color: '#123456' })).toBe('#123456');
  });
});

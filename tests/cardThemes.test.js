import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearDeckTheme,
  getDeckTheme,
  saveDeckTheme,
  isValidTheme,
  themeForGenerator,
  DEFAULT_THEME,
} from '../src/features/cardThemes.js';
import { FOLDER_CARD_THEME } from '../src/features/cardColorTheme.js';

describe('cardThemes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('uses the folder colour when nothing has been picked', () => {
    expect(getDeckTheme(null)).toBe(FOLDER_CARD_THEME);
    expect(getDeckTheme({})).toBe(FOLDER_CARD_THEME);
  });

  it('follows the folder colour for every deck kind', () => {
    // Recorded themes and colours no longer decide the card, so a recoloured
    // deck and its card cannot disagree.
    expect(getDeckTheme({ id: 'custom_x', isDefault: false, color: '#3a7ca5' })).toBe(FOLDER_CARD_THEME);
    expect(getDeckTheme({ id: 'custom_x', theme: 'friendly', color: '#c9846f' })).toBe(FOLDER_CARD_THEME);
    expect(getDeckTheme({ id: 'getting-to-know', isDefault: true, color: '#3a7ca5' })).toBe(FOLDER_CARD_THEME);
    expect(getDeckTheme({
      id: 'custom_generated',
      generated: true,
      theme: 'deep',
      color: '#3d2f5c',
    })).toBe(FOLDER_CARD_THEME);
  });

  it('a theme picked from the picker still overrides the colour', () => {
    saveDeckTheme('d1', 'berry');
    expect(getDeckTheme({ id: 'd1', theme: 'friendly', color: '#c9846f' })).toBe('berry');
  });

  it('clearing the picked theme goes back to the folder colour', () => {
    saveDeckTheme('d3', 'ocean');
    expect(getDeckTheme({ id: 'd3' })).toBe('ocean');
    expect(clearDeckTheme('d3')).toBe(true);
    expect(getDeckTheme({ id: 'd3' })).toBe(FOLDER_CARD_THEME);
  });

  it('clearing a theme that was never set is a no-op success', () => {
    expect(clearDeckTheme('never-set')).toBe(true);
    expect(getDeckTheme({ id: 'never-set' })).toBe(FOLDER_CARD_THEME);
  });

  it('the folder pseudo theme is not a named theme', () => {
    expect(isValidTheme(FOLDER_CARD_THEME)).toBe(false);
  });

  it('maps generator themes to matching card themes', () => {
    expect(themeForGenerator('deep')).toBe('deep');
    expect(themeForGenerator('relationship')).toBe('romantic');
    expect(themeForGenerator('fun-games')).toBe('funny');
    expect(themeForGenerator('friends')).toBe('pastel');
    expect(themeForGenerator('unknown-theme', 'ocean')).toBe('ocean');
    expect(themeForGenerator('unknown-theme')).toBe(DEFAULT_THEME);
  });

  it('saveDeckTheme reports success/failure', () => {
    expect(saveDeckTheme('d2', 'ocean')).toBe(true);
    expect(saveDeckTheme('d2', 'nope')).toBe(false);
    expect(saveDeckTheme('', 'ocean')).toBe(false);
  });
});

// Card visual themes for AnoNga.
// Visual identity is separate from question content and session order.

import { FOLDER_CARD_THEME } from './cardColorTheme.js';

export const THEME_LIST = [
  {
    id: 'romantic',
    label: 'Romantic',
    swatch: 'linear-gradient(135deg, #fffaf7 0%, #f3c9c5 55%, #c97777 100%)',
  },
  {
    id: 'funny',
    label: 'Funny',
    swatch: 'linear-gradient(135deg, #fff9de 0%, #ffd18a 55%, #ef8a3c 100%)',
  },
  {
    id: 'deep',
    label: 'Deep talk',
    swatch: 'linear-gradient(135deg, #2b3540 0%, #1b232b 60%, #c9a86a 100%)',
  },
  {
    id: 'friendly',
    label: 'Friendly',
    swatch: 'linear-gradient(135deg, #f2fbf8 0%, #bfe3d9 55%, #2f7d6d 100%)',
  },
  {
    id: 'minimal',
    label: 'Minimal',
    swatch: 'linear-gradient(135deg, #fdfbf6 0%, #e6dcc8 60%, #8b6f47 100%)',
  },
  {
    id: 'pastel',
    label: 'Pastel',
    swatch: 'linear-gradient(135deg, #fdf4fa 0%, #d9cdf4 55%, #a78bda 100%)',
  },
  {
    id: 'dark',
    label: 'Dark & elegant',
    swatch: 'linear-gradient(135deg, #23252e 0%, #15161c 60%, #d4a574 100%)',
  },
  // --- Six complementary themes ---
  {
    id: 'ocean',
    label: 'Praisel',
    swatch: 'linear-gradient(135deg, #f0f7fa 0%, #b8dce8 55%, #3a7ca5 100%)',
  },
  {
    id: 'sage',
    label: 'Sage',
    swatch: 'linear-gradient(135deg, #f5f8f2 0%, #c8dcc0 55%, #5a7a5c 100%)',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    swatch: 'linear-gradient(135deg, #fdf3ee 0%, #f2c4a8 55%, #c75b3e 100%)',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    swatch: 'linear-gradient(135deg, #f7f3fb 0%, #d9cdf4 55%, #8b6fa8 100%)',
  },
  {
    id: 'berry',
    label: 'Berry',
    swatch: 'linear-gradient(135deg, #faf2f5 0%, #e8c4d4 55%, #9b4d6e 100%)',
  },
  {
    id: 'citrus',
    label: 'Citrus',
    swatch: 'linear-gradient(135deg, #fdf8ee 0%, #f0dca0 55%, #b8860b 100%)',
  },
  // --- Four maroon-inspired themes ---
  {
    id: 'classic-maroon',
    label: 'Classic Maroon',
    swatch: 'linear-gradient(135deg, #faf2f0 0%, #d9b8b0 55%, #7b2d3f 100%)',
  },
  {
    id: 'wine-burgundy',
    label: 'Wine Burgundy',
    swatch: 'linear-gradient(135deg, #f8f0f2 0%, #d4a8b4 55%, #6b1f3a 100%)',
  },
  {
    id: 'dusty-rosewood',
    label: 'Dusty Rosewood',
    swatch: 'linear-gradient(135deg, #f7f1f0 0%, #d4b8b0 55%, #8b4a52 100%)',
  },
  {
    id: 'dark-cherry',
    label: 'Dark Cherry',
    swatch: 'linear-gradient(135deg, #2a1a1e 0%, #1a0f12 60%, #c75b6e 100%)',
  },
];

export const DEFAULT_THEME = 'friendly';

// Question-pool themes and card themes are separate lists. A generated deck
// used to fall back to its category theme, so "Deep talk" played with the
// "Dark & elegant" card that its old colour happened to map to. Map each
// generator theme to the card theme that actually matches it.
const GENERATOR_THEMES = {
  deep: 'deep',
  dislikes: 'sunset',
  'getting-to-know': 'friendly',
  relationship: 'romantic',
  friends: 'pastel',
  'faith-life': 'sage',
  'fun-games': 'funny',
  family: 'citrus',
  'work-money': 'minimal',
};

export function themeForGenerator(themeId, fallback = DEFAULT_THEME) {
  return GENERATOR_THEMES[themeId] || fallback;
}

const COLLECTION_THEMES = {
  solo: 'friendly',
  together: 'romantic',
  friends: 'pastel',
};

const STORAGE_KEY = 'anonga_deck_themes';

export function isValidTheme(themeId) {
  return THEME_LIST.some((theme) => theme.id === themeId);
}

export function themeForCollection(collection) {
  return COLLECTION_THEMES[collection] || DEFAULT_THEME;
}

function readThemeMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getStoredDeckTheme(deckId) {
  if (!deckId) return null;
  return readThemeMap()[deckId] || null;
}

export function saveDeckTheme(deckId, themeId) {
  if (!deckId || !isValidTheme(themeId)) return false;
  const map = readThemeMap();
  map[deckId] = themeId;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch (error) {
    console.warn('Could not save deck theme:', error);
    return false;
  }
}

// Drop the explicit choice so the deck goes back to its folder colour.
export function clearDeckTheme(deckId) {
  if (!deckId) return false;
  const map = readThemeMap();
  if (!Object.prototype.hasOwnProperty.call(map, deckId)) return true;
  delete map[deckId];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch (error) {
    console.warn('Could not clear deck theme:', error);
    return false;
  }
}

export function getDeckTheme(deck) {
  if (!deck) return FOLDER_CARD_THEME;

  // A theme the user picked from the picker is the only thing that overrides
  // the folder colour. Everything else follows the colour, so the card a deck
  // plays with is the colour shown on its folder.
  const stored = getStoredDeckTheme(deck.id);
  if (stored && isValidTheme(stored)) return stored;

  return FOLDER_CARD_THEME;
}

export function getTheme(themeId) {
  return THEME_LIST.find((theme) => theme.id === themeId) || THEME_LIST.find((theme) => theme.id === DEFAULT_THEME);
}

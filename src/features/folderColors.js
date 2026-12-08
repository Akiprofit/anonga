// Folder colours for the whole library.
//
// A folder stores ONE base colour. The visible fill is derived from that base
// for the current appearance, so switching themes never rewrites the user's
// choice. Text and icon colours are picked from the rendered fill, not from a
// fixed light/dark pair, so bright and dark folders both stay readable.

export const DEFAULT_FOLDER_COLOR = '#c9846f';

export const FOLDER_COLOR_PRESETS = [
  { id: 'coral', name: 'Coral', base: '#c9846f', light: '#c9846f', dark: '#e0997f' },
  { id: 'teal', name: 'Teal', base: '#2f6f6b', light: '#2f6f6b', dark: '#4e9a94' },
  { id: 'purple', name: 'Purple', base: '#6b4fa0', light: '#6b4fa0', dark: '#967dcd' },
  { id: 'lime', name: 'Lime', base: '#9db83f', light: '#9db83f', dark: '#bbd65c' },
  { id: 'sage', name: 'Sage', base: '#6f8d6a', light: '#7a9a76', dark: '#92ae8c' },
  { id: 'blue', name: 'Blue', base: '#3a7ca5', light: '#34709a', dark: '#5fa3cc' },
  { id: 'rose', name: 'Rose', base: '#c75b7a', light: '#d16c89', dark: '#e0839d' },
  { id: 'orange', name: 'Orange', base: '#d07a3a', light: '#d07a3a', dark: '#ea9a5d' },
  { id: 'cream', name: 'Cream', base: '#dccbaa', light: '#dccbaa', dark: '#cdbb95' },
  { id: 'forest', name: 'Forest', base: '#2f5d46', light: '#2f5d46', dark: '#487860' },
  { id: 'lavender', name: 'Lavender', base: '#8b7fbf', light: '#8b7fbf', dark: '#aea4da' },
  { id: 'maroon', name: 'Maroon', base: '#873b4b', light: '#873b4b', dark: '#a84f62' },
];

export const DARK_INK = '#1d1a16';
export const LIGHT_INK = '#fff9ee';
const FALLBACK_ID_COLORS = {
  favorites: '#c9846f',
  handmade: '#2f6f6b',
  collections: '#3a7ca5',
};
const COLLECTION_COLORS = {
  solo: '#c9846f',
  together: '#6b4fa0',
  friends: '#6f8d6a',
  imported: '#3a7ca5',
};

export function normalizeHexColor(value, fallback = DEFAULT_FOLDER_COLOR) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : fallback;
}

export function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

export function findPreset(value) {
  if (!isHexColor(value)) return null;
  const normalized = value.toLowerCase();
  return FOLDER_COLOR_PRESETS.find((preset) => (
    preset.base.toLowerCase() === normalized
    || preset.light.toLowerCase() === normalized
    || preset.dark.toLowerCase() === normalized
  )) || null;
}

export function defaultFolderColor(id, deck = null) {
  if (FALLBACK_ID_COLORS[id]) return FALLBACK_ID_COLORS[id];
  if (deck && isHexColor(deck.color)) return deck.color.toLowerCase();
  if (deck && COLLECTION_COLORS[deck.collection]) return COLLECTION_COLORS[deck.collection];
  if (deck && deck.isImported) return COLLECTION_COLORS.imported;
  return DEFAULT_FOLDER_COLOR;
}

export function resolveFolderColor(base, appearance = 'light') {
  const normalized = normalizeHexColor(base);
  const preset = findPreset(normalized);
  if (preset) return appearance === 'dark' ? preset.dark : preset.light;
  return appearance === 'dark' ? mixColors(normalized, '#ffffff', 0.16) : normalized;
}

export function folderInkColor(fill) {
  const safe = normalizeHexColor(fill);
  return contrastRatio(safe, DARK_INK) >= contrastRatio(safe, LIGHT_INK) ? DARK_INK : LIGHT_INK;
}

export function folderPalette(base, appearance = 'light') {
  const fill = resolveFolderColor(base, appearance);
  const ink = folderInkColor(fill);

  return {
    base: normalizeHexColor(base),
    fill,
    tab: mixColors(fill, ink, 0.08),
    ink,
    // Labels and counts use a solid ink blend (not an alpha) so small type keeps
    // a real contrast ratio instead of fading into the fill.
    muted: mixColors(fill, ink, 0.95),
    line: mixColors(fill, ink, 0.2),
    chip: withAlpha(ink, 0.14),
    iconBg: withAlpha(ink, 0.12),
    isDarkFill: ink === LIGHT_INK,
  };
}

export function folderCssProperties(base, appearance = 'light') {
  const palette = folderPalette(base, appearance);
  return {
    '--folder-fill': palette.fill,
    '--folder-tab-fill': palette.tab,
    '--folder-ink': palette.ink,
    '--folder-muted': palette.muted,
    '--folder-line': palette.line,
    '--folder-chip': palette.chip,
    '--folder-icon-bg': palette.iconBg,
  };
}

export function folderStyleVars(base, appearance = 'light') {
  return Object.entries(folderCssProperties(base, appearance))
    .map(([key, value]) => `${key}: ${value}`)
    .join('; ');
}

export function relativeLuminance(value) {
  const { r, g, b } = parseHex(normalizeHexColor(value));
  const channel = (part) => {
    const srgb = part / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a, b) {
  const light = Math.max(relativeLuminance(a), relativeLuminance(b));
  const dark = Math.min(relativeLuminance(a), relativeLuminance(b));
  return (light + 0.05) / (dark + 0.05);
}

function parseHex(value) {
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
}

function toHex({ r, g, b }) {
  const part = (value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

export function mixColors(from, to, amount) {
  const a = parseHex(normalizeHexColor(from));
  const b = parseHex(normalizeHexColor(to));
  const t = Math.max(0, Math.min(1, amount));
  return toHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

export function withAlpha(value, alpha) {
  const { r, g, b } = parseHex(normalizeHexColor(value));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

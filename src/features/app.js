import { App as CapacitorApp } from '@capacitor/app';
import { registerPlugin } from '@capacitor/core';
import { initStorage, getLanguage, setLanguage, getFavorites, addFavorite, removeFavorite } from './storage.js';
import { defaultQuestions } from '../data/questions.js';
import {
  THEME_LIST,
  clearDeckTheme,
  getDeckTheme,
  getTheme,
  saveDeckTheme,
  themeForCollection,
  isValidTheme,
} from './cardThemes.js';
import {
  CARD_COLOR_PROPERTIES,
  FOLDER_CARD_THEME,
  cardPaletteFromColor,
} from './cardColorTheme.js';
import {
  buildBackup,
  parseBackup,
  backupFilename,
  questionsToCsv,
  csvFilename,
} from './dataTransfer.js';
import { initDeckGenerator, openDeckGenerator } from './deckGenerator.js';
import { initBottomNav, setBottomNavActive } from './bottomNav.js';
import { orderHomeDecks } from './homeDecks.js';
import { markAppReady } from './bootSplash.js';
import { initUpdateNotice } from './updateChecker.js';
import {
  DEFAULT_FOLDER_COLOR,
  FOLDER_COLOR_PRESETS,
  defaultFolderColor,
  findPreset,
  folderCssProperties,
  folderStyleVars,
  isHexColor as isFolderHexColor,
  normalizeHexColor,
} from './folderColors.js';

// Lucide icon SVG data
const iconSvgs = {
  'home': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  'book': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  'folder': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  'heart': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  'pencil': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  'plus': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  'download': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  'upload': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  'search': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  'info': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  'more-horizontal': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  'arrow-left': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
  'arrow-right': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
  'chevron-up': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
  'chevron-down': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
  'shuffle': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
  'settings': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  'palette': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>',
  'sparkles': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/><path d="M5 3l.7 1.6L7.3 5.3 5.7 6 5 7.6 4.3 6 2.7 5.3 4.3 4.6z"/></svg>',
  'trash': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>',
  'x': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  'github': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.41-5.25 5.69.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5z"/></svg>',
  'code': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  'external-link': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
};

function renderIcon(iconName, size = 24, isFilled = false) {
  const svgString = iconSvgs[iconName];
  if (!svgString) return null;

  const parser = new DOMParser();
  const svg = parser.parseFromString(svgString, 'image/svg+xml').firstChild;
  svg.classList.add('icon');
  svg.setAttribute('data-icon', iconName);
  if (isFilled && iconName === 'heart') {
    svg.setAttribute('fill', 'currentColor');
  }
  return svg;
}

function renderAllIcons() {
  document.querySelectorAll('.icon-wrapper').forEach(wrapper => {
    if (wrapper.children.length === 0) {
      const iconName = wrapper.dataset.icon;
      const isFilled = wrapper.dataset.filled === 'true';
      const svg = renderIcon(iconName, 24, isFilled);
      if (svg) wrapper.appendChild(svg);
    }
  });
}

let currentLanguage = 'en';
let currentDeck = null;
let allDecks = [];
let currentDeckQuestions = [];
let currentCollection = 'all';
let currentTab = 'home';
let currentDestination = 'home';
let playOrigin = 'home';
// Where an edit opened from the Decks detail page should return to.
let editReturnDestination = 'decks';
// Keep each destination's scroll position so switching pages never loses place.
const pageScrollPositions = new Map();
let selectedDeckColor = '#c9846f';
let window_importedQuestions = [];
// Which step opened the color picker, so Back returns to the right place.
let colorStepOrigin = 'csvImportStep';
let isCreatingCollection = false;

// Play session
let sessionOrder = [];
let sessionPosition = 0;
let isFlipped = false;
let isAnimating = false;
let isShuffling = false;
let isComplete = false;

// Pointer / swipe gesture tracking
let activePointerId = null;
let pointerStartX = 0;
let pointerStartY = 0;
let dragOffset = 0;
let dragOffsetY = 0;
let isDragging = false;

// ---- Motion state -----------------------------------------------------------
// Small, explicit pieces of state so transitions can be cancelled cleanly and
// double taps never stack two animations on top of each other.
let creationStepTimer = null;
let deckExpandOrigin = null;
// The running folder-expand transition, if any, so Back can abandon it.
let activeDeckExpand = null;
// Incremented whenever a deck session starts or ends, so a pending expand can
// tell whether it still belongs to the screen the user is looking at.
let deckSessionSerial = 0;
let lastCounterLabel = null;
let highlightDeckId = null;
let highlightDeckKind = '';
let appearanceSwitchTimer = null;
let appearanceSwitched = false;
let navThemeSwitchTimer = null;
let homeSettledTimer = null;
let decksSettledTimer = null;
let homeEntrancePlayed = false;
let decksEntrancePlayed = false;

const CREATION_STEP_ORDER = [
  'creationChoiceStep',
  'manualAddStep',
  'csvImportStep',
  'deckDetailsStep',
  'colorSelectStep',
];
const CREATION_STEP_MS = 280;

// Capacitor App plugin (native Android/iOS back button). Loaded lazily so the
// web build keeps working even if the plugin is unavailable.
let nativeAppPlugin = null;
try {
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
    nativeAppPlugin = CapacitorApp;
  }
} catch (error) {
  console.warn('Capacitor App plugin unavailable:', error);
}

// Temporary storage for deck details (filled before color selection)
let pendingDeckDetails = null;
let editingDeckId = null;
let infoDeckId = null;
let editingQuestionId = null;
let folderColorTargetId = null;
let folderColorDraft = DEFAULT_FOLDER_COLOR;
let folderActionTargetId = null;

const DEFAULT_DECK_COLOR = '#c9846f';
const CUSTOM_DECKS_KEY = 'anonga_custom_decks';
const IMPORTED_DECKS_KEY = 'anonga_imported_decks';
const HANDMADE_KEY = 'anonga_handmade_questions';
const DECK_OVERRIDES_KEY = 'anonga_deck_questions';
const DECK_THEMES_KEY = 'anonga_deck_themes';
const FOLDER_COLORS_KEY = 'anonga_folder_colors';
const LANGUAGE_KEY = 'anonga_language';
const FAVORITES_KEY = 'anonga_favorites';
const LEGACY_CUSTOM_QUESTIONS_KEY = 'anonga_custom_questions';
const SESSION_PROGRESS_KEY = 'anonga_session_progress';
const APPEARANCE_KEY = 'anonga_appearance';
const SHUFFLE_ON_OPEN_KEY = 'anonga_shuffle_on_open';
const RESUME_ON_OPEN_KEY = 'anonga_resume_on_open';
const GLASS_NAV_KEY = 'anonga_glass_nav';
const ICON_ONLY_NAV_KEY = 'anonga_icon_only_nav';
const LAST_DECK_KEY = 'anonga_last_deck';
const APP_VERSION = '1.21.23';
const AUTO_BACKUP_PATH = 'AnoNga/anonga-autosave.json';
const AUTO_RESTORE_MARKER = 'anonga_autorestore_checked';

// Auto-backup state. The backup lives in shared Documents so it survives an
// uninstall, and is restored automatically on a fresh install.
let autoBackupTimer = null;
let autoBackupInFlight = false;
let autoBackupSuppressed = false;
let autoRestoreNotice = null;
let autoRestorePendingAccess = false;
let autoBackupBlockedByAccess = false;
let storageAccessPrompted = false;

const StorageAccess = registerPlugin('StorageAccess');

/* ============================================================================
   Shared helpers
   ============================================================================ */

// Escape anything that came from the user before interpolating it into HTML.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function isValidHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function safeColor(value, fallback = DEFAULT_DECK_COLOR) {
  return isValidHexColor(value) ? value : fallback;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (error) {
    console.error(`Could not read ${key}:`, error);
    return fallback;
  }
}

function readJsonArray(key) {
  const value = readJson(key, []);
  return Array.isArray(value) ? value : [];
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    scheduleAutoBackup();
    return true;
  } catch (error) {
    console.error(`Could not save ${key}:`, error);
    return false;
  }
}

function notifySaveFailure() {
  showAlertModal({
    title: 'Could Not Save',
    message: 'AnoNga could not write to device storage. Your change was not saved. Free some space and try again.',
    type: 'error',
  });
}

function customDecksFrom(list) {
  return list.filter((deck) => deck && !deck.isDefault && !deck.isHandmade && String(deck.id).startsWith('custom_'));
}

// Persist an edit to whichever store owns the deck. Legacy imported decks live
// under a different key; writing only the custom list made their edits look
// saved until the next launch.
function persistDeckEdit(deck) {
  if (!deck) return false;
  const id = String(deck.id || '');

  if (deck.isImported || id.startsWith('imported_')) {
    const list = readJsonArray(IMPORTED_DECKS_KEY).map((item) =>
      item && item.id === deck.id
        ? {
            ...item,
            name: deck.name,
            description: deck.description,
            collection: deck.collection,
            color: deck.color,
          }
        : item
    );
    return writeJson(IMPORTED_DECKS_KEY, list);
  }

  return writeJson(CUSTOM_DECKS_KEY, customDecksFrom(allDecks));
}

function saveCustomDecks(list = allDecks) {
  return writeJson(CUSTOM_DECKS_KEY, customDecksFrom(list));
}

function saveDeckQuestionOverrides() {
  const overrides = {};
  allDecks.forEach((deck) => {
    if (deck && deck.hasQuestionOverrides && Array.isArray(deck.questions)) {
      overrides[deck.id] = deck.questions;
    }
  });
  return writeJson(DECK_OVERRIDES_KEY, overrides);
}

// Persist questions for any deck type. Returns false when storage fails.
function saveDeckQuestions(deck) {
  if (!deck || !Array.isArray(deck.questions)) return false;
  if (deck.isHandmade || deck.id === 'handmade') {
    return writeJson(HANDMADE_KEY, deck.questions);
  }
  if (String(deck.id).startsWith('custom_')) {
    return saveCustomDecks();
  }
  deck.hasQuestionOverrides = true;
  return saveDeckQuestionOverrides();
}

// One case-insensitive rule for both the manual and CSV creation paths.
function findDeckByName(name, excludeId = null) {
  const normalized = String(name || '').trim().toLowerCase();
  if (!normalized) return null;
  return allDecks.find((deck) => (
    deck
    && deck.id !== excludeId
    && String(deck.name || '').trim().toLowerCase() === normalized
  )) || null;
}

// Resume progress is intentionally not part of the backup: it is device state,
// not user content. It is still cleared by Reset App Data.
function readSessionProgressMap() {
  const map = readJson(SESSION_PROGRESS_KEY, {});
  return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
}

function writeSessionProgressMap(map) {
  try {
    localStorage.setItem(SESSION_PROGRESS_KEY, JSON.stringify(map));
  } catch (error) {
    console.warn('Could not save session progress:', error);
  }
}

function saveSessionProgress() {
  // A mixed deck is a one-off view over other decks, so it must not create a
  // resumable session of its own.
  if (currentDeck && currentDeck.isMix) return;
  if (!currentDeck || !currentDeck.id || !currentDeckQuestions.length) return;
  const question = getCurrentQuestion();
  const map = readSessionProgressMap();
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  Object.keys(map).forEach((key) => {
    if (!map[key] || !Number.isFinite(map[key].updatedAt) || map[key].updatedAt < cutoff) {
      delete map[key];
    }
  });
  // Store the card's place in the deck itself (not in the shuffled order), so a
  // later shuffle or an edited deck can still find the same card. The question
  // id is the primary key; the index is the fallback when cards were replaced.
  const sourceIndex = sessionOrder[sessionPosition];
  map[currentDeck.id] = {
    questionId: question && question.id ? question.id : '',
    position: Number.isInteger(sourceIndex) ? sourceIndex : 0,
    order: sessionPosition,
    total: currentDeckQuestions.length,
    updatedAt: Date.now(),
  };
  writeSessionProgressMap(map);
}

// Where a deck should reopen: the saved question id wins because it survives
// shuffling, editing and reordering; the saved index is the fallback. Anything
// invalid settles on a card that still exists.
function resolveResumeOrderIndex(saved, questions, order) {
  if (!saved || !Array.isArray(questions) || !questions.length) return 0;
  const orderIndexOf = (sourceIndex) => {
    const at = order.indexOf(sourceIndex);
    return at >= 0 ? at : -1;
  };

  if (saved.questionId) {
    const sourceIndex = questions.findIndex((question) => question && question.id === saved.questionId);
    if (sourceIndex >= 0) {
      const at = orderIndexOf(sourceIndex);
      if (at >= 0) return at;
    }
  }

  const savedPosition = Number(saved.position);
  if (Number.isInteger(savedPosition) && savedPosition >= 0) {
    const at = orderIndexOf(savedPosition);
    if (at >= 0) return at;
    // The deck shrank or was reordered: settle on the nearest card that exists.
    const clampedAt = orderIndexOf(Math.min(savedPosition, questions.length - 1));
    if (clampedAt >= 0) return clampedAt;
  }

  const savedOrder = Number(saved.order);
  if (Number.isInteger(savedOrder) && savedOrder >= 0 && savedOrder < order.length) return savedOrder;

  return 0;
}

function clearSessionProgress(deckId) {
  if (!deckId) return;
  const map = readSessionProgressMap();
  if (!Object.prototype.hasOwnProperty.call(map, deckId)) return;
  delete map[deckId];
  writeSessionProgressMap(map);
}

// Toggling "Resume where you stopped" is a clean slate: every deck starts at
// its first card again instead of resuming a bookmark the user no longer wants.
function clearAllSessionProgress() {
  try {
    localStorage.removeItem(SESSION_PROGRESS_KEY);
  } catch (error) {
    console.warn('Could not clear session progress:', error);
  }
}

// Re-sync the live play session after questions are added, edited or removed.
// Rebuilds sessionOrder so new cards are reachable and removed cards do not
// leave stale indexes behind, then keeps the user on the same card when it
// still exists.
function refreshCurrentDeckSession(deck) {
  if (!deck || !currentDeck || currentDeck.id !== deck.id) return;

  const previousQuestions = currentDeckQuestions;
  const currentQuestion = previousQuestions[sessionOrder[sessionPosition]];
  const currentId = currentQuestion && currentQuestion.id ? currentQuestion.id : '';

  currentDeckQuestions = Array.isArray(deck.questions) ? deck.questions : [];

  const indexById = new Map();
  currentDeckQuestions.forEach((question, index) => {
    if (question && question.id) indexById.set(question.id, index);
  });

  const rebuiltOrder = [];
  const usedIndexes = new Set();
  sessionOrder.forEach((oldIndex) => {
    const question = previousQuestions[oldIndex];
    const newIndex = question && question.id ? indexById.get(question.id) : undefined;
    if (newIndex !== undefined && !usedIndexes.has(newIndex)) {
      rebuiltOrder.push(newIndex);
      usedIndexes.add(newIndex);
    }
  });
  currentDeckQuestions.forEach((_, index) => {
    if (!usedIndexes.has(index)) rebuiltOrder.push(index);
  });
  sessionOrder = rebuiltOrder;

  const targetIndex = currentId
    ? currentDeckQuestions.findIndex((question) => question && question.id === currentId)
    : -1;
  const targetPosition = targetIndex >= 0 ? sessionOrder.indexOf(targetIndex) : -1;
  if (targetPosition >= 0) {
    sessionPosition = targetPosition;
  } else if (sessionPosition >= currentDeckQuestions.length) {
    sessionPosition = Math.max(0, currentDeckQuestions.length - 1);
  }

  const playScreen = document.getElementById('playScreen');
  if (playScreen && playScreen.classList.contains('active')) {
    renderCardContent();
    updateDeckProgress();
    updateStack();
    updatePlayControls();
  }
}

function refreshDeckCounts() {
  allDecks.forEach((deck) => {
    if (deck && Array.isArray(deck.questions)) deck.count = deck.questions.length;
  });
}

function questionCountLabel(count) {
  const value = Number.isFinite(count) ? count : 0;
  return `${value} ${value === 1 ? 'question' : 'questions'}`;
}

function resetCategoryGroup(groupId, hiddenId) {
  const group = document.getElementById(groupId);
  const hidden = document.getElementById(hiddenId);
  if (hidden) hidden.value = '';
  if (!group) return;
  group.querySelectorAll('.category-pill').forEach((pill) => {
    pill.classList.remove('selected');
    pill.setAttribute('aria-pressed', 'false');
  });
}

// Category pills are static markup, so bind them exactly once at startup.
function setupCategoryPills(groupId, hiddenId) {
  const group = document.getElementById(groupId);
  const hidden = document.getElementById(hiddenId);
  if (!group || !hidden) return;

  group.querySelectorAll('.category-pill').forEach((pill) => {
    pill.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const value = pill.dataset.value;
      hidden.value = value;
      group.querySelectorAll('.category-pill').forEach((other) => {
        const isSelected = other.dataset.value === value;
        other.classList.toggle('selected', isSelected);
        other.setAttribute('aria-pressed', String(isSelected));
      });
    });
  });
}

function finishCreationStepTransition() {
  if (creationStepTimer !== null) {
    window.clearTimeout(creationStepTimer);
    creationStepTimer = null;
  }
  document.querySelectorAll('#createDeckModal .creation-step').forEach((step) => {
    if (step.classList.contains('is-step-leaving')) step.classList.remove('active');
    step.classList.remove('is-step-entering', 'is-step-leaving', 'is-step-forward', 'is-step-backward');
    step.style.removeProperty('top');
    step.style.removeProperty('left');
    step.style.removeProperty('right');
    step.style.removeProperty('bottom');
    step.style.removeProperty('width');
  });
}

function showCreationStep(stepId) {
  const steps = Array.from(document.querySelectorAll('#createDeckModal .creation-step'));
  const next = steps.find((step) => step.id === stepId);
  if (!next) return;

  // A second tap during a slide replaces the running slide instead of
  // queueing another one. The newest step always wins.
  const wasAnimating = creationStepTimer !== null;
  if (wasAnimating) finishCreationStepTransition();

  const page = document.getElementById('createDeckModal');
  const current = steps.find(
    (step) => step.classList.contains('active') && step !== next && !step.classList.contains('is-step-leaving'),
  ) || null;

  page?.classList.toggle('is-color-step', stepId === 'colorSelectStep');

  if (!current || prefersReducedMotion()) {
    steps.forEach((step) => {
      step.classList.remove('is-step-entering', 'is-step-leaving', 'is-step-forward', 'is-step-backward');
      step.style.removeProperty('top');
      step.style.removeProperty('left');
      step.style.removeProperty('right');
      step.style.removeProperty('bottom');
      step.style.removeProperty('width');
      step.classList.toggle('active', step === next);
    });
    if (page && page.classList.contains('active')) page.scrollTop = 0;
    return;
  }

  const fromIndex = CREATION_STEP_ORDER.indexOf(current.id);
  const toIndex = CREATION_STEP_ORDER.indexOf(stepId);
  const forward = fromIndex < 0 || toIndex < 0 ? true : toIndex >= fromIndex;

  // Outgoing step keeps its place for the length of the slide so the two
  // panes cross without the page collapsing to one height mid-motion. Its
  // flow position is captured first: removing it from flow would otherwise
  // snap it to the top of the page, above the heading.
  const originTop = current.offsetTop;
  const originLeft = current.offsetLeft;
  const originWidth = current.offsetWidth;
  current.classList.add('is-step-leaving', forward ? 'is-step-forward' : 'is-step-backward');
  current.style.top = `${originTop}px`;
  current.style.left = `${originLeft}px`;
  current.style.right = 'auto';
  current.style.bottom = 'auto';
  current.style.width = `${originWidth}px`;
  next.classList.remove('is-step-leaving', 'is-step-backward', 'is-step-forward');
  next.classList.add('active', 'is-step-entering', forward ? 'is-step-forward' : 'is-step-backward');

  if (page && page.classList.contains('active')) page.scrollTop = 0;

  creationStepTimer = window.setTimeout(() => {
    creationStepTimer = null;
    finishCreationStepTransition();
    steps.forEach((step) => step.classList.toggle('active', step === next));
  }, CREATION_STEP_MS);
}


// Clears every piece of transient creation state. Called when the modal opens
// and whenever it closes, so a cancelled import can never leak into a new deck.
function resetCreationFlow() {
  pendingDeckDetails = null;
  editingDeckId = null;
  window_importedQuestions = [];
  const createBtn = document.getElementById('colorCreateBtn');
  if (createBtn) createBtn.textContent = 'Create Collection';

  // Edit mode reuses this wizard, so every piece of edit chrome must reset too.
  const modal = document.getElementById('createDeckModal');
  if (modal) modal.classList.remove('is-editing', 'is-color-step');
  const modalTitle = document.getElementById('createDeckTitle');
  if (modalTitle) modalTitle.textContent = 'New collection';
  const manualBack = document.getElementById('manualBackBtn');
  if (manualBack) manualBack.textContent = 'Back';
  const manualStepTitle = document.getElementById('manualStepTitle');
  if (manualStepTitle) manualStepTitle.textContent = 'Collection details';
  colorStepOrigin = 'csvImportStep';
  selectedDeckColor = DEFAULT_DECK_COLOR;

  const csvForm = document.getElementById('csvImportForm');
  const createForm = document.getElementById('createDeckForm');
  const detailsForm = document.getElementById('deckDetailsForm');
  if (csvForm) csvForm.reset();
  if (createForm) createForm.reset();
  if (detailsForm) detailsForm.reset();

  const csvFile = document.getElementById('csvFile');
  if (csvFile) csvFile.value = '';

  resetCategoryGroup('newDeckCollectionGroup', 'newDeckCollection');
  resetCategoryGroup('deckCategoryGroup', 'deckCategory');

  document.querySelectorAll('input[name="selectedColor"]').forEach((radio) => {
    radio.checked = false;
  });
  const defaultColor = document.getElementById('color1');
  if (defaultColor) defaultColor.checked = true;
  const customColorInput = document.getElementById('customDeckColor');
  if (customColorInput) customColorInput.value = DEFAULT_DECK_COLOR;

  const previewTitle = document.querySelector('.color-preview-title');
  if (previewTitle) previewTitle.textContent = 'Your collection';
  const previewDesc = document.querySelector('.color-preview-desc');
  if (previewDesc) previewDesc.textContent = 'A little question to bring us closer.';
  const previewCount = document.querySelector('.color-preview-count');
  if (previewCount) previewCount.textContent = '0 questions';

  updateColorPreview(DEFAULT_DECK_COLOR);
  showCreationStep('creationChoiceStep');
}

function updateColorPreviewMeta() {
  const title = document.querySelector('.color-preview-title');
  const desc = document.querySelector('.color-preview-desc');
  const count = document.querySelector('.color-preview-count');
  if (title) title.textContent = pendingDeckDetails?.name || 'Your collection';
  if (desc) desc.textContent = pendingDeckDetails?.description || 'A little question to bring us closer.';
  if (count) {
    let total = Array.isArray(window_importedQuestions) ? window_importedQuestions.length : 0;
    if (editingDeckId) {
      const deck = allDecks.find((item) => item.id === editingDeckId);
      if (deck) total = Array.isArray(deck.questions) ? deck.questions.length : 0;
    }
    count.textContent = `${total} ${total === 1 ? 'question' : 'questions'}`;
  }
}

const defaultDecks = [
  {
    id: 'getting-to-know',
    name: 'Getting to Know',
    description: 'A little closer, one question at a time.',
    collection: 'solo',
    questions: [],
    color: '#c9846f',
    isDefault: true,
  },
  {
    id: 'in-relationship',
    name: 'In a Relationship',
    description: 'Decks for two, for every season of it.',
    collection: 'together',
    questions: [],
    color: '#3d2f5c',
    isDefault: true,
  },
  {
    id: 'friends',
    name: 'Friends',
    description: 'Know them better, laugh harder.',
    collection: 'friends',
    questions: [],
    color: '#5a7a5c',
    isDefault: true,
  },
  {
    id: 'faith-life',
    name: 'Faith & Life',
    description: 'Go deeper into what matters.',
    collection: 'solo',
    questions: [],
    color: '#8b6f47',
    isDefault: true,
  },
  {
    id: 'fun-games',
    name: 'Fun & Games',
    description: 'Laugh, play, and enjoy.',
    collection: 'friends',
    questions: [],
    color: '#c8957d',
    isDefault: true,
  },
];

export async function initApp() {
  try {
    console.log('AnoNga app initializing...');

    // Restore a shared-storage backup before anything reads local data.
    await restoreAutoBackupIfNeeded();

    initStorage();
    currentLanguage = getLanguage() || 'en';
    applyAppearance();
    applyGlassNav();
    applyIconOnlyNav();
    if (appearanceMedia && typeof appearanceMedia.addEventListener === 'function') {
      appearanceMedia.addEventListener('change', () => {
        if (readAppearancePreference() === 'system') applyAppearance();
      });
    }

    // Initialize decks
    allDecks = JSON.parse(JSON.stringify(defaultDecks));

    // Assign questions to decks
    allDecks[0].questions = defaultQuestions.filter(q => q.category === 'deep');
    allDecks[1].questions = defaultQuestions.filter(q => q.category === 'couples');
    allDecks[2].questions = defaultQuestions.filter(q => q.category === 'friendship');
    allDecks[3].questions = defaultQuestions.filter(q => q.category === 'faith');
    allDecks[4].questions = defaultQuestions.filter(q => q.category === 'fun');

    // Update question counts
    allDecks.forEach(deck => {
      deck.count = deck.questions.length;
    });

    console.log('Decks initialized:', allDecks.length, 'decks');

    // Load imported and custom decks
    loadImportedDecks();
    loadDeckQuestionOverrides();
    ensureAllQuestionIds();
    refreshDeckCounts();

    // Setup event listeners
    setupEventListeners();
    setupPlayScreenListeners();
    setupAndroidBackButton();

    window.addEventListener('resize', scheduleCardTextFit);
    window.addEventListener('orientationchange', () => {
      setTimeout(scheduleCardTextFit, 150);
    });
    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleCardTextFit);
    }

    // Render icons
    renderAllIcons();

    // The moving bubble measures the five slots once the icons exist.
    initBottomNav();
    setupPageScrollMemory();

    // Render home screen
    renderHomeScreen();

    // The launch curtain can now dock its wordmark into the header.
    markAppReady();

    // Native builds check GitHub's public release feed after the launch
    // settles; a newer APK offers a one-tap update, offline fails silently.
    initUpdateNotice({ currentVersion: APP_VERSION });

    // Automatic backup: keep the shared-storage copy current, and tell the
    // user when a fresh install restored it.
    await setupAutoBackupListeners();
    setupSessionProgressPersistence();
    showAutoRestoreNotice();
    scheduleAutoBackup();
    window.setTimeout(maybePromptStorageAccess, 500);

    console.log('App initialized successfully');
  } catch (error) {
    console.error('App initialization error:', error);
    // Never leave the launch curtain up over a failed start.
    markAppReady();
  }
}

function addLoadedDecks(list, isImported) {
  if (!Array.isArray(list)) return;
  list.forEach((deck) => {
    if (!deck || typeof deck !== 'object' || !deck.id) return;
    if (allDecks.find((existing) => existing.id === deck.id)) return;
    if (!Array.isArray(deck.questions)) deck.questions = [];
    if (isImported) deck.isImported = true;
    deck.count = deck.questions.length;
    allDecks.push(deck);
  });
}

function loadImportedDecks() {
  try {
    addLoadedDecks(readJsonArray(IMPORTED_DECKS_KEY), true);
  } catch (e) {
    console.error('Error loading imported decks:', e);
  }

  try {
    addLoadedDecks(readJsonArray(CUSTOM_DECKS_KEY), false);
  } catch (e) {
    console.error('Error loading custom decks:', e);
  }
}

// Questions added to or removed from built-in decks are stored separately so
// they survive a restart without touching the shipped question data.
function loadDeckQuestionOverrides() {
  const overrides = readJson(DECK_OVERRIDES_KEY, {});
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) return;
  allDecks.forEach((deck) => {
    if (Array.isArray(overrides[deck.id])) {
      deck.questions = overrides[deck.id];
      deck.hasQuestionOverrides = true;
    }
  });
}


function ensureQuestionIdsForDeck(deck) {
  if (!deck || !Array.isArray(deck.questions)) return;
  deck.questions.forEach((question, index) => {
    if (!question.id) {
      question.id = `${deck.id || 'deck'}_q${index}`;
    }
  });
}

function ensureAllQuestionIds() {
  allDecks.forEach(ensureQuestionIdsForDeck);
}

function setupEventListeners() {
  // Long-press and right-click on app copy should not open a selection or
  // context menu. Fields and editable regions keep the native behaviour so
  // typing, editing and pasting still work.
  const editableTarget = (target) => {
    const element = target instanceof Element ? target : null;
    return Boolean(
      element &&
        element.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
    );
  };

  document.addEventListener('contextmenu', (event) => {
    if (editableTarget(event.target)) return;
    event.preventDefault();
  });

  document.addEventListener('copy', (event) => {
    if (editableTarget(event.target) || editableTarget(document.activeElement)) return;
    event.preventDefault();
  });

  // Keep keyboard focus inside an open modal (basic focus trap).
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const modal = Array.from(document.querySelectorAll('.modal:not(.hidden)')).pop();
    if (!modal) return;
    const focusable = modal.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // Language toggles
  const langHomeBtn = document.getElementById('langToggleHome');
  if (langHomeBtn) langHomeBtn.addEventListener('click', toggleLanguageHome);

  // Settings now lives in the floating navigation (handled with the other
  // destinations below).

  // Floating primary navigation.
  document.querySelectorAll('.bottom-nav [data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.nav;
      if (action === 'home' || action === 'decks') {
        switchTab(action);
      } else if (action === 'add') {
        openCreateDeckModal();
      } else if (action === 'saved') {
        openFavoritesView();
      } else if (action === 'settings') {
        openSettingsModal();
      }
    });
  });

  const quickAddBtn = document.getElementById('quickAddBtn');
  if (quickAddBtn) quickAddBtn.addEventListener('click', openCreateDeckModal);

  const libraryAddBtn = document.getElementById('libraryAddBtn');
  if (libraryAddBtn) libraryAddBtn.addEventListener('click', openCreateDeckModal);

  const viewCollectionsBtn = document.getElementById('viewCollectionsBtn');
  if (viewCollectionsBtn) viewCollectionsBtn.addEventListener('click', () => switchTab('collections'));

  const viewAllDecksBtn = document.getElementById('viewAllDecksBtn');
  if (viewAllDecksBtn) viewAllDecksBtn.addEventListener('click', () => switchTab('decks'));

  const appearanceGroup = document.getElementById('appearanceGroup');
  if (appearanceGroup) {
    appearanceGroup.addEventListener('click', (event) => {
      const button = event.target.closest('[data-appearance]');
      if (button) chooseAppearance(button.dataset.appearance);
    });
  }

  const shuffleOnOpenToggle = document.getElementById('shuffleOnOpenToggle');
  if (shuffleOnOpenToggle) {
    shuffleOnOpenToggle.addEventListener('change', () => {
      if (!writeSetting(SHUFFLE_ON_OPEN_KEY, shuffleOnOpenToggle.checked)) {
        shuffleOnOpenToggle.checked = !shuffleOnOpenToggle.checked;
        notifySaveFailure();
      }
    });
  }

  const resumePromptToggle = document.getElementById('resumePromptToggle');
  if (resumePromptToggle) {
    resumePromptToggle.addEventListener('change', () => {
      if (!writeSetting(RESUME_ON_OPEN_KEY, resumePromptToggle.checked)) {
        resumePromptToggle.checked = !resumePromptToggle.checked;
        notifySaveFailure();
        return;
      }
      // Off and back on again means "start over": drop the bookmarks so the
      // next deck opens on card 1 rather than an old position.
      clearAllSessionProgress();
    });
  }

  const glassNavToggle = document.getElementById('glassNavToggle');
  if (glassNavToggle) {
    glassNavToggle.addEventListener('change', () => {
      if (!writeSetting(GLASS_NAV_KEY, glassNavToggle.checked)) {
        glassNavToggle.checked = !glassNavToggle.checked;
        notifySaveFailure();
        return;
      }
      applyGlassNav({ animate: true });
    });
  }

  const iconOnlyNavToggle = document.getElementById('iconOnlyNavToggle');
  if (iconOnlyNavToggle) {
    iconOnlyNavToggle.addEventListener('change', () => {
      if (!writeSetting(ICON_ONLY_NAV_KEY, iconOnlyNavToggle.checked)) {
        iconOnlyNavToggle.checked = !iconOnlyNavToggle.checked;
        notifySaveFailure();
        return;
      }
      applyIconOnlyNav();
    });
  }

  // Tab navigation. Always read the button (currentTarget), never the tapped
  // child icon, otherwise the pane id is undefined and both panes go blank.
  document.querySelectorAll('.tab-navigation .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Collection tabs (filters)
  document.querySelectorAll('.collection-tabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.collection-tabs .tab-btn').forEach((other) => other.classList.remove('active'));
      btn.classList.add('active');
      currentCollection = btn.dataset.collection || 'all';
      renderDecksList();
    });
  });

  // Search decks and questions.
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  if (searchInput) {
    searchInput.addEventListener('input', applySearch);
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        searchInput.value = '';
        applySearch();
        searchInput.blur();
      }
    });
  }
  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      applySearch();
      searchInput.focus();
    });
  }

  // Saved questions search.
  const savedSearchInput = document.getElementById('savedSearchInput');
  const clearSavedSearchBtn = document.getElementById('clearSavedSearchBtn');
  if (savedSearchInput) {
    savedSearchInput.addEventListener('input', renderFavoritesView);
    savedSearchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        savedSearchInput.value = '';
        renderFavoritesView();
        savedSearchInput.blur();
      }
    });
  }
  if (clearSavedSearchBtn && savedSearchInput) {
    clearSavedSearchBtn.addEventListener('click', () => {
      savedSearchInput.value = '';
      renderFavoritesView();
      savedSearchInput.focus();
    });
  }

  // Deck details is a page inside the Decks destination.
  const deckInfoBackBtn = document.getElementById('deckInfoBackBtn');
  if (deckInfoBackBtn) deckInfoBackBtn.addEventListener('click', () => goToDestination('decks'));

  // Collection cards (Favorites & Handmade)
  const favoritesCard = document.getElementById('favoritesCard');
  const handmadeCard = document.getElementById('handmadeCard');
  const bindCard = (card, open) => {
    if (!card) return;
    card.addEventListener('click', (event) => {
      if (event.target.closest('[data-folder-menu]')) return;
      open();
    });
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
    card.querySelectorAll('[data-folder-menu]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        openFolderActions(button.dataset.folderMenu);
      });
    });
  };
  bindCard(favoritesCard, openFavoritesView);
  bindCard(handmadeCard, openHandmadeView);
  bindCard(document.getElementById('homeCollectionsCard'), () => switchTab('collections'));

  // Create deck button
  const createBtn = document.getElementById('createDeckBtn');
  if (createBtn) createBtn.addEventListener('click', openCreateDeckModal);

  // Data safety: backup, restore and reset.
  const backupBtn = document.getElementById('backupDataBtn');
  if (backupBtn) backupBtn.addEventListener('click', handleBackupData);

  const restoreBtn = document.getElementById('restoreDataBtn');
  const restoreInput = document.getElementById('restoreFileInput');
  if (restoreBtn && restoreInput) {
    restoreBtn.addEventListener('click', () => {
      restoreInput.value = '';
      restoreInput.click();
    });
    restoreInput.addEventListener('change', handleRestoreFile);
  }

  const resetBtn = document.getElementById('resetDataBtn');
  if (resetBtn) resetBtn.addEventListener('click', openResetDataModal);

  const resetCancelBtn = document.getElementById('resetCancelBtn');
  if (resetCancelBtn) resetCancelBtn.addEventListener('click', closeModals);

  const resetConfirmInput = document.getElementById('resetConfirmInput');
  const resetConfirmBtn = document.getElementById('resetConfirmBtn');
  if (resetConfirmInput && resetConfirmBtn) {
    resetConfirmInput.addEventListener('input', updateResetConfirmState);
    resetConfirmBtn.addEventListener('click', resetAllData);
  }

  // Bulk question selection and deletion.
  const selectAllQuestions = document.getElementById('selectAllQuestions');
  if (selectAllQuestions) {
    selectAllQuestions.addEventListener('change', () => {
      document.querySelectorAll('.question-select-checkbox').forEach((box) => {
        box.checked = selectAllQuestions.checked;
      });
      updateQuestionsSelectionState();
    });
  }
  const bulkDeleteQuestionsBtn = document.getElementById('bulkDeleteQuestionsBtn');
  if (bulkDeleteQuestionsBtn) {
    bulkDeleteQuestionsBtn.addEventListener('click', deleteSelectedQuestions);
  }
  const bulkMoveQuestionsBtn = document.getElementById('bulkMoveQuestionsBtn');
  if (bulkMoveQuestionsBtn) {
    bulkMoveQuestionsBtn.addEventListener('click', openMoveQuestionsModal);
  }
  const mixDecksBtn = document.getElementById('mixDecksBtn');
  if (mixDecksBtn) {
    mixDecksBtn.addEventListener('click', openMixDecksModal);
  }

  initDeckGenerator({
    getDecks: () => allDecks,
    addDeck: (deck) => {
      const next = allDecks.concat(deck);
      // Persist first: only show the deck if the write actually succeeded.
      if (!writeJson(CUSTOM_DECKS_KEY, customDecksFrom(next))) {
        notifySaveFailure();
        return false;
      }
      allDecks = next;
      renderDecksList();
      renderCollectionsTab();
      renderHomeScreen();
      return true;
    },
    showToast,
    themeForCollection,
  });

  // Bind Edit Details once. Previously it was assigned each time the info modal
  // opened, which left the button dead if that assignment was ever skipped.
  const editDetailsBtn = document.getElementById('editDeckBtn');
  if (editDetailsBtn) {
    editDetailsBtn.addEventListener('click', () => {
      const id = infoDeckId;
      if (!id) return;
      closeModals();
      openEditCollectionModal(id);
    });
  }

  // Every form exists in the static markup, so bind each one exactly once.
  const csvForm = document.getElementById('csvImportForm');
  if (csvForm) csvForm.addEventListener('submit', handleCsvImport);

  const createForm = document.getElementById('createDeckForm');
  if (createForm) createForm.addEventListener('submit', handleCreateDeck);

  const detailsForm = document.getElementById('deckDetailsForm');
  if (detailsForm) detailsForm.addEventListener('submit', handleDeckDetails);

  const addQuestionsForm = document.getElementById('addQuestionsForm');
  if (addQuestionsForm) addQuestionsForm.addEventListener('submit', handleAddQuestion);

  const cancelEditQuestionBtn = document.getElementById('cancelEditQuestionBtn');
  if (cancelEditQuestionBtn) cancelEditQuestionBtn.addEventListener('click', resetQuestionEditor);

  const manualBtn = document.getElementById('manualImportBtn');
  if (manualBtn) manualBtn.addEventListener('click', switchToManualAdd);

  const startBlankDeckBtn = document.getElementById('startBlankDeckBtn');
  if (startBlankDeckBtn) startBlankDeckBtn.addEventListener('click', switchToManualAdd);

  const startCsvImportBtn = document.getElementById('startCsvImportBtn');
  if (startCsvImportBtn) startCsvImportBtn.addEventListener('click', () => showCreationStep('csvImportStep'));

  // Generate a deck is one of the Add workflows; the generator owns its page.
  const startGeneratorBtn = document.getElementById('startGeneratorBtn');
  if (startGeneratorBtn) {
    startGeneratorBtn.addEventListener('click', () => {
      openDeckGenerator();
    });
  }

  const csvBackToChoiceBtn = document.getElementById('csvBackToChoiceBtn');
  if (csvBackToChoiceBtn) csvBackToChoiceBtn.addEventListener('click', () => showCreationStep('creationChoiceStep'));

  const manualBackBtn = document.getElementById('manualBackBtn');
  if (manualBackBtn) {
    manualBackBtn.addEventListener('click', () => {
      // In edit mode "Back" cancels the edit and returns to the library; it must
      // never drop into the CSV import step and start a second collection.
      if (editingDeckId) {
        editingDeckId = null;
        goToDestination(editReturnDestination || 'decks');
        return;
      }
      showCreationStep('creationChoiceStep');
    });
  }

  const detailsBackBtn = document.getElementById('deckDetailsBackBtn');
  if (detailsBackBtn) detailsBackBtn.addEventListener('click', switchBackToCSVStep);

  // Color selection step
  document.querySelectorAll('input[name="selectedColor"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      selectedDeckColor = safeColor(radio.value);
      const customInput = document.getElementById('customDeckColor');
      if (customInput) customInput.value = selectedDeckColor;
      updateColorPreview(selectedDeckColor);
    });
  });

  const customDeckColor = document.getElementById('customDeckColor');
  if (customDeckColor) {
    customDeckColor.addEventListener('input', () => {
      if (!isFolderHexColor(customDeckColor.value)) return;
      document.querySelectorAll('input[name="selectedColor"]').forEach((radio) => {
        radio.checked = false;
      });
      selectedDeckColor = normalizeHexColor(customDeckColor.value);
      updateColorPreview(selectedDeckColor);
    });
  }

  // Folder colour editor (opened from a folder's contextual menu).
  const folderColorCustom = document.getElementById('folderColorCustomInput');
  if (folderColorCustom) {
    folderColorCustom.addEventListener('input', () => {
      if (!isFolderHexColor(folderColorCustom.value)) return;
      folderColorDraft = normalizeHexColor(folderColorCustom.value);
      syncFolderColorControls();
    });
  }
  const folderColorSaveBtn = document.getElementById('folderColorSaveBtn');
  if (folderColorSaveBtn) folderColorSaveBtn.addEventListener('click', saveFolderColor);
  const colorResetBtn = document.getElementById('colorResetBtn');
  if (colorResetBtn) {
    colorResetBtn.addEventListener('click', () => {
      applyColorSelection(DEFAULT_DECK_COLOR);
    });
  }
  const folderColorCancelBtn = document.getElementById('folderColorCancelBtn');
  if (folderColorCancelBtn) folderColorCancelBtn.addEventListener('click', closeFolderColorEditor);
  const folderColorResetBtn = document.getElementById('folderColorResetBtn');
  if (folderColorResetBtn) {
    folderColorResetBtn.addEventListener('click', () => {
      if (!folderColorTargetId) return;
      folderColorDraft = defaultColorForFolder(folderColorTargetId);
      syncFolderColorControls();
    });
  }

  const colorBackBtn = document.getElementById('colorBackBtn');
  if (colorBackBtn) {
    colorBackBtn.addEventListener('click', () => {
      showCreationStep(colorStepOrigin === 'manualAddStep' ? 'manualAddStep' : 'deckDetailsStep');
    });
  }

  const colorCreateBtn = document.getElementById('colorCreateBtn');
  if (colorCreateBtn) colorCreateBtn.addEventListener('click', createPendingCollection);

  setupCategoryPills('deckCategoryGroup', 'deckCategory');
  setupCategoryPills('newDeckCollectionGroup', 'newDeckCollection');

  // Modal close
  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.addEventListener('click', closeModals);
  });

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModals();
    });
  });

  // The generator is a full-screen Add workflow, not an overlay. The host
  // takes over page visibility and keeps the bubble on Add.
  document.addEventListener('anonga:generator-opened', () => {
    const playScreen = document.getElementById('playScreen');
    if (playScreen) playScreen.classList.remove('active');
    const homeScreen = document.getElementById('homeScreen');
    if (homeScreen) homeScreen.classList.add('active');

    // Route through the same page switcher as every destination so any page
    // still carrying an entrance class cannot stay visible underneath.
    showPage('generateDeckModal', { nav: 'add', scrollTop: 0 });
  });

  // Workflows that manage their own page tell the host when they are gone.
  document.addEventListener('anonga:sheet-closed', (event) => {
    if (event.detail && event.detail.id === 'generateDeckModal') {
      goToDestination(event.detail.reason === 'saved' ? 'decks' : 'add');
      return;
    }
    updateBottomNav(currentDestination);
  });
}

function setupAndroidBackButton() {
  if (!nativeAppPlugin || typeof nativeAppPlugin.addListener !== 'function') return;
  nativeAppPlugin.addListener('backButton', handleAndroidBackButton);
}

function isModalOpen(id) {
  const modal = document.getElementById(id);
  return Boolean(modal && !modal.classList.contains('hidden'));
}

function isPageActive(id) {
  const page = document.getElementById(id);
  return Boolean(page && page.classList.contains('active'));
}

// ---- Five full-screen destinations -----------------------------------------
// The nav is part of the shell, not of any page. Only the page pane changes,
// so the bubble can travel while the bar itself never leaves the screen.
const DESTINATION_PAGES = {
  home: 'homeTab',
  decks: 'decksTab',
  add: 'createDeckModal',
  saved: 'favoritesModal',
  settings: 'settingsModal',
};

// Left-to-right order of the stationary navigation. Used only to decide which
// side the page content should enter from.
const NAV_DESTINATIONS = ['home', 'decks', 'add', 'saved', 'settings'];
const SUB_PAGES = new Set(['generateDeckModal', 'deckInfoModal']);
const PAGE_TRANSITION_MS = 320;
let pageTransitionTimer = null;
let leavingPage = null;

function pageDestination(pageId) {
  return Object.keys(DESTINATION_PAGES).find((name) => DESTINATION_PAGES[name] === pageId) || null;
}

function resolvePageDirection(activePage, targetPage, options) {
  if (options.direction === 'forward' || options.direction === 'back') {
    return options.direction;
  }
  if (!activePage) return 'forward';

  // Sub-pages always arrive forward and leave backwards, regardless of which
  // destination slot they sit under.
  const fromSubPage = SUB_PAGES.has(activePage.id);
  const toSubPage = SUB_PAGES.has(targetPage.id);
  if (toSubPage && !fromSubPage) return 'forward';
  if (fromSubPage && !toSubPage) return 'back';

  const fromIndex = NAV_DESTINATIONS.indexOf(pageDestination(activePage.id));
  const toIndex = NAV_DESTINATIONS.indexOf(pageDestination(targetPage.id));
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return 'forward';
  return toIndex > fromIndex ? 'forward' : 'back';
}

// The play surface hides the page beneath it, and a hidden pane loses its
// scroll offset. Capture the offset while the page is still on screen.
function rememberActivePageScroll() {
  const active = document.querySelector('#homeScreen .app-page.active');
  if (active) pageScrollPositions.set(active.id, active.scrollTop);
}

// Keep every page's offset current while it is genuinely on screen, so a deck
// opened from the middle of a long list returns to that list's spot.
function setupPageScrollMemory() {
  document.querySelectorAll('#homeScreen .app-page').forEach((page) => {
    page.addEventListener(
      'scroll',
      () => {
        const homeScreen = document.getElementById('homeScreen');
        if (!homeScreen || !homeScreen.classList.contains('active')) return;
        pageScrollPositions.set(page.id, page.scrollTop);
      },
      { passive: true },
    );
  });
}

function clearLeavingPage() {
  if (!leavingPage) return;
  leavingPage.classList.remove('is-leaving', 'is-back');
  leavingPage.style.removeProperty('--page-exit-to');
  leavingPage = null;
}

function showPage(pageId, options = {}) {
  const pages = Array.from(document.querySelectorAll('#homeScreen .app-page'));
  const target = pages.find((page) => page.id === pageId);
  if (!target) return;

  const activePage = pages.find(
    (page) => page.classList.contains('active') && page !== target,
  ) || null;

  // Rapid taps cancel the previous transition instead of stacking pages.
  if (pageTransitionTimer !== null) {
    window.clearTimeout(pageTransitionTimer);
    pageTransitionTimer = null;
  }
  clearLeavingPage();

  pages.forEach((page) => {
    if (page === target || page === activePage) return;
    // A page keeps `is-entering` after its animation so it must be cleared
    // here; otherwise it stays visible behind the new destination.
    page.classList.remove('active', 'is-entering', 'is-leaving', 'is-back');
    page.style.removeProperty('--page-enter-from');
    page.style.removeProperty('--page-exit-to');
  });

  // Scroll offsets are tracked by setupPageScrollMemory while a page is on
  // screen. Reading them here would record 0 for a pane hidden behind the play
  // surface, which is exactly the offset we are trying to preserve.

  const direction = resolvePageDirection(activePage, target, options);
  const wantsAnimation = options.animate !== false && !prefersReducedMotion();
  const shouldAnimate = wantsAnimation && Boolean(activePage);

  target.classList.remove('hidden', 'is-back', 'is-leaving');
  target.style.removeProperty('--page-exit-to');

  if (shouldAnimate) {
    // Only the page pane travels: the outgoing pane slides out while the new
    // one slides in from the side the user moved toward.
    activePage.classList.remove('active', 'is-entering');
    activePage.classList.add('is-leaving');
    activePage.classList.toggle('is-back', direction === 'back');
    leavingPage = activePage;

    target.classList.remove('is-entering');
    void target.offsetWidth;
    target.classList.add('active', 'is-entering');
    target.classList.toggle('is-back', direction === 'back');

    pageTransitionTimer = window.setTimeout(() => {
      clearLeavingPage();
      target.classList.remove('is-entering', 'is-back');
      pageTransitionTimer = null;
    }, PAGE_TRANSITION_MS);
  } else {
    if (activePage) {
      activePage.classList.remove('active', 'is-entering', 'is-leaving', 'is-back');
    }
    target.classList.remove('is-entering', 'is-back');
    target.classList.add('active');
    clearLeavingPage();
  }

  const savedScroll = options.scrollTop != null
    ? options.scrollTop
    : (pageScrollPositions.get(pageId) || 0);
  target.scrollTop = savedScroll;

  if (options.nav) {
    currentDestination = options.nav;
    if (options.nav === 'home' || options.nav === 'decks') currentTab = options.nav;
    updateBottomNav(options.nav);
  }
}

function goToDestination(name, options = {}) {
  const destination = DESTINATION_PAGES[name] ? name : 'home';

  // Destinations live in the home shell. Opening one from a play session
  // leaves the session cleanly instead of stacking a page behind it.
  const playScreen = document.getElementById('playScreen');
  if (playScreen && playScreen.classList.contains('active')) saveSessionProgress();
  if (playScreen) playScreen.classList.remove('active');
  const homeScreen = document.getElementById('homeScreen');
  if (homeScreen) homeScreen.classList.add('active');

  currentDestination = destination;

  if (destination === 'home') {
    currentTab = 'home';
    renderHomeScreen();
  } else if (destination === 'decks') {
    currentTab = 'decks';
    renderDecksList();
    renderCollectionsTab();
    applySearch();
  } else if (destination === 'add') {
    if (!options.keepCreationState) resetCreationFlow();
  } else if (destination === 'saved') {
    renderFavoritesView();
  } else if (destination === 'settings') {
    updateSettingsControls();
  }

  showPage(DESTINATION_PAGES[destination], {
    nav: destination,
    animate: options.animate !== false,
    scrollTop: options.scrollTop,
  });

  if (destination === 'decks' && options.scrollToCollections) {
    window.setTimeout(() => {
      document.getElementById('collectionsTab')?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 60);
  }
}

// Android Back: close the top-most transient UI first, then walk the page
// hierarchy (workflow -> Add, details -> Decks, destination -> Home) before
// ever leaving the app. Navigation always reflects the visible page.
function handleAndroidBackButton() {
  if (isModalOpen('alertModal')) {
    document.getElementById('alertOkBtn')?.click();
    return;
  }
  if (isModalOpen('confirmModal')) {
    document.getElementById('confirmCancelBtn')?.click();
    return;
  }
  if (isModalOpen('updateModal')) {
    document.getElementById('updateLaterBtn')?.click();
    return;
  }

  const completion = document.getElementById('completionOverlay');
  if (completion && completion.classList.contains('is-visible')) {
    hideCompletion();
    return;
  }

  const openModals = document.querySelectorAll('.modal:not(.hidden)');
  if (openModals.length > 0) {
    closeModals();
    return;
  }

  const playScreen = document.getElementById('playScreen');
  if (playScreen && playScreen.classList.contains('active')) {
    goBack();
    return;
  }

  if (isPageActive('deckInfoModal')) {
    goToDestination('decks');
    return;
  }

  if (isPageActive('generateDeckModal')) {
    document.getElementById('generatorPageBackBtn')?.click();
    return;
  }

  if (isPageActive('createDeckModal')) {
    if (editingDeckId) {
      editingDeckId = null;
      goToDestination(editReturnDestination || 'decks');
      return;
    }
    const chooser = document.getElementById('creationChoiceStep');
    if (chooser && chooser.classList.contains('active')) {
      goToDestination('home');
    } else {
      showCreationStep('creationChoiceStep');
    }
    return;
  }

  if (currentDestination === 'home') {
    if (nativeAppPlugin && typeof nativeAppPlugin.exitApp === 'function') {
      nativeAppPlugin.exitApp().catch(() => {});
    }
    return;
  }

  goToDestination('home');
}

function switchTab(tab) {
  if (tab === 'collections') {
    // Collections are part of the complete library now.
    goToDestination('decks', { scrollToCollections: true });
    return;
  }
  goToDestination(tab === 'decks' ? 'decks' : 'home');
}

function updateBottomNav(activeNav) {
  setBottomNavActive(activeNav);
}


// Reusable confirmation modal
let confirmModalResolve = null;

function showConfirmModal({ title, description, warning, confirmText, cancelText, icon, isDanger }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('confirmTitle');
    const descEl = document.getElementById('confirmDescription');
    const warnEl = document.getElementById('confirmWarning');
    const cancelBtn = document.getElementById('confirmCancelBtn');
    const deleteBtn = document.getElementById('confirmDeleteBtn');
    const iconEl = document.getElementById('confirmIcon');

    if (titleEl) titleEl.textContent = title || 'Confirm';
    if (descEl) descEl.textContent = description || '';
    if (warnEl) warnEl.textContent = warning || '';
    if (cancelBtn) cancelBtn.textContent = cancelText || 'Cancel';
    if (deleteBtn) {
      deleteBtn.textContent = confirmText || 'Confirm';
      deleteBtn.disabled = false;
    }

    // Set icon
    if (iconEl) {
      if (isDanger) {
        iconEl.innerHTML = '<span class="icon-wrapper" data-icon="trash"></span>';
        iconEl.style.background = 'rgba(133, 75, 85, 0.12)';
        iconEl.style.color = 'var(--accent-rose)';
      } else {
        iconEl.innerHTML = '<span class="icon-wrapper" data-icon="info"></span>';
        iconEl.style.background = 'rgba(64, 91, 72, 0.1)';
        iconEl.style.color = 'var(--primary-dark)';
      }
    }

    // Show modal
    if (modal) modal.classList.remove('hidden');

    // Render icons
    renderAllIcons();

    // Handle cancel
    const handleCancel = () => {
      if (modal) modal.classList.add('hidden');
      cleanup();
      resolve(false);
    };

    // Handle confirm
    const handleConfirm = () => {
      if (deleteBtn) deleteBtn.disabled = true;
      if (modal) modal.classList.add('hidden');
      cleanup();
      resolve(true);
    };

    // Handle backdrop click
    const handleBackdrop = (e) => {
      if (e.target === modal) {
        handleCancel();
      }
    };

    // Handle escape key
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        handleCancel();
      }
    };

    // Cleanup
    function cleanup() {
      if (cancelBtn) cancelBtn.removeEventListener('click', handleCancel);
      if (deleteBtn) deleteBtn.removeEventListener('click', handleConfirm);
      if (modal) modal.removeEventListener('click', handleBackdrop);
      document.removeEventListener('keydown', handleEscape);
    }

    // Attach listeners
    if (cancelBtn) cancelBtn.addEventListener('click', handleCancel);
    if (deleteBtn) deleteBtn.addEventListener('click', handleConfirm);
    if (modal) modal.addEventListener('click', handleBackdrop);
    document.addEventListener('keydown', handleEscape);

    // Focus the cancel button for accessibility
    if (cancelBtn) cancelBtn.focus();
  });
}

// Toast notification system
function showToast(message, type = 'info', duration = 3000, action = null) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  };

  const iconEl = document.createElement('span');
  iconEl.className = 'toast-icon';
  iconEl.textContent = icons[type] || 'ℹ';

  const messageEl = document.createElement('span');
  messageEl.className = 'toast-message';
  messageEl.textContent = String(message ?? '');

  toast.appendChild(iconEl);
  toast.appendChild(messageEl);

  if (action && typeof action.onClick === 'function') {
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'toast-action';
    actionBtn.textContent = action.label || 'Undo';
    actionBtn.addEventListener('click', () => {
      actionBtn.disabled = true;
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      action.onClick();
    });
    toast.appendChild(actionBtn);
  }

  container.appendChild(toast);

  // Auto-remove after duration
  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, duration);
}

// Alert modal system
function showAlertModal({ title, message, type = 'info' }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('alertModal');
    const titleEl = document.getElementById('alertTitle');
    const msgEl = document.getElementById('alertMessage');
    const okBtn = document.getElementById('alertOkBtn');
    const iconEl = document.getElementById('alertIcon');

    if (titleEl) titleEl.textContent = title || 'Notice';
    if (msgEl) msgEl.textContent = message || '';

    // Set icon based on type
    if (iconEl) {
      const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
      };
      iconEl.textContent = icons[type] || 'ℹ';
      iconEl.style.background = type === 'error' ? 'rgba(133, 75, 85, 0.12)' :
        type === 'success' ? 'rgba(64, 91, 72, 0.12)' :
        type === 'warning' ? 'rgba(96, 52, 62, 0.12)' :
        'rgba(64, 91, 72, 0.1)';
      iconEl.style.color = type === 'error' ? 'var(--accent-rose)' :
        type === 'success' ? '#405b48' :
        type === 'warning' ? '#60343e' :
        'var(--primary-dark)';
    }

    if (modal) modal.classList.remove('hidden');

    const handleOk = () => {
      if (modal) modal.classList.add('hidden');
      cleanup();
      resolve();
    };

    const handleBackdrop = (e) => {
      if (e.target === modal) handleOk();
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') handleOk();
    };

    function cleanup() {
      if (okBtn) okBtn.removeEventListener('click', handleOk);
      if (modal) modal.removeEventListener('click', handleBackdrop);
      document.removeEventListener('keydown', handleEscape);
    }

    if (okBtn) okBtn.addEventListener('click', handleOk);
    if (modal) modal.addEventListener('click', handleBackdrop);
    document.addEventListener('keydown', handleEscape);

    if (okBtn) okBtn.focus();
  });
}

/* ============================================================================
   BACKUP, RESTORE, CSV EXPORT AND RESET
   ============================================================================ */

function isNativePlatform() {
  return Boolean(
    window.Capacitor
    && typeof window.Capacitor.isNativePlatform === 'function'
    && window.Capacitor.isNativePlatform(),
  );
}

// Native builds share the file through Android's share sheet. Browsers get a
// normal download. Both paths use the same generated text.
async function saveTextFile(filename, text, mimeType, title) {
  if (isNativePlatform()) {
    try {
      const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');

      const file = await Filesystem.writeFile({
        path: filename,
        data: text,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
        recursive: true,
      });

      let canShare = true;
      try {
        const availability = await Share.canShare();
        canShare = Boolean(availability && availability.value);
      } catch {
        canShare = false;
      }

      if (!canShare) {
        await showAlertModal({
          title: 'File Ready',
          message: `Saved ${filename} in the app cache, but this device cannot open a share sheet.`,
          type: 'info',
        });
        return false;
      }

      await Share.share({
        title,
        text: title,
        files: [file.uri],
        dialogTitle: title,
      });
      return true;
    } catch (error) {
      const message = String(error && error.message ? error.message : error);
      // Closing the share sheet is not a failure.
      if (/cancel/i.test(message)) return false;
      console.error('Could not export file:', error);
      showAlertModal({
        title: 'Export Failed',
        message: 'AnoNga could not create the file. Please try again.',
        type: 'error',
      });
      return false;
    }
  }

  try {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(`Saved ${filename}.`, 'success');
    return true;
  } catch (error) {
    console.error('Could not download file:', error);
    showAlertModal({
      title: 'Export Failed',
      message: 'The browser could not save the file. Please try again.',
      type: 'error',
    });
    return false;
  }
}

function collectBackupData() {
  return buildBackup({
    language: getLanguage() || 'en',
    favorites: getFavorites(),
    customDecks: readJsonArray(CUSTOM_DECKS_KEY),
    importedDecks: readJsonArray(IMPORTED_DECKS_KEY),
    handmadeQuestions: readJsonArray(HANDMADE_KEY),
    deckOverrides: readJson(DECK_OVERRIDES_KEY, {}),
    deckThemes: readJson(DECK_THEMES_KEY, {}),
    folderColors: readFolderColorMap(),
    appVersion: APP_VERSION,
  });
}

async function ensurePublicStoragePermission(Filesystem) {
  try {
    const status = await Filesystem.checkPermissions();
    if (status && status.publicStorage && status.publicStorage !== 'granted') {
      await Filesystem.requestPermissions();
    }
  } catch {
    // Newer Android versions do not expose this permission at all.
  }
}

// Android 11+ blocks direct file access to Documents without "All files
// access". The native plugin reports and requests it.
async function hasStorageAccess() {
  if (!isNativePlatform()) return true;
  try {
    const result = await StorageAccess.isGranted();
    return Boolean(result && result.granted);
  } catch {
    return true;
  }
}

async function requestStorageAccess() {
  if (!isNativePlatform()) return;
  try {
    await StorageAccess.request();
  } catch (error) {
    console.warn('Could not open file access settings:', error);
  }
}

// True when this install already has user data, so a stale shared backup must
// never overwrite it.
function hasLocalUserData() {
  return (
    readJsonArray(CUSTOM_DECKS_KEY).length > 0
    || readJsonArray(IMPORTED_DECKS_KEY).length > 0
    || readJsonArray(HANDMADE_KEY).length > 0
    || readJsonArray(FAVORITES_KEY).length > 0
  );
}

async function writeAutoBackupText(text) {
  if (!isNativePlatform()) return false;

  if (!(await hasStorageAccess())) {
    autoBackupBlockedByAccess = true;
    return false;
  }

  try {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    await ensurePublicStoragePermission(Filesystem);
    await Filesystem.writeFile({
      path: AUTO_BACKUP_PATH,
      data: text,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    autoBackupBlockedByAccess = false;
    return true;
  } catch (error) {
    autoBackupBlockedByAccess = true;
    console.warn('Automatic backup failed:', error);
    return false;
  }
}

async function saveAutoBackup() {
  if (!isNativePlatform() || autoBackupSuppressed || autoBackupInFlight) return false;

  autoBackupInFlight = true;
  try {
    const ok = await writeAutoBackupText(JSON.stringify(collectBackupData(), null, 2));
    if (ok) localStorage.setItem(AUTO_RESTORE_MARKER, '1');
    return ok;
  } finally {
    autoBackupInFlight = false;
  }
}

function scheduleAutoBackup() {
  if (!isNativePlatform() || autoBackupSuppressed) return;
  if (autoBackupTimer) clearTimeout(autoBackupTimer);
  autoBackupTimer = window.setTimeout(() => {
    autoBackupTimer = null;
    saveAutoBackup();
  }, 700);
}

async function flushAutoBackup() {
  if (autoBackupTimer) {
    clearTimeout(autoBackupTimer);
    autoBackupTimer = null;
  }
  await saveAutoBackup();
}

// A fresh install has no restore marker. If a shared-storage backup exists,
// apply it before the app loads any decks.
async function restoreAutoBackupIfNeeded() {
  if (!isNativePlatform() || localStorage.getItem(AUTO_RESTORE_MARKER)) return;

  // Never let an old shared backup replace data this install already has.
  if (hasLocalUserData()) {
    localStorage.setItem(AUTO_RESTORE_MARKER, '1');
    return;
  }

  if (!(await hasStorageAccess())) {
    autoRestorePendingAccess = true;
    autoBackupBlockedByAccess = true;
    return;
  }

  try {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    await ensurePublicStoragePermission(Filesystem);
    let contents;
    try {
      contents = await Filesystem.readFile({
        path: AUTO_BACKUP_PATH,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });
    } catch (error) {
      const message = String(error && error.message ? error.message : error);
      const code = String(error && error.code ? error.code : '');
      if (/not found|no such file|does not exist|ENOENT|NOT_FOUND/i.test(`${code} ${message}`)) {
        localStorage.setItem(AUTO_RESTORE_MARKER, '1');
        return;
      }
      // Do not overwrite a backup we could not read.
      autoBackupSuppressed = true;
      console.warn('Automatic restore could not read the backup:', error);
      return;
    }

    const result = parseBackup(String(contents.data || ''));
    if (!result.ok) {
      console.warn('Automatic restore skipped:', result.error);
      localStorage.setItem(AUTO_RESTORE_MARKER, '1');
      return;
    }

    if (applyBackup(result.backup)) {
      localStorage.setItem(AUTO_RESTORE_MARKER, '1');
      autoRestoreNotice = result.summary;
    }
  } catch (error) {
    autoBackupSuppressed = true;
    console.warn('Automatic restore failed:', error);
  }
}

function showAutoRestoreNotice() {
  if (!autoRestoreNotice) return;
  const summary = autoRestoreNotice;
  autoRestoreNotice = null;
  showToast(
    `Restored automatic backup: ${summary.customDecks} collections, ${summary.totalQuestions} questions.`,
    'success',
  );
}

// Android 11+ needs "All files access" before the app can read or write the
// automatic backup in Documents. Ask once per session, with a way to fix it.
async function maybePromptStorageAccess() {
  if (!isNativePlatform() || storageAccessPrompted) return;
  if (await hasStorageAccess()) return;

  storageAccessPrompted = true;
  autoBackupBlockedByAccess = true;
  const confirmed = await showConfirmModal({
    title: 'Allow file access?',
    description: 'AnoNga keeps its automatic backup in Documents/AnoNga. Android needs "All files access" for that folder, and to restore the backup after a reinstall.',
    warning: 'Without it, automatic backup and automatic restore stay off. Back Up Data and Restore Backup still work.',
    confirmText: 'Open settings',
    cancelText: 'Not now',
    isDanger: false,
  });

  if (confirmed) await requestStorageAccess();
}

// The last-viewed card has to outlive more than a BACK press: the app can be
// backgrounded, refreshed or killed from the recents list. Each of those
// moments flushes the card that is already on screen.
function setupSessionProgressPersistence() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveSessionProgress();
  });
  window.addEventListener('pagehide', () => saveSessionProgress());
  window.addEventListener('beforeunload', () => saveSessionProgress());

  if (!isNativePlatform()) return;
  try {
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) saveSessionProgress();
    }).catch((error) => {
      console.warn('Could not attach progress listener:', error);
    });
  } catch (error) {
    console.warn('Could not attach progress listener:', error);
  }
}

async function setupAutoBackupListeners() {
  window.addEventListener('anonga:data-changed', scheduleAutoBackup);

  if (!isNativePlatform()) return;

  window.addEventListener('pagehide', flushAutoBackup);
  try {
    await CapacitorApp.addListener('appStateChange', async ({ isActive }) => {
      if (!isActive) {
        flushAutoBackup();
        return;
      }

      if (!(await hasStorageAccess())) return;

      // Returning from the settings screen with access granted: restore a
      // pending backup from scratch, or catch up on the automatic backup.
      if (autoRestorePendingAccess) {
        window.location.reload();
        return;
      }
      if (autoBackupBlockedByAccess) {
        autoBackupBlockedByAccess = false;
        scheduleAutoBackup();
      }
    });
  } catch (error) {
    console.warn('Could not attach automatic backup listener:', error);
  }
}

async function handleBackupData() {
  try {
    const backup = collectBackupData();
    const json = JSON.stringify(backup, null, 2);
    await saveTextFile(backupFilename(), json, 'application/json', 'AnoNga backup');
  } catch (error) {
    console.error('Backup failed:', error);
    showAlertModal({
      title: 'Backup Failed',
      message: 'AnoNga could not prepare the backup. Please try again.',
      type: 'error',
    });
  }
}

function applyBackup(backup) {
  const data = backup.data;
  const values = {
    [LANGUAGE_KEY]: data.language === 'tl' ? 'tl' : 'en',
    [FAVORITES_KEY]: JSON.stringify(data.favorites),
    [LEGACY_CUSTOM_QUESTIONS_KEY]: '[]',
    [CUSTOM_DECKS_KEY]: JSON.stringify(data.customDecks),
    [IMPORTED_DECKS_KEY]: JSON.stringify(data.importedDecks),
    [HANDMADE_KEY]: JSON.stringify(data.handmadeQuestions),
    [DECK_OVERRIDES_KEY]: JSON.stringify(data.deckOverrides),
    [DECK_THEMES_KEY]: JSON.stringify(data.deckThemes),
    [FOLDER_COLORS_KEY]: JSON.stringify(data.folderColors || {}),
  };

  // Keep a snapshot so a mid-write failure cannot leave half a backup applied.
  const previous = {};
  Object.keys(values).forEach((key) => {
    previous[key] = localStorage.getItem(key);
  });

  try {
    Object.keys(values).forEach((key) => {
      localStorage.setItem(key, values[key]);
    });
    return true;
  } catch (error) {
    console.error('Restore write failed:', error);
    Object.keys(previous).forEach((key) => {
      try {
        if (previous[key] === null) localStorage.removeItem(key);
        else localStorage.setItem(key, previous[key]);
      } catch {
        // Best-effort rollback.
      }
    });
    notifySaveFailure();
    return false;
  }
}

function handleRestoreFile(event) {
  const input = event.target;
  const file = input.files && input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    const result = parseBackup(String(reader.result || ''));
    if (!result.ok) {
      showAlertModal({
        title: 'Could Not Restore',
        message: result.error,
        type: 'error',
      });
      input.value = '';
      return;
    }

    const summary = result.summary;
    const exportedAt = result.backup.exportedAt
      ? new Date(result.backup.exportedAt).toLocaleString()
      : 'an unknown date';

    const confirmed = await showConfirmModal({
      title: 'Restore this backup?',
      description: `Backup from ${exportedAt}. ${summary.customDecks} custom collections, ${summary.importedDecks} imported collections, ${summary.handmadeQuestions} handmade questions, ${summary.favorites} favorites.`,
      warning: 'This replaces every collection, favorite, theme, and added question on this device. Your current data will be overwritten.',
      confirmText: 'Restore backup',
      cancelText: 'Cancel',
      isDanger: true,
    });

    input.value = '';

    if (!confirmed) return;
    if (applyBackup(result.backup)) {
      // The device now has this data; never let an older shared backup replace it.
      localStorage.setItem(AUTO_RESTORE_MARKER, '1');
      window.location.reload();
    }
  };
  reader.onerror = () => {
    showAlertModal({
      title: 'Could Not Read File',
      message: 'AnoNga could not read that file. Please try another backup.',
      type: 'error',
    });
    input.value = '';
  };
  reader.readAsText(file);
}

function openResetDataModal() {
  const modal = document.getElementById('resetDataModal');
  const input = document.getElementById('resetConfirmInput');
  const confirmBtn = document.getElementById('resetConfirmBtn');
  if (!modal || !input || !confirmBtn) return;

  input.value = '';
  confirmBtn.disabled = true;
  modal.classList.remove('hidden');
  window.setTimeout(() => input.focus(), 50);
}

function updateResetConfirmState() {
  const input = document.getElementById('resetConfirmInput');
  const confirmBtn = document.getElementById('resetConfirmBtn');
  if (!input || !confirmBtn) return;
  confirmBtn.disabled = input.value.trim().toUpperCase() !== 'DELETE';
}

function buildEmptyBackup() {
  return buildBackup({
    language: getLanguage() || 'en',
    favorites: [],
    customDecks: [],
    importedDecks: [],
    handmadeQuestions: [],
    deckOverrides: {},
    deckThemes: {},
    appVersion: APP_VERSION,
  });
}

async function resetAllData() {
  const input = document.getElementById('resetConfirmInput');
  if (!input || input.value.trim().toUpperCase() !== 'DELETE') return;

  // Clear the shared-storage backup first. If that write fails, stop: otherwise
  // the next launch would restore the data the user just deleted.
  if (isNativePlatform()) {
    const ok = await writeAutoBackupText(JSON.stringify(buildEmptyBackup(), null, 2));
    if (!ok) {
      showAlertModal({
        title: 'Reset Failed',
        message: 'AnoNga could not update the automatic backup, so reset was stopped to protect your data.',
        type: 'error',
      });
      return;
    }
  }

  try {
    const keys = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key && key.startsWith('anonga_')) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
    // The shared backup is already empty; skip the automatic restore on reload.
    localStorage.setItem(AUTO_RESTORE_MARKER, '1');
    window.location.reload();
  } catch (error) {
    console.error('Reset failed:', error);
    showAlertModal({
      title: 'Reset Failed',
      message: 'AnoNga could not clear device storage. Please try again.',
      type: 'error',
    });
  }
}

async function exportDeckCsv(deck) {
  if (!deck || !Array.isArray(deck.questions) || deck.questions.length === 0) {
    showAlertModal({
      title: 'Nothing to Export',
      message: 'This collection has no questions yet.',
      type: 'warning',
    });
    return;
  }

  await saveTextFile(
    csvFilename(deck.name),
    questionsToCsv(deck.questions),
    'text/csv',
    `${deck.name} CSV`,
  );
}

function wireDeckCsvButton(deck) {
  const btn = document.getElementById('exportDeckCsvBtn');
  if (!btn) return;

  const count = deck && Array.isArray(deck.questions) ? deck.questions.length : 0;
  btn.disabled = count === 0;
  btn.onclick = () => exportDeckCsv(deck);
}

function wireDeckImportButton(deck) {
  const btn = document.getElementById('importDeckCsvBtn');
  const input = document.getElementById('deckCsvFileInput');
  if (!btn || !input || !deck) return;

  btn.onclick = () => {
    input.value = '';
    input.dataset.deckId = deck.id;
    input.click();
  };

  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const target = allDecks.find((item) => item.id === input.dataset.deckId) || deck;
    handleDeckCsvImport(target, file);
    input.value = '';
  };
}

// Append CSV questions to a deck the user already has. Rows that exactly match
// a question in that deck (normalized EN + TL) are skipped, and so are rows
// missing either side. Duplicates across different decks stay allowed.
async function handleDeckCsvImport(deck, file) {
  if (!deck || !file) return;

  let text = '';
  try {
    text = await file.text();
  } catch (error) {
    showAlertModal({ title: 'Could Not Read File', message: 'AnoNga could not read that CSV file. Try again.', type: 'error' });
    return;
  }

  let rows = [];
  try {
    rows = parseCsv(text);
  } catch (error) {
    showAlertModal({ title: 'Parse Error', message: 'Error parsing CSV: ' + error.message, type: 'error' });
    return;
  }

  if (rows.length < 2) {
    showAlertModal({ title: 'Invalid CSV', message: 'CSV file must have a header row and at least one question.', type: 'error' });
    return;
  }

  const parsed = csvRowsToQuestions(rows);
  if (parsed.length === 0) {
    showAlertModal({ title: 'No Questions Found', message: 'No valid questions found in this CSV file.', type: 'warning' });
    return;
  }

  ensureQuestionIdsForDeck(deck);
  const existing = Array.isArray(deck.questions) ? deck.questions : [];
  const seen = new Set(
    existing.map((question) => (
      `${(question && question.en || '').trim().toLowerCase()}|${(question && question.tl || '').trim().toLowerCase()}`
    )),
  );

  const additions = [];
  let skipped = 0;
  parsed.forEach((question) => {
    const en = String(question.en || '').trim();
    const tl = String(question.tl || '').trim();
    if (!en || !tl) {
      skipped += 1;
      return;
    }
    const key = `${en.toLowerCase()}|${tl.toLowerCase()}`;
    if (seen.has(key)) {
      skipped += 1;
      return;
    }
    seen.add(key);
    additions.push({ ...question, en, tl });
  });

  if (additions.length === 0) {
    showAlertModal({
      title: 'No New Questions',
      message: `Every row in this file already exists in "${deck.name}" or is incomplete.`,
      type: 'info',
    });
    return;
  }

  const confirmed = await showConfirmModal({
    title: 'Import questions?',
    description: `Add ${additions.length} ${additions.length === 1 ? 'question' : 'questions'} to "${deck.name}".`,
    warning: skipped > 0
      ? `${skipped} ${skipped === 1 ? 'row' : 'rows'} will be skipped because ${skipped === 1 ? 'it duplicates an existing question or is incomplete' : 'they duplicate an existing question or are incomplete'}.`
      : '',
    confirmText: 'Import',
    cancelText: 'Cancel',
    isDanger: false,
  });
  if (!confirmed) return;

  const stamp = Date.now();
  const newQuestions = additions.map((question, index) => ({
    ...question,
    id: `${deck.id}_q${stamp}_${index}`,
  }));

  const previousQuestions = deck.questions;
  const previousCount = deck.count;
  deck.questions = existing.concat(newQuestions);
  deck.count = deck.questions.length;

  if (!saveDeckQuestions(deck)) {
    deck.questions = previousQuestions;
    deck.count = previousCount;
    notifySaveFailure();
    return;
  }

  refreshDeckCounts();
  renderCollectionsTab();
  renderDecksList();

  if (currentDeck && currentDeck.id === deck.id) {
    renderQuestionsPreview();
    refreshCurrentDeckSession(deck);
  }

  const countEl = document.getElementById('infoDeckCount');
  if (countEl) {
    countEl.textContent = `${questionCountLabel(deck.count || 0)} in this deck`;
  }

  showToast(
    `Imported ${newQuestions.length} ${newQuestions.length === 1 ? 'question' : 'questions'}${skipped > 0 ? `, skipped ${skipped}` : ''}.`,
    'success',
  );
}

// Override native alert and confirm with custom implementations
// (Keeps backward compat for any remaining calls)
const _nativeAlert = window.alert;
const _nativeConfirm = window.confirm;

window.alert = function(message) {
  // For simple messages, use toast
  showToast(String(message), 'info', 4000);
};

window.confirm = function(message) {
  // This is a sync fallback - shouldn't be used in new code
  console.warn('Native confirm() called - should use showConfirmModal() instead');
  return _nativeConfirm(message);
};

window.deleteDeck = deleteDeck;

function visibleDeckCard(deckId) {
  return Array.from(document.querySelectorAll('.folder-card[data-deck-id]'))
    .find((card) => card.dataset.deckId === deckId && card.getClientRects().length > 0) || null;
}

function animateDeckRemoval(deckId) {
  if (prefersReducedMotion()) return Promise.resolve();
  const card = visibleDeckCard(deckId);
  if (!card) return Promise.resolve();
  card.classList.add('is-deleting');
  card.style.pointerEvents = 'none';
  return new Promise((resolve) => window.setTimeout(resolve, 260));
}

async function deleteDeck(deckId) {
  const deck = allDecks.find((item) => item.id === deckId);
  if (!deck) return;
  if (deck.isDefault) {
    showAlertModal({ title: 'Cannot Delete', message: 'Default decks cannot be deleted.', type: 'warning' });
    return;
  }

  const confirmed = await showConfirmModal({
    title: 'Delete this collection?',
    description: `You're about to delete "${deck.name}".`,
    warning: 'The collection and its questions will be removed. You can undo this for a few seconds.',
    confirmText: 'Delete collection',
    cancelText: 'Cancel',
    isDanger: true,
  });

  if (!confirmed) return;

  // Let the folder itself leave the screen before the data disappears.
  await animateDeckRemoval(deckId);

  const deletedIndex = allDecks.findIndex((item) => item.id === deckId);
  const wasImported = Boolean(deck.isImported || String(deck.id).startsWith('imported_'));

  try {
    const nextDecks = allDecks.filter((item) => item.id !== deckId);

    // Write storage before mutating the UI so a failed write cannot look like
    // a successful deletion.
    const okCustom = writeJson(CUSTOM_DECKS_KEY, customDecksFrom(nextDecks));
    const okImported = writeJson(
      IMPORTED_DECKS_KEY,
      readJsonArray(IMPORTED_DECKS_KEY).filter((item) => item && item.id !== deckId),
    );

    const themeMap = readJson(DECK_THEMES_KEY, {});
    const deletedTheme = themeMap && typeof themeMap === 'object' && !Array.isArray(themeMap)
      ? themeMap[deckId]
      : undefined;
    if (themeMap && typeof themeMap === 'object' && !Array.isArray(themeMap)) {
      delete themeMap[deckId];
    }
    const okThemes = writeJson(DECK_THEMES_KEY, themeMap && typeof themeMap === 'object' ? themeMap : {});

    const overrides = readJson(DECK_OVERRIDES_KEY, {});
    const deletedOverride = overrides && typeof overrides === 'object' && !Array.isArray(overrides)
      ? overrides[deckId]
      : undefined;
    if (overrides && typeof overrides === 'object' && !Array.isArray(overrides)) {
      delete overrides[deckId];
    }
    const okOverrides = writeJson(DECK_OVERRIDES_KEY, overrides && typeof overrides === 'object' ? overrides : {});

    // Drop the folder colour too, so a future deck that reuses the id cannot
    // inherit it. Undo puts it back with the deck.
    const folderColors = readFolderColorMap();
    const deletedFolderColor = folderColors[deckId];
    if (Object.prototype.hasOwnProperty.call(folderColors, deckId)) {
      delete folderColors[deckId];
    }
    const okFolderColors = writeFolderColorMap(folderColors);

    let okHandmade = true;
    if (deck.isHandmade || deck.id === 'handmade') {
      okHandmade = writeJson(HANDMADE_KEY, []);
    }

    if (!okCustom || !okImported || !okThemes || !okOverrides || !okFolderColors || !okHandmade) {
      notifySaveFailure();
      return;
    }

    allDecks = nextDecks;

    if (currentDeck && currentDeck.id === deckId) {
      currentDeck = null;
      goBack();
    }

    goToDestination('decks');
    clearSessionProgress(deckId);
    showToast(`Deleted "${deck.name}".`, 'success', 6000, {
      label: 'Undo',
      onClick: () => restoreDeletedDeck({
        deck,
        index: deletedIndex,
        theme: deletedTheme,
        override: deletedOverride,
        folderColor: deletedFolderColor,
        wasImported,
      }),
    });
  } catch (error) {
    console.error('Delete failed:', error);
    showAlertModal({ title: 'Delete Failed', message: 'Failed to delete the collection. Please try again.', type: 'error' });
  }
}

function restoreDeletedDeck(snapshot) {
  if (!snapshot || !snapshot.deck) return;
  const { deck, index, theme, override, folderColor, wasImported } = snapshot;
  if (allDecks.some((item) => item.id === deck.id)) return;

  // A new deck may have taken the same name during the undo window.
  if (findDeckByName(deck.name, deck.id)) {
    showToast(`Cannot restore "${deck.name}": that name is now in use.`, 'error');
    return;
  }

  const insertAt = Math.max(0, Math.min(Number(index) || 0, allDecks.length));
  allDecks.splice(insertAt, 0, deck);

  const deckListOk = wasImported
    ? writeJson(
        IMPORTED_DECKS_KEY,
        allDecks.filter((item) => item && (item.isImported || String(item.id).startsWith('imported_'))),
      )
    : writeJson(CUSTOM_DECKS_KEY, customDecksFrom(allDecks));

  let themeOk = true;
  if (theme !== undefined) {
    const themeMap = readJson(DECK_THEMES_KEY, {});
    if (themeMap && typeof themeMap === 'object' && !Array.isArray(themeMap)) {
      themeMap[deck.id] = theme;
      themeOk = writeJson(DECK_THEMES_KEY, themeMap);
    }
  }

  let overrideOk = true;
  if (override !== undefined) {
    const overrides = readJson(DECK_OVERRIDES_KEY, {});
    if (overrides && typeof overrides === 'object' && !Array.isArray(overrides)) {
      overrides[deck.id] = override;
      overrideOk = writeJson(DECK_OVERRIDES_KEY, overrides);
    }
  }

  let folderColorOk = true;
  if (folderColor !== undefined) {
    folderColorOk = rememberFolderColor(deck.id, folderColor);
  }

  if (!deckListOk || !themeOk || !overrideOk || !folderColorOk) {
    allDecks = allDecks.filter((item) => item.id !== deck.id);
    notifySaveFailure();
    return;
  }

  refreshDeckCounts();
  renderCollectionsTab();
  renderDecksList();
  showToast(`Restored "${deck.name}".`, 'success');
}

function refreshCollectionCounts() {
  const favoritesCount = document.getElementById('favoritesCount');
  if (favoritesCount) {
    const saved = getFavorites().length;
    favoritesCount.textContent = saved ? `${saved} saved` : 'Hearted by you';
  }

  const handmadeCount = document.getElementById('handmadeCount');
  if (handmadeCount) {
    const written = readJsonArray(HANDMADE_KEY).length;
    handmadeCount.textContent = written ? `${written} written` : 'Written by you';
  }

  const homeCustomCount = document.getElementById('homeCustomCount');
  if (homeCustomCount) {
    const made = allDecks.filter((deck) => !deck.isDefault && !deck.isHandmade).length;
    homeCustomCount.textContent = made ? `${made} ${made === 1 ? 'collection' : 'collections'}` : 'Everything you\'ve made';
  }
}

function renderCollectionsTab() {
  const customDecksList = document.getElementById('customDecksList');
  if (!customDecksList) return;

  refreshCollectionCounts();

  const customDecks = allDecks.filter((deck) => !deck.isDefault && !deck.isHandmade);

  customDecksList.innerHTML = customDecks.length
    ? customDecks.map((deck, idx) => renderFolderCard(deck, idx)).join('')
    : '<p class="collections-empty">Nothing here yet. Generate a deck, or write your own questions.</p>';
  renderAllIcons();
  bindFolderCards(customDecksList);
}


function toggleLanguageHome() {
  currentLanguage = currentLanguage === 'en' ? 'tl' : 'en';
  setLanguage(currentLanguage);
  updateLanguageButtons();
  // The featured card and previews are new home surfaces, so refresh the copy
  // in place instead of waiting for the next tab change.
  renderHomeScreen();
}

function updateLanguageButtons() {
  const homeBtn = document.getElementById('langToggleHome');
  const playBtn = document.getElementById('langTogglePlay');
  const text = currentLanguage === 'en' ? 'EN / TL' : 'TL / EN';

  if (homeBtn) homeBtn.textContent = text;
  if (playBtn) playBtn.textContent = text;
}

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------

const appearanceMedia = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null;

function readAppearancePreference() {
  const value = localStorage.getItem(APPEARANCE_KEY);
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
}

function readSettingFlag(key, fallback) {
  const value = localStorage.getItem(key);
  if (value === null) return fallback;
  return value === 'true';
}

function writeSetting(key, value) {
  try {
    localStorage.setItem(key, String(value));
    return true;
  } catch (error) {
    console.warn('Could not save setting:', error);
    return false;
  }
}

function resolvedAppearance() {
  const preference = readAppearancePreference();
  if (preference === 'system') {
    return appearanceMedia && appearanceMedia.matches ? 'dark' : 'light';
  }
  return preference;
}

// Dark mode is a document-level attribute so every screen, modal and toast can
// restyle from the same token set. The choice is device state, not user content,
// so it is not part of the backup.
function applyAppearance() {
  const appearance = resolvedAppearance();
  const root = document.documentElement;

  // Crossfade the token swap after the first paint. On launch there is nothing
  // to fade from, so the first application stays instant and flicker-free.
  if (appearanceSwitched && !prefersReducedMotion()) {
    root.classList.add('is-appearance-switching');
    window.clearTimeout(appearanceSwitchTimer);
    appearanceSwitchTimer = window.setTimeout(() => {
      root.classList.remove('is-appearance-switching');
    }, 320);
  }
  appearanceSwitched = true;

  root.dataset.appearance = appearance;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', appearance === 'dark' ? '#17231f' : '#263d32');
  refreshFolderSurfaces();
  if (folderColorTargetId) syncFolderColorControls();
}

// Navigation skins are classes on the root so the bottom bar and the Back keys
// can read one switch, while the deck, card and folder palettes stay exactly as
// they are.
function markNavThemeChange() {
  if (prefersReducedMotion()) return;
  // The transition lives on this helper class, so a launch paints the chosen
  // style straight away and only a live switch crossfades.
  const root = document.documentElement;
  root.classList.add('is-nav-theme-changing');
  window.clearTimeout(navThemeSwitchTimer);
  navThemeSwitchTimer = window.setTimeout(() => {
    root.classList.remove('is-nav-theme-changing');
  }, 380);
}

function applyGlassNav({ animate = false } = {}) {
  if (animate) markNavThemeChange();
  const enabled = readSettingFlag(GLASS_NAV_KEY, false);
  document.documentElement.classList.toggle('is-glass-nav', enabled);
}

// Icon-only navigation drops the text labels. They stay in the markup and in
// the accessibility tree, so every destination keeps its name; only the painted
// text goes. The bar keeps its size and the icons keep their places, so nothing
// on the page shifts when the option is switched.
function applyIconOnlyNav() {
  const enabled = readSettingFlag(ICON_ONLY_NAV_KEY, false);
  document.documentElement.classList.toggle('is-icon-only-nav', enabled);
}

function updateSettingsControls() {
  const appearance = readAppearancePreference();
  document.querySelectorAll('#appearanceGroup [data-appearance]').forEach((button) => {
    const active = button.dataset.appearance === appearance;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-checked', String(active));
  });

  const shuffleToggle = document.getElementById('shuffleOnOpenToggle');
  if (shuffleToggle) shuffleToggle.checked = readSettingFlag(SHUFFLE_ON_OPEN_KEY, false);

  const resumeToggle = document.getElementById('resumePromptToggle');
  if (resumeToggle) resumeToggle.checked = readSettingFlag(RESUME_ON_OPEN_KEY, true);

  const glassToggle = document.getElementById('glassNavToggle');
  if (glassToggle) glassToggle.checked = readSettingFlag(GLASS_NAV_KEY, false);

  const iconOnlyToggle = document.getElementById('iconOnlyNavToggle');
  if (iconOnlyToggle) iconOnlyToggle.checked = readSettingFlag(ICON_ONLY_NAV_KEY, false);

  const versionEl = document.getElementById('settingsVersion');
  if (versionEl) versionEl.textContent = APP_VERSION;
}

function openSettingsModal() {
  goToDestination('settings');
}

function chooseAppearance(appearance) {
  if (!['light', 'dark', 'system'].includes(appearance)) return;
  if (!writeSetting(APPEARANCE_KEY, appearance)) {
    notifySaveFailure();
    return;
  }
  applyAppearance();
  updateSettingsControls();
}

// ---------------------------------------------------------------------------
// DECK FOLDERS
// ---------------------------------------------------------------------------

// Built-in folders get a curated default colour. Every one of them can be
// recoloured; the colour map overrides this default per folder id.
const FOLDER_LOOKS = {
  'getting-to-know': { color: '#c9846f', tab: 'Solo' },
  'in-relationship': { color: '#6b4fa0', tab: 'Together' },
  'friends': { color: '#6f8d6a', tab: 'Friends' },
  'faith-life': { color: '#2f5d46', tab: 'Faith' },
  'fun-games': { color: '#d07a3a', tab: 'Fun' },
};

const COLLECTION_FOLDER_ACCENTS = {
  solo: '#c9846f',
  together: '#6b4fa0',
  friends: '#6f8d6a',
  handmade: '#2f6f6b',
  mixed: '#3a7ca5',
};

// Small proportional differences stop the library reading as a repeated card.
const FOLDER_TAB_WIDTHS = [46, 58, 52, 64, 49];
const FOLDER_TAB_OFFSETS = [16, 24, 18, 13, 26];

function folderLookForDeck(deck) {
  const known = FOLDER_LOOKS[deck.id];
  const tab = known
    ? known.tab
    : (deck.isImported ? 'Imported' : 'Custom');
  return { tab };
}

function readFolderColorMap() {
  const raw = readJson(FOLDER_COLORS_KEY, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const colors = {};
  Object.keys(raw).forEach((id) => {
    if (id && isFolderHexColor(raw[id])) colors[id] = normalizeHexColor(raw[id]);
  });
  return colors;
}

function writeFolderColorMap(colors) {
  return writeJson(FOLDER_COLORS_KEY, colors || {});
}

function deckForFolder(id) {
  return allDecks.find((deck) => deck && deck.id === id) || null;
}

function colorForFolder(id) {
  const saved = readFolderColorMap()[id];
  if (isFolderHexColor(saved)) return saved;

  const deck = deckForFolder(id);
  if (deck && deck.isDefault && FOLDER_LOOKS[deck.id]) return FOLDER_LOOKS[deck.id].color;
  return normalizeHexColor(defaultFolderColor(id, deck));
}

function folderInlineStyle(id) {
  return folderStyleVars(colorForFolder(id), resolvedAppearance());
}

function applyFolderVariables(element, id) {
  if (!element) return;
  const properties = folderCssProperties(colorForFolder(id), resolvedAppearance());
  Object.keys(properties).forEach((property) => {
    element.style.setProperty(property, properties[property]);
  });
}

function rememberFolderColor(id, color) {
  if (!id || !isFolderHexColor(color)) return false;
  const colors = readFolderColorMap();
  colors[id] = normalizeHexColor(color);
  return writeFolderColorMap(colors);
}

function folderIconFor(deck) {
  if (!deck) return 'folder';
  if (deck.isHandmade || deck.id === 'handmade') return 'pencil';
  if (deck.isImported) return 'upload';
  if (deck.generated) return 'sparkles';
  if (deck.isDefault) return 'book';
  return 'folder';
}

function getVisibleDecks(collection = 'all') {
  return allDecks.filter((deck) => {
    if (!deck || deck.isHandmade || deck.id === 'handmade') return false;
    return collection === 'all' || deck.collection === collection;
  });
}

function folderMenuButton(id, name) {
  return `
    <button class="folder-more" type="button" data-folder-menu="${escapeHtml(id)}" aria-label="Options for ${escapeHtml(name)}">
      <span class="icon-wrapper" data-icon="more-horizontal"></span>
    </button>
  `;
}

function renderFolderCard(deck, idx) {
  const count = Array.isArray(deck.questions) ? deck.questions.length : (deck.count || 0);
  const look = folderLookForDeck(deck);
  const lookLabel = cardThemeLabel(deck);
  const tabWidth = FOLDER_TAB_WIDTHS[idx % FOLDER_TAB_WIDTHS.length];
  const tabOffset = FOLDER_TAB_OFFSETS[idx % FOLDER_TAB_OFFSETS.length];
  const description = deck.description || 'A collection of questions.';
  const icon = folderIconFor(deck);
  const highlightClass = deck.id === highlightDeckId
    ? (highlightDeckKind === 'updated' ? ' is-updated' : ' is-created')
    : '';
  if (deck.id === highlightDeckId) highlightDeckId = null;
  return `
    <div class="folder-card${highlightClass}" data-deck-id="${escapeHtml(deck.id)}" data-folder-id="${escapeHtml(deck.id)}"
         role="button" tabindex="0"
         aria-label="Open ${escapeHtml(deck.name)}, ${questionCountLabel(count)}"
         style="${folderInlineStyle(deck.id)}; --tab-w: ${tabWidth}%; --tab-x: ${tabOffset}px; --i: ${idx};">
      <span class="folder-tab" aria-hidden="true"><span>${escapeHtml(look.tab)}</span></span>
      <div class="folder-body">
        <div class="folder-top">
          <span class="folder-icon icon-wrapper" data-icon="${icon}" aria-hidden="true"></span>
          <span class="folder-top-right">
            <span class="folder-count">${questionCountLabel(count)}</span>
            ${folderMenuButton(deck.id, deck.name)}
          </span>
        </div>
        <div class="folder-title">${escapeHtml(deck.name)}</div>
        <p class="folder-desc">${escapeHtml(description)}</p>
        <div class="folder-foot">
          <span class="folder-category">${escapeHtml(lookLabel)}</span>
          <span class="folder-open">Open <span class="icon-wrapper" data-icon="arrow-right"></span></span>
        </div>
      </div>
    </div>
  `;
}

function bindFolderCards(container) {
  if (!container) return;
  container.querySelectorAll('.folder-card').forEach((card) => {
    const open = () => {
      const deck = allDecks.find((item) => item.id === card.dataset.deckId);
      if (deck) startDeckSession(deck, { origin: captureDeckOrigin(card) });
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });

    // The folder's contextual control keeps details, colour, and delete in one
    // predictable place without turning the card itself into a menu trigger.
    const more = card.querySelector('.folder-more');
    if (more) {
      more.addEventListener('click', (event) => {
        event.stopPropagation();
        openFolderActions(card.dataset.deckId);
      });
    }
  });
}

const SYNTHETIC_FOLDER_NAMES = {
  favorites: 'Favorites',
  handmade: 'Handmade',
  collections: 'Your collections',
};

function folderDisplayName(id) {
  const deck = deckForFolder(id);
  if (deck) return deck.name;
  return SYNTHETIC_FOLDER_NAMES[id] || 'Folder';
}

function defaultColorForFolder(id) {
  const deck = deckForFolder(id);
  if (deck && deck.isDefault && FOLDER_LOOKS[id]) return FOLDER_LOOKS[id].color;
  return normalizeHexColor(defaultFolderColor(id, deck));
}

// Keep every folder surface in step with the current theme. The base colour is
// unchanged; only the rendered fill/ink pair is recomputed.
function refreshFolderSurfaces() {
  document.querySelectorAll('[data-folder-id]').forEach((element) => {
    applyFolderVariables(element, element.dataset.folderId);
  });
}

function folderPreviewMarkup(name, color, count = 0) {
  return `
    <div class="folder-card folder-card--preview" style="${folderStyleVars(color, resolvedAppearance())}; --tab-w: 56%; --tab-x: 16px;" aria-hidden="true">
      <span class="folder-tab"><span>Folder</span></span>
      <div class="folder-body">
        <div class="folder-top">
          <span class="folder-icon icon-wrapper" data-icon="folder"></span>
          <span class="folder-top-right"><span class="folder-count">${questionCountLabel(count)}</span></span>
        </div>
        <div class="folder-title">${escapeHtml(name)}</div>
        <p class="folder-desc">A little question to bring us closer.</p>
        <div class="folder-foot">
          <span class="folder-category">Collection</span>
          <span class="folder-open">Open <span class="icon-wrapper" data-icon="arrow-right"></span></span>
        </div>
      </div>
    </div>
  `;
}

function folderItemCount(id) {
  if (id === 'favorites') return getFavorites().length;
  if (id === 'handmade') return readJsonArray(HANDMADE_KEY).length;
  if (id === 'collections') {
    return allDecks.filter((deck) => deck && !deck.isDefault && !deck.isHandmade).length;
  }
  const deck = deckForFolder(id);
  if (!deck) return 0;
  return Array.isArray(deck.questions) ? deck.questions.length : (deck.count || 0);
}

function openFolderActions(id) {
  if (!id) return;
  folderActionTargetId = id;

  const deck = deckForFolder(id);
  const title = document.getElementById('folderMenuTitle');
  const subtitle = document.getElementById('folderMenuSubtitle');
  const actions = document.getElementById('folderMenuActions');
  const modal = document.getElementById('folderMenuModal');
  if (!actions || !modal) return;

  if (title) title.textContent = folderDisplayName(id);
  if (subtitle) {
    const count = deck
      ? (Array.isArray(deck.questions) ? deck.questions.length : (deck.count || 0))
      : 0;
    subtitle.textContent = deck ? questionCountLabel(count) : 'Saved collection';
  }

  const canEdit = Boolean(deck && !deck.isDefault && !deck.isHandmade);
  actions.innerHTML = `
    <button class="folder-menu-item" type="button" data-folder-action="open">
      <span class="icon-wrapper" data-icon="folder"></span><span>Open folder</span>
    </button>
    <button class="folder-menu-item" type="button" data-folder-action="color">
      <span class="icon-wrapper" data-icon="sparkles"></span><span>Folder colour</span>
    </button>
    ${canEdit ? `
    <button class="folder-menu-item" type="button" data-folder-action="edit">
      <span class="icon-wrapper" data-icon="pencil"></span><span>Edit details</span>
    </button>
    <button class="folder-menu-item folder-menu-item--danger" type="button" data-folder-action="delete">
      <span class="icon-wrapper" data-icon="trash"></span><span>Delete folder</span>
    </button>` : ''}
  `;
  renderAllIcons();

  actions.querySelectorAll('[data-folder-action]').forEach((button) => {
    button.addEventListener('click', () => handleFolderAction(button.dataset.folderAction));
  });

  modal.classList.remove('hidden');
}

function closeFolderMenu() {
  const modal = document.getElementById('folderMenuModal');
  if (modal) modal.classList.add('hidden');
}

function handleFolderAction(action) {
  const id = folderActionTargetId;
  if (!id) return;
  const deck = deckForFolder(id);
  closeFolderMenu();

  if (action === 'open') {
    if (deck) {
      window.viewDeckDetails(id);
    } else if (id === 'favorites') {
      openFavoritesView();
    } else if (id === 'handmade') {
      openHandmadeView();
    } else {
      switchTab('collections');
    }
    return;
  }

  if (action === 'color') {
    openFolderColorEditor(id);
    return;
  }

  if (action === 'edit' && deck && !deck.isDefault) {
    openEditCollectionModal(id);
    return;
  }

  if (action === 'delete' && deck && !deck.isDefault) {
    deleteDeck(id);
  }
}

function openFolderColorEditor(id) {
  if (!id) return;
  folderColorTargetId = id;
  folderColorDraft = colorForFolder(id);
  renderFolderColorEditor();
  const modal = document.getElementById('folderColorModal');
  if (modal) modal.classList.remove('hidden');
}

function closeFolderColorEditor() {
  const modal = document.getElementById('folderColorModal');
  if (modal) modal.classList.add('hidden');
  folderColorTargetId = null;
}

function renderFolderColorEditor() {
  const title = document.getElementById('folderColorTitle');
  if (title) title.textContent = `Colour for ${folderDisplayName(folderColorTargetId)}`;

  const swatches = document.getElementById('folderColorSwatches');
  if (swatches) {
    const appearance = resolvedAppearance();
    swatches.innerHTML = FOLDER_COLOR_PRESETS.map((preset) => {
      const active = preset.base === normalizeHexColor(folderColorDraft);
      const fill = folderCssProperties(preset.base, appearance)['--folder-fill'];
      return `
        <button type="button" class="folder-swatch${active ? ' is-active' : ''}"
                data-folder-swatch="${preset.base}" role="radio" aria-checked="${active}"
                aria-label="${preset.name}" title="${preset.name}" style="--swatch-fill: ${fill};">
          <span></span>
        </button>
      `;
    }).join('');

    swatches.querySelectorAll('[data-folder-swatch]').forEach((button) => {
      button.addEventListener('click', () => {
        folderColorDraft = normalizeHexColor(button.dataset.folderSwatch);
        syncFolderColorControls();
      });
    });
  }

  const custom = document.getElementById('folderColorCustomInput');
  if (custom) custom.value = normalizeHexColor(folderColorDraft);

  syncFolderColorControls();
}

// Refresh the preview and selected-swatch state without rebuilding the modal.
function syncFolderColorControls() {
  const wrap = document.getElementById('folderColorPreviewWrap');
  if (wrap) {
    wrap.innerHTML = folderPreviewMarkup(
      folderDisplayName(folderColorTargetId),
      folderColorDraft,
      folderItemCount(folderColorTargetId),
    );
    renderAllIcons();
  }

  const current = normalizeHexColor(folderColorDraft);
  document.querySelectorAll('[data-folder-swatch]').forEach((button) => {
    const active = normalizeHexColor(button.dataset.folderSwatch) === current;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-checked', String(active));
  });

  const custom = document.getElementById('folderColorCustomInput');
  if (custom && custom.value.toLowerCase() !== current) custom.value = current;
}

function saveFolderColor() {
  const id = folderColorTargetId;
  if (!id) return;
  const color = normalizeHexColor(folderColorDraft);

  // Custom and imported decks keep the colour on the deck record too, so the
  // backup file and the deck editor agree with the folder map.
  const deck = deckForFolder(id);
  if (deck && (deck.isCustom || deck.isImported)) {
    const previous = deck.color;
    deck.color = color;
    if (!persistDeckEdit(deck)) {
      deck.color = previous;
      notifySaveFailure();
      return;
    }
  }

  if (!rememberFolderColor(id, color)) {
    notifySaveFailure();
    return;
  }

  closeFolderColorEditor();
  refreshFolderSurfaces();
  renderFeaturedCard();
  renderHomeDeckPreview();
  renderDecksList();
  renderCollectionsTab();
  showToast('Folder colour updated.', 'success');
}


function renderHomeScreen() {
  refreshFolderSurfaces();
  renderFeaturedCard();
  renderHomeDeckPreview();
  refreshCollectionCounts();
  applySearch();
}

function renderFeaturedCard() {
  const wrap = document.getElementById('featuredDeck');
  if (!wrap) return;

  let lastDeckId = null;
  try {
    lastDeckId = localStorage.getItem(LAST_DECK_KEY);
  } catch (error) {
    lastDeckId = null;
  }

  const decks = getVisibleDecks('all');
  const playable = decks.filter((item) => Array.isArray(item.questions) && item.questions.length > 0);
  const lastPlayed = playable.find((item) => item.id === lastDeckId);
  const deck = lastPlayed || playable[0] || decks[0];

  if (!deck) {
    wrap.innerHTML = '';
    return;
  }

  ensureQuestionIdsForDeck(deck);
  const questions = Array.isArray(deck.questions) ? deck.questions : [];
  const question = questions[0];
  const copy = question
    ? (currentLanguage === 'tl' ? (question.tl || question.en) : (question.en || question.tl))
    : (deck.description || 'A collection of questions.');
  const accent = folderCssProperties(colorForFolder(deck.id), resolvedAppearance())['--folder-fill'];
  const count = questions.length || deck.count || 0;
  const kicker = lastDeckId === deck.id ? 'Pick up where you left off' : 'A deck for tonight';

  wrap.innerHTML = `
    <div class="featured-card" data-deck-id="${escapeHtml(deck.id)}" role="button" tabindex="0"
         aria-label="Open ${escapeHtml(deck.name)}" style="--featured-accent: ${accent};">
      <div class="featured-copy">
        <p class="featured-eyebrow">${kicker}</p>
        <h3 class="featured-title">${escapeHtml(deck.name)}</h3>
        <p class="featured-question">${escapeHtml(copy)}</p>
        <span class="featured-cta">Open deck <span class="icon-wrapper" data-icon="arrow-right"></span></span>
      </div>
      <div class="featured-mark" aria-hidden="true">
        <strong>${count}</strong>
        <span>${count === 1 ? 'card' : 'cards'}</span>
      </div>
    </div>
  `;
  renderAllIcons();

  const card = wrap.querySelector('.featured-card');
  if (!card) return;
  const open = () => {
    const target = allDecks.find((item) => item.id === card.dataset.deckId);
    if (target) startDeckSession(target, { origin: captureDeckOrigin(card) });
  };
  card.addEventListener('click', open);
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });
}

function renderHomeDeckPreview() {
  const preview = document.getElementById('homeDeckPreview');
  if (!preview) return;

  // Entrance motion belongs to the first paint only. Returning to Home later
  // must not replay it for every folder.
  const homeTab = document.getElementById('homeTab');
  if (homeEntrancePlayed && homeTab) homeTab.classList.add('is-settled');

  // Every deck stays reachable from Home. Generated and saved decks come first
  // so a deck made in the Add flow is visible without opening My Decks.
  const decks = orderHomeDecks(getVisibleDecks('all'));
  preview.innerHTML = decks.length
    ? decks.map((deck, idx) => renderFolderCard(deck, idx)).join('')
    : '<p class="home-empty">Your first deck will appear here.</p>';
  renderAllIcons();
  bindFolderCards(preview);

  if (!homeEntrancePlayed) {
    homeEntrancePlayed = true;
    window.clearTimeout(homeSettledTimer);
    homeSettledTimer = window.setTimeout(() => homeTab?.classList.add('is-settled'), 700);
  }
}

function renderDecksList() {
  const list = document.getElementById('decksList');
  if (!list) {
    console.error('decksList element not found');
    return;
  }

  const visibleDecks = getVisibleDecks(currentCollection);
  const html = visibleDecks.map((deck, idx) => renderFolderCard(deck, idx)).join('');

  const decksTab = document.getElementById('decksTab');
  if (decksEntrancePlayed && decksTab) decksTab.classList.add('is-settled');

  list.innerHTML = html || `
    <div class="decks-empty">
      <span class="decks-empty-icon icon-wrapper" data-icon="folder"></span>
      <h3>No decks here yet</h3>
      <p>Create a folder, or bring your own questions in from a CSV.</p>
      <button type="button" class="btn btn-primary" data-create-deck>Create a deck</button>
    </div>
  `;
  renderAllIcons();
  bindFolderCards(list);

  if (!decksEntrancePlayed) {
    decksEntrancePlayed = true;
    window.clearTimeout(decksSettledTimer);
    decksSettledTimer = window.setTimeout(() => decksTab?.classList.add('is-settled'), 700);
  }

  const emptyCreate = list.querySelector('[data-create-deck]');
  if (emptyCreate) emptyCreate.addEventListener('click', openCreateDeckModal);
}

// ---------------------------------------------------------------------------
// SEARCH DECKS AND QUESTIONS
// ---------------------------------------------------------------------------

function normalizeSearchQuery(value) {
  return String(value || '').trim().toLowerCase();
}

function getSearchableDecks() {
  let handmadeDeck = allDecks.find((deck) => deck.id === 'handmade');
  const handmadeQuestions = readJsonArray(HANDMADE_KEY);
  if (!handmadeDeck && handmadeQuestions.length > 0) {
    handmadeDeck = {
      id: 'handmade',
      name: 'Handmade',
      description: 'Questions you wrote',
      collection: 'handmade',
      questions: [],
      count: 0,
      color: DEFAULT_DECK_COLOR,
      isHandmade: true,
    };
    allDecks.push(handmadeDeck);
  }
  if (handmadeDeck) {
    handmadeDeck.questions = handmadeQuestions;
    ensureQuestionIdsForDeck(handmadeDeck);
    handmadeDeck.count = handmadeDeck.questions.length;
  }
  return allDecks;
}

function applySearch() {
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');
  const clearBtn = document.getElementById('clearSearchBtn');
  const collectionTabs = document.querySelector('.collection-tabs');
  const decksContainer = document.querySelector('.decks-container');
  if (!input || !results || !collectionTabs || !decksContainer) return;

  const query = normalizeSearchQuery(input.value);
  if (clearBtn) clearBtn.classList.toggle('hidden', !query);

  if (!query) {
    results.classList.add('hidden');
    results.innerHTML = '';
    collectionTabs.classList.remove('hidden');
    decksContainer.classList.remove('hidden');
    return;
  }

  collectionTabs.classList.add('hidden');
  decksContainer.classList.add('hidden');
  results.classList.remove('hidden');
  results.innerHTML = renderSearchResults(query);
  wireSearchResults();
}

function renderSearchResults(query) {
  const deckMatches = [];
  const questionMatches = [];
  const MAX_QUESTION_RESULTS = 60;

  getSearchableDecks().forEach((deck) => {
    if (!deck) return;
    const name = String(deck.name || '').toLowerCase();
    const description = String(deck.description || '').toLowerCase();
    if (name.includes(query) || description.includes(query)) {
      deckMatches.push(deck);
    }
    (Array.isArray(deck.questions) ? deck.questions : []).forEach((question) => {
      const en = String(question.en || '').toLowerCase();
      const tl = String(question.tl || '').toLowerCase();
      if (en.includes(query) || tl.includes(query)) {
        questionMatches.push({ deck, question });
      }
    });
  });

  if (deckMatches.length === 0 && questionMatches.length === 0) {
    return `<div class="search-empty">No decks or questions match "${escapeHtml(query)}".</div>`;
  }

  let html = '';

  if (deckMatches.length > 0) {
    html += '<div class="search-group"><h3 class="section-title">DECKS</h3>';
    html += deckMatches.map((deck) => {
      const count = Array.isArray(deck.questions) ? deck.questions.length : (deck.count || 0);
      return `
        <button class="search-result-item" type="button" data-deck-id="${escapeHtml(deck.id)}">
          <span class="search-result-title">${escapeHtml(deck.name)}</span>
          <span class="search-result-meta">${questionCountLabel(count)}</span>
        </button>
      `;
    }).join('');
    html += '</div>';
  }

  if (questionMatches.length > 0) {
    const visible = questionMatches.slice(0, MAX_QUESTION_RESULTS);
    html += '<div class="search-group"><h3 class="section-title">QUESTIONS</h3>';
    html += visible.map(({ deck, question }) => `
      <button class="search-result-item search-question-item" type="button" data-deck-id="${escapeHtml(deck.id)}" data-question-id="${escapeHtml(question.id || '')}">
        <span class="search-result-title">${escapeHtml(question.en || question.tl || '')}</span>
        ${question.en && question.tl ? `<span class="search-result-subtitle">${escapeHtml(question.tl)}</span>` : ''}
        <span class="search-result-meta">${escapeHtml(deck.name)}</span>
      </button>
    `).join('');
    if (questionMatches.length > MAX_QUESTION_RESULTS) {
      html += `<p class="search-more">Showing ${MAX_QUESTION_RESULTS} of ${questionMatches.length} matching questions. Type more to narrow it down.</p>`;
    }
    html += '</div>';
  }

  return html;
}

function wireSearchResults() {
  const results = document.getElementById('searchResults');
  if (!results) return;

  results.querySelectorAll('.search-result-item').forEach((item) => {
    item.addEventListener('click', () => {
      const deck = allDecks.find((candidate) => candidate.id === item.dataset.deckId);
      if (!deck) return;
      const startQuestionId = item.dataset.questionId || '';
      startDeckSession(deck, startQuestionId ? { startQuestionId } : {});
    });
  });
}

window.viewDeckDetails = function(deckId) {
  const deck = allDecks.find(d => d.id === deckId);
  if (deck) {
    infoDeckId = deck.id;
    // Deck details is a full-screen subpage of the Decks destination.
    document.getElementById('infoDeckName').textContent = deck.name;
    document.getElementById('infoDeckDescription').textContent = deck.description;
    document.getElementById('infoDeckCount').textContent = `${questionCountLabel(deck.count || 0)} in this deck`;

    const editBtn = document.getElementById('editDeckBtn');
    if (editBtn) {
      if (deck.isDefault || deck.isHandmade || deck.id === 'handmade') {
        editBtn.style.display = 'none';
      } else {
        editBtn.style.display = '';
      }
    }

    const addQuestionsBtn = document.getElementById('addQuestionsToDeckBtn');
    if (addQuestionsBtn) {
      addQuestionsBtn.onclick = () => {
        currentDeck = deck;
        openAddQuestionsModal();
      };
    }

    wireDeckCsvButton(deck);
    wireDeckImportButton(deck);

    const deleteDeckBtn = document.getElementById('deleteDeckBtn');
    if (deleteDeckBtn) {
      if (deck.isDefault || deck.isHandmade || deck.id === 'handmade') {
        deleteDeckBtn.style.display = 'none';
      } else {
        deleteDeckBtn.style.display = '';
        deleteDeckBtn.onclick = () => deleteDeck(deck.id);
      }
    }

    const playScreen = document.getElementById('playScreen');
    if (playScreen) playScreen.classList.remove('active');
    const homeScreen = document.getElementById('homeScreen');
    if (homeScreen) homeScreen.classList.add('active');

    currentDestination = 'decks';
    currentTab = 'decks';
    showPage('deckInfoModal', { nav: 'decks' });
  }
};

function renderFavoritesView() {
  const favorites = getFavorites();
  const favsList = document.getElementById('favoritesList');
  if (!favsList) return;

  const searchInput = document.getElementById('savedSearchInput');
  const clearBtn = document.getElementById('clearSavedSearchBtn');
  const query = normalizeSearchQuery(searchInput ? searchInput.value : '');
  if (clearBtn) clearBtn.classList.toggle('hidden', query.length === 0);

  const filtered = query
    ? favorites.filter((fav) => `${fav.en || ''} ${fav.tl || ''}`.toLowerCase().includes(query))
    : favorites;

  if (favorites.length === 0) {
    favsList.innerHTML = '<div class="favorites-empty">No favorites yet. Heart questions while playing!</div>';
  } else if (filtered.length === 0) {
    favsList.innerHTML = `<div class="favorites-empty">No saved questions match "${escapeHtml(query)}".</div>`;
  } else {
    favsList.innerHTML = filtered.map((fav) => `
      <div class="favorite-item" data-fav-id="${escapeHtml(fav.id)}">
        <div class="favorite-item-text">${escapeHtml(fav.en)}</div>
        <div class="favorite-item-lang">— ${escapeHtml(fav.tl)}</div>
        <button type="button" class="favorite-remove-btn" data-fav-id="${escapeHtml(fav.id)}" aria-label="Remove from favorites">&times;</button>
      </div>
    `).join('');

    favsList.querySelectorAll('.favorite-remove-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        removeFavorite(btn.dataset.favId);
        refreshCollectionCounts();
        renderFavoritesView();
      });
    });
  }

  // Play-all button
  const playBtn = document.getElementById('playFavoritesBtn');
  if (playBtn) {
    playBtn.style.display = favorites.length ? '' : 'none';
    playBtn.onclick = () => {
      const favs = getFavorites();
      if (!favs.length) return;
      const favDeck = {
        id: 'favorites',
        name: 'Favorites',
        description: 'Hearted by you',
        collection: 'favorites',
        color: '#c9846f',
        theme: 'romantic',
        isDefault: true,
        questions: favs.map((q) => ({ ...q })),
      };
      startDeckSession(favDeck);
    };
  }
}

function openFavoritesView() {
  goToDestination('saved');
}

window.openFavoritesView = openFavoritesView;

function openHandmadeView() {
  // Find or create the handmade deck
  let handmadeDeck = allDecks.find(d => d.id === 'handmade');
  if (!handmadeDeck) {
    handmadeDeck = {
      id: 'handmade',
      name: 'Handmade',
      description: 'Questions you wrote',
      collection: 'handmade',
      questions: [],
      count: 0,
      color: DEFAULT_DECK_COLOR,
      isHandmade: true,
    };
    allDecks.push(handmadeDeck);
  }

  // Load handmade questions from localStorage
  handmadeDeck.questions = readJsonArray(HANDMADE_KEY);
  ensureQuestionIdsForDeck(handmadeDeck);
  handmadeDeck.count = handmadeDeck.questions.length;

  // Set as current and show play screen
  startDeckSession(handmadeDeck);
}

window.openHandmadeView = openHandmadeView;

/* ============================================================================
   PLAY SESSION
   ============================================================================ */

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function motionMs(ms) {
  return prefersReducedMotion() ? 0 : ms;
}

function shuffleArray(list) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// ---- Folder expands into the collection ------------------------------------
// A single solid overlay grows from the folder the user tapped to the full
// screen while the play surface fades in beneath it. Only transform/opacity
// animate, so the effect stays cheap on Android. Closing plays it in reverse.

// A folder created or edited can land below the fold. Bring the one that just
// animated into view so the highlight is actually seen.
function revealHighlightedFolder() {
  const card = document.querySelector('.folder-card.is-created, .folder-card.is-updated');
  if (!card || !card.isConnected) return;
  const nav = document.querySelector('.bottom-nav');
  const limit = window.innerHeight - (nav ? nav.offsetHeight : 0);
  const rect = card.getBoundingClientRect();
  if (rect.top >= 0 && rect.bottom <= limit) return;
  card.scrollIntoView({
    block: 'center',
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}

function captureDeckOrigin(element) {
  if (!element || prefersReducedMotion()) return null;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const body = element.querySelector('.folder-body') || element;
  const style = getComputedStyle(body);
  const accent = getComputedStyle(element).getPropertyValue('--featured-accent').trim();
  const bodyFill = style.backgroundColor;
  const hasBodyFill = Boolean(bodyFill) && bodyFill !== 'rgba(0, 0, 0, 0)' && bodyFill !== 'transparent';
  // The featured card is cream, not a folder, so its deck colour is the accent
  // stripe. Using that keeps the plane the same colour as the collection it opens.
  const isFeatured = element.classList.contains('featured-card');
  const fill = isFeatured && accent
    ? accent
    : (hasBodyFill ? bodyFill : (accent || '#c9846f'));
  return {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height,
    radius: style.borderTopLeftRadius || '16px',
    fill,
  };
}

function makeDeckExpandOverlay(origin) {
  // The plane is only as big as the folder it grows from, and the compositor
  // scales it up. Rasterising a full-screen layer costs ~130ms on the reference
  // phone — long enough to freeze the very animation that is meant to hide it —
  // while a folder-sized layer is a fraction of that.
  const inset = Math.min(8, origin.width * 0.08, origin.height * 0.08);
  const overlay = document.createElement('div');
  overlay.className = 'deck-expand-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.left = `${origin.x + inset}px`;
  overlay.style.top = `${origin.y + inset}px`;
  overlay.style.width = `${origin.width - inset * 2}px`;
  overlay.style.height = `${origin.height - inset * 2}px`;
  overlay.style.backgroundColor = origin.fill;
  document.body.appendChild(overlay);
  return overlay;
}

// Tapping a folder used to feel laggy for two separate reasons, both of them
// measured on the test phone:
//
//   1. The tap handler did its session setup before anything moved, so the
//      first visible frame arrived 60-120ms after the finger landed.
//   2. The play surface's first paint costs ~120ms of raster work, and because
//      rasterising shares the GPU thread with presenting frames, the display
//      stops dead while it runs. Anything moving at that moment freezes.
//
// So the plane covering the tapped folder appears and grows on its own first —
// a small layer the compositor scales up, so it can keep moving while the main
// thread is busy. Once it covers the screen, the play surface is built behind
// it (the stall lands while nothing is moving), and the dissolve starts when
// the display is producing frames again.
//
// `onCover(done)` runs the expensive work at that point and calls `done()` once
// the content behind the plane is in place.
function beginDeckExpand(origin, onCover) {
  const coverWork = typeof onCover === 'function' ? onCover : () => {};

  if (!origin || prefersReducedMotion()) {
    coverWork(() => {});
    return {
      isAnimating: false,
      cancel() {},
    };
  }

  const overlay = makeDeckExpandOverlay(origin);
  const planeLeft = overlay.offsetLeft;
  const planeTop = overlay.offsetTop;
  const scaleX = window.innerWidth / overlay.offsetWidth;
  const scaleY = window.innerHeight / overlay.offsetHeight;
  // Growing to full screen means both scaling the plane and sliding its
  // top-left corner to the viewport's, otherwise it expands in place and leaves
  // the home screen visible along its left and top edges.
  const coveredTransform = `translate3d(${-planeLeft}px, ${-planeTop}px, 0) scale(${scaleX}, ${scaleY})`;
  const folderTransform = 'translate3d(0, 0, 0) scale(1, 1)';

  let covered = false;
  let dissolving = false;
  let closed = false;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (activeDeckExpand === handle) activeDeckExpand = null;
    overlay.getAnimations().forEach((animation) => animation.cancel());
    overlay.remove();
  };

  const dissolve = () => {
    if (dissolving || closed) return;
    dissolving = true;
    if (!overlay.isConnected) return;
    const fade = overlay.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 180, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' },
    );
    fade.addEventListener('finish', cleanup, { once: true });
    fade.addEventListener('cancel', cleanup, { once: true });
    window.setTimeout(cleanup, 300);
  };

  // The surface's first paint blocks the display, so a fixed delay would start
  // the fade in the middle of that freeze and the stutter would come back. Wait
  // for the display to actually produce a healthy frame instead.
  const dissolveWhenPainted = () => {
    if (dissolving || closed) return;
    const deadline = performance.now() + 700;
    let previous = 0;
    const step = (timestamp) => {
      if (dissolving || closed) return;
      if (previous) {
        // A frame arriving this fast means the paint stall is over.
        if (timestamp - previous < 26) {
          dissolve();
          return;
        }
      }
      if (performance.now() > deadline) {
        dissolve();
        return;
      }
      previous = timestamp;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const cover = () => {
    if (covered) return;
    covered = true;
    // Nothing is moving while this runs; the plane is static and opaque over
    // the whole screen, so the stall is invisible. The work reports back once
    // the surface behind the plane is mounted.
    coverWork(() => {
      dissolveWhenPainted();
    });
  };

  const grow = overlay.animate(
    [
      { transform: folderTransform, opacity: 1 },
      { transform: coveredTransform, opacity: 1 },
    ],
    { duration: 130, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' },
  );

  grow.addEventListener('finish', cover, { once: true });
  grow.addEventListener('cancel', cover, { once: true });
  // If the animation never reports back the surface still has to appear.
  window.setTimeout(cover, 900);

  const handle = {
    isAnimating: true,
    cancel() {
      cleanup();
    },
  };

  activeDeckExpand = handle;
  return handle;
}

function runDeckCollapse() {
  // An expand that has not covered the screen yet belongs to the open the user
  // is backing out of; drop it before the collapse plane appears.
  if (activeDeckExpand) {
    activeDeckExpand.cancel();
    activeDeckExpand = null;
  }
  const origin = deckExpandOrigin;
  if (!origin || prefersReducedMotion()) return;
  const overlay = makeDeckExpandOverlay(origin);
  const planeLeft = overlay.offsetLeft;
  const planeTop = overlay.offsetTop;
  const scaleX = window.innerWidth / overlay.offsetWidth;
  const scaleY = window.innerHeight / overlay.offsetHeight;

  const animation = overlay.animate(
    [
      {
        transform: `translate3d(${-planeLeft}px, ${-planeTop}px, 0) scale(${scaleX}, ${scaleY})`,
        opacity: 1,
      },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1, offset: 0.82 },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 0 },
    ],
    { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' },
  );

  // Release the plane once it has shrunk back into the folder so the next open
  // starts clean.
  const release = () => {
    overlay.remove();
  };
  animation.addEventListener('finish', release, { once: true });
  animation.addEventListener('cancel', release, { once: true });
  window.setTimeout(release, 460);
}

function startDeckSession(deck, options = {}) {
  if (!deck) return;

  // Remember where the folder sat so Back can collapse the collection back
  // into the exact same place.
  deckExpandOrigin = options.origin || null;

  // Remember the destination that launched the session so Back returns there.
  playOrigin = currentDestination;

  // And how far down that list was scrolled, so Back lands on the same spot and
  // the neighbouring decks stay within reach.
  rememberActivePageScroll();

  // The plane grows on its own first, so the tap responds immediately even
  // though everything below is expensive.
  const animating = Boolean(deckExpandOrigin) && !prefersReducedMotion();
  const serial = ++deckSessionSerial;

  const mountPlaySurface = () => {
    if (serial !== deckSessionSerial) return;
    showPlayScreen();

    // Colours snap into place while the plane still covers the screen.
    // Animating them here would repaint the whole surface on every frame.
    const playScreen = document.getElementById('playScreen');
    if (playScreen) playScreen.classList.add('is-theme-instant');
    applyDeckTheme(deck);
    window.setTimeout(() => {
      if (!playScreen) return;
      if (serial !== deckSessionSerial) return;
      playScreen.classList.remove('is-theme-instant');
    }, 520);

    // A mixed deck has no collection record behind it, so Info would offer
    // editing actions that cannot be saved.
    const infoBtn = document.getElementById('infoBtn');
    if (infoBtn) infoBtn.classList.toggle('hidden', Boolean(deck.isMix));

    renderCardContent();
    updateDeckProgress();
    updateStack();
    updatePlayControls();

    // The resume notice belongs to the surface that is now on screen: raising
    // it during setup would leave it stranded on the home screen if the user
    // backed out before the plane got there.
    if (resumeNotice) {
      resumeNotice = false;
      showToast(`Resumed at card ${sessionPosition + 1} of ${currentDeckQuestions.length}.`, 'info', 2500);
    }

    // With the plane still covering the screen, its dissolve is the entrance.
    // Running the stage animation underneath it would repaint the whole card
    // for nothing.
    if (!animating) playStageEntrance();
  };

  let setupDone = false;
  let covered = false;
  let coverDone = null;
  let resumeNotice = false;

  const finishCover = () => {
    if (!coverDone) return;
    const done = coverDone;
    coverDone = null;
    done();
  };

  const mountAndFinish = () => {
    if (serial !== deckSessionSerial) {
      finishCover();
      return;
    }
    mountPlaySurface();
    finishCover();
  };

  const runSetup = () => {
    if (setupDone || serial !== deckSessionSerial) return;

    ensureQuestionIdsForDeck(deck);
    currentDeck = deck;
    try {
      localStorage.setItem(LAST_DECK_KEY, deck.id);
    } catch (error) {
      // The last-opened marker is a convenience only; ignore storage failures.
    }
    currentDeckQuestions = Array.isArray(deck.questions) ? deck.questions : [];
    deck.count = currentDeckQuestions.length;

    sessionOrder = currentDeckQuestions.map((_, index) => index);
    const shuffleOnOpen = options.shuffle || readSettingFlag(SHUFFLE_ON_OPEN_KEY, false);
    if (shuffleOnOpen) sessionOrder = shuffleArray(sessionOrder);

    sessionPosition = 0;
    let resumedFromSaved = false;
    if (options.startQuestionId) {
      const sourceIndex = currentDeckQuestions.findIndex(
        (question) => question && question.id === options.startQuestionId,
      );
      if (sourceIndex >= 0) {
        const orderIndex = sessionOrder.indexOf(sourceIndex);
        if (orderIndex >= 0) sessionPosition = orderIndex;
      }
    } else if (!options.fresh && deck.id && !deck.isMix) {
      // Every deck keeps its own last-viewed card. Nothing here clears it:
      // reopening a deck always resumes, and only a deleted deck drops its spot.
      const saved = readSessionProgressMap()[deck.id];
      const target = resolveResumeOrderIndex(saved, currentDeckQuestions, sessionOrder);
      if (target > 0) {
        sessionPosition = target;
        resumedFromSaved = true;
      }
    }
    isFlipped = false;
    isAnimating = false;
    isShuffling = false;
    isComplete = false;

    hideCompletion(true);

    setupDone = true;
    resumeNotice = resumedFromSaved;

    if (covered) mountAndFinish();
  };

  beginDeckExpand(deckExpandOrigin, (done) => {
    // The plane has covered the screen. Session setup has normally finished by
    // now (it ran while the plane was growing); if not, mounting waits for it.
    covered = true;
    coverDone = done;
    if (setupDone) mountAndFinish();
  });

  if (animating) {
    // Two frames: the first commits the plane's opening frame so the compositor
    // owns the animation, then the setup can block the main thread without
    // stalling it.
    requestAnimationFrame(() => requestAnimationFrame(runSetup));
  } else {
    runSetup();
  }
}

function showPlayScreen() {
  document.getElementById('homeScreen').classList.remove('active');
  document.getElementById('playScreen').classList.add('active');
  if (currentDeck) {
    document.getElementById('currentDeckTitle').textContent = currentDeck.name;
  }
}

function goBack() {
  // Leaving the deck is the moment the card on screen becomes "where I stopped".
  saveSessionProgress();
  resetCardMotion();
  hideCompletion(true);
  isComplete = false;
  // Cancel any expand that has not mounted its surface yet.
  deckSessionSerial += 1;
  runDeckCollapse();
  deckExpandOrigin = null;
  document.getElementById('playScreen').classList.remove('active');
  document.getElementById('homeScreen').classList.add('active');
  goToDestination(playOrigin || 'home');
}

function getCurrentQuestion() {
  if (!currentDeckQuestions.length) return null;
  const sourceIndex = sessionOrder[sessionPosition];
  return currentDeckQuestions[sourceIndex] || null;
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

// Shrink card question text only as much as needed so the full question fits.
// Short questions keep the large CSS size; long questions scale down instead of
// being clipped or scrolled out of view.
function hasShortLastLine(element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  const rects = Array.from(range.getClientRects()).filter((rect) => rect.width > 0.5 && rect.height > 0.5);
  if (rects.length < 2) return false;

  const width = element.clientWidth;
  if (!width) return false;

  const lastLine = rects[rects.length - 1];
  return lastLine.width < width * 0.16;
}

function fitCardQuestionText() {
  ['questionText', 'cardBackText'].forEach((id) => {
    const element = document.getElementById(id);
    if (!element) return;
    const body = element.closest('.card-body');
    if (!body) return;

    element.style.fontSize = '';
    const maxSize = parseFloat(getComputedStyle(element).fontSize) || 27;
    const minSize = 12;
    element.style.fontSize = `${maxSize}px`;

    let size = maxSize;
    if (body.scrollHeight > body.clientHeight + 1) {
      let low = minSize;
      let high = maxSize;
      let best = minSize;
      for (let i = 0; i < 12; i += 1) {
        const mid = (low + high) / 2;
        element.style.fontSize = `${mid}px`;
        if (body.scrollHeight <= body.clientHeight + 1) {
          best = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      size = best;
      element.style.fontSize = `${size}px`;
    }

    // Older Android WebViews ignore text-wrap: balance, which can leave a lone
    // "?" or a single short word on the last line. Shrink a little until the
    // last line looks intentional, but never below the height-fit size by much.
    const shrinkLimit = Math.max(1, maxSize * 0.15);
    let shrink = 0;
    while (size > minSize && shrink < shrinkLimit && hasShortLastLine(element)) {
      size = Math.max(minSize, size - 0.5);
      shrink += 0.5;
      element.style.fontSize = `${size}px`;
    }

    element.style.fontSize = `${size}px`;
  });
}

function scheduleCardTextFit() {
  requestAnimationFrame(() => fitCardQuestionText());
}

function pulseCardCounter(label) {
  if (prefersReducedMotion() || label === lastCounterLabel) return;
  lastCounterLabel = label;
  ['cardCounter', 'cardBackCounter'].forEach((id) => {
    const element = document.getElementById(id);
    if (!element) return;
    element.classList.remove('is-counting');
    void element.offsetWidth;
    element.classList.add('is-counting');
    window.setTimeout(() => element.classList.remove('is-counting'), 280);
  });
}

function renderCardContent() {
  const total = currentDeckQuestions.length;
  const question = getCurrentQuestion();
  const cardInner = document.getElementById('cardInner');
  const card = document.getElementById('card');

  isFlipped = false;
  if (cardInner) cardInner.classList.remove('is-flipped');
  if (card) card.setAttribute('aria-pressed', 'false');

  if (!question) {
    setText('questionText', 'This deck has no questions yet.');
    setText('cardBackText', 'Open Info to add a question, or create a new collection.');
    setText('cardDeckLabel', (currentDeck?.name || 'Deck').toUpperCase());
    setText('cardBackLabel', 'Empty deck');
    setText('cardCounter', '0 / 0');
    setText('cardBackCounter', '0 / 0');
    setText('cardLanguage', currentLanguage === 'en' ? 'EN' : 'TL');
    setText('cardBackDeck', currentDeck?.name || 'Deck');
    updateFavoriteButtonState();
    updatePlayControls();
    scheduleCardTextFit();
    return;
  }

  const front = (currentLanguage === 'en' ? question.en : question.tl) || question.en || question.tl || '';
  const alternate = currentLanguage === 'en' ? question.tl : question.en;
  const extra = question.reflection || question.answer || question.explanation || question.back || '';
  const backText = extra || alternate || (currentLanguage === 'en'
    ? 'Take a moment. What comes up for you?'
    : 'Maglaan ng sandali. Ano ang pumapasok sa isip mo?');
  const backLabel = extra
    ? 'Reflection'
    : alternate
      ? (currentLanguage === 'en' ? 'Sa Tagalog' : 'In English')
      : 'Reflect';

  setText('questionText', front);
  setText('cardBackText', backText);
  setText('cardDeckLabel', (currentDeck?.name || 'Deck').toUpperCase());
  setText('cardBackLabel', backLabel);
  setText('cardCounter', `${sessionPosition + 1} / ${total}`);
  setText('cardBackCounter', `${sessionPosition + 1} / ${total}`);
  pulseCardCounter(`${sessionPosition + 1} / ${total}`);
  setText('cardLanguage', currentLanguage === 'en' ? 'EN' : 'TL');
  setText('cardBackDeck', currentDeck?.name || 'Deck');

  updateFavoriteButtonState();
  updatePlayControls();
  scheduleCardTextFit();
  saveSessionProgress();
}

function updateFavoriteButtonState() {
  const question = getCurrentQuestion();
  const btn = document.getElementById('favoriteBtn');
  if (!btn) return;

  if (!question) {
    btn.classList.remove('is-favorite');
    btn.setAttribute('data-is-favorite', 'false');
    btn.setAttribute('aria-pressed', 'false');
    const emptyLabel = btn.querySelector('.control-label');
    if (emptyLabel) emptyLabel.textContent = 'Favorite';
    return;
  }

  const isFavorited = getFavorites().some((fav) => fav && fav.id === question.id);
  btn.classList.toggle('is-favorite', isFavorited);
  btn.setAttribute('data-is-favorite', String(isFavorited));
  btn.setAttribute('aria-pressed', String(isFavorited));
  btn.setAttribute('aria-label', isFavorited ? 'Remove from favorites' : 'Add to favorites');
  const label = btn.querySelector('.control-label');
  if (label) label.textContent = isFavorited ? 'Saved' : 'Favorite';
}

function pulseFavoriteHeart(adding) {
  const btn = document.getElementById('favoriteBtn');
  if (!btn || prefersReducedMotion()) return;
  const icon = btn.querySelector('.icon') || btn;
  icon.classList.remove('is-heart-popping');
  void icon.offsetWidth;
  icon.classList.add('is-heart-popping');
  window.setTimeout(() => icon.classList.remove('is-heart-popping'), 340);
}

function toggleFavorite() {
  const question = getCurrentQuestion();
  if (!question) return;

  const isFavorited = getFavorites().some((fav) => fav && fav.id === question.id);
  const ok = isFavorited ? removeFavorite(question.id) : addFavorite(question);
  if (!ok) {
    showToast('Could not update favorites. Storage is full or unavailable.', 'error');
    return;
  }

  updateFavoriteButtonState();
  pulseFavoriteHeart(!isFavorited);
}

function updateDeckProgress() {
  const fill = document.getElementById('deckProgressFill');
  if (!fill) return;
  const total = currentDeckQuestions.length;
  const progress = total ? ((sessionPosition + 1) / total) * 100 : 0;
  fill.style.width = `${progress}%`;
}

function updateStack() {
  const behind = Math.max(0, currentDeckQuestions.length - sessionPosition - 1);
  document.querySelectorAll('#deckStack .stack-card').forEach((card, index) => {
    card.classList.toggle('is-gone', index >= behind);
  });
}

function updatePlayControls() {
  const hasQuestions = currentDeckQuestions.length > 0;
  const drawBtn = document.getElementById('drawBtn');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const favBtn = document.getElementById('favoriteBtn');

  if (drawBtn) drawBtn.disabled = !hasQuestions || isComplete;
  if (shuffleBtn) shuffleBtn.disabled = currentDeckQuestions.length < 2 || isComplete;
  if (favBtn) favBtn.disabled = !hasQuestions;
}

// The colour a deck's card should use: the same colour its folder shows.
function deckCardColor(deck) {
  if (!deck) return normalizeHexColor(defaultFolderColor(null));
  if (allDecks.some((item) => item && item.id === deck.id)) return colorForFolder(deck.id);
  if (isFolderHexColor(deck.color)) return normalizeHexColor(deck.color);
  return normalizeHexColor(defaultFolderColor(deck.id, deck));
}

function cardThemeLabel(deck) {
  const themeId = getDeckTheme(deck);
  if (themeId === FOLDER_CARD_THEME) {
    const preset = findPreset(deckCardColor(deck));
    return preset ? preset.name : 'Custom colour';
  }
  return getTheme(themeId).label;
}

function applyCardColor(element, color) {
  if (!element) return;
  const palette = cardPaletteFromColor(color);
  CARD_COLOR_PROPERTIES.forEach((property) => {
    element.style.setProperty(property, palette[property]);
  });
}

function clearCardColor(element) {
  if (!element) return;
  CARD_COLOR_PROPERTIES.forEach((property) => element.style.removeProperty(property));
}

function applyDeckTheme(deck) {
  const themeId = getDeckTheme(deck);
  const screen = document.getElementById('playScreen');
  const stage = document.getElementById('playStage');

  [screen, stage].forEach((element) => {
    if (!element) return;
    if (themeId === FOLDER_CARD_THEME) {
      applyCardColor(element, deckCardColor(deck));
    } else {
      clearCardColor(element);
    }
    element.setAttribute('data-theme', themeId);
  });

  document.querySelectorAll('#themeGrid .theme-option').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.theme === themeId);
  });
}

function playStageEntrance() {
  const stage = document.getElementById('playStage');
  if (!stage) return;
  stage.classList.remove('is-entering');
  void stage.offsetWidth;
  stage.classList.add('is-entering');
  window.setTimeout(() => stage.classList.remove('is-entering'), motionMs(700));
}

function toggleCardFlip() {
  if (!getCurrentQuestion() || isAnimating || isShuffling || isComplete) return;
  isFlipped = !isFlipped;
  const inner = document.getElementById('cardInner');
  const card = document.getElementById('card');
  if (inner) inner.classList.toggle('is-flipped', isFlipped);
  if (card) card.setAttribute('aria-pressed', String(isFlipped));
}

function drawNextCard() {
  if (!getCurrentQuestion() || isAnimating || isShuffling || isComplete) return;

  // Next always travels the same way: the card leaves to the left and the new
  // one arrives from the right, whether it was swiped or tapped.
  animateSwipe('left');
}

function shuffleDeck() {
  if (!currentDeck || currentDeckQuestions.length < 2 || isShuffling || isAnimating) return;
  if (isComplete) hideCompletion();
  isComplete = false;
  isShuffling = true;
  updatePlayControls();

  const stage = document.getElementById('playStage');
  if (stage) stage.classList.add('is-shuffling');

  let nextOrder = shuffleArray(currentDeckQuestions.map((_, index) => index));
  if (nextOrder.length > 1 && nextOrder.every((value, index) => value === sessionOrder[index])) {
    nextOrder = nextOrder.slice(1).concat(nextOrder[0]);
  }

  window.setTimeout(() => {
    sessionOrder = nextOrder;
    sessionPosition = 0;
    renderCardContent();
    updateDeckProgress();
    updateStack();
    if (stage) stage.classList.remove('is-shuffling');
    isShuffling = false;
    updatePlayControls();
  }, motionMs(680));
}

function resetCardMotion() {
  const card = document.getElementById('card');
  if (!card) return;
  card.classList.remove(
    'swipe-out-left', 'swipe-out-right', 'swipe-in-left', 'swipe-in-right',
    'is-dragging', 'is-snapping', 'is-pressed', 'is-interacting'
  );
  card.style.transform = '';
  card.style.opacity = '';
  const float = card.querySelector('.card-float');
  if (float) float.classList.remove('is-paused', 'is-busy');
}

function springBack() {
  const card = document.getElementById('card');
  if (!card) return;
  card.classList.add('is-snapping');
  card.style.transform = '';
  window.setTimeout(() => card.classList.remove('is-snapping'), motionMs(380));
}

function animateSwipe(direction) {
  if (isAnimating) return;
  const card = document.getElementById('card');
  if (!card) return;

  isAnimating = true;
  const total = currentDeckQuestions.length;
  card.classList.remove('is-snapping');
  card.classList.add(direction === 'left' ? 'swipe-out-left' : 'swipe-out-right');

  window.setTimeout(() => {
    card.classList.remove('swipe-out-left', 'swipe-out-right');
    card.style.transform = '';
    card.style.opacity = '';

    if (direction === 'left') {
      if (sessionPosition >= total - 1) {
        isAnimating = false;
        showCompletion();
        return;
      }
      sessionPosition += 1;
    } else {
      if (sessionPosition <= 0) {
        isAnimating = false;
        return;
      }
      sessionPosition -= 1;
    }

    renderCardContent();
    updateDeckProgress();
    updateStack();

    card.classList.add(direction === 'left' ? 'swipe-in-right' : 'swipe-in-left');
    window.setTimeout(() => {
      card.classList.remove('swipe-in-right', 'swipe-in-left');
      isAnimating = false;
    }, motionMs(320));
  }, motionMs(320));
}

function handlePointerDown(event) {
  if (!getCurrentQuestion() || isAnimating || isShuffling || isComplete) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;

  const card = document.getElementById('card');
  if (!card) return;

  activePointerId = event.pointerId;
  pointerStartX = event.clientX;
  pointerStartY = event.clientY;
  dragOffset = 0;
  dragOffsetY = 0;
  isDragging = false;

  try {
    card.setPointerCapture(event.pointerId);
  } catch {
    // Pointer capture is unavailable in some older WebViews.
  }

  card.classList.add('is-pressed');
  const float = card.querySelector('.card-float');
  if (float) float.classList.add('is-paused');
}

function handlePointerMove(event) {
  if (event.pointerId !== activePointerId) return;
  const card = document.getElementById('card');
  if (!card) return;

  const dx = event.clientX - pointerStartX;
  const dy = event.clientY - pointerStartY;

  if (!isDragging && Math.hypot(dx, dy) > 7) {
    isDragging = true;
    card.classList.add('is-dragging');
    card.classList.remove('is-pressed');
  }

  if (!isDragging) return;
  if (event.cancelable) event.preventDefault();

  dragOffset = dx;
  dragOffsetY = dy;
  const rotation = Math.max(-16, Math.min(16, dx / 22));
  card.style.transform = `translate3d(${dx}px, ${dy * 0.22}px, 0) rotateZ(${rotation}deg)`;

  const stage = document.getElementById('playStage');
  if (stage) {
    stage.classList.toggle('drag-left', dx < -6);
    stage.classList.toggle('drag-right', dx > 6);
  }
}

function handlePointerUp(event) {
  if (event.pointerId !== activePointerId) return;
  const card = document.getElementById('card');
  if (!card) return;

  try {
    card.releasePointerCapture(event.pointerId);
  } catch {
    // Ignore release failures.
  }

  activePointerId = null;
  const float = card.querySelector('.card-float');
  if (float) float.classList.remove('is-paused');
  card.classList.remove('is-pressed', 'is-dragging');

  const stage = document.getElementById('playStage');
  if (stage) stage.classList.remove('drag-left', 'drag-right');

  if (!isDragging) {
    toggleCardFlip();
    dragOffset = 0;
    dragOffsetY = 0;
    return;
  }

  const threshold = Math.min(150, Math.max(64, card.offsetWidth * 0.26));
  if (Math.abs(dragOffset) >= threshold) {
    animateSwipe(dragOffset < 0 ? 'left' : 'right');
  } else {
    springBack();
  }

  dragOffset = 0;
  dragOffsetY = 0;
  isDragging = false;
}

function handlePointerCancel(event) {
  if (event.pointerId !== activePointerId) return;
  const card = document.getElementById('card');
  activePointerId = null;
  isDragging = false;
  dragOffset = 0;
  if (!card) return;

  const float = card.querySelector('.card-float');
  if (float) float.classList.remove('is-paused');
  card.classList.remove('is-pressed', 'is-dragging');
  springBack();
}

function showCompletion() {
  if (!currentDeckQuestions.length) return;

  isComplete = true;
  isAnimating = false;
  clearSessionProgress(currentDeck && currentDeck.id);
  resetCardMotion();
  updatePlayControls();

  const total = currentDeckQuestions.length;
  setText('completionText', `You made it through all ${total} ${total === 1 ? 'question' : 'questions'}.`);

  buildConfetti();
  const overlay = document.getElementById('completionOverlay');
  if (overlay) {
    overlay.classList.add('is-visible');
    overlay.setAttribute('aria-hidden', 'false');
  }

  const primary = document.getElementById('completionShuffleBtn');
  if (primary) primary.focus({ preventScroll: true });
}

function hideCompletion(immediate = false) {
  const overlay = document.getElementById('completionOverlay');
  if (!overlay) return;
  overlay.classList.remove('is-visible');
  overlay.setAttribute('aria-hidden', 'true');
  isComplete = false;

  if (immediate) {
    const container = document.getElementById('completionConfetti');
    if (container) container.innerHTML = '';
  }
}

function buildConfetti() {
  const container = document.getElementById('completionConfetti');
  if (!container) return;

  const colors = ['#a8b99c', '#b47a7d', '#718b70', '#e4ebdd', '#854b55'];
  const pieces = 18;
  let html = '';

  for (let i = 0; i < pieces; i += 1) {
    const left = Math.round((i / pieces) * 100 + (i % 3) * 2);
    const delay = (i % 6) * 0.07;
    const duration = 1.5 + (i % 5) * 0.18;
    const drift = (i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 16);
    const rotate = 240 + i * 37;
    const color = colors[i % colors.length];
    html += `<span style="--x:${left}%;--delay:${delay}s;--dur:${duration}s;--drift:${drift}px;--rot:${rotate}deg;--color:${color}"></span>`;
  }

  container.innerHTML = html;
}

function restartSession(shouldShuffle = false) {
  hideCompletion(true);
  isComplete = false;
  clearSessionProgress(currentDeck && currentDeck.id);
  sessionOrder = currentDeckQuestions.map((_, index) => index);
  if (shouldShuffle) sessionOrder = shuffleArray(sessionOrder);
  sessionPosition = 0;
  renderCardContent();
  updateDeckProgress();
  updateStack();
  updatePlayControls();
  resetCardMotion();
  playStageEntrance();
}

let pendingThemeId = null;

function renderThemeGrid() {
  const grid = document.getElementById('themeGrid');
  if (!grid || !currentDeck) return;

  const activeTheme = getDeckTheme(currentDeck);
  pendingThemeId = activeTheme;
  const folderColor = deckCardColor(currentDeck);
  const folderPalette = cardPaletteFromColor(folderColor);

  const folderOption = `
    <button type="button" class="theme-option ${activeTheme === FOLDER_CARD_THEME ? 'is-active' : ''}" data-theme="${FOLDER_CARD_THEME}">
      <span class="theme-swatch" style="background:linear-gradient(135deg, ${folderPalette['--c-bg1']} 0%, ${folderPalette['--c-bg2']} 100%)"></span>
      <span class="theme-name">Folder colour</span>
    </button>
  `;

  grid.innerHTML = folderOption + THEME_LIST.map((theme) => `
    <button type="button" class="theme-option ${theme.id === activeTheme ? 'is-active' : ''}" data-theme="${theme.id}">
      <span class="theme-swatch" style="background:${theme.swatch}"></span>
      <span class="theme-name">${theme.label}</span>
    </button>
  `).join('');

  // Apply the active theme to preview
  applyPreviewTheme(activeTheme);

  grid.querySelectorAll('.theme-option').forEach((button) => {
    button.addEventListener('click', () => {
      const themeId = button.dataset.theme;
      const isFolder = themeId === FOLDER_CARD_THEME;
      if (!currentDeck || (!isFolder && !isValidTheme(themeId))) return;
      pendingThemeId = themeId;
      grid.querySelectorAll('.theme-option').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.theme === themeId);
      });
      applyPreviewTheme(themeId);
    });
  });
}

function snapshotPreviewTheme(card) {
  if (!card || prefersReducedMotion()) return null;
  if (!card.getClientRects().length) return null;
  const snapshot = card.cloneNode(true);
  snapshot.removeAttribute('id');
  snapshot.removeAttribute('role');
  snapshot.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  snapshot.classList.add('theme-preview-snapshot');
  card.appendChild(snapshot);
  return snapshot;
}

function fadePreviewSnapshot(snapshot) {
  if (!snapshot) return;
  window.requestAnimationFrame(() => snapshot.classList.add('is-fading'));
  window.setTimeout(() => snapshot.remove(), 280);
}

function applyPreviewTheme(themeId) {
  const previewCard = document.getElementById('themePreviewCard');
  if (!previewCard) return;

  // Keep the old colours as a fading layer so changing the palette reads as a
  // crossfade rather than an instant repaint.
  const snapshot = snapshotPreviewTheme(previewCard);

  // Start from a clean card so a property a named theme omits cannot keep the
  // folder-colour value.
  clearCardColor(previewCard);

  if (themeId === FOLDER_CARD_THEME) {
    if (!currentDeck) return;
    const palette = cardPaletteFromColor(deckCardColor(currentDeck));
    CARD_COLOR_PROPERTIES.forEach((property) => {
      previewCard.style.setProperty(property, palette[property]);
    });

    const front = document.getElementById('themePreviewFront');
    const back = document.getElementById('themePreviewBack');
    if (front) front.style.color = palette['--c-ink'];
    if (back) back.style.color = palette['--c-back-ink'];
    fadePreviewSnapshot(snapshot);
    return;
  }

  // Apply theme to preview card by setting data-theme on a hidden element and
  // reading the computed styles it produces.
  const theme = getTheme(themeId);
  if (!theme) return;

  const tempEl = document.createElement('div');
  tempEl.setAttribute('data-theme', themeId);
  tempEl.style.display = 'none';
  document.body.appendChild(tempEl);
  const computed = getComputedStyle(tempEl);

  // Copy every used variable before the temporary element is removed.
  const props = ['--c-bg1', '--c-bg2', '--c-ink', '--c-muted', '--c-accent', '--c-accent-soft',
    '--c-btn1', '--c-btn2', '--c-line', '--c-shadow', '--c-back1', '--c-back2',
    '--c-back-ink', '--c-back-muted', '--c-back-glow', '--c-header', '--c-ornament',
    '--c-pattern', '--c-pattern-size', '--c-font', '--c-on-accent'];
  const values = {};
  for (const prop of props) {
    const val = computed.getPropertyValue(prop).trim();
    if (val) values[prop] = val;
  }
  tempEl.remove();

  Object.keys(values).forEach((prop) => previewCard.style.setProperty(prop, values[prop]));

  // Also update the play screen preview text color
  const front = document.getElementById('themePreviewFront');
  const back = document.getElementById('themePreviewBack');
  if (front && values['--c-ink']) front.style.color = values['--c-ink'];
  if (back && values['--c-back-ink']) back.style.color = values['--c-back-ink'];
  fadePreviewSnapshot(snapshot);
}

function openThemeModal() {
  if (!currentDeck) return;
  renderThemeGrid();
  const modal = document.getElementById('themeModal');
  if (modal) modal.classList.remove('hidden');

  // Wire up Apply button
  const applyBtn = document.getElementById('themeApplyBtn');
  if (applyBtn) {
    applyBtn.onclick = () => {
      if (!currentDeck || !pendingThemeId) return;
      // "Folder colour" is the absence of an override, so clear the stored
      // theme instead of saving one.
      const isFolder = pendingThemeId === FOLDER_CARD_THEME;
      const saved = isFolder
        ? clearDeckTheme(currentDeck.id)
        : saveDeckTheme(currentDeck.id, pendingThemeId);
      if (!saved) {
        showAlertModal({ title: 'Could Not Save', message: 'The theme could not be saved to device storage.', type: 'error' });
        return;
      }
      currentDeck.theme = isFolder ? null : pendingThemeId;
      applyDeckTheme(currentDeck);
      renderDecksList();
      closeModals();
      showToast('Theme applied!', 'success');
    };
  }

  // Wire up Cancel button
  const cancelBtn = document.getElementById('themeCancelBtn');
  if (cancelBtn) {
    cancelBtn.onclick = () => {
      pendingThemeId = null;
      closeModals();
    };
  }

  // Wire up preview card flip
  const previewCard = document.getElementById('themePreviewCard');
  if (previewCard) {
    previewCard.onclick = () => {
      previewCard.classList.toggle('is-flipped');
    };
  }
}

function openCreateDeckModal() {
  const page = document.getElementById('createDeckModal');
  if (!page) {
    console.error('Add page not found');
    return;
  }

  // A fresh Add visit always starts at the chooser, never mid-import.
  editingDeckId = null;
  editReturnDestination = 'decks';
  goToDestination('add', { scrollTop: 0 });
}

function openEditCollectionModal(deckId) {
  const deck = allDecks.find((d) => d.id === deckId);
  const modal = document.getElementById('createDeckModal');
  if (!deck || !modal) return;

  resetCreationFlow();
  editingDeckId = deckId;

  // Make edit mode unmistakable instead of reusing the "new collection" chrome.
  modal.classList.add('is-editing');
  const modalTitle = document.getElementById('createDeckTitle');
  if (modalTitle) modalTitle.textContent = 'Edit Collection';
  const manualBack = document.getElementById('manualBackBtn');
  if (manualBack) manualBack.textContent = 'Cancel';

  const createBtn = document.getElementById('colorCreateBtn');
  if (createBtn) createBtn.textContent = 'Save Changes';

  // Pre-fill details
  const name = document.getElementById('newDeckName');
  const desc = document.getElementById('newDeckDescription');
  if (name) name.value = deck.name || '';
  if (desc) desc.value = deck.description || '';

  // Category
  if (deck.collection) {
    const pill = document.querySelector(`#newDeckCollectionGroup .category-pill[data-value="${deck.collection}"]`);
    if (pill) pill.click();
  }

  // Color
  applyColorSelection(colorForFolder(deck.id));

  editReturnDestination = 'decks';
  modal.classList.remove('hidden');
  showPage('createDeckModal', { nav: 'add' });
  showCreationStep('manualAddStep');

  // Show the real collection in the preview, not the "0 questions" placeholder.
  const previewTitle = document.querySelector('.color-preview-title');
  if (previewTitle) previewTitle.textContent = deck.name || 'Your collection';
  const previewDesc = document.querySelector('.color-preview-desc');
  if (previewDesc) previewDesc.textContent = deck.description || '';
  const previewCount = document.querySelector('.color-preview-count');
  if (previewCount) previewCount.textContent = questionCountLabel((deck.questions || []).length);

  updateColorPreview(selectedDeckColor);
}

window.openEditCollectionModal = openEditCollectionModal;

function updateColorPreview(color) {
  const previewCard = document.getElementById('colorPreviewCard');
  if (!previewCard) return;

  const properties = folderCssProperties(color, resolvedAppearance());
  Object.keys(properties).forEach((property) => {
    previewCard.style.setProperty(property, properties[property]);
  });
}

// Keep the radio palette, the custom picker and the live preview in one state.
// Custom colours leave every radio unchecked instead of silently snapping the
// user back to the first preset.
function applyColorSelection(color) {
  const normalized = normalizeHexColor(color, DEFAULT_DECK_COLOR);
  const radios = Array.from(document.querySelectorAll('input[name="selectedColor"]'));
  radios.forEach((radio) => {
    radio.checked = safeColor(radio.value) === normalized;
  });
  selectedDeckColor = normalized;

  const customInput = document.getElementById('customDeckColor');
  if (customInput) customInput.value = normalized;

  updateColorPreview(normalized);
}

function closeModals() {
  const addQuestionsModal = document.getElementById('addQuestionsModal');
  const addQuestionsWasOpen = Boolean(addQuestionsModal && !addQuestionsModal.classList.contains('hidden'));

  // Destinations and deck details are pages, not modals. Only true overlays
  // close here, so closing one can never navigate away from the current page.
  ['themeModal', 'addQuestionsModal', 'resetDataModal', 'mixDecksModal', 'moveQuestionsModal', 'folderMenuModal', 'folderColorModal'].forEach((id) => {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('hidden');
  });
  folderColorTargetId = null;

  // Cancel means cancel: drop partial questions/details/file selection.
  if (addQuestionsWasOpen) resetQuestionEditor();

  // The nav bar is stationary; only the page pane animates.
  updateBottomNav(currentDestination);
}

function handleCreateDeck(e) {
  e.preventDefault();

  const name = document.getElementById('newDeckName').value.trim();
  const description = document.getElementById('newDeckDescription').value.trim();
  const collection = document.getElementById('newDeckCollection').value;

  if (!name || !description) {
    showAlertModal({ title: 'Missing Fields', message: 'Please fill in all fields.', type: 'warning' });
    return;
  }

  if (!collection) {
    showAlertModal({ title: 'Choose a Category', message: 'Please select a category for this collection.', type: 'warning' });
    return;
  }

  // Check for duplicate deck name, ignoring the deck being edited.
  const existingDeck = findDeckByName(name, editingDeckId);
  if (existingDeck) {
    showAlertModal({ title: 'Duplicate Deck', message: 'A deck with this name already exists. Please choose a different name.', type: 'warning' });
    return;
  }

  // Store details temporarily - color selection is the final step
  pendingDeckDetails = { name, description, category: collection };
  colorStepOrigin = 'manualAddStep';

  // Nothing is written to storage until Create Collection is pressed.
  window_importedQuestions = [];

  // Go to color selection step (final step)
  showCreationStep('colorSelectStep');
  updateColorPreviewMeta();

  // Reset color selection, pre-selecting the deck's colour when editing.
  let initialColor = DEFAULT_DECK_COLOR;
  if (editingDeckId) {
    const ed = allDecks.find(d => d.id === editingDeckId);
    if (ed) initialColor = colorForFolder(ed.id);
  }
  applyColorSelection(initialColor);
}

function handleCsvImport(e) {
  e.preventDefault();

  const fileInput = document.getElementById('csvFile');
  const file = fileInput.files[0];

  if (!file) {
    showAlertModal({ title: 'No File Selected', message: 'Please select a CSV file.', type: 'warning' });
    return;
  }

  const reader = new FileReader();
  reader.onload = function(event) {
    try {
      const rows = parseCsv(event.target.result);
      if (rows.length < 2) {
        showAlertModal({ title: 'Invalid CSV', message: 'CSV file must have a header row and at least one question.', type: 'error' });
        return;
      }

      const questions = csvRowsToQuestions(rows);
      if (questions.length === 0) {
        showAlertModal({ title: 'No Questions Found', message: 'No valid questions found in CSV (all may be duplicates).', type: 'warning' });
        return;
      }

      // Store imported questions temporarily
      window_importedQuestions = questions;

      // Show deck details step
      showDeckDetailsStep(questions.length);
      showToast(`Imported ${questions.length} ${questions.length === 1 ? 'question' : 'questions'}.`, 'success');

    } catch (error) {
      showAlertModal({ title: 'Parse Error', message: 'Error parsing CSV: ' + error.message, type: 'error' });
    }
  };
  reader.readAsText(file);
}

// Quote-aware CSV parser: keeps commas, quotes and line breaks inside fields.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const input = String(text || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && next === '\n') i += 1;
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  return rows;
}

function normalizeCsvHeader(value) {
  return String(value || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

// Check if an identical question already exists in the target deck (same en and tl text).
// Duplicates across different decks are allowed on purpose.
function isDuplicateQuestion(en, tl, deck, excludeId = null) {
  const normalizedEn = (en || '').trim().toLowerCase();
  const normalizedTl = (tl || '').trim().toLowerCase();
  if (!normalizedEn || !normalizedTl) return false;
  if (!deck || !Array.isArray(deck.questions)) return false;

  for (const q of deck.questions) {
    if (excludeId && q && q.id === excludeId) continue;
    const qEn = (q.en || '').trim().toLowerCase();
    const qTl = (q.tl || '').trim().toLowerCase();
    if (qEn === normalizedEn && qTl === normalizedTl) return true;
  }
  return false;
}

// Deduplicate an array of questions within the same import only.
function deduplicateQuestions(questions) {
  const seen = new Set();
  const result = [];
  for (const q of questions) {
    const key = ((q.en || '').trim().toLowerCase()) + '|' + ((q.tl || '').trim().toLowerCase());
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(q);
  }
  return result;
}

function csvRowsToQuestions(rows) {
  if (!rows || rows.length < 2) return [];

  const headers = rows[0].map(normalizeCsvHeader);
  const findIndex = (...names) => headers.findIndex((header) => names.includes(header));

  let enIndex = findIndex('question_en', 'en', 'english', 'question');
  let tlIndex = findIndex('question_tl', 'tl', 'tagalog', 'taglish', 'filipino');
  const reflectionIndex = findIndex('reflection', 'answer', 'explanation', 'back');

  if (enIndex === -1) enIndex = 0;
  if (tlIndex === -1) tlIndex = 1;

  const questions = [];
  rows.slice(1).forEach((row) => {
    const en = String(row[enIndex] || '').trim();
    const tl = String(row[tlIndex] || '').trim();
    const reflection = reflectionIndex >= 0 ? String(row[reflectionIndex] || '').trim() : '';

    if (!en && !tl) return;

    const question = { en, tl };
    if (reflection) question.reflection = reflection;
    questions.push(question);
  });

  // Remove duplicates within this import and against existing decks
  return deduplicateQuestions(questions);
}

function showDeckDetailsStep(questionCount) {
  showCreationStep('deckDetailsStep');

  // Remove any existing import info message
  const detailsForm = document.getElementById('deckDetailsForm');
  if (detailsForm) {
    const existingInfo = detailsForm.querySelector('.import-info-msg');
    if (existingInfo) existingInfo.remove();

    if (Number.isFinite(questionCount)) {
      const info = document.createElement('div');
      info.className = 'import-info-msg';
      info.textContent = `${questionCount} ${questionCount === 1 ? 'question' : 'questions'} ready to import.`;
      detailsForm.prepend(info);
    }
  }
}

function handleDeckDetails(e) {
  e.preventDefault();

  const name = document.getElementById('deckName').value.trim();
  const description = document.getElementById('deckDescription').value.trim();
  const category = document.getElementById('deckCategory').value;

  if (!name || !description) {
    showAlertModal({ title: 'Missing Fields', message: 'Please fill in all fields.', type: 'warning' });
    return;
  }

  if (!category) {
    showAlertModal({ title: 'Choose a Category', message: 'Please select a category for this collection.', type: 'warning' });
    return;
  }

  // Same duplicate-name rule as the manual path, including CSV imports.
  if (findDeckByName(name, editingDeckId)) {
    showAlertModal({ title: 'Duplicate Deck', message: 'A deck with this name already exists. Please choose a different name.', type: 'warning' });
    return;
  }

  // Store details temporarily - color selection is the final step
  pendingDeckDetails = { name, description, category };
  colorStepOrigin = 'csvImportStep';

  // Go to color selection step (final step)
  showCreationStep('colorSelectStep');
  updateColorPreviewMeta();

  // Reset color selection, pre-selecting the deck's colour when editing.
  let initialColor = DEFAULT_DECK_COLOR;
  if (editingDeckId) {
    const ed = allDecks.find(d => d.id === editingDeckId);
    if (ed) initialColor = colorForFolder(ed.id);
  }
  applyColorSelection(initialColor);
}

// The one and only place a collection is written. Runs when the user presses
// "Create Collection" on the final step.
function createPendingCollection() {
  if (isCreatingCollection) return;

  if (!isFolderHexColor(selectedDeckColor)) {
    showAlertModal({ title: 'Missing Selection', message: 'Please select a color.', type: 'warning' });
    return;
  }

  if (!pendingDeckDetails || !pendingDeckDetails.name) {
    showAlertModal({ title: 'Missing Details', message: 'Missing collection details. Please start over.', type: 'error' });
    return;
  }

  const { name, description, category } = pendingDeckDetails;
  if (!category) {
    showAlertModal({ title: 'Choose a Category', message: 'Please select a category for this collection.', type: 'warning' });
    return;
  }

  // Re-check at the final write so a stale pending form can never create a duplicate.
  if (findDeckByName(name, editingDeckId)) {
    showAlertModal({ title: 'Duplicate Deck', message: 'A deck with this name already exists. Please choose a different name.', type: 'warning' });
    return;
  }

  isCreatingCollection = true;
  try {
    const color = normalizeHexColor(selectedDeckColor);

    if (editingDeckId) {
      const deck = allDecks.find((d) => d.id === editingDeckId);
      if (!deck) {
        showAlertModal({ title: 'Not Found', message: 'Collection no longer exists.', type: 'error' });
        return;
      }
      const previous = { name: deck.name, description: deck.description, collection: deck.collection, color: deck.color };
      deck.name = name;
      deck.description = description;
      deck.collection = category;
      deck.color = color;

      if (!persistDeckEdit(deck)) {
        // Roll back on failure
        deck.name = previous.name;
        deck.description = previous.description;
        deck.collection = previous.collection;
        deck.color = previous.color;
        notifySaveFailure();
        return;
      }

      // A saved folder colour wins over deck.color, so an edit that changes the
      // colour must update the map as well or the folder would keep the old one.
      rememberFolderColor(deck.id, color);

      editingDeckId = null;
      highlightDeckId = deck.id;
      highlightDeckKind = 'updated';
      goToDestination('decks');
      renderFeaturedCard();
      renderHomeDeckPreview();
      renderDecksList();
      renderCollectionsTab();
      refreshFolderSurfaces();
      showToast(`Updated collection: "${name}".`, 'success');
      window.setTimeout(revealHighlightedFolder, 380);
      return;
    }

    const deckId = `custom_${Date.now()}`;
    const questions = (Array.isArray(window_importedQuestions) ? window_importedQuestions : []).map((question, index) => ({
      ...question,
      id: `${deckId}_q${index}`,
    }));

    const newDeck = {
      id: deckId,
      name,
      description,
      collection: category,
      count: questions.length,
      questions,
      color,
      theme: themeForCollection(category),
      isCustom: true,
    };

    const nextDecks = allDecks.concat(newDeck);
    // Persist first: only show the collection if the write actually succeeded.
    if (!writeJson(CUSTOM_DECKS_KEY, customDecksFrom(nextDecks))) {
      notifySaveFailure();
      return;
    }

    allDecks = nextDecks;
    highlightDeckId = deckId;
    highlightDeckKind = 'created';
    goToDestination('decks');

    showToast(`Created collection: "${name}" with ${newDeck.count} ${newDeck.count === 1 ? 'question' : 'questions'}.`, 'success');

    // A blank folder starts empty, so open its details straight away instead
    // of leaving a deck that looks finished but has nothing to play.
    if (newDeck.count === 0) {
      window.setTimeout(() => window.viewDeckDetails(newDeck.id), 260);
    } else {
      window.setTimeout(revealHighlightedFolder, 380);
    }
  } finally {
    isCreatingCollection = false;
    editingDeckId = null;
  }
}

function switchToManualAdd() {
  // Manual collections start with zero questions, never the leftovers of a
  // cancelled or abandoned CSV import.
  window_importedQuestions = [];
  pendingDeckDetails = null;
  showCreationStep('manualAddStep');
}

function switchBackToCSVStep() {
  pendingDeckDetails = null;
  showCreationStep('csvImportStep');
}

function updateQuestionsSelectionState() {
  const preview = document.getElementById('deckQuestionsPreview');
  const toolbar = document.getElementById('questionsToolbar');
  const selectAll = document.getElementById('selectAllQuestions');
  const countEl = document.getElementById('questionsSelectedCount');
  const deleteBtn = document.getElementById('bulkDeleteQuestionsBtn');
  const moveBtn = document.getElementById('bulkMoveQuestionsBtn');
  if (!preview) return;

  const boxes = Array.from(preview.querySelectorAll('.question-select-checkbox'));
  const selected = boxes.filter((box) => box.checked).length;

  if (toolbar) toolbar.classList.toggle('hidden', boxes.length === 0);
  if (countEl) countEl.textContent = `${selected} selected`;
  if (deleteBtn) deleteBtn.disabled = selected === 0;
  if (moveBtn) moveBtn.disabled = selected === 0;
  if (selectAll) {
    selectAll.checked = boxes.length > 0 && selected === boxes.length;
    selectAll.indeterminate = selected > 0 && selected < boxes.length;
  }
}

async function deleteSelectedQuestions() {
  if (!currentDeck || !Array.isArray(currentDeck.questions)) return;

  const preview = document.getElementById('deckQuestionsPreview');
  if (!preview) return;
  const selectedIds = new Set(
    Array.from(preview.querySelectorAll('.question-select-checkbox:checked'))
      .map((box) => box.dataset.questionId)
      .filter(Boolean),
  );
  if (selectedIds.size === 0) return;

  const count = selectedIds.size;
  const confirmed = await showConfirmModal({
    title: `Delete ${count} ${count === 1 ? 'question' : 'questions'}?`,
    description: `You are about to remove ${count} selected ${count === 1 ? 'question' : 'questions'} from "${currentDeck.name}".`,
    warning: 'You can undo this for a few seconds.',
    confirmText: 'Delete selected',
    cancelText: 'Cancel',
    isDanger: true,
  });
  if (!confirmed) return;

  const deck = currentDeck;
  const previousQuestions = currentDeck.questions;
  const removedEntries = previousQuestions
    .map((question, index) => ({ question, index }))
    .filter((entry) => selectedIds.has(entry.question.id));
  const nextQuestions = previousQuestions.filter((question) => !selectedIds.has(question.id));
  currentDeck.questions = nextQuestions;
  currentDeck.count = nextQuestions.length;

  if (!saveDeckQuestions(currentDeck)) {
    currentDeck.questions = previousQuestions;
    currentDeck.count = previousQuestions.length;
    notifySaveFailure();
    return;
  }

  refreshDeckCounts();
  renderCollectionsTab();
  renderDecksList();
  renderQuestionsPreview();
  refreshCurrentDeckSession(deck);

  const countEl = document.getElementById('infoDeckCount');
  if (countEl) {
    countEl.textContent = `${questionCountLabel(currentDeck.count || 0)} in this deck`;
  }

  showToast(`${count} ${count === 1 ? 'question' : 'questions'} deleted.`, 'success', 6000, {
    label: 'Undo',
    onClick: () => undoQuestionDeletion(deck, removedEntries),
  });
}

function undoQuestionDeletion(deck, entries) {
  if (!deck || !Array.isArray(deck.questions) || !Array.isArray(entries) || entries.length === 0) return;
  if (!allDecks.some((item) => item.id === deck.id)) return;

  const previousQuestions = deck.questions.slice();
  const existingIds = new Set(deck.questions.map((question) => question && question.id).filter(Boolean));

  entries
    .slice()
    .sort((a, b) => a.index - b.index)
    .forEach((entry) => {
      const question = entry && entry.question;
      if (!question || (question.id && existingIds.has(question.id))) return;
      const at = Math.max(0, Math.min(Number(entry.index) || 0, deck.questions.length));
      deck.questions.splice(at, 0, question);
      if (question.id) existingIds.add(question.id);
    });

  deck.count = deck.questions.length;

  if (!saveDeckQuestions(deck)) {
    deck.questions = previousQuestions;
    deck.count = previousQuestions.length;
    notifySaveFailure();
    return;
  }

  refreshDeckCounts();
  renderCollectionsTab();
  renderDecksList();
  if (currentDeck && currentDeck.id === deck.id) {
    renderQuestionsPreview();
    refreshCurrentDeckSession(deck);
    const countEl = document.getElementById('infoDeckCount');
    if (countEl) countEl.textContent = `${questionCountLabel(deck.count || 0)} in this deck`;
  }

  showToast(`Restored ${entries.length} ${entries.length === 1 ? 'question' : 'questions'}.`, 'success');
}

window.removeQuestion = async function(questionId) {
  if (!currentDeck || !Array.isArray(currentDeck.questions)) return;

  const confirmed = await showConfirmModal({
    title: 'Remove this question?',
    description: 'You are about to remove this question from the deck.',
    warning: 'You can undo this for a few seconds.',
    confirmText: 'Remove',
    cancelText: 'Cancel',
    isDanger: true,
  });

  if (!confirmed) return;

  const deck = currentDeck;
  const removedIndex = deck.questions.findIndex((q) => q && q.id === questionId);
  if (removedIndex < 0) return;
  const removedQuestion = deck.questions[removedIndex];
  const nextQuestions = deck.questions.filter((q) => q.id !== questionId);
  const previousQuestions = deck.questions;
  currentDeck.questions = nextQuestions;
  currentDeck.count = nextQuestions.length;

  const saved = saveDeckQuestions(currentDeck);
  if (!saved) {
    currentDeck.questions = previousQuestions;
    currentDeck.count = previousQuestions.length;
    notifySaveFailure();
    return;
  }

  refreshDeckCounts();
  renderCollectionsTab();
  renderDecksList();
  renderQuestionsPreview();
  refreshCurrentDeckSession(deck);

  const countEl = document.getElementById('infoDeckCount');
  if (countEl) {
    countEl.textContent = `${questionCountLabel(currentDeck.count || 0)} in this deck`;
  }

  showToast('Question removed.', 'success', 6000, {
    label: 'Undo',
    onClick: () => undoQuestionDeletion(deck, [{ question: removedQuestion, index: removedIndex }]),
  });
};

function handleAddQuestion(e) {
  e.preventDefault();

  const en = document.getElementById('addQuestionsEn').value.trim();
  const tl = document.getElementById('addQuestionsTl').value.trim();

  if (!en || !tl) {
    showAlertModal({ title: 'Missing Fields', message: 'Please fill in both questions.', type: 'warning' });
    return;
  }

  if (!currentDeck) {
    showAlertModal({ title: 'No Deck', message: 'No deck selected.', type: 'warning' });
    return;
  }

  // Only exact duplicates inside the same deck are blocked. The same question
  // may live in different decks. While editing, the question being edited is
  // excluded from the duplicate check.
  if (isDuplicateQuestion(en, tl, currentDeck, editingQuestionId)) {
    showAlertModal({ title: 'Duplicate Question', message: 'This question already exists in this collection.', type: 'warning' });
    return;
  }

  if (editingQuestionId) {
    const index = currentDeck.questions.findIndex((question) => question && question.id === editingQuestionId);
    if (index < 0) {
      resetQuestionEditor();
      showAlertModal({ title: 'Question Not Found', message: 'That question is no longer in this collection.', type: 'error' });
      return;
    }

    const previous = { ...currentDeck.questions[index] };
    currentDeck.questions[index] = { ...previous, en, tl };

    if (!saveDeckQuestions(currentDeck)) {
      currentDeck.questions[index] = previous;
      notifySaveFailure();
      return;
    }

    resetQuestionEditor();
    refreshDeckCounts();
    renderCollectionsTab();
    renderDecksList();
    renderQuestionsPreview();
    refreshCurrentDeckSession(currentDeck);

    const infoCountEl = document.getElementById('infoDeckCount');
    if (infoCountEl && currentDeck) {
      infoCountEl.textContent = `${questionCountLabel(currentDeck.count || 0)} in this deck`;
    }

    showToast('Question updated.', 'success');
    return;
  }

  // Add question to current deck
  const question = {
    id: `${currentDeck.id || 'deck'}_q${Date.now()}`,
    en,
    tl,
  };
  currentDeck.questions.push(question);
  currentDeck.count = currentDeck.questions.length;

  // Persist for custom, handmade and built-in decks alike.
  if (!saveDeckQuestions(currentDeck)) {
    currentDeck.questions.pop();
    currentDeck.count = currentDeck.questions.length;
    notifySaveFailure();
    return;
  }

  refreshDeckCounts();
  renderCollectionsTab();
  renderDecksList();

  // Keep the info dialog's count in sync while it is open.
  const infoCountEl = document.getElementById('infoDeckCount');
  if (infoCountEl && currentDeck) {
    infoCountEl.textContent = `${questionCountLabel(currentDeck.count || 0)} in this deck`;
  }

  // Clear form
  document.getElementById('addQuestionsForm').reset();

  // Update preview
  renderQuestionsPreview();
  refreshCurrentDeckSession(currentDeck);

  showToast(`Question added! Total: ${currentDeck.count} ${currentDeck.count === 1 ? 'question' : 'questions'}`, 'success');
}

function resetQuestionEditor() {
  editingQuestionId = null;
  const form = document.getElementById('addQuestionsForm');
  if (form) form.reset();
  const submitBtn = document.getElementById('addQuestionSubmitBtn');
  if (submitBtn) submitBtn.textContent = 'Add Question';
  const cancelBtn = document.getElementById('cancelEditQuestionBtn');
  if (cancelBtn) cancelBtn.classList.add('hidden');
}

function startEditingQuestion(questionId) {
  if (!currentDeck || !Array.isArray(currentDeck.questions)) return;
  const question = currentDeck.questions.find((item) => item && item.id === questionId);
  if (!question) return;

  editingQuestionId = questionId;
  const enInput = document.getElementById('addQuestionsEn');
  const tlInput = document.getElementById('addQuestionsTl');
  if (enInput) enInput.value = question.en || '';
  if (tlInput) tlInput.value = question.tl || '';

  const submitBtn = document.getElementById('addQuestionSubmitBtn');
  if (submitBtn) submitBtn.textContent = 'Save Changes';
  const cancelBtn = document.getElementById('cancelEditQuestionBtn');
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  const form = document.getElementById('addQuestionsForm');
  if (form && typeof form.scrollIntoView === 'function') {
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (enInput) enInput.focus({ preventScroll: true });
}

function renderQuestionsPreview() {
  const preview = document.getElementById('deckQuestionsPreview');
  if (!preview) return;
  if (!currentDeck || !currentDeck.questions || currentDeck.questions.length === 0) {
    preview.innerHTML = '<div class="questions-empty">No questions yet</div>';
    updateQuestionsSelectionState();
    return;
  }

  const lastIndex = currentDeck.questions.length - 1;
  const html = currentDeck.questions.map((q, idx) => `
    <div class="question-item">
      <input class="question-select-checkbox" type="checkbox" data-question-id="${escapeHtml(q.id)}" aria-label="Select question ${idx + 1}">
      <div class="question-item-content">
        <div class="question-index">${idx + 1}.</div>
        <div class="question-text">${escapeHtml(q.en)}</div>
        <div class="question-text-tl">${escapeHtml(q.tl)}</div>
      </div>
      <div class="question-item-actions">
        <div class="question-order-btns">
          <button class="question-order-btn" data-question-id="${escapeHtml(q.id)}" data-direction="up" type="button" aria-label="Move question ${idx + 1} up" ${idx === 0 ? 'disabled' : ''}><span class="icon-wrapper" data-icon="chevron-up"></span></button>
          <button class="question-order-btn" data-question-id="${escapeHtml(q.id)}" data-direction="down" type="button" aria-label="Move question ${idx + 1} down" ${idx === lastIndex ? 'disabled' : ''}><span class="icon-wrapper" data-icon="chevron-down"></span></button>
        </div>
        <button class="question-edit-btn" data-question-id="${escapeHtml(q.id)}" type="button" aria-label="Edit question"><span class="icon-wrapper" data-icon="pencil"></span></button>
        <button class="question-remove-btn" data-question-id="${escapeHtml(q.id)}" type="button" aria-label="Remove question">&times;</button>
      </div>
    </div>
  `).join('');

  preview.innerHTML = html;
  renderAllIcons();

  preview.querySelectorAll('.question-select-checkbox').forEach((box) => {
    box.addEventListener('change', updateQuestionsSelectionState);
  });
  preview.querySelectorAll('.question-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => startEditingQuestion(btn.dataset.questionId));
  });
  preview.querySelectorAll('.question-order-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      moveQuestionByOffset(btn.dataset.questionId, btn.dataset.direction === 'up' ? -1 : 1);
    });
  });
  preview.querySelectorAll('.question-remove-btn').forEach((btn) => {
    btn.addEventListener('click', () => window.removeQuestion(btn.dataset.questionId));
  });

  updateQuestionsSelectionState();
}

function openAddQuestionsModal() {
  if (!currentDeck) {
    showAlertModal({ title: 'No Deck', message: 'Please select a deck first.', type: 'warning' });
    return;
  }

  document.getElementById('addQuestionsTitle').textContent = currentDeck.name;
  document.getElementById('addQuestionsModal').classList.remove('hidden');

  // Clear form and any edit state.
  resetQuestionEditor();

  // Show current questions
  renderQuestionsPreview();
}


// ---------------------------------------------------------------------------
// MIX DECKS
// ---------------------------------------------------------------------------

function getMixableDecks() {
  return allDecks.filter((deck) => deck
    && deck.id !== 'handmade'
    && !deck.isHandmade
    && Array.isArray(deck.questions)
    && deck.questions.length > 0);
}

function updateMixDecksState() {
  const list = document.getElementById('mixDecksList');
  const startBtn = document.getElementById('mixDecksStartBtn');
  if (!list || !startBtn) return;
  const selected = list.querySelectorAll('.mix-deck-checkbox:checked').length;
  startBtn.disabled = selected < 2;
  startBtn.textContent = selected < 2
    ? 'Pick at least 2 decks'
    : `Start mixed session (${selected})`;
}

function openMixDecksModal() {
  const modal = document.getElementById('mixDecksModal');
  const list = document.getElementById('mixDecksList');
  if (!modal || !list) return;

  const decks = getMixableDecks();
  if (decks.length < 2) {
    showAlertModal({
      title: 'Not Enough Decks',
      message: 'You need at least two collections with questions to mix.',
      type: 'warning',
    });
    return;
  }

  list.innerHTML = decks.map((deck) => `
    <label class="picker-option">
      <input class="mix-deck-checkbox" type="checkbox" value="${escapeHtml(deck.id)}">
      <span class="picker-option-text">${escapeHtml(deck.name)}</span>
      <span class="picker-option-meta">${questionCountLabel(deck.questions.length)}</span>
    </label>
  `).join('');

  const startBtn = document.getElementById('mixDecksStartBtn');
  if (startBtn) {
    startBtn.disabled = true;
    startBtn.textContent = 'Pick at least 2 decks';
    startBtn.onclick = startMixSession;
  }

  list.querySelectorAll('.mix-deck-checkbox').forEach((box) => {
    box.addEventListener('change', updateMixDecksState);
  });

  modal.classList.remove('hidden');
}

function startMixSession() {
  const list = document.getElementById('mixDecksList');
  if (!list) return;
  const ids = new Set(
    Array.from(list.querySelectorAll('.mix-deck-checkbox:checked')).map((box) => box.value),
  );
  const chosen = getMixableDecks().filter((deck) => ids.has(deck.id));
  if (chosen.length < 2) return;

  const questions = [];
  chosen.forEach((deck) => {
    ensureQuestionIdsForDeck(deck);
    deck.questions.forEach((question) => {
      if (question) questions.push({ ...question });
    });
  });

  if (questions.length === 0) {
    showAlertModal({ title: 'No Questions', message: 'The chosen collections have no questions.', type: 'warning' });
    return;
  }

  const names = chosen.map((deck) => deck.name);
  let title = names.join(' + ');
  if (title.length > 42) title = `${chosen.length} mixed collections`;

  const mixedDeck = {
    id: `mix_${Date.now()}`,
    name: title,
    description: `Questions from ${chosen.length} collections`,
    collection: 'mixed',
    color: DEFAULT_DECK_COLOR,
    questions,
    count: questions.length,
    isMix: true,
  };

  const modal = document.getElementById('mixDecksModal');
  if (modal) modal.classList.add('hidden');
  startDeckSession(mixedDeck, { fresh: true, shuffle: true });
  showToast(`Mixing ${chosen.length} collections · ${questions.length} cards.`, 'success');
}

window.openMixDecksModal = openMixDecksModal;

// ---------------------------------------------------------------------------
// REORDER AND MOVE QUESTIONS
// ---------------------------------------------------------------------------

function restoreQuestions(deck, snapshot) {
  if (!deck || !Array.isArray(deck.questions) || !Array.isArray(snapshot)) return;
  deck.questions.length = 0;
  snapshot.forEach((question) => deck.questions.push(question));
}

function getSelectedQuestionIds() {
  const preview = document.getElementById('deckQuestionsPreview');
  if (!preview) return [];
  return Array.from(preview.querySelectorAll('.question-select-checkbox:checked'))
    .map((box) => box.dataset.questionId)
    .filter(Boolean);
}

function moveQuestionByOffset(questionId, offset) {
  if (!currentDeck || !Array.isArray(currentDeck.questions)) return;
  const index = currentDeck.questions.findIndex((question) => question && question.id === questionId);
  if (index < 0) return;
  const target = index + offset;
  if (target < 0 || target >= currentDeck.questions.length) return;

  const snapshot = currentDeck.questions.slice();
  const swap = currentDeck.questions[index];
  currentDeck.questions[index] = currentDeck.questions[target];
  currentDeck.questions[target] = swap;

  if (!saveDeckQuestions(currentDeck)) {
    restoreQuestions(currentDeck, snapshot);
    notifySaveFailure();
    return;
  }

  renderQuestionsPreview();
  refreshCurrentDeckSession(currentDeck);
}

function openMoveQuestionsModal() {
  if (!currentDeck || !Array.isArray(currentDeck.questions)) return;
  const selectedIds = getSelectedQuestionIds();
  if (selectedIds.length === 0) return;

  const modal = document.getElementById('moveQuestionsModal');
  const list = document.getElementById('moveQuestionsList');
  if (!modal || !list) return;

  const targets = allDecks.filter((deck) => deck
    && deck.id !== currentDeck.id
    && Array.isArray(deck.questions));

  if (targets.length === 0) {
    showAlertModal({
      title: 'No Other Collections',
      message: 'Create another collection before moving questions.',
      type: 'warning',
    });
    return;
  }

  list.innerHTML = targets.map((deck) => `
    <button class="picker-option" type="button" data-target-deck-id="${escapeHtml(deck.id)}">
      <span class="picker-option-text">${escapeHtml(deck.name)}</span>
      <span class="picker-option-meta">${questionCountLabel(deck.questions.length)}</span>
    </button>
  `).join('');

  list.querySelectorAll('[data-target-deck-id]').forEach((btn) => {
    btn.addEventListener('click', () => moveSelectedQuestions(btn.dataset.targetDeckId));
  });

  const titleEl = document.getElementById('moveQuestionsTitle');
  if (titleEl) {
    titleEl.textContent = `Move ${selectedIds.length} ${selectedIds.length === 1 ? 'question' : 'questions'}`;
  }

  modal.classList.remove('hidden');
}

function moveSelectedQuestions(targetDeckId) {
  if (!currentDeck || !Array.isArray(currentDeck.questions)) return;
  const target = allDecks.find((deck) => deck && deck.id === targetDeckId);
  if (!target || target.id === currentDeck.id) return;

  const selectedIds = new Set(getSelectedQuestionIds());
  if (selectedIds.size === 0) return;

  const moving = currentDeck.questions.filter((question) => question && selectedIds.has(question.id));
  if (moving.length === 0) return;

  ensureQuestionIdsForDeck(target);

  const sourceSnapshot = currentDeck.questions.slice();
  const targetSnapshot = target.questions.slice();
  const movedIds = new Set();
  let skipped = 0;

  moving.forEach((question) => {
    // The same question may live in two decks, but never twice in one deck.
    if (isDuplicateQuestion(question.en, question.tl, target)) {
      skipped += 1;
      return;
    }
    target.questions.push({
      ...question,
      id: `${target.id || 'deck'}_q${Date.now()}_${target.questions.length}`,
    });
    movedIds.add(question.id);
  });

  if (movedIds.size === 0) {
    showAlertModal({
      title: 'Already There',
      message: `Every selected question already exists in "${target.name}".`,
      type: 'warning',
    });
    return;
  }

  for (let i = currentDeck.questions.length - 1; i >= 0; i -= 1) {
    const question = currentDeck.questions[i];
    if (question && movedIds.has(question.id)) currentDeck.questions.splice(i, 1);
  }

  // Save the receiving deck first: if storage fails halfway, the question
  // stays in both decks rather than disappearing from the source.
  const targetOk = saveDeckQuestions(target);
  const sourceOk = saveDeckQuestions(currentDeck);
  if (!sourceOk || !targetOk) {
    restoreQuestions(currentDeck, sourceSnapshot);
    restoreQuestions(target, targetSnapshot);
    saveDeckQuestions(target);
    saveDeckQuestions(currentDeck);
    notifySaveFailure();
    return;
  }

  const modal = document.getElementById('moveQuestionsModal');
  if (modal) modal.classList.add('hidden');

  refreshDeckCounts();
  renderCollectionsTab();
  renderDecksList();
  renderQuestionsPreview();
  refreshCurrentDeckSession(currentDeck);

  const infoCountEl = document.getElementById('infoDeckCount');
  if (infoCountEl) infoCountEl.textContent = `${questionCountLabel(currentDeck.count || 0)} in this deck`;

  const suffix = skipped > 0
    ? ` ${skipped} duplicate${skipped === 1 ? '' : 's'} skipped.`
    : '';
  showToast(
    `Moved ${movedIds.size} ${movedIds.size === 1 ? 'question' : 'questions'} to "${target.name}".${suffix}`,
    'success',
  );
}

// Play Screen Event Listeners
function setupPlayScreenListeners() {
  const langPlayBtn = document.getElementById('langTogglePlay');
  const backBtn = document.getElementById('backBtn');
  const favBtn = document.getElementById('favoriteBtn');
  const favPlayBtn = document.getElementById('favoritesPlayBtn');
  const infoBtn = document.getElementById('infoBtn');
  const themeBtn = document.getElementById('themeBtn');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const drawBtn = document.getElementById('drawBtn');
  const card = document.getElementById('card');

  if (langPlayBtn) langPlayBtn.addEventListener('click', toggleLanguagePlay);
  if (backBtn) backBtn.addEventListener('click', goBack);
  if (favBtn) favBtn.addEventListener('click', toggleFavorite);
  if (favPlayBtn) favPlayBtn.addEventListener('click', openFavoritesView);
  if (themeBtn) themeBtn.addEventListener('click', openThemeModal);
  if (shuffleBtn) shuffleBtn.addEventListener('click', shuffleDeck);
  if (drawBtn) drawBtn.addEventListener('click', drawNextCard);

  if (infoBtn) infoBtn.addEventListener('click', () => {
    if (!currentDeck) return;
    infoDeckId = currentDeck.id;
    document.getElementById('infoDeckName').textContent = currentDeck.name;
    document.getElementById('infoDeckDescription').textContent = currentDeck.description;
    document.getElementById('infoDeckCount').textContent = `${questionCountLabel(currentDeck.count || 0)} in this deck`;

    // Wire up the Add Questions button
    const addQuestionsBtn = document.getElementById('addQuestionsToDeckBtn');
    if (addQuestionsBtn) {
      addQuestionsBtn.onclick = openAddQuestionsModal;
    }

    wireDeckCsvButton(currentDeck);
    wireDeckImportButton(currentDeck);

    // Wire up the Delete Deck button
    const deleteDeckBtn = document.getElementById('deleteDeckBtn');
    if (deleteDeckBtn) {
      if (currentDeck.isDefault || currentDeck.isHandmade || currentDeck.id === 'handmade') {
        deleteDeckBtn.style.display = 'none';
      } else {
        deleteDeckBtn.style.display = '';
        deleteDeckBtn.onclick = () => deleteDeck(currentDeck.id);
      }
    }

    // Details live on the Decks destination, not over the play screen.
    document.getElementById('playScreen').classList.remove('active');
    document.getElementById('homeScreen').classList.add('active');
    currentDestination = 'decks';
    currentTab = 'decks';
    showPage('deckInfoModal', { nav: 'decks' });
  });

  // Completion actions
  const completionShuffleBtn = document.getElementById('completionShuffleBtn');
  const completionRestartBtn = document.getElementById('completionRestartBtn');
  const completionBackBtn = document.getElementById('completionBackBtn');
  if (completionShuffleBtn) completionShuffleBtn.addEventListener('click', () => restartSession(true));
  if (completionRestartBtn) completionRestartBtn.addEventListener('click', () => restartSession(false));
  if (completionBackBtn) completionBackBtn.addEventListener('click', goBack);

  // Pointer gestures: drag to swipe, tap to flip.
  if (card) {
    card.addEventListener('pointerdown', handlePointerDown, false);
    card.addEventListener('pointermove', handlePointerMove, false);
    card.addEventListener('pointerup', handlePointerUp, false);
    card.addEventListener('pointercancel', handlePointerCancel, false);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleCardFlip();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        animateSwipe('left');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        animateSwipe('right');
      }
    });
  }
}

function toggleLanguagePlay() {
  currentLanguage = currentLanguage === 'en' ? 'tl' : 'en';
  setLanguage(currentLanguage);
  updateLanguageButtons();
  renderCardContent();
}

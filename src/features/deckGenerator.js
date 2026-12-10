// In-app deck generator: form, preview, save.
//
// The pool and sampler live in questionPool.js. This module only handles the
// modal, the language mapping and the write into the deck store.

import {
  findMatchingDeck,
  getRecentKeys,
  listThemes,
  loadTheme,
  recordRecentKeys,
  sampleQuestions,
} from './questionPool.js';
import { themeForGenerator } from './cardThemes.js';

export const GENERATOR_COUNTS = [20, 50, 100, 200];

export const GENERATOR_LANGUAGES = [
  { id: 'both', label: 'Both' },
  { id: 'en', label: 'English' },
  { id: 'tl', label: 'Taglish' },
];

export const GENERATOR_CATEGORIES = [
  { id: 'solo', label: 'Solo' },
  { id: 'together', label: 'Together' },
  { id: 'friends', label: 'Friends' },
];

const TAG_LABELS = {
  trait: 'Traits',
  feeling: 'Feelings',
  situation: 'Situations',
  behavior: 'Behavior',
  self: 'Self',
  love: 'Love',
  growth: 'Growth',
  family: 'Family',
  past: 'Past',
  future: 'Future',
  fear: 'Fear',
  loss: 'Loss',
  gratitude: 'Gratitude',
  values: 'Values',
  story: 'Stories',
  taste: 'Taste',
  dreams: 'Dreams',
  quirks: 'Quirks',
  trust: 'Trust',
  communication: 'Communication',
  conflict: 'Conflict',
  intimacy: 'Intimacy',
  boundaries: 'Boundaries',
  fun: 'Fun',
  friendship: 'Friendship',
  loyalty: 'Loyalty',
  history: 'History',
  distance: 'Distance',
  support: 'Support',
  honesty: 'Honesty',
  purpose: 'Purpose',
  doubt: 'Doubt',
  hope: 'Hope',
  meaning: 'Meaning',
  practice: 'Practice',
  playful: 'Playful',
  games: 'Games',
  challenge: 'Challenges',
  silly: 'Silly',
  imagination: 'Imagination',
  competition: 'Competition',
  nostalgia: 'Nostalgia',
  home: 'Home',
  parents: 'Parents',
  siblings: 'Siblings',
  childhood: 'Childhood',
  tradition: 'Traditions',
  care: 'Care',
  work: 'Work',
  ambition: 'Ambition',
  money: 'Money',
  success: 'Success',
  failure: 'Failure',
  balance: 'Balance',
  dream: 'Dreams',
  'would-you-rather': 'Would you rather',
};

const THEME_COLLECTION = {
  deep: 'solo',
  dislikes: 'together',
  'getting-to-know': 'friends',
  relationship: 'together',
  friends: 'friends',
  'faith-life': 'solo',
  'fun-games': 'friends',
  family: 'together',
  'work-money': 'solo',
};
const THEME_COLOR = {
  deep: '#3d2f5c',
  dislikes: '#7b2d3f',
  'getting-to-know': '#2f5d7c',
  relationship: '#a13d5a',
  friends: '#3f6f5a',
  'faith-life': '#5b5f8a',
  'fun-games': '#b9772f',
  family: '#8b5e3c',
  'work-money': '#2f6b6b',
};
const DEFAULT_COLOR = '#c9846f';

let deps = null;
let state = null;
let bound = false;

export function tagLabel(tag) {
  return TAG_LABELS[tag] || tag;
}

/**
 * English-only mirrors the English text into Taglish and the other way round,
 * so the flip always shows something.
 */
export function applyLanguage(cards, language) {
  return (cards || []).map((card) => {
    const en = String(card.en || '').trim();
    const tl = String(card.tl || '').trim();
    if (language === 'en') return { ...card, tl: en || tl };
    if (language === 'tl') return { ...card, en: tl || en };
    return { ...card, en, tl };
  });
}

export function baseDeckName(themeLabel, tag) {
  const label = String(themeLabel || 'Generated deck').trim();
  return tag ? `${label} · ${tagLabel(tag)}` : label;
}

export function uniqueDeckName(base, decks) {
  const taken = new Set(
    (decks || []).map((deck) => String(deck?.name || '').trim().toLowerCase()),
  );
  const root = String(base || 'Generated deck').trim() || 'Generated deck';
  if (!taken.has(root.toLowerCase())) return root;
  let index = 2;
  while (taken.has(`${root} ${index}`.toLowerCase())) index += 1;
  return `${root} ${index}`;
}

export function buildGeneratedDeck({
  id,
  name,
  cards,
  language = 'both',
  theme,
  themeLabel,
  tag = '',
  category = 'solo',
  color = DEFAULT_COLOR,
  themeForCollection = () => 'friendly',
}) {
  const questions = applyLanguage(cards, language).map((card, index) => ({
    id: `${id}_q${index}`,
    en: card.en,
    tl: card.tl,
    tag: card.tag,
  }));

  return {
    id,
    name,
    description: `Generated from ${themeLabel || theme}${tag ? ` · ${tagLabel(tag)}` : ''}`,
    collection: category,
    count: questions.length,
    questions,
    color,
    // Keep the generator theme, not the category, so the cards played from this
    // deck look like the theme the user generated.
    theme: themeForGenerator(theme, themeForCollection(category)),
    isCustom: true,
    generated: true,
  };
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function renderChoiceRow(container, options, isActive, onPick, className) {
  if (!container) return;
  container.replaceChildren();
  for (const option of options) {
    const button = element('button', className, option.label);
    button.type = 'button';
    button.setAttribute('role', 'radio');
    const active = isActive(option);
    button.setAttribute('aria-checked', String(active));
    if (active) button.classList.add('is-active');
    button.addEventListener('click', () => onPick(option));
    container.appendChild(button);
  }
}

function showStep(name) {
  const form = document.getElementById('generatorForm');
  const preview = document.getElementById('generatorPreview');
  if (form) form.classList.toggle('hidden', name !== 'form');
  if (preview) preview.classList.toggle('hidden', name !== 'preview');
  const title = document.getElementById('generateDeckTitle');
  if (title) title.textContent = name === 'preview' ? 'Review deck' : 'Generate a deck';
  // Both steps share one scroll container, so a step switch has to start at
  // the top or the new step opens halfway down.
  const page = document.getElementById('generateDeckModal');
  if (page) page.scrollTop = 0;
}

function close(reason = 'cancel') {
  // The host owns page visibility and the nav. Announce the close and let the
  // page switcher animate this page out and reveal Add (or Decks after a save).
  document.dispatchEvent(new CustomEvent('anonga:sheet-closed', { detail: { id: 'generateDeckModal', reason } }));
}

function currentTheme() {
  return listThemes().find((theme) => theme.id === state.theme) || null;
}

function renderThemes() {
  const container = document.getElementById('generatorThemes');
  renderChoiceRow(
    container,
    listThemes().map((theme) => ({ id: theme.id, label: theme.label })),
    (option) => option.id === state.theme,
    (option) => { selectTheme(option.id); },
    'settings-choice',
  );
}

function renderTags(tags) {
  const container = document.getElementById('generatorTags');
  const options = [{ id: '', label: 'Everything' }]
    .concat((tags || []).map((tag) => ({ id: tag, label: tagLabel(tag) })));
  renderChoiceRow(
    container,
    options,
    (option) => option.id === state.tag,
    (option) => {
      state.tag = option.id;
      renderTags(tags);
    },
    'generator-chip',
  );
}

function renderCounts() {
  renderChoiceRow(
    document.getElementById('generatorCounts'),
    GENERATOR_COUNTS.map((count) => ({ id: count, label: String(count) })),
    (option) => option.id === state.count,
    (option) => {
      state.count = option.id;
      renderCounts();
    },
    'settings-choice',
  );
}

function renderLanguages() {
  renderChoiceRow(
    document.getElementById('generatorLanguages'),
    GENERATOR_LANGUAGES,
    (option) => option.id === state.language,
    (option) => {
      state.language = option.id;
      renderLanguages();
    },
    'settings-choice',
  );
}

function renderCategories() {
  renderChoiceRow(
    document.getElementById('generatorCategories'),
    GENERATOR_CATEGORIES,
    (option) => option.id === state.category,
    (option) => {
      state.category = option.id;
      renderCategories();
    },
    'settings-choice',
  );
}

async function selectTheme(themeId) {
  state.theme = themeId;
  state.tag = '';
  state.category = THEME_COLLECTION[themeId] || 'solo';
  state.themeLabel = themeId;

  renderThemes();
  renderCategories();

  try {
    const pool = await loadTheme(themeId);
    state.themeLabel = pool.label || themeId;
    renderTags(pool.tags || []);
  } catch {
    renderTags([]);
  }
}

function renderPreview() {
  const nameInput = document.getElementById('generatorName');
  if (nameInput) nameInput.value = state.name;

  const language = GENERATOR_LANGUAGES.find((item) => item.id === state.language);
  const category = GENERATOR_CATEGORIES.find((item) => item.id === state.category);
  const summary = document.getElementById('generatorSummary');
  if (summary) {
    summary.textContent = [
      `${state.cards.length} questions`,
      language ? language.label : '',
      category ? category.label : '',
    ].filter(Boolean).join(' · ');
  }

  const list = document.getElementById('generatorList');
  if (!list) return;
  list.replaceChildren();

  state.cards.forEach((card, index) => {
    const item = element('div', 'generator-item');
    const text = element('div', 'generator-item-text');
    text.appendChild(element('p', 'generator-question', card.en));
    if (card.tl && card.tl !== card.en) {
      text.appendChild(element('p', 'generator-answer', card.tl));
    }
    item.appendChild(text);

    const remove = element('button', 'generator-remove', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove question ${index + 1}`);
    remove.addEventListener('click', () => {
      state.cards.splice(index, 1);
      renderPreview();
    });
    item.appendChild(remove);

    list.appendChild(item);
  });

  const save = document.getElementById('generatorSaveBtn');
  if (save) save.disabled = state.cards.length === 0;
}

async function draw() {
  const exclude = state.cards.length ? state.cards : [];
  let cards = await sampleQuestions({
    theme: state.theme,
    tag: state.tag || null,
    count: state.count,
    exclude,
    recent: getRecentKeys(state.theme),
    seed: state.seed,
  });

  // A small theme can be fully excluded by "Regenerate". Fall back to the
  // whole theme rather than showing an empty preview.
  if (!cards.length && exclude.length) {
    cards = await sampleQuestions({
      theme: state.theme,
      tag: state.tag || null,
      count: state.count,
      recent: getRecentKeys(state.theme),
      seed: state.seed + 1,
    });
  }

  state.cards = cards;
}

async function run() {
  const runBtn = document.getElementById('generatorRunBtn');
  const regenerateBtn = document.getElementById('generatorRegenerateBtn');
  const label = runBtn ? runBtn.textContent : '';
  if (runBtn) {
    runBtn.disabled = true;
    runBtn.textContent = 'Generating';
  }
  if (regenerateBtn) regenerateBtn.disabled = true;

  state.seed = state.seed ? state.seed + 1 : Math.floor(Math.random() * 1_000_000_000);

  try {
    await draw();
  } catch {
    deps.showToast('Could not build a deck from this theme.', 'error');
    return;
  } finally {
    if (runBtn) {
      runBtn.disabled = false;
      runBtn.textContent = label || 'Generate';
    }
    if (regenerateBtn) regenerateBtn.disabled = false;
  }

  const nameInput = document.getElementById('generatorName');
  const typed = nameInput ? nameInput.value.trim() : '';
  const auto = uniqueDeckName(baseDeckName(state.themeLabel, state.tag), deps.getDecks());
  state.name = typed && typed !== state.autoName ? typed : auto;
  state.autoName = auto;

  if (state.cards.length < state.count) {
    deps.showToast(
      `Only ${state.cards.length} fresh questions left in this focus.`,
      'info',
    );
  }

  showStep('preview');
  renderPreview();
}

function save() {
  const nameInput = document.getElementById('generatorName');
  const name = nameInput ? nameInput.value.trim() : '';
  if (!name) {
    deps.showToast('Give the deck a name first.', 'warning');
    return;
  }
  if (!state.cards.length) {
    deps.showToast('Keep at least one question.', 'warning');
    return;
  }

  const decks = deps.getDecks();
  const nameTaken = decks.some(
    (deck) => String(deck?.name || '').trim().toLowerCase() === name.toLowerCase(),
  );
  if (nameTaken) {
    deps.showToast('That deck name is already used.', 'warning');
    return;
  }

  const finalCards = applyLanguage(state.cards, state.language);
  if (findMatchingDeck(decks, finalCards)) {
    deps.showToast('This deck already exists. Regenerate for a new set.', 'warning');
    return;
  }

  const id = `custom_${Date.now()}`;
  const deck = buildGeneratedDeck({
    id,
    name,
    cards: state.cards,
    language: state.language,
    theme: state.theme,
    themeLabel: state.themeLabel,
    tag: state.tag,
    category: state.category,
    color: THEME_COLOR[state.theme] || DEFAULT_COLOR,
    themeForCollection: deps.themeForCollection,
  });

  if (!deps.addDeck(deck)) return;

  recordRecentKeys(state.theme, state.cards);
  close('saved');
  deps.showToast(`Created "${name}" with ${deck.count} questions.`, 'success');
}

function reset() {
  state = {
    theme: 'deep',
    themeLabel: 'Deep talk',
    tag: '',
    count: 50,
    language: 'both',
    category: 'solo',
    cards: [],
    seed: 0,
    name: '',
    autoName: '',
  };
}

export async function openDeckGenerator() {
  const page = document.getElementById('generateDeckModal');
  if (!page) return;

  reset();
  showStep('form');
  renderThemes();
  renderCounts();
  renderLanguages();
  renderCategories();
  const nameInput = document.getElementById('generatorName');
  if (nameInput) nameInput.value = '';
  page.classList.remove('hidden');
  page.classList.add('active');
  page.scrollTop = 0;

  // Let the shell hide the other destinations and mark Add as the active tab.
  document.dispatchEvent(new CustomEvent('anonga:generator-opened', { detail: { id: 'generateDeckModal' } }));

  await selectTheme(state.theme);
}

export function initDeckGenerator(options) {
  deps = options;
  if (bound) return;
  bound = true;

  document.getElementById('generateDeckBtn')?.addEventListener('click', openDeckGenerator);
  document.getElementById('generatorCancelBtn')?.addEventListener('click', () => close('cancel'));
  document.getElementById('generatorPageBackBtn')?.addEventListener('click', () => close('cancel'));
  document.getElementById('generatorRunBtn')?.addEventListener('click', run);
  document.getElementById('generatorRegenerateBtn')?.addEventListener('click', run);
  document.getElementById('generatorSaveBtn')?.addEventListener('click', save);
  document.getElementById('generatorBackBtn')?.addEventListener('click', () => {
    // Back means "change the settings": drop the old draw so the next
    // Generate is not filtered by cards the user just walked away from.
    state.cards = [];
    showStep('form');
  });
}

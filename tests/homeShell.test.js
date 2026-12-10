import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

// Load the real markup so the redesign's shell contract cannot drift silently.
const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';

function byId(id) {
  return document.getElementById(id);
}

describe('home shell', () => {
  beforeAll(() => {
    document.body.innerHTML = body;
  });

  it('keeps the three tab panes and puts the deck grid inside My Decks', () => {
    expect(byId('homeTab')).not.toBeNull();
    expect(byId('decksTab')).not.toBeNull();
    expect(byId('collectionsTab')).not.toBeNull();

    expect(byId('homeTab').contains(byId('featuredDeck'))).toBe(true);
    expect(byId('decksTab').contains(byId('decksList'))).toBe(true);
    expect(byId('collectionsTab').contains(byId('customDecksList'))).toBe(true);
  });

  it('renders the five stationary destinations in order', () => {
    const nav = document.querySelector('.bottom-nav');
    expect(nav).not.toBeNull();

    const destinations = Array.from(nav.querySelectorAll('[data-nav]')).map((btn) => btn.dataset.nav);
    expect(destinations).toEqual(['home', 'decks', 'add', 'saved', 'settings']);

    expect(byId('navHome')).not.toBeNull();
    expect(byId('navDecks')).not.toBeNull();
    expect(byId('navAdd')).not.toBeNull();
    expect(byId('navSaved')).not.toBeNull();
    expect(byId('settingsBtn')).not.toBeNull();
  });

  it('keeps one shared bubble and notch that can travel between all five slots', () => {
    const nav = document.querySelector('.bottom-nav');

    // A single indicator is shared by every destination. It cannot be a set of
    // separate fixed circles, otherwise it could not travel across the bar.
    const bubbles = nav.querySelectorAll('.nav-bubble');
    expect(bubbles.length).toBe(1);
    expect(byId('navBubble')).not.toBeNull();

    expect(nav.querySelector('.nav-shape')).not.toBeNull();
    expect(nav.querySelector('.nav-notch-circle')).not.toBeNull();
    expect(nav.querySelector('#navNotchMask')).not.toBeNull();

    // The bubble carries one icon per destination, and each slot keeps its own
    // stationary icon so the selected one can rise into the bubble.
    const bubbleIcons = Array.from(nav.querySelectorAll('.nav-bubble-icon')).map(
      (icon) => icon.dataset.for,
    );
    expect(bubbleIcons).toEqual(['home', 'decks', 'add', 'saved', 'settings']);

    const slotIcons = Array.from(nav.querySelectorAll('.bottom-nav-btn')).map((button) => ({
      destination: button.dataset.nav,
      icons: button.querySelectorAll('.nav-icon').length,
    }));
    expect(slotIcons).toEqual([
      { destination: 'home', icons: 1 },
      { destination: 'decks', icons: 1 },
      { destination: 'add', icons: 1 },
      { destination: 'saved', icons: 1 },
      { destination: 'settings', icons: 1 },
    ]);
  });

  it('offers the same creation chooser from both Add shortcuts', () => {
    expect(byId('quickAddBtn')).not.toBeNull();
    expect(byId('navAdd')).not.toBeNull();
    expect(byId('creationChoiceStep')).not.toBeNull();
    expect(byId('startBlankDeckBtn')).not.toBeNull();
    expect(byId('startCsvImportBtn')).not.toBeNull();

    // The bundled generator must stay reachable from the same chooser, not
    // only from the Collections footer.
    expect(byId('startGeneratorBtn')).not.toBeNull();
    const choiceButtons = Array.from(
      document.querySelectorAll('#creationChoiceStep .creation-choice-btn'),
    ).map((button) => button.id);
    expect(choiceButtons).toEqual([
      'startBlankDeckBtn',
      'startGeneratorBtn',
      'startCsvImportBtn',
    ]);

    // The chooser must come before the real forms, otherwise the first step
    // shown by the modal is a stale legacy screen.
    const steps = Array.from(document.querySelectorAll('#createDeckModal .creation-step')).map((step) => step.id);
    expect(steps[0]).toBe('creationChoiceStep');
    expect(steps).toContain('csvImportStep');
    expect(steps).toContain('manualAddStep');
    expect(steps).toContain('colorSelectStep');
  });

  it('keeps the generator sheet wired to the Collections shortcut', () => {
    expect(byId('generateDeckBtn')).not.toBeNull();
    expect(byId('generateDeckModal')).not.toBeNull();
    expect(byId('generatorForm')).not.toBeNull();
    expect(byId('generatorPreview')).not.toBeNull();
  });

  it('keeps the collection and play-screen hooks intact', () => {
    for (const id of [
      'favoritesCard',
      'handmadeCard',
      'favoritesCount',
      'handmadeCount',
      'searchInput',
      'searchResults',
      'createDeckBtn',
      'generateDeckBtn',
      'playScreen',
      'favoriteBtn',
      'themeBtn',
      'infoBtn',
      'backBtn',
    ]) {
      expect(byId(id), `#${id} is missing`).not.toBeNull();
    }
  });

  it('does not repeat an id', () => {
    const ids = Array.from(document.querySelectorAll('[id]')).map((element) => element.id);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    expect(duplicates).toEqual([]);
  });

  it('renders all five destinations as full-screen pages, not modals', () => {
    const pages = Array.from(document.querySelectorAll('#homeScreen .app-page'));
    expect(pages.map((page) => page.id)).toEqual([
      'homeTab',
      'decksTab',
      'createDeckModal',
      'favoritesModal',
      'settingsModal',
      'generateDeckModal',
      'deckInfoModal',
    ]);
    expect(pages.map((page) => page.dataset.destination)).toEqual([
      'home',
      'decks',
      'add',
      'saved',
      'settings',
      'add',
      'decks',
    ]);

    for (const page of pages) {
      expect(page.classList.contains('modal'), `#${page.id} still uses modal chrome`).toBe(false);
    }

    // Only the Home destination is visible before the app boots.
    const activePages = pages.filter((page) => page.classList.contains('active'));
    expect(activePages.map((page) => page.id)).toEqual(['homeTab']);
  });

  it('keeps the navigation outside the scrolling page stack', () => {
    const main = document.querySelector('#homeScreen .app-main');
    const nav = document.querySelector('#homeScreen .bottom-nav');
    expect(main).not.toBeNull();
    expect(nav).not.toBeNull();
    expect(main.contains(nav)).toBe(false);
    expect(main.nextElementSibling).toBe(nav);
    expect(main.querySelectorAll(':scope > .app-page').length).toBe(7);
  });

  it('folds collections into the full Decks library', () => {
    const collections = byId('collectionsTab');
    expect(collections).not.toBeNull();
    expect(byId('decksTab').contains(collections)).toBe(true);
    expect(collections.classList.contains('tab-content')).toBe(false);
    expect(collections.classList.contains('library-subsection')).toBe(true);
  });

  it('gives Saved a searchable favorites page', () => {
    const saved = byId('favoritesModal');
    expect(saved).not.toBeNull();
    expect(saved.querySelector('#savedSearchInput')).not.toBeNull();
    expect(saved.querySelector('#clearSavedSearchBtn')).not.toBeNull();
    expect(saved.querySelector('#favoritesList')).not.toBeNull();
    expect(saved.querySelector('#playFavoritesBtn')).not.toBeNull();
  });

  it('keeps preferences and data controls on the Settings page', () => {
    for (const id of [
      'appearanceGroup',
      'glassNavToggle',
      'iconOnlyNavToggle',
      'shuffleOnOpenToggle',
      'resumePromptToggle',
      'backupDataBtn',
      'restoreDataBtn',
      'resetDataBtn',
      'settingsVersion',
    ]) {
      expect(byId(id), `#${id} is missing from Settings`).not.toBeNull();
      expect(byId('settingsModal').contains(byId(id)), `#${id} is outside Settings`).toBe(true);
    }
  });

  it('treats deck details and the generator as pages under their destinations', () => {
    expect(byId('deckInfoModal').classList.contains('app-page')).toBe(true);
    expect(byId('deckInfoModal').contains(byId('deckInfoBackBtn'))).toBe(true);
    expect(byId('generateDeckModal').classList.contains('app-page')).toBe(true);
    expect(byId('generateDeckModal').contains(byId('generatorPageBackBtn'))).toBe(true);
  });
});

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

  it('renders the five floating destinations in order', () => {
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

  it('keeps one shared bubble and one moving notch for every destination', () => {
    const nav = document.querySelector('.bottom-nav');
    // A single bubble travels between slots; it is never five fading circles.
    expect(nav.querySelectorAll('.nav-bubble')).toHaveLength(1);
    expect(byId('navBubble')).not.toBeNull();
    expect(nav.querySelectorAll('.nav-notch-circle')).toHaveLength(1);
    expect(nav.querySelector('#navNotchMask')).not.toBeNull();
    expect(nav.querySelector('.nav-shape-rect')).not.toBeNull();

    // Every destination has its icon inside the shared bubble.
    const bubbleIcons = Array.from(nav.querySelectorAll('.nav-bubble-icon')).map((icon) => icon.dataset.for);
    expect(bubbleIcons).toEqual(['home', 'decks', 'add', 'saved', 'settings']);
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
});

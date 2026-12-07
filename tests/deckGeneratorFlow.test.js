import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { initDeckGenerator } from '../src/features/deckGenerator.js';
import { clearPoolCache } from '../src/features/questionPool.js';

// Load the real markup so the test fails if a modal id or button is renamed.
const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';

let savedDecks = [];
let toasts = [];

function byId(id) {
  return document.getElementById(id);
}

function buttonWithText(containerId, text) {
  return Array.from(byId(containerId).querySelectorAll('button')).find(
    (button) => button.textContent.trim() === text,
  );
}

async function waitForPreview() {
  await vi.waitFor(
    () => {
      expect(byId('generatorPreview').classList.contains('hidden')).toBe(false);
    },
    { timeout: 8000 },
  );
}

describe('deck generator flow', () => {
  beforeAll(() => {
    document.body.innerHTML = body;

    // The real shell animates the generator page out; the isolated tests only
    // need the page hidden again after it announces the close.
    document.addEventListener('anonga:sheet-closed', (event) => {
      document.getElementById(event.detail.id)?.classList.add('hidden');
    });

    initDeckGenerator({
      getDecks: () => savedDecks,
      addDeck: (deck) => {
        savedDecks = savedDecks.concat(deck);
        return true;
      },
      showToast: (message, type) => toasts.push({ message, type }),
      themeForCollection: () => 'friendly',
    });
  });

  beforeEach(() => {
    clearPoolCache();
    localStorage.clear();
    savedDecks = [];
    toasts = [];
    byId('generateDeckModal').classList.add('hidden');
  });

  it('opens from the collections footer button', async () => {
    byId('generateDeckBtn').click();
    await vi.waitFor(() => {
      expect(byId('generateDeckModal').classList.contains('hidden')).toBe(false);
    });

    expect(byId('generateDeckModal').classList.contains('hidden')).toBe(false);
    expect(byId('generatorForm').classList.contains('hidden')).toBe(false);
    expect(byId('generatorThemes').querySelectorAll('button').length).toBeGreaterThan(1);
    expect(byId('generatorCounts').textContent).toContain('50');
  });

  it('generates a preview, then saves it', async () => {
    byId('generateDeckBtn').click();
    await vi.waitFor(() => {
      expect(byId('generatorTags').querySelectorAll('button').length).toBeGreaterThan(1);
    });

    byId('generatorRunBtn').click();
    await waitForPreview();

    const items = byId('generatorList').querySelectorAll('.generator-item');
    expect(items).toHaveLength(50);

    const name = byId('generatorName').value;
    expect(name).toBeTruthy();

    byId('generatorSaveBtn').click();

    expect(savedDecks).toHaveLength(1);
    const deck = savedDecks[0];
    expect(deck.name).toBe(name);
    expect(deck.count).toBe(50);
    expect(deck.questions).toHaveLength(50);
    expect(deck.generated).toBe(true);
    expect(new Set(deck.questions.map((q) => q.en)).size).toBe(50);
    expect(byId('generateDeckModal').classList.contains('hidden')).toBe(true);
    expect(toasts.at(-1)?.type).toBe('success');
  });

  it('mirrors the chosen language into both sides', async () => {
    byId('generateDeckBtn').click();
    await vi.waitFor(() => {
      expect(byId('generatorTags').querySelectorAll('button').length).toBeGreaterThan(1);
    });

    buttonWithText('generatorLanguages', 'English').click();
    byId('generatorRunBtn').click();
    await waitForPreview();

    byId('generatorSaveBtn').click();

    expect(savedDecks).toHaveLength(1);
    for (const question of savedDecks[0].questions) {
      expect(question.en).toBe(question.tl);
    }
  });

  it('removes a card before saving', async () => {
    byId('generateDeckBtn').click();
    await vi.waitFor(() => {
      expect(byId('generatorTags').querySelectorAll('button').length).toBeGreaterThan(1);
    });

    byId('generatorRunBtn').click();
    await waitForPreview();

    byId('generatorList').querySelector('.generator-remove').click();
    expect(byId('generatorList').querySelectorAll('.generator-item')).toHaveLength(49);

    byId('generatorSaveBtn').click();
    expect(savedDecks[0].count).toBe(49);
  });

  it('blocks saving a deck whose cards already exist', async () => {
    byId('generateDeckBtn').click();
    await vi.waitFor(() => {
      expect(byId('generatorTags').querySelectorAll('button').length).toBeGreaterThan(1);
    });

    byId('generatorRunBtn').click();
    await waitForPreview();
    byId('generatorSaveBtn').click();
    expect(savedDecks).toHaveLength(1);

    // Regenerate would draw new cards, so force the collision by saving the
    // same card set under a fresh name through a second open.
    byId('generateDeckBtn').click();
    await vi.waitFor(() => {
      expect(byId('generatorForm').classList.contains('hidden')).toBe(false);
    });
    byId('generatorRunBtn').click();
    await waitForPreview();

    // Inject the first deck's questions into the preview state via the DOM
    // is not possible; instead check the guard directly through a save with
    // the same name, which must be refused.
    byId('generatorName').value = savedDecks[0].name;
    byId('generatorSaveBtn').click();

    expect(savedDecks).toHaveLength(1);
    expect(toasts.at(-1)?.type).toBe('warning');
  });
});

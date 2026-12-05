import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearPoolCache,
  clearRecentKeys,
  deckSignature,
  findMatchingDeck,
  getRecentKeys,
  listThemes,
  loadTheme,
  normalizeQuestion,
  questionKey,
  recordRecentKeys,
  sampleQuestions,
} from '../src/features/questionPool.js';

describe('questionPool', () => {
  beforeEach(() => {
    clearPoolCache();
    clearRecentKeys('deep');
    clearRecentKeys('dislikes');
    localStorage.clear();
  });

  it('lists the available themes', () => {
    const ids = listThemes().map((theme) => theme.id);
    expect(ids).toContain('deep');
    expect(ids).toContain('dislikes');
  });

  it('loads a theme once and caches it', async () => {
    const first = await loadTheme('deep');
    const second = await loadTheme('deep');
    expect(first).toBe(second);
    expect(first.cards.length).toBeGreaterThan(50);
  });

  it('has a loadable pool for every registered theme', async () => {
    for (const theme of listThemes()) {
      const pool = await loadTheme(theme.id);
      expect(pool.cards.length, theme.id).toBeGreaterThan(50);
    }
  });

  it('rejects an unknown theme', async () => {
    await expect(loadTheme('nope')).rejects.toThrow('Unknown question theme');
  });

  it('normalizes case, punctuation and spacing', () => {
    expect(normalizeQuestion('  What   is LOVE? ')).toBe('what is love');
    expect(normalizeQuestion('What is love')).toBe(normalizeQuestion('what is love?'));
  });

  it('builds a stable key from both languages', () => {
    const a = questionKey({ en: 'What is love?', tl: 'Ano ang pag-ibig?' });
    const b = questionKey({ en: 'what is love', tl: 'ano ang pag ibig' });
    expect(a).toBe(b);
  });

  it('draws the requested number of unique cards', async () => {
    const cards = await sampleQuestions({ theme: 'deep', count: 50, seed: 1 });
    expect(cards).toHaveLength(50);
    const keys = cards.map(questionKey);
    expect(new Set(keys).size).toBe(50);
  });

  it('filters by tag', async () => {
    const cards = await sampleQuestions({ theme: 'dislikes', tag: 'trait', count: 10, seed: 2 });
    expect(cards).toHaveLength(10);
    for (const card of cards) expect(card.tag).toBe('trait');
  });

  it('never returns an excluded card', async () => {
    const pool = await loadTheme('deep');
    const excluded = pool.cards.slice(0, 5);
    const cards = await sampleQuestions({
      theme: 'deep',
      count: 20,
      exclude: excluded,
      seed: 3,
    });
    const excludedKeys = new Set(excluded.map(questionKey));
    for (const card of cards) expect(excludedKeys.has(questionKey(card))).toBe(false);
  });

  it('is deterministic for the same seed', async () => {
    const a = await sampleQuestions({ theme: 'deep', count: 20, seed: 99 });
    const b = await sampleQuestions({ theme: 'deep', count: 20, seed: 99 });
    expect(a.map(questionKey)).toEqual(b.map(questionKey));
  });

  it('changes the draw when the seed changes', async () => {
    const a = await sampleQuestions({ theme: 'deep', count: 20, seed: 7 });
    const b = await sampleQuestions({ theme: 'deep', count: 20, seed: 8 });
    expect(a.map(questionKey)).not.toEqual(b.map(questionKey));
  });

  it('returns everything when asked for more than the theme holds', async () => {
    const pool = await loadTheme('dislikes');
    const cards = await sampleQuestions({ theme: 'dislikes', count: 10_000, seed: 4 });
    expect(cards).toHaveLength(pool.cards.length);
    expect(new Set(cards.map(questionKey)).size).toBe(cards.length);
  });

  it('tops up from recent cards instead of returning too few', async () => {
    const pool = await loadTheme('deep');
    const recent = pool.cards.slice(0, pool.cards.length - 5).map(questionKey);
    const cards = await sampleQuestions({ theme: 'deep', count: 20, recent, seed: 5 });
    expect(cards).toHaveLength(20);
  });

  it('ignores order when fingerprinting a deck', () => {
    const questions = [
      { en: 'What is love?', tl: 'Ano ang pag-ibig?' },
      { en: 'What is fear?', tl: 'Ano ang takot?' },
      { en: 'What is home?', tl: 'Ano ang tahanan?' },
    ];
    const reversed = [...questions].reverse();
    expect(deckSignature(questions)).toBe(deckSignature(reversed));
  });

  it('gives different decks different fingerprints', () => {
    const a = [{ en: 'What is love?' }];
    const b = [{ en: 'What is fear?' }];
    expect(deckSignature(a)).not.toBe(deckSignature(b));
  });

  it('treats a different translation as a different deck', () => {
    const a = [{ en: 'What is love?', tl: 'Ano ang pag-ibig?' }];
    const b = [{ en: 'What is love?', tl: 'Ano ang pagmamahal?' }];
    expect(deckSignature(a)).not.toBe(deckSignature(b));
  });

  it('finds an existing deck with the same cards', () => {
    const questions = [
      { en: 'What is love?', tl: 'Ano ang pag-ibig?' },
      { en: 'What is fear?', tl: 'Ano ang takot?' },
    ];
    const decks = [
      { id: 'one', questions: [{ en: 'Something else?' }] },
      { id: 'two', questions: [...questions].reverse() },
    ];
    expect(findMatchingDeck(decks, questions)?.id).toBe('two');
    expect(findMatchingDeck(decks, [{ en: 'Brand new?' }])).toBeNull();
  });

  it('remembers recent cards without duplicates', () => {
    const card = { en: 'What is love?', tl: 'Ano ang pag-ibig?' };
    recordRecentKeys('deep', [card]);
    recordRecentKeys('deep', [card]);
    const recent = getRecentKeys('deep');
    expect(recent).toHaveLength(1);
    expect(recent[0]).toBe(questionKey(card));
  });

  it('caps the recent history', () => {
    const cards = Array.from({ length: 500 }, (_, i) => ({
      en: `Question number ${i}?`,
      tl: `Tanong number ${i}?`,
    }));
    recordRecentKeys('deep', cards);
    expect(getRecentKeys('deep')).toHaveLength(400);
  });
});

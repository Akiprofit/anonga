import { describe, expect, it } from 'vitest';
import {
  applyLanguage,
  baseDeckName,
  buildGeneratedDeck,
  tagLabel,
  uniqueDeckName,
} from '../src/features/deckGenerator.js';

const cards = [
  { en: 'What is love?', tl: 'Ano ang pag-ibig?', tag: 'love' },
  { en: 'What is fear?', tl: 'Ano ang takot?', tag: 'fear' },
];

describe('deckGenerator', () => {
  it('keeps both languages by default', () => {
    expect(applyLanguage(cards, 'both')).toEqual(cards);
  });

  it('mirrors English into Taglish', () => {
    const result = applyLanguage(cards, 'en');
    expect(result[0]).toEqual({ en: 'What is love?', tl: 'What is love?', tag: 'love' });
  });

  it('mirrors Taglish into English', () => {
    const result = applyLanguage(cards, 'tl');
    expect(result[0]).toEqual({ en: 'Ano ang pag-ibig?', tl: 'Ano ang pag-ibig?', tag: 'love' });
  });

  it('labels known tags', () => {
    expect(tagLabel('trait')).toBe('Traits');
    expect(tagLabel('unknown')).toBe('unknown');
  });

  it('builds a readable deck name', () => {
    expect(baseDeckName('Deep talk')).toBe('Deep talk');
    expect(baseDeckName('Pinaka-ayaw', 'trait')).toBe('Pinaka-ayaw · Traits');
  });

  it('keeps deck names unique', () => {
    const decks = [{ name: 'Deep talk' }, { name: 'Deep talk 2' }];
    expect(uniqueDeckName('Deep talk', decks)).toBe('Deep talk 3');
    expect(uniqueDeckName('Fresh', decks)).toBe('Fresh');
  });

  it('builds a deck the rest of the app understands', () => {
    const deck = buildGeneratedDeck({
      id: 'custom_1',
      name: 'Deep talk',
      cards,
      language: 'both',
      theme: 'deep',
      themeLabel: 'Deep talk',
      tag: '',
      category: 'solo',
      color: '#3d2f5c',
      themeForCollection: (collection) => (collection === 'solo' ? 'friendly' : 'warm'),
    });

    expect(deck.id).toBe('custom_1');
    expect(deck.count).toBe(2);
    expect(deck.questions).toHaveLength(2);
    expect(deck.questions[0].id).toBe('custom_1_q0');
    expect(deck.questions[0].tag).toBe('love');
    expect(deck.theme).toBe('deep');
    expect(deck.isCustom).toBe(true);
    expect(deck.generated).toBe(true);
    expect(deck.description).toContain('Deep talk');
  });

  it('names the focus in the description', () => {
    const deck = buildGeneratedDeck({
      id: 'custom_2',
      name: 'Pinaka-ayaw',
      cards,
      theme: 'dislikes',
      themeLabel: 'Pinaka-ayaw',
      tag: 'trait',
      category: 'together',
      themeForCollection: () => 'warm',
    });
    expect(deck.description).toBe('Generated from Pinaka-ayaw · Traits');
    expect(deck.theme).toBe('sunset');
  });

  it('falls back to the collection theme for an unknown generator theme', () => {
    const deck = buildGeneratedDeck({
      id: 'custom_3',
      name: 'Mystery',
      cards,
      theme: 'not-a-theme',
      themeLabel: 'Mystery',
      category: 'friends',
      themeForCollection: () => 'pastel',
    });
    expect(deck.theme).toBe('pastel');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isOwnDeck, orderHomeDecks } from '../src/features/homeDecks.js';

const bundled = [
  { id: 'getting-to-know', isDefault: true },
  { id: 'in-relationship', isDefault: true },
  { id: 'friends', isDefault: true },
  { id: 'faith-life', isDefault: true },
  { id: 'fun-games', isDefault: true },
];

describe('home deck list', () => {
  it('recognises generated, saved and imported decks as personal decks', () => {
    expect(isOwnDeck({ generated: true })).toBe(true);
    expect(isOwnDeck({ isCustom: true })).toBe(true);
    expect(isOwnDeck({ isImported: true })).toBe(true);
    expect(isOwnDeck({ isDefault: true })).toBe(false);
    expect(isOwnDeck(null)).toBe(false);
  });

  it('surfaces every generated deck before the bundled library, newest first', () => {
    const generated = [
      { id: 'custom_1', generated: true },
      { id: 'custom_2', generated: true },
      { id: 'custom_3', generated: true },
      { id: 'custom_4', generated: true },
      { id: 'custom_5', generated: true },
    ];

    const ordered = orderHomeDecks(bundled.concat(generated));

    expect(ordered.slice(0, 5).map((deck) => deck.id)).toEqual([
      'custom_5',
      'custom_4',
      'custom_3',
      'custom_2',
      'custom_1',
    ]);
    expect(ordered.slice(5).map((deck) => deck.id)).toEqual(bundled.map((deck) => deck.id));
    expect(ordered).toHaveLength(bundled.length + generated.length);
  });

  it('keeps all five bundled decks when nothing has been generated yet', () => {
    expect(orderHomeDecks(bundled).map((deck) => deck.id)).toEqual(
      bundled.map((deck) => deck.id),
    );
  });

  it('tolerates an empty or partial store', () => {
    expect(orderHomeDecks()).toEqual([]);
    expect(orderHomeDecks([null, undefined, { id: 'only' }]).map((deck) => deck.id)).toEqual([
      'only',
    ]);
  });

  it('renders Home without the old four-deck cap', () => {
    const app = readFileSync(join(process.cwd(), 'src/features/app.js'), 'utf8');
    const preview = app.slice(
      app.indexOf('function renderHomeDeckPreview'),
      app.indexOf('function renderDecksList'),
    );

    expect(preview).toContain('orderHomeDecks(getVisibleDecks(\'all\'))');
    expect(preview).not.toContain('.slice(0, 4)');
  });
});

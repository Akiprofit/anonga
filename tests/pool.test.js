import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const POOL_DIR = join(process.cwd(), 'src', 'data', 'pool');
const THEMES = JSON.parse(readFileSync(join(POOL_DIR, 'themes.json'), 'utf8'))
  .themes.map((theme) => theme.id);

function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[-–—_/]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('question pool', () => {
  for (const theme of THEMES) {
    describe(theme, () => {
      const path = join(POOL_DIR, `${theme}.json`);

      it('exists', () => {
        expect(existsSync(path)).toBe(true);
      });

      if (!existsSync(path)) return;

      const pool = JSON.parse(readFileSync(path, 'utf8'));

      it('has enough cards to build a deck', () => {
        expect(pool.cards.length).toBeGreaterThan(50);
      });

      it('reports the real card count', () => {
        expect(pool.count).toBe(pool.cards.length);
      });

      it('gives every card English, Taglish and a tag', () => {
        for (const card of pool.cards) {
          expect(typeof card.en).toBe('string');
          expect(typeof card.tl).toBe('string');
          expect(typeof card.tag).toBe('string');
          expect(card.en.length).toBeGreaterThan(0);
          expect(card.tl.length).toBeGreaterThan(0);
          expect(card.tag.length).toBeGreaterThan(0);
        }
      });

      it('has no duplicate question inside the pool', () => {
        const seen = new Set();
        for (const card of pool.cards) {
          const key = `${normalize(card.en)}|${normalize(card.tl)}`;
          expect(seen.has(key), `duplicate: ${card.en}`).toBe(false);
          seen.add(key);
        }
      });

      it('leaves no unfilled template slot', () => {
        for (const card of pool.cards) {
          expect(card.en).not.toContain('{');
          expect(card.tl).not.toContain('{');
        }
      });

      it('does not repeat a possessive', () => {
        for (const card of pool.cards) {
          expect(card.tl).not.toMatch(/\bmo mo\b/);
          expect(card.en).not.toMatch(/\byour your\b/);
        }
      });

      it('only uses declared tags', () => {
        expect(Array.isArray(pool.tags)).toBe(true);
        for (const card of pool.cards) {
          expect(pool.tags).toContain(card.tag);
        }
      });
    });
  }
});

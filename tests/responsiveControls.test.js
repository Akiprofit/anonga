import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';
const css = readFileSync(join(process.cwd(), 'src/style.css'), 'utf8');
const app = readFileSync(join(process.cwd(), 'src/features/app.js'), 'utf8');

const START = 'RESPONSIVE CONTROL HARDENING';
const GLASS = 'Liquid Glass navigation (opt-in)';
const ICON_ONLY = 'Icon-only navigation (opt-in)';

// The hardening block is the last general section before the two opt-in skins.
// Slicing first keeps the banner markers intact, then comments are dropped so
// braces inside prose cannot be mistaken for rules.
const HARDENING = css
  .slice(css.indexOf(START), css.indexOf(GLASS))
  .replace(/\/\*[\s\S]*?\*\//g, '');

const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function bodies(source, selector) {
  const re = new RegExp(`${escape(selector)}\\s*\\{([^{}]*)\\}`, 'g');
  return [...source.matchAll(re)].map((match) => match[1]);
}

function firstBody(source, selector) {
  const all = bodies(source, selector);
  expect(all.length, `no rule found for ${selector}`).toBeGreaterThan(0);
  return all[0];
}

function lastBody(source, selector) {
  const all = bodies(source, selector);
  expect(all.length, `no rule found for ${selector}`).toBeGreaterThan(0);
  return all[all.length - 1];
}

function expectProp(source, selector, pattern) {
  expect(lastBody(source, selector)).toMatch(pattern);
}

describe('responsive control hardening', () => {
  beforeAll(() => {
    document.body.innerHTML = body;
  });

  it('applies after the base sheets but before the opt-in navigation skins', () => {
    expect(css.indexOf(START)).toBeGreaterThan(-1);
    expect(css.indexOf(START)).toBeLessThan(css.indexOf(GLASS));
    expect(css.indexOf(GLASS)).toBeLessThan(css.indexOf(ICON_ONLY));
  });

  it('centres every sheet and gives generic sheets a readable measure', () => {
    expectProp(css, '.modal', /justify-content:\s*center/);
    for (const id of ['addQuestionsModal', 'mixDecksModal', 'moveQuestionsModal', 'resetDataModal']) {
      expect(HARDENING).toContain(`#${id} .modal-content`);
    }
    expect(HARDENING).toMatch(/max-width:\s*560px/);
  });

  describe('card theme sheet', () => {
    it('is a column so the actions stay pinned while options scroll', () => {
      // The base portrait rule comes first; the landscape media block later
      // swaps the same panel to a grid.
      const panel = firstBody(HARDENING, '.theme-modal-content');
      expect(panel).toMatch(/display:\s*flex/);
      expect(panel).toMatch(/flex-direction:\s*column/);
      expect(panel).toMatch(/overflow:\s*hidden/);
      expect(panel).toMatch(/max-height:\s*92dvh/);

      const options = firstBody(HARDENING, '.theme-options-scroll');
      expect(options).toMatch(/flex:\s*1 1 auto/);
      expect(options).toMatch(/min-height:\s*0/);
      expect(options).toMatch(/overflow-y:\s*auto/);

      const actions = firstBody(HARDENING, '.theme-actions .btn');
      expect(actions).toMatch(/min-width:\s*0/);
      expect(actions).toMatch(/white-space:\s*normal/);
      const actionRows = bodies(HARDENING, '.theme-actions').join('\n');
      expect(actionRows).toMatch(/gap:\s*8px/);
    });

    it('keeps the preview proportional to the viewport height', () => {
      expect(firstBody(HARDENING, '.theme-preview-card')).toMatch(
        /max-width:\s*min\(100%,\s*280px,\s*26dvh\)/,
      );
      expect(HARDENING).toMatch(/@media \(max-height:\s*640px\)/);
    });

    it('lays preview and actions beside the scrolling grid in short landscape', () => {
      expect(HARDENING).toMatch(
        /@media \(orientation:\s*landscape\) and \(max-height:\s*560px\)/,
      );
      expect(HARDENING).toMatch(/"preview options"/);
      expect(HARDENING).toMatch(/"actions options"/);
      const landscapeActions = lastBody(HARDENING, '.theme-actions .btn');
      expect(landscapeActions).toMatch(/font-size:\s*12px/);
    });
  });

  describe('mix decks sheet', () => {
    it('keeps the Start action reachable while the deck list scrolls', () => {
      const panel = lastBody(HARDENING, '#mixDecksModal .modal-content');
      expect(panel).toMatch(/display:\s*flex/);
      expect(panel).toMatch(/flex-direction:\s*column/);
      expect(panel).toMatch(/overflow:\s*hidden/);
      expect(panel).toMatch(/max-height:\s*92dvh/);

      const list = lastBody(HARDENING, '#mixDecksModal .picker-list');
      expect(list).toMatch(/flex:\s*1 1 auto/);
      expect(list).toMatch(/min-height:\s*0/);
      expect(list).toMatch(/overflow-y:\s*auto/);
      expect(HARDENING).toMatch(/#mixDecksModal \.picker-actions\s*\{[^}]*flex:\s*0 0 auto/);
    });

    it('makes each picker row a comfortable target', () => {
      expect(lastBody(HARDENING, '.picker-option')).toMatch(/min-height:\s*48px/);
      expect(lastBody(HARDENING, '.picker-option input[type="checkbox"]')).toMatch(
        /width:\s*20px/,
      );
    });
  });

  describe('folder colour sheet', () => {
    it('wraps preview, swatches and custom colour in one scrollable body', () => {
      const modal = document.getElementById('folderColorModal');
      const bodyEl = modal.querySelector('.folder-color-body');
      expect(bodyEl).not.toBeNull();
      const preview = document.getElementById('folderColorPreviewWrap');
      const swatches = document.getElementById('folderColorSwatches');
      const custom = document.getElementById('folderColorCustomInput');
      expect(bodyEl.contains(preview)).toBe(true);
      expect(bodyEl.contains(swatches)).toBe(true);
      expect(bodyEl.contains(custom)).toBe(true);
      expect(bodyEl.contains(custom.closest('label'))).toBe(true);
      // Preview, then swatches, then the custom colour field.
      const order = [preview, swatches, custom.closest('label')];
      expect(order.every((el, i) => i === 0 || (order[i - 1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
      // Actions remain outside the scrolling body so they never scroll away.
      const actions = modal.querySelector('.folder-color-actions');
      expect(bodyEl.contains(actions)).toBe(false);
    });

    it('scrolls only the body and pins the three actions', () => {
      const panel = lastBody(HARDENING, '.folder-color-content');
      expect(panel).toMatch(/display:\s*flex/);
      expect(panel).toMatch(/flex-direction:\s*column/);
      expect(panel).toMatch(/overflow:\s*hidden/);
      expect(panel).toMatch(/max-height:\s*92dvh/);

      const bodyRule = bodies(HARDENING, '.folder-color-body').join('\n');
      expect(bodyRule).toMatch(/flex:\s*1 1 auto/);
      expect(bodyRule).toMatch(/min-height:\s*0/);
      expect(bodyRule).toMatch(/overflow-y:\s*auto/);
      expect(HARDENING).toMatch(/\.folder-color-actions\s*\{[^}]*flex:\s*0 0 auto/);
      expect(lastBody(HARDENING, '.folder-color-actions #folderColorResetBtn')).toMatch(
        /flex-basis:\s*auto/,
      );
    });

    it('hides the large preview on landscape phones', () => {
      expect(HARDENING).toMatch(
        /@media \(orientation:\s*landscape\) and \(max-height:\s*560px\)\s*\{\s*\.folder-color-preview\s*\{\s*display:\s*none/,
      );
    });
  });

  describe('question list controls', () => {
    it('wraps the row actions so order, edit and remove can sit in a 2x2 cluster', () => {
      expect(app).toContain('<div class="question-item-actions">');
      const chunk = app.slice(
        app.indexOf('<div class="question-item-actions">'),
        app.indexOf('`).join', app.indexOf('<div class="question-item-actions">')),
      );
      expect(chunk).toContain('question-order-btns');
      expect(chunk).toContain('question-order-btn');
      expect(chunk).toContain('question-edit-btn');
      expect(chunk).toContain('question-remove-btn');
    });

    it('gives the row controls and checkbox thumb-sized targets', () => {
      expect(lastBody(HARDENING, '.question-item-actions')).toMatch(
        /grid-template-columns:\s*repeat\(2,\s*36px\)/,
      );
      expect(lastBody(HARDENING, '.questions-preview .question-order-btns')).toMatch(
        /display:\s*contents/,
      );
      const buttons = lastBody(
        HARDENING,
        '.questions-preview .question-order-btn,\n.questions-preview .question-edit-btn,\n.questions-preview .question-remove-btn',
      );
      expect(buttons).toMatch(/width:\s*36px/);
      expect(buttons).toMatch(/height:\s*36px/);
      expect(lastBody(HARDENING, '.question-select-checkbox')).toMatch(/width:\s*24px/);
      expect(lastBody(HARDENING, '.questions-preview .question-item')).toMatch(
        /grid-template-columns:\s*auto minmax\(0,\s*1fr\) auto/,
      );
      expect(lastBody(HARDENING, '.questions-select-all input')).toMatch(/width:\s*20px/);
    });

    it('keeps the English question readable in dark mode', () => {
      expect(lastBody(css, '.questions-preview .question-text')).toMatch(
        /color:\s*var\(--text-dark\)/,
      );
    });
  });

  describe('page and play tap targets', () => {
    it('enlarges small links and icon controls without changing their look', () => {
      expect(lastBody(HARDENING, '.section-link')).toMatch(/min-height:\s*40px/);
      const folderMore = lastBody(HARDENING, '.folder-more');
      expect(folderMore).toMatch(/width:\s*34px/);
      expect(folderMore).toMatch(/height:\s*34px/);
      expect(lastBody(HARDENING, '.folder-more::after')).toMatch(/inset:\s*-5px/);
      expect(lastBody(HARDENING, '.search-clear')).toMatch(/width:\s*36px/);
      expect(lastBody(HARDENING, '.toast-action')).toMatch(/min-height:\s*36px/);
      expect(lastBody(HARDENING, '.favorite-remove-btn::after')).toMatch(/inset:\s*-6px/);
      expect(lastBody(HARDENING, '.page-back-link')).toMatch(/min-height:\s*38px/);
      expect(lastBody(HARDENING, '.color-reset-link')).toMatch(/min-height:\s*38px/);
      expect(lastBody(HARDENING, '.lang-toggle')).toMatch(/min-height:\s*38px/);
      expect(lastBody(HARDENING, '.header-icon-btn')).toMatch(/height:\s*40px/);
      expect(lastBody(HARDENING, '.library-add-btn')).toMatch(/min-height:\s*36px/);
      expect(lastBody(HARDENING, '.collection-tabs .tab-btn')).toMatch(/min-height:\s*36px/);
    });

    it('lets the four collection filters wrap instead of clipping at 320px', () => {
      const tabs = lastBody(HARDENING, '.collection-tabs');
      expect(tabs).toMatch(/flex-wrap:\s*wrap/);
      expect(tabs).toMatch(/overflow-x:\s*visible/);
    });

    it('keeps play screen controls tall enough and fitting in short landscape', () => {
      expect(lastBody(HARDENING, '.back-btn')).toMatch(/min-height:\s*38px/);
      expect(firstBody(HARDENING, '.action-btn')).toMatch(/min-height:\s*38px/);
      expect(firstBody(HARDENING, '.control-btn')).toMatch(/min-height:\s*36px/);
      expect(HARDENING).toMatch(
        /@media \(orientation:\s*landscape\) and \(max-height:\s*560px\) and \(min-width:\s*560px\)/,
      );
      expect(lastBody(HARDENING, '.control-btn')).toMatch(/min-width:\s*0/);
    });
  });

  describe('short screens', () => {
    it('tightens sheet chrome on very short viewports', () => {
      expect(HARDENING).toMatch(/@media \(max-height:\s*560px\)/);
      expect(HARDENING).toMatch(/padding-bottom:\s*calc\(14px \+ env\(safe-area-inset-bottom,\s*0px\)\)/);
      expect(lastBody(HARDENING, '#addQuestionsModal textarea.form-input')).toMatch(
        /min-height:\s*48px/,
      );
    });
  });
});

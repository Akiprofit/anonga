import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';
const css = readFileSync(join(process.cwd(), 'src/style.css'), 'utf8');
const app = readFileSync(join(process.cwd(), 'src/features/app.js'), 'utf8');

const MARKER = 'Icon-only navigation (opt-in)';
const ICON_ONLY_CSS = (() => {
  const fromMarker = css.slice(css.indexOf(MARKER));
  return fromMarker.slice(fromMarker.indexOf('*/') + 2).replace(/\/\*[\s\S]*?\*\//g, '');
})();

function selectors(source) {
  const found = [];
  source.split('}').forEach((chunk) => {
    const brace = chunk.indexOf('{');
    if (brace < 0) return;
    chunk
      .slice(0, brace)
      .split(',')
      .map((selector) => selector.trim())
      .filter(Boolean)
      .forEach((selector) => found.push(selector));
  });
  return found;
}

describe('icon-only navigation setting', () => {
  beforeAll(() => {
    document.body.innerHTML = body;
  });

  it('lives in the Navigation group with the requested copy', () => {
    const toggle = document.getElementById('iconOnlyNavToggle');
    expect(toggle).not.toBeNull();
    expect(toggle.getAttribute('type')).toBe('checkbox');
    expect(toggle.getAttribute('role')).toBe('switch');
    expect(toggle.closest('label')?.getAttribute('for')).toBe('iconOnlyNavToggle');

    const row = toggle.closest('.settings-row');
    expect(row.querySelector('.settings-row-title').textContent.trim()).toBe(
      'Icon-only Navigation',
    );
    expect(row.querySelector('.settings-row-help').textContent.trim()).toBe(
      'Show navigation icons without their text labels.',
    );

    const group = toggle.closest('.settings-group');
    expect(group.querySelector('.settings-heading').textContent.trim()).toBe('Navigation');
    expect(group.contains(document.getElementById('glassNavToggle'))).toBe(true);
    expect(group.contains(document.getElementById('resumePromptToggle'))).toBe(false);
  });

  it('is its own stored preference, applied on launch', () => {
    expect(app).toContain("const ICON_ONLY_NAV_KEY = 'anonga_icon_only_nav';");
    expect(app).toContain('function applyIconOnlyNav(');
    const initBlock = app.slice(app.indexOf('export async function initApp('));
    const applied = initBlock.indexOf('applyIconOnlyNav();');
    expect(applied).toBeGreaterThan(-1);
    expect(applied).toBeLessThan(initBlock.indexOf('renderHomeScreen();'));
  });

  it('toggles only its own root class', () => {
    expect(app).toContain("classList.toggle('is-icon-only-nav', enabled)");
    expect(app).toContain("readSettingFlag(ICON_ONLY_NAV_KEY, false)");
  });

  it('hides labels without removing them from the page', () => {
    // Every label must remain a real element, so screen readers still announce
    // each destination.
    const labels = Array.from(document.querySelectorAll('.bottom-nav-btn .nav-label'));
    expect(labels).toHaveLength(5);
    expect(labels.map((label) => label.textContent.trim())).toEqual([
      'Home',
      'My Decks',
      'Add',
      'Saved',
      'Settings',
    ]);
    // The skin fades the label; it never uses display:none or visibility.
    expect(ICON_ONLY_CSS).not.toMatch(/display:\s*none/);
    expect(ICON_ONLY_CSS).not.toMatch(/visibility:\s*hidden/);
    expect(ICON_ONLY_CSS).toMatch(/\.nav-label\s*\{\s*opacity:\s*0/);
  });

  it('is opt-in: every rule is gated on the root class', () => {
    const list = selectors(ICON_ONLY_CSS);
    expect(list.length).toBeGreaterThan(0);
    const ungated = list.filter((selector) => !selector.startsWith('html.is-icon-only-nav'));
    expect(ungated).toEqual([]);
  });

  it('leaves the classic bar geometry alone', () => {
    // The bar size, icons' resting place and label layout are unchanged when
    // the option is off; the skin only fades labels and nudges icons.
    const block = css.slice(css.indexOf('.bottom-nav {'));
    expect(block.slice(0, block.indexOf('}'))).toContain('height: 74px');
    expect(ICON_ONLY_CSS).not.toMatch(/height:/);
    expect(ICON_ONLY_CSS).not.toMatch(/font-size:/);
    expect(app).not.toMatch(/is-icon-only-nav[\s\S]{0,80}style\.height/);
  });
});

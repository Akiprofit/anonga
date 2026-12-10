import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';
const css = readFileSync(join(process.cwd(), 'src/style.css'), 'utf8');
const app = readFileSync(join(process.cwd(), 'src/features/app.js'), 'utf8');

// The Liquid Glass block is the appended tail of the stylesheet, so everything
// after its banner is the opt-in skin and nothing else.
const MARKER = 'Liquid Glass navigation (opt-in)';
const NEXT_MARKER = 'Icon-only navigation (opt-in)';
const GLASS_TAIL = (() => {
  const fromMarker = css.slice(css.indexOf(MARKER), css.indexOf(NEXT_MARKER));
  // Drop the banner comment the marker sits in, then any later comments.
  return fromMarker.slice(fromMarker.indexOf('*/') + 2).replace(/\/\*[\s\S]*?\*\//g, '');
})();

const ALLOWED_SELECTORS = [
  ':root',
  'html[data-appearance="dark"]',
  'html.is-glass-nav',
  'html.is-nav-theme-changing',
];

function glassSelectors(source) {
  const selectors = [];
  source.split('}').forEach((chunk) => {
    const brace = chunk.indexOf('{');
    if (brace < 0) return;
    chunk
      .slice(0, brace)
      .split(',')
      .map((selector) => selector.trim())
      .filter(Boolean)
      .forEach((selector) => selectors.push(selector));
  });
  return selectors;
}

describe('liquid glass navigation setting', () => {
  beforeAll(() => {
    document.body.innerHTML = body;
  });

  it('lives in Settings with the requested copy', () => {
    const toggle = document.getElementById('glassNavToggle');
    expect(toggle).not.toBeNull();
    expect(document.getElementById('settingsModal').contains(toggle)).toBe(true);
    expect(toggle.getAttribute('type')).toBe('checkbox');
    expect(toggle.getAttribute('role')).toBe('switch');
    expect(toggle.closest('label')?.getAttribute('for')).toBe('glassNavToggle');

    const row = toggle.closest('.settings-row');
    expect(row.querySelector('.settings-row-title').textContent.trim()).toBe(
      'Liquid Glass Navigation',
    );
    expect(row.querySelector('.settings-row-help').textContent.trim()).toBe(
      'Give your navigation a translucent glass appearance.',
    );
  });

  it('sits in its own Navigation group, apart from the Reading options', () => {
    const group = document.getElementById('glassNavToggle').closest('.settings-group');
    const heading = group.querySelector('.settings-heading').textContent.trim();
    expect(heading).toBe('Navigation');
    expect(group.contains(document.getElementById('shuffleOnOpenToggle'))).toBe(false);
    expect(group.contains(document.getElementById('resumePromptToggle'))).toBe(false);
  });

  it('is stored as its own preference and applied on launch', () => {
    expect(app).toContain("const GLASS_NAV_KEY = 'anonga_glass_nav';");
    expect(app).toContain('function applyGlassNav(');
    // Applied before the first screen renders, so a saved choice never flashes
    // the classic bar.
    const initBlock = app.slice(app.indexOf('export async function initApp('));
    const launchOrder = initBlock.indexOf('applyGlassNav();');
    expect(launchOrder).toBeGreaterThan(-1);
    expect(launchOrder).toBeLessThan(initBlock.indexOf('renderHomeScreen();'));
  });

  it('only asks the stylesheet for a skin while the option is on', () => {
    const selectors = glassSelectors(GLASS_TAIL);
    expect(selectors.length).toBeGreaterThan(10);
    const leaked = selectors.filter(
      (selector) => !ALLOWED_SELECTORS.some((prefix) => selector.startsWith(prefix)),
    );
    expect(leaked).toEqual([]);
  });

  it('leaves the classic navigation styling in place', () => {
    const classicRect = css.slice(css.indexOf('.nav-shape-rect {'));
    expect(classicRect.slice(0, classicRect.indexOf('}'))).toContain('fill: #263d32');
    expect(css).toContain('background: #e4ebdd;');
    // Every glass rule is opt-in: no selector may restyle the bar directly.
    expect(GLASS_TAIL).not.toMatch(/^\s*\.bottom-nav\s*\{/m);
    expect(GLASS_TAIL).not.toMatch(/^\s*\.bottom-nav-btn\s*\{/m);
  });

  it('paints the frosted surface with blur, a hairline edge and a sheen', () => {
    expect(GLASS_TAIL).toMatch(/backdrop-filter:\s*blur\(/);
    expect(GLASS_TAIL).toMatch(/-webkit-backdrop-filter:\s*blur\(/);
    expect(GLASS_TAIL).toMatch(/html\.is-glass-nav \.bottom-nav::before/);
    expect(GLASS_TAIL).toMatch(/border: 1px solid var\(--glass-edge\)/);
    expect(GLASS_TAIL).toMatch(/--glass-sheen:/);
  });

  it('adapts to light and dark on its own tokens', () => {
    const darkBlock = GLASS_TAIL.slice(
      GLASS_TAIL.indexOf('html[data-appearance="dark"] {'),
      GLASS_TAIL.indexOf('}', GLASS_TAIL.indexOf('html[data-appearance="dark"] {')) + 1,
    );
    expect(darkBlock).toContain('--glass-panel-top');
    expect(darkBlock).toContain('--glass-ink: #f3efe5');
    expect(GLASS_TAIL).toContain('--glass-ink: #1e3a30');
  });

  it('animates only a live switch', () => {
    expect(app).toContain("root.classList.add('is-nav-theme-changing')");
    expect(app).toContain("classList.toggle('is-glass-nav', enabled)");
    // The helper is only raised from an explicit animated switch, never at launch.
    expect(app).toContain('function markNavThemeChange(');
    expect(app).toMatch(/applyGlassNav\(\{ animate = false \} = \{\}\) \{\s*if \(animate\) markNavThemeChange\(\);/);
    expect(GLASS_TAIL).toMatch(/html\.is-nav-theme-changing \.bottom-nav::before/);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';
const css = readFileSync(join(process.cwd(), 'src/style.css'), 'utf8');

// The scoped rule that settles the Reset App Data layout, taken from the
// stylesheet as written.
function ruleBody(selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return '';
  return css.slice(start, css.indexOf('}', start));
}

describe('Settings data controls', () => {
  beforeAll(() => {
    document.body.innerHTML = body;
  });

  it('lays out Reset App Data as a centred row', () => {
    const rule = ruleBody('#settingsModal .data-reset-btn');
    expect(rule).not.toBe('');
    expect(rule).toMatch(/display:\s*flex/);
    expect(rule).toMatch(/align-items:\s*center/);
    expect(rule).toMatch(/justify-content:\s*center/);
  });

  it('outranks the generic .btn layout', () => {
    // A bare class rule would tie with .btn; the id scopes the fix so it wins
    // wherever the base button rules land in the cascade.
    expect(css).toContain('#settingsModal .data-reset-btn {');
    const blocks = Array.from(css.matchAll(/\.btn \{/g)).map((match) => {
      const start = match.index;
      return css.slice(start, css.indexOf('}', start));
    });
    expect(blocks.length).toBeGreaterThan(0);
    expect(blocks.some((block) => /padding:\s*13px 16px/.test(block))).toBe(true);
  });

  it('keeps the trash icon and label in one button', () => {
    const button = document.getElementById('resetDataBtn');
    expect(button).not.toBeNull();
    expect(button.className).toContain('btn-danger');
    expect(button.className).toContain('data-reset-btn');
    expect(button.querySelector('.icon-wrapper')?.dataset.icon).toBe('trash');
    expect(button.textContent.trim()).toBe('Reset App Data');
  });

  it('leaves the Back Up / Restore pair grouped above it', () => {
    const group = document.querySelector('.data-actions');
    expect(group).not.toBeNull();
    expect(group.querySelector('#backupDataBtn')).not.toBeNull();
    expect(group.querySelector('#restoreDataBtn')).not.toBeNull();
    expect(group.contains(document.getElementById('resetDataBtn'))).toBe(false);
  });
});

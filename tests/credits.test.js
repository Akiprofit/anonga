import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

// Read the real markup so the test catches a renamed or removed credits link.
const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';

describe('settings credits', () => {
  let links;

  beforeAll(() => {
    document.body.innerHTML = body;
    links = Array.from(document.querySelectorAll('#settingsModal .settings-link'));
  });

  it('shows a credits section inside settings', () => {
    const modal = document.getElementById('settingsModal');
    expect(modal).not.toBeNull();
    const headings = Array.from(modal.querySelectorAll('.settings-heading')).map(
      (heading) => heading.textContent.trim(),
    );
    expect(headings).toContain('Credits');
  });

  it('links to the profile and the source repo', () => {
    const hrefs = links.map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual([
      'https://github.com/Akiprofit',
      'https://github.com/Akiprofit/anonga',
    ]);
  });

  it('opens the links outside the app', () => {
    for (const link of links) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
    }
  });

  it('shows the handle and repo name as text', () => {
    const help = links.map((link) => link.querySelector('.settings-row-help').textContent.trim());
    expect(help).toEqual(['github.com/Akiprofit', 'github.com/Akiprofit/anonga']);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The README is the download page: if its version badge, APK filename or
// changelog lag behind the app, every release points people at the wrong file.
// These guards read the real sources so the three cannot drift apart again.
const read = (path) => readFileSync(join(process.cwd(), path), 'utf8');

const appVersion = read('src/features/app.js').match(/const APP_VERSION = '([\d.]+)';/)?.[1];
const gradleVersion = read('android/app/build.gradle').match(/versionName "([\d.]+)"/)?.[1];
const readme = read('README.md');

describe('README release metadata', () => {
  it('reads a version from the app', () => {
    expect(appVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(gradleVersion).toBe(appVersion);
  });

  it('shows the current version in the badge', () => {
    expect(readme).toContain(`version-${appVersion}-`);
    expect(readme).not.toMatch(/version-1\.21\.6-/);
  });

  it('names the current APK in the install steps', () => {
    expect(readme).toContain(`AnoNga-${appVersion}.apk`);
  });

  it('documents the current version in the changelog', () => {
    expect(readme).toContain(`**v${appVersion}** -`);
  });

  it('points data controls at Settings, not the old Collections tab', () => {
    expect(readme).not.toContain('reset stay in the Collections tab');
    expect(readme).not.toContain('YOUR DATA');
    expect(readme).toContain('Settings → Your data');
  });
});

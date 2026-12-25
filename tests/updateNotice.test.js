import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkForUpdate,
  compareVersions,
  parseRelease,
  parseVersion,
  showUpdateNotice,
} from '../src/features/updateChecker.js';

const read = (path) => readFileSync(join(process.cwd(), path), 'utf8');
const html = read('index.html');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';
const css = read('src/style.css');
const appSource = read('src/features/app.js');

const releasePayload = {
  tag_name: 'v1.22.0',
  html_url: 'https://github.com/Akiprofit/anonga/releases/tag/v1.22.0',
  draft: false,
  prerelease: false,
  assets: [
    {
      name: 'AnoNga-1.22.0.apk',
      browser_download_url:
        'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk',
    },
    {
      name: 'notes.txt',
      browser_download_url:
        'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/notes.txt',
    },
  ],
};

describe('version comparison', () => {
  it('parses plain and v-prefixed versions', () => {
    expect(parseVersion('1.21.20')).toBe('1.21.20');
    expect(parseVersion('v1.21.20')).toBe('1.21.20');
    expect(parseVersion(' v1.21.20 ')).toBe('1.21.20');
    expect(parseVersion('latest')).toBeNull();
    expect(parseVersion('1')).toBeNull();
    expect(parseVersion(null)).toBeNull();
  });

  it('compares numerically, not as strings', () => {
    expect(compareVersions('1.22.0', '1.21.20')).toBe(1);
    expect(compareVersions('1.21.20', '1.21.20')).toBe(0);
    expect(compareVersions('1.21.9', '1.21.20')).toBe(-1);
    expect(compareVersions('1.21.20', '1.21.9')).toBe(1);
    expect(compareVersions('v1.21.20', '1.21.20')).toBe(0);
    expect(compareVersions('bad', '1.21.20')).toBe(0);
  });
});

describe('release parsing', () => {
  it('picks the APK asset and release page from the GitHub payload', () => {
    expect(parseRelease(releasePayload)).toEqual({
      version: '1.22.0',
      tag: 'v1.22.0',
      apkUrl:
        'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk',
      releaseUrl: 'https://github.com/Akiprofit/anonga/releases/tag/v1.22.0',
    });
  });

  it('falls back to the convention URL when the asset is missing', () => {
    expect(parseRelease({ tag_name: 'v1.22.0', assets: [] })).toEqual({
      version: '1.22.0',
      tag: 'v1.22.0',
      apkUrl:
        'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk',
      releaseUrl: 'https://github.com/Akiprofit/anonga/releases/tag/v1.22.0',
    });
  });

  it('ignores untrusted asset or release URLs', () => {
    const parsed = parseRelease({
      tag_name: 'v1.22.0',
      html_url: 'https://evil.example/release',
      assets: [
        {
          name: 'AnoNga-1.22.0.apk',
          browser_download_url: 'https://evil.example/AnoNga-1.22.0.apk',
        },
      ],
    });
    expect(parsed.apkUrl).toBe(
      'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk',
    );
    expect(parsed.releaseUrl).toBe(
      'https://github.com/Akiprofit/anonga/releases/tag/v1.22.0',
    );
  });

  it('rejects drafts, prereleases and malformed tags', () => {
    expect(parseRelease({ ...releasePayload, draft: true })).toBeNull();
    expect(parseRelease({ ...releasePayload, prerelease: true })).toBeNull();
    expect(parseRelease({ ...releasePayload, tag_name: 'nightly' })).toBeNull();
    expect(parseRelease(null)).toBeNull();
  });
});

describe('update check', () => {
  it('asks the public releases API and returns a newer release', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => releasePayload,
    });
    const update = await checkForUpdate({ currentVersion: '1.21.20', fetchImpl });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, options] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://api.github.com/repos/Akiprofit/anonga/releases/latest');
    expect(options).toMatchObject({
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      credentials: 'omit',
    });
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(update.version).toBe('1.22.0');
  });

  it('returns null when the latest release is the same or older', async () => {
    for (const tag of ['v1.21.20', 'v1.21.19']) {
      const fetchImpl = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ ...releasePayload, tag_name: tag }),
      });
      expect(await checkForUpdate({ currentVersion: '1.21.20', fetchImpl })).toBeNull();
    }
  });

  it('stays silent on bad responses, network failures and timeouts', async () => {
    const badStatus = vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) });
    expect(await checkForUpdate({ currentVersion: '1.21.20', fetchImpl: badStatus })).toBeNull();

    const rejected = vi.fn().mockRejectedValue(new Error('offline'));
    expect(await checkForUpdate({ currentVersion: '1.21.20', fetchImpl: rejected })).toBeNull();

    vi.useFakeTimers();
    const pending = vi.fn((url, options) => {
      return new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          const error = new Error('Aborted');
          error.name = 'AbortError';
          reject(error);
        });
      });
    });
    const promise = checkForUpdate({
      currentVersion: '1.21.20',
      fetchImpl: pending,
      timeoutMs: 250,
    });
    await vi.advanceTimersByTimeAsync(250);
    expect(await promise).toBeNull();
    vi.useRealTimers();
  });
});

describe('update notice', () => {
  beforeEach(() => {
    document.body.innerHTML = body;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('has a hidden update sheet wired to the Update and Later actions', () => {
    const modal = document.getElementById('updateModal');
    expect(modal).not.toBeNull();
    expect(modal.classList.contains('hidden')).toBe(true);
    expect(modal.querySelector('[role="dialog"]').getAttribute('aria-modal')).toBe('true');
    expect(modal.querySelector('[role="dialog"]').getAttribute('aria-labelledby')).toBe('updateTitle');

    const link = document.getElementById('updateDownloadLink');
    expect(link.textContent).toBe('Update');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(document.getElementById('updateLaterBtn').textContent).toBe('Later');
    expect(html).toContain('Offline-first');
    expect(css).toMatch(/\.update-actions \.btn\s*\{[^}]*display:\s*inline-flex/);
  });

  it('is initialized from initApp with the current version', () => {
    expect(appSource).toContain("import { initUpdateNotice } from './updateChecker.js'");
    expect(appSource).toContain('initUpdateNotice({ currentVersion: APP_VERSION })');
  });

  it('shows the version, closes from Later, Escape and the backdrop', () => {
    const modal = document.getElementById('updateModal');
    const view = showUpdateNotice(
      {
        version: '1.22.0',
        apkUrl:
          'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk',
      },
      { currentVersion: '1.21.20' },
    );
    expect(view).not.toBeNull();
    expect(modal.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('updateMessage').textContent).toContain('AnoNga 1.22.0');
    expect(document.getElementById('updateMessage').textContent).toContain('1.21.20');
    expect(document.getElementById('updateDownloadLink').getAttribute('href')).toBe(
      'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk',
    );

    document.getElementById('updateLaterBtn').click();
    expect(modal.classList.contains('hidden')).toBe(true);

    showUpdateNotice(
      { version: '1.22.0', apkUrl: 'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk' },
      { currentVersion: '1.21.20' },
    );
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(true);

    showUpdateNotice(
      { version: '1.22.0', apkUrl: 'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk' },
      { currentVersion: '1.21.20' },
    );
    modal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  it('keeps the sheet open for clicks inside it and closes when Update is tapped', () => {
    const modal = document.getElementById('updateModal');
    const link = document.getElementById('updateDownloadLink');
    link.addEventListener('click', (event) => event.preventDefault());
    showUpdateNotice(
      { version: '1.22.0', apkUrl: 'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk' },
      { currentVersion: '1.21.20' },
    );
    modal.querySelector('.modal-content').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(false);

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  it('checks automatically after the launch delay only in the native app', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => releasePayload,
    });
    const mod = await import('../src/features/updateChecker.js');
    const timer = mod.initUpdateNotice({
      currentVersion: '1.21.20',
      native: true,
      fetchImpl,
    });
    expect(timer).not.toBeNull();

    await vi.advanceTimersByTimeAsync(mod.UPDATE_CHECK_DELAY - 1);
    expect(fetchImpl).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const modal = document.getElementById('updateModal');
    expect(modal.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('updateMessage').textContent).toContain('1.22.0');
    document.getElementById('updateLaterBtn').click();
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  it('does not call GitHub in the browser preview or after the first schedule', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn();
    vi.resetModules();
    const web = await import('../src/features/updateChecker.js');
    expect(web.initUpdateNotice({ currentVersion: '1.21.20', native: false, fetchImpl })).toBeNull();
    await vi.advanceTimersByTimeAsync(10000);
    expect(fetchImpl).not.toHaveBeenCalled();

    vi.resetModules();
    const native = await import('../src/features/updateChecker.js');
    expect(native.initUpdateNotice({ currentVersion: '1.21.20', native: true, fetchImpl, delay: 10 })).not.toBeNull();
    expect(native.initUpdateNotice({ currentVersion: '1.21.20', native: true, fetchImpl, delay: 10 })).toBeNull();
  });
});

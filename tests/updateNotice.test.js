import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkForUpdate,
  compareVersions,
  formatReleaseNotes,
  isSafeToShowUpdate,
  isUpdateSnoozed,
  parseRelease,
  parseVersion,
  readUpdateSnooze,
  scheduleUpdateNotice,
  showUpdateNotice,
  snoozeUpdate,
  UPDATE_SNOOZE_MS,
} from '../src/features/updateChecker.js';

const read = (path) => readFileSync(join(process.cwd(), path), 'utf8');
const html = read('index.html');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';
const css = read('src/style.css');
const appSource = read('src/features/app.js');

const APK_URL =
  'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-1.22.0.apk';

const releasePayload = {
  tag_name: 'v1.22.0',
  html_url: 'https://github.com/Akiprofit/anonga/releases/tag/v1.22.0',
  draft: false,
  prerelease: false,
  body: '## Automatic update notices\n\n- A small **Update available** sheet\n- One-tap download',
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

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe('version comparison', () => {
  it('parses plain and v-prefixed versions', () => {
    expect(parseVersion('1.21.21')).toBe('1.21.21');
    expect(parseVersion('v1.21.21')).toBe('1.21.21');
    expect(parseVersion(' v1.21.21 ')).toBe('1.21.21');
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
  it('picks the APK asset, release page and notes from the GitHub payload', () => {
    expect(parseRelease(releasePayload)).toEqual({
      version: '1.22.0',
      tag: 'v1.22.0',
      apkUrl: APK_URL,
      releaseUrl: 'https://github.com/Akiprofit/anonga/releases/tag/v1.22.0',
      notes: 'Automatic update notices · A small Update available sheet · One-tap download',
    });
  });

  it('falls back to the convention URL when the asset is missing', () => {
    expect(parseRelease({ tag_name: 'v1.22.0', assets: [] })).toEqual({
      version: '1.22.0',
      tag: 'v1.22.0',
      apkUrl: APK_URL,
      releaseUrl: 'https://github.com/Akiprofit/anonga/releases/tag/v1.22.0',
      notes: '',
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
    expect(parsed.apkUrl).toBe(APK_URL);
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

  it('prefers AnoNga-<version>.apk when a release carries several APKs', () => {
    const parsed = parseRelease({
      tag_name: 'v1.22.0',
      assets: [
        {
          name: 'AnoNga-debug.apk',
          browser_download_url:
            'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/AnoNga-debug.apk',
        },
        {
          name: 'anonga-1.22.0.apk',
          browser_download_url: APK_URL,
        },
      ],
    });
    expect(parsed.apkUrl).toBe(APK_URL);

    const firstTrusted = parseRelease({
      tag_name: 'v1.22.0',
      assets: [
        {
          name: 'other.apk',
          browser_download_url:
            'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/other.apk',
        },
      ],
    });
    expect(firstTrusted.apkUrl).toBe(
      'https://github.com/Akiprofit/anonga/releases/download/v1.22.0/other.apk',
    );
  });

  it('formats a short plain-text excerpt from release notes', () => {
    const notes = formatReleaseNotes(
      '<!-- comment -->\n## Title\n\n- One **bold** item\n- See [docs](https://example.com)\n---\n![img](x.png)\n- Two `code` lines\n',
      80,
    );
    expect(notes).toBe('Title · One bold item · See docs · img · Two code lines');
    expect(formatReleaseNotes('x'.repeat(100), 20)).toBe(`${'x'.repeat(19)}…`);
    expect(formatReleaseNotes(null)).toBe('');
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
    expect(update.notes).toContain('Update available');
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

describe('update snooze', () => {
  it('stores and expires a snoozed version', () => {
    const storage = memoryStorage();
    const now = 1_000_000;
    expect(isUpdateSnoozed(storage, '1.22.0', now)).toBe(false);

    const record = snoozeUpdate(storage, '1.22.0', now);
    expect(record).toEqual({ version: '1.22.0', until: now + UPDATE_SNOOZE_MS });
    expect(readUpdateSnooze(storage)).toEqual(record);
    expect(isUpdateSnoozed(storage, '1.22.0', now + 1)).toBe(true);
    expect(isUpdateSnoozed(storage, '1.22.0', now + UPDATE_SNOOZE_MS - 1)).toBe(true);
    expect(isUpdateSnoozed(storage, '1.22.0', now + UPDATE_SNOOZE_MS)).toBe(false);
  });

  it('lets a newer release through while an older one is snoozed', () => {
    const storage = memoryStorage();
    const now = 5_000;
    snoozeUpdate(storage, '1.22.0', now);
    expect(isUpdateSnoozed(storage, '1.22.0', now + 1000)).toBe(true);
    expect(isUpdateSnoozed(storage, '1.23.0', now + 1000)).toBe(false);
    expect(isUpdateSnoozed(storage, '1.21.9', now + 1000)).toBe(true);
  });

  it('ignores corrupt or missing storage', () => {
    const storage = memoryStorage();
    storage.setItem('anonga_update_snooze', '{not json');
    expect(readUpdateSnooze(storage)).toBeNull();
    expect(isUpdateSnoozed(storage, '1.22.0', 1)).toBe(false);
    expect(readUpdateSnooze(null)).toBeNull();
    expect(snoozeUpdate(null, '1.22.0', 1)).toBeNull();
    expect(snoozeUpdate(storage, 'bad', 1)).toBeNull();
    expect(isUpdateSnoozed(storage, 'bad', 1)).toBe(false);
  });
});

describe('update notice', () => {
  beforeEach(() => {
    document.body.innerHTML = body;
    document.getElementById('bootCurtain')?.remove();
    window.localStorage.clear();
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
    expect(document.getElementById('updateNotesBlock').hidden).toBe(true);
    expect(html).toContain('Offline-first');
    expect(html).toContain("What's new");
    expect(html).toContain('allow installs from your browser');
    expect(css).toMatch(/\.update-actions \.btn\s*\{[^}]*display:\s*inline-flex/);
    expect(css).toMatch(/\.update-notes\s*\{[^}]*background:\s*var\(--paper-raised\)/);
    expect(css).toContain('@media (max-height: 520px)');
  });

  it('is initialized from initApp with the current version', () => {
    expect(appSource).toContain("import { initUpdateNotice } from './updateChecker.js'");
    expect(appSource).toContain('initUpdateNotice({ currentVersion: APP_VERSION })');
    expect(appSource).toMatch(/isModalOpen\('updateModal'\)[^}]*updateLaterBtn/);
  });

  it('keeps the message and notes in a scrollable body with pinned actions', () => {
    const modal = document.getElementById('updateModal');
    const bodyEl = modal.querySelector('.update-body');
    expect(bodyEl).not.toBeNull();
    expect(bodyEl.contains(document.getElementById('updateTitle'))).toBe(true);
    expect(bodyEl.contains(document.getElementById('updateMessage'))).toBe(true);
    expect(bodyEl.contains(document.getElementById('updateNotesBlock'))).toBe(true);
    expect(bodyEl.contains(document.querySelector('.update-hint'))).toBe(true);

    const actions = modal.querySelector('.update-actions');
    expect(actions).not.toBeNull();
    expect(bodyEl.contains(actions)).toBe(false);
    expect(actions.contains(document.getElementById('updateLaterBtn'))).toBe(true);
    expect(actions.contains(document.getElementById('updateDownloadLink'))).toBe(true);

    const panel = css.match(/#updateModal \.update-modal-content\s*\{([^}]*)\}/);
    expect(panel).not.toBeNull();
    expect(panel[1]).toMatch(/display:\s*flex/);
    expect(panel[1]).toMatch(/flex-direction:\s*column/);
    expect(panel[1]).toMatch(/overflow:\s*hidden/);
    expect(panel[1]).toMatch(/max-height:\s*90dvh/);

    const bodyRule = css.match(/\n\.update-body\s*\{([^}]*)\}/);
    expect(bodyRule).not.toBeNull();
    expect(bodyRule[1]).toMatch(/flex:\s*1 1 auto/);
    expect(bodyRule[1]).toMatch(/min-height:\s*0/);
    expect(bodyRule[1]).toMatch(/overflow-y:\s*auto/);

    const actionsRule = css.match(/\n\.update-actions\s*\{([^}]*)\}/);
    expect(actionsRule).not.toBeNull();
    expect(actionsRule[1]).toMatch(/flex:\s*0 0 auto/);

    const buttons = css.match(/\.update-actions \.btn\s*\{([^}]*)\}/);
    expect(buttons).not.toBeNull();
    expect(buttons[1]).toMatch(/min-height:\s*44px/);
    expect(buttons[1]).toMatch(/display:\s*inline-flex/);

    // The short-landscape overrides carry the sheet ID so they beat the later
    // generic `.modal-content` rules for padding and max-height.
    expect(css).toMatch(
      /@media \(max-height: 520px\)\s*\{[\s\S]*?#updateModal \.update-modal-content\s*\{[^}]*max-height:\s*calc\(100dvh - 20px\)/,
    );
  });

  it('refuses to show while a game or another sheet is open', () => {
    const modal = document.getElementById('updateModal');
    const playScreen = document.getElementById('playScreen');

    playScreen.classList.add('active');
    expect(
      showUpdateNotice(
        { version: '1.22.0', apkUrl: APK_URL },
        { currentVersion: '1.21.20', storage: memoryStorage() },
      ),
    ).toBeNull();
    expect(modal.classList.contains('hidden')).toBe(true);
    playScreen.classList.remove('active');

    document.getElementById('themeModal').classList.remove('hidden');
    expect(
      showUpdateNotice(
        { version: '1.22.0', apkUrl: APK_URL },
        { currentVersion: '1.21.20', storage: memoryStorage() },
      ),
    ).toBeNull();
    expect(modal.classList.contains('hidden')).toBe(true);
    document.getElementById('themeModal').classList.add('hidden');

    expect(isSafeToShowUpdate(document)).toBe(true);
    expect(
      showUpdateNotice(
        { version: '1.22.0', apkUrl: APK_URL },
        { currentVersion: '1.21.20', storage: memoryStorage() },
      ),
    ).not.toBeNull();
    expect(modal.classList.contains('hidden')).toBe(false);
  });

  it('shows the version, notes, and closes from Later, Escape and the backdrop', () => {
    const modal = document.getElementById('updateModal');
    const storage = memoryStorage();
    const clock = () => 10_000;
    const view = showUpdateNotice(
      {
        version: '1.22.0',
        apkUrl: APK_URL,
        notes: 'A calmer update notice',
      },
      { currentVersion: '1.21.20', storage, clock },
    );
    expect(view).not.toBeNull();
    expect(modal.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('updateMessage').textContent).toContain('AnoNga 1.22.0');
    expect(document.getElementById('updateMessage').textContent).toContain('1.21.20');
    expect(document.getElementById('updateDownloadLink').getAttribute('href')).toBe(APK_URL);
    expect(document.getElementById('updateNotesBlock').hidden).toBe(false);
    expect(document.getElementById('updateNotes').textContent).toBe('A calmer update notice');

    document.getElementById('updateLaterBtn').click();
    expect(modal.classList.contains('hidden')).toBe(true);
    expect(readUpdateSnooze(storage)).toEqual({
      version: '1.22.0',
      until: 10_000 + UPDATE_SNOOZE_MS,
    });

    showUpdateNotice(
      { version: '1.22.0', apkUrl: APK_URL },
      { currentVersion: '1.21.20', storage: memoryStorage(), clock },
    );
    expect(document.getElementById('updateNotesBlock').hidden).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(true);

    showUpdateNotice(
      { version: '1.22.0', apkUrl: APK_URL },
      { currentVersion: '1.21.20', storage: memoryStorage(), clock },
    );
    modal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  it('keeps the sheet open for clicks inside it and closes when Update is tapped', () => {
    const modal = document.getElementById('updateModal');
    const link = document.getElementById('updateDownloadLink');
    const storage = memoryStorage();
    link.addEventListener('click', (event) => event.preventDefault());
    showUpdateNotice(
      { version: '1.22.0', apkUrl: APK_URL },
      { currentVersion: '1.21.20', storage },
    );
    modal.querySelector('.modal-content').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(false);

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(modal.classList.contains('hidden')).toBe(true);
    expect(isUpdateSnoozed(storage, '1.22.0', Date.now())).toBe(true);
  });

  it('only considers Home with nothing else on screen safe', () => {
    expect(isSafeToShowUpdate(document)).toBe(true);

    document.getElementById('playScreen').classList.add('active');
    expect(isSafeToShowUpdate(document)).toBe(false);
    document.getElementById('playScreen').classList.remove('active');

    document.getElementById('themeModal').classList.remove('hidden');
    expect(isSafeToShowUpdate(document)).toBe(false);
    document.getElementById('themeModal').classList.add('hidden');

    document.getElementById('homeTab').classList.remove('active');
    document.getElementById('settingsModal').classList.add('active');
    expect(isSafeToShowUpdate(document)).toBe(false);
    document.getElementById('settingsModal').classList.remove('active');
    document.getElementById('homeTab').classList.add('active');

    const curtain = document.createElement('div');
    curtain.id = 'bootCurtain';
    document.body.appendChild(curtain);
    expect(isSafeToShowUpdate(document)).toBe(false);
    curtain.remove();

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    expect(isSafeToShowUpdate(document)).toBe(false);
    delete document.visibilityState;
    expect(isSafeToShowUpdate(document)).toBe(true);
  });

  it('waits while a quiz is in play, then shows once back on Home', async () => {
    vi.useFakeTimers();
    const modal = document.getElementById('updateModal');
    const playScreen = document.getElementById('playScreen');
    playScreen.classList.add('active');
    const storage = memoryStorage();

    const handle = scheduleUpdateNotice(
      { version: '1.22.0', apkUrl: APK_URL, notes: 'Fixes' },
      { currentVersion: '1.21.20', doc: document, win: window, storage, pollMs: 100 },
    );
    expect(handle).not.toBeNull();
    await vi.advanceTimersByTimeAsync(500);
    expect(modal.classList.contains('hidden')).toBe(true);

    playScreen.classList.remove('active');
    await vi.advanceTimersByTimeAsync(100);
    expect(modal.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('updateNotes').textContent).toBe('Fixes');

    document.getElementById('updateLaterBtn').click();
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  it('can cancel a pending notice and shows immediately when already safe', async () => {
    vi.useFakeTimers();
    const modal = document.getElementById('updateModal');
    const playScreen = document.getElementById('playScreen');
    playScreen.classList.add('active');
    const storage = memoryStorage();
    const pending = scheduleUpdateNotice(
      { version: '1.22.0', apkUrl: APK_URL },
      { currentVersion: '1.21.20', doc: document, win: window, storage, pollMs: 100 },
    );
    pending.cancel();
    playScreen.classList.remove('active');
    await vi.advanceTimersByTimeAsync(500);
    expect(modal.classList.contains('hidden')).toBe(true);

    const immediate = scheduleUpdateNotice(
      { version: '1.22.0', apkUrl: APK_URL },
      { currentVersion: '1.21.20', doc: document, win: window, storage: memoryStorage() },
    );
    expect(immediate.close).toBeTypeOf('function');
    expect(modal.classList.contains('hidden')).toBe(false);
    immediate.close();
  });

  it('checks automatically after the launch delay only in the native app', async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => releasePayload,
    });
    const mod = await import('../src/features/updateChecker.js');
    const timer = mod.initUpdateNotice({
      currentVersion: '1.21.20',
      native: true,
      fetchImpl,
      storage,
      clock: () => 50_000,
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
    expect(document.getElementById('updateNotes').textContent).toContain('Update available');
    document.getElementById('updateLaterBtn').click();
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  it('respects a snoozed version but shows a newer one', async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    let now = 100_000;
    snoozeUpdate(storage, '1.22.0', now);

    vi.resetModules();
    const first = await import('../src/features/updateChecker.js');
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => releasePayload,
    });
    first.initUpdateNotice({
      currentVersion: '1.21.20',
      native: true,
      delay: 10,
      fetchImpl,
      storage,
      clock: () => now,
    });
    await vi.advanceTimersByTimeAsync(10);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(document.getElementById('updateModal').classList.contains('hidden')).toBe(true);

    now += UPDATE_SNOOZE_MS;
    first.scheduleUpdateNotice(
      { version: '1.22.0', apkUrl: APK_URL },
      { currentVersion: '1.21.20', doc: document, win: window, storage, clock: () => now },
    );
    expect(document.getElementById('updateModal').classList.contains('hidden')).toBe(false);
    document.getElementById('updateLaterBtn').click();

    vi.resetModules();
    const second = await import('../src/features/updateChecker.js');
    const newerFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...releasePayload, tag_name: 'v1.23.0' }),
    });
    second.initUpdateNotice({
      currentVersion: '1.21.20',
      native: true,
      delay: 10,
      fetchImpl: newerFetch,
      storage,
      clock: () => now,
    });
    await vi.advanceTimersByTimeAsync(10);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(newerFetch).toHaveBeenCalledTimes(1);
    expect(document.getElementById('updateModal').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('updateMessage').textContent).toContain('1.23.0');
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

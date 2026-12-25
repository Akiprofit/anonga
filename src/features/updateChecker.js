// Automatic update notice.
//
// Native builds ask GitHub's public release feed once per launch, well after
// the first screen is settled, whether a newer APK exists. If it does, a small
// sheet offers a one-tap download when the app is back on Home with nothing
// else open. Dismissing it snoozes that version for a few days; a newer
// release overrides the snooze. Nothing is sent about the user or their decks,
// and every offline, rate-limited or malformed reply fails silently. Web
// previews skip the check so `npm run dev` stays fully local.

const RELEASES_API = 'https://api.github.com/repos/Akiprofit/anonga/releases/latest';
const RELEASE_TAG_PAGE = 'https://github.com/Akiprofit/anonga/releases/tag/';
const RELEASE_DOWNLOAD = 'https://github.com/Akiprofit/anonga/releases/download/';

export const UPDATE_CHECK_DELAY = 2800;
export const UPDATE_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
export const UPDATE_POLL_MS = 500;
export const UPDATE_NOTES_MAX_LENGTH = 200;
const FETCH_TIMEOUT = 8000;
const SNOOZE_KEY = 'anonga_update_snooze';

let started = false;

export function parseVersion(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^v?(\d+(?:\.\d+){1,3})(?:[-+].*)?$/);
  return match ? match[1] : null;
}

export function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  if (!a || !b) return 0;
  const leftParts = a.split('.').map(Number);
  const rightParts = b.split('.').map(Number);
  const length = Math.max(leftParts.length, rightParts.length);
  for (let index = 0; index < length; index += 1) {
    const leftPart = leftParts[index] || 0;
    const rightPart = rightParts[index] || 0;
    if (leftPart !== rightPart) return leftPart > rightPart ? 1 : -1;
  }
  return 0;
}

// Turn the release body's Markdown into a short plain-text excerpt for the
// "What's new" block. Only the first few useful lines are kept so the sheet
// stays compact.
export function formatReleaseNotes(body, maxLength = UPDATE_NOTES_MAX_LENGTH) {
  if (typeof body !== 'string') return '';
  const cleaned = body.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const lines = [];
  for (const rawLine of cleaned.split('\n')) {
    const line = rawLine
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/, '')
      .replace(/^\s{0,3}>\s?/, '')
      .replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, '')
      .replace(/[*_~`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!line || /^[-*_=]{3,}$/.test(line)) continue;
    lines.push(line);
    if (lines.join(' · ').length >= maxLength) break;
  }
  const joined = lines.join(' · ');
  if (joined.length <= maxLength) return joined;
  return `${joined.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function parseRelease(payload) {
  if (!payload || typeof payload !== 'object' || payload.draft || payload.prerelease) {
    return null;
  }
  const tag = typeof payload.tag_name === 'string' ? payload.tag_name.trim() : '';
  const version = parseVersion(tag);
  if (!version) return null;

  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  const apkAssets = assets.filter((asset) => {
    if (!asset || typeof asset !== 'object') return false;
    const url = typeof asset.browser_download_url === 'string' ? asset.browser_download_url : '';
    const name = typeof asset.name === 'string' ? asset.name : '';
    return (
      /^https:\/\/github\.com\/Akiprofit\/anonga\/releases\/download\//i.test(url) &&
      /\.apk$/i.test(name || url)
    );
  });
  // Prefer the conventional AnoNga-<version>.apk when a release carries more
  // than one APK, and otherwise take the first trusted asset.
  const preferredName = `anonga-${version}.apk`;
  const preferredAsset = apkAssets.find(
    (asset) =>
      typeof asset.name === 'string' && asset.name.trim().toLowerCase() === preferredName,
  );
  const apkAsset = preferredAsset || apkAssets[0];

  const apkUrl = apkAsset
    ? apkAsset.browser_download_url
    : `${RELEASE_DOWNLOAD}${tag}/AnoNga-${version}.apk`;
  const releaseUrl =
    typeof payload.html_url === 'string' &&
    /^https:\/\/github\.com\/Akiprofit\/anonga\/releases\/tag\//i.test(payload.html_url)
      ? payload.html_url
      : `${RELEASE_TAG_PAGE}${tag}`;
  const notes = formatReleaseNotes(payload.body);

  return { version, tag, apkUrl, releaseUrl, notes };
}

export async function checkForUpdate({ currentVersion, fetchImpl, timeoutMs = FETCH_TIMEOUT } = {}) {
  const requester =
    typeof fetchImpl === 'function'
      ? fetchImpl
      : typeof fetch === 'function'
        ? fetch.bind(globalThis)
        : null;
  if (!requester) return null;

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer = null;
  if (controller) timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await requester(RELEASES_API, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      credentials: 'omit',
      signal: controller ? controller.signal : undefined,
    });
    if (!response || !response.ok) return null;
    const release = parseRelease(await response.json());
    if (!release) return null;
    if (compareVersions(release.version, currentVersion) <= 0) return null;
    return release;
  } catch (error) {
    return null;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

function defaultStorage(win) {
  try {
    return win && win.localStorage ? win.localStorage : null;
  } catch (error) {
    return null;
  }
}

export function readUpdateSnooze(storage) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SNOOZE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const version = parseVersion(parsed && parsed.version);
    const until = Number(parsed && parsed.until);
    if (!version || !Number.isFinite(until)) return null;
    return { version, until };
  } catch (error) {
    return null;
  }
}

export function snoozeUpdate(storage, version, now = Date.now(), duration = UPDATE_SNOOZE_MS) {
  if (!storage) return null;
  const clean = parseVersion(version);
  if (!clean) return null;
  const record = { version: clean, until: now + duration };
  try {
    storage.setItem(SNOOZE_KEY, JSON.stringify(record));
  } catch (error) {
    // Private mode or a full quota: the sheet simply returns next launch.
  }
  return record;
}

export function isUpdateSnoozed(storage, version, now = Date.now()) {
  const snooze = readUpdateSnooze(storage);
  const clean = parseVersion(version);
  if (!snooze || !clean) return false;
  // A release newer than the snoozed one is worth showing right away.
  if (compareVersions(clean, snooze.version) > 0) return false;
  return now < snooze.until;
}

// Show the sheet only on Home with nothing else on screen: not mid-quiz, not
// while a dialog or another destination is open, and not under the boot
// curtain or while the app is backgrounded.
export function isSafeToShowUpdate(doc = document) {
  if (!doc) return false;
  if (doc.visibilityState && doc.visibilityState !== 'visible') return false;
  if (doc.getElementById('bootCurtain')) return false;
  const openModals = doc.querySelectorAll('.modal:not(.hidden)');
  for (const modal of openModals) {
    if (modal.id !== 'updateModal') return false;
  }
  const completion = doc.getElementById('completionOverlay');
  if (completion && completion.classList.contains('is-visible')) return false;
  const play = doc.getElementById('playScreen');
  if (play && play.classList.contains('active')) return false;
  const home = doc.getElementById('homeScreen');
  if (home && !home.classList.contains('active')) return false;
  const activePage = doc.querySelector('#homeScreen .app-page.active');
  if (activePage && activePage.id !== 'homeTab') return false;
  return Boolean(home || activePage);
}

export function showUpdateNotice(
  update,
  { currentVersion, doc = document, win = window, storage, clock = () => Date.now() } = {},
) {
  if (!update || !update.version || !update.apkUrl) return null;
  // Only ever over Home with nothing else open or mid-game.
  if (!isSafeToShowUpdate(doc)) return null;
  const modal = doc.getElementById('updateModal');
  const title = doc.getElementById('updateTitle');
  const message = doc.getElementById('updateMessage');
  const notesBlock = doc.getElementById('updateNotesBlock');
  const notes = doc.getElementById('updateNotes');
  const downloadLink = doc.getElementById('updateDownloadLink');
  const laterBtn = doc.getElementById('updateLaterBtn');
  if (!modal || !title || !message || !downloadLink || !laterBtn) return null;
  if (!modal.classList.contains('hidden')) return null;

  const store = storage !== undefined ? storage : defaultStorage(win);

  title.textContent = 'Update available';
  message.textContent =
    `AnoNga ${update.version} is ready. You have ${currentVersion}. ` +
    'Install it over this version and your decks stay as they are.';
  if (notesBlock && notes) {
    const noteText = typeof update.notes === 'string' ? update.notes.trim() : '';
    notes.textContent = noteText;
    notesBlock.hidden = !noteText;
  }
  downloadLink.setAttribute('href', update.apkUrl);
  downloadLink.setAttribute('target', '_blank');
  downloadLink.setAttribute('rel', 'noopener noreferrer');

  const previousFocus = doc.activeElement;
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    try {
      snoozeUpdate(store, update.version, clock());
    } catch (error) {
      // A snooze failure never blocks dismissal.
    }
    modal.classList.add('hidden');
    laterBtn.removeEventListener('click', close);
    downloadLink.removeEventListener('click', close);
    modal.removeEventListener('click', handleBackdrop);
    doc.removeEventListener('keydown', handleKey);
    if (previousFocus && typeof previousFocus.focus === 'function') {
      try {
        previousFocus.focus({ preventScroll: true });
      } catch (error) {
        // Focus is a nicety; never let it block dismissal.
      }
    }
  };

  const handleBackdrop = (event) => {
    if (event.target === modal) close();
  };

  const handleKey = (event) => {
    if (event.key === 'Escape') close();
  };

  modal.classList.remove('hidden');
  laterBtn.addEventListener('click', close);
  // The link's default action opens the APK in the browser; just tuck the
  // sheet away so returning to AnoNga lands on the page underneath.
  downloadLink.addEventListener('click', close);
  modal.addEventListener('click', handleBackdrop);
  doc.addEventListener('keydown', handleKey);

  if (typeof win.requestAnimationFrame === 'function') {
    win.requestAnimationFrame(() => {
      try {
        downloadLink.focus({ preventScroll: true });
      } catch (error) {
        // Ignore focus failures on older WebViews.
      }
    });
  }

  return { close };
}

// If the app is busy when the check comes back, wait for Home and try again
// on the next tick or when the app returns to the foreground.
export function scheduleUpdateNotice(
  update,
  {
    currentVersion,
    doc = document,
    win = window,
    storage,
    clock = () => Date.now(),
    pollMs = UPDATE_POLL_MS,
  } = {},
) {
  if (!update || !update.version) return null;
  const present = () =>
    showUpdateNotice(update, { currentVersion, doc, win, storage, clock });

  if (isSafeToShowUpdate(doc)) return present();

  let timer = null;
  const check = () => {
    if (!isSafeToShowUpdate(doc)) return;
    stop();
    present();
  };
  const stop = () => {
    if (timer !== null) {
      win.clearInterval(timer);
      timer = null;
    }
    doc.removeEventListener('visibilitychange', check);
  };

  timer = win.setInterval(check, pollMs);
  doc.addEventListener('visibilitychange', check);
  return { cancel: stop };
}

function isNativePlatform() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform(),
  );
}

export function initUpdateNotice({
  currentVersion,
  delay = UPDATE_CHECK_DELAY,
  native = isNativePlatform(),
  fetchImpl,
  doc = document,
  win = window,
  storage,
  clock = () => Date.now(),
  pollMs = UPDATE_POLL_MS,
} = {}) {
  if (!native || started) return null;
  started = true;
  const store = storage !== undefined ? storage : defaultStorage(win);

  return setTimeout(() => {
    checkForUpdate({ currentVersion, fetchImpl })
      .then((update) => {
        if (!update) return;
        if (isUpdateSnoozed(store, update.version, clock())) return;
        scheduleUpdateNotice(update, {
          currentVersion,
          doc,
          win,
          storage: store,
          clock,
          pollMs,
        });
      })
      .catch(() => {});
  }, delay);
}

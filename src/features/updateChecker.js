// Automatic update notice.
//
// Native builds ask GitHub's public release feed once per launch, well after
// the first screen is settled, whether a newer APK exists. If it does, a small
// sheet offers a one-tap download. Nothing is sent about the user or their
// decks, and every offline, rate-limited or malformed reply fails silently.
// Web previews skip the check so `npm run dev` stays fully local.

const RELEASES_API = 'https://api.github.com/repos/Akiprofit/anonga/releases/latest';
const RELEASE_TAG_PAGE = 'https://github.com/Akiprofit/anonga/releases/tag/';
const RELEASE_DOWNLOAD = 'https://github.com/Akiprofit/anonga/releases/download/';

export const UPDATE_CHECK_DELAY = 2800;
const FETCH_TIMEOUT = 8000;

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

export function parseRelease(payload) {
  if (!payload || typeof payload !== 'object' || payload.draft || payload.prerelease) {
    return null;
  }
  const tag = typeof payload.tag_name === 'string' ? payload.tag_name.trim() : '';
  const version = parseVersion(tag);
  if (!version) return null;

  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  const apkAsset = assets.find((asset) => {
    if (!asset || typeof asset !== 'object') return false;
    const url = typeof asset.browser_download_url === 'string' ? asset.browser_download_url : '';
    const name = typeof asset.name === 'string' ? asset.name : '';
    return (
      /^https:\/\/github\.com\/Akiprofit\/anonga\/releases\/download\//i.test(url) &&
      /\.apk$/i.test(name || url)
    );
  });

  const apkUrl = apkAsset
    ? apkAsset.browser_download_url
    : `${RELEASE_DOWNLOAD}${tag}/AnoNga-${version}.apk`;
  const releaseUrl =
    typeof payload.html_url === 'string' &&
    /^https:\/\/github\.com\/Akiprofit\/anonga\/releases\/tag\//i.test(payload.html_url)
      ? payload.html_url
      : `${RELEASE_TAG_PAGE}${tag}`;

  return { version, tag, apkUrl, releaseUrl };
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

export function showUpdateNotice(update, { currentVersion, doc = document, win = window } = {}) {
  if (!update || !update.version || !update.apkUrl) return null;
  const modal = doc.getElementById('updateModal');
  const title = doc.getElementById('updateTitle');
  const message = doc.getElementById('updateMessage');
  const downloadLink = doc.getElementById('updateDownloadLink');
  const laterBtn = doc.getElementById('updateLaterBtn');
  if (!modal || !title || !message || !downloadLink || !laterBtn) return null;
  if (!modal.classList.contains('hidden')) return null;

  title.textContent = 'Update available';
  message.textContent =
    `AnoNga ${update.version} is ready. You have ${currentVersion}. ` +
    'Install it over this version and your decks stay as they are.';
  downloadLink.setAttribute('href', update.apkUrl);
  downloadLink.setAttribute('target', '_blank');
  downloadLink.setAttribute('rel', 'noopener noreferrer');

  const previousFocus = doc.activeElement;
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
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
} = {}) {
  if (!native || started) return null;
  started = true;

  return setTimeout(() => {
    checkForUpdate({ currentVersion, fetchImpl })
      .then((update) => {
        if (update) showUpdateNotice(update, { currentVersion, doc, win });
      })
      .catch(() => {});
  }, delay);
}

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The launch sequence is two pieces that must stay in step: the curtain the
// page paints before any script runs (and the native splash behind it), and
// the WAAPI timeline in src/features/bootSplash.js that docks it into Home.
const read = (path) => readFileSync(join(process.cwd(), path), 'utf8');

const html = read('index.html');
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || '';
const css = read('src/style.css');
const bootSource = read('src/features/bootSplash.js');
const mainSource = read('src/main.js');
const appSource = read('src/features/app.js');
const stylesXml = read('android/app/src/main/res/values/styles.xml');
const colorsXml = read('android/app/src/main/res/values/colors.xml');
const nightColorsXml = read('android/app/src/main/res/values-night/colors.xml');
const mainActivity = read('android/app/src/main/java/com/marc/anonga/MainActivity.java');

const curtainCss = (() => {
  const marker = 'LAUNCH CURTAIN';
  const from = css.slice(css.indexOf(marker));
  return from.slice(0, from.indexOf('MOTION PASS'));
})();

describe('launch curtain markup and assets', () => {
  it('paints the branded curtain before the app shell is parsed', () => {
    const curtainAt = html.indexOf('id="bootCurtain"');
    const appAt = html.indexOf('id="app"');
    expect(curtainAt).toBeGreaterThan(-1);
    expect(appAt).toBeGreaterThan(curtainAt);

    document.body.innerHTML = body;
    const curtain = document.getElementById('bootCurtain');
    expect(curtain.getAttribute('aria-hidden')).toBe('true');
    expect(curtain.querySelector('.boot-bg')).not.toBeNull();

    const icon = curtain.querySelector('.boot-icon');
    expect(icon.getAttribute('src')).toBe('/anonga-icon.png');
    expect(icon.getAttribute('alt')).toBe('');

    const word = curtain.querySelector('.boot-word');
    expect(word.classList.contains('app-title')).toBe(true);
    expect(word.textContent).toBe('AnoNga?');
    expect(word.querySelector('.app-title-mark').textContent).toBe('?');
  });

  it('applies the saved appearance before first paint, ahead of the stylesheet', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    const scriptAt = head.indexOf('anonga_appearance');
    const styleAt = head.indexOf('src/style.css');
    expect(scriptAt).toBeGreaterThan(-1);
    expect(scriptAt).toBeLessThan(styleAt);
    expect(head).toContain('dataset.appearance');
    expect(head).toContain('prefers-color-scheme: dark');
  });

  it('ships the app icon Vite serves to the curtain', () => {
    const shipped = readFileSync(join(process.cwd(), 'public/anonga-icon.png'));
    const source = readFileSync(join(process.cwd(), 'docs/icon.png'));
    expect(shipped.equals(source)).toBe(true);
  });

  it('keeps the curtain fixed above the app, on paper, in light and dark', () => {
    expect(curtainCss).toMatch(/\.boot-curtain\s*\{[^}]*position:\s*fixed/);
    expect(curtainCss).toMatch(/\.boot-curtain\s*\{[^}]*z-index:\s*\d+/);
    expect(curtainCss).toMatch(/\.boot-bg\s*\{[^}]*var\(--paper\)/);
    expect(curtainCss).toMatch(/html\[data-appearance="dark"\]\s+\.boot-bg/);
    expect(curtainCss).toMatch(/\.boot-icon\s*\{[^}]*opacity:\s*0/);
    expect(curtainCss).toMatch(/\.boot-word\s*\{[^}]*opacity:\s*0/);
  });
});

describe('native launch splash', () => {
  it('uses paper and the app icon on the splash theme instead of stock art', () => {
    expect(stylesXml).toContain('name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen"');
    expect(stylesXml).toContain(
      '<item name="windowSplashScreenBackground">@color/splash_background</item>',
    );
    expect(stylesXml).toContain(
      '<item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>',
    );
    expect(stylesXml).toContain('<item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>');
    expect(stylesXml).not.toContain('@drawable/splash');
    expect(existsSync(join(process.cwd(), 'android/app/src/main/res/drawable/splash.png'))).toBe(false);
  });

  it('matches the web curtain paper in both light and night mode', () => {
    expect(colorsXml).toContain('<color name="splash_background">#F3EFE5</color>');
    expect(nightColorsXml).toContain('<color name="splash_background">#17231F</color>');
    expect(stylesXml).toMatch(
      /AppTheme\.NoActionBar"[^>]*>[\s\S]*?android:windowBackground">@color\/splash_background/,
    );
  });

  it('paints the WebView backdrop in the same colour', () => {
    expect(mainActivity).toContain('ContextCompat.getColor(this, R.color.splash_background)');
    expect(mainActivity).toContain('.setBackgroundColor(');
  });
});

describe('launch timeline wiring', () => {
  it('starts the curtain from the entry module and marks app ready after first render', () => {
    expect(mainSource).toContain("import { initBootSplash } from './features/bootSplash.js'");
    expect(mainSource).toContain('initBootSplash();');
    expect(appSource).toContain("import { markAppReady } from './bootSplash.js'");
    expect(appSource.match(/markAppReady\(\);/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('keeps the header wordmark in place under the docked twin', () => {
    expect(bootSource).not.toContain("title.style.opacity = '0'");
    expect(bootSource).not.toMatch(/title\.animate\(/);
  });
});

describe('bootSplash behaviour', () => {
  let originalAnimate;
  let originalMatchMedia;
  let originalRaf;
  let originalCreateRange;
  let originalReadyState;
  let getRectSpy;
  let animations;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = body;
    originalAnimate = Element.prototype.animate;
    originalMatchMedia = window.matchMedia;
    originalRaf = window.requestAnimationFrame;
    originalCreateRange = document.createRange;
    originalReadyState = Object.getOwnPropertyDescriptor(document, 'readyState');
    animations = [];

    Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true });
    window.requestAnimationFrame = (callback) => {
      callback(0);
      return 1;
    };
    document.createRange = () => ({
      selectNodeContents() {},
      getBoundingClientRect: () => ({ left: 10, top: 10, width: 100, height: 30 }),
    });
    getRectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ left: 0, top: 0, width: 100, height: 30, right: 100, bottom: 30 });
    window.matchMedia = vi.fn((query) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    vi.resetModules();
  });

  afterEach(() => {
    if (originalAnimate === undefined) delete Element.prototype.animate;
    else Element.prototype.animate = originalAnimate;
    window.matchMedia = originalMatchMedia;
    window.requestAnimationFrame = originalRaf;
    document.createRange = originalCreateRange;
    if (originalReadyState) Object.defineProperty(document, 'readyState', originalReadyState);
    getRectSpy?.mockRestore();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  function stubAnimate() {
    Element.prototype.animate = function animate(keyframes, options) {
      const animation = {
        target: this,
        keyframes,
        options,
        cancel: vi.fn(),
      };
      animations.push(animation);
      return animation;
    };
  }

  async function flush() {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  }

  it('plays intro, docks on the measured header, and removes the curtain', async () => {
    stubAnimate();
    const { initBootSplash, markAppReady } = await import('../src/features/bootSplash.js');
    initBootSplash();
    markAppReady();
    await flush();

    expect(animations).toHaveLength(2);
    expect(animations[0].target.classList.contains('boot-icon')).toBe(true);
    expect(animations[0].options.duration).toBe(600);
    expect(animations[1].target.classList.contains('boot-word')).toBe(true);
    expect(animations[1].options.duration).toBe(440);
    expect(animations[1].options.delay).toBe(220);

    const title = document.querySelector('#homeScreen .app-title');
    expect(title.style.opacity).toBe('');

    await vi.advanceTimersByTimeAsync(860);
    await flush();

    expect(animations).toHaveLength(5);
    expect(animations[0].cancel).toHaveBeenCalled();
    expect(animations[1].cancel).toHaveBeenCalled();

    const dock = animations.slice(2);
    expect(dock.map((item) => item.target)).toEqual([
      expect.objectContaining({ className: expect.stringContaining('boot-icon') }),
      expect.objectContaining({ className: expect.stringContaining('boot-word') }),
      expect.objectContaining({ className: 'boot-bg' }),
    ]);
    expect(dock.some((item) => item.target === title)).toBe(false);
    expect(dock[0].options.duration).toBe(240);
    expect(dock[1].options.duration).toBe(920);
    expect(dock[1].keyframes[dock[1].keyframes.length - 1]).toMatchObject({
      offset: 1,
      opacity: 0,
      transform: 'translate(0px, 0px) scale(1)',
    });
    expect(dock[2].options.duration).toBe(380);
    expect(dock[2].options.delay).toBe(520);

    await vi.advanceTimersByTimeAsync(960);
    expect(document.getElementById('bootCurtain')).toBeNull();
    expect(dock.every((item) => item.cancel.mock.calls.length === 1)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('holds a static lockup for reduced motion, then cuts once the app is ready', async () => {
    stubAnimate();
    window.matchMedia = vi.fn((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    const { initBootSplash, markAppReady } = await import('../src/features/bootSplash.js');
    initBootSplash();
    await flush();

    const curtain = document.getElementById('bootCurtain');
    expect(curtain).not.toBeNull();
    expect(curtain.querySelector('.boot-icon').style.opacity).toBe('1');
    expect(curtain.querySelector('.boot-word').style.opacity).toBe('1');
    expect(animations).toHaveLength(0);

    markAppReady();
    await flush();
    expect(document.getElementById('bootCurtain')).toBeNull();
    expect(animations).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('falls back to the static lockup when WAAPI is unavailable', async () => {
    delete Element.prototype.animate;
    window.matchMedia = vi.fn((query) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    const { initBootSplash, markAppReady } = await import('../src/features/bootSplash.js');
    initBootSplash();
    markAppReady();
    await flush();
    expect(document.getElementById('bootCurtain')).toBeNull();
  });
});

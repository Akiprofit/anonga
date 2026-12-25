// Launch curtain — "The Dock".
//
// index.html paints a cream curtain with the app icon and wordmark before any
// script runs, so the very first frame is already branded. This module plays
// two beats:
//
//   1. Intro — the icon springs in and the wordmark rises.
//   2. Dock  — once the app is ready, the wordmark glides into the header's
//              slot and hands over to the real header wordmark while the
//              curtain dissolves into Home.
//
// The dock lands on measured geometry, not fixed numbers: the boot wordmark is
// the real header wordmark's twin, so the hand-over is identical at any
// width, font scale or appearance. The real header wordmark stays in place
// underneath the curtain; the docked twin fades off it only after landing, so
// Home never blinks lighter during the swap. If anything fails, the curtain is
// removed at once so it can never hold the app hostage.

const EASE = {
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  soft: 'cubic-bezier(0.4, 0, 0.2, 1)',
  glide: 'cubic-bezier(0.45, 0, 0.12, 1)',
};

const INTRO = {
  iconIn: 600,
  wordDelay: 220,
  wordRise: 440,
  settle: 860,
};

const DOCK = {
  iconOut: 240,
  glide: 480,
  handoff: 700,
  end: 920,
  curtainDelay: 520,
  curtainFade: 380,
};

const READY_TIMEOUT = 4000;
const ASSET_TIMEOUT = 900;

let curtain = null;
let icon = null;
let word = null;
let title = null;
let active = [];
let started = false;
let appReady = false;
let readyWaiters = [];
let timerIds = [];

function wait(ms) {
  return new Promise((resolve) => {
    timerIds.push(window.setTimeout(resolve, ms));
  });
}

function nextFrame() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Only the boot lockup's own fonts and icon gate the intro; the rest of the
// app's fonts settle in the background while it plays.
async function bootAssetsReady() {
  const jobs = [];
  if (document.fonts && typeof document.fonts.load === 'function') {
    jobs.push(document.fonts.load('400 48px Fraunces').catch(() => {}));
    jobs.push(document.fonts.load('italic 400 48px Fraunces').catch(() => {}));
  }
  if (icon && typeof icon.decode === 'function') {
    jobs.push(icon.decode().catch(() => {}));
  }
  if (!jobs.length) return;
  await Promise.race([Promise.all(jobs), wait(ASSET_TIMEOUT)]);
}

// The landing slot is measured with every loaded web font in place, so the
// docked wordmark cannot drift when a late font swaps in.
async function fontsSettled() {
  if (!document.fonts || !document.fonts.ready) return;
  await Promise.race([document.fonts.ready.catch(() => {}), wait(ASSET_TIMEOUT)]);
}

function whenReady() {
  if (appReady) return Promise.resolve();
  return new Promise((resolve) => readyWaiters.push(resolve));
}

// The header title is a block, so its Range is the actual text box to dock onto.
function measureLanding() {
  if (!title || !word) return null;

  const titleRange = document.createRange();
  titleRange.selectNodeContents(title);
  const target = titleRange.getBoundingClientRect();
  if (!target.width || !target.height) return null;

  const wordRange = document.createRange();
  wordRange.selectNodeContents(word);
  const glyphs = wordRange.getBoundingClientRect();
  const box = word.getBoundingClientRect();
  if (!glyphs.width || !box.width) return null;

  // Scale the wordmark to the header's em size, measured from the live glyphs.
  const scale = target.width / glyphs.width;

  // Transforms pivot on the element centre, so map the glyph centre through
  // that pivot and solve for the translate that lands the glyphs on the header.
  const originX = box.left + box.width / 2;
  const originY = box.top + box.height / 2;
  const glyphX = glyphs.left + glyphs.width / 2;
  const glyphY = glyphs.top + glyphs.height / 2;
  const dx = target.left + target.width / 2 - originX - scale * (glyphX - originX);
  const dy = target.top + target.height / 2 - originY - scale * (glyphY - originY);

  return { dx, dy, scale };
}

function cleanup() {
  timerIds.forEach((id) => window.clearTimeout(id));
  timerIds = [];
  active.forEach((animation) => animation.cancel());
  active = [];
  if (curtain && curtain.parentNode) curtain.parentNode.removeChild(curtain);
  readyWaiters = [];
  curtain = null;
  icon = null;
  word = null;
  title = null;
}

function dismiss() {
  cleanup();
}

async function play() {
  if (!curtain || !icon || !word || !title) {
    dismiss();
    return;
  }

  await bootAssetsReady();

  const canAnimate =
    typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';

  if (prefersReducedMotion() || !canAnimate) {
    // No motion: hold the static lockup until the app is ready, then cut.
    icon.style.opacity = '1';
    word.style.opacity = '1';
    await Promise.race([whenReady(), wait(READY_TIMEOUT)]);
    dismiss();
    return;
  }

  // 1. Intro — icon springs in, wordmark rises out of its baseline.
  const intro = [
    icon.animate([
      { transform: 'scale(0.82)', opacity: 0, easing: EASE.out },
      { offset: 160 / INTRO.iconIn, transform: 'scale(0.88)', opacity: 1, easing: EASE.spring },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: INTRO.iconIn, fill: 'both' }),
    word.animate([
      { transform: 'translateY(14px)', opacity: 0, easing: EASE.out },
      { transform: 'translateY(0px)', opacity: 1 },
    ], { duration: INTRO.wordRise, delay: INTRO.wordDelay, fill: 'both' }),
  ];
  active.push(...intro);

  // The dock waits for both the app and the intro's settle beat.
  await Promise.all([wait(INTRO.settle), Promise.race([whenReady(), wait(READY_TIMEOUT)])]);

  // Freeze the intro's resting state as inline styles; the dock takes it from here.
  intro.forEach((animation) => animation.cancel());
  active = active.filter((animation) => !intro.includes(animation));
  icon.style.transform = 'none';
  icon.style.opacity = '1';
  word.style.transform = 'none';
  word.style.opacity = '1';

  // Layout can settle while the app wakes up, so measure the landing slot now,
  // with the final fonts in place, or the docked wordmark would not match.
  await fontsSettled();
  await nextFrame();

  const landing = measureLanding();
  const backdrop = curtain.querySelector('.boot-bg');
  if (!landing || !backdrop) {
    dismiss();
    return;
  }

  // 2. Dock — the wordmark glides into the header; Home dissolves in beneath
  //    it and the two identical wordmarks trade places without a flicker.
  //    The real header wordmark is never hidden: the curtain's own background
  //    still covers Home until the twin has landed, then dissolves away. The
  //    twin fades off the landed header wordmark at the end so there is only
  //    one wordmark left on screen and no alpha dip during the swap.
  const { dx, dy, scale } = landing;
  const landed = `translate(${dx}px, ${dy}px) scale(${scale})`;
  const glideEnd = DOCK.glide / DOCK.end;
  const handoffStart = DOCK.handoff / DOCK.end;

  const dock = [
    icon.animate([
      { transform: 'scale(1)', opacity: 1, easing: EASE.soft },
      { transform: 'scale(0.74)', opacity: 0 },
    ], { duration: DOCK.iconOut, fill: 'both' }),
    word.animate([
      { offset: 0, transform: 'translate(0px, 0px) scale(1)', opacity: 1, easing: EASE.glide },
      { offset: glideEnd, transform: landed, opacity: 1, easing: 'linear' },
      { offset: handoffStart, transform: landed, opacity: 1, easing: EASE.soft },
      { offset: 1, transform: landed, opacity: 0 },
    ], { duration: DOCK.end, fill: 'both' }),
    backdrop.animate([
      { opacity: 1, easing: EASE.soft },
      { opacity: 0 },
    ], { duration: DOCK.curtainFade, delay: DOCK.curtainDelay, fill: 'both' }),
  ];
  active.push(...dock);

  await wait(DOCK.end + 40);
  dismiss();
}

export function initBootSplash() {
  if (started) return;
  started = true;

  curtain = document.getElementById('bootCurtain');
  if (!curtain) return;

  icon = curtain.querySelector('.boot-icon');
  word = curtain.querySelector('.boot-word');
  title = document.querySelector('#homeScreen .app-title');

  const run = () => {
    play().catch(() => dismiss());
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
}

// Called once the first screen is rendered (or failed to render).
export function markAppReady() {
  appReady = true;
  const waiters = readyWaiters;
  readyWaiters = [];
  waiters.forEach((resolve) => resolve());
}

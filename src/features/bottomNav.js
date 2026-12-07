// Moving-bubble bottom navigation.
//
// One circular bubble and one notch live in the bar; both are driven from the
// same animated x position, so the indentation can never drift away from the
// bubble. The bubble carries the active icon, while the matching slot icon
// lifts out of the row and fades. All five destinations share this single
// indicator — nothing is faded between fixed circles.

const BUBBLE_SIZE = 48;
const BUBBLE_CENTER_Y = 6;
const NOTCH_RADIUS = 31;
const SPRING = { stiffness: 205, damping: 25.5, mass: 1 };

const state = {
  nav: null,
  bubble: null,
  notchCircle: null,
  buttons: [],
  bubbleIcons: [],
  active: null,
  x: 0,
  targetX: 0,
  velocity: 0,
  frame: 0,
  lastTime: 0,
};

function prefersReducedMotion() {
  return Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
}

function buttonCenter(button) {
  const navRect = state.nav.getBoundingClientRect();
  const rect = button.getBoundingClientRect();
  if (!rect.width) return state.x;
  return rect.left - navRect.left + rect.width / 2;
}

function render() {
  const half = BUBBLE_SIZE / 2;
  const speed = Math.abs(state.velocity);
  // The indicator lifts a touch and swells slightly at speed, then settles.
  const lift = Math.min(4, speed * 0.004);
  const scale = 1 + Math.min(0.03, speed * 0.00003);

  if (state.bubble) {
    state.bubble.style.transform =
      `translate3d(${(state.x - half).toFixed(2)}px, ` +
      `${(BUBBLE_CENTER_Y - half - lift).toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
  }
  if (state.notchCircle) {
    state.notchCircle.setAttribute('cx', state.x.toFixed(2));
  }
}

function stopSpring() {
  if (state.frame) {
    cancelAnimationFrame(state.frame);
    state.frame = 0;
  }
}

function springStep(time) {
  const dt = state.lastTime ? Math.min(0.032, Math.max(0.001, (time - state.lastTime) / 1000)) : 0.016;
  state.lastTime = time;

  const displacement = state.x - state.targetX;
  const acceleration =
    (-SPRING.stiffness * displacement - SPRING.damping * state.velocity) / SPRING.mass;

  state.velocity += acceleration * dt;
  state.x += state.velocity * dt;

  if (Math.abs(state.x - state.targetX) < 0.35 && Math.abs(state.velocity) < 8) {
    state.x = state.targetX;
    state.velocity = 0;
    render();
    state.frame = 0;
    state.lastTime = 0;
    return;
  }

  render();
  state.frame = requestAnimationFrame(springStep);
}

function startSpring() {
  stopSpring();
  state.lastTime = 0;
  state.frame = requestAnimationFrame(springStep);
}

function snapToTarget() {
  stopSpring();
  state.x = state.targetX;
  state.velocity = 0;
  render();
}

function syncButtonState(nextButton) {
  state.buttons.forEach((button) => {
    const isActive = button === nextButton;
    button.classList.toggle('is-active', isActive);
    // Keep the legacy class for any older selector or test that reads it.
    button.classList.toggle('active', isActive);
    if (isActive) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });

  const name = nextButton.dataset.nav;
  state.bubbleIcons.forEach((icon) => {
    icon.classList.toggle('is-active', icon.dataset.for === name);
  });
  state.nav.dataset.activeNav = name;
}

export function setBottomNavActive(name, options = {}) {
  if (!state.nav) return;

  const nextButton = state.buttons.find((button) => button.dataset.nav === name);
  if (!nextButton) return;

  const sameDestination = state.active === name;
  state.active = name;
  syncButtonState(nextButton);

  const target = buttonCenter(nextButton);
  state.targetX = target;

  if (sameDestination) {
    // Resize or a re-render: keep the bubble exactly where it belongs without
    // replaying the travel animation.
    if (Math.abs(state.x - target) > 0.5) {
      state.x = target;
      state.velocity = 0;
      render();
    }
    return;
  }

  if (options.animate === false || prefersReducedMotion()) {
    snapToTarget();
    return;
  }

  if (!state.x) {
    // First paint before any layout measurement: start at the destination.
    snapToTarget();
    return;
  }

  startSpring();
}

function handleResize() {
  if (!state.nav) return;
  if (state.active) {
    const button = state.buttons.find((item) => item.dataset.nav === state.active);
    if (button) {
      state.targetX = buttonCenter(button);
      state.x = state.targetX;
      state.velocity = 0;
      render();
    }
  }
}

export function initBottomNav() {
  const nav = document.querySelector('.bottom-nav');
  if (!nav) return;

  state.nav = nav;
  state.bubble = nav.querySelector('.nav-bubble');
  state.notchCircle = nav.querySelector('.nav-notch-circle');
  state.buttons = Array.from(nav.querySelectorAll('.bottom-nav-btn'));
  state.bubbleIcons = Array.from(nav.querySelectorAll('.nav-bubble-icon'));

  if (!state.buttons.length) return;

  if (state.notchCircle) state.notchCircle.setAttribute('r', String(NOTCH_RADIUS));

  const initial =
    nav.querySelector('.bottom-nav-btn.is-active') ||
    nav.querySelector('.bottom-nav-btn[data-nav="home"]') ||
    state.buttons[0];

  state.x = buttonCenter(initial);
  state.targetX = state.x;
  state.active = initial.dataset.nav;
  syncButtonState(initial);
  render();

  nav.classList.add('is-ready');

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => window.setTimeout(handleResize, 120));
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(handleResize);
    observer.observe(nav);
  }
}

// Stationary bottom navigation.
//
// Every icon keeps its slot. Selecting a destination only changes the active
// colour/opacity and aria-current; there is no bubble, pill, notch or other
// moving indicator. Page motion belongs entirely to the page pane.

const state = {
  nav: null,
  buttons: [],
  active: null,
};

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

  state.nav.dataset.activeNav = nextButton.dataset.nav;
}

export function setBottomNavActive(name) {
  if (!state.nav) return;

  const nextButton = state.buttons.find((button) => button.dataset.nav === name);
  if (!nextButton) return;

  state.active = name;
  syncButtonState(nextButton);
}

export function initBottomNav() {
  const nav = document.querySelector('.bottom-nav');
  if (!nav) return;

  state.nav = nav;
  state.buttons = Array.from(nav.querySelectorAll('.bottom-nav-btn'));
  if (!state.buttons.length) return;

  const initial =
    nav.querySelector('.bottom-nav-btn.is-active') ||
    nav.querySelector('.bottom-nav-btn[data-nav="home"]') ||
    state.buttons[0];

  state.active = initial.dataset.nav;
  syncButtonState(initial);
}

// Home's "Your decks" section shows the whole library. The decks a person
// generated, imported or built themselves are surfaced first (newest first) so
// a freshly generated deck never hides below the bundled library.

const OWN_DECK_FLAGS = ['generated', 'isCustom', 'isImported'];

export function isOwnDeck(deck) {
  return OWN_DECK_FLAGS.some((flag) => Boolean(deck && deck[flag]));
}

export function orderHomeDecks(decks = []) {
  const own = [];
  const bundled = [];

  for (const deck of decks) {
    if (!deck) continue;
    (isOwnDeck(deck) ? own : bundled).push(deck);
  }

  // Generated and saved decks are appended to the store, so the newest one is
  // last. Reverse the group to put it at the top of the section.
  own.reverse();

  return own.concat(bundled);
}

# Plan: In-app deck generator

Status: built end to end and verified. Phases 1-5 are done: pool, loader/sampler,
UI, nine themes, and the chrome polish. v1.13.0 passed the on-device checks on a
Samsung SM-A366B (Android 17): generate 50, play/flip, favorite, backup, restore,
counts, and the original four collections and 201 questions survived the upgrade.
v1.13.1, a content-only refresh to 2,583 questions, installed over v1.13.0 with
the same four collections, 201 questions, `en`, and `dark-cherry` intact. v1.13.2
is a grammar-only pass over the built-in deck and the pool sources; the generated
pool is now 2,584 questions. v1.13.3 finishes the English cleanup, polishes the
remaining awkward Taglish phrasing, and removes the "Why? / Bakit?" follow-up
from both card faces and the generator preview. The headless browser flow also
passes. v1.13.4 fixes the Tagalog linker after adjectives in the generated
frames, which also surfaced two more unique cards, so the pool is now 2,586.
v1.13.5 tightens the Faith & Life deck and the generated faith theme: leftover
English terms (`spiritual dryness`, `rule`) are now Tagalog, a few forced
superlatives and linkers are fixed, and a near-duplicate was removed. v1.13.6
is a full grammar pass over all five built-in decks and all nine themes. v1.13.7
fixes the frames that pass missed (the unidiomatic `Which … thing` cards, the
dream-home and skill wording, and a few leftover English nouns); the pool stays
at 2,586. v1.14.0 adds 1,000 hand-written bilingual questions across the nine
themes, so the pool is now 3,586. v1.14.1 adds a Credits section in Settings
with links to the developer GitHub profile and the source repository. v1.15.0
adds another 1,000 hand-written bilingual questions, bringing the pool to
4,586. v1.15.1 is a grammar pass over those new questions; the pool stays at
4,586. v1.15.2 is a second grammar pass on the same set, also at 4,586. The
third pass was prepared but folded into v1.15.4, which is the fourth pass,
also at 4,586. v1.15.5 is a fifth pass, also at 4,586. v1.15.6 is a sixth
pass, also at 4,586. v1.15.7 fixes the card text layout: the card back uses the
bundled Fraunces italic face, and a small fit check avoids a lone punctuation
mark on the last line when balanced wrapping is unavailable.

## Goal

Let a user describe a deck (theme, size, language, notes) and get a ready-to-play
collection inside AnoNga. No CSV file, no export/import round trip.

## Rules

1. **Questions stand alone.** Cards show only the question (and its translation
   on the back). The "Why?" / "Bakit?" follow-up was removed in v1.13.3.
2. **Questions have a theme.** Every card carries a `tag` inside its theme, and
   every theme has its own tag set (see the table below). A deck can be
   generated from one tag or from the whole theme.
3. **No duplicate deck.** Two decks may never hold the same card set. Saving a
   generated deck compares a signature (sorted normalized EN + TL pairs,
   hashed) against every existing deck and refuses a collision. Deck names must
   also be unique.
4. **Duplicate question across decks is allowed.** A question is blocked only
   inside one deck, using the same normalized EN + TL rule as CSV append.
5. **Nothing is saved until Save Deck.** Cancel and Back discard.

## User flow

1. Collections → **Generate deck**.
2. Form: theme, optional focus tag, question count (20 / 50 / 100 / 200),
   language (Both / English / Taglish), category (Solo / Together / Friends).
3. **Generate** → preview with the question list, each item removable.
4. **Save deck** → written to `anonga_custom_decks`, appears in Decks and
   Collections immediately, auto-backup runs as usual.

## Data model

Card inside the pool:

```json
{ "en": "What is the most annoying trait a person can have?", "tl": "Ano ang pinaka-nakakainis na trait na pwedeng meron ang isang tao?", "tag": "trait" }
```

Deck written to storage keeps the existing shape, plus the tag:

```json
{
  "id": "custom_<timestamp>",
  "name": "Pinaka-ayaw · Traits",
  "description": "Generated from Pinaka-ayaw · Traits",
  "collection": "together",
  "count": 50,
  "questions": [{ "id": "custom_..._q0", "en": "...", "tl": "...", "tag": "trait" }],
  "color": "#7b2d3f",
  "theme": "warm",
  "isCustom": true,
  "generated": true
}
```

English-only mirrors `en` into `tl`; Taglish-only mirrors `tl` into `en`.

## Files

```
src/data/pool/themes.json              theme registry
src/data/pool/seeds/<theme>.json       hand-written originals, tagged
src/data/pool/templates/<theme>.json   slot pools + sentence frames
src/data/pool/<theme>.json             generated, loaded lazily by the app
scripts/build-pool.mjs                 builder
src/features/questionPool.js           lazy loader, sampler, recent history,
                                       duplicate keys, deck signature
src/features/deckGenerator.js          modal form, preview, save
```

- `npm run build:pool` rebuilds every theme.
- Deterministic seed, so a rebuild gives the same pool.
- Dedupes exact normalized EN + TL pairs inside a theme.
- Compact output, one file per theme, loaded on first use only.
- The main bundle stays at ~152 KB; pools ship as separate chunks, largest 182 KB
  gzipped to 30 KB.

Current output (4,586 cards):

| Theme | Cards | Tags |
| --- | --- | --- |
| Deep talk | 1,222 | self, love, growth, family, past, future, fear, loss, gratitude, values |
| Pinaka-ayaw | 330 | trait, feeling, situation, behavior |
| Getting to know | 1,034 | self, story, taste, values, dreams, quirks |
| Relationship | 311 | love, trust, communication, conflict, future, intimacy, boundaries, fun |
| Friends | 315 | friendship, loyalty, history, distance, support, honesty, fun, growth |
| Faith & life | 329 | faith, purpose, gratitude, doubt, hope, meaning, practice, values |
| Fun & games | 317 | playful, games, challenge, silly, imagination, competition, nostalgia |
| Family & home | 417 | family, home, parents, siblings, childhood, tradition, care, conflict, values |
| Work & money | 311 | work, ambition, money, success, failure, balance, growth, dream |

Every theme covers a 50-card deck with no repeats. Each new template frame
multiplies against the existing slot pools.

## Sampling

- Seeded partial shuffle over the theme's card indices, take N.
- Drop exact duplicates against the deck being built.
- Prefer cards not in the theme's recent-history list (last 400 keys), so
  regenerating gives fresh cards instead of the same draw.
- Top up from recent cards when the fresh pool runs out, so a small theme still
  fills the requested size.
- Back clears the current draw; Regenerate excludes the current preview cards.
- Deck signature check runs after sampling, before save.

## Duplicate rules

- Normalize: trim, collapse spaces, lowercase, strip punctuation, treat
  hyphens/slashes as spaces.
- Block an exact normalized EN + TL pair inside the deck being built.
- Skip a pair already in the target deck (same rule as CSV append).
- Same question may exist in a different deck.
- Deck signature = sorted normalized `en|tl` keys hashed to 8 hex chars.

## UI

- `generateDeckModal`: form and preview in one bottom sheet, same modal styling
  as the rest of the app.
- Form controls are real radio groups (`role="radiogroup"` + `aria-checked`).
- Preview lists every card with its translation and a small remove control
  (44 px touch target).
- Sticky action bar with a fade so content scrolls under it instead of being
  sliced; Save stays reachable at 200 cards.
- The play card shows the question on the front and the translation/reflection on
  the back; the old "Why?" line was removed in v1.13.3.
- Loading, empty and error states use in-app toasts, never native dialogs.
- Buttons keep the v1.10.1 rule: wrap-safe, 12 px gaps, never touch the edge.

## Edge cases

- 200 cards on a low-end phone: the preview list scrolls inside the modal.
- User edits a question into an exact duplicate: not possible in the current
  read-only preview; removing is the only edit.
- App closed mid-generation: nothing persisted.
- Custom notes: not in v1; theme + tag + category cover the request.
- Backup size: 200 bilingual cards is small (~60 KB).

## Phases

| Phase | Work | State |
| --- | --- | --- |
| 1 | Pool pipeline, themes, seeds, templates, builder, tests | done for 3 themes |
| 2 | Loader + sampler + recent history + deck signature | done |
| 3 | Generator modal + preview + save + play-card rendering | done |
| 4 | Remaining themes, more templates | done for 9 themes (4,586 cards) |
| 5 | Unslop polish pass on existing chrome (labels, gradients, duplicate language control) | done |

## Testing

- `tests/pool.test.js`: card shape, count, duplicates, unfilled slots, tags.
- `tests/questionPool.test.js`: loader cache, sampling, tag filter, exclusions,
  determinism, top-up, signatures, recent history.
- `tests/deckGenerator.test.js`: language mapping, names, deck shape.
- `tests/deckGeneratorFlow.test.js`: real `index.html` markup, open → generate →
  remove → save, language mirroring, name collision guard.
- Headless Chrome (390×844): form fits without scrolling, no horizontal
  overflow, action bar visible, 50-card preview, light and dark.
- Device: 50-card generate, play/flip, favorite, backup share sheet, restore
  from file picker, and count check passed on a Samsung SM-A366B (Android 17);
  4 collections / 201 questions, `en`, and `dark-cherry` survived the upgrade.
  v1.13.1 passed the install-over smoke check on the same phone: launched
  clean, no crash, autosave still held the same 4 / 201 / `en` / `dark-cherry`.
  v1.13.2 is a content-only grammar pass; the full test suite and web build pass.
  v1.13.3 installed over v1.13.2 on the same phone (SM-A366B, serial
  RFCY30E0LRT): launched clean, no crash, the collection carousel still showed
  all 4 decks / 201 questions, `en` was active, deck theme `dark-cherry` was
  intact, and both card faces showed the question and translation with no
  "Why?" line.
  v1.13.4 installed over v1.13.3 on the same phone: `versionCode 19` / `1.13.4`,
  no crash, autosave still held 4 decks / 201 questions, `en`, and the
  `dark-cherry` deck theme. Card front and back still showed only the question
  and translation.
  v1.14.0 installed over v1.13.7 on the same phone: `versionCode 23` / `1.14.0`,
  no crash, autosave still held 4 decks / 201 questions, `en`, and the
  `dark-cherry` deck theme.
  The pool draw was checked on the same build: a throwaway Everything / 50 /
  Both / Solo deck generated, flipped, and drew new questions with no
  `Why?` line; deleting it returned autosave to 4 decks / 201 questions.
  v1.14.1 installed over v1.14.0 on the same phone: `versionCode 24` / `1.14.1`,
  no crash, autosave still 4 decks / 201 questions, and the Settings credits
  links opened the GitHub app to the profile and the repository.
  v1.15.0 was built and release-signed (`versionCode 25` / `1.15.0`, certificate
  SHA-256 `a7f42a28…be6df`) and published; on-device install-over was pending
  because the phone was not connected at release time. v1.15.1 applies the
  grammar pass and was built, signed (`versionCode 26` / `1.15.1`), and
  published the same way. v1.15.2 applies the second grammar pass and was
  built, signed (`versionCode 27` / `1.15.2`), and published the same way.
  v1.15.3 was prepared locally but not published on its own; its fixes went
  into v1.15.4. v1.15.4 applies the fourth grammar pass and was built, signed
  (`versionCode 29` / `1.15.4`), and published the same way. v1.15.5 applies
  the fifth grammar pass and was built, signed (`versionCode 30` / `1.15.5`),
  and published the same way. v1.15.6 applies the sixth grammar pass and was
  built, signed (`versionCode 31` / `1.15.6`), and published the same way.
  v1.15.7 fixes the card text layout and was built, signed (`versionCode 32` /
  `1.15.7`), and published the same way. It installed over v1.15.6 on the same
  phone (SM-A366B, serial RFCY30E0LRT): launched clean, no crash, autosave still
  held 5 decks / 251 questions (the user's 50-question `Pinaka-ayaw` deck was
  kept), `en`, and the `dark-cherry` and `ocean` deck themes. The reported long
  Tagalog card back now wraps in four balanced lines and keeps `pagsisinungaling?`
  whole instead of leaving a lone `?`.
  v1.16.0 is the editorial redesign (`versionCode 33` / `1.16.0`): paper
  masthead and serif hero, ruled search field, quiet filter chips, theme-colour
  deck plates with a printed hierarchy, a personal-library Collections screen,
  grouped Settings and generator sheets, a thin play progress rule and a warm
  charcoal dark appearance. No data model or storage change, so decks,
  favourites, CSV import, backup and restore behave exactly as before. It was
  built, release-signed with the same certificate, and published as
  `AnoNga-1.16.0.apk` (4,006,640 bytes, SHA-256
  `f706de0be31dc930adfe83013326d4951360a7729abe9406b7ee545e207a982c`, matching
  the digest GitHub reports for the uploaded asset). On-device install-over was
  pending because no phone was connected at release time.
  v1.16.1 is a one-line fix found during that on-device pass (`versionCode 34` /
  `1.16.1`): removing a favourite inside the Favorites sheet now refreshes the
  Collections plate count immediately (`refreshCollectionCounts()`), instead of
  leaving the old number until the next tab switch. Device check on the same
  phone (SM-A366B, serial RFCY30E0LRT): installed over v1.16.0, launched clean,
  autosave still held 5 decks / 251 questions, `tl`, the `dark-cherry` and
  `ocean` deck themes, and 0 favourites; deck open, flip, draw, favourite,
  Collections, theme sheet and EN/TL toggle all behaved.
  v1.17.0 turns the library into a folder shelf (`versionCode 35` / `1.17.0`).
  Home is a dashboard with a featured question, the saved/handmade plates and a
  folder preview; My Decks is a two-column folder grid with tab proportions
  that vary by position, a folio number, question count and an overflow control
  that opens the existing details/edit/delete/CSV actions. A floating charcoal
  navigation carries Home, My Decks, Add, Saved and Settings, and the Add
  shortcut in the masthead opens the same chooser as the centre button. The
  chooser starts every new collection with `creationChoiceStep` (blank folder or
  CSV), and a blank folder opens its details so questions can be added at once.
  Search, filters, favourites, custom collections, themes, backup/restore and
  the play screen are untouched; `tests/homeShell.test.js` now pins the five
  destinations and the chooser order. The colour step's folder miniature clamps
  long names and descriptions to two lines, and long unbroken names wrap inside
  sheets, the confirm dialog and the toast. Final artifact
  `AnoNga-1.17.0.apk` (4,011,125 bytes, SHA-256
  `49cdf0c93d4d13f0ed6cd608cf36ad73c9774010bd5713f3ee394a66193cea0a`) was
  installed over v1.16.1 on the same phone (SM-A366B, serial RFCY30E0LRT):
  launched clean, autosave still held 5 decks / 251 questions, `tl`, the
  `dark-cherry` and `ocean` deck themes and 0 favourites; Home, My Decks,
  Saved, Settings, Add, blank-folder creation (then deleted through its
  details), folder open, flip, favourite, favourite removal with the plate
  count refresh, the EN/TL question toggle and the hardware Back button all
  behaved.
  v1.17.1 fixes a regression the folder redesign introduced: the bundled
  generator lost its place on the Add sheet and was only reachable at the bottom
  of Collections. `startGeneratorBtn` now sits in `creationChoiceStep` between
  blank and CSV, closes the wizard and opens `generateDeckModal` through
  `openDeckGenerator()`; `tests/homeShell.test.js` pins the three-choice order and
  the generator sheet ids. Blank, imported and generated collections also call
  `renderHomeScreen()` so the Home preview and counts update immediately. The
  pool itself is untouched: the same themed chunks, `npm run build:pool`, and
  `tests/pool.test.js` / `tests/questionPool.test.js` still pin every card's
  English, Taglish and tag (4,586 questions, no data or storage change).
- Never clear storage during tests; use a throwaway deck.

## Open decisions

1. ~~"Why?" on every card app-wide, or only generated decks?~~ Removed in
   v1.13.3.
2. ~~Generated decks in the normal list, or a "Generated" filter?~~ Normal list;
   `generated: true` is kept for a future filter.
3. ~~English-only: mirror to Taglish or hide the flip?~~ Mirror, so the flip
   always shows something.
4. ~~Remaining polish: one language control instead of header + settings, sentence
   case for section labels, flat chrome instead of hue gradients.~~ Done in
   v1.12.0.

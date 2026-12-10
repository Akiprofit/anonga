# AnoNga promo — voiceover sheet

One narrator for lines 1–9, except `line5tl`, which is the Tagalog side of the
card: a second, native Filipino voice reads it. That contrast is the point of
the shot, so keep the two voices different people.

- **Runtime:** 57.6 s, 1080×1920, 30 fps.
- **Music:** already written (`public/audio/music.wav`). Do not add music to the takes.
- **Deliver:** dry, close, no reverb, peak around −3 dBFS, trimmed top and tail.
- **Format:** 48 kHz mono WAV preferred; MP3 at 128 kbps or better is fine.

## Where the files go

```
C:\AnoNga\video\public\audio\vo\
├─ line1.mp3
├─ line2.mp3
├─ line3.mp3
├─ line4.mp3
├─ line5.mp3
├─ line5tl.mp3
├─ line7.mp3
├─ line8.mp3
└─ line9.mp3
```

Name them exactly like that (`.wav` also works — the retime script picks up
either). All nine takes are in place. The cut also renders fine while a take is
missing: that line is simply left out, so you can swap a single line and
re-render to hear it in context.

To rebuild the film from the takes:

```powershell
python scripts\retime_vo.py   # trims + levels takes into public/audio/vo/mastered/,
                              # refits the cues, writes voFiles.ts and voMix.ts
npx remotion render src/index.ts AnoNgaPromo out/AnoNga-promo.mp4
```

The originals in this folder are never modified — the mastered copies live in
`mastered/` and are git-ignored, so this step is always safe to re-run.

## The script

**line1 — the hook** *(lands 0.6 s in, over a dark card. Under 4.5 s.)*
> Some questions are hard to ask out loud.

**line2 — the brand** *(as the icon lands. Under 5 s.)*
> So we made AnoNga. A deck for every conversation.

**line3 — the collection** *(over the deck list. Under 9 s.)*
> Three hundred and two questions, in English and Taglish. For quiet nights, couples, and friends.

**line4 — generate** *(over the builder screen. Under 8.5 s.)*
> Or make your own. Pick a theme, a focus, and a size. Even Would You Rather.

**line5 — the flip** *(short, dry, a beat before the card turns. Under 2 s.)*
> Flip to Taglish.

**line5tl — the card, Tagalog voice** *(as the card lands on its back. Under 6 s.)*
> Mas gusto mo bang magmaneho ng jeep nang isang araw, o ng tricycle nang isang linggo?

**line7 — review** *(over the preview screen. Under 5 s.)*
> Preview. Regenerate. Save the ones you love.

**line8 — privacy** *(over the three privacy lines. Under 6.5 s.)*
> No account. No ads. No tracking. All on your phone.

**line9 — close** *(on the end card. Under 5 s.)*
> AnoNga. Free on Android. Download it today.

## Direction

- Warm and unhurried, like telling a friend about something you made. Not a
  commercial announcer, not a movie trailer.
- Speak a touch slower than normal and let the full stops breathe. The cut
  already has pauses; do not add your own drama.
- "AnoNga" is said the Filipino way: *ah-no-NGA* — the question word, rising
  slightly at the end, as if you just asked it.
- Keep the last word of every line clean; do not let it fall off.
- `line5tl` should sound like the card speaking, not the narrator reading
  Tagalog. Natural, conversational, no newsreader tone.
- No breaths or mouth clicks at the start of a take — trim before saving.

## Timing map (current cut)

| line | scene | starts at | must end by |
|------|-------|-----------|-------------|
| line1 | hook | 0.57 s | 5.5 s |
| line2 | brand | 5.47 s | 11.1 s |
| line3 | decks | 11.07 s | 20.9 s |
| line4 | generate | 20.9 s | 29.8 s |
| line5 | play | 30.17 s | 32.7 s |
| line5tl | play | 32.67 s | 39.4 s |
| line7 | review | 39.77 s | 45.2 s |
| line8 | privacy | 45.67 s | 52.4 s |
| line9 | end | 52.4 s | 57.6 s |

If a take runs long, `retime_vo.py` nudges the cue forward inside the scene and
prints a warning when it eats into the next scene. Nothing is stretched.

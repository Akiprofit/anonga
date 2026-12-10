# AnoNga promo film

A 57.6 s vertical film (1080×1920, 30 fps) cut to an original 100 BPM score.
Source for the promo video linked from the main README.

```powershell
npm install
npm run dev          # Remotion Studio preview
npx remotion render src/index.ts AnoNgaPromo out/AnoNga-promo.mp4
```

## Structure

```
src/
├─ index.ts            registerRoot
├─ Root.tsx            composition: 1080×1920, 1728 frames, 30 fps
├─ Promo.tsx           scene stack, music bed with voice ducking, SFX cues
├─ timeline.ts         scene boundaries + voiceover cue frames
├─ voFiles.ts          generated: which audio file each line uses
├─ voMix.ts            generated: take length + gain per line
├─ components/         fonts, grain, scene shell, type, phone mockup
└─ scenes/             Hook, Brand, Decks, Generate, Play, Review, Privacy, End
public/
├─ shots/              light-mode app screenshots used in the phone mockup
├─ audio/music.wav     57.6 s original score, synthesized
├─ audio/sfx/          tap, flip, pop, chime, whoosh
├─ audio/vo/           voice takes (see VOICEOVER.md)
└─ fonts/              Fraunces + Manrope subsets
scripts/
├─ make_music.py       renders the score
├─ make_sfx.py         renders the sound effects
├─ make_wordmark_font.py  builds the wordmark cut of Fraunces (joined `g`)
└─ retime_vo.py        masters the takes, refits the cues, writes the manifests
```

## Voice

The spoken script, direction and file naming live in [VOICEOVER.md](VOICEOVER.md).
Drop takes into `public/audio/vo/`, then:

```powershell
python scripts/retime_vo.py
npx remotion render src/index.ts AnoNgaPromo out/AnoNga-promo.mp4
```

`retime_vo.py` trims and levels each take into `public/audio/vo/mastered/`
(git-ignored), keeps every cue inside its scene, and never time-stretches audio.

## Music

`public/audio/music.wav` is synthesized by `scripts/make_music.py` — no sampled
or licensed material. It is fixed at 57.6 s to match the cut; if the edit
changes length, regenerate the score rather than stretching it.

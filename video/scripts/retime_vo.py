"""Master the voice takes in public/audio/vo and re-time the promo cues.

Drop your recordings in video/public/audio/vo using the ids from VOICEOVER.md
(line1.mp3, line2.mp3, ...). Then run:

    python scripts/retime_vo.py

The script:
  * reads every take (mp3 or wav),
  * trims the dead air front and back,
  * evens out the level so every line sits at the same loudness,
  * writes clean 16-bit mono WAVs to public/audio/vo/mastered/ — the originals
    are never touched,
  * fits each cue to its scene, pushing a line later only when the previous
    line would still be talking,
  * writes src/voFiles.ts and src/voMix.ts, and rewrites the VO block in
    src/timeline.ts between the VO-CUES markers.

Nothing is stretched or time-scaled: if a take is too long you get a warning
and can re-record shorter, or accept the small overlap.
"""

from __future__ import annotations

import math
import re
import wave
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parents[1]
VO_DIR = ROOT / "public" / "audio" / "vo"
MASTER_DIR = VO_DIR / "mastered"
TIMELINE = ROOT / "src" / "timeline.ts"
FILES_TS = ROOT / "src" / "voFiles.ts"
MIX_TS = ROOT / "src" / "voMix.ts"

FPS = 30
MASTER_RATE = 44100

# Mastering targets: speech sits near -18 dBFS RMS, peaks just under 0 dBFS.
TARGET_RMS = 0.125
PEAK_CEILING = 0.84
LEAD_KEEP = 0.02  # seconds of lead-in left in front of the first syllable
TAIL_KEEP = 0.12  # seconds of room after the last syllable
GATE = 0.02  # fraction of the loudest 20 ms window that still counts as speech

# scene name -> (start frame, end frame)
SCENES = {
    "hook": (0, 150),
    "brand": (150, 321),
    "decks": (321, 618),
    "generate": (618, 894),
    "play": (894, 1182),
    "review": (1182, 1356),
    "privacy": (1356, 1572),
    "end": (1572, 1728),
}


@dataclass
class Line:
    id: str
    scene: str
    offset: int  # frames after the scene starts
    text: str
    min_gap: int = 4  # frames of breathing room before this line


LINES = [
    Line("line1", "hook", 17, "Some questions are hard to ask out loud."),
    Line("line2", "brand", 14, "So we made AnoNga. A deck for every conversation."),
    Line(
        "line3",
        "decks",
        11,
        "Three hundred and two questions, in English and Taglish. "
        "For quiet nights, couples, and friends.",
    ),
    Line(
        "line4",
        "generate",
        9,
        "Or make your own. Pick a theme, a focus, and a size. Even Would You Rather.",
    ),
    Line("line5", "play", 11, "Flip to Taglish."),
    Line(
        "line5tl",
        "play",
        86,
        "Mas gusto mo bang magmaneho ng jeep nang isang araw, "
        "o ng tricycle nang isang linggo?",
        min_gap=8,
    ),
    Line("line7", "review", 11, "Preview. Regenerate. Save the ones you love."),
    Line("line8", "privacy", 14, "No account. No ads. No tracking. All on your phone."),
    Line("line9", "end", 0, "AnoNga. Free on Android. Download it today."),
]

LINE_IDS = {line.id for line in LINES}


def find_take(line_id: str) -> Path | None:
    for ext in (".mp3", ".wav"):
        candidate = VO_DIR / f"{line_id}{ext}"
        if candidate.exists():
            return candidate
    return None


def duration_seconds(path: Path) -> float:
    if path.suffix.lower() == ".wav":
        with wave.open(str(path), "rb") as wav:
            return wav.getnframes() / float(wav.getframerate())
    return float(MP3(path).info.length)


def load_mono(path: Path) -> np.ndarray | None:
    """Decode to mono float32 at MASTER_RATE, or None when no decoder exists."""
    try:
        import miniaudio
    except ImportError:
        return None

    decoded = miniaudio.decode_file(
        str(path),
        output_format=miniaudio.SampleFormat.SIGNED16,
        nchannels=1,
        sample_rate=MASTER_RATE,
    )
    return np.frombuffer(decoded.samples, dtype=np.int16).astype(np.float32) / 32768.0


def speech_bounds(samples: np.ndarray) -> tuple[float, float, float, float] | None:
    """Return (start, end, rms, peak) of the spoken part, in seconds / linear."""
    win = int(MASTER_RATE * 0.02)
    windows = len(samples) // win
    if windows < 2:
        return None

    rms = np.array(
        [float(np.sqrt(np.mean(samples[i * win : (i + 1) * win] ** 2))) for i in range(windows)]
    )
    gate = max(0.003, float(rms.max()) * GATE)
    loud = np.where(rms > gate)[0]
    if loud.size == 0:
        return None

    first, last = int(loud[0]), int(loud[-1])
    start = first * win / MASTER_RATE
    end = min((last + 1) * win / MASTER_RATE, len(samples) / MASTER_RATE)
    speech = samples[first * win : (last + 1) * win]
    return start, end, float(np.sqrt(np.mean(speech**2))), float(np.abs(speech).max())


def write_wav(path: Path, samples: np.ndarray) -> None:
    # Stereo out: a mono file gets panned down ~3 dB by the mixer, which would
    # quietly cost us headroom on every line.
    pcm = np.clip(samples, -1.0, 1.0)
    pcm = (pcm * 32767.0).astype(np.int16)
    stereo = np.repeat(pcm, 2)
    with wave.open(str(path), "wb") as out:
        out.setnchannels(2)
        out.setsampwidth(2)
        out.setframerate(MASTER_RATE)
        out.writeframes(stereo.tobytes())


def master(line_id: str, take: Path) -> tuple[float, float, float] | None:
    """Trim and level one take. Returns (seconds, gain, peak) or None."""
    samples = load_mono(take)
    if samples is None:
        return None

    bounds = speech_bounds(samples)
    if bounds is None:
        write_wav(MASTER_DIR / f"{line_id}.wav", samples)
        return len(samples) / MASTER_RATE, 1.0, float(np.abs(samples).max())

    start, end, rms, peak = bounds
    first = max(0, int((start - LEAD_KEEP) * MASTER_RATE))
    last = min(len(samples), int((end + TAIL_KEEP) * MASTER_RATE))
    clip = samples[first:last]

    gain = TARGET_RMS / rms if rms > 0 else 1.0
    if peak > 0:
        gain = min(gain, PEAK_CEILING / peak)
    clip = clip * gain

    write_wav(MASTER_DIR / f"{line_id}.wav", clip)
    return len(clip) / MASTER_RATE, gain, float(np.abs(clip).max())


def main() -> None:
    MASTER_DIR.mkdir(parents=True, exist_ok=True)
    for stale in MASTER_DIR.glob("*.wav"):
        if stale.stem not in LINE_IDS:
            stale.unlink()

    rows = []
    missing = []
    cues: dict[str, int] = {}
    ends: dict[str, int] = {}
    mix: dict[str, dict[str, float]] = {}

    for line in LINES:
        scene_start, scene_end = SCENES[line.scene]
        take = find_take(line.id)
        mastered = master(line.id, take) if take else None

        if mastered is None:
            missing.append(line.id)
            cues[line.id] = scene_start + line.offset
            ends[line.id] = cues[line.id]
            rows.append((line.id, line.scene, "-", cues[line.id], "MISSING"))
            continue

        seconds, gain, peak = mastered
        frames = max(1, math.ceil(seconds * FPS))
        cue = scene_start + line.offset

        previous = [l.id for l in LINES if l.id in ends and l.id != line.id]
        if previous:
            prev_id = previous[-1]
            prev_scene = next(l.scene for l in LINES if l.id == prev_id)
            if prev_scene == line.scene:
                cue = max(cue, ends[prev_id] + line.min_gap)

        end = cue + frames
        overrun = ""
        if end > scene_end:
            overrun = f"overruns {line.scene} by {(end - scene_end) / FPS:.2f}s"
        cues[line.id] = cue
        ends[line.id] = end
        mix[line.id] = {"startFrom": 0, "endAt": frames, "volume": 1}
        rows.append(
            (line.id, line.scene, f"{seconds:.2f}s", cue, overrun or f"gain {gain:.2f} peak {peak:.2f}")
        )

    width = max(len(r[0]) for r in rows)
    print(f"{'line'.ljust(width)}  {'scene':9s} {'dur':>6s} {'cue':>5s}  fit")
    for line_id, scene, dur, cue, fit in rows:
        print(f"{line_id.ljust(width)}  {scene:9s} {dur:>6s} {cue:>5d}  {fit}")

    if missing:
        print("\nMissing takes, those lines stay silent: " + ", ".join(missing))

    block = "export const VO = {\n" + "".join(
        f"  {line.id}: {cues[line.id]},\n" for line in LINES
    ) + "} as const;\n"
    source = TIMELINE.read_text(encoding="utf-8")
    updated = re.sub(
        r"(// VO-CUES-START\n)[\s\S]*?(// VO-CUES-END)",
        lambda m: m.group(1) + block + m.group(2),
        source,
    )
    TIMELINE.write_text(updated, encoding="utf-8")

    entries = [
        f'  {line.id}: "mastered/{line.id}.wav",' if line.id in mix else f'  {line.id}: "{line.id}.mp3",'
        for line in LINES
    ]
    FILES_TS.write_text(
        "export const VO_FILES: Record<string, string> = {\n" + "\n".join(entries) + "\n};\n",
        encoding="utf-8",
    )

    mix_lines = [
        "// Generated by scripts/retime_vo.py — do not edit by hand.",
        "// endAt is the length of the mastered take in frames; the bed ducks to it.",
        "export const VO_MIX: Record<string, { startFrom: number; endAt: number; volume: number }> = {",
    ]
    for line in LINES:
        entry = mix.get(line.id)
        if entry is None:
            continue
        mix_lines.append(
            f'  {line.id}: {{ startFrom: 0, endAt: {entry["endAt"]:.0f}, volume: 1 }},'
        )
    mix_lines.append("};")
    MIX_TS.write_text("\n".join(mix_lines) + "\n", encoding="utf-8")

    print(f"\nWrote {TIMELINE.name}, {FILES_TS.name}, {MIX_TS.name} and {MASTER_DIR.name}/.")


if __name__ == "__main__":
    main()

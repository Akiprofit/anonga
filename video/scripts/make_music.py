"""Original score for the AnoNga promo film.

Warm felt-piano arpeggios, a soft pad, a quiet bass and a brushed shaker,
in D major at 100 BPM. 24 bars = 57.6 seconds, written to match the edit.

Everything is synthesised here, so the track is original and license-free.
"""

import math
import wave
import numpy as np

SR = 48_000
BPM = 100.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
BARS = 24
DUR = BAR * BARS  # 57.6 s
N = int(round(SR * DUR))

rng = np.random.default_rng(20261210)

L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def add(sig, start_s, pan=0.0, gain=1.0):
    i0 = int(round(start_s * SR))
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    l = math.sqrt((1 - pan) / 2)
    r = math.sqrt((1 + pan) / 2)
    L[i0:i0 + n] += sig[:n] * gain * l
    R[i0:i0 + n] += sig[:n] * gain * r


def env(n, attack, decay, release=None):
    a = max(1, int(attack * SR))
    d = max(1, int(decay * SR))
    e = np.ones(n)
    e[:min(a, n)] = np.linspace(0, 1, min(a, n))
    if d < n:
        e[d:] = np.exp(-np.arange(n - d) / (SR * 0.35))
    if release:
        r = max(1, int(release * SR))
        tail = np.linspace(1, 0, min(r, n))
        e[-len(tail):] *= tail
    return e


def pad(freqs, start, length, gain, cutoff_start=1400, cutoff_end=2600):
    """Three detuned sines per note, slow swell, gentle one-pole lowpass."""
    n = int(length * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for idx, f in enumerate(freqs):
        voice = np.zeros(n)
        for cents in (-7, 0, 7):
            ff = f * 2 ** (cents / 1200)
            voice += np.sin(2 * np.pi * ff * t + rng.uniform(0, 2 * np.pi))
        # slow chorus
        voice *= 1.0 + 0.08 * np.sin(2 * np.pi * 0.13 * t + idx)
        out += voice / len(freqs)
    # one-pole lowpass with a slowly opening cutoff
    a = np.exp(-2 * np.pi * np.linspace(cutoff_start, cutoff_end, n) / SR)
    lp = np.zeros(n)
    y = 0.0
    for i in range(n):
        y = (1 - a[i]) * out[i] + a[i] * y
        lp[i] = y
    # very slow attack and release
    sw = np.ones(n)
    atk = int(1.4 * SR)
    rel = int(1.9 * SR)
    sw[:min(atk, n)] = np.linspace(0, 1, min(atk, n)) ** 1.5
    if rel < n:
        sw[-rel:] *= np.linspace(1, 0, rel) ** 1.2
    add(lp * sw, start, pan=0.0, gain=gain)


def piano(freq, start, gain, pan=0.0, length=2.6):
    n = int(length * SR)
    t = np.arange(n) / SR
    tone = (
        np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.9)
        + 0.46 * np.sin(2 * np.pi * 2.0 * freq * t + 0.3) * np.exp(-t / 0.5)
        + 0.22 * np.sin(2 * np.pi * 3.01 * freq * t + 0.9) * np.exp(-t / 0.28)
        + 0.10 * np.sin(2 * np.pi * 4.98 * freq * t) * np.exp(-t / 0.18)
    )
    # tiny attack so it reads as a felt hammer, not a sine beep
    a = int(0.006 * SR)
    tone[:a] *= np.linspace(0, 1, a)
    # slight detuned partner for body
    tone += 0.25 * np.sin(2 * np.pi * freq * 1.0015 * t) * np.exp(-t / 1.1)
    add(tone, start, pan=pan, gain=gain)


def bass(freq, start, length, gain):
    n = int(length * SR)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * freq * t) + 0.18 * np.sin(2 * np.pi * 2 * freq * t)
    e = np.ones(n)
    a = int(0.02 * SR)
    e[:a] = np.linspace(0, 1, a)
    rel = int(0.25 * SR)
    e[-rel:] *= np.linspace(1, 0, rel)
    add(tone * e, start, gain=gain)


def shaker(start, gain, pan=0.25):
    n = int(0.09 * SR)
    noise = rng.normal(0, 1, n)
    # high-pass: difference, then a second difference for air
    hp = np.diff(noise, prepend=0)
    hp = np.diff(hp, prepend=0)
    e = np.exp(-np.arange(n) / (SR * 0.022))
    add(hp * e, start, pan=pan, gain=gain)


def kick(start, gain):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 105 * np.exp(-t / 0.06) + 44
    phase = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(phase) * np.exp(-t / 0.16)
    click = rng.normal(0, 1, n) * np.exp(-t / 0.008) * 0.25
    add(tone + click, start, gain=gain)


def bell(freq, start, gain=0.05, pan=0.0, length=2.2):
    n = int(length * SR)
    t = np.arange(n) / SR
    tone = np.zeros(n)
    for mult, amp, decay in ((1, 1.0, 1.1), (2.76, 0.4, 0.6), (5.4, 0.18, 0.35)):
        tone += amp * np.sin(2 * np.pi * freq * mult * t) * np.exp(-t / decay)
    a = int(0.004 * SR)
    tone[:a] *= np.linspace(0, 1, a)
    add(tone, start, pan=pan, gain=gain)


# --- arrangement -----------------------------------------------------------

CHORDS = [
    # (pad voicing MIDI, piano arpeggio MIDI, bass MIDI)
    ([50, 54, 57, 61, 64], [62, 66, 69, 73, 76, 73, 69, 66], 38),  # Dmaj9
    ([47, 50, 54, 57, 62], [59, 62, 66, 69, 74, 69, 66, 62], 35),  # Bm7
    ([43, 47, 50, 54, 57], [55, 59, 62, 66, 69, 66, 62, 59], 43),  # Gmaj7
    ([45, 50, 52, 55, 57], [57, 62, 64, 67, 69, 67, 64, 62], 33),  # A7sus4
]

for bar in range(BARS):
    chord = CHORDS[bar % 4]
    t0 = bar * BAR
    pad_freqs = [midi(n) for n in chord[0]]
    gain = 0.055 if bar < 8 else 0.048
    pad(pad_freqs, t0, BAR * 1.12, gain)

    # bass: root on 1, fifth on 3 from bar 3 onward
    if bar >= 2:
        bass(midi(chord[2]), t0, BEAT * 1.7, 0.16)
        bass(midi(chord[2] + 7), t0 + BEAT * 2, BEAT * 1.4, 0.10)

    # piano: sparse in the intro, flowing after bar 3
    notes = chord[1]
    if bar < 3:
        for j, idx in enumerate((0, 2, 4)):
            piano(midi(notes[idx]), t0 + j * BEAT * 1.3, 0.10,
                  pan=(-0.18 if j % 2 == 0 else 0.18))
    else:
        for step in range(8):
            if bar >= 17 and step in (2, 6) and bar % 2 == 0:
                continue  # breathe before the ending
            idx = step if bar % 4 == 0 else (7 - step)
            note = midi(notes[idx] + 12 if step in (3, 4) else notes[idx])
            vel = 0.075 + 0.025 * rng.random()
            pan = -0.35 + 0.7 * (step / 7)
            piano(note, t0 + step * BEAT / 2, vel, pan=pan)

# shaker + soft kick from bar 9
for bar in range(8, 22):
    t0 = bar * BAR
    for step in range(8):
        if step % 2 == 1:
            shaker(t0 + step * BEAT / 2, 0.028, pan=0.3)
        else:
            shaker(t0 + step * BEAT / 2, 0.014, pan=-0.25)
    if bar >= 12:
        kick(t0, 0.10)
        kick(t0 + BEAT * 2, 0.07)

# bell motif at the section turns
for bar, notes in ((4, (86, 81)), (12, (81, 86)), (20, (78, 81))):
    for k, n in enumerate(notes):
        bell(midi(n), bar * BAR + 0.1 + k * BEAT * 0.5, 0.035, pan=0.15 * (-1) ** k)

# final swell and resolve
pad([midi(n) for n in (50, 54, 57, 61, 64, 69)], 22 * BAR, BAR * 2.0, 0.05,
    cutoff_start=2200, cutoff_end=3200)
bell(midi(86), 23 * BAR, 0.05)
bell(midi(81), 23 * BAR + BEAT * 0.5, 0.035)
bass(midi(38), 23 * BAR, BEAT * 2.5, 0.12)

# --- reverb ---------------------------------------------------------------

def reverb(channel, delays=((0.107, 0.24), (0.179, 0.18), (0.269, 0.12)), feedback=0.32):
    out = channel.copy()
    for delay_s, gain in delays:
        d = int(delay_s * SR)
        buf = np.zeros_like(channel)
        buf[d:] = channel[:-d] * gain
        # two passes of feedback
        for _ in range(2):
            buf[d:] += buf[:-d][:len(buf) - d] * feedback * 0.4
        out += buf
    return out

L = reverb(L, feedback=0.28)
R = reverb(R, feedback=0.31)

# gentle high shelf tilt: soften the very top
def lowpass(sig, cutoff):
    a = math.exp(-2 * math.pi * cutoff / SR)
    out = np.zeros_like(sig)
    y = 0.0
    for i in range(len(sig)):
        y = (1 - a) * sig[i] + a * y
        out[i] = y
    return out

# fast enough at 48k for a 57 s track; one-pole is cheap
L = lowpass(L, 9000)
R = lowpass(R, 9000)

# master fades and soft clip
t = np.arange(N) / SR
fade_in = np.clip(t / 0.6, 0, 1)
fade_out = np.clip((DUR - t) / 2.2, 0, 1)
L *= fade_in * fade_out
R *= fade_in * fade_out

peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
L = np.tanh(L / peak * 1.25) / np.tanh(1.25) * 0.82
R = np.tanh(R / peak * 1.25) / np.tanh(1.25) * 0.82

stereo = np.stack([L, R], axis=1)
pcm = (np.clip(stereo, -1, 1) * 32767).astype("<i2")

out_path = r"C:\AnoNga\video\public\audio\music.wav"
with wave.open(out_path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())

print(f"wrote {out_path}")
print(f"duration {DUR:.2f}s  peak {peak:.3f}  rms {np.sqrt(np.mean(stereo**2)):.3f}")

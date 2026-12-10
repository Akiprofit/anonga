"""Small sound-design cues for the AnoNga promo: tap, flip, pop, chime, whoosh."""

import math
import wave

import numpy as np

SR = 48_000
rng = np.random.default_rng(77)


def write(name, stereo, gain=1.0):
    peak = np.max(np.abs(stereo)) or 1.0
    data = stereo / peak * gain
    pcm = (np.clip(data, -1, 1) * 32767).astype("<i2")
    path = rf"C:\AnoNga\video\public\audio\sfx\{name}.wav"
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"wrote {name}.wav")


def tap():
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    click = rng.normal(0, 1, n) * np.exp(-t / 0.006)
    body = np.sin(2 * np.pi * 1250 * t) * np.exp(-t / 0.02)
    sig = 0.6 * click + 0.4 * body
    return np.stack([sig, sig], axis=1)


def flip():
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    # swept band-passed noise: one-pole high-pass with a moving cutoff
    out = np.zeros(n)
    y = 0.0
    for i in range(n):
        cutoff = 500 + 5200 * (1 - math.exp(-t[i] / 0.18))
        a = math.exp(-2 * math.pi * cutoff / SR)
        y = a * (y + noise[i] - (noise[i - 1] if i else 0))
        out[i] = y
    env = np.sin(np.pi * np.clip(t / 0.55, 0, 1)) ** 2
    sig = out * env * 0.9
    return np.stack([sig * 0.9, sig], axis=1)


def pop():
    n = int(0.22 * SR)
    t = np.arange(n) / SR
    f = 520 * np.exp(-t / 0.05) + 180
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.06)
    return np.stack([sig, sig], axis=1)


def chime():
    n = int(3.0 * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for f, amp, dec in ((1174.7, 1.0, 1.3), (1568.0, 0.6, 1.0), (2349.3, 0.3, 0.7)):
        sig += amp * np.sin(2 * np.pi * f * t) * np.exp(-t / dec)
    a = int(0.003 * SR)
    sig[:a] *= np.linspace(0, 1, a)
    left = sig
    right = np.roll(sig, int(0.004 * SR)) * 0.96
    return np.stack([left, right], axis=1)


def whoosh():
    n = int(0.8 * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    out = np.zeros(n)
    y = 0.0
    for i in range(n):
        cutoff = 240 + 1700 * math.sin(math.pi * min(t[i] / 0.8, 1))
        a = math.exp(-2 * math.pi * cutoff / SR)
        y = a * y + (1 - a) * noise[i]
        out[i] = y
    env = np.sin(np.pi * np.clip(t / 0.8, 0, 1)) ** 1.6
    sig = out * env
    return np.stack([sig, np.roll(sig, 400) * 0.9], axis=1)


write("tap", tap(), 0.7)
write("flip", flip(), 0.8)
write("pop", pop(), 0.6)
write("chime", chime(), 0.9)
write("whoosh", whoosh(), 0.55)

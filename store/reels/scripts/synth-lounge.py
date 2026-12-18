#!/usr/bin/env python3
"""Reel 7: an original quiet holiday-lounge instrumental and the reel's foley, locked to its 120 BPM cut grid.

reel-trend.html cuts on a half-second grid (120 BPM, one bar = 2 s, 15 bars = 30 s). The joke of the meme format is a calm
band under a small disaster, then a beat of dead silence while the two stare at the lens, so the band stops dead
(reverb and all) on the three stares and comes back on the next cut. Written for this reel (STORYBOARD-trend.md, sound):
felt piano comping Dmaj9 – Bm9 – Em9 – A13, a soft upright-style bass one note every two beats, brushes on 2 and 4, two celesta
notes at the end of every fourth bar, sleigh bells once the two get in sync (17.5 s), a vibraphone line over the last
four bars and a D6/9 on the end card. It quotes no song and no meme sound. Everything is synthesized (additive tones,
filtered noise), so the script is committed and its output is not (assets/audio/ is gitignored), like synth-sfx.py.

  0.0      first note with the first frame (the title)
  2.5–3.0, 5.5–6.0, 9.0–10.5  the stares: silence (10.0: one small celesta note); 10.5 the band is back
  17.5     the second try: sleigh bells in;  18–26  the vibraphone line
  26.0     A13, 27.0 the end card on D6/9 (with the Pixabay bell in the cue sheet), fading from 29.5

Foley (same script, our own sounds): sfx-beans (beans pouring over and rattling on the brass tray), sfx-paper (paper filters),
sfx-splash (two cold streams colliding), sfx-dose (one neat pour of beans), sfx-pour (a thin kettle stream), sfx-clink (two cups);
v2 adds sfx-air (the push into the phone) and sfx-pour-long (the second pour, its tail under the clink).

usage:  python3 store/reels/scripts/synth-lounge.py   → assets/audio/bgm-lounge.wav (30 s, stereo, 48 kHz) and sfx-*.wav
"""
from pathlib import Path
import wave

import numpy as np

SR = 48000
BPM = 120
BEAT = 60 / BPM
BAR = 4 * BEAT
DUR = 30.0
N = int(DUR * SR)
SWING = 0.16           # beats an off-beat eighth is late (a relaxed lounge swing)
OUT = Path(__file__).resolve().parents[1] / "assets" / "audio"
rng = np.random.default_rng(120)
STARES = [(2.5, 3.0), (5.5, 6.0), (9.0, 10.5)]
BELLS_FROM = 17.5


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def at(bar, beat):
    """Bar and beat → seconds, off-beat eighths swung."""
    b = beat + (SWING if abs(beat * 2 - round(beat * 2)) < 1e-6 and round(beat * 2) % 2 == 1 else 0.0)
    return bar * BAR + b * BEAT


def spectral(x, lo=None, hi=None, order=2):
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    h = np.ones_like(f)
    if hi:
        h /= np.sqrt(1 + (f / hi) ** (2 * order))
    if lo:
        h /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    X = np.fft.rfft(x, axis=0)
    return np.fft.irfft(X * (h[:, None] if x.ndim == 2 else h), n=n, axis=0)


def place(buf, t0, sig, gain=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i >= len(buf) or i < 0:
        return
    s = sig[: len(buf) - i] * gain
    if s.ndim == 1:
        a = (pan + 1) * np.pi / 4
        s = np.stack([s * np.cos(a) * np.sqrt(2), s * np.sin(a) * np.sqrt(2)], axis=1)
    buf[i: i + len(s)] += s


def adsr(n, attack, tau, release=0.06, length=None):
    x = np.arange(n) / SR
    e = np.clip(x / attack, 0, 1) * np.exp(-np.maximum(x - attack, 0) / tau)
    if length is not None:  # the key (or damper) lifts: a short release
        e *= np.where(x > length, np.exp(-(x - length) / release), 1.0)
    return e


# ── instruments ──────────────────────────────────────────────────────────────
def piano(m, dur, vel=1.0):
    """Felt piano: soft hammer, partials fading faster as they go up, a touch of inharmonicity."""
    f = mtof(m)
    x = tt(dur + 0.4)
    y = np.zeros_like(x)
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 9000:
            break
        y += np.sin(2 * np.pi * fk * x + rng.uniform(0, 6.28)) / k ** 1.5 * np.exp(-x / (1.4 / k ** 0.7))
    y *= adsr(len(x), 0.008, 2.2, 0.12, length=dur)
    thump = spectral(rng.standard_normal(len(x)) * np.exp(-x / 0.012), lo=200, hi=1400) * 0.05
    return (y + thump) * vel


def bass(m, dur, vel=1.0):
    f = mtof(m)
    x = tt(dur + 0.2)
    y = np.sin(2 * np.pi * f * x) + 0.28 * np.sin(4 * np.pi * f * x) * np.exp(-x / 0.25) + 0.08 * np.sin(6 * np.pi * f * x) * np.exp(-x / 0.12)
    y *= adsr(len(x), 0.01, 0.9, 0.08, length=dur)
    pluck = spectral(rng.standard_normal(len(x)) * np.exp(-x / 0.01), lo=80, hi=700) * 0.06
    return (y + pluck) * vel


def celesta(m, vel=1.0, dur=1.6):
    f = mtof(m)
    x = tt(dur)
    y = (np.sin(2 * np.pi * f * x) * np.exp(-x / 0.9) + 0.35 * np.sin(2 * np.pi * 4.0 * f * x) * np.exp(-x / 0.15)
         + 0.12 * np.sin(2 * np.pi * 9.8 * f * x) * np.exp(-x / 0.05))
    return y * np.clip(x / 0.003, 0, 1) * vel


def vibes(m, dur, vel=1.0):
    f = mtof(m)
    x = tt(dur + 0.6)
    trem = 1 - 0.18 * (0.5 + 0.5 * np.sin(2 * np.pi * 5.2 * x))
    y = (np.sin(2 * np.pi * f * x) + 0.22 * np.sin(2 * np.pi * 4.0 * f * x) * np.exp(-x / 0.3)) * trem
    return y * adsr(len(x), 0.004, 1.6, 0.25, length=dur) * vel


def brush(dur=0.24, vel=1.0):
    x = tt(dur)
    n = spectral(rng.standard_normal(len(x)), lo=2500, hi=9000)
    return n * np.clip(x / 0.03, 0, 1) * np.exp(-x / 0.07) * vel


def jingle(vel=1.0):
    """Sleigh bells: a cluster of tiny high inharmonic bells."""
    x = tt(0.22)
    y = np.zeros_like(x)
    for _ in range(9):
        f = rng.uniform(4800, 9600)
        d = rng.uniform(0, 0.012)
        y += np.sin(2 * np.pi * f * np.maximum(x - d, 0)) * np.exp(-np.maximum(x - d, 0) / rng.uniform(0.03, 0.07)) * (x >= d)
    return y / 9 * vel


# ── the arrangement ─────────────────────────────────────────────────────────
DM9, BM9, EM9, A13 = [54, 57, 61, 64], [50, 54, 57, 61], [55, 59, 62, 66], [55, 59, 61, 66]
D69 = [54, 57, 59, 64, 69]
CHORDS = [(DM9, (38, 45)), (BM9, (35, 42)), (EM9, (40, 47)), (A13, (33, 37))]  # voicing, bass on beats 1 and 3
MELODY = [  # (bar, beat, midi, beats): bars 9–12, over Bm9 · Em9 · A13 · Dmaj9
    (9, 0, 78, 1.5), (9, 1.5, 76, 0.5), (9, 2, 74, 1), (9, 3, 73, 1),
    (10, 0, 71, 1.5), (10, 1.5, 74, 0.5), (10, 2, 79, 2),
    (11, 0, 76, 1.5), (11, 1.5, 73, 0.5), (11, 2, 69, 1), (11, 3, 79, 1),
    (12, 0, 78, 3.5),
]


def music():
    band = np.zeros((N, 2))
    free = np.zeros((N, 2))  # not gated by the stares
    for bar in range(13):
        voicing, (b1, b3) = CHORDS[bar % 4]
        for beat, length, vel in ((0, 1.1, 0.8), (1.5, 2.2, 0.62)):
            for j, m in enumerate(voicing):
                place(band, at(bar, beat) + j * 0.004, piano(m, length * BEAT, vel), 0.2, -0.25 + j * 0.15)
        place(band, at(bar, 0), bass(b1, 1.8 * BEAT), 0.34, 0.0)
        place(band, at(bar, 2), bass(b3, 1.8 * BEAT, 0.9), 0.34, 0.0)
        for beat in (1, 3):
            place(band, at(bar, beat), brush(0.26), 0.09, 0.35)
        for beat in (0.5, 1.5, 2.5, 3.5):
            place(band, at(bar, beat), brush(0.12), 0.035, 0.35)
        if bar % 4 == 3:
            place(band, at(bar, 2), celesta(81, 0.8), 0.12, -0.3)
            place(band, at(bar, 3), celesta(78, 0.7), 0.12, -0.3)
        for beat in np.arange(0, 4, 0.5):
            t0 = at(bar, beat)
            if t0 >= BELLS_FROM:
                place(band, t0, jingle(1.0 if beat % 1 == 0 else 0.6), 0.10, 0.45)
    # the cadence: A13 on 26.0, the end card's D6/9 on 27.0, held under the fade
    for j, m in enumerate(A13):
        place(band, 26.0 + j * 0.004, piano(m, 0.9, 0.7), 0.16, -0.25 + j * 0.15)
    place(band, 26.0, bass(33, 0.9), 0.5)
    for j, m in enumerate(D69):
        place(band, 27.0 + j * 0.012, piano(m, 2.8, 0.75), 0.15, -0.3 + j * 0.15)
    place(band, 27.0, bass(38, 2.6), 0.55)
    place(band, 27.0, celesta(86, 0.8, 2.4), 0.10, -0.3)
    place(band, 27.0, jingle(1.0), 0.10, 0.45)
    for bar, beat, m, beats in MELODY:
        place(band, at(bar, beat), vibes(m, beats * BEAT * 0.95, 0.9), 0.13, 0.2)
    place(free, 10.0, celesta(86, 0.9, 1.2), 0.13, -0.1)  # the stare's small "ding"

    gate = np.ones(N)
    x = np.arange(N) / SR
    for a, b in STARES:
        # closed 15 ms before the cut into the stare (no tail leaks into the stillness), open again 0–12 ms after the cut out of it
        gate *= 1 - np.clip((x - (a - 0.027)) / 0.012, 0, 1) * np.clip((b + 0.012 - x) / 0.012, 0, 1)
    band *= gate[:, None]
    y = band + free
    y *= np.clip((DUR - x) / 0.5, 0, 1)[:, None]  # 29.5–30.0 fade
    return y


# ── foley ───────────────────────────────────────────────────────────────────
def ticks(dur, count, f_lo, f_hi, decay):
    x = tt(dur)
    y = np.zeros_like(x)
    for _ in range(count):
        t0 = rng.uniform(0, dur * 0.85) ** 1.2 / (dur * 0.85) ** 0.2
        i = int(t0 * SR)
        n = min(int(0.03 * SR), len(x) - i)
        if n <= 0:
            continue
        f = rng.uniform(f_lo, f_hi)
        xi = np.arange(n) / SR
        y[i: i + n] += (np.sin(2 * np.pi * f * xi) * 0.6 + rng.standard_normal(n) * 0.4) * np.exp(-xi / decay) * rng.uniform(0.4, 1.0)
    return y


def beans():
    a = spectral(ticks(0.55, 46, 1800, 4200, 0.006), lo=900, hi=7000)
    ring = ticks(0.55, 7, 2600, 3400, 0.04)  # a few land on the brass tray
    return a + 0.35 * ring


def paper():
    x = tt(0.22)
    n = spectral(rng.standard_normal(len(x)), lo=2800, hi=11000)
    crack = (rng.random(len(x)) < 0.004) * rng.standard_normal(len(x)) * 4
    return (n + spectral(crack, lo=2000)) * np.clip(x / 0.01, 0, 1) * np.exp(-x / 0.06)


def splash():
    x = tt(0.6)
    n = spectral(rng.standard_normal(len(x)), lo=350, hi=3800)
    y = n * np.clip(x / 0.008, 0, 1) * np.exp(-x / 0.12)
    for _ in range(6):  # droplets: tiny rising blips
        t0 = rng.uniform(0.05, 0.4)
        i = int(t0 * SR)
        xi = np.arange(int(0.05 * SR)) / SR
        f = rng.uniform(900, 1700) * (1 + 3 * xi)
        y[i: i + len(xi)] += 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-xi / 0.015)
    return y


def stream(dur, lo, hi, flutter):
    x = tt(dur)
    n = spectral(rng.standard_normal(len(x)), lo=lo, hi=hi)
    am = 1 + flutter * spectral(rng.standard_normal(len(x)), hi=14) * 40
    return n * np.clip(am, 0.3, 1.7) * np.clip(x / 0.12, 0, 1) * np.clip((dur - x) / 0.25, 0, 1)


def dose():
    return 0.5 * spectral(ticks(0.8, 60, 1500, 3500, 0.005), lo=800, hi=6000) * np.clip((0.8 - tt(0.8)) / 0.3, 0, 1)


def clink():
    x = tt(0.7)
    y = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x / d) for f, a, d in ((2640, 1.0, 0.18), (3910, 0.5, 0.11), (6150, 0.25, 0.06)))
    y2 = np.zeros_like(y)
    k = int(0.09 * SR)
    y2[k:] = y[:-k] * 0.7  # the second cup answers
    return (y + y2) * np.clip(x / 0.002, 0, 1)


def air(dur=0.7, rise=0.3):
    """v2 phone portal (12.7–13.4 s): a soft breath of air as the camera pushes into Sodam's phone; the band slides up as it nears."""
    x = tt(dur)
    lo = spectral(rng.standard_normal(len(x)), lo=180, hi=900)
    hi = spectral(rng.standard_normal(len(x)), lo=900, hi=4200)
    u = np.clip(x / dur, 0, 1)
    y = lo * (1 - u) + 0.8 * hi * u
    env = np.clip(x / rise, 0, 1) ** 1.5 * np.clip((dur - x) / (dur - rise), 0, 1) ** 2
    l, r = y * env, np.roll(y, int(0.004 * SR)) * env  # a hair of width
    return np.stack([l, r], axis=1)


def write(name, y):
    y = np.asarray(y, dtype=np.float64)
    if y.ndim == 1:
        y = np.stack([y, y], axis=1)
    y = y / (np.max(np.abs(y)) + 1e-9) * 10 ** (-1 / 20)
    pcm = (y * 32767).astype(np.int16)
    OUT.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("wrote", OUT / f"{name}.wav", f"{len(y) / SR:.2f}s")


if __name__ == "__main__":
    write("bgm-lounge", music())
    write("sfx-beans", beans())
    write("sfx-paper", paper())
    write("sfx-splash", splash())
    write("sfx-dose", dose())
    write("sfx-pour", stream(1.5, 500, 2600, 0.35))
    write("sfx-clink", clink())
    write("sfx-air", air())                                  # v2: the portal into the phone
    write("sfx-pour-long", stream(1.8, 500, 2600, 0.35))    # v2: the second pour runs under the clink (tail to 23.6 s)

#!/usr/bin/env python3
"""Reel 16: a music box plays Brahms's Lullaby (Op. 49 No. 4, 1868, public domain) for someone who cannot sleep.
One bar per sheep: every bar is shorter than the one before and, from the third sheep on, a semitone higher, like a box wound too tight.
It stops one note short; the missing note comes late and slow under "양 조절 실패". Our own tones, nothing sampled.

Writes assets/audio/lullaby.wav, sfx-pomf.wav (a sheep lands on a blanket), sfx-blinks.wav (two blinks), sfx-cricket.wav (nothing to say). Not committed (assets/audio/).
Usage: python3 store/reels/scripts/synth-lullaby.py     The bar times are S / STOP / FAIL in reel-sheep.html.
"""
import wave
from pathlib import Path

import numpy as np

SR = 48000
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
S, STOP, FAIL, DUR = [2.2, 3.9, 5.5, 6.9, 8.2, 9.4], 10.6, 12.9, 15.6
rng = np.random.default_rng(16)
buf = np.zeros((int(SR * DUR), 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def put(y, at, pan=0.0, gain=1.0):
    i = int(round(at * SR)); n = min(len(y), len(buf) - i)
    if n > 0: buf[i:i + n] += np.outer(y[:n], [np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * gain * 1.2


def tine(m, decay=1.1, bright=1.0):
    """One comb tooth: a pure tone, its slightly sharp overtones that die first, and the tick of the pin."""
    f = hz(m); x = np.arange(int(SR * decay * 3.2)) / SR; y = np.zeros_like(x)
    for k, a, d in ((1, 1, 1), (2.0, .22 * bright, .55), (3.01, .10 * bright, .35), (5.42, .16 * bright, .16), (8.9, .05 * bright, .07)):
        if f * k < 17000: y += a * np.sin(2 * np.pi * f * k * x + rng.uniform(0, .6)) * np.exp(-x / (decay * d))
    tick = rng.normal(0, 1, int(.006 * SR)) * np.exp(-np.arange(int(.006 * SR)) / (.0015 * SR)); y[:len(tick)] += tick * .10
    return y * np.clip(x / .0012, 0, 1) * np.clip((x[-1] - x) / .05, 0, 1)


def low(m, decay=.42):
    f = hz(m); x = np.arange(int(SR * decay * 4)) / SR
    return (np.sin(2 * np.pi * f * x) + .3 * np.sin(4 * np.pi * f * x) * np.exp(-x / .12)) * np.exp(-x / decay) * np.clip(x / .004, 0, 1)


C = {'C': 84, 'D': 86, 'E': 88, 'F': 89, 'G': 91, 'A': 93, 'B': 95, 'c': 96}      # two octaves above middle C
# (beat, note) for each of the seven bars before the missing last note; the two-note upbeat sits in front of bar one
BARS = [[(0, 'G'), (1.5, 'E'), (2, 'E')], [(0, 'G'), (2, 'E'), (2.5, 'G')], [(0, 'c'), (1, 'B'), (2.5, 'A')], [(0, 'A'), (1, 'G'), (2, 'D'), (2.5, 'E')],
        [(0, 'F'), (1, 'D'), (2, 'D'), (2.5, 'E')], [(0, 'F'), (2, 'D'), (2.5, 'F')], [(0, 'B'), (.5, 'A'), (1, 'G'), (2, 'B')]]
CHORD = [(60, 64, 67), (60, 64, 67), (60, 64, 69), (60, 64, 67), (59, 62, 67), (59, 62, 67), (59, 65, 67)]
UP = [0, 0, 0, 1, 2, 3, 4]

beat = S[0] / 4
for k, n in enumerate('EE'): put(tine(C[n]), .02 + k * beat / 2, .1, .30)
start = [beat] + S; end = S + [STOP]
for i, (a, b) in enumerate(zip(start, end)):
    q = (b - a) / 3
    for at, n in BARS[i]: put(tine(C[n] + UP[i], decay=max(.5, q * 1.7)), a + at * q, .12, .34)
    for j, at in enumerate((0, 1, 2)):                                    # the left hand: bass, then two soft chord notes
        for m in ((CHORD[i][0],) if j == 0 else CHORD[i][1:]): put(tine(m + 12 + UP[i], decay=.6, bright=.5), a + at * q, -.25, .13)
    if i >= 2: put(low(CHORD[i][0] - 12 + UP[i]), a, 0, .30)              # from the second sheep it starts to bounce
    if i >= 2: [put(low(CHORD[i][2] - 12 + UP[i], .22), a + at * q, 0, .16) for at in (1, 2)]
    if i >= 4:                                                            # and then someone keeps time
        for at in (1, 2) if i < 6 else (.5, 1, 1.5, 2, 2.5):
            x = np.arange(int(.05 * SR)); put(np.diff(rng.normal(0, 1, len(x) + 1)) * np.exp(-x / (.010 * SR)), a + at * q, .3, .10)
i = int(STOP * SR); f = int(.03 * SR); buf[i - f:i] *= np.linspace(1, 0, f)[:, None]; buf[i:] = 0      # the box jams
for k, m in enumerate((60, 67, 72, 76)): put(tine(m + 12, decay=1.5, bright=.6), FAIL + k * .09, -.2 + k * .1, .20)
put(tine(C['c'], decay=2.0), FAIL + .40, .1, .36)
# a small room
wet = np.zeros_like(buf)
for d, g in ((.031, .20), (.047, .17), (.071, .13), (.103, .10), (.149, .07)):
    n = int(d * SR); wet[n:] += buf[:-n, ::-1] * g
stop = int(STOP * SR); wet[stop + int(.25 * SR):int(FAIL * SR)] *= 0
buf += wet


def save(name, y):
    y = np.asarray(y); y = y if y.ndim == 2 else np.column_stack([y, y]); y = y / np.abs(y).max() * .8
    with wave.open(str(OUT / name), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
    print('wrote', name, round(len(y) / SR, 2), 's')


save('lullaby.wav', buf)
x = np.arange(int(.28 * SR)) / SR; n = rng.normal(0, 1, len(x)); k = np.ones(70) / 70; soft = np.convolve(np.convolve(n, k, 'same'), k, 'same')
save('sfx-pomf.wav', (np.sin(2 * np.pi * (95 * x - 110 * x ** 2)) * np.exp(-x / .055) + soft * 9 * np.exp(-x / .06)) * np.clip(x / .006, 0, 1))
y = np.zeros(int(.55 * SR))
for at, f0 in ((0, 1250), (.35, 1120)):
    x = np.arange(int(.09 * SR)) / SR; a = int(at * SR); y[a:a + len(x)] += np.sin(2 * np.pi * f0 * x) * np.exp(-x / .016) * np.clip(x / .001, 0, 1)
save('sfx-blinks.wav', y)
y = np.zeros(int(1.1 * SR))                                               # one cricket, two calls of four pulses
for call in (0, .58):
    for k in range(4):
        x = np.arange(int(.034 * SR)) / SR; a = int((call + k * .052) * SR); y[a:a + len(x)] += np.sin(2 * np.pi * 4350 * x) * np.sin(np.pi * x / x[-1]) ** 2 * (.7 + .1 * k)
save('sfx-cricket.wav', y)

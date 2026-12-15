#!/usr/bin/env python3
"""Reel 6: an original West Coast G-funk-style instrumental for reel-ps2.html, locked to its 86 BPM cut grid.

The reel's cuts sit on the beats of an 86 BPM grid (B(n) = n × 60/86 s), so the beat is written at that tempo
from the reel's first frame: no stretching, every cut lands on a beat. The genre is the one 2000s open-world
games put on their car radios (swung boom-bap drums, a gliding synth bass, Rhodes chords, a high whistling
portamento lead), over a stock minor progression (Fm9 | D♭maj9 C7♯9) with a bass line and melody written for this
reel; it does not quote any song or any game's music. Everything is synthesized here (additive and FM synthesis, filtered noise), so the
script is committed and its output is not (assets/audio/ is gitignored), like scripts/synth-sfx.py.

The arrangement follows the reel (beats):
  0–6   alley: full beat, crash on the first frame, a short lead phrase under the title
  10–14 and 24–26.25  phone shots: the band goes muffled (low-pass), as if the game paused into its menu
  20.5–22  "…29초. 이번엔 달다.": kick and snare drop out, a reverse cymbal pulls into 22
  22    the grin and the fist: crash, the lead comes in
  26.25–28  mission complete: the band stops so the stinger (synth-sfx.py: sfx-stinger) plays alone
  28    end card: the beat comes back;  32  CTA: crash, the lead again to the end

Reel 6's current cue sheet (sound pass 4) uses a Pixabay G-funk track instead, stretched to 86 BPM (audio/CREDITS.md);
this script is kept so pass 3 can be rebuilt.

usage:  python3 store/reels/scripts/synth-gfunk.py       → assets/audio/bgm-gfunk.wav (27 s, stereo, 48 kHz)
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
BPM = 86
BEAT = 60 / BPM
DUR = 27.0
N = int(DUR * SR)
SWING = 0.045          # beats an off-beat 16th is late
OUT = Path(__file__).resolve().parents[1] / "assets" / "audio"
rng = np.random.default_rng(86)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def at(b):
    """Beat position → seconds, with swung off-beat 16ths."""
    q = round(b * 4)
    return b * BEAT + (SWING * BEAT if abs(b * 4 - q) < 1e-6 and q % 2 == 1 else 0.0)


def spectral(x, lo=None, hi=None, order=2):
    """Zero-phase Butterworth-shaped low/high/band-pass through the FFT (x: mono or stereo)."""
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    h = np.ones_like(f)
    if hi:
        h /= np.sqrt(1 + (f / hi) ** (2 * order))
    if lo:
        h /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    X = np.fft.rfft(x, axis=0)
    return np.fft.irfft(X * (h[:, None] if x.ndim == 2 else h), n=n, axis=0)


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def place(buf, t0, sig, gain=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i >= len(buf) or i < 0:
        return
    s = sig[: len(buf) - i] * gain
    if s.ndim == 1:
        a = (pan + 1) * np.pi / 4
        s = np.stack([s * np.cos(a) * np.sqrt(2), s * np.sin(a) * np.sqrt(2)], axis=1)
    buf[i : i + len(s)] += s


# ── drums ─────────────────────────────────────────────────────────────────────────────────────────────
def kick():
    x = tt(0.55)
    f = 47 + (150 - 47) * np.exp(-x / 0.035)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / 0.30) * np.clip(x / 0.001, 0, 1)
    click = spectral(noise(0.55), lo=1500) * np.exp(-x / 0.003) * 0.35
    return np.tanh(1.6 * body) / np.tanh(1.6) + click


def snare():
    x = tt(0.5)
    rattle = spectral(noise(0.5), lo=1300, hi=7500) * np.exp(-x / 0.13) * 0.55
    tone = (np.sin(2 * np.pi * 186 * x) + 0.5 * np.sin(2 * np.pi * 331 * x)) * np.exp(-x / 0.055) * 0.45
    clap_src = spectral(noise(0.5), lo=900, hi=3800)
    clap = np.zeros_like(x)
    for k, d in enumerate((0.0, 0.010, 0.021)):
        e = np.where(x >= d, np.exp(-np.maximum(x - d, 0) / (0.007 if k < 2 else 0.085)), 0)
        clap += clap_src * e
    return rattle + tone + 0.5 * clap


def hat(open_=False):
    x = tt(0.5 if open_ else 0.12)
    n = spectral(noise(len(x) / SR), lo=7200, hi=15000)
    return n * np.exp(-x / (0.17 if open_ else 0.024)) * np.clip(x / 0.0008, 0, 1)


def crash(dur=2.8):
    x = tt(dur)
    n = spectral(noise(dur), lo=3600, hi=14000) * 0.8
    metal = sum(np.sin(2 * np.pi * fr * x + rng.random() * 6.28) * np.exp(-x / (0.6 + 0.2 * k))
                for k, fr in enumerate((3170, 4390, 5230, 6810, 8120)))
    return (n + 0.06 * metal) * np.exp(-x / 1.05) * np.clip(x / 0.002, 0, 1)


def reverse_cymbal(beats=1.0):
    c = crash(beats * BEAT + 0.05)[::-1]
    return c * np.linspace(0, 1, len(c)) ** 2


# ── tonal parts ───────────────────────────────────────────────────────────────────────────────────────
def rhodes(m, dur, vel=1.0):
    """FM electric piano: index falls as the note rings; a short high tine on the attack."""
    f = mtof(m)
    x = tt(dur + 0.08)
    idx = (1.5 * vel) * np.exp(-x / 0.28) + 0.18
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * x))
    s += 0.18 * vel * np.sin(2 * np.pi * f * 14.0 * x) * np.exp(-x / 0.018)
    e = np.clip(x / 0.003, 0, 1) * np.exp(-x / 1.5)
    e *= np.clip((dur + 0.08 - x) / 0.08, 0, 1)            # release at the note's end
    return s * e * vel


def glide_curve(notes, tau, start_amp=True):
    """notes: (beat, midi, beats, slide). → per-sample frequency, gate (0/1 with short ramps), note-start times."""
    f = np.full(N, mtof(notes[0][1]))
    gate = np.zeros(N)
    since = np.full(N, 10.0)
    prev = None
    for b, m, d, slide in notes:
        i0, i1 = int(at(b) * SR), int((at(b) + d * BEAT) * SR)
        i0, i1 = max(0, min(i0, N)), max(0, min(i1, N))
        if i1 <= i0:
            continue
        x = np.arange(i1 - i0) / SR
        target = mtof(m)
        if slide and prev is not None:
            f[i0:i1] = target * (prev / target) ** np.exp(-x / tau)
        else:
            f[i0:i1] = target
        g = np.ones(i1 - i0)
        r, a = min(int(0.012 * SR), len(g) // 3), min(int(0.003 * SR), len(g) // 3)
        if r:
            g[-r:] = np.linspace(1, 0, r)
            g[:a] = np.linspace(0, 1, a)
        gate[i0:i1] = g
        # a slid note keeps the previous note's envelope clock (no new filter pluck, the vibrato carries on)
        since[i0:i1] = (since[i0 - 1] + x) if (slide and i0 > 0 and since[i0 - 1] < 10) else x
        prev = target
    return f, gate, since


def bass(notes):
    """Additive saw with a falling filter envelope per note, plus a sine sub: a round, gliding synth bass."""
    f, gate, since = glide_curve(notes, tau=0.045)
    ph = 2 * np.pi * np.cumsum(f) / SR
    fc = 380 + 900 * np.exp(-since / 0.11)   # floor high enough that phone speakers still hear the line
    s = 0.7 * np.sin(ph)
    for k in range(1, 15):
        s += (0.55 / k) * np.sin(k * ph) / np.sqrt(1 + (k * f / fc) ** 4)
    amp = gate * (0.75 + 0.25 * np.exp(-since / 0.15))
    return np.tanh(1.3 * s * amp) / np.tanh(1.3)


def lead(notes):
    """High whistling portamento lead: near-sine with a little 2nd/3rd harmonic and a vibrato that grows on held notes."""
    f, gate, since = glide_curve(notes, tau=0.055)
    vib = np.clip((since - 0.22) / 0.3, 0, 1) * 0.32        # semitones
    f = f * 2 ** (vib * np.sin(2 * np.pi * 5.6 * np.arange(N) / SR) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.16 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
    g = np.convolve(gate, np.ones(int(0.02 * SR)) / int(0.02 * SR), mode="same")   # soft attack and release
    return s * g


def reverb(x, secs=1.6, decay=0.42, pre=0.016):
    n = int(secs * SR)
    ir = np.zeros((n, 2))
    e = np.exp(-np.arange(n) / SR / decay)
    for c in range(2):
        ir[:, c] = spectral(rng.standard_normal(n), hi=6500, order=1) * e
    ir[: int(pre * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(axis=0))
    L = 1 << int(np.ceil(np.log2(len(x) + n)))
    y = np.fft.irfft(np.fft.rfft(x, L, axis=0) * np.fft.rfft(ir, L, axis=0), L, axis=0)
    return y[: len(x)]


def delay(x, beats=0.75, fb=0.32, mix=0.3):
    """Ping-pong echo: taps alternate right / left, each `fb` quieter."""
    d = int(beats * BEAT * SR)
    y = x.copy()
    mono = x.mean(axis=1)
    for k in range(1, 5):
        if k * d >= len(x):
            break
        tap = np.zeros(len(x))
        tap[k * d:] = mono[: len(x) - k * d]
        lr = (0.25, 1.0) if k % 2 else (1.0, 0.25)
        y += np.stack([tap * lr[0], tap * lr[1]], axis=1) * mix * fb ** (k - 1)
    return y


def window_gain(spans, ramp=0.03):
    """Gain curve: spans of (start_beat, end_beat, gain); 1 elsewhere; linear ramps of `ramp` s."""
    g = np.ones(N)
    for b0, b1, v in spans:
        i0, i1 = int(B(b0) * SR), min(N, int(B(b1) * SR))
        g[i0:i1] = v
    k = int(ramp * SR)
    return np.convolve(g, np.ones(k) / k, mode="same")


def B(n):
    return n * BEAT


# ── the arrangement ───────────────────────────────────────────────────────────────────────────────────
CHORDS = {'Fm9': [56, 60, 63, 67], 'Dbmaj9': [56, 60, 63, 65], 'C7#9': [52, 58, 63, 67]}
BARS = int(np.ceil(DUR / (4 * BEAT)))
DRUMS_OFF = [(20.5, 22.0, ('kick', 'snare')), (26.25, 28.0, ('kick', 'snare', 'hat'))]


def drums_on(b, part):
    return not any(b0 <= b < b1 and part in parts for b0, b1, parts in DRUMS_OFF)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    dr = np.zeros((N, 2)); dr_wet = np.zeros((N, 2))
    K, S, H, HO = kick(), snare(), hat(), hat(True)
    for bar in range(BARS):
        o = bar * 4
        for b, v in ((0, 1.0), (0.75, 0.72), (2.5, 0.86)) + (((3.75, 0.45),) if bar % 2 else ()):
            if drums_on(o + b, 'kick'):
                place(dr, at(o + b), K, 0.95 * v)
        for b, v in ((1, 1.0), (3, 1.0)) + (((3.75, 0.22),) if bar % 4 == 3 else ()):
            if drums_on(o + b, 'snare'):
                place(dr, at(o + b), S, 0.62 * v); place(dr_wet, at(o + b), S, 0.62 * v * 0.5)
        for i in range(16):
            b = o + i / 4
            if not drums_on(b, 'hat'):
                continue
            if i == 14:
                place(dr, at(b), HO, 0.16, pan=0.25)
            else:
                v = (0.95, 0.38, 0.62, 0.42)[i % 4] * (0.9 + 0.2 * rng.random())
                place(dr, at(b), H, 0.2 * v, pan=0.25)
    for b, g in ((0, 0.30), (22, 0.30), (28, 0.16), (32, 0.30)):
        place(dr, B(b), crash(), g, pan=-0.3)
    for b in (22, 32):
        rc = reverse_cymbal(1.0)
        place(dr, B(b) - len(rc) / SR, rc, 0.20, pan=-0.3)

    # chords: Fm9 bar | D♭maj9 · C7♯9 bar, comped
    keys = np.zeros((N, 2))
    for bar in range(BARS):
        o = bar * 4
        hits = ([(0, 'Fm9', 1.5, 1.0), (1.75, 'Fm9', 0.5, 0.7), (2.5, 'Fm9', 1.4, 0.85)] if bar % 2 == 0 else
                [(0, 'Dbmaj9', 1.25, 1.0), (1.5, 'Dbmaj9', 0.45, 0.7), (2, 'C7#9', 1.25, 0.95), (3.5, 'C7#9', 0.45, 0.7)])
        for b, ch, d, v in hits:
            for j, m in enumerate(CHORDS[ch]):
                place(keys, at(o + b) + 0.004 * j, rhodes(m, d * BEAT, v * (0.9 + 0.1 * rng.random())), 0.16,
                      pan=-0.35 + 0.23 * j)
    trem = 0.22 * np.sin(2 * np.pi * 4.3 * np.arange(N) / SR)
    keys[:, 0] *= 1 + trem; keys[:, 1] *= 1 - trem

    # bass line: two bars, F and D♭ → C with slides
    bl = []
    for bar in range(BARS):
        o = bar * 4
        if bar % 2 == 0:   # Fm
            bl += [(o, 41, 0.7, False), (o + 0.75, 41, 0.25, False), (o + 1.5, 44, 0.45, False), (o + 2, 48, 0.9, False),
                   (o + 3, 51, 0.45, True), (o + 3.5, 48, 0.45, True)]
        else:              # D♭ then C
            bl += [(o, 37, 0.7, True), (o + 0.75, 37, 0.25, False), (o + 1.5, 44, 0.45, False), (o + 2, 36, 0.95, True),
                   (o + 3, 40, 0.45, False), (o + 3.5, 43, 0.45, True)]
    bs = bass(bl)

    # lead phrases (beats, midi, beats, slide)
    ld = [(0.5, 84, 1.0, False), (1.5, 87, 0.5, True), (2, 89, 1.45, True), (3.5, 87, 0.5, True), (4, 84, 1.7, True),
          (22, 84, 0.95, False), (23, 82, 0.5, True), (23.5, 84, 0.5, True), (24, 80, 1.45, True), (25.5, 79, 0.45, True),
          (26, 80, 0.25, True),
          (32, 84, 1.45, False), (33.5, 87, 0.5, True), (34, 84, 0.95, True), (35, 82, 0.95, True), (36, 80, 1.45, True),
          (37.5, 82, 0.5, True), (38, 84, 1.5, True)]
    lw = lead(ld)
    lead_gain = window_gain([(0, 6, 0.55), (6, 22, 0.0), (26.25, 32, 0.0)], ramp=0.12)
    lw = np.stack([lw, lw], axis=1) * lead_gain[:, None]
    lw = delay(lw, beats=0.75, fb=0.3, mix=0.28)

    band_stop = window_gain([(26.25, 28, 0.0)], ramp=0.05)[:, None]
    lw = lw * band_stop                                      # the lead's echoes stop with the band too
    mix = (dr * 1.0 + keys * 1.35 + np.stack([bs, bs], axis=1) * 0.5) * band_stop + lw * 0.2
    wet = reverb(dr_wet * band_stop + keys * 0.5 * band_stop + lw * 0.28)
    mix = mix + 0.35 * wet

    # phone shots: the band goes muffled
    muff = 1 - window_gain([(10, 14, 0.0), (24, 26.25, 0.0)], ramp=0.06)
    mix = mix * (1 - muff[:, None]) + spectral(mix, hi=650, order=2) * 1.25 * muff[:, None]

    mix = spectral(mix, lo=28, order=2)
    mix /= np.abs(mix).max() + 1e-9
    mix *= 0.89
    path = OUT / "bgm-gfunk.wav"
    pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(path)],
                   input=pcm, check=True)
    print("wrote", path.relative_to(OUT.parents[1]), f"{N / SR:.2f}s")


if __name__ == "__main__":
    main()

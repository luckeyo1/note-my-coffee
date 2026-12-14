"""Synthesize short signals for reels 3, 4 and 6 into assets/audio/.

They are our own tones (sine / soft square / filtered noise), not imitations of any game's sounds, so the
script is committed and its output is not (assets/audio/ is gitignored): run it once before mix-audio.py.

Usage: python3 store/reels/scripts/synth-sfx.py
Writes: sfx-mission.wav  (mission card lands: low hit + two rising notes)
        sfx-fail.wav     (mission failed: two falling notes over a soft low boom)
        sfx-check.wav    (objective ticked: a short two-note blip)
        sfx-complete.wav (mission complete: rising arpeggio + held chord)
        sfx-save.wav     (saved / checkpoint: soft two-note chime)
        sfx-bubble.wav   (reel 4: a speech bubble pops up — a short rising "bloop")
        sfx-boing.wav    (reel 4: the cartoon arm stretches out — a springy twang with decaying vibrato)
        sfx-boing-back.wav (reel 4: the arm springs back — shorter, falling)
        sfx-confetti.wav (reel 4: confetti — a soft paper pop and a scatter of high pentatonic pings)
        sfx-blip.wav     (reel 6: one subtitle letter typing — a tiny soft-square tick; the cue sheet varies its pitch with "rate")
        sfx-step.wav     (reel 6 v3: one soft footstep on the alley pavement — a low-passed scuff over a small low thump)
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
OUT = Path(__file__).resolve().parents[1] / "assets" / "audio"


def t(dur):
    return np.arange(int(dur * SR)) / SR


def env(n, attack=0.004, release=0.08, hold=None):
    """Linear attack, then exponential decay with time constant `release`."""
    x = np.arange(n) / SR
    a = np.clip(x / attack, 0, 1)
    d = np.exp(-np.maximum(x - (hold or attack), 0) / release)
    return a * d


def note(freq, dur, kind="sine", release=0.08, attack=0.004, detune=0.0):
    x = t(dur)
    ph = 2 * np.pi * freq * x
    if kind == "sine":
        w = np.sin(ph)
    elif kind == "soft-square":  # odd harmonics, rolled off: a rounded "chip" tone without harshness
        w = sum(np.sin(k * ph) / k ** 1.6 for k in (1, 3, 5, 7))
    elif kind == "bell":  # inharmonic partials decaying faster as they go up
        w = (np.sin(ph) + 0.45 * np.sin(2.76 * ph) * np.exp(-x / 0.08) + 0.25 * np.sin(5.4 * ph) * np.exp(-x / 0.04))
    if detune:
        w = w + np.sin(2 * np.pi * freq * (1 + detune) * x)
    return w * env(len(x), attack, release)


def boom(dur, f0=90, f1=42, release=0.25):
    x = t(dur)
    f = f1 + (f0 - f1) * np.exp(-x / 0.06)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.003, release)


def noise_hit(dur, release=0.05, cutoff=2500):
    rng = np.random.default_rng(7)
    n = rng.standard_normal(int(dur * SR))
    k = np.exp(-2 * np.pi * cutoff / SR)  # one-pole lowpass
    y = np.empty_like(n)
    acc = 0.0
    for i, v in enumerate(n):
        acc = (1 - k) * v + k * acc
        y[i] = acc
    return y * env(len(y), 0.001, release)


def sweep(dur, f0, f1, tau, release, attack=0.002, vib=0.0, vib_rate=0.0, vib_tau=0.2, harm=0.0):
    """Sine gliding from f0 toward f1 (time constant tau), optional decaying vibrato and 2nd harmonic."""
    x = t(dur)
    f = f1 + (f0 - f1) * np.exp(-x / tau) + vib * np.exp(-x / vib_tau) * np.sin(2 * np.pi * vib_rate * x)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + harm * np.sin(2 * ph)) * env(len(x), attack, release)


def seq(parts, total):
    """parts: (start_s, signal, gain_db)"""
    y = np.zeros(int(total * SR))
    for at, s, g in parts:
        i = int(at * SR)
        s = s[: len(y) - i]
        y[i : i + len(s)] += s * 10 ** (g / 20)
    return y


def write(name, y):
    y = y / (np.abs(y).max() + 1e-9) * 0.7
    fade = int(0.01 * SR)
    y[-fade:] *= np.linspace(1, 0, fade)
    path = OUT / f"{name}.wav"
    pcm = (np.clip(y, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", str(path)],
                   input=pcm, check=True)
    print("wrote", path.relative_to(OUT.parents[1]), f"{len(y) / SR:.2f}s")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    C5, E5, G5, A5, C6, E6, G4, Eb4, C4 = 523.25, 659.26, 783.99, 880.0, 1046.5, 1318.5, 392.0, 311.13, 261.63
    write("sfx-mission", seq([
        (0.0, boom(0.45, 110, 48, 0.18), -2), (0.0, noise_hit(0.12, 0.03, 1800), -12),
        (0.05, note(G4, 0.16, "soft-square", 0.05), -9), (0.15, note(C5, 0.30, "soft-square", 0.12), -8),
    ], 0.6))
    write("sfx-fail", seq([
        (0.0, note(G4, 0.24, "soft-square", 0.09, detune=0.006), -6),
        (0.18, note(Eb4, 0.55, "soft-square", 0.22, detune=0.008), -5),
        (0.18, boom(0.7, 70, 36, 0.3), -4),
    ], 0.85))
    write("sfx-check", seq([
        (0.0, note(E6, 0.07, "sine", 0.03), -4), (0.055, note(G5 * 2, 0.12, "sine", 0.05), -3),
    ], 0.2))
    write("sfx-complete", seq(
        [(i * 0.075, note(f, 0.25, "soft-square", 0.09), -8) for i, f in enumerate((C5, E5, G5, C6))]
        + [(0.3, note(f, 1.1, "sine", 0.45, attack=0.01, detune=0.004), -9) for f in (C5, E5, G5, C6)]
        + [(0.3, note(C6 * 2, 0.6, "bell", 0.2), -16)],
        1.5))
    write("sfx-save", seq([
        (0.0, note(A5, 0.35, "bell", 0.14), -4), (0.11, note(E6, 0.5, "bell", 0.22), -5),
    ], 0.7))
    write("sfx-bubble", seq([
        (0.0, sweep(0.14, 330, 820, 0.03, 0.045), 0), (0.0, noise_hit(0.03, 0.006, 3500), -22),
    ], 0.16))
    write("sfx-boing", seq([
        (0.0, sweep(0.6, 150, 300, 0.07, 0.28, vib=55, vib_rate=13, vib_tau=0.3, harm=0.35), 0),
    ], 0.62))
    write("sfx-boing-back", seq([
        (0.0, sweep(0.35, 330, 170, 0.08, 0.14, vib=35, vib_rate=15, vib_tau=0.18, harm=0.3), 0),
    ], 0.37))
    rng = np.random.default_rng(7)
    penta = (C6, 1174.7, E6, 1568.0, 1760.0, C6 * 2, 2349.3, E6 * 2)
    write("sfx-confetti", seq(
        [(0.0, noise_hit(0.09, 0.03, 4200), -6), (0.0, sweep(0.08, 900, 2400, 0.02, 0.03), -14)]
        + [(0.03 + 0.05 * i + 0.03 * rng.random(), note(penta[rng.integers(len(penta))], 0.22, "bell", 0.12), -11 - 1.2 * i)
           for i in range(9)],
        0.8))
    write("sfx-blip", seq([(0.0, note(A5, 0.05, "soft-square", 0.016, attack=0.002), 0)], 0.06))
    write("sfx-step", seq([
        (0.0, noise_hit(0.10, 0.022, 900), 0), (0.0, boom(0.09, 130, 70, 0.025), -7), (0.012, noise_hit(0.05, 0.012, 2600), -16),
    ], 0.12))


if __name__ == "__main__":
    main()

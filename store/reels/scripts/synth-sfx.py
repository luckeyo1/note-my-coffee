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
  reel 6, open-world radio sound (with scripts/synth-gfunk.py; generic genre sounds, none taken from a game):
        sfx-radio.wav    (cut: a car radio retuning — a short burst of band-limited static with a falling whistle)
        sfx-hud.wav      (a new objective: a low two-note synth "bwong")
        sfx-objdone.wav  (objective done / a value filled in: a quick bright three-note pluck)
        sfx-drop.wav     (the sour face: a comic falling "womp"; sfx-drop, -horn and -impact are out of the current cue sheet)
        sfx-cicada.wav   (summer alley: two cicadas buzzing, 4.6 s)
        sfx-scooter.wav  (a delivery scooter passing in the street, 2.4 s)
        sfx-horn.wav     (a distant car horn, two taps)
        sfx-stinger.wav  (mission complete: 808 hits under three synth-brass stabs iv9 – V7♯9 – i9 and a rising whistle)
        sfx-impact.wav   (CTA: a long 808 boom and a splash)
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


def band(x, lo=None, hi=None, order=2):
    """Zero-phase Butterworth-shaped band-limit through the FFT."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = np.ones_like(f)
    if hi:
        h /= np.sqrt(1 + (f / hi) ** (2 * order))
    if lo:
        h /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x) * h, n=len(x))


def synth(freqs, dur, fc0=3000, fc1=600, tau=0.08, release=0.3, attack=0.006, wave="saw", detune=0.006, hold=None):
    """Additive saw / square voices (each note three detuned voices) through a falling low-pass: brass stabs, synth blips."""
    x = t(dur)
    fc = fc1 + (fc0 - fc1) * np.exp(-x / tau)
    y = np.zeros_like(x)
    for f0 in freqs:
        for dt in (-detune, 0.0, detune):
            f = f0 * (1 + dt)
            ph = 2 * np.pi * f * x + np.random.default_rng(int(f)).random() * 6.28
            for k in range(1, 24, 2 if wave == "square" else 1):
                if k * f > 16000:
                    break
                y += np.sin(k * ph) / k / np.sqrt(1 + (k * f / fc) ** 4)
    return y * env(len(x), attack, release, hold)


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

    # ── reel 6: open-world radio sound ──
    m = lambda n: 440.0 * 2 ** ((n - 69) / 12)
    rng = np.random.default_rng(6)
    x = t(0.45)
    stat = band(rng.standard_normal(len(x)), 700, 4800) * (np.clip(x / 0.03, 0, 1) * np.exp(-np.maximum(x - 0.08, 0) / 0.1))
    crackle = (rng.random(len(x)) < 0.004) * rng.standard_normal(len(x)) * 3 * np.exp(-x / 0.25)
    whistle = sweep(0.45, 2900, 650, 0.12, 0.16) * 0.25
    write("sfx-radio", stat + band(crackle, 1500) + whistle)
    write("sfx-hud", seq([
        (0.0, synth([m(41), m(53)], 0.16, 2200, 300, 0.05, 0.06, wave="square"), -2),
        (0.09, synth([m(48), m(60)], 0.42, 2600, 320, 0.07, 0.18, wave="square"), 0),
        (0.0, boom(0.3, 95, 55, 0.12), -8),
    ], 0.55))
    write("sfx-objdone", seq([
        (0.0, synth([m(80)], 0.12, 5000, 900, 0.03, 0.05, wave="square"), -3),
        (0.055, synth([m(84)], 0.12, 5000, 900, 0.03, 0.05, wave="square"), -3),
        (0.11, synth([m(89)], 0.36, 5500, 900, 0.05, 0.14, wave="square"), -1),
        (0.11, note(m(89) * 2, 0.3, "bell", 0.1), -16),
    ], 0.5))
    write("sfx-drop", seq([
        (0.0, sweep(0.6, 230, 48, 0.16, 0.24, vib=10, vib_rate=7, vib_tau=0.35, harm=0.45), 0),
    ], 0.62))
    x = t(4.6)
    def cicada(lo, hi, rate, syll, seed):
        r = np.random.default_rng(seed)
        b = band(r.standard_normal(len(x)), lo, hi, order=3)
        puls = (0.5 + 0.5 * np.sin(2 * np.pi * rate * x)) ** 3
        syl = 0.55 + 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * syll * x - 1.0)) ** 2 if syll else 1.0
        return b * (0.3 + 0.7 * puls) * syl
    swell = np.clip(x / 0.6, 0, 1) * np.clip((4.6 - x) / 0.35, 0, 1) * (1 + 0.15 * np.sin(2 * np.pi * 0.6 * x))
    write("sfx-cicada", (cicada(4300, 6800, 38, 3.4, 1) + 0.6 * cicada(5600, 8200, 31, 0, 2)) * swell)
    x = t(2.4)
    dop = 1 + 0.055 * np.tanh(-(x - 1.1) / 0.22)
    fr = 104 * dop
    ph = 2 * np.pi * np.cumsum(fr) / SR
    near = 1 / np.sqrt(0.12 + 1.6 * (x - 1.1) ** 2)
    near /= near.max()
    fc = 700 + 3800 * near
    eng = sum(np.sin(k * ph + rng.random() * 6.28) / k ** 0.85 / np.sqrt(1 + (k * fr / fc) ** 4) for k in range(1, 40))
    rasp = band(rng.standard_normal(len(x)), 300, 5000) * (0.5 + 0.5 * np.sin(ph)) * 0.35
    write("sfx-scooter", (eng + rasp) * near * np.clip(x / 0.3, 0, 1) * np.clip((2.4 - x) / 0.4, 0, 1))
    honk = lambda d: synth([415.3, 523.25], d, 2400, 1700, 0.2, 0.03, attack=0.01, wave="square", detune=0.002, hold=d - 0.03)
    write("sfx-horn", band(seq([(0.0, honk(0.11), 0), (0.2, honk(0.3), 0)], 0.6), 250, 2200))
    brass = lambda ns, d, rel: synth([m(n) for n in ns], d, 3800, 700, 0.07, rel, attack=0.008)
    write("sfx-stinger", seq([
        (0.0, boom(0.5, 120, 46, 0.2), -1), (0.0, brass([58, 61, 65, 72], 0.22, 0.09), -6),
        (0.24, boom(0.4, 120, 49, 0.16), -4), (0.24, brass([64, 67, 70, 75], 0.22, 0.09), -6),
        (0.48, boom(1.2, 125, 44, 0.42), 0), (0.48, brass([53, 68, 72, 75, 79], 1.3, 0.5), -5),
        (0.48, band(rng.standard_normal(int(1.3 * SR)), 3800) * env(int(1.3 * SR), 0.002, 0.45), -15),
        (0.55, sweep(1.25, m(72), m(89), 0.16, 0.5, attack=0.03, vib=18, vib_rate=5.6, vib_tau=2.0, harm=0.15), -13),
    ], 1.95))
    write("sfx-impact", seq([
        (0.0, boom(1.5, 130, 43, 0.55), 0), (0.0, noise_hit(0.08, 0.02, 5000), -10),
        (0.0, band(rng.standard_normal(int(1.4 * SR)), 4200) * env(int(1.4 * SR), 0.002, 0.5), -14),
    ], 1.6))


if __name__ == "__main__":
    main()

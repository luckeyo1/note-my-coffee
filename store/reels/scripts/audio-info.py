"""Look inside the downloaded audio before writing cue sheets: length, loudness over time, and for music
an estimated tempo with beat times (to pick a `from` that puts a beat on the end card).

Usage: python3 store/reels/scripts/audio-info.py [files...]   (default: every file in assets/audio/)
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 22050
ROOT = Path(__file__).resolve().parents[1]


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def envelope(x, step):
    n = len(x) // step
    r = np.sqrt((x[: n * step].reshape(n, step) ** 2).mean(axis=1) + 1e-12)
    return 20 * np.log10(r)


def tempo(x):
    """Spectral-flux onsets at ~11.6 ms hops, autocorrelation over 70–160 BPM."""
    hop, win = 256, 1024
    n = (len(x) - win) // hop
    if n < 200:
        return None, []
    frames = np.lib.stride_tricks.sliding_window_view(x, win)[::hop][:n] * np.hanning(win)
    mag = np.log1p(np.abs(np.fft.rfft(frames, axis=1)))
    flux = np.maximum(np.diff(mag, axis=0), 0).sum(axis=1)
    flux = (flux - flux.mean()) / (flux.std() + 1e-9)
    fps = SR / hop
    ac = np.correlate(flux, flux, "full")[len(flux) - 1 :]
    lags = np.arange(int(fps * 60 / 160), int(fps * 60 / 70))
    i = lags[np.argmax(ac[lags])]
    a, b, c = ac[i - 1], ac[i], ac[i + 1]
    lag = i + 0.5 * (a - c) / (a - 2 * b + c + 1e-12)  # parabolic peak: sub-frame beat period
    bpm = 60 * fps / lag
    # beat phase: offset whose comb of beats collects the most flux
    comb = lambda p: np.round(p + np.arange(0, (len(flux) - p) / lag) * lag).astype(int)
    phase = max(range(int(lag)), key=lambda p: flux[np.minimum(comb(p), len(flux) - 1)].sum())
    # flux[k] compares frames k and k+1; calibrated on a click track, the onset is one window later
    beats = (comb(phase) + 1) * hop / SR + win / SR
    return bpm, beats


def main():
    files = [Path(a) for a in sys.argv[1:]] or sorted(p for p in (ROOT / "assets" / "audio").glob("*.*"))
    for f in files:
        x = load(f)
        dur = len(x) / SR
        env = envelope(x, SR // 2)
        print(f"\n{f.name}: {dur:.2f} s, peak {20 * np.log10(np.abs(x).max() + 1e-12):.1f} dBFS")
        print("  RMS dB every 0.5 s: " + " ".join(f"{v:.0f}" for v in env[:120]))
        if f.stem.startswith("bgm") or dur >= 30:
            bpm, beats = tempo(x)
            if bpm:
                print(f"  tempo ~{bpm:.1f} BPM (beat {60 / bpm:.3f} s); beats: " + " ".join(f"{b:.2f}" for b in beats[:48]))


if __name__ == "__main__":
    main()

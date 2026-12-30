"""Reel 13: the guitar background with light percussion of our own → assets/audio/bgm-warmguitar-fit.wav

The song (Pixabay "Warm And Soft Guitar", Alex Kizenkov, 1:38, guitars only) is a straight 95 BPM: a beat 0.63158 s, a bar
2.52632 s. The attacks fall 30 ms before 0.06 s + the grid on the beats and 8 ms before it between them (folded over ten bars), so
bar 0 starts at 0.030 s. The last chord is on bar 36 and rings for a good second.

The reel opens on bar 19, so that last chord falls on the reel's bar 17. On top: a soft kick, finger snaps on 2 and 4 and a shaker,
all synthesized here. They thin out for the tamper's click (bars 7.5-8) and rest for the latte (bar 13), and end with the chord.

usage: python3 store/reels/scripts/fit-warmguitar.py   (needs assets/audio/bgm-warmguitar.mp3, see audio/CREDITS.md)
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/audio/bgm-warmguitar.mp3"
OUT = ROOT / "assets/audio/bgm-warmguitar-fit.wav"

BEAT = 60 / 95
BAR = 4 * BEAT
BAR0 = 0.030                 # bar 0's first attack, in the file
FIRST, LAST = 19, 36         # the song's bar at the reel's start; the bar of the last chord
LATE = 0.018                 # the song's own off-beats lie this much behind the grid; the shaker's do too
rng = np.random.default_rng(13)


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(np.fft.rfft(x) * h, len(x))


def kick():
    t = np.arange(int(0.26 * SR)) / SR
    f = 47 + 70 * np.exp(-t / 0.028)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.085)
    x += 0.10 * band(rng.standard_normal(len(t)), 900, 3500) * np.exp(-t / 0.006)
    x *= np.minimum(1, t / 0.002) * np.minimum(1, (t[-1] - t) / 0.03)
    return np.stack([x, x], 1) / np.abs(x).max()


def snap():
    t = np.arange(int(0.24 * SR)) / SR
    left, right = [], []
    for side, d in ((left, 0.0), (right, 0.0007)):
        x = np.zeros(len(t))
        for at, g, tau in ((0, .45, .003), (0.009 + d, 1, .011), (0.030 + d, .16, .045)):      # the slide, the finger, the room
            u = np.maximum(0, t - at)
            x += g * (t >= at) * np.exp(-u / tau) * band(rng.standard_normal(len(t)), 1500, 4200)
        u = np.maximum(0, t - 0.009)
        x += 0.8 * (t >= 0.009) * np.sin(2 * np.pi * 2150 * u) * np.exp(-u / 0.006)
        side.append(x)
    y = np.stack([left[0], right[0]], 1)
    return y / np.abs(y).max()


def shake(length):
    t = np.arange(int(length * SR)) / SR
    env = np.sin(np.pi * np.clip(t / length, 0, 1) ** 0.6) ** 2
    y = np.stack([band(rng.standard_normal(len(t)), 5500, 12500) for _ in range(2)], 1) * env[:, None]
    return y / np.abs(y).max()


def main():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{BAR0 + FIRST * BAR:.5f}", "-i", str(SRC), "-ac", "2", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    song = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    drums = np.zeros_like(song)

    def put(clip, bar, gain, lead=0.0, late=0.0):
        i = max(0, round((bar * BAR - lead + late) * SR))
        n = min(len(clip), len(drums) - i)
        drums[i:i + n] += clip[:n] * gain

    k, s = kick(), [snap() for _ in range(4)]
    end = LAST - FIRST
    rest = lambda b: 7.5 <= b < 8 or 13 <= b < 14
    for bar in range(end):
        soft = 0.75 if bar < 4 or bar >= 14 else 1.0                                 # the tour and the app: lighter than the steps
        for b, g in ((0, 1), (0.625, 0.55), (0.75, 0)):
            if g and not rest(bar + b) and (bar >= 1 or b == 0):
                put(k, bar + b, 0.50 * g * soft)
        for j, b in enumerate((0.25, 0.75)):
            if not rest(bar + b):
                put(s[(2 * bar + j) % 4], bar + b, 0.44 * (0.92 if j == 0 else 1), lead=0.009)
        for q in range(16):
            b = bar + q / 16
            if rest(b) or bar < 1 or (bar < 4 or bar >= 14) and q % 2:
                continue
            g = (0.15, 0.065, 0.125, 0.075)[q % 4] * (1 + 0.12 * rng.standard_normal())
            put(shake(0.075 if q % 2 == 0 else 0.055), b, g * soft, lead=0.022, late=LATE if q % 4 else 0)
    put(k, end, 0.42)
    y = song * 0.86 + drums
    y /= max(1, np.abs(y).max() / 0.97)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-c:a", "pcm_s16le", str(OUT)], input=y.astype(np.float32).tobytes(), check=True)
    db = lambda z: 20 * np.log10(np.sqrt((z ** 2).mean()) + 1e-9)
    mid = slice(int(9 * BAR * SR), int(13 * BAR * SR))
    print(f"wrote {OUT.name}  {len(y) / SR:.2f} s · last chord at {end * BAR:.2f} s · bars 9-13: guitar {db(song[mid] * .86):.1f} dB, percussion {db(drums[mid]):.1f} dB, peak {np.abs(y).max():.2f}")


if __name__ == "__main__":
    main()

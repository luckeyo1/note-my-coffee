"""Reel 10: fit the funk background to the reel → assets/audio/bgm-funk-fit.wav

The song (Pixabay "Upbeat Funk Groove", AlexGuz, 1:42) is a straight 140 BPM: a beat 0.42857 s, a bar 1.71429 s, the kick on 1,
the snare on 2 and 4 (drums folded on two bars). A fill leads into bar 0 (the kick at 1.094 s). Bars 0-23 are the groove, bars
24-31 drop to about -3.5 dB with the highs gone, the groove is back at bar 32 (55.95 s), bars 56-57 are the quiet outro and the
last note is on bar 58 (100.52 s), rung out by 101.2 s.

The reel opens on bar 0, so the breakdown falls on the second half of the shot (41.1 s) and the groove comes back as the app
rises (54.9 s). The end card is on the reel's bar 36, and there the song jumps to its own outro (bar 56), so it ends on its last
note instead of a fade. The harmony turns over every two bars, and 36 and 56 are both even. The jump is a 12 ms equal-power
crossfade that ends 4 ms before the kick.

usage: python3 store/reels/scripts/fit-funk.py   (needs assets/audio/bgm-funk.mp3, see audio/CREDITS.md)
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/audio/bgm-funk.mp3"
OUT = ROOT / "assets/audio/bgm-funk-fit.wav"

BAR = 4 * 60 / 140
KICK0 = 1.094            # bar 0's kick, in the file
LEAD = 0.006             # the reel starts this much before it
JUMP, OUTRO = 36, 56     # the reel's bar where the song jumps, and the song's bar it jumps to
XF, PRE = 0.012, 0.004


def main():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SRC), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2)
    at = lambda s: round(s * SR)
    n = at(XF)
    a, b = at(KICK0 + JUMP * BAR - PRE), at(KICK0 + OUTRO * BAR - PRE)
    u = np.linspace(0, np.pi / 2, n, dtype=np.float32)[:, None]
    y = np.concatenate([x[at(KICK0 - LEAD):a - n], x[a - n:a] * np.cos(u) + x[b - n:b] * np.sin(u), x[b:]])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-c:a", "pcm_s16le", str(OUT)], input=y.astype(np.float32).tobytes(), check=True)
    print(f"wrote {OUT}  ({len(y) / SR:.2f} s; outro at {JUMP * BAR + LEAD:.3f} s)")


if __name__ == "__main__":
    main()

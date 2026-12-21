"""Reel 9: make the bossa nova background two bars longer → assets/audio/bgm-bossa-fit.wav

The song (Pixabay "Morning Jazz Bossa Nova Podcast Coffee", Denis-Pavlov-Music, 78 BPM, a bar 3.077 s, bar 1 at 0.865 s)
opens with four bars that alternate D and E (bass D–A / E–B, chroma of bars 3–4 vs 1–2: 0.99), then a falling transition
(bars 5–8) into a new section at bar 9 (25.48 s). The reel puts bar 1 at 0 s and wants bar 9 under the end card. With the
full tamping and a longer extraction the footage grew by 8 beats (26 → 34), so bars 3–4 are played twice:
1, 2, 3, 4, 3, 4, 5, ... and bar 9 lands on beat 40 (30.77 s) of the reel.

The splice is the jump from the end of bar 4 back to the end of bar 2 (both E, chroma 0.96), exactly 8 beats (6.1538 s).
Measured against a strict 78 BPM grid the playing sits at -5 ms in bar 4 and -2 ms in bar 3, so the beat carries straight
across. A 30 ms equal-power crossfade ends before bar 5's first attack (13.152 s, 21 ms early) and 30 ms before bar 3's
(7.017 s), so neither attack is cut.

usage: python3 store/reels/scripts/fit-bossa.py   (needs assets/audio/bgm-bossa.mp3, see audio/CREDITS.md)
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/audio/bgm-bossa.mp3"
OUT = ROOT / "assets/audio/bgm-bossa-fit.wav"

B = 60 / 78
LOOP = 8 * B          # two bars back
CUT = 13.140          # end of the crossfade, in the file (bar 5 grid 13.1727, its first attack at 13.152)
XF = 0.030


def main():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SRC), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2)
    n_xf = round(XF * SR)
    a = round(CUT * SR)                      # outgoing ends here
    b = round((CUT - LOOP) * SR)             # incoming starts here (the same place two bars earlier)
    u = np.linspace(0, np.pi / 2, n_xf, dtype=np.float32)[:, None]
    mix = x[a - n_xf:a] * np.cos(u) + x[b - n_xf:b] * np.sin(u)
    y = np.concatenate([x[:a - n_xf], mix, x[b:]])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-c:a", "pcm_s16le", str(OUT)], input=y.astype(np.float32).tobytes(), check=True)
    print(f"wrote {OUT}  ({len(y) / SR:.2f} s; bar 9 at {25.4804 + LOOP:.3f} s in the file = reel {25.4804 + LOOP - 0.865:.3f} s)")


if __name__ == "__main__":
    main()

"""Reel 7: fit the Pixabay track "Jingle Joy" (LP-Studio-music) to the reel's cut grid → assets/audio/bgm-jinglejoy-fit.wav

The song is a C-major pizzicato swing at ~173 BPM, 4 beats a bar, one bar = 1.387 s (downbeats found with madmom's
RNN downbeat tracker, then moved to the nearest onset peak). The reel cuts on a 0.5 s grid (120 BPM), so:

- time-stretch with the pitch kept (ffmpeg rubberband) by 1.5 / 1.387 → every bar lasts exactly 1.5 s (160 BPM), and
  bar lines fall on 1.5 · 3.0 · 6.0 · 7.5 · 10.5 · 12.0 · 15.0 · 16.5 · 19.5 · 24.0 · 27.0 s; the cuts at x.0 / x.5 in between land
  on the swung "and" of beat 3 (2/3 of a beat before beat 4), the usual push in swing.
- reel 0–21.0 s plays the song from bar 2 (2.926 s, the last quiet intro bar): bar 3 gets louder at 1.5 s (first mess),
  the theme starts at 3.0 s (right after the first stare), bar 12's bells at 15.0 s ("어제 값이 채워졌다").
- reel 21.0–30.0 s jumps to bar 40 (55.618 s). Bars 16 and 40 carry the same chords beat for beat (chroma 0.95–1.00) and bars 15
  and 39 too, so the jump only skips the bridge; a 30 ms equal-power crossfade ends 10 ms before the downbeat so its attack
  stays whole. Then the song's own ending: cadence (bar 42) at 24.0 s just after the clink, last phrase at 25.5 s, the held chord
  under the end card, and the final hit (bar 45) at 28.5 s, rung out by 29.3 s.

The three stares (2.5–3.0, 5.5–6.0, 9.0–10.5 s) are muted in the cue sheet (bgm spans), not here.

usage: python3 store/reels/scripts/fit-jinglejoy.py   (needs assets/audio/bgm-jinglejoy.mp3, see audio/CREDITS.md)
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/audio/bgm-jinglejoy.mp3"
OUT = ROOT / "assets/audio/bgm-jinglejoy-fit.wav"

BAR = 1.3869                      # s per bar in the file (least-squares fit over all 46 downbeats, max deviation 29 ms)
TEMPO = BAR / 1.5                 # rubberband tempo: < 1 is slower; file seconds per output second
BAR2, BAR40 = 2.926, 55.618       # downbeats in the file (s)
EDIT, LENGTH = 21.0, 30.0         # reel seconds
XF, XF_LEAD = 0.030, 0.010        # crossfade length and how far before the downbeat it ends


def stretched():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SRC), "-af", f"aresample={SR},rubberband=tempo={TEMPO:.6f}",
                          "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)


def main():
    x = stretched()
    at = lambda t_file: int(round(t_file / TEMPO * SR))   # file time → sample in the stretched audio
    n_edit, n_len = int(EDIT * SR), int(LENGTH * SR)
    xf, lead = int(XF * SR), int(XF_LEAD * SR)
    a = x[at(BAR2): at(BAR2) + n_edit]                                      # reel 0 → EDIT
    b0 = at(BAR40) - lead - xf                                              # bar 40 starts at EDIT
    b = x[b0: b0 + (n_len - (n_edit - lead - xf))]
    out = np.zeros((n_len, 2), dtype=np.float32)
    out[: len(a)] = a
    s = n_edit - lead - xf                                                  # crossfade start (reel samples)
    w = np.linspace(0, np.pi / 2, xf, dtype=np.float32)[:, None]
    out[s: s + xf] = a[s: s + xf] * np.cos(w) + b[:xf] * np.sin(w)
    out[s + xf: s + len(b)] = b[xf: n_len - s]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le",
                    str(OUT)], input=out.tobytes(), check=True)
    print(f"wrote {OUT.relative_to(ROOT)}  {LENGTH:.1f} s, tempo {TEMPO:.5f}, edit at {EDIT} s (bar 2 → bar 40)")


if __name__ == "__main__":
    main()

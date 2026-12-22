"""Mix background music + sound effects onto a rendered reel, from a cue sheet.

Usage:
  python3 store/reels/scripts/mix-audio.py audio/cues-barista.json            # writes the cue sheet's "out"
  python3 store/reels/scripts/mix-audio.py audio/cues-barista.json --plot sheet.png
  python3 store/reels/scripts/mix-audio.py audio/cues-barista.json --src DIR  # audio files from another folder

Paths in the cue sheet are relative to store/reels. Audio files are looked up by name in assets/audio/
(any extension: whoosh.mp3, whoosh.wav ...). They are Pixabay downloads and are not committed: Pixabay's
license allows them inside a finished video but not redistributed as files. See audio/CREDITS.md.

Cue sheet:
  { "video": "out/x.mp4",            # rendered reel (its video stream is copied; any audio is replaced)
    "out":   "out/x.mp4",            # may be the same file
    "duration": 22.5,
    "master": { "lufs": -14, "tp": -1.5 },   # optional "aac": "256k" (default 192k; drum hits overshoot less)
    "bgm": { "src": "bgm-barista", "from": 12.0, "gain": 0, "fadeIn": 0.2, "fadeOut": 1.7,
             "duck": 4, "duckThreshold": -34 },
    "cues": [ { "src": "whoosh", "at": 4.75, "gain": -16, "align": "peak", "note": "phone away" }, ... ] }

Cue fields: src, at (s in the reel), from (s in the file), dur (s of the file to use),
level (dBFS: the clip's loudest 100 ms is set to this, so files recorded at very different volumes
mix by the numbers in the sheet), gain (extra dB on top), fadeIn / fadeOut (s),
align ("start" | "peak": the loudest 20 ms lands on `at`), trim (skip the file's leading silence so
the sound starts on the frame; true = 30 dB below the clip's peak, or a number of dB),
rate (playback speed, also shifts pitch), lowpass / highpass (Hz), note (ignored; what it is for).
For "bgm", level sets the median loudness (400 ms windows) of the part that is used. Two more bgm fields:
tempo (time-stretch factor with the pitch kept, via ffmpeg's rubberband filter: 0.9558 plays a 90 BPM song at
86 BPM; `from` stays in the file's own seconds), and spans: [{"from", "to" (s in the reel), "lowpass" (Hz),
"gain" (dB), "ramp" (s, default 0.05, centred on each edge), "note"}] to muffle or pull down the music over a
stretch of the reel (a phone screen, a card that plays its own sound); applied before ducking.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parents[1]


def find_src(name, src_dir):
    hits = sorted(p for p in src_dir.glob(name + ".*") if p.suffix.lower() in {".mp3", ".wav", ".flac", ".ogg", ".m4a"})
    if not hits:
        sys.exit(f"missing audio file: {src_dir}/{name}.* (see audio/CREDITS.md for where to get it)")
    return hits[0]


def decode(path, start=0.0, dur=None, rate=1.0, lowpass=None, highpass=None, tempo=1.0):
    """Decode to float32 stereo at SR. `rate` speeds up/slows down (pitch follows), like a tape;
    `tempo` stretches time with the pitch kept (rubberband)."""
    af = []
    if tempo != 1.0 and rate != 1.0:
        raise ValueError("give either rate (tape speed) or tempo (time-stretch), not both")
    if tempo != 1.0:
        rate = tempo  # file seconds consumed per output second
        af += [f"aresample={SR}", f"rubberband=tempo={tempo:.6f}"]
    elif rate != 1.0:
        af += [f"asetrate={SR * rate:.3f}", f"aresample={SR}"]
    if highpass:
        af.append(f"highpass=f={highpass}")
    if lowpass:
        af.append(f"lowpass=f={lowpass}")
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{start:.4f}"]
    if dur is not None:
        cmd += ["-t", f"{dur * rate:.4f}"]  # file seconds consumed; after asetrate the clip lasts `dur`
    cmd += ["-i", str(path), "-ac", "2", "-ar", str(SR)]
    if af:
        cmd += ["-af", ",".join(af)]
    cmd += ["-f", "f32le", "-"]
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def rms_db(x, win):
    """Per-window RMS in dBFS (mono sum), window `win` samples."""
    m = x.mean(axis=1)
    n = len(m) // win
    if n == 0:
        return np.array([-120.0])
    r = np.sqrt((m[: n * win].reshape(n, win) ** 2).mean(axis=1) + 1e-12)
    return 20 * np.log10(r)


def window_rms_db(x, win):
    """RMS in dBFS of every `win`-sample sliding window (mono sum), via a running sum of squares."""
    m = x.mean(axis=1).astype(np.float64) ** 2
    if len(m) <= win:
        return np.array([10 * np.log10(m.mean() + 1e-12)])
    c = np.concatenate([[0.0], np.cumsum(m)])
    return 10 * np.log10((c[win:] - c[:-win]) / win + 1e-12)


def to_level(x, target, how="max"):
    """Scale so the loudest 100 ms window (how="max") or the median 400 ms window (how="median") is `target` dBFS."""
    cur = window_rms_db(x, SR // 10).max() if how == "max" else np.median(window_rms_db(x, SR * 2 // 5)[:: SR // 20])
    return x * np.float32(10 ** ((target - cur) / 20))


def fades(x, fin, fout):
    n = len(x)
    if fin > 0:
        k = min(n, int(fin * SR))
        x[:k] *= np.linspace(0, 1, k, dtype=np.float32)[:, None] ** 2
    if fout > 0:
        k = min(n, int(fout * SR))
        x[n - k :] *= np.linspace(1, 0, k, dtype=np.float32)[:, None] ** 2
    return x


def place(bus, clip, at):
    i = int(round(at * SR))
    a, b = max(0, i), min(len(bus), i + len(clip))
    if b > a:
        bus[a:b] += clip[a - i : b - i]


def render_cue(c, src_dir, total):
    clip = decode(find_src(c["src"], src_dir), c.get("from", 0.0), c.get("dur"), c.get("rate", 1.0),
                  c.get("lowpass"), c.get("highpass"))
    if c.get("trim"):
        db = rms_db(clip, 240)  # 5 ms
        on = np.argmax(db > db.max() - (30 if c["trim"] is True else c["trim"]))
        clip = clip[on * 240 :]
    if "level" in c:
        clip = to_level(clip, c["level"])
    at = c["at"]
    if c.get("align") == "peak":
        db = rms_db(clip, 960)  # 20 ms
        at -= (np.argmax(db) * 960 + 480) / SR
    clip = fades(clip * np.float32(10 ** (c.get("gain", 0) / 20)), c.get("fadeIn", 0.0), c.get("fadeOut", 0.0))
    return clip, at


def envelope(x, attack=0.01, release=0.25):
    """Peak-follower envelope (linear) of a stereo signal, at 1 ms resolution, upsampled back."""
    hop = SR // 1000
    m = np.abs(x).max(axis=1)
    n = len(m) // hop
    blk = m[: n * hop].reshape(n, hop).max(axis=1)
    a, r = np.exp(-1 / (attack * 1000)), np.exp(-1 / (release * 1000))
    env = np.empty(n, dtype=np.float32)
    e = 0.0
    for i, v in enumerate(blk):
        e = a * e + (1 - a) * v if v > e else r * e + (1 - r) * v
        env[i] = e
    out = np.repeat(env, hop)
    return np.pad(out, (0, len(x) - len(out)), mode="edge")


def lowpass_fft(x, fc, order=2):
    """Zero-phase Butterworth-shaped low-pass through the FFT (no phase shift, so it crossfades cleanly)."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = (1 / np.sqrt(1 + (f / fc) ** (2 * order))).astype(np.float32)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * h[:, None], n=len(x), axis=0).astype(np.float32)


def apply_span(music, sp):
    """Crossfade the music into a low-passed and/or turned-down copy between sp["from"] and sp["to"]."""
    ramp = sp.get("ramp", 0.05)
    t = np.arange(len(music)) / SR
    w = np.clip(np.minimum(t - (sp["from"] - ramp / 2), (sp["to"] + ramp / 2) - t) / max(ramp, 1e-3), 0, 1)
    w = (0.5 - 0.5 * np.cos(np.pi * w)).astype(np.float32)[:, None]
    wet = lowpass_fft(music, sp["lowpass"]) if sp.get("lowpass") else music
    wet = wet * np.float32(10 ** (sp.get("gain", 0) / 20))
    return music * (1 - w) + wet * w


def mix(sheet, src_dir):
    total = int(round(sheet["duration"] * SR))
    sfx = np.zeros((total, 2), dtype=np.float32)
    placed = []
    for c in sheet["cues"]:
        clip, at = render_cue(c, src_dir, total)
        place(sfx, clip, at)
        placed.append((at, at + len(clip) / SR, c))
    music = np.zeros_like(sfx)
    b = sheet.get("bgm")
    if b:
        dur = sheet["duration"] - b.get("at", 0.0)
        clip = decode(find_src(b["src"], src_dir), b.get("from", 0.0), dur, tempo=b.get("tempo", 1.0))
        if "level" in b:
            clip = to_level(clip, b["level"], "median")
        clip = fades(clip * np.float32(10 ** (b.get("gain", 0) / 20)), b.get("fadeIn", 0.0), b.get("fadeOut", 0.0))
        place(music, clip, b.get("at", 0.0))
        for sp in b.get("spans", []):
            music = apply_span(music, sp)
        if b.get("duck"):
            env_db = 20 * np.log10(envelope(sfx) + 1e-9)
            depth = np.clip((env_db - b.get("duckThreshold", -34)) / 12, 0, 1)
            music *= (10 ** (-b["duck"] * depth / 20)).astype(np.float32)[:, None]
    return music, sfx, placed


def write_wav(path, x):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-c:a", "pcm_f32le", str(path)], input=x.astype(np.float32).tobytes(), check=True)


def loudnorm(wav_in, wav_out, lufs, tp):
    """Gain to `lufs` integrated, then a 4x-oversampled limiter so the true peak (after AAC) stays under `tp`.
    The limiter takes a little loudness off, so the gain is corrected once and the chain run again."""
    ceiling = 10 ** ((tp - 1.0) / 20)  # 1 dB of room for the AAC encoder's overshoot
    gain = lufs - measure(wav_in)["I"]
    for _ in range(2):
        flt = (f"volume={gain:.2f}dB,aresample={SR * 4},alimiter=limit={ceiling:.4f}:attack=1:release=60:level=false,"
               f"aresample={SR}")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav_in), "-af", flt, "-c:a", "pcm_f32le", str(wav_out)],
                       check=True)
        gain += lufs - measure(wav_out)["I"]


def measure(path):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    s = p.stderr[p.stderr.rindex("Summary:") :]
    pick = lambda key: float(s.split(key)[1].split()[0])
    return {"I": pick("I:"), "LRA": pick("LRA:"), "TP": pick("Peak:")}


def plot(path, music, sfx, placed, sheet):
    from PIL import Image, ImageDraw, ImageFont

    W, H, L = 2000, 520, 60
    dur = sheet["duration"]
    im = Image.new("RGB", (W, H), (22, 20, 18))
    d = ImageDraw.Draw(im)
    font = ImageFont.load_default()
    for f in ("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        try:
            font = ImageFont.truetype(f, 15)  # first one with Hangul for the cue notes
            break
        except OSError:
            pass
    X = lambda t: L + (W - L - 20) * t / dur
    for s in range(int(dur) + 1):
        d.line([(X(s), 30), (X(s), H - 20)], fill=(55, 50, 45))
        d.text((X(s) - 6, 8), str(s), fill=(170, 160, 150), font=font)

    def wave(x, top, h, color, label):
        db = rms_db(x, 480)
        lv = np.clip((db + 60) / 60, 0, 1)
        n = len(lv)
        for i in range(0, n, 2):
            xx = X(i * 480 / SR)
            d.line([(xx, top + h / 2 - lv[i] * h / 2), (xx, top + h / 2 + lv[i] * h / 2)], fill=color)
        d.text((6, top + h / 2 - 8), label, fill=(200, 190, 180), font=font)

    wave(music, 40, 120, (120, 160, 220), "BGM")
    wave(sfx, 170, 120, (230, 170, 90), "SFX")
    for i, (a, b, c) in enumerate(placed):
        y = 305 + (i % 9) * 22
        d.rectangle([X(a), y, max(X(b), X(a) + 3), y + 16], outline=(230, 170, 90))
        d.text((X(a) + 4, y), f"{c['src']} {c.get('note', '')}", fill=(240, 230, 220), font=font)
    im.save(path)


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    sheet_path = (ROOT / args[0]) if not Path(args[0]).is_absolute() else Path(args[0])
    sheet = json.loads(sheet_path.read_text())
    src_dir = Path(args[args.index("--src") + 1]) if "--src" in args else ROOT / "assets" / "audio"
    music, sfx, placed = mix(sheet, src_dir)
    master = sheet.get("master", {})
    with tempfile.TemporaryDirectory() as tmp:
        raw, norm = Path(tmp) / "mix.wav", Path(tmp) / "norm.wav"
        write_wav(raw, music + sfx)
        loudnorm(raw, norm, master.get("lufs", -14), master.get("tp", -1.5))
        video, out = ROOT / sheet["video"], ROOT / sheet["out"]
        tmp_out = Path(tmp) / "out.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-i", str(norm), "-map", "0:v:0", "-map", "1:a:0",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", master.get("aac", "192k"), "-ar", str(SR), "-t", str(sheet["duration"]),
                        "-movflags", "+faststart", str(tmp_out)], check=True)
        out.parent.mkdir(parents=True, exist_ok=True)
        tmp_out.replace(out) if tmp_out.stat().st_dev == out.parent.stat().st_dev else out.write_bytes(tmp_out.read_bytes())
        m = measure(out)
    shown = out.relative_to(ROOT) if out.is_relative_to(ROOT) else out
    print(f"wrote {shown}  integrated {m['I']} LUFS · true peak {m['TP']} dBFS · LRA {m['LRA']} LU · "
          f"{len(placed)} cues")
    if "--plot" in args:
        plot(args[args.index("--plot") + 1], music, sfx, placed, sheet)


if __name__ == "__main__":
    main()

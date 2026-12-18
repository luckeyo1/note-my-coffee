"""Reel 7: copy the app captures the reel shows (assets/shots-trend, 3x) to WebP at full capture size (assets/reel-trend).
The reel enlarges parts of these screens about 2.4x per CSS px, so they keep the capture's 3x pixels.
Usage: python3 store/reels/scripts/prep-trend.py   (after node store/reels/scripts/capture-trend.js)
"""
import json
from pathlib import Path
from PIL import Image

base = Path(__file__).resolve().parents[1] / "assets"
src, out = base / "shots-trend", base / "reel-trend"
out.mkdir(parents=True, exist_ok=True)
KEEP = ["log-yesterday", "rebrew-toast", "rebrew", "timer-ready", "timer-010", "timer-060", "summary"]
for name in KEEP:
    Image.open(src / f"{name}.png").convert("RGB").save(out / f"{name}.webp", quality=90, method=6)
rects = json.loads((src / "rects.json").read_text())
rects["timerText"] = {k: v for k, v in rects["timerText"].items() if k in ("10", "60")}  # only the two frames the reel shows
(out / "rects.json").write_text(json.dumps(rects, ensure_ascii=False, indent=1))
print("wrote", len(KEEP), "screens to", out)

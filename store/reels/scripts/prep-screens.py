"""Downscale the 3x app captures (assets/shots) to reel-sized WebP (assets/reel, 720px wide).
The phone screen in the reel is 576px wide, so 720px keeps text crisp with a little zoom headroom.
Usage: python3 store/reels/scripts/prep-screens.py
"""
from pathlib import Path
from PIL import Image

base = Path(__file__).resolve().parents[1] / "assets"
out = base / "reel"
out.mkdir(parents=True, exist_ok=True)
for f in sorted((base / "shots").glob("*.png")):
    im = Image.open(f).convert("RGB")
    w = 720
    h = round(im.height * w / im.width)
    im.resize((w, h), Image.LANCZOS).save(out / (f.stem + ".webp"), quality=90, method=6)
print("wrote", len(list(out.glob("*.webp"))), "files to", out)

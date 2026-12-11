"""Downscale the 3x app captures (assets/shots) to reel-sized WebP (assets/reel, 720px wide).
The phone screen in the reel is 576px wide, so 720px keeps text crisp with a little zoom headroom.
z-*.png are small zoom crops the reel enlarges: they keep their full 3x size.
Usage: python3 store/reels/scripts/prep-screens.py [srcDir outDir]   (default: shots reel; reel 2: shots-barista reel-barista; reel 5: shots-service reel-service)
"""
import shutil
import sys
from pathlib import Path
from PIL import Image

base = Path(__file__).resolve().parents[1] / "assets"
src_name, out_name = (sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else ("shots", "reel")
src = base / src_name
out = base / out_name
out.mkdir(parents=True, exist_ok=True)
if (src / "rects.json").exists():
    shutil.copy(src / "rects.json", out / "rects.json")  # element rects for the highlight rings
for f in sorted(src.glob("*.png")):
    im = Image.open(f).convert("RGB")
    w = im.width if f.stem.startswith("z-") else 720  # z-*: zoom crops, kept at the capture's 3x
    h = round(im.height * w / im.width)
    im.resize((w, h), Image.LANCZOS).save(out / (f.stem + ".webp"), quality=90, method=6)
print("wrote", len(list(out.glob("*.webp"))), "files to", out)

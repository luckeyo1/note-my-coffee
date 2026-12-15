"""Crop the photo-only region out of the real share cards (store/android/src/photos/real-*.webp).
The cards carry a header chip at the top and a text panel at the bottom; the band between is pure photo.
Usage: python3 store/reels/scripts/prep-photos.py
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[3]
src = root / "store/android/src/photos"
out = root / "store/reels/assets/photos"
out.mkdir(parents=True, exist_ok=True)
for i in range(1, 5):
    im = Image.open(src / f"real-{i}.webp").convert("RGB")
    band = im.crop((0, 100, 1080, 770))
    band.resize((720, 447)).save(out / f"raw-{i}.jpg", quality=82)   # logbook thumbnails
    band.save(out / f"rawhq-{i}.jpg", quality=92)                      # full-width use in the reel
    print("wrote", out / f"raw-{i}.jpg")

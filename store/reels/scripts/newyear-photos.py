#!/usr/bin/env python3
"""New Year feed post: prepare the user's own photos for carousel-newyear.html. The results stay out of the repository (assets/newyear/).

Usage (from store/reels): python3 scripts/newyear-photos.py POUR_A.jpg POUR_B.jpg
  POUR_A  the shot with 0:36 · 11.3 g on the scale (cover)
  POUR_B  the shot with 0:21 · 7.5 g on the scale (slide 2)
"""
import os, sys
import numpy as np
from PIL import Image, ImageOps

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(R, 'assets/newyear'); os.makedirs(OUT, exist_ok=True)


def grade(im, lift=1.18, warm=1.0, contrast=1.04):
    x = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    x = np.power(x, 1 / lift)                                    # lift the dark room, whites stay
    x = np.clip((x - .5) * contrast + .5, 0, 1)
    x[..., 0] *= warm; x[..., 2] /= warm
    return Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8))


a = ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB')
grade(a, 1.2, 1.01).resize((1620, 2160), Image.LANCZOS).save(f'{OUT}/pour-a.jpg', quality=94)

b = Image.open(sys.argv[2]).convert('RGB')
b = b.rotate(-90, expand=True) if b.width > b.height else b      # shot straight down: turn it until the scale reads upright
grade(b, 1.22, 1.01).resize((1620, 2160), Image.LANCZOS).save(f'{OUT}/pour-b.jpg', quality=94)

print('wrote', OUT)

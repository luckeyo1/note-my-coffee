#!/usr/bin/env python3
"""New Year feed post: prepare the user's own photos for carousel-newyear.html. The results stay out of the repository (assets/newyear/).

Usage (from store/reels): python3 scripts/newyear-photos.py POUR_A.jpg POUR_B.jpg IMG_2870.mp4
  POUR_A  the shot with 0:36 · 11.3 g on the scale (cover)
  POUR_B  the shot with 0:21 · 7.5 g on the scale (slide 3)
  IMG_2870.mp4  the dosing cup on the scale around 11.97 s (slide 2): seven aligned frames are averaged to take the video noise out
"""
import os, subprocess, sys
import cv2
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

r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', '7.5', '-i', sys.argv[3], '-t', '5.0', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
fr = np.frombuffer(r, np.uint8).reshape(-1, 1280, 720, 3); i = 134
ref = cv2.cvtColor(fr[i], cv2.COLOR_BGR2GRAY)[:800]; acc = np.zeros(fr[0].shape); n = 0
for j in range(i - 3, i + 4):
    M = np.eye(2, 3, dtype=np.float32)
    try: cc, M = cv2.findTransformECC(ref, cv2.cvtColor(fr[j], cv2.COLOR_BGR2GRAY)[:800], M, cv2.MOTION_EUCLIDEAN, (3, 60, 1e-5), None, 5)
    except cv2.error: continue
    if cc < .985: continue
    acc += cv2.warpAffine(fr[j], M, (720, 1280), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE); n += 1
d = Image.fromarray((acc / n + .5).astype(np.uint8)[:, :, ::-1])
d = d.crop((60, 0, 720, 620)).resize((1320, 1240), Image.LANCZOS)
x = np.asarray(d).astype(np.float32); x = np.clip(x + .8 * (x - cv2.GaussianBlur(x, (0, 0), 2.2)), 0, 255)
grade(Image.fromarray(x.astype(np.uint8)), 1.08, 1.0, 1.06).save(f'{OUT}/dose.jpg', quality=94)
print('wrote', OUT, 'frames averaged:', n)

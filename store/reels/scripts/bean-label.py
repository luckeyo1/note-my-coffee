#!/usr/bin/env python3
"""Reel 14: the two pictures made from the user's photo of the bean bag (not committed, like all of the user's footage).
  assets/pov7/bag.jpg    the whole photo cut to 9:16, 1404x2496 (it moves a little in the reel)
  assets/pov7/label.jpg  the printed label straightened, 1080 px wide
Usage: python3 scripts/bean-label.py PHOTO"""
import os
import sys
import cv2
import numpy as np
from PIL import Image, ImageOps

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'pov7')
K = 1932 / 1500                                    # the points below were read on a 1500 px wide view of the photo


def tone(im, gain, gamma):
    f = np.clip(im.astype(np.float32) / 255 * gain, 0, 1) ** (1 / gamma)
    return (f * 255 + 0.5).astype(np.uint8)


def main():
    os.makedirs(OUT, exist_ok=True)
    im = cv2.cvtColor(np.array(ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB')), cv2.COLOR_RGB2BGR)
    # whole photo: 1125 of the 1500 columns, the label in the middle
    x0 = round(174 * K)
    bag = cv2.resize(im[:, x0:x0 + round(im.shape[0] * 9 / 16)], (1404, 2496), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(OUT, 'bag.jpg'), tone(bag, 1.12, 1.12), [cv2.IMWRITE_JPEG_QUALITY, 95])
    # the label: its four corners to a rectangle
    src = np.float32([[513, 577], [967, 575], [976, 1352], [487, 1345]]) * K
    W, H, TALL = 1080, 1690, 2400                  # the picture goes on below the label: the paper of the bag
    m = cv2.getPerspectiveTransform(src, np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    lab = cv2.warpPerspective(im, m, (W, TALL), flags=cv2.INTER_LANCZOS4)
    # even light: divide by the paper's own brightness, very blurred (the light falls off to the lower left)
    g = cv2.cvtColor(lab, cv2.COLOR_BGR2GRAY)
    paper = cv2.GaussianBlur(cv2.dilate(g, np.ones((61, 61))), (0, 0), 60).astype(np.float32)
    f = lab.astype(np.float32) * (paper.mean() / paper)[..., None]
    f = f * (232 / paper.mean())
    f = np.clip(f + 0.6 * (f - cv2.GaussianBlur(f, (0, 0), 1.6)), 0, 255)
    cv2.imwrite(os.path.join(OUT, 'label.jpg'), f.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    print('wrote', OUT)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Reel 7 v2: depth maps for the 2.5D camera in reel-trend.html → assets/trend/dNN.webp (grey, white = near).

Each keyframe goes through Depth Anything V2 Small (ONNX, Apache-2.0; not committed — the release file
depth_anything_v2_vits.onnx of github.com/fabio-sim/Depth-Anything-ONNX, v2.0.0), squashed to 518×518, averaged with its
mirror image, scaled back to 1024×1536 and edge-aligned to the picture with a guided filter. Then:
  · near wins at edges (a 7 px dilation), so the parallax stretch falls on the background side, not on a face or a hand;
  · in the phone inserts (K13–K16) the glass and bezel become ONE flat plane at the glass's median depth
    (assets/trend/screens.json from scripts/screens-trend.py), so the real capture on it slides but never warps.
Depth is relative and kept as estimated (no per-shot renormalising): the camera numbers in reel-trend.html assume it.

usage:  python3 store/reels/scripts/depth-trend.py MODEL.onnx KEYFRAME_DIR [k01 k02 …]   (KEYFRAME_DIR holds kNN.png)
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "assets" / "trend"
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)


def box(x, r):
    return cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1))


def guided(I, p, r, eps):
    mI, mp = box(I, r), box(p, r)
    a = (box(I * p, r) - mI * mp) / (box(I * I, r) - mI * mI + eps)
    b = mp - a * mI
    return box(a, r) * I + box(b, r)


def estimate(sess, path):
    im = np.asarray(Image.open(path).convert("RGB"), np.float32) / 255.0
    H, W = im.shape[:2]

    def pred(x):
        x = cv2.resize(x, (518, 518), interpolation=cv2.INTER_CUBIC)
        x = ((x - MEAN) / STD).transpose(2, 0, 1)[None].astype(np.float32)
        return sess.run(None, {sess.get_inputs()[0].name: x})[0][0]

    d = 0.5 * (pred(im) + pred(im[:, ::-1].copy())[:, ::-1])
    d = cv2.resize(d, (W, H), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(d, 1), np.percentile(d, 99.5)
    d = np.clip((d - lo) / (hi - lo), 0, 1).astype(np.float32)
    g = cv2.cvtColor((im * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    return (np.clip(guided(g, d, 8, 1e-3), 0, 1) * 255 + 0.5).astype(np.uint8)


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    model, src = sys.argv[1], Path(sys.argv[2])
    names = sys.argv[3:] or [f"k{i:02d}" for i in range(1, 17) if i != 11]
    sess = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
    screens = json.loads((OUT / "screens.json").read_text())
    for n in names:
        d = estimate(sess, src / f"{n}.png").astype(np.float32)
        if n in screens:
            q = np.array(screens[n]["quad"], np.float32).astype(np.int32)
            m = np.zeros(d.shape, np.uint8)
            cv2.fillPoly(m, [q], 1)
            med = float(np.median(d[m > 0]))
            d[cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (37, 37))) > 0] = med
            print(n, "glass plane at", round(med / 255, 3))
        d = cv2.dilate(d.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
        d = cv2.GaussianBlur(d, (0, 0), 1.0)
        Image.fromarray(d).save(OUT / f"d{n[1:]}.webp", lossless=True, quality=100, method=6)
        print("wrote", OUT / f"d{n[1:]}.webp")


if __name__ == "__main__":
    main()

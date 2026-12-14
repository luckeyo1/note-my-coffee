#!/usr/bin/env python3
"""Reel 6 v3: keyframes → smooth character motion for reel-ps2.html.

Each indoor scene is one camera with the same background; only Haru's pose changes. The keyframes (Codex edits,
STORYBOARD-ps2-v3.md) are a small step apart, and between two neighbours this script draws two in-between frames
by optical-flow morphing (OpenCV DIS flow, Super-SloMo-style intermediate flows), so a hand or a face moves
instead of dissolving; where the flow misses a fast part, the nearer picture alone is shown, so nothing is drawn
twice. Every frame but the scene's first is stored as a crop of the area that differs from it, laid over that first
picture by the page.

usage: python3 store/reels/scripts/ps2-motion.py SRC_DIR     (SRC_DIR holds the keyframe PNGs named below)
writes: assets/ps2/v3/<scene base>.webp, assets/ps2/v3/mo/<scene>-NN.webp, assets/ps2/v3/motion.js
needs:  pip install opencv-python-headless
"""
import json, os, sys
import numpy as np, cv2

SCENES = {   # scene id → keyframes in order (the first is the full base picture)
    'sc2': ['k2-0', 'k2-0a', 'k2-0b', 'k2-0c', 'scene-1a', 'scene-1', 'k1-c', 'scene-1b'],
    'sc4': ['k4-0', 'k4-0q', 'k4-0qm', 'k4-0qn', 'k4-0m', 'k4-0mr', 'k4-0r', 'k4-1', 'k4-1b', 'k4-2'],
    'sc5': ['k2-0', 'k2-0a', 'k2-0b', 'k5-0c', 'k5-0d', 'k5-1', 'k5-1p', 'k5-1m', 'k5-1q', 'k5-2', 'k5-2g', 'k5-2h', 'k5-2a', 'k5-2ab', 'k5-2ac', 'k5-2b', 'k5-2bc', 'k5-2c', 'k5-3'],
}
TWEENS = 2
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets', 'ps2', 'v3')

# large patches on a half-resolution finest level follow a whole hand or cup (a white cup on a white shirt has little
# texture of its own: small patches stretched it); the flow is then smoothed so a part moves as one piece
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
dis.setFinestScale(1); dis.setPatchSize(32); dis.setPatchStride(8)
dis.setGradientDescentIterations(25); dis.setVariationalRefinementIterations(10)
FLOW_BLUR = 4


def morph(A, B, n):
    """n in-betweens from A to B. Both pictures are warped to time t along the flow; where the two warps agree they are
    blended, and where they disagree (the flow missed a fast hand or cup) only the one nearer in time is shown, so a
    moving part is never drawn twice."""
    ga, gb = cv2.cvtColor(A, cv2.COLOR_BGR2GRAY), cv2.cvtColor(B, cv2.COLOR_BGR2GRAY)
    F01, F10 = dis.calc(ga, gb, None), dis.calc(gb, ga, None)
    F01 = cv2.GaussianBlur(F01, (0, 0), FLOW_BLUR); F10 = cv2.GaussianBlur(F10, (0, 0), FLOW_BLUR)
    H, W = ga.shape
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    warp = lambda im, F: cv2.remap(im, gx + F[..., 0], gy + F[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    mask = cv2.dilate((cv2.absdiff(A, B).max(axis=2) > 18).astype(np.uint8), np.ones((25, 25), np.uint8))
    mask = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 6)[..., None]
    out = []
    for i in range(1, n + 1):
        t = i / (n + 1)
        Ft0 = -(1 - t) * t * F01 + t * t * F10
        Ft1 = (1 - t) ** 2 * F01 - t * (1 - t) * F10
        IA, IB = warp(A, Ft0).astype(np.float32), warp(B, Ft1).astype(np.float32)
        d = cv2.dilate(cv2.GaussianBlur(np.abs(IA - IB).max(axis=2), (0, 0), 3), np.ones((9, 9), np.uint8))
        agree = cv2.GaussianBlur(np.clip((40 - d) / 25, 0, 1), (0, 0), 3)[..., None]
        I = agree * ((1 - t) * IA + t * IB) + (1 - agree) * (IA if t < 0.5 else IB)
        base = (1 - t) * A.astype(np.float32) + t * B.astype(np.float32)
        out.append(np.clip(mask * I + (1 - mask) * base, 0, 255).astype(np.uint8))
    return out


def rebase(base, im):
    """Where a keyframe only differs from the base by the image model's slight re-render of the background (a few levels),
    take the base's pixels, so the crops sit on the base without a seam; real pose changes (large differences) stay."""
    d = cv2.GaussianBlur(cv2.absdiff(base, im).max(axis=2).astype(np.float32), (0, 0), 2)
    w = np.clip((d - 16) / 16, 0, 1)
    w = cv2.dilate(w, np.ones((7, 7), np.uint8))
    w = cv2.GaussianBlur(w, (0, 0), 2)[..., None]
    return np.clip(w * im.astype(np.float32) + (1 - w) * base.astype(np.float32), 0, 255).astype(np.uint8)


def crop(base, im, name):
    d = cv2.dilate((cv2.absdiff(base, im).max(axis=2) > 14).astype(np.uint8), np.ones((9, 9), np.uint8))
    ys, xs = np.nonzero(d)
    if len(xs) == 0:
        return None
    H, W = d.shape
    x0, y0 = max(0, xs.min() - 12) // 2 * 2, max(0, ys.min() - 12) // 2 * 2
    x1, y1 = min(W, xs.max() + 13), min(H, ys.max() + 13)
    path = os.path.join(OUT, 'mo', name + '.webp')
    cv2.imwrite(path, im[y0:y1, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 92])
    return {'src': f'assets/ps2/v3/mo/{name}.webp', 'x': int(x0), 'y': int(y0), 'w': int(x1 - x0), 'h': int(y1 - y0)}


def main(src):
    os.makedirs(os.path.join(OUT, 'mo'), exist_ok=True)
    load = lambda n: cv2.imread(os.path.join(src, n + '.png'))
    manifest = {}
    for sc, names in SCENES.items():
        ims = [load(n) for n in names]
        base = ims[0]
        ims = [base] + [rebase(base, im) for im in ims[1:]]
        cv2.imwrite(os.path.join(OUT, names[0] + '.webp'), base, [cv2.IMWRITE_WEBP_QUALITY, 90])
        frames, j = [], 0
        for k in range(1, len(names)):
            tw = []
            for im in morph(ims[k - 1], ims[k], TWEENS):
                j += 1; tw.append(crop(base, im, f'{sc}-{j:02d}'))
            j += 1
            frames.append({'key': names[k], 'tweens': tw, **crop(base, ims[k], f'{sc}-{j:02d}')})
        manifest[sc] = {'base': f'assets/ps2/v3/{names[0]}.webp', 'frames': frames}
        print(sc, len(frames), 'keys,', j, 'crops')
    with open(os.path.join(OUT, 'motion.js'), 'w') as f:
        f.write('// written by scripts/ps2-motion.py: per scene, the base picture and each later keyframe (with the in-betweens\n'
                '// that lead into it) as crops in 1024×1536 picture px\nwindow.PS2_MOTION = ' + json.dumps(manifest, ensure_ascii=False, indent=1) + ';\n')


if __name__ == '__main__':
    main(sys.argv[1])

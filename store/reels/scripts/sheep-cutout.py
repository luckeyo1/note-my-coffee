#!/usr/bin/env python3
"""Reel 16: Codex drawings -> assets/reel-sheep/*.webp + meta.js.

SRC holds scene-<ed>.png (someone in bed, empty eyes), sheep-, jump-, land- and stare-<ed>.png (3 x 2 sheets
of the same six sheep: standing, leaping, about to land, looking at you) on flat magenta, and sky.png. Prompts: ART-sheep-prompts.md.
Keys the magenta to alpha, cuts the sheets, finds the empty eyes, and records where the feet and the body of every sheep are,
so the four poses of one sheep sit on the same spot and have the same size.

Usage: python3 store/reels/scripts/sheep-cutout.py SRC
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[1] / 'assets' / 'reel-sheep'
OUT.mkdir(parents=True, exist_ok=True)


def key(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    m = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]                     # 255 on the backdrop, about 0 or less on the drawing
    a = np.clip(1 - (m - 36) / 170, 0, 1)
    fg = np.where(a[..., None] > .02, (im - (1 - a[..., None]) * np.array([255, 0, 255], np.float32)) / np.maximum(a[..., None], .02), 0)
    spill = np.clip(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1] - 30, 0, None) * (nd.minimum_filter(a, 5) < .98)
    fg[..., 0] -= spill; fg[..., 2] -= spill
    a[a < .12] = 0
    return np.clip(fg, 0, 255), a


def save(name, fg, a, **kw):
    Image.fromarray(np.dstack([fg, a * 255]).round().astype(np.uint8), 'RGBA').save(OUT / name, quality=92, method=6, **kw)


def eyes(path):
    """The two biggest pure-white discs enclosed by ink, in the middle of the picture."""
    im = np.asarray(Image.open(path).convert('RGB')).astype(int)
    white = (im.min(2) > 232) & (im.max(2) - im.min(2) < 14)
    lab, n = nd.label(nd.binary_opening(white, iterations=2)); found = []
    for i, (sy, sx) in enumerate(nd.find_objects(lab), 1):
        h, w = sy.stop - sy.start, sx.stop - sx.start
        if 50 < w < 130 and 50 < h < 130 and .85 < w / h < 1.18 and 350 < (sx.start + sx.stop) / 2 < 680:
            found.append([(sx.start + sx.stop) / 2, (sy.start + sy.stop) / 2, w / 2, h / 2, int((lab == i).sum())])
    found.sort(key=lambda e: -e[4]); return sorted([[round(v, 1) for v in e[:4]] for e in found[:2]])


meta = {}
for ed in ('barista', 'home'):
    fg, a = key(SRC / f'scene-{ed}.png'); save(f'scene-{ed}.webp', fg, a)
    m = meta[ed] = {'scene': list(a.shape[::-1]), 'eyes': eyes(SRC / f'scene-{ed}.png'), 'tips': int(np.nonzero(a.max(1) > .5)[0][0]), 'sheep': []}
    poses = {}
    for pose in ('sheep', 'jump', 'land', 'stare'):
        if not (SRC / f'{pose}-{ed}.png').exists(): continue
        fg, a = key(SRC / f'{pose}-{ed}.png'); H, W = a.shape; lab, n = nd.label(a > .3); own = []
        com = nd.center_of_mass(a, lab, range(1, n + 1)); size = nd.sum(a > .3, lab, range(1, n + 1))
        for i in range(6):                                                    # whole connected shapes, so nothing is cut at a cell border
            cx, cy = i % 3, i // 3
            ids = [k + 1 for k, (y, x) in enumerate(com) if size[k] > 20 and int(x // (W / 3)) == cx and int(y // (H / 2)) == cy]
            mask = nd.binary_dilation(np.isin(lab, ids), iterations=3); aa = a * mask; ys, xs = np.nonzero(aa > .05)
            y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3; y0, x0 = max(y0, 0), max(x0, 0)
            big = np.isin(lab, ids) & (a > .5); wool = big & (fg[..., 0] > 150) & (fg[..., 0] - fg[..., 2] > 90) & (fg[..., 1] < 130)
            yy, xx = np.nonzero(nd.binary_opening(wool, iterations=3)); feet = ys.max()
            own.append({'file': f'{pose}-{ed}-{i + 1}.webp', 'w': int(x1 - x0), 'h': int(y1 - y0), 'feet': int(feet - y0),
                        'cx': round(float(np.percentile(xx, 2) + np.percentile(xx, 98)) / 2 - float(x0), 1), 'body': int(np.percentile(xx, 99) - np.percentile(xx, 1)), 'by': round(float(np.median(yy)) - float(y0), 1)})
            save(own[-1]['file'], fg[y0:y1, x0:x1], aa[y0:y1, x0:x1])
        poses[pose] = own
    m['sheep'] = poses
if (SRC / 'sky.png').exists(): Image.open(SRC / 'sky.png').convert('RGB').save(OUT / 'sky.webp', quality=92, method=6)
(OUT / 'meta.js').write_text('// written by scripts/sheep-cutout.py\nwindow.SHEEP_ART = ' + json.dumps(meta, separators=(',', ':')) + ';\n')
for ed in meta:
    print(ed, 'eyes', meta[ed]['eyes'], 'picket tips', meta[ed]['tips'])
    for p, l in meta[ed]['sheep'].items(): print('  ', p, [(s['w'], s['h'], s['body'], s['feet'], s['cx']) for s in l])

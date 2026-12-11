#!/usr/bin/env python3
"""Codex-illustrated cast → reel assets.

Each pose is a Codex image-generation PNG (1024×1536) of one character on a flat magenta (#FF00FF) backdrop.
This keys the backdrop to alpha, despills the fringe, measures the figure, and writes for every pose
  assets/characters/<cast>-<pose>.webp   (trimmed RGBA)
plus assets/characters/meta.js, which places each pose in character-art.js's viewBox (-100 0 800 1600):
soles on y 1440, the legs centred on x 300, head top to soles = 1330 units, so poses swap without jumping.
It also records the head (for the comic marks) and the fingertip of the two pointing poses
(`poke`: finger up high, for the button; `aim`: a short point at chest height, for the CTA)
and each pose's solid left and right edge (`box`), so a slide never pushes the figure out of frame.
Two in-betweens (`lower`: the chin hand on its way down; `pump`: a fist at shoulder height) bridge the big arm swaps.

usage: python3 scripts/art-cutout.py SRC_DIR       (SRC_DIR holds pose-<cast>-<pose>.png and hero-<cast>.png)
"""
import json, os, sys
import numpy as np
from PIL import Image

POSES = ['neutral', 'think', 'surprise', 'happy', 'poke', 'aim', 'cheer', 'wave', 'lower', 'pump']  # lower · pump: in-betweens
CASTS = ['a', 'b', 'c']
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets', 'characters')
SOLE, TOP, CX = 1440, 110, 300


def key(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    m = np.minimum(R, B) - G                       # 255 on the backdrop, <= 0 on every colour the cast wears
    a = np.clip(1 - (m - 40) / 170, 0, 1)
    M = np.array([255, 0, 255], np.float32)
    fg = np.where(a[..., None] > 0.02, (im - (1 - a[..., None]) * M) / np.maximum(a[..., None], 0.02), 0)
    a = np.where(a < 0.15, 0, a)
    return np.clip(fg, 0, 255), a


def measure(a, head_cols=None):
    ys, xs = np.nonzero(a > 0.5)
    top, bot = ys.min(), ys.max()
    h = bot - top
    band = (ys > top + 0.72 * h) & (ys < top + 0.9 * h)          # lower legs
    legs = xs[band].mean()
    if head_cols is None:                                        # neutral: the head is whatever is in the top 6%
        hb = ys < top + 0.06 * h
        head_cols = (xs[hb].min(), xs[hb].max())
        head_top = top
    else:
        lo, hi = head_cols
        sel = (xs >= lo) & (xs <= hi) & (ys < top + 0.35 * h)
        head_top = ys[sel].min()
    return dict(top=int(top), bot=int(bot), legs=float(legs), head_top=int(head_top), head_cols=head_cols)


def main(src):
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for k in CASTS:
        base = None
        meta[k] = {'poses': {}}
        for n in POSES:
            f = os.path.join(src, f'hero-{k}.png' if n == 'neutral' else f'pose-{k}-{n}.png')
            fg, a = key(f)
            if base is None:
                mm = measure(a)
                base = mm
                hc = mm['head_cols']
                base['head_w'] = hc[1] - hc[0]
                base['head_cx'] = (hc[0] + hc[1]) / 2 - mm['legs']    # head centre relative to the legs
            else:
                # the head band, shifted with this pose's legs
                ys, xs = np.nonzero(a > 0.5)
                top, bot = ys.min(), ys.max(); h = bot - top
                legs = xs[(ys > top + 0.72 * h) & (ys < top + 0.9 * h)].mean()
                c = legs + base['head_cx']
                mm = measure(a, (int(c - 0.35 * base['head_w']), int(c + 0.35 * base['head_w'])))
            fig = mm['bot'] - mm['head_top']
            ratio = fig / (base['bot'] - base['head_top'])
            if not 0.94 < ratio < 1.06:          # a raised fist or a tilted head fooled the head finder: trust the generator's scale
                fig = base['bot'] - base['head_top']
            s = (SOLE - TOP) / fig                 # view units per source pixel
            ys, xs = np.nonzero(a > 0.02)
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            rgba = np.dstack([fg, a * 255]).astype(np.uint8)[y0:y1, x0:x1]
            Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, f'{k}-{n}.webp'), 'WEBP', quality=92, method=6)
            vx = lambda px: round(CX + (px - mm['legs']) * s, 1)
            vy = lambda py: round(SOLE - (mm['bot'] - py) * s, 1)
            head_r = base['head_w'] / 2 * s
            head_y = mm['head_top'] + base['head_w'] * 0.62          # roughly the eye line
            entry = dict(x=vx(x0), y=vy(y0), w=round((x1 - x0) * s, 1), h=round((y1 - y0) * s, 1),
                         head=[vx(mm['legs'] + base['head_cx']), vy(head_y), round(head_r, 1)], scale=round(ratio, 3))
            ys2, xs2 = np.nonzero(a > 0.5)
            entry['box'] = [vx(xs2.min()), vx(xs2.max() + 1)]              # solid left / right edge, so the reel keeps the figure in frame
            hx = mm['legs'] + base['head_cx']
            if n == 'poke':                                            # fingertip = highest pixel right of the head centre
                sel = xs2 > hx + 0.2 * base['head_w']
                i = np.argmin(np.where(sel, ys2, 1 << 20))
                entry['tip'] = [vx(xs2[i]), vy(ys2[i])]
            if n == 'aim':                                             # fingertip = rightmost pixel between chin and hips
                band = (ys2 > mm['head_top'] + 0.12 * fig) & (ys2 < mm['head_top'] + 0.55 * fig)
                i = np.argmax(np.where(band, xs2, -1))
                entry['tip'] = [vx(xs2[i]), vy(ys2[i])]
            meta[k]['poses'][n] = entry
            print(k, n, 'ratio', round(ratio, 3), entry)
        meta[k]['headY'] = meta[k]['poses']['neutral']['head'][1]
    js = '// generated by scripts/art-cutout.py: where each Codex-illustrated pose sits in character-art.js\'s viewBox\n'
    js += 'window.CharacterArtMeta = ' + json.dumps(meta, separators=(',', ':')) + ';\n'
    open(os.path.join(OUT, 'meta.js'), 'w').write(js)
    print('wrote', OUT)


if __name__ == '__main__':
    main(sys.argv[1])

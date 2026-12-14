#!/usr/bin/env python3
"""Reel 6 v3 cut-outs from Codex pictures (STORYBOARD-ps2-v3.md).

walk:  walk-sheet.png (1536×1024, four 384×1024 cells on flat magenta, Haru from behind, half a walk cycle)
       → assets/ps2/v3/walk.webp, an 8-frame strip 8 × 420 × 913: the four frames keyed, the magenta fringe despilled,
       the torso centred, then mirrored for the other half of the cycle; a soft warm key light from the upper left
       (as in the alley picture) is laid on after mirroring, so it does not flip from step to step.
phone: phone.png (1024×1536, the phone screen a flat #00FF00 rectangle) → assets/ps2/v3/phone.webp with the screen
       cut out, so the page can put the real app capture underneath. Prints the screen's box.
apps:  the real app captures (assets/shots-ps2/, example beans) → assets/ps2/v3/scr-*.webp at the screen hole's aspect
       (460:854), the sides filled by repeating the capture's own edge columns (the app's background).

usage: python3 store/reels/scripts/ps2-cutout.py SRC_DIR    (SRC_DIR holds walk-sheet.png and phone.png)
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets', 'ps2', 'v3')
SHOTS = os.path.join(HERE, '..', 'assets', 'shots-ps2')


def key_magenta(c):
    R, G, B = c[..., 0], c[..., 1], c[..., 2]
    a = np.clip(1 - (np.minimum(R, B) - G - 40) / 170, 0, 1)
    M = np.array([255, 0, 255], np.float32)
    fg = np.where(a[..., None] > 0.02, (c - (1 - a[..., None]) * M) / np.maximum(a[..., None], 0.02), 0)
    spill = np.clip(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1], 0, None)   # magenta cast: R and B both above G
    fg[..., 0] -= spill; fg[..., 2] -= spill
    a = np.where(a < 0.15, 0, a)
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))) / 255.0  # drop the last fringe pixel
    return np.clip(fg, 0, 255), a


def walk(src):
    im = np.asarray(Image.open(os.path.join(src, 'walk-sheet.png')).convert('RGB')).astype(np.float32)
    cw = im.shape[1] // 4
    cells = []
    for i in range(4):
        fg, a = key_magenta(im[:, i * cw:(i + 1) * cw])
        ys, xs = np.nonzero(a > 0.5)
        top, bot = ys.min(), ys.max(); h = bot - top
        band = (ys > top + 0.18 * h) & (ys < top + 0.45 * h)
        cells.append((fg, a, xs[band].mean(), top, bot))
    CW = 420; T = min(c[3] for c in cells) - 8; Bt = max(c[4] for c in cells) + 8; CH = Bt - T
    frames = []
    for fg, a, cx, _, _ in cells:
        f = np.zeros((CH, CW, 4), np.float32); dx = int(round(CW / 2 - cx))
        x0, x1 = max(0, -dx), min(cw, CW - dx)
        f[:, x0 + dx:x1 + dx, :3] = fg[T:Bt, x0:x1]; f[:, x0 + dx:x1 + dx, 3] = a[T:Bt, x0:x1] * 255
        frames.append(f)
    frames += [f[:, ::-1].copy() for f in frames]
    gx = np.linspace(1.07, 0.93, CW)[None, :, None]; gy = np.linspace(1.03, 0.97, CH)[:, None, None]
    warm = np.array([1.03, 1.0, 0.95])[None, None, :]
    for f in frames:
        f[..., :3] = np.clip(f[..., :3] * gx * gy * warm, 0, 255)
    strip = Image.fromarray(np.concatenate(frames, axis=1).astype(np.uint8), 'RGBA')
    strip.save(os.path.join(OUT, 'walk.webp'), quality=92, method=6, exact=True)
    print('walk strip', strip.size, 'frame', CW, CH)


def phone(src):
    im = np.asarray(Image.open(os.path.join(src, 'phone.png')).convert('RGB')).astype(np.float32)
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    g = G - np.maximum(R, B)
    ys, xs = np.nonzero(g > 90)
    print('screen box x', xs.min(), xs.max(), 'y', ys.min(), ys.max())
    a = np.clip(1 - (g - 30) / 80, 0, 1)
    rgb = im.copy(); rgb[..., 1] = np.where(a < 1, np.minimum(G, np.maximum(R, B)), G)   # despill the green fringe
    Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8), 'RGBA').save(
        os.path.join(OUT, 'phone.webp'), quality=92, method=6, exact=True)


def apps():
    H = 1281; W = round(H * 460 / 854)
    for name in ['s1-timer-stopped', 's1-save-bottom', 's2-timer-stopped', 's2-save-bottom', 'log-shots']:
        im = Image.open(os.path.join(SHOTS, name + '.png')).convert('RGB')
        w = round(im.width * H / im.height)
        a = np.asarray(im.resize((w, H), Image.LANCZOS))
        pl = (W - w) // 2; pr = W - w - pl
        a = np.concatenate([np.repeat(a[:, :1], pl, 1), a, np.repeat(a[:, -1:], pr, 1)], 1)
        Image.fromarray(a).save(os.path.join(OUT, 'scr-' + name + '.webp'), quality=90, method=6)
    print('app screens', W, H)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    walk(sys.argv[1]); phone(sys.argv[1]); apps()

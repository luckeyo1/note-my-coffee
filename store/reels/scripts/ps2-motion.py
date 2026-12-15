#!/usr/bin/env python3
"""Reel 6 v3: keyframes → smooth character motion for reel-ps2.html.

Each indoor scene is one camera with the same background; only Haru's pose changes. The keyframes (Codex edits,
STORYBOARD-ps2-v3.md) are a small step apart, and between two neighbours this script draws two in-between frames
by optical-flow morphing (OpenCV DIS flow, Super-SloMo-style intermediate flows), so a hand or a face moves
instead of dissolving; where the flow misses a fast part, the nearer picture alone is shown, so nothing is drawn
twice. Every frame but the scene's first is stored as a crop of the area that differs from it, laid over that first
picture by the page.

Around the character nothing may move that the pose does not move. The image model re-renders each keyframe with a
slight colour cast (up to 18 levels, varying across the picture), so a keyframe is first toned to the base (a smooth
correction measured where the two pictures agree). It then replaces the base only inside one solid region: where it
truly differs, grown out to where the difference fades below a few levels. It is never mixed half-and-half with the
base, which showed the base's sleeve through a new shirt and let a white shirt fade into the beige wall, a shape that
changed with every keyframe and read as shaking. The in-betweens warp only inside the two keyframes' regions; the rest
of the picture is the base, so the flow cannot drag the wall or the window along with an arm.

The model also shades the cream shirt a little differently from key to key; where the shirt did not move, that shading
difference is measured and taken off the keyframe's pale pixels (its folds and outline stay), so a resting sleeve does
not darken mid-sip. Replacing the still shirt with base pieces instead left seams and blotches.

Each crop carries that region as its alpha (WebP with alpha) and is cut on a 4 px grid, so on the page (1.25×) it lands
on whole pixels: the wall, the window and the shirt around the character are always the one base picture. An opaque
crop rectangle, compressed on its own and resampled at a quarter-pixel offset, differed from the base by a few levels
everywhere inside it, and swapping it for the next crop every frame made a box around the character tremble.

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


def morph(A, B, n, region):
    """n in-betweens from A to B, each as (picture, alpha): the picture is drawn only inside the two keyframes' regions. Both pictures are warped to time t along the flow; where the two warps agree they are
    blended, and where they disagree (the flow missed a fast hand or cup) only the one nearer in time is shown, so a
    moving part is never drawn twice."""
    ga, gb = cv2.cvtColor(A, cv2.COLOR_BGR2GRAY), cv2.cvtColor(B, cv2.COLOR_BGR2GRAY)
    F01, F10 = dis.calc(ga, gb, None), dis.calc(gb, ga, None)
    F01 = cv2.GaussianBlur(F01, (0, 0), FLOW_BLUR); F10 = cv2.GaussianBlur(F10, (0, 0), FLOW_BLUR)
    H, W = ga.shape
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    warp = lambda im, F: cv2.remap(im, gx + F[..., 0], gy + F[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    mask = cv2.dilate(region.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    mask = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2.5)[..., None]
    out = []
    for i in range(1, n + 1):
        t = i / (n + 1)
        Ft0 = -(1 - t) * t * F01 + t * t * F10
        Ft1 = (1 - t) ** 2 * F01 - t * (1 - t) * F10
        IA, IB = warp(A, Ft0).astype(np.float32), warp(B, Ft1).astype(np.float32)
        d = cv2.dilate(cv2.GaussianBlur(np.abs(IA - IB).max(axis=2), (0, 0), 3), np.ones((9, 9), np.uint8))
        agree = cv2.GaussianBlur(np.clip((40 - d) / 25, 0, 1), (0, 0), 3)[..., None]
        I = agree * ((1 - t) * IA + t * IB) + (1 - agree) * (IA if t < 0.5 else IB)
        out.append((np.clip(I, 0, 255).astype(np.uint8), mask[..., 0]))
    return out


def tone(base, im):
    """Take out the keyframe's colour cast: the per-channel difference to the base, measured only where the two
    agree (a real pose change differs by far more) and smoothed over ~50 px, is subtracted everywhere."""
    a, b = base.astype(np.float32), im.astype(np.float32)
    diff = b - a
    w = (np.abs(diff).max(axis=2) < 30).astype(np.float32)
    w = cv2.erode(w, np.ones((5, 5), np.uint8))
    sw = cv2.GaussianBlur(w, (0, 0), 48) + 1e-3
    cast = np.stack([cv2.GaussianBlur(diff[..., c] * w, (0, 0), 48) / sw for c in range(3)], axis=2)
    return np.clip(b - cast, 0, 255).astype(np.uint8)


def pale(im):
    """How much each pixel is the cream shirt, the cup or the beige wall (light, little colour), 0..1; skin and the
    beanie are far more saturated, the apron and the beard far darker."""
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    return np.clip((100 - hsv[..., 1]) / 25, 0, 1) * np.clip((hsv[..., 2] - 130) / 30, 0, 1)


def match_pale(base, im, alpha, around):
    """The model also re-draws the white shirt a little warmer or cooler from keyframe to keyframe; inside the region,
    the pale pixels' colour (Lab mean and spread) is matched to the base's pale pixels around the character (`around`,
    the same for every keyframe of a scene), so the shirt keeps one colour while the arm and cup move over it."""
    lb, lt = (cv2.cvtColor(x, cv2.COLOR_BGR2LAB).astype(np.float32) for x in (base, im))
    pt = pale(im); wb, wt = pale(base) * around, pt * (alpha > 0.02)
    if wt.sum() < 500:
        return im
    out = lt.copy()
    for c in range(3):
        mb = (lb[..., c] * wb).sum() / wb.sum(); sb = np.sqrt(((lb[..., c] - mb) ** 2 * wb).sum() / wb.sum())
        mt = (lt[..., c] * wt).sum() / wt.sum(); st = np.sqrt(((lt[..., c] - mt) ** 2 * wt).sum() / wt.sum())
        g = np.clip(sb / max(st, 1e-3), 0.8, 1.25)
        out[..., c] = lt[..., c] + pt * (mb + (lt[..., c] - mt) * g - lt[..., c])
    return cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def pale_shade(base, im):
    """The model also shades the cream shirt differently from key to key (a resting sleeve up to 16 levels darker and
    a little bluer). Where the shirt did not move (pale in both pictures, the flow under 3.5 px, under 60 levels off),
    the Lab difference to the base is measured and smoothed over ~16 px, then taken off the keyframe's pale pixels:
    the keyframe keeps its own folds and outline, only the shading comes back to the base, so nothing is patched in."""
    g0, g1 = cv2.cvtColor(base, cv2.COLOR_BGR2GRAY), cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    F = cv2.GaussianBlur(dis.calc(g0, g1, None), (0, 0), 4)
    pt = pale(im)
    q = ((pale(base) > 0.5) & (pt > 0.5) & (np.hypot(F[..., 0], F[..., 1]) < 3.5) &
         (cv2.GaussianBlur(cv2.absdiff(base, im).max(axis=2).astype(np.float32), (0, 0), 3) < 60)).astype(np.float32)
    lb, lt = (cv2.cvtColor(x, cv2.COLOR_BGR2LAB).astype(np.float32) for x in (base, im))
    sq = cv2.GaussianBlur(q, (0, 0), 16)
    conf = np.clip(sq / 0.25, 0, 1)                          # no correction far from any still shirt
    for c in range(3):
        corr = cv2.GaussianBlur((lb[..., c] - lt[..., c]) * q, (0, 0), 16) / (sq + 1e-3)
        lt[..., c] += pt * conf * corr
    return cv2.cvtColor(np.clip(lt, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def rebase(base, im):
    """The keyframe, toned to the base, over the base inside one solid region (see the module note). Returns the
    toned keyframe and its alpha (float, 0 outside the region)."""
    im = pale_shade(base, tone(base, im))
    d = cv2.GaussianBlur(cv2.absdiff(base, im).max(axis=2).astype(np.float32), (0, 0), 1.5)
    # a keyframe whose background the model re-drew (texture noise left after toning) needs a higher floor
    weak_t = max(9.0, float(np.percentile(d, 80)) + 6)
    strong, weak = (d > max(28.0, weak_t + 14)).astype(np.uint8), (d > weak_t).astype(np.uint8)
    n, lab = cv2.connectedComponents(weak, connectivity=8)
    keep = np.zeros(n, bool); keep[np.unique(lab[strong > 0])] = True; keep[0] = False
    reg = keep[lab].astype(np.uint8)
    reg = cv2.morphologyEx(reg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    # keep the character: the big pieces (≥ a quarter of the largest) and whatever touches them within ~20 px;
    # small far-off pieces are the model re-drawing the background (window frame, plants, towel) — leave it base
    n, lab, st, _ = cv2.connectedComponentsWithStats(reg, connectivity=8)
    if n > 1:
        big = st[1:, 4].max()
        core = np.isin(lab, [k for k in range(1, n) if st[k, 4] >= max(300, big // 4)]).astype(np.uint8)
        near = cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
        touch = np.unique(lab[(near > 0) & (lab > 0)])
        reg = np.isin(lab, [k for k in touch if st[k, 4] >= 300]).astype(np.uint8)
    hole = reg.copy(); ff = np.zeros((reg.shape[0] + 2, reg.shape[1] + 2), np.uint8)
    cv2.floodFill(hole, ff, (0, 0), 1)
    reg = reg | (1 - hole)
    n, lab, st, _ = cv2.connectedComponentsWithStats(reg, connectivity=8)
    reg = np.isin(lab, [k for k in range(1, n) if st[k, 4] >= 300]).astype(np.uint8)
    a = cv2.dilate(reg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(np.float32)
    return im, cv2.GaussianBlur(a, (0, 0), 1.5)


def crop(base, im, alpha, name):
    """The picture where alpha > 0, as a WebP with alpha, cut on a 4 px grid (whole pixels at the page's 1.25×)."""
    a8 = np.round(np.clip(alpha, 0, 1) * 255).astype(np.uint8)
    a8[a8 < 3] = 0
    ys, xs = np.nonzero(a8)
    if len(xs) == 0:
        return None
    H, W = a8.shape
    x0, y0 = max(0, xs.min() - 8) // 4 * 4, max(0, ys.min() - 8) // 4 * 4
    x1, y1 = min(W, -(-(xs.max() + 9) // 4) * 4), min(H, -(-(ys.max() + 9) // 4) * 4)
    rgb = np.where(a8[..., None] > 0, im, base)          # under alpha 0 the base, which compresses to nothing new
    path = os.path.join(OUT, 'mo', name + '.webp')
    bgra = np.dstack([rgb, a8])[y0:y1, x0:x1]
    cv2.imwrite(path, bgra, [cv2.IMWRITE_WEBP_QUALITY, 92])
    return {'src': f'assets/ps2/v3/mo/{name}.webp', 'x': int(x0), 'y': int(y0), 'w': int(x1 - x0), 'h': int(y1 - y0)}


def main(src):
    os.makedirs(os.path.join(OUT, 'mo'), exist_ok=True)
    load = lambda n: cv2.imread(os.path.join(src, n + '.png'))
    manifest = {}
    for sc, names in SCENES.items():
        ims = [load(n) for n in names]
        base = ims[0]
        rb = [rebase(base, im) for im in ims[1:]]
        around = cv2.dilate(np.any([a > 0.02 for _, a in rb], axis=0).astype(np.uint8), np.ones((61, 61), np.uint8))
        rb = [(match_pale(base, im, a, around), a) for im, a in rb]
        over = lambda im, a: np.clip(a[..., None] * im.astype(np.float32) + (1 - a[..., None]) * base, 0, 255).astype(np.uint8)
        ims = [base] + [over(im, a) for im, a in rb]                 # what the page shows at each keyframe (for the flow)
        regs = [np.zeros(base.shape[:2], bool)] + [a > 0.02 for _, a in rb]
        cv2.imwrite(os.path.join(OUT, names[0] + '.webp'), base, [cv2.IMWRITE_WEBP_QUALITY, 90])
        frames, j = [], 0
        for k in range(1, len(names)):
            tw = []
            for im, a in morph(ims[k - 1], ims[k], TWEENS, regs[k - 1] | regs[k]):
                j += 1; tw.append(crop(base, im, a, f'{sc}-{j:02d}'))
            j += 1
            toned, a = rb[k - 1]
            frames.append({'key': names[k], 'tweens': tw, **crop(base, toned, a, f'{sc}-{j:02d}')})
        manifest[sc] = {'base': f'assets/ps2/v3/{names[0]}.webp', 'frames': frames}
        print(sc, len(frames), 'keys,', j, 'crops')
    with open(os.path.join(OUT, 'motion.js'), 'w') as f:
        f.write('// written by scripts/ps2-motion.py: per scene, the base picture and each later keyframe (with the in-betweens\n'
                '// that lead into it) as crops in 1024×1536 picture px\nwindow.PS2_MOTION = ' + json.dumps(manifest, ensure_ascii=False, indent=1) + ';\n')


if __name__ == '__main__':
    main(sys.argv[1])

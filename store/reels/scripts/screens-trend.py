# Reel 7 v2: find the green phone screen in each insert keyframe (K13–K16) and fit the glass as four corners,
# so the real app capture (390x807 CSS px) can be laid on it with a homography. Writes assets/trend/screens.json.
# Edges: least-squares lines through the green mask's left/right/top/bottom borders (rounded corners left out);
# a border that runs off the picture is rebuilt from the other three and the capture's 390:807 ratio.
import json, sys, numpy as np, cv2
from PIL import Image
SRC = sys.argv[1]            # folder with k13.png …
OUT = sys.argv[2]            # screens.json
names = sys.argv[3:] or ['k13', 'k14', 'k15', 'k16']
RATIO = 807 / 390
res = {}
for n in names:
    im = np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGB')).astype(np.int16)
    H, W = im.shape[:2]
    g = im[..., 1] - np.maximum(im[..., 0], im[..., 2])
    m = (g > 90).astype(np.uint8)
    k, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); m = lab == i
    ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    R = 70  # stay clear of the rounded corners
    rows = [y for y in range(y0 + R, y1 - R + 1, 2)]
    L = [(y, np.argmax(m[y])) for y in rows]; Rt = [(y, W - 1 - np.argmax(m[y, ::-1])) for y in rows]
    cols = [x for x in range(x0 + R, x1 - R + 1, 2)]
    T = [(x, np.argmax(m[:, x])) for x in cols]; B = [(x, H - 1 - np.argmax(m[::-1, x])) for x in cols]
    fit = lambda pts: np.polyfit([p[0] for p in pts], [p[1] for p in pts], 1)  # v = a*u + b
    la, ra = fit(L), fit(Rt)                      # x = a*y + b
    top_in, bot_in = y0 > 3, y1 < H - 4
    ta = fit(T) if top_in else None; ba = fit(B) if bot_in else None  # y = a*x + b
    def meet(side, edge):  # x = s0*y + s1 and y = e0*x + e1
        y = (edge[0] * side[1] + edge[1]) / (1 - edge[0] * side[0]); return [side[0] * y + side[1], y]
    if top_in:
        tl, tr = meet(la, ta), meet(ra, ta)
        if bot_in: bl, br = meet(la, ba), meet(ra, ba)
        else:
            h = np.hypot(tr[0] - tl[0], tr[1] - tl[1]) * RATIO
            bl = [tl[0] + la[0] * h, tl[1] + h]; br = [tr[0] + ra[0] * h, tr[1] + h]
    else:
        bl, br = meet(la, ba), meet(ra, ba)
        h = np.hypot(br[0] - bl[0], br[1] - bl[1]) * RATIO
        tl = [bl[0] - la[0] * h, bl[1] - h]; tr = [br[0] - ra[0] * h, br[1] - h]
    wpx = np.hypot(tr[0] - tl[0], tr[1] - tl[1])
    # corner radius: how far the mask's top/bottom row falls short of the fitted corners
    rr = []
    if top_in: rr.append((np.nonzero(m[y0 + 1])[0].min() - tl[0]))
    if bot_in: rr.append((np.nonzero(m[y1 - 1])[0].min() - bl[0]))
    rad_img = float(np.clip(np.median(rr) if rr else 40, 10, 120))
    q = lambda p: [round(float(p[0]), 2), round(float(p[1]), 2)]
    res[n] = {'quad': [q(tl), q(tr), q(br), q(bl)], 'stage_scale': round(float(wpx * 1.25 / 390), 4),
              'radius_css': round(rad_img * 390 / wpx, 1), 'top_visible': bool(top_in), 'bottom_visible': bool(bot_in),
              'green_bbox': [int(x0), int(y0), int(x1), int(y1)]}
    print(n, res[n])
old = {}
try: old = json.load(open(OUT))
except Exception: pass
old.update(res); json.dump(old, open(OUT, 'w'), indent=1)

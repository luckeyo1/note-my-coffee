#!/usr/bin/env python3
"""Reel 8 (POV vlog): cut the user's raw espresso clip into stabilized, cropped 1080x1920 frame folders.

The footage itself is NOT in the repository (it shows the user's home, and a mirror on the wall
catches the user's reflection). Only this edit list is. Every crop window below is chosen so that
the mirror (top of the frame), the figure on the pegboard shelf and the poster beside it stay out
of the picture.

Usage (from store/reels):
  python3 scripts/pov-cut.py SRC.mp4            # all segments -> out/pov/<id>/0000.jpg ..., out/pov/cuts.json
  python3 scripts/pov-cut.py SRC.mp4 s1 s9      # only these segments
  python3 scripts/pov-cut.py SRC.mp4 --audio    # also write the clip's sound to assets/audio/pov-src.wav (for audio/cues-pov.json),
                                                 # with its near-full-scale spikes held under -12 dBFS

Source: 1280x720 rotated -90 (shown 720x1280), 29.97 fps. Coordinates below are in the shown 720x1280 frame.
Each segment: src in/out (seconds), crop window x, y, w (h = w * 16/9), optionally a second x, y to pan to (same w),
and optionally a time map for a speed ramp: [[out_s, src_s, speed], ...] knots joined by cubic Hermite pieces,
so the speed changes smoothly (speed = source seconds per output second at that knot).
"""
import json, os, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.dirname(HERE)
OUT = os.path.join(REELS, 'out', 'pov')
FPS = 30
W, H = 1080, 1920

# Cut lengths sit on the beat grid of the background track (150 BPM, 0.4 s a beat): every cut lands on a beat, and the
# grinder motor (src 35.5), the portafilter locking in (110.4) and the pump starting (122.3) each fall on one too.
SEGMENTS = [
    # id, what, src in (a), output length (len) or a time map, crop (x, y, w) in the 720x1280 source
    dict(id='s1', what='scoop beans from the bag into the dosing cup', a=9.9, len=1.6, crop=(170, 400, 468)),
    # the poster beside the figure peeks in at the top left: soften it (ellipse in output pixels: cx, cy, rx, ry)
    dict(id='s2', what='grinder: press the button, the motor kicks in at 35.5', a=34.7, len=2.0, crop=(270, 450, 440),
         soften=[(210, 150, 230, 360)]),
    dict(id='s3', what='dosing cup tipped into the portafilter (tap at 57.3)', a=56.1, len=1.6, crop=(80, 380, 495)),
    dict(id='s4', what='lift the cup: grounds in the basket', a=59.0, len=1.2, crop=(100, 380, 495)),
    dict(id='s5', what='tamp, lift the tamper', a=78.9, len=1.6, crop=(250, 330, 422)),
    # the camera follows the portafilter in a short pan: a longer smoothing window rounds off its one kink
    dict(id='s6', what='portafilter into the group head (locks at 110.4)', a=109.6, len=1.6, crop=(0, 200, 540), smooth=40),
    dict(id='s7', what='press the brew switch: the pump starts at 122.3', a=121.1, len=1.6, crop=(72, 150, 576)),
    # 131.0-132.2 at 1x, then 132.2 -> 142.8 in 2.0 s, speeding up to about 6x. It ends before 143.0, where the camera
    # moves (at that speed a small move becomes a jump) and well before the arm reaches across to stop the shot
    dict(id='s8', what='extraction (speed ramp)', a=131.0, crop=(122, 250, 495), smooth=40,
         tmap=[[0.0, 131.0, 1.0], [1.2, 132.2, 1.0], [3.2, 142.8, 6.0]]),
    dict(id='s9', what='the scale after the shot: 0:30 · 36.2 g', a=158.6, len=1.6, crop=(134, 200, 432)),
    dict(id='s10', what='lift the cup: crema', a=163.6, len=2.4, crop=(112, 300, 495)),
]
for _s in SEGMENTS:
    _s['b'] = _s['tmap'][-1][1] if 'tmap' in _s else _s['a'] + _s['len']

GRADE = ','.join([
    'eq=contrast=1.05:saturation=1.07:gamma=0.98',
    'colortemperature=temperature=5600:mix=0.35',   # a little warmer: a late-evening kitchen
    'vignette=angle=PI/6',
])


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f'failed: {" ".join(cmd)}\n{r.stderr[-2000:]}')
    return r


def src_time(seg, t):
    tm = seg.get('tmap')
    if not tm:
        return seg['a'] + t
    for (o0, s0, v0), (o1, s1, v1) in zip(tm, tm[1:]):
        if t <= o1:
            d = o1 - o0
            u = min(1.0, max(0.0, (t - o0) / d))
            h00, h10, h01, h11 = 2*u**3 - 3*u**2 + 1, u**3 - 2*u**2 + u, -2*u**3 + 3*u**2, u**3 - u**2
            return h00 * s0 + h10 * d * v0 + h01 * s1 + h11 * d * v1
    return tm[-1][1]


def out_len(seg):
    return seg['tmap'][-1][0] if seg.get('tmap') else seg['len']


def cut(src, seg):
    pad = 1.0
    start = max(0.0, seg['a'] - pad)
    length = seg['b'] - seg['a'] + 2 * pad
    x0, y0, w0 = seg['crop']
    x1, y1 = seg.get('pan', (x0, y0))
    with tempfile.TemporaryDirectory() as tmp:
        trf = os.path.join(tmp, 't.trf')
        # 1) motion analysis, 2) smooth the camera path (keep: borders take the previous frame, never black)
        run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-i', src, '-t', f'{length:.3f}',
             '-vf', f'vidstabdetect=shakiness=6:accuracy=15:stepsize=4:result={trf}', '-f', 'null', '-'])
        T = length
        h0 = round(w0 * 16 / 9)
        crop = f"crop=w={w0}:h={h0}:x='{x0}+({x1}-{x0})*t/{T}':y='{y0}+({y1}-{y0})*t/{T}'"
        vf = ','.join([
            f"vidstabtransform=input={trf}:smoothing={seg.get('smooth', 24)}:crop=keep:optzoom=0:zoom=0:interpol=bicubic",
            'fps=30', crop, f'scale={W}:{H}:flags=lanczos', 'unsharp=5:5:0.55:5:5:0', GRADE,
        ])
        frames = os.path.join(tmp, 'f')
        os.makedirs(frames)
        run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-i', src, '-t', f'{length:.3f}',
             '-vf', vf, '-q:v', '2', os.path.join(frames, '%05d.jpg')])
        have = sorted(os.listdir(frames))
        dst = os.path.join(OUT, seg['id'])
        shutil.rmtree(dst, ignore_errors=True)
        os.makedirs(dst)
        n = round(out_len(seg) * FPS)
        picked = []
        for k in range(n):
            s = src_time(seg, k / FPS)
            i = min(len(have) - 1, max(0, round((s - start) * FPS)))
            shutil.copyfile(os.path.join(frames, have[i]), os.path.join(dst, f'{k:04d}.jpg'))
            picked.append(round(s, 3))
    if seg.get('soften'):
        mask = Image.new('L', (W, H), 0)
        d = ImageDraw.Draw(mask)
        for cx, cy, rx, ry in seg['soften']:
            d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(70))
        for k in range(n):
            f = os.path.join(dst, f'{k:04d}.jpg')
            im = Image.open(f).convert('RGB')
            soft = im.filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * 0.82))
            Image.composite(soft, im, mask).save(f, quality=95)
    return dict(id=seg['id'], what=seg['what'], frames=n, dur=round(n / FPS, 4), src=[picked[0], picked[-1]])


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    src, only = args[0], set(args[1:])
    os.makedirs(OUT, exist_ok=True)
    if '--audio' in sys.argv:
        dst = os.path.join(REELS, 'assets', 'audio', 'pov-src.wav')
        # the phone recorded single-sample spikes near full scale (grinder start, pump start, the dosing cup's tap);
        # hold them under -12 dBFS so the quiet sounds can be lifted without the spikes breaking the true-peak limit.
        # Below -30 dBFS nothing changes.
        af = ('acompressor=threshold=-30dB:ratio=2.5:attack=3:release=90:knee=6,'
              'alimiter=limit=0.25:attack=0.5:release=30:level=false:asc=1')
        run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-ac', '2', '-ar', '48000', '-af', af, '-c:a', 'pcm_s16le', dst])
        print('wrote', dst)
    index_file = os.path.join(OUT, 'cuts.json')
    index = json.load(open(index_file)) if os.path.exists(index_file) else {}
    for seg in SEGMENTS:
        if only and seg['id'] not in only:
            continue
        info = cut(src, seg)
        index[seg['id']] = info
        print(json.dumps(info, ensure_ascii=False))
    index = {s['id']: index[s['id']] for s in SEGMENTS if s['id'] in index}
    at = 0.0
    for v in index.values():   # where each cut starts in the reel
        v['at'] = round(at, 4)
        at += v['dur']
    json.dump(index, open(index_file, 'w'), ensure_ascii=False, indent=1)
    print('footage ends at', round(at, 3), 's')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""New Year feed post: cut the pieces of the real app used in carousel-newyear.html → assets/reel-newyear/ (committed).

Usage (from the repository root, after the two captures):
  node store/reels/scripts/capture-pov.js CAPTURE_DIR --time=22.0 --yield=36.0     # the console with day one's numbers
  python3 store/reels/scripts/newyear-screens.py CAPTURE_DIR/console-tall.png store/reels/assets/shots-ps2/next-shots.png
next-shots.png is the logbook with the example beans (18.0 g · 36 g, 22 s sour and 29 s sweet), captured for reel 6.
"""
import os, sys
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/reel-newyear'); os.makedirs(OUT, exist_ok=True)
save = lambda im, name: im.save(f'{OUT}/{name}.webp', quality=92)
c = Image.open(sys.argv[1]).convert('RGB')                                   # 1170 px wide, 3x
save(c.crop((618, 476, 1096, 660)), 'dose'); save(c.crop((618, 2675, 1096, 2859)), 'yield'); save(c.crop((106, 2907, 1064, 3195)), 'ratio')
n = Image.open(sys.argv[2]).convert('RGB'); k = n.width / 532
row = lambda a, b: n.crop((20, int(a * k), n.width - 20, int(b * k)))        # without the lines for the date and the weather
save(row(106, 252), 'best'); save(row(433, 579), 'sour'); save(row(310, 340), 'rebrew')
print('wrote', OUT)

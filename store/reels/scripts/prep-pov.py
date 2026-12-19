#!/usr/bin/env python3
"""Reel 8: app captures (assets/shots-pov, from capture-pov.js) -> the WebP files the reel uses (assets/reel-pov).

- console.webp   the four values on one tall screen, from just above the mode buttons to below the save button
- save-0..6.webp the save form while the bean name is typed, save-7.webp with the origin filled in
- card.webp      the upper part of the brew card image (badge, bean, 18g · 92°C · 30s · 36.2g); the rating and the
                 result row below it are never set in the capture, so they stay out of the reel
"""
import json, os, shutil
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'assets', 'shots-pov')
DST = os.path.join(HERE, '..', 'assets', 'reel-pov')
os.makedirs(DST, exist_ok=True)
S = 3  # capture scale
R = json.load(open(os.path.join(SRC, 'rects.json')))

tall = Image.open(os.path.join(SRC, 'console-tall.png')).convert('RGB')
top = 28 * S                                   # just above the espresso / hand-drip buttons
bottom = round((R['tall_save']['y'] + R['tall_save']['h'] + 52) * S)
tall.crop((0, top, tall.width, bottom)).save(os.path.join(DST, 'console.webp'), quality=88, method=6)
R['consoleCrop'] = {'top': top / S, 'bottom': bottom / S}

names = [f'save-{i}' for i in range(7)] + ['save-origin']
for i, n in enumerate(names):
    Image.open(os.path.join(SRC, n + '.png')).convert('RGB').save(os.path.join(DST, f'save-{i}.webp'), quality=88, method=6)

card = Image.open(os.path.join(SRC, 'brew-card.png')).convert('RGB')
cut = round(card.height * 412 / 760)           # just below the line under the four values
card.crop((0, 0, card.width, cut)).save(os.path.join(DST, 'card.webp'), quality=92, method=6)
R['cardCrop'] = {'w': card.width, 'h': cut}

json.dump(R, open(os.path.join(DST, 'rects.json'), 'w'), ensure_ascii=False, indent=1)
for f in sorted(os.listdir(DST)):
    print(f, os.path.getsize(os.path.join(DST, f)) // 1024, 'KB')

#!/usr/bin/env python3
"""Reels 8 to 13 (POV vlogs): cut the user's raw espresso clips into stabilized, cropped frame folders (1080x1920).

The footage itself is NOT in the repository (it shows the user's home, and a mirror on the wall
catches the user's reflection). Only this edit list is. Every crop window below is chosen so that
the mirror (top of the frame), the figure on the pegboard shelf and the poster beside it stay out
of the picture.

Usage (from store/reels):
  python3 scripts/pov-cut.py SRC.mp4            # reel 8 (IMG_3171): all segments -> out/pov/<id>/0000.jpg ..., out/pov/cuts.json
  python3 scripts/pov-cut.py SRC.mp4 s1 s9      # only these segments
  python3 scripts/pov-cut.py SRC.mp4 --audio    # also write the clip's sound to assets/audio/pov-src.wav (for audio/cues-pov.json),
                                                 # with its near-full-scale spikes held under -12 dBFS
  python3 scripts/pov-cut.py SRC.mp4 --set=pov2 --audio   # reel 9 (IMG_3138): out/pov2/, assets/audio/pov2-src.wav
  python3 scripts/pov-cut.py SRC.mp4 --set=pov3 --audio   # reel 10 (IMG_2870): square windows -> out/pov3/, assets/audio/pov3-src.wav
  python3 scripts/pov-cut.py SRC.mp4 --set=pov4 --audio   # reel 11 (IMG_3273): full frame -> out/pov4/, assets/audio/pov4-src.wav

  python3 scripts/pov-cut.py P1.mp4@0 P2.mp4@77.373 P3.mp4@140.168 P4.mp4@229.267 IMG_3283.mp4@400 --set=pov5 --audio
                                                 # reel 12 (IMG_3282 sent in four pieces, then IMG_3283): full frame -> out/pov5/, assets/audio/pov5-src.wav

  python3 scripts/pov-cut.py IMG_6801.mp4 IMG_6802.mov@400 --set=pov6 --audio
                                                 # reel 13 (both filmed sideways): 1080x632 strips and one 1080x1276 panel -> out/pov6/, assets/audio/pov6-src.wav
  python3 scripts/pov-cut.py IMG_6801.mp4 IMG_6802.mov@400 --set=pov7
                                                # reel 14 (the bean, same clips): 1080x632, the latte 1080x1316 -> out/pov7/
  python3 scripts/pov-cut.py IMG_2870.mp4 --set=pov8    # reel 15 (very short cuts): full frame -> out/pov8/, list and bpm in audio/cut-pov8.json

Source: 1280x720 rotated -90 (shown 720x1280), 29.97 fps. Coordinates below are in the shown 720x1280 frame.
A long clip can be given in pieces, FILE@SECOND: the piece starts at that second of the set's source timeline.
Each segment: src in/out (seconds), crop window x, y, w (h = w * H/W of the set's output size, 16/9), optionally a second x, y to pan to (same w),
and optionally a time map for a speed ramp: [[out_s, src_s, speed], ...] knots joined by cubic Hermite pieces,
so the speed changes smoothly (speed = source seconds per output second at that knot).
A segment with lock=<source second> is not smoothed but locked: every frame is aligned to that one (a tripod shot, see lock_to).
A segment with still=[from, to] becomes one picture: the locked frames of those source seconds averaged (compression noise averages out).
A segment with at=<second> sits at that second of the reel instead of after the one before it (reel 13 shows three strips at once).
A segment with size=(w, h) has its own output size. A clip in HLG (an iPhone's HDR) is brought to SDR first (see HLG).
A segment with redact=... has one flat patch of the picture (text on a screen) blurred, tracked through the cut (see redact).
"""
from concurrent.futures import ThreadPoolExecutor
import json, os, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.dirname(HERE)
FPS = 30
SRC_FPS = 30000 / 1001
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

# Reel 9 (IMG_3138, a chest-height camera, about 3 minutes in one take with no gaps): "봉투 열고 3분 컷". The cuts follow the
# whole clip from the bag to the cup, and the reel shows the clip's own clock (seconds since the first cut's source time),
# so the "3 minutes" is the footage's real elapsed time. The background is "Morning Jazz Bossa Nova Podcast Coffee"
# (Denis-Pavlov-Music, 78 BPM, a beat 0.769 s; first version: "Chimes", 86 BPM): every cut is a whole number of beats,
# and the grinder motor (src 36.9) and the portafilter locking in (121.8) fall on a beat.
# Kept out: the penguin-shaped timer on the pegboard and the posters beside it (38-42 s, and the top left of the grinder
# shots), the grinder's display in the extraction shot, and the legs and feet at the bottom.
# Crop widths 480-550 of the 720 px frame (about 1.3-1.5x; first version 420-480, 1.5-1.7x, read as zoomed in). Each window
# reaches as far down as the feet allow (checked on the stabilized frames: b6 and b9 show toes 40 px lower) and up to the
# top of the frame where nothing above needs keeping out.
# The footage is 34 beats: the full tamping (6 beats) and a longer extraction (9 beats) added 8 to the first 26, and the
# music plays its opening two bars twice to match (scripts/fit-bossa.py), so the end card still meets the song's bar 9.
BEAT = 60 / 78
SEGMENTS_POV2 = [
    dict(id='b1', what='unzip the bag, open it: beans', a=8.0, len=3 * BEAT, crop=(70, 150, 540)),
    dict(id='b2', what='a scoop of beans lifted out', a=14.3, len=2 * BEAT, crop=(80, 40, 550)),
    dict(id='b3', what='grinder: the motor starts at 36.9 (on the beat)', a=36.9 - BEAT, len=2 * BEAT, crop=(190, 20, 520)),
    # opens as the stirring tool comes out of the cup, and ends (63.87 at 78 BPM) before the camera swings away at 63.9.
    # The camera follows the cup as it is carried, so a longer smoothing window evens out that drift.
    dict(id='b4', what='the stirring tool comes out: grounds in the dosing cup', a=62.33, len=2 * BEAT, crop=(0, 0, 510),
         smooth=40),
    # Dosing and tamping are separate cuts (first version: one cut of four beats, 69.8-72.87, that showed only the dosing cup
    # going on). The dosing cut opens once the camera has settled (70.4) and holds the cup's taps (71.5, 71.8).
    # The tamping runs whole, in real time, 105.35-109.97 (six beats): the tamper goes in (105.5) and is pressed with the
    # camera still, the hand turns it (107.0-108.3) while the camera dips and comes back, it is lifted out (108.4-108.9), and
    # the flat puck stays in view while the tamper goes back on its stand. A long smoothing window (60) turns the dip into a
    # slow drift (tested: 24 follows it, a lock to one frame smears the right edge). The window starts 95 px down so the
    # tamper sits above the caption line while it is pressed, then eases up to the top (108.0-109.2, as the camera comes back,
    # so the two moves cancel rather than add): from 109.2 the body is closer and toes come in below 95 + 760 px.
    dict(id='b5', what='the dosing cup flipped onto the portafilter, tapped', a=70.4, len=2 * BEAT, crop=(70, 0, 520)),
    dict(id='b5t', what='tamping, start to finish: pressed, turned, lifted out, the flat puck', a=105.35, len=6 * BEAT,
         crop=(240, 95, 480), smooth=60, tilt=[[108.0, 95], [109.2, 0]]),
    dict(id='b6', what='portafilter into the group head (locks at 121.8, on the beat)', a=121.8 - BEAT, len=2 * BEAT, crop=(0, 0, 480)),
    # the camera rests on the table edge from 141 s: three beats at 1x, then the time map speeds up gently (at most about 2.3x)
    # and ends at 2x. It ends at 152.2: from 152.3 the camera turns about 10 degrees and pans (back by 155.5, away again from
    # 156.5), and at speed that turn was a sudden swing (first version ran to 156.5, up to 7.7x). Nine beats on screen (first
    # versions: five, two at 1x and then up to 5.4x, which read as too short a look at the shot)
    dict(id='b7', what='extraction (gentle speed ramp)', a=141.0, crop=(150, 0, 540), smooth=40,
         tmap=[[0.0, 141.0, 1.0], [3 * BEAT, 141.0 + 3 * BEAT, 1.0], [9 * BEAT, 152.2, 2.0]]),
    # The scale reads cleanly up to 0:30 · 37.0 (166.87); then for about 0.37 s the display flickers on camera (frames catch
    # half-lit digits, e.g. "58.3" for 38.3, "92.2"), clean again from 167.27 (37.7 ... 38.3), 0:31 · 38.5 for two frames
    # (167.50, 167.53) before the camera moves off at 167.6. Frame by frame (source seconds): 36.9 to 166.87, 37.0 at 166.90,
    # then 98.8 · 58.3 (x6) · 198.3 · 92.2 (x2) to 167.27, clean from 167.30: 37.7 · 37.9 ... 38.3 · 0:31 38.5 (167.53).
    # Over the cut the camera already drifts (about 54 px and 2 degrees by 167.53), so every frame is locked to the held one
    # (lock_to: tracked features, a similarity transform per frame), and the shot runs in real time: 50 frames to 36.9, then
    # straight on to 167.30 (37.7), skipping the flicker (with the camera locked only the digits and the hand change), real time
    # to 38.5, and that frame held for the last 12 frames (0.4 s). A crossfade over the skip was tried: the overlapping LED
    # digits read as "38.3". First version: smoothing 8 (the picture slid left, then stopped dead on the hold), a 4x skim that
    # still showed three wrong readings (98.8, 58.3, 92.2) and a 0.73 s hold.
    dict(id='b8', what='the scale as the pump stops: 0:31 · 38.5 g (held)', a=166.87 - 49 / FPS, len=3 * BEAT, crop=(0, 150, 480),
         lock=167.53,
         tmap=[[0.0, 166.87 - 49 / FPS, 1.0], [49 / FPS, 166.87, 1.0], [50 / FPS, 167.30, 1.0], [57 / FPS, 167.53, 1.0]]),
    dict(id='b9', what='lift the cup: crema', a=175.0, len=3 * BEAT, crop=(160, 10, 520)),
]
for _s in SEGMENTS_POV2:
    _s['b'] = _s['tmap'][-1][1] if 'tmap' in _s else _s['a'] + _s['len']

# Reel 10 (IMG_2870, a chest-height camera, 105 s in one take): "처음부터 끝까지" - every step from the dosing cup to the cup in
# hand, in real time (the user: keep as much of the process as possible, about 70 s). The camera here sits lower and wider than in
# reel 9, so slippers, toes, legs and shirt fill the bottom part of almost every frame. Versions 1-5 put the footage in a window
# on a 1080 x 1920 page that stopped above the feet (a square, 1.5-2.2x, then 6:5 with 700 of the 720 px, 1.44x, 583 px high).
# The user kept finding it zoomed in ("줌아웃 제발 부탁해"); the width was already the whole frame, so the only way out was down,
# into the feet. Shown the 6:5 window, a smaller window down to the feet, and the whole frame side by side, the user picked the
# whole frame (feet and all). Kept out: the penguin-shaped timer and the posters on the pegboard (0.5-6 s, not used), the walk to
# fetch the glass and the towel (57-66 s) and the turn away after the shot (90-97 s), where only the legs are in view.
# The scale: the shot's timer stops at 0:27 and, with the glass set back on it (97.1-97.4), reads 39.5 g (the reel's record:
# 18 g, 92 C from the user, 27 s and 39.5 g off the scale, 1 : 2.2). That moment is not in the reel (see d9).
# Cut lengths are whole bars of the background track the user picked (Pixabay "Upbeat Funk Groove", 140 BPM, a bar 1.7143 s), so
# every cut lands on a downbeat, on the kick. 32 bars of footage: the track thins out for eight bars at bar 24 (inside the
# shot, d7, where the question is) and the full groove comes back at bar 32, as the app rises. The tamper's click (source 47.48)
# is on a downbeat too, bar 15. (Versions 1-7 were cut in beats of "Warm And Soft Guitar", 95 BPM: those cuts sat 85 ms off
# this track's beats on average, up to 168 ms.)
BAR3 = 4 * 60 / 140
# Full frame (sixth version): every cut is the whole camera frame on the whole 1080 x 1920 reel, 1.54x, the 720 x 1280 source less
# 10 px a side and 18 px top and bottom where the stabiliser fills its edges from earlier frames (2.9 % tighter than the raw frame).
# Nothing else hides those edges now, so each cut's smoothing is set so that the fill never reaches past them (measured with
# crop=black on every frame): 24 keeps inside 10 px in d2, d3 and d6; d1, d4, d5, d7a, d7 and d9 needed 12 (with 24-60 their
# fill reached 14-127 px in, a visible seam: the left edge of the tamping lean at 60). 12 still takes out the jitter; the slower
# sway of the body stays, as it does in any POV clip.
FULL3 = (10, 18, 700)
SEGMENTS_POV3 = [
    # opens once the camera has stopped swinging (13.8: the dosing ring on the basket, sharp) and ends as the next swing starts (18.9)
    dict(id='d1', what='dosing ring on the basket, the dosing cup flipped over, tapped, lifted: the grounds', a=13.8, len=3 * BAR3,
         crop=FULL3, smooth=12),
    # the portafilter on the tamping mat, the hand coming in and tapping its side (22.5-27.5)
    dict(id='d2', what='the portafilter on the tamping mat, tapped from the side to settle the bed', a=27.58 - 4 * BAR3, len=4 * BAR3,
         crop=FULL3),
    # a distribution tool (a black funnel with prongs under it) set on the basket, turned, lifted at 32.4: an even, fluffy bed
    dict(id='d3', what='the distribution tool set on the basket, turned, lifted: an even bed', a=28.3, len=3 * BAR3, crop=FULL3),
    # levelling, then tamping, whole (the user: they are not the same thing; and, on the third version, "my tamper is a
    # 3Bomber [a constant-pressure spring tamper], put its sound and the tamping in"):
    # 39.16 the black distributor (leveller) on the basket, turned, lifted (43.5): a smooth, flat bed; 45.9 the tamper goes in
    # and is pressed; the body leans and the camera tilts about 25 degrees (46.9-47.9) while the hand keeps pressing, and the
    # tamper clicks at 47.48 (the loudest sound in this part of the clip); it is lifted out at 48.9 and the tamped puck shows
    # (49.0-49.2). It starts five bars before the click, so the click falls on a downbeat; 38.9: the distributor going in.
    # Stabilization: in the windowed versions smoothing 60 turned the tilt into a slow lean; on the whole frame its edge fill
    # reaches 127 px in (a seam down the left edge during the lean), so 12 here: the lean shows as the body's own movement.
    # The basket sits low at the right (source x 480-720, y 380-600, the tamper down to 680); while the camera leans (46.9-47.9)
    # it is at the right edge of the source itself.
    dict(id='d4', what='the distributor turned, lifted: a flat bed; the tamper pressed, its click, lifted: the tamped puck', a=47.48 - 5 * BAR3,
         len=6 * BAR3, crop=FULL3, smooth=12),
    # carried to the machine, the basket in the middle of the window to 53.4; from there it slides out at the top left and the
    # camera tilts up to the group head in 0.4 s (54.3-54.75) and stops dead: smoothing could not round that off (tested 24
    # and 60, both about 60 px a frame to 5), so the tilt is cut out and d6 opens on the portafilter in the group head
    dict(id='d5', what='carried to the machine', a=53.37 - BAR3, len=BAR3, crop=FULL3, smooth=12),
    dict(id='d6', what='in the group head, turned and locked', a=54.9, len=BAR3, crop=FULL3),
    # the first drops: the camera is already on the machine (the scale at 0:04 -> 0:05) until it swings right and down
    # (68.75-69.3, about 330 px in half a second); that swing is cut and d7 picks up after it
    dict(id='d7a', what='the shot starting: the first drops, 0:04 · 0.0 g -> 0:05', a=67.05, len=BAR3, crop=FULL3,
         smooth=12),
    # opens once the camera has tilted down onto the machine (69.3, the scale at 0:06 · 3.4 g) and runs in real time for 11 bars
    # to 88.1 (0:25 · about 34 g); from 88.15 the camera swings right off the machine onto the counter. 72.6-74.3 the camera tilts a
    # little further down (smoothing 40 made that a slow drift in the window; on the whole frame 40 leaves a seam, so 12)
    dict(id='d7', what='the shot: the glass on the scale, 0:06 -> 0:25, real time', a=69.28, len=11 * BAR3, crop=FULL3, smooth=12),
    # The ending, real time, no held frames. Earlier versions held a frame of the scale (0:27 · 39.5 g, set back at 97.1-97.4,
    # locked to 97.3, 1.6 s) and of the cup lifted to the camera (a 1.83x window above the scale's display, 1 s): the user
    # read the frozen picture under running sound as an error ("50-53초 에러"), the lock smeared the window's left edge, and
    # the cup was too close ("좀 덜 확대된 구도로"). The scale can't be shown moving: the camera sweeps across it at 13-27 px a
    # frame the whole time the 39.5 is up (96.7-97.8), so the shot's numbers are left to the caption and the app record.
    # d9 runs 2 bars to 104.75 (near the clip's end, 104.9): the glass held up close, the crema (101.3-102.5), lowered and set
    # down beside the scale (102.5-103.6), resting there with the machine's drip tray above (103.7-104.75). The scale's
    # display reads 0:27 · -68.3 (the glass is off it, so it shows the glass's tare as a minus).
    dict(id='d9', what='the glass held up (crema), set down beside the scale, real time', a=104.75 - 2 * BAR3, len=2 * BAR3,
         crop=FULL3, smooth=12),
]
for _s in SEGMENTS_POV3:
    _s['b'] = _s['tmap'][-1][1] if 'tmap' in _s else _s['a'] + _s['len']

# Reel 11 (IMG_3273, a chest-height camera, 160 s in one take): "원두보다 먼저 여는 것" - a morning routine with the real time of day
# stamped on every cut. The tablet in the clip shows its clock; it turns from 7:27 to 7:28 at source 154.65 (frame 154.637 -> 154.670),
# so source 0 is 7:25:25.35 in the morning and every cut's stamp is that plus its source second (reel-pov4.html).
# The background is "Playful latino hip hop" (White_Records, 98.00 BPM), the whole 16-bar track unedited: four quiet bars, then the
# groove. Cuts are half bars (1.2245 s) and bars. The grinder's motor (source 54.83) starts on the groove's first beat (bar 4), and the
# tamper's click (109.96) on a beat. The clip stops 17 s into the shot (no finished cup), so the reel ends on the app's running timer.
# Whole camera frame as in reel 10 (the user's pick), smoothing 12 everywhere for the same reason.
# t1 shows the app's weather line with the name of the user's neighbourhood: blurred.
BAR4 = 4 * 60 / 98
SEGMENTS_POV4 = [
    dict(id='t1', what='the app on the tablet: the dose dragged on its slider', a=5.1, len=BAR4, crop=FULL3, smooth=12,
         redact=dict(ref=57, plane=[(395, 560), (1075, 475), (1075, 1010), (480, 1010)],
                     quad=[(606, 666), (872, 636), (876, 680), (610, 711)])),
    dict(id='t2', what='the bag opened', a=12.6, len=BAR4 / 2, crop=FULL3, smooth=12),
    dict(id='t3', what='a scoop of beans lifted out and tipped into the cup on the scale', a=22.5, len=BAR4, crop=FULL3, smooth=12),
    dict(id='t4', what='beans into the hopper, the cup under the grinder, the button', a=54.43 - 1.5 * BAR4, len=1.5 * BAR4, crop=FULL3, smooth=12),
    dict(id='g1', what='while it grinds: the glass on the small scale', a=56.35, len=BAR4 / 2, crop=FULL3, smooth=12),
    dict(id='g2', what='the ground coffee in the dosing cup', a=69.2, len=BAR4 / 2, crop=FULL3, smooth=12),
    dict(id='g3', what='the dosing cup turned over on the portafilter, lifted: a mound of grounds', a=82.15, len=BAR4, crop=FULL3, smooth=12),
    dict(id='g4', what='tapped from the side', a=85.5, len=BAR4 / 2, crop=FULL3, smooth=12),
    dict(id='g5', what='WDT: the needles turned, lifted: a loose, even bed', a=94.0, len=BAR4, crop=FULL3, smooth=12),
    dict(id='g6', what='the distributor turned, lifted: a flat bed', a=104.55, len=BAR4, crop=FULL3, smooth=12),
    dict(id='g7', what='tamping, whole: the tamper in, pressed, its click (109.96), lifted, the puck', a=109.96 - 0.75 * BAR4, len=2 * BAR4,
         crop=FULL3, smooth=12),
    dict(id='g8', what='the puck carried up to the group head', a=117.6, len=BAR4 / 2, crop=FULL3, smooth=12),
    dict(id='g9', what='the glass and the scale slid under the spout', a=121.8, len=BAR4 / 2, crop=FULL3, smooth=12),
    dict(id='g10', what='the app again: the timer opened', a=136.55, len=BAR4 / 2, crop=FULL3, smooth=12),
    # the pump and the app's timer start together at 142.6; the camera is on the tablet from 143.95 (timer 1.2 s) to the clip's end (17.4 s).
    # Real time for half a bar, then speeding up
    dict(id='g11', what="the app's timer running with the shot, 1.2 -> 14.4 s", a=143.95, crop=FULL3, smooth=12,
         tmap=[[0.0, 143.95, 1.0], [BAR4 / 2, 143.95 + BAR4 / 2, 1.0], [2 * BAR4, 157.1, 3.0]]),   # stops before the camera moves (157.2-157.8, 159.2 on), which would jolt sped up
]
for _s in SEGMENTS_POV4:
    _s['b'] = _s['tmap'][-1][1] if 'tmap' in _s else _s['a'] + _s['len']

# Reel 12 (IMG_3282, then IMG_3283): a new bag of beans from Hocus Pocus Roasters, opened, brewed for the first time, tasted and logged.
# Labels at the top tell about the ranking, the cafe and the beans, labels at the bottom name the step (reel-pov5.html).
# The background is "G-Funk Beat" (DJGShot, 95.00 BPM) from its bar 8: seven bars, a sparse bar (the drums rest), eleven bars, the next
# sparse bar, then the groove again (the list of the 13 Korean cafes, the end card). Cuts are half bars (1.263 s) and bars. The tamper's click (107.74) falls on the second beat of the
# first sparse bar, the brew card fills the second one, the grinder's motor (54.52) starts on the cut after the button.
# The whole 306 s take was squeezed to 540x960 at 0.5 Mbit/s when it was sent, so the user sent it again in four pieces (720x1280,
# 2.2 Mbit/s). Times are seconds of the whole take: the pieces start at 0, 77.373, 140.168 and 229.267 (found by their sound).
# IMG_3283 (the cup at the table, the record saved, the brew card) is laid at 400.
# The app's timer on the tablet starts at 130.95 and is stopped at 182.55 (51.6 s; the pump switches off at 182.61).
# spp: a post-processing filter against compression blocks, only on the four cuts with the fastest camera; it softens small lettering.
# Not used because they show the name of the user's neighbourhood: the app's weather line (33-46), the logbook of IMG_3283 (428-433.2).
BAR5 = 4 * 60 / 95
FULL5 = (0, 0, 720)
SEGMENTS_POV5 = [
    dict(id='h1', what='the bag held up, its logo and label', a=230.0, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='b1', what='the strip torn off the new bag', a=7.45, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='o1', what='the bag pulled open, the beans inside', a=13.2, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='b2', what='a scoop of beans lifted out and tipped into the cup on the scale', a=18.3, len=BAR5, crop=FULL5, smooth=12),
    dict(id='s2', what='a second scoop of beans', a=22.35, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='b4', what='beans into the hopper', a=50.1, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='b5', what="the cup under the grinder, the button: ends as the motor starts", a=54.52 - BAR5 / 2, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='b6', what='the basket wiped, the bag behind it', a=63.7, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='b7', what='the dosing cup turned over on the portafilter, lifted: a mound of grounds', a=81.3, len=BAR5, crop=FULL5, smooth=12),
    dict(id='b8', what='WDT', a=90.3, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='b9', what='the distributor turned', a=101.2, len=BAR5 / 2, crop=FULL5, smooth=12, spp=8),
    dict(id='b10', what='tamping, whole: the tamper in, pressed, its click (107.74), lifted, the puck', a=107.74 - 0.75 * BAR5, len=1.5 * BAR5,
         crop=FULL5, smooth=12, spp=8),
    dict(id='b11', what='the portafilter into the group head', a=113.25, len=BAR5 / 2, crop=FULL5, smooth=12, spp=8),
    dict(id='b12', what='the glass on its scale under the spouts', a=117.0, len=BAR5 / 2, crop=FULL5, smooth=12, spp=8),
    dict(id='b13', what="the app's timer started (130.95)", a=129.9, len=BAR5 / 2, crop=FULL5, smooth=12),
    # two calm windows of the shot instead of one long fast-forward (the camera moves in between): 15 -> 23 s and 41 -> 46 s on the timer
    dict(id='e1', what='the shot running', a=146.2, crop=FULL5, smooth=12, tmap=[[0.0, 146.2, 1.2], [1.5 * BAR5, 154.0, 2.8]]),
    dict(id='e2', what='the glass filling', a=172.3, crop=FULL5, smooth=12, tmap=[[0.0, 172.3, 1.9], [BAR5, 177.1, 1.9]]),
    dict(id='e3', what='the timer stopped at 51.6 s (182.55)', a=181.1, len=BAR5, crop=FULL5, smooth=12),
    dict(id='n1', what='the yield set to 32.8 g', a=195.0, len=BAR5, crop=FULL5, smooth=12),
    dict(id='n2', what='the flavour notes picked in the app, the bag beside it', a=236.3, len=BAR5, crop=FULL5, smooth=12),
    dict(id='n3', what="a photo for the record with the tablet's camera", a=285.9, len=BAR5 / 2, crop=FULL5, smooth=12),
    dict(id='p1', what='the shot poured into the milk', a=299.8, len=1.5 * BAR5, crop=FULL5, smooth=12),
    dict(id='q1', what='the first sip', a=400.0, len=BAR5, crop=FULL5, smooth=12),
    dict(id='q2', what='the tasting notes picked, the record saved', a=423.05, len=BAR5, crop=FULL5, smooth=12),
    dict(id='q3', what='the brew card', a=433.28, len=BAR5, crop=FULL5, smooth=12),
]
for _s in SEGMENTS_POV5:
    _s['b'] = _s['tmap'][-1][1] if 'tmap' in _s else _s['a'] + _s['len']

# Reel 13 (IMG_6801 and IMG_6802, "my home cafe"): both clips were filmed sideways, so the whole width of the frame fills the width of
# the reel and three of them stand on top of each other: strips of 1080x632 at y = 0, 644 and 1288, one of them changing at a time.
# IMG_6801 arrived squeezed to 960x540 at 0.76 Mbit/s: a strip enlarges it by 1.2, a full-height crop would by 3.6. IMG_6802 (at 400) is
# the 1920x1080 HDR original; its panel is as tall as two strips.
# The background is the last 16 bars of "Daily Coffee" (92.00 BPM); at and to are its bars. The tamper's click (139.525) falls on the
# third beat of bar 7, right after the snare the track leaves out before the chorus. The scale stops at 0:51 and 31.0 g (readable in IMG_6802).
def bar6(b):
    """Reel seconds of a bar of the background track."""
    return b * 240 / 92


STRIP6, PANEL6 = (1080, 632), (1080, 1276)
WIDE6, RIGHT6 = (30, 6, 900), (60, 6, 900)
SEGMENTS_POV6 = [
    dict(id='t1', strip=0, what='the machine at work: a shot running into the glass on its scale', at=0, to=3.5, a=186.0, lock=190.0, crop=WIDE6),
    dict(id='t2', strip=1, what='the counter: scales, tools on the mat, the portafilter', at=0, to=4, a=74.2, still=[74.2, 74.47], lock=74.34,
         crop=(20, 0, 920), size=(1134, 664)),
    dict(id='k1', strip=2, what='the latte, just poured', at=0, to=1, a=409.7, b=411.6, crop=(60, 20, 1800), smooth=24),
    dict(id='t3', strip=2, what='the grinder running, grounds falling into the dosing cup', at=1, to=4.5, a=82.0, b=88.5, lock=86.0, crop=WIDE6),
    dict(id='r1', strip=0, what='the bag held up: name and tasting notes', at=3.5, to=5, a=2.5, b=5.45, flow=True, crop=WIDE6),
    dict(id='r2', strip=1, what='beans into the cup on the scale', at=4, to=5.5, a=43.2, crop=WIDE6),
    dict(id='r3', strip=2, what='beans into the hopper', at=4.5, to=6, a=55.45, crop=WIDE6),
    dict(id='r4', strip=0, what='the dosing cup turned over on the portafilter, lifted', at=5, to=6.5, a=110.95, crop=WIDE6),
    dict(id='r5', strip=1, what='WDT', at=5.5, to=8, a=121.2, b=127.2, flow=True, crop=WIDE6),
    dict(id='r6', strip=2, what='the distributor turned, lifted', at=6, to=8.5, a=132.5, b=137.3, flow=True, crop=RIGHT6),
    dict(id='r7', strip=0, what='tamping, whole: the tamper in, pressed, its click (139.525), lifted, the puck', at=6.5, to=9.5,
         # real time while it is the strip to look at, then slower, to end before the camera swings to the machine (143.9)
         tmap=[[0, 139.525 - bar6(1), 1.0], [bar6(1.5), 139.525 + bar6(0.5), 1.0], [bar6(3), 143.75, 0.5]], flow=True, crop=RIGHT6),
    dict(id='r8', strip=1, what='the portafilter into the group head, the glass on its scale', at=8, to=10.5, a=146.45, crop=WIDE6),
    dict(id='r9', strip=2, what='the first drops', at=8.5, to=11, a=168.4, crop=WIDE6),
    dict(id='r10', strip=0, what='the shot lifted up to look at its crema', at=9.5, to=10.5, a=223.2, crop=WIDE6),
    dict(id='m1', strip=0, what='milk into the mug', at=10.5, to=11.5, a=400.7, crop=(1010, 20, 880), size=PANEL6),
    dict(id='m2', strip=0, what='the shot poured into the milk, the latte', at=11.5, to=14, a=405.1, b=411.6, crop=(800, 20, 880), size=PANEL6),
    dict(id='r11', strip=2, what='the scale after the shot: 0:51 and 31.0 g', at=11, to=13, a=400.45, b=403.5, lock=402.0, crop=(330, 470, 900)),
    dict(id='r12', strip=2, what='the counter once more: the tools', at=13, to=14, a=74.2, still=[74.2, 74.47], lock=74.34, crop=(20, 0, 920), size=(1134, 664)),
]
for _s in SEGMENTS_POV6:
    _s['at'], _s['len'] = bar6(_s['at']), bar6(_s['to']) - bar6(_s['at'])
    if 'still' in _s:
        _s['b'] = _s['still'][1]
    elif 'tmap' in _s:
        _s['a'], _s['b'] = _s['tmap'][0][1], _s['tmap'][-1][1]
    elif 'b' in _s:                                  # an even speed from a to b
        _v = (_s['b'] - _s['a']) / _s['len']
        _s['tmap'] = [[0, _s['a'], _v], [_s['len'], _s['b'], _v]]
    else:
        _s['b'] = _s['a'] + _s['len']

# Reel 14 (the bean): the same two clips, one window at a time, on the measured beats of the city pop track (it speeds up,
# audio/beats-citypop.json). at/to are beats; the click of the tamper (139.525) stands on beat 30, in the bar without drums.
BEATS7 = json.load(open(os.path.join(REELS, 'audio', 'beats-citypop.json')))['beats']
TALL7 = (1080, 1316)
SEGMENTS_POV7 = [
    dict(id='w1', what='the bag held up: name, blend, tasting notes', at=4, to=8, a=3.2, crop=WIDE6),
    dict(id='w2', what='opening the bag', at=8, to=10, a=8.55, crop=WIDE6),
    dict(id='w3', what='a scoop of beans out of the bag', at=10, to=12, a=30.95, crop=WIDE6),
    dict(id='w4', what='beans into the cup on the scale', at=12, to=14, a=43.2, crop=WIDE6),
    dict(id='w5', what='beans into the hopper', at=14, to=16, a=55.45, crop=WIDE6),
    dict(id='w6', what='the grinder running beside the bag', at=16, to=20, a=84.0, lock=86.0, crop=WIDE6),
    dict(id='w7', what='the dosing cup lifted off the portafilter', at=20, to=22, a=112.15, crop=WIDE6),
    dict(id='w8', what='WDT', at=22, to=24, a=121.95, crop=WIDE6),
    dict(id='w9', what='the distributor turned, lifted', at=24, to=26, a=135.0, crop=RIGHT6),
    dict(id='w10', what='tamping, whole: the tamper in, pressed, its click, lifted, the puck', at=26, to=34, a=139.525 - (BEATS7[30] - BEATS7[26]), crop=RIGHT6),
    dict(id='w11', what='the portafilter into the group head', at=34, to=36, a=146.45, crop=WIDE6),
    dict(id='w12', what='the first drops', at=36, to=40, a=168.4, crop=WIDE6),
    dict(id='w13', what='the shot running into the glass on its scale', at=40, to=44, a=186.0, lock=190.0, crop=WIDE6),
    dict(id='w14', what='the shot lifted up to look at its crema', at=44, to=48, a=224.75, crop=WIDE6),
    dict(id='m1', what='milk into the mug', at=48, to=52, a=400.7, crop=(1010, 8, 870), size=TALL7),
    dict(id='m2', what='the shot poured into the milk, the latte', at=52, to=64, a=405.1, crop=(805, 8, 870), size=TALL7),
    dict(id='w15', what='the beans once more, under the answer', at=64, to=70, a=29.9, crop=(60, 1, 864), size=(1080, 672)),
]
for _s in SEGMENTS_POV7:
    _s['at'], _s['len'] = BEATS7[_s['at']], BEATS7[_s['to']] - BEATS7[_s['at']]
    _s['b'], _s['strip'] = _s['a'] + _s['len'], 0

# Reel 15 (IMG_2870 again, the clip of reel 10): "탁, 탁, 탁" - the same espresso in about 40 very short cuts (a beat or half a beat
# each), every one starting on the sound it shows: a tap, the tamper's click, the portafilter knocking. The list (beats, source
# second, the word on screen) is audio/cut-pov8.json, shared with reel-pov8.html and the cue sheet; when the music changes, only
# its bpm does. Whole camera frame as in reel 10 (the user's pick), real speed, no zooms.
CUT8 = json.load(open(os.path.join(REELS, 'audio', 'cut-pov8.json')))
SEGMENTS_POV8 = []
_b = 0
for _c in CUT8['cuts']:
    _len = _c['beats'] * 60 / CUT8['bpm']
    SEGMENTS_POV8.append(dict(id=_c['id'], what=_c['what'], a=_c['a'], b=_c['a'] + _len, len=_len, at=_b * 60 / CUT8['bpm'],
                              crop=FULL3, smooth=_c.get('smooth', 12)))
    _b += _c['beats']


# pre: filters on the stabilized 720x1280 frame before the crop; sharpen: after the upscale.
# Reel 9's clip is a heavily compressed 720p file (about 1.1 Mbit/s): a light denoise takes the block and mosquito noise
# out before the upscale (so it isn't enlarged with the picture), and a gentler unsharp doesn't bring it back.
SETS = {
    'pov': dict(segments=SEGMENTS, out=os.path.join(REELS, 'out', 'pov'), audio='pov-src.wav',
                pre=[], sharpen='unsharp=5:5:0.55:5:5:0'),
    'pov2': dict(segments=SEGMENTS_POV2, out=os.path.join(REELS, 'out', 'pov2'), audio='pov2-src.wav',
                 pre=['hqdn3d=1.5:1.5:3:3'], sharpen='unsharp=5:5:0.35:5:5:0'),
    'pov3': dict(segments=SEGMENTS_POV3, out=os.path.join(REELS, 'out', 'pov3'), audio='pov3-src.wav', size=(1080, 1920),
                 pre=['hqdn3d=1.5:1.5:3:3'], sharpen='unsharp=5:5:0.35:5:5:0'),
    'pov4': dict(segments=SEGMENTS_POV4, out=os.path.join(REELS, 'out', 'pov4'), audio='pov4-src.wav', size=(1080, 1920),
                 pre=['hqdn3d=1.5:1.5:3:3'], sharpen='unsharp=5:5:0.35:5:5:0',
                 grade='eq=contrast=1.03:saturation=1.10:gamma=1.12'),   # filmed darker and already warm: lifted, no vignette
    'pov5': dict(segments=SEGMENTS_POV5, out=os.path.join(REELS, 'out', 'pov5'), audio='pov5-src.wav', size=(1080, 1920),
                 pre=['hqdn3d=1:1:2:2'], sharpen='unsharp=5:5:0.5:5:5:0',
                 grade='eq=contrast=1.03:saturation=1.10:gamma=1.12'),
    'pov6': dict(segments=SEGMENTS_POV6, out=os.path.join(REELS, 'out', 'pov6'), audio='pov6-src.wav', size=STRIP6,
                 pre=['hqdn3d=1.2:1.2:3:3'], sharpen='unsharp=5:5:0.45:5:5:0',
                 grade='eq=contrast=1.04:saturation=1.10:gamma=1.14'),
    'pov7': dict(segments=SEGMENTS_POV7, out=os.path.join(REELS, 'out', 'pov7'), audio='pov6-src.wav', size=STRIP6,
                 pre=['hqdn3d=1.2:1.2:3:3'], sharpen='unsharp=5:5:0.45:5:5:0',
                 grade='eq=contrast=1.04:saturation=1.10:gamma=1.14'),
    'pov8': dict(segments=SEGMENTS_POV8, out=os.path.join(REELS, 'out', 'pov8'), audio='pov3-src.wav', size=(1080, 1920),
                 pre=['hqdn3d=1.5:1.5:3:3'], sharpen='unsharp=5:5:0.35:5:5:0',
                 grade='eq=contrast=1.04:saturation=1.10:gamma=1.10,colortemperature=temperature=5900:mix=0.3'),   # no vignette: brighter, for cuts this short
}

# HLG (BT.2020) to SDR (BT.709) with a soft shoulder; without it the picture turns flat and greenish.
HLG = ('zscale=tin=arib-std-b67:min=bt2020nc:pin=bt2020:rin=tv:t=linear:npl=400,format=gbrpf32le,zscale=p=bt709,'
       'tonemap=mobius:param=0.5:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p')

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


def moved(near, other, u, dst):
    """A slowed cut without repeated frames: the nearest frame, moved the fraction u (up to a half) of the way to its neighbour."""
    import cv2
    import numpy as np
    a, b = cv2.imread(near), cv2.imread(other)
    H, W = a.shape[:2]
    small = [cv2.cvtColor(cv2.resize(q, (W // 2, H // 2), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for q in (a, b)]
    f = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(*small, None)
    f = cv2.GaussianBlur(cv2.resize(f, (W, H)) * 2, (0, 0), 6)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    out = cv2.remap(a, x - u * f[..., 0], y - u * f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(dst, out, [cv2.IMWRITE_JPEG_QUALITY, 96])


def out_len(seg):
    return seg.get('len') or seg['tmap'][-1][0]     # a time map shorter than 'len' holds its last frame


def lock_to(src, start, length, ref_t, tmp, tone=None):
    """Write the source frames of [start, start + length) to tmp/l/%05d.png, each warped onto the frame at ref_t (a tripod
    shot). Frame-to-frame motion: corners tracked with optical flow, a similarity transform (shift, turn, scale) per pair
    with RANSAC, so the moving hands don't pull it; chained, then taken relative to the reference frame."""
    import cv2
    import numpy as np
    raw, out = os.path.join(tmp, 'r'), os.path.join(tmp, 'l')
    os.makedirs(raw)
    os.makedirs(out)
    run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-i', src, '-t', f'{length:.3f}', *(['-vf', tone] if tone else []),
         os.path.join(raw, '%05d.png')])
    names = sorted(os.listdir(raw))
    imgs = [cv2.imread(os.path.join(raw, n)) for n in names]
    h, w = imgs[0].shape[:2]
    gray = [cv2.cvtColor(cv2.resize(im, (w // 2, h // 2)), cv2.COLOR_BGR2GRAY) for im in imgs]
    acc = [np.eye(3)]                      # frame 0 -> frame k
    for a, b in zip(gray, gray[1:]):
        p0 = cv2.goodFeaturesToTrack(a, 400, 0.01, 8)
        p1, ok, _ = cv2.calcOpticalFlowPyrLK(a, b, p0, None)
        m, _ = cv2.estimateAffinePartial2D(p0[ok == 1], p1[ok == 1], method=cv2.RANSAC, ransacReprojThreshold=1.5)
        m = np.vstack([m, [0, 0, 1]])
        m[:2, 2] *= 2                      # half-size coordinates -> full size
        acc.append(m @ acc[-1])
    r = min(len(imgs) - 1, max(0, round((ref_t - start) * SRC_FPS)))
    for k, im in enumerate(imgs):
        to_ref = acc[r] @ np.linalg.inv(acc[k])
        cv2.imwrite(os.path.join(out, names[k]), cv2.warpAffine(im, to_ref[:2], (w, h), flags=cv2.INTER_CUBIC,
                                                                 borderMode=cv2.BORDER_REPLICATE))
    return os.path.join(out, '%05d.png')


def redact(dst, n, spec):
    """Blur one patch of a flat surface (the tablet's screen) in every cut frame. plane and quad are given in output pixels at
    output frame ref; the plane is followed with optical flow, a homography per frame, and the patch goes with them."""
    import cv2
    import numpy as np
    out = lambda q: np.float32(q).reshape(-1, 1, 2)
    name = lambda i: os.path.join(dst, f'{i:04d}.jpg')
    r = spec['ref']
    ims = [cv2.imread(name(i)) for i in range(n)]
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in ims]
    H = {r: np.eye(3)}
    for order in (range(r + 1, n), range(r - 1, -1, -1)):
        for i in order:
            j = i - 1 if i > r else i + 1
            m = np.zeros_like(gray[0])
            cv2.fillPoly(m, [np.int32(cv2.perspectiveTransform(out(spec['plane']), H[j]))], 255)
            p0 = cv2.goodFeaturesToTrack(gray[j], 500, 0.005, 7, mask=m)
            p1, ok, _ = cv2.calcOpticalFlowPyrLK(gray[j], gray[i], p0, None, winSize=(31, 31), maxLevel=4)
            h, _ = cv2.findHomography(p0[ok == 1], p1[ok == 1], cv2.RANSAC, 2.0)
            H[i] = h @ H[j]
    for i, im in enumerate(ims):
        m = np.zeros(im.shape[:2], np.float32)
        cv2.fillPoly(m, [np.int32(cv2.perspectiveTransform(out(spec['quad']), H[i]))], 1.0)
        m = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9))), (0, 0), 4)[..., None]
        soft = cv2.GaussianBlur(im, (0, 0), 16)
        cv2.imwrite(name(i), (im * (1 - m) + soft * m).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])


def is_hlg(src):
    return 'arib-std-b67' in run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_transfer', '-of', 'csv=p=0', src]).stdout


def average(seq, k0, k1, tmp):
    """One picture from the locked frames k0..k1: their mean, written back as a one-frame sequence."""
    import cv2
    import numpy as np
    d = os.path.dirname(seq)
    names = sorted(os.listdir(d))[k0:k1 + 1]
    m = np.mean([cv2.imread(os.path.join(d, n)).astype(np.float32) for n in names], axis=0)
    out = os.path.join(tmp, 'm')
    os.makedirs(out)
    cv2.imwrite(os.path.join(out, '00001.png'), np.clip(m + 0.5, 0, 255).astype(np.uint8))
    return os.path.join(out, '%05d.png')


def parts_of(args):
    """One clip, or a clip sent in pieces: FILE@SECOND says where the piece starts on the set's source timeline."""
    out = []
    for a in args:
        f, _, off = a.partition('@')
        d = float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout)
        out.append((f, float(off or 0), d))
    return out


def cut(parts, seg, OUT, cfg):
    pad = 1.0
    src, off = next((f, o) for f, o, d in parts if o <= seg['a'] and seg['b'] <= o + d)
    start = max(0.0, seg['a'] - off - pad)      # seconds in the piece; seg's times are on the source timeline
    length = seg['b'] - seg['a'] + 2 * pad
    x0, y0, w0 = seg['crop']
    x1, y1 = seg.get('pan', (x0, y0))
    tone = HLG if is_hlg(src) else None
    with tempfile.TemporaryDirectory() as tmp:
        trf = os.path.join(tmp, 't.trf')
        # 1) motion analysis, 2) smooth the camera path (keep: borders take the previous frame, never black)
        if seg.get('lock'):
            # a locked camera: every frame aligned to the one at this source second, then cut as an image sequence
            seq = lock_to(src, start, length, seg['lock'] - off, tmp, tone)
            if seg.get('still'):
                seq = average(seq, *(round((t - off - start) * SRC_FPS) for t in seg['still']), tmp)
            inp, stab = ['-framerate', '30000/1001', '-i', seq], []
        else:
            run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-i', src, '-t', f'{length:.3f}',
                 '-vf', f'vidstabdetect=shakiness=6:accuracy=15:stepsize=4:result={trf}', '-f', 'null', '-'])
            inp = ['-ss', f'{start:.3f}', '-i', src, '-t', f'{length:.3f}']
            stab = [f"vidstabtransform=input={trf}:smoothing={seg.get('smooth', 24)}:crop=keep:optzoom=0:zoom=0:interpol=bicubic"]
            if tone:
                stab = [tone, *stab]
        if seg.get('spp'):   # compression blocks smoothed before anything moves them off their grid
            stab = [f"spp=quality=4:qp={seg['spp']}", *stab]
        T = length
        W, H = seg.get('size') or cfg.get('size', (1080, 1920))
        h0 = round(w0 * H / W)
        if seg.get('tilt'):
            # tilt: [[source second, y], ...], the window's top eased (half cosine) from one key to the next. Scaled up first and
            # cut at output pixels, so a slow move steps by 1 px of the reel rather than 1 px of the source (2.25 px here).
            k = W / w0
            ts = f't+{start + off:.3f}'
            keys = seg['tilt']
            e = f'{keys[-1][1] * k:.1f}'
            for (sa, ya), (sb, yb) in reversed(list(zip(keys, keys[1:]))):
                ya, yb = ya * k, yb * k
                e = f'if(lt({ts},{sb}),{ya:.1f}+({yb - ya:.1f})*(1-cos(PI*({ts}-{sa})/{sb - sa:.3f}))/2,{e})'
            e = f'if(lt({ts},{keys[0][0]}),{keys[0][1] * k:.1f},{e})'
            geo = [f'scale={round(720 * k)}:{round(1280 * k)}:flags=lanczos', f"crop=w={W}:h={H}:x={round(x0 * k)}:y='{e}'"]
        else:
            geo = [f"crop=w={w0}:h={h0}:x='{x0}+({x1}-{x0})*t/{T}':y='{y0}+({y1}-{y0})*t/{T}'", f'scale={W}:{H}:flags=lanczos']
        vf = ','.join([*stab, 'fps=30', *cfg['pre'], *geo, cfg['sharpen'], cfg.get('grade', GRADE)])
        frames = os.path.join(tmp, 'f')
        os.makedirs(frames)
        run(['ffmpeg', '-v', 'error', '-y', *inp, '-vf', vf, '-q:v', '2', os.path.join(frames, '%05d.jpg')])
        have = sorted(os.listdir(frames))
        dst = os.path.join(OUT, seg['id'])
        shutil.rmtree(dst, ignore_errors=True)
        os.makedirs(dst)
        n = 1 if seg.get('still') else seg.get('frames') or round(out_len(seg) * FPS)
        picked = []
        for k in range(n):
            s = src_time(seg, k / FPS)
            x = min(len(have) - 1, max(0, (s - off - start) * FPS))
            i, to = round(x), os.path.join(dst, f'{k:04d}.jpg')
            if seg.get('flow') and abs(x - i) > 0.08:
                moved(os.path.join(frames, have[i]), os.path.join(frames, have[i + (1 if x > i else -1)]), abs(x - i), to)
            else:
                shutil.copyfile(os.path.join(frames, have[i]), to)
            picked.append(round(s, 3))
    if seg.get('soften'):
        W, H = cfg.get('size', (1080, 1920))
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
    if seg.get('redact'):
        redact(dst, n, seg['redact'])
    info = dict(id=seg['id'], what=seg['what'], frames=n, dur=round(n / FPS, 4), src=[picked[0], picked[-1]])
    if 'strip' in seg:
        info['strip'], info['start'], info['until'] = seg['strip'], seg['f0'], seg['f0'] + seg['frames']      # reel frames
    if seg.get('tmap'):
        info['times_src'] = picked     # source second of every frame (reel 9's on-screen clock reads it through the speed ramp)
    return info


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    files = [a for a in args if os.path.exists(a.partition('@')[0])]
    parts, only = parts_of(files), set(args) - set(files)
    name = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--set=')), 'pov')
    cfg = SETS[name]
    OUT, segments = cfg['out'], cfg['segments']
    os.makedirs(OUT, exist_ok=True)
    if '--audio' in sys.argv:
        dst = os.path.join(REELS, 'assets', 'audio', cfg['audio'])
        # the phone recorded single-sample spikes near full scale (grinder start, pump start, the dosing cup's tap);
        # hold them under -12 dBFS so the quiet sounds can be lifted without the spikes breaking the true-peak limit.
        # Below -30 dBFS nothing changes.
        af = ('acompressor=threshold=-30dB:ratio=2.5:attack=3:release=90:knee=6,'
              'alimiter=limit=0.25:attack=0.5:release=30:level=false:asc=1')
        inputs = [x for f, _, _ in parts for x in ('-i', f)]
        lay = ';'.join(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,{af},adelay={round(o * 1000)}:all=1[a{i}]' for i, (_, o, _) in enumerate(parts))
        mix = ''.join(f'[a{i}]' for i in range(len(parts))) + f'amix=inputs={len(parts)}:normalize=0:dropout_transition=0'
        run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', f'{lay};{mix}[out]', '-map', '[out]', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', dst])
        print('wrote', dst)
    # frame counts from the exact cut boundaries, so beat-length cuts (0.6977 s) don't drift off the grid one rounding at a time
    t = 0.0
    for seg in segments:
        t = seg.get('at', t)
        seg['f0'] = round(t * FPS)
        seg['frames'] = round((t + out_len(seg)) * FPS) - round(t * FPS)
        t += out_len(seg)
    index_file = os.path.join(OUT, 'cuts.json')
    index = json.load(open(index_file)) if os.path.exists(index_file) else {}
    todo = [seg for seg in segments if not only or seg['id'] in only]
    with ThreadPoolExecutor(3) as pool:      # each cut is its own ffmpeg runs in its own temporary folder
        for info in pool.map(lambda seg: cut(parts, seg, OUT, cfg), todo):
            index[info['id']] = info
            print(json.dumps(info, ensure_ascii=False))
    index = {s['id']: index[s['id']] for s in segments if s['id'] in index}
    at = 0.0
    for v in index.values():   # where each cut starts in the reel
        if 'start' in v:
            v['at'], at = round(v['start'] / FPS, 4), max(at, v['until'] / FPS)
            continue
        v['at'] = round(at, 4)
        at += v['dur']
    json.dump(index, open(index_file, 'w'), ensure_ascii=False, indent=1)
    print('footage ends at', round(at, 3), 's')


if __name__ == '__main__':
    main()

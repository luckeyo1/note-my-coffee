#!/usr/bin/env python3
"""Reel 15: write its cue sheet from audio/cut-pov8.json. Every cut plays the location sound of its own moment, levelled by what it is
(the tamper's click loudest). Run again after the bpm changes.

Usage (from store/reels): python3 scripts/cues-pov8.py audio/cues-pov8-nomusic.json
"""
import json, os, sys
R = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '')
d=json.load(open(R+'audio/cut-pov8.json')); B=60/d['bpm']; APP,END=5,7
cues=[]; b=0
for c in d['cuts']:
    at=round(b*B*30)/30; n=round((b+c['beats'])*B*30)/30-at; a=c.get('snd',c['a'])
    hit=c['hit'] or 'snd' in c
    strong={'딸깍':-7,'탁':-10,'탁탁탁':-10}.get(c['word'],-13)
    level=(strong-4 if hit else -24)
    shot=c['word'].endswith('초') and not hit
    cues.append(dict(src='pov3-src',at=round(at,4),**{'from':a},dur=round(n,4),level=-25 if shot else level,fadeIn=0.004 if hit else 0.01,fadeOut=0.03,highpass=180,lowpass=12000,note=f"{c['id']} {c['word'] or '훅'}: {c['what']}"))
    if shot: cues.append(dict(src='click',at=round(at,4),**{'from':0.225},dur=0.1,trim=True,level=-25,fadeOut=0.02,note='저울 숫자가 넘어갈 때'))
    b+=c['beats']
for i in range(4): cues.append(dict(src='click',at=round(round((b+i)*B*30)/30,4),**{'from':0.225},dur=0.1,trim=True,level=-20,fadeOut=0.02,note='앱: 숫자 하나씩'))
cues.append(dict(src='pop',at=round(round((b+4)*B*30)/30,4),trim=True,level=-20,note='레시피 기록하기'))
cues.append(dict(src='bell',at=round(round((b+APP)*B*30)/30,4),trim=True,level=-27,note='엔드카드'))
out=dict(video='out/reel-pov8-silent.mp4',out='out/note-my-coffee-reel-pov8-nomusic.mp4',duration=round((b+APP+END)*B,3),master=dict(lufs=-18,tp=-2.6,aac='256k'),
  note='15편 짧은 컷, 배경음을 정하기 전 초안(120 BPM 기준). 현장음은 10편과 같은 pov3-src(사용자 클립 IMG_2870, 커밋하지 않음): 컷마다 화면에 나오는 순간의 소리.',cues=cues)
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,indent=1); print(len(cues),'cues',out['duration'],'s')

# 7편 키프레임 프롬프트 · 게시글 캡션

그림은 Codex 이미지 생성(`codex exec -i 입력.png`, 세로 1024×1536)으로 만들었다. K01만 새로 그리고, 나머지는 모두 이미 만든 장을 편집해
같은 부엌 · 인물 · 조명을 이어 간다(편집 원본은 각 항목). 결과 PNG는 WebP로 바꿔 `assets/trend/`에 두었다. v2에서 K11은 K15로 바뀌어 영상에 쓰지 않는다(K15를 그릴 때의 편집 원본으로만 썼다).
인물은 우리 캐릭터 하루와 새로 만든 친구 소담(가상 인물)이다. 실존 인물 · 기존 작품 · 특정 스튜디오를 닮지 않게 하라는 조건을 모든 프롬프트에 넣었다.

## K01 · 기준 장면

첨부: 하루 신원 참고 이미지(4 · 5편 일러스트와 6편 게임풍 장면 일부를 나란히 붙인 것). 외형만 참고하고 그림체 · 방 · 옷은 따르지 않게 했다.

```
Create one original vertical 1024x1536 cinematic 3D animation still for a restrained, deadpan domestic comedy.

IDENTITY REFERENCE: the attached image shows our original character Haru twice (a flat illustration and a low-poly game render). Use it ONLY for Haru's identity: tall lean adult man in his early thirties, mustard-yellow ribbed beanie, prominent large rounded nose, short tidy dark-brown boxed beard and moustache, heavy straight brows, slightly droopy calm eyes. Do NOT copy the reference's drawing style, low-poly look, room, clothes or layout.

CAMERA: locked front-facing 45 mm equivalent, lens slightly above counter height looking gently down, waist-up two-shot. Both adults stand close together behind a plain oak kitchen island, inside the central portrait area: Haru on the LEFT of the image, Sodam on the RIGHT. Keep the upper quarter a quiet warm plaster wall; eyes near 43 percent of image height; hands and grinder near 60 percent; plain oak counter below. Leave generous empty margin on the far left and far right edges (they will be cropped).

HARU (left): tall and lean, mustard ribbed beanie, the face described above, cream cable-knit sweater with sleeves rolled to the forearms, charcoal bib apron, blue jeans.
SODAM (right): an original adult woman friend, about a hand shorter than Haru, broad shoulders, a wide dark-chestnut bob whose ends flick outward, one small rectangular jade hair clip above her left ear, pine-green chunky knit sweater under a short brick-red quilted vest. Natural small eyes, adult proportions.
Both faces: deadpan, calm concentration, mouths closed, no smiles.

ACTION: each holds ONE full pale measuring cup of brown whole coffee beans just above opposite sides of the SAME single open cylindrical graphite hand grinder (crank removed) that stands in the centre of the counter. The two cups almost touch above the grinder's narrow mouth, still upright, nothing spilled yet. Their hands are anatomically clear and separate. A shallow oval brass catch tray lies under the grinder.

SET AND LIGHT: a Seoul apartment kitchen on a December evening. A small fir tree with soft amber fairy lights deep in the left background, a blue winter window at night on the right background. Warm pendant key light from upper left, soft cool rim light from the right.

LOOK: warm cinematic 3D animated-film still: tactile knit yarn, satin ceramic, brushed metal, gentle fixed film grain, crisp faces and props, only the far background softly out of focus. Original character designs; no resemblance to any existing film, studio style, character, mascot or celebrity.

NO TEXT: no letters, numerals, logos, symbols, labels, watermark, speech bubbles or panels anywhere.

OUTPUT: one portrait image 1024x1536. Save it in the current directory as k01.png.
```

## K02–K12 · 편집

편집 프롬프트마다 아래 공통 블록을 붙이고 끝에 `OUTPUT: one portrait image 1024x1536. Save it in the current directory as kNN.png.`를 넣었다.

```
CHARACTERS (unchanged from the attached image): Haru on the left — tall lean man, mustard ribbed beanie, big rounded nose, short dark-brown beard, heavy brows, cream cable-knit sweater with rolled sleeves, charcoal bib apron. Sodam on the right — shorter woman, wide dark-chestnut bob with outward-flicked ends, small rectangular jade clip above her left ear, pine-green chunky knit sweater, short brick-red quilted vest. Preserve both faces, proportions, clothes and colours exactly.
LOOK: the same warm cinematic 3D animated-film still as the attached image: same kitchen, same warm pendant light from upper left, cool window rim from the right, same oak counter and shallow oval brass tray, gentle film grain. Original characters; no resemblance to any existing film, studio style, character or celebrity.
NO TEXT: no letters, numerals, logos, symbols, labels, UI, watermark or speech bubbles.
```

### K02 · B 조리대 클로즈업 · ① 원두 담기 사고

편집: K01

```
Edit the attached image into a CLOSER CAMERA from the same front axis: a counter close-up, 55 mm, looking slightly down. The frame now shows only the oak counter, the brass tray, the single cylindrical graphite hand grinder in the centre (its lid and crank are OFF and lie on the tray, so the grinder's narrow round mouth is open), and both people's forearms and hands with their sleeves: Haru's cream cable-knit cuff from the LEFT edge, Sodam's pine-green knit cuff from the RIGHT edge. Their faces are out of frame above. ACTION: both tip their full cups of whole coffee beans into the SAME narrow grinder mouth at the same moment. The mouth is overflowing: beans pile up and roll off the rim onto the brass tray, and exactly three beans are frozen in mid-air above the tray. Nothing hits a person. Put the grinder mouth at about 56 percent of the image height and the tray at about 72 percent; keep the upper third calm (soft out-of-focus kitchen wall and the fir tree lights). Same cups as the attached image.
```

### K03 · F 두 얼굴 · 카메라를 멍하니(세 번 재사용)

편집: K01

```
Edit the attached image into a CLOSER two-shot from the same front axis: heads and shoulders of both people only (the counter, cups and grinder are below the frame). Both turn their faces to look straight into the camera lens with completely blank, deadpan expressions: mouths closed, no raised eyebrows, no smile, eyes calm and level. Keep their relative positions (Haru left, Sodam right, close together) and the background (fir tree lights left, snowy night window right), softly out of focus. Put their eyes at about 45 percent of the image height and leave calm wall above their heads.
```

### K04 · A · ② 필터를 각자 하나씩

편집: K01

```
Edit the attached image keeping its exact camera, framing and both people. Replace the grinder and the two cups of beans: on the brass tray now stands ONE teal ceramic cone dripper seated on a clear glass coffee server. Haru and Sodam each hold ONE separate opened ivory paper cone filter just above the same dripper, from the left and from the right, both about to put theirs in. Both look down at the dripper, utterly serious and deadpan, mouths closed.
```

### K05 · B · 필터 두 겹

편집: K02, 도구 참조 K04

```
Edit the FIRST attached image (the counter close-up) keeping its exact camera, framing, counter, brass tray and background. Remove the grinder, the cups, the grinder lid and crank and ALL spilled beans: the brass tray is clean. In the grinder's place stands the teal ceramic cone dripper seated on the clear glass server from the SECOND attached image. Haru's cream cable-knit cuff from the LEFT edge and Sodam's pine-green knit cuff from the RIGHT edge: each hand has just pushed its own ivory paper filter into the SAME dripper, so TWO paper filters sit nested in the one cone, slightly misaligned, their rims visibly doubled and their folded side seams sticking up on opposite sides like two little ears. The hands are letting go. Put the dripper rim at about 56 percent of the image height.
```

### K06 · A · ③ 찬물 피처 둘

편집: K04

```
Edit the attached image keeping its exact camera, framing and both people. Remove both paper filters: the teal cone dripper stands empty on the clear glass server on the brass tray. Haru and Sodam each hold ONE small clear glass pitcher of cold water (no steam), low over opposite sides of the same empty dripper, both pitchers tilted only slightly, not pouring yet. The tray is dry. Both look down at the dripper with blank, deadpan faces.
```

### K07 · B · 찬물 두 줄기

편집: K05, 피처 참조 K06

```
Edit the FIRST attached image (the counter close-up) keeping its exact camera, framing, teal cone dripper, glass server, brass tray and background. Remove both paper filters: the teal dripper is now empty. Haru's cream cable-knit cuff from the LEFT edge and Sodam's pine-green knit cuff from the RIGHT edge each hold one small clear glass pitcher of COLD water (the same pitchers as in the SECOND attached image; no steam anywhere). Both pour at the same moment: two thin clear streams arc toward the same dripper and collide right at its near rim, splitting into a small splash; a few droplets fall into the brass tray only and a little water beads on the tray. Nothing splashes toward the hands, which stay well away from the streams. Comic but gentle; a small mess only inside the tray.
```

### K08 · A(조금 넓게 나옴) · 소담의 폰, 하루의 빈손

편집: K06

```
Edit the attached image keeping its exact camera, framing and both people. Both small glass pitchers are now set down on the counter beside the tray. Sodam holds up a plain matte navy smartphone at chest height toward Haru, its BACK facing the camera (no screen visible to us), and looks at him with a deadpan face. Haru looks down at his own open, empty palm with a blank, puzzled-but-calm face, as if trying to remember. The empty teal dripper on the glass server stays on the tray. No text, UI or screen content.
```

### K09 · B · 하루 혼자 원두 20g

편집: K02

```
Edit the attached image (the counter close-up) keeping its exact camera, framing, grinder, brass tray and background. Clean up: no spilled beans anywhere, the brass tray is clean except the grinder lid and crank lying neatly on it. Now ONLY Haru's cream cable-knit cuff from the LEFT edge tips his one cup, and a neat stream of whole beans goes cleanly into the grinder's open mouth, nothing overflowing. Sodam's pine-green knit cuff from the RIGHT edge rests on the counter beside the tray, her hand relaxed, holding her empty cup upright and still. Calm and orderly.
```

### K10 · B · 필터 한 장, 소담은 서버를 잡음

편집: K05

```
Edit the attached image (the counter close-up) keeping its exact camera, framing, teal cone dripper, glass server, brass tray and background. Now there is exactly ONE ivory paper filter, seated neatly and flush inside the teal cone (a single rim, one folded seam, no second filter). Haru's cream cable-knit hand from the LEFT edge has just pressed it into place with two fingers. Sodam's pine-green knit hand from the RIGHT edge calmly holds the handle of the glass server, steadying it. Clean, dry tray. Calm and orderly.
```

### K11 · B · 한 줄기 드립, 소담은 폰 (v1만, v2는 K15)

편집: K10, 연속성 참조 K07

```
Edit the FIRST attached image (the counter close-up with one paper filter) keeping its exact camera, framing, teal cone dripper, glass server, brass tray and background. Now the paper filter holds a bed of damp, dark ground coffee with a few small bloom bubbles. Haru's cream cable-knit hand from the LEFT edge holds a matte graphite gooseneck kettle (its body near the upper left), and ONE fine, steady, vertical stream of hot water falls from the thin spout into the centre of the coffee bed: no splash, a faint thin wisp of steam only. A little brewed coffee has collected in the bottom of the glass server. Sodam's pine-green knit hand from the RIGHT edge no longer touches the server: it holds a plain matte navy smartphone upright at the right edge of the frame, its BACK toward the camera (no screen visible), well away from the water. Calm, precise, in sync. The SECOND attached image shows the earlier messy moment from the same camera, for continuity only.
```

### K12 · A · 두 잔

편집: K01

```
Edit the attached image keeping its exact camera, framing and both people. Replace the grinder and the two cups of beans: on the brass tray now stands a clear glass coffee server with a little brewed coffee left in the bottom. Haru and Sodam each hold a small ivory coffee cup half-filled with black coffee by its handle at the same height in the centre, rims almost touching in a quiet toast. They glance sideways at each other with the tiniest closed-mouth smiles (still restrained). No steam clouds, just a faint wisp.
```

## K13–K16 · v2 폰 인서트 (실제 캡처를 얹을 초록 화면)

v2(입체감 · 연결)에서 Codex 연출안(`STORYBOARD-trend-v2-codex.md` 6절)대로 새로 그렸다. 앱 화면은 AI가 그리지 않는다: 유리는 평평한 순수 초록(#00FF00)으로만
그리게 하고, `scripts/screens-trend.py`가 초록 영역의 네 변을 직선으로 맞춰 네 모서리를 찾으면(`assets/trend/screens.json`) `reel-trend.html`이
실제 캡처(390×807 CSS px)를 그 원근 그대로 얹는다. 얼굴이 나오지 않는 컷이라 공통 블록을 아래 것으로 바꿨다(`mk2.sh`: 본문 + 공통 + 출력 줄).

```
LOOK: the same warm cinematic 3D animated-film still as the attached image(s): same kitchen, warm pendant light from the upper left, cool blue window rim from the right, amber Christmas-tree bokeh on the left, oak counter, tactile knit textures, gentle film grain. Visible clothing must match: Sodam's pine-green chunky knit sleeve (brick-red quilted vest edge if visible), Haru's cream cable-knit sleeve. Original designs; no resemblance to any existing film, studio style, character or celebrity.
PHONE: a plain matte navy smartphone with rounded corners and a narrow navy bezel, no logo. Its whole active display is ONE flat, uniform, pure green (#00FF00) area with crisp straight edges — no glare, no gradient, no notch, no icons, no UI. It will be replaced by a real screen later, so keep fingers off the green.
NO TEXT: no letters, numerals, logos, symbols, labels, UI, watermark or speech bubbles anywhere.
```

### K13 · 소담 쪽에서 본 폰 앞면 — 입력 K08 + K11 · 13.0–15.0초 (S1 어제 기록)

```
Edit K08 (first image) into a tight reverse insert from Sodam's viewing side; use K11 (second image) for the lighting and the pine-green knit. One original portrait 1024x1536 cinematic 3D still. Show the FRONT of the same upright phone nearly parallel to the lens, with straight vertical edges and a narrow navy bezel. The active display spans about x=170 to 794, from top y=360 down past the bottom edge of the picture (the phone is cropped at the bottom). The entire active area is flat uniform pure green #00FF00. Sodam's anatomically natural hand supports the right outer edge of the phone around y=950, fingers entirely outside the display; her pine-green knit cuff is visible at the lower right. A soft out-of-focus cream knit cuff (Haru, leaning in) at the far left. Behind the phone: the softly blurred oak counter, amber tree lights on the left and the cool blue window on the right. No faces.
```

### K14 · 같은 폰의 아래쪽 — 입력 K13 · 15.0–17.5초 (S2 토스트 → S3 타이머 버튼)

```
Edit the attached image (K13) into a lower framing of the exact same phone at the identical lens distance. Keep the exact navy rim width, the parallel front view, the cinematic 3D shading, warm oak, amber bokeh on the left, cool blue rim on the right and the hand grip. Shift the device UP in the composition so that its top is outside the picture: the active area spans about x=170 to 794 horizontally, its top is above the top edge of the picture, and its bottom edge (with rounded corners) is at about y=1171. Below the phone, show the real bottom bezel of the phone, the softly blurred oak counter and Sodam's pine-green knit cuff and hand supporting it from behind; no finger over the glass. The whole visible active display, edge to edge, is flat uniform pure green #00FF00. No faces.
```

### K15 · 한 줄기와 읽는 손 — 입력 K11 + K13 · 20.5–23.5초 (S5 · S6 타이머)

```
Edit the first image (K11) into a layered counter insert from just behind Sodam's reading position, matching the front-facing matte navy phone and pine-green cuff of the second image (K13). One original 1024x1536 portrait cinematic 3D still. In the upper middle distance keep Haru's cream sleeve and the graphite gooseneck kettle entering from the left, with ONE clearly visible thin vertical water stream at about x=540 from y=324 down to y=444 into a single teal dripper with dark wet coffee grounds. The entire stream stays clear above the phone. In the dry foreground, well separated in depth from the hot water, Sodam holds the phone square to the camera: its active screen spans about x=170 to 794, from top y=496 down past the bottom edge of the picture. The phone hides the glass server. Remove the old phone in the background. Fingers stay outside the display; exactly one hand per person. The active screen is uniform pure green #00FF00. No faces.
```

### K16 · 두 잔 사이의 폰 — 입력 K13 + K12 · 19.5–20.5초 (S4 붓기 가이드) · 25.0–27.0초 (S7 주간 요약)

```
Edit the first image (K13) to show the same upright phone held between two pale ceramic cups on the oak counter; use the second image (K12) for the cups, Haru's cream sleeve, the warm pendant key light and the cool window rim. Show only partial cup handles and cup shoulders at the far left and far right sides near y=990, contents hidden. Sodam's pine-green sleeve and hand support the right edge of the phone from behind. No faces, no extra hands. Straight-on display with a narrow navy bezel; the active area spans about x=170 to 794 and y=160 to 1451, fully inside the picture with its rounded corners visible. Fill the active area edge to edge with flat uniform pure green #00FF00.
```

결과: 네 장 모두 손가락이 유리에 닿지 않았다. K15는 Codex가 한 번 고쳐 저장해 유리가 x 169–793(요청 170–794)이다. 유리 폭은 1024 원화에서 624–629px라
무대에서 캡처가 CSS 1px당 2.0–2.12px(읽히는 기준 2.0 이상)로 보인다.

## 게시글

### 릴스 캡션

```
합이 0인 둘이 홈파티 커피 담당이 되면 ☕
원두도, 필터도, 물줄기도… 둘 다 동시에. (그리고 멍)

"어제 맛있던 거, 물 몇 g이었지?"
"…적어 뒀다."

어제 기록을 '이 레시피로 다시 추출'로 불러오고,
핸드드립 타이머가 단계마다 "지금 몇 g까지"를 알려 주니
뜸 40g → 1차 165g → 2차 250g → 마무리 320g.
"넌 읽고, 난 부을게." 이제 합이 맞네 🥂

어제의 좋은 한 잔, 오늘의 기준으로.
무료 · 설치 없이, 첫 기록은 로그인 없이 — 프로필 링크에서.

가상 캐릭터 하루 · 소담(AI 이미지) · 앱 화면은 실제 캡처 · 예시 기록
🎵 Jingle Joy — LP-Studio-music (Pixabay)

#NoteMyCoffee #홈카페 #핸드드립 #커피기록 #연말홈파티
```

짧은 버전: `합이 0인 둘의 홈파티 핸드드립 ☕ 결국 어제 기록이 합을 맞춰 줬어요. 첫 기록은 로그인 없이, 프로필 링크에서.`

- 해시태그는 5개(인스타그램 권장 최대). 유행 밈의 원제 · 계정 태그는 쓰지 않는다.
- 2026-12-19 다시 정리: 영상 대사("어제 맛있던 거…" / "…적어 뒀다.")와 붓기 가이드의 실제 단계 · 누적 목표(뜸 40g → 1차 165g → 2차 250g → 마무리 320g, 앱 코드 그대로)를 넣고,
  v3 배경음 출처를 한 줄 적었다(Pixabay는 출처 표기 의무가 없지만 소유권 알림이 오면 근거가 된다).
- 게시할 때 인스타그램의 **AI 정보 레이블**을 켠다. 음악은 영상에 이미 들어 있으니 인스타그램에서 따로 더하지 않는다.
- 커버: 0.5초(계량컵 둘 + 제목) 또는 9.5초(둘이 멍하니 카메라를 보는 얼굴 + 제목).

# 하루가 2000년대 게임 속 서울에 산다면 — 6편 릴스 v2

> v3(`STORYBOARD-ps2-v3.md`)로 바뀌어 이 연출안의 키프레임 파일은 지웠다. 커밋 8d1cb5d에 남아 있다.

26초 · 1080×1920 · 30fps · Chimes 86 BPM. 기존 그림 6장과 새 그림 7장을 쓴다. 새 그림은 각 장면의 원본 WebP 한 장을 첨부해 독립적으로 편집한다. 아래 파일명은 생성본 저장 위치다.

## 장면별 연출과 26초 타임라인

박 번호는 0초를 0박으로 센다. 정확한 시각은 `박 번호 × 60 / 86`초로 계산하고, 표는 소수점 둘째 자리까지 표시한다. 렌더에서는 각 시각에 도달하는 첫 프레임부터 새 그림을 노출한다. 원본은 `assets/ps2/scene-N.webp`, 표의 PNG는 같은 폴더의 새 그림이다. `<br>`은 자막 줄바꿈이다. 대사는 표시 시점에 줄 단위로 한 번에 띄워 장면 끝까지 유지한다. 6번의 둘째 줄만 표에 적힌 시각에 덧붙인다.

| 구간 | 기존 그림에서 읽히는 동작과 박별 그림 순서 | 이어지는 카메라 | 자막과 효과음 |
|---|---|---|---|
| 0–4.19 · 아침 첫 샷 | 창가 아파트와 원목 카운터. 원본은 눈을 꽉 감고 입을 오므린 채 흰 에스프레소 잔을 들고 있다. **0.00 / 0박** `scene-1a.png` 기대에 찬 첫 모금 → **0.70 / 1박** 원본 오만상 → **2.79 / 4박** `scene-1b.png` 한쪽 눈을 뜨고 잔을 의심한다. 두 교체 모두 컷. | 얼굴과 잔 사이로 천천히 밀기. 1.04→1.12배. | **0.70** ‘으… 첫 샷부터 시다.’ 오만상과 동시 공개. 잔을 흘겨보는 박에는 Chimes만 둔다. |
| 4.19–6.98 · 새벽 카페 | 뒤집힌 의자와 푸른 창빛. 원본은 몸을 숙여 다이얼을 두 손가락으로 집는 중이다. **4.19 / 6박** 원본 → **5.58 / 8박** `scene-2a.png` 한 칸 조정한 뒤 손을 살짝 떼고 눈만 다이얼에 고정. 컷. | 다이얼 쪽으로 천천히 밀기. 1.04→1.10배. | **4.34** ‘한 칸만… 딱 한 칸만 곱게.’ 4.19 낮은 whoosh, **5.58** 짧은 click을 손이 떨어지는 순간에. |
| 6.98–9.77 · 만원 지하철 | 손잡이 아래, 승객 사이에서 하루가 주황 띠 머그를 양손으로 움켜쥔다. **6.98 / 10박** 원본 → **8.37 / 12박** `scene-3a.png` 양팔을 접고 머그를 가슴팍으로 붙이며 가까운 승객 쪽으로 눈만 굴린다. 컷. | 객차 안을 옆으로 천천히 흐르기. 1.08배 고정, 화면 이동 +30→−30px. | **7.13** ‘이 커피는… 내가 지킨다.’ 6.98 낮은 whoosh. 움츠리는 동작엔 Chimes의 박만 쓴다. |
| 9.77–12.56 · 한강 | 다리 너머 아파트가 보이고, 원본의 가는 물줄기는 드리퍼 오른쪽으로 날아가 매트 옆에서 튄다. **9.77 / 14박** `scene-4a.png` 드리퍼 한가운데를 맞히는 평온한 물줄기 → **10.47 / 15박** 원본, 물줄기만 크게 빗나가고 얼굴은 무덤덤하다. 컷. | 강변을 옆으로 천천히 흐르기. 1.08배 고정, +38→−38px. | **10.47** ‘…바람아. 지금 추출 중이야.’ 물이 빗나간 뒤 대사가 보이게 같은 프레임에 띄운다. 돌풍 소리 없이 Chimes만. |
| 12.56–16.74 · 밤 기록 | 스탠드 아래 하루가 펼친 종이 노트에 펜을 대고 있다. **12.56 / 18박** 원본 → **15.35 / 22박** `scene-5a.png` 마지막 획을 끝내고 펜 끝을 든 채 자신이 쓴 곳을 내려다본다. 컷. | 노트 쪽으로 천천히 밀기. 1.03→1.11배. | **12.71** ‘22초는 시고, 29초는 달았다.<br>적어 둔다.’ **13.87** 기존 ‘기록 저장 중…’을 고정 배지로 → **15.35** ‘✓ 기록 저장 완료’와 합성 저장음. |
| 16.74–19.53 · 다음 날 아침 | 햇빛 드는 홈카페, 카운터에 펼친 노트. 원본은 주황 띠 머그를 든 채 눈을 감고 웃으며 반대 손을 작게 쥐어 든다. **16.74 / 24박** `scene-6a.png` 웃음이 나오기 전 맛을 보는 한 모금 → **18.14 / 26박** 원본의 미소와 주먹. 컷. | 얼굴과 카운터의 노트가 함께 읽히도록 천천히 당기기. 1.12→1.05배. 기존 와이프 밑에서도 같은 속도로 이어진다. | **16.89** ‘어제 그 값 그대로.’ **18.14** 둘째 줄 ‘…이거지.’와 짧은 ding. 16.74 낮은 whoosh. |
| 19.53–22.33 · 실제 앱 | **19.53 / 28박** 기존 오른쪽 와이프와 실제 로그북(예시 기록). 약 **20.5** 29s·22s 강조 → **21.39** ‘이 레시피로 다시 추출’ 탭 → **21.60** 29.0초가 채워진 실제 기록 화면. | 기존 엔드카드 연출 유지. | ‘어제 값이 그대로 채워져요’ 및 기존 표기 유지. 기존 whoosh → pop → click → 합성 체크음 그대로. |
| 22.33–26.00 · CTA | **22.33 / 32박** 기존 ‘인생 샷 기록하기 →’, 프로필 링크 안내, 무료·첫 기록 로그인 안내. | 기존 엔드카드 연출 유지. | 프레이즈 첫 박에 기존 bell. Chimes는 기존 페이드로 26초에 종료. |

장면 안의 이미지들은 같은 크기로 정렬해 하나의 카메라 레이어에 둔다. 카메라 변환은 장면 시작부터 흐른 시간으로 계산하고 이미지 변경 시 초기화하지 않는다. 컷 앞뒤로 창틀, 다이얼 몸체, 객차 손잡이, 수평선, 책상 모서리 같은 고정점을 겹쳐 보고 배경 점프가 없을 때 채택한다. 작은 배경 어긋남은 먼저 정렬해 확인하고, 원본과 구도가 달라지면 해당 이미지를 다시 편집한다. 손·잔·물줄기의 윤곽이 겹쳐 보이지 않도록 기본 전환은 컷으로 통일한다. 기존 글자별 합성 타자음은 줄 단위 표시와 맞춰 빼고, 엔드카드의 큐는 유지한다.

## 추가 연출 3가지

1. **첫 1초** — 0.00부터 원래 제목을 안전 영역 상단에 고정한다. ‘하루가 2000년대 / 게임 속 서울에 산다면’ 두 줄로 내려 얼굴과 잔을 비우고, 0.70초 오만상에 첫 대사를 붙인다. 제목은 첫 장면 컷에서 내린다.
2. **자막과 표시** — 하루의 이름과 대사는 같은 위치에 두고 줄 단위로 표시한다. 밝은 대사에 얇은 어두운 외곽선과 고정된 반투명 바탕을 써서 새벽 창빛과 한강 잔디 위에서도 읽히게 한다. 위 220px·아래 320px·오른쪽 130px을 비우고 얼굴·손·물줄기와 겹치는지 확인한다. ‘가상 캐릭터 하루 · AI 이미지’ 및 앱의 ‘예시 기록’ 표기를 유지한다. 밤 장면의 저장 배지는 글과 체크만 바꾼다.
3. **노트에서 실제 앱으로** — 밤 장면에서 ‘22초는 시고, 29초는 달았다’를 읽힌 뒤, 아침 당기기에서 카운터의 펼친 노트를 보여 주며 ‘어제 그 값 그대로’를 연결한다. 18.14초의 미소를 와이프 직전까지 유지한 뒤 그대로 기존 로그북의 29s·22s 강조에 넘긴다.

## 이미지별 영어 프롬프트

### 1a. 첫 모금 직전

- 저장 파일 `assets/ps2/scene-1a.png`
- 첨부할 원본 `assets/ps2/scene-1.webp`

```text
The attached image is the existing render of this exact scene, showing my original character Haru. Use it as the source image and edit it in place to create ONE new keyframe. Match the attached image’s background, lighting, framing, camera angle, lens perspective, scale and composition exactly. Keep all stationary features registered to the same pixel positions. Change only the elements specified under SCENE EDIT.

CHARACTER: Keep the same tall, lanky barista in his early thirties, with a mustard-yellow ribbed fisherman beanie, short boxed dark-brown beard and moustache, large round nose, plain white short-sleeve crew-neck T-shirt, charcoal-black canvas apron with a small chest pocket, straight blue jeans and black sneakers with white soles wherever visible. Preserve the reference’s face and proportions. Preserve the original drinkware in this scene. Any white ceramic mug in the reference retains its orange band. Haru is an original character with no resemblance to any existing game character, real person or mascot.

SCENE EDIT: Keep the morning apartment home café, window, espresso machine, grinder and wooden counter fixed. Change only Haru’s expression and small upper-body pose. Relax his shoulders and open his eyes a little in hopeful anticipation, with the hint of a smile and his gaze on the drink. Keep the very same small white espresso cup just short of his lips in the same hand, with his free hand still planted on the counter in the same location. Preserve his feet and silhouette below the waist.

GRAPHIC STYLE: Match the reference’s early-2000s PS2-era open-world 3D game screenshot aesthetic: low-poly geometry, slightly blocky hands, low-resolution face, clothing and environment textures, simple baked shadows, existing distance fog where present, and slightly jagged edges. Keep the muted palette and dry game-cutscene humour. No photorealism, modern high-end game rendering or 2D cartoon style. Do not imitate any specific existing game.
CAMERA: Lock to the attached third-person game view. No camera movement, reframing, zoom, rotation, lens change or new crop.
NO TEXT OR UI: No readable letters, real brands, logos, HUD, minimap, health bar, subtitles, watermark, phones, tablets or displayed screens. Preserve any illegible background signage as illegible.
SETTING: Preserve the reference’s Seoul, South Korea setting and all background geometry.
OUTPUT: One portrait 2:3 image, 1024×1536. Keep the face and key action in the central area, with no important new detail in the outer 10% on any side. Preserve alignment for 4:5 and 9:16 cropping. Save only as assets/ps2/scene-1a.png.
```

### 1b. 잔을 흘겨보는 뒷맛

- 저장 파일 `assets/ps2/scene-1b.png`
- 첨부할 원본 `assets/ps2/scene-1.webp`

```text
The attached image is the existing render of this exact scene, showing my original character Haru. Use it as the source image and edit it in place to create ONE new keyframe. Match the attached image’s background, lighting, framing, camera angle, lens perspective, scale and composition exactly. Keep all stationary features registered to the same pixel positions. Change only the elements specified under SCENE EDIT.

CHARACTER: Keep the same tall, lanky barista in his early thirties, with a mustard-yellow ribbed fisherman beanie, short boxed dark-brown beard and moustache, large round nose, plain white short-sleeve crew-neck T-shirt, charcoal-black canvas apron with a small chest pocket, straight blue jeans and black sneakers with white soles wherever visible. Preserve the reference’s face and proportions. Preserve the original drinkware in this scene. Any white ceramic mug in the reference retains its orange band. Haru is an original character with no resemblance to any existing game character, real person or mascot.

SCENE EDIT: Keep the morning apartment home café, window, espresso equipment and wooden counter fixed. Change only his face and the forearm holding the same small white espresso cup. Lower the cup slightly to upper-chest level without spilling. Open just one eye into a narrow, suspicious sidelong look aimed at the cup; keep his lips puckered and his free hand gripping the same counter edge. Keep his head, shoulders and feet close to the reference positions.

GRAPHIC STYLE: Match the reference’s early-2000s PS2-era open-world 3D game screenshot aesthetic: low-poly geometry, slightly blocky hands, low-resolution face, clothing and environment textures, simple baked shadows, existing distance fog where present, and slightly jagged edges. Keep the muted palette and dry game-cutscene humour. No photorealism, modern high-end game rendering or 2D cartoon style. Do not imitate any specific existing game.
CAMERA: Lock to the attached third-person game view. No camera movement, reframing, zoom, rotation, lens change or new crop.
NO TEXT OR UI: No readable letters, real brands, logos, HUD, minimap, health bar, subtitles, watermark, phones, tablets or displayed screens. Preserve any illegible background signage as illegible.
SETTING: Preserve the reference’s Seoul, South Korea setting and all background geometry.
OUTPUT: One portrait 2:3 image, 1024×1536. Keep the face and key action in the central area, with no important new detail in the outer 10% on any side. Preserve alignment for 4:5 and 9:16 cropping. Save only as assets/ps2/scene-1b.png.
```

### 2a. 다이얼 한 칸을 끝낸 손

- 저장 파일 `assets/ps2/scene-2a.png`
- 첨부할 원본 `assets/ps2/scene-2.webp`

```text
The attached image is the existing render of this exact scene, showing my original character Haru. Use it as the source image and edit it in place to create ONE new keyframe. Match the attached image’s background, lighting, framing, camera angle, lens perspective, scale and composition exactly. Keep all stationary features registered to the same pixel positions. Change only the elements specified under SCENE EDIT.

CHARACTER: Keep the same tall, lanky barista in his early thirties, with a mustard-yellow ribbed fisherman beanie, short boxed dark-brown beard and moustache, large round nose, plain white short-sleeve crew-neck T-shirt, charcoal-black canvas apron with a small chest pocket, straight blue jeans and black sneakers with white soles wherever visible. Preserve the reference’s face and proportions. Preserve the original drinkware in this scene. Any white ceramic mug in the reference retains its orange band. Haru is an original character with no resemblance to any existing game character, real person or mascot.

SCENE EDIT: Keep the upside-down chairs, cold blue dawn light at the front window, scooter outside, counter, grinder and orange-banded mug exactly in place. Change only Haru’s dial hand and expression: the dial has just rotated by one small detent and his thumb and index finger have separated slightly from the knob, hovering immediately next to it. His gaze stays fixed on the knob with tightly focused eyes and a barely visible release of tension in the eyebrows. Keep the other hand planted on the counter and keep his feet and torso in place.

GRAPHIC STYLE: Match the reference’s early-2000s PS2-era open-world 3D game screenshot aesthetic: low-poly geometry, slightly blocky hands, low-resolution face, clothing and environment textures, simple baked shadows, existing distance fog where present, and slightly jagged edges. Keep the muted palette and dry game-cutscene humour. No photorealism, modern high-end game rendering or 2D cartoon style. Do not imitate any specific existing game.
CAMERA: Lock to the attached third-person game view. No camera movement, reframing, zoom, rotation, lens change or new crop.
NO TEXT OR UI: No readable letters, real brands, logos, HUD, minimap, health bar, subtitles, watermark, phones, tablets or displayed screens. Preserve any illegible background signage as illegible.
SETTING: Preserve the reference’s Seoul, South Korea setting and all background geometry.
OUTPUT: One portrait 2:3 image, 1024×1536. Keep the face and key action in the central area, with no important new detail in the outer 10% on any side. Preserve alignment for 4:5 and 9:16 cropping. Save only as assets/ps2/scene-2a.png.
```

### 3a. 머그를 가슴팍으로 당기는 하루

- 저장 파일 `assets/ps2/scene-3a.png`
- 첨부할 원본 `assets/ps2/scene-3.webp`

```text
The attached image is the existing render of this exact scene, showing my original character Haru. Use it as the source image and edit it in place to create ONE new keyframe. Match the attached image’s background, lighting, framing, camera angle, lens perspective, scale and composition exactly. Keep all stationary features registered to the same pixel positions. Change only the elements specified under SCENE EDIT.

CHARACTER: Keep the same tall, lanky barista in his early thirties, with a mustard-yellow ribbed fisherman beanie, short boxed dark-brown beard and moustache, large round nose, plain white short-sleeve crew-neck T-shirt, charcoal-black canvas apron with a small chest pocket, straight blue jeans and black sneakers with white soles wherever visible. Preserve the reference’s face and proportions. Preserve the original drinkware in this scene. Any white ceramic mug in the reference retains its orange band. Haru is an original character with no resemblance to any existing game character, real person or mascot.

SCENE EDIT: Keep the packed Seoul subway car and every commuter in the same pose and position, including the foreground shoulders. Keep the straps, rails, benches and ceiling lights fixed. Change only Haru’s forearms, elbows and gaze: tuck his elbows toward his ribs and draw the same upright white mug with its orange band tight against his sternum, both hands still wrapped around it, with no spilled liquid. His eyes glance sideways toward the nearest commuter on the right side of the image, with deadpan determination. Keep his hat and feet in place.

GRAPHIC STYLE: Match the reference’s early-2000s PS2-era open-world 3D game screenshot aesthetic: low-poly geometry, slightly blocky hands, low-resolution face, clothing and environment textures, simple baked shadows, existing distance fog where present, and slightly jagged edges. Keep the muted palette and dry game-cutscene humour. No photorealism, modern high-end game rendering or 2D cartoon style. Do not imitate any specific existing game.
CAMERA: Lock to the attached third-person game view. No camera movement, reframing, zoom, rotation, lens change or new crop.
NO TEXT OR UI: No readable letters, real brands, logos, HUD, minimap, health bar, subtitles, watermark, phones, tablets or displayed screens. Preserve any illegible background signage as illegible.
SETTING: Preserve the reference’s Seoul, South Korea setting and all background geometry.
OUTPUT: One portrait 2:3 image, 1024×1536. Keep the face and key action in the central area, with no important new detail in the outer 10% on any side. Preserve alignment for 4:5 and 9:16 cropping. Save only as assets/ps2/scene-3a.png.
```

### 4a. 돌풍 직전의 정확한 물줄기

- 저장 파일 `assets/ps2/scene-4a.png`
- 첨부할 원본 `assets/ps2/scene-4.webp`

```text
The attached image is the existing render of this exact scene, showing my original character Haru. Use it as the source image and edit it in place to create ONE new keyframe. Match the attached image’s background, lighting, framing, camera angle, lens perspective, scale and composition exactly. Keep all stationary features registered to the same pixel positions. Change only the elements specified under SCENE EDIT.

CHARACTER: Keep the same tall, lanky barista in his early thirties, with a mustard-yellow ribbed fisherman beanie, short boxed dark-brown beard and moustache, large round nose, plain white short-sleeve crew-neck T-shirt, charcoal-black canvas apron with a small chest pocket, straight blue jeans and black sneakers with white soles wherever visible. Preserve the reference’s face and proportions. Preserve the original drinkware in this scene. Any white ceramic mug in the reference retains its orange band. Haru is an original character with no resemblance to any existing game character, real person or mascot.

SCENE EDIT: Keep the Han River, bridge, skyline, path, pedestrians, tree, grass, picnic mat, glass server and dripper in their exact positions. Change only the pouring action and immediate wind evidence. Haru holds the same gooseneck kettle with a slight wrist adjustment so a single thin, continuous stream from the spout falls into the center of the existing dripper. Remove the stray splash to the right and the airborne leaves. Preserve his kneeling posture and make his gaze rest on the dripper with quiet concentration. Keep the light and the rest of the environment fixed.

GRAPHIC STYLE: Match the reference’s early-2000s PS2-era open-world 3D game screenshot aesthetic: low-poly geometry, slightly blocky hands, low-resolution face, clothing and environment textures, simple baked shadows, existing distance fog where present, and slightly jagged edges. Keep the muted palette and dry game-cutscene humour. No photorealism, modern high-end game rendering or 2D cartoon style. Do not imitate any specific existing game.
CAMERA: Lock to the attached third-person game view. No camera movement, reframing, zoom, rotation, lens change or new crop.
NO TEXT OR UI: No readable letters, real brands, logos, HUD, minimap, health bar, subtitles, watermark, phones, tablets or displayed screens. Preserve any illegible background signage as illegible.
SETTING: Preserve the reference’s Seoul, South Korea setting and all background geometry.
OUTPUT: One portrait 2:3 image, 1024×1536. Keep the face and key action in the central area, with no important new detail in the outer 10% on any side. Preserve alignment for 4:5 and 9:16 cropping. Save only as assets/ps2/scene-4a.png.
```

### 5a. 마지막 획 뒤에 드는 펜

- 저장 파일 `assets/ps2/scene-5a.png`
- 첨부할 원본 `assets/ps2/scene-5.webp`

```text
The attached image is the existing render of this exact scene, showing my original character Haru. Use it as the source image and edit it in place to create ONE new keyframe. Match the attached image’s background, lighting, framing, camera angle, lens perspective, scale and composition exactly. Keep all stationary features registered to the same pixel positions. Change only the elements specified under SCENE EDIT.

CHARACTER: Keep the same tall, lanky barista in his early thirties, with a mustard-yellow ribbed fisherman beanie, short boxed dark-brown beard and moustache, large round nose, plain white short-sleeve crew-neck T-shirt, charcoal-black canvas apron with a small chest pocket, straight blue jeans and black sneakers with white soles wherever visible. Preserve the reference’s face and proportions. Preserve the original drinkware in this scene. Any white ceramic mug in the reference retains its orange band. Haru is an original character with no resemblance to any existing game character, real person or mascot.

SCENE EDIT: Keep the late-night Seoul apartment, city lights through the window, desk lamp, table, orange-banded mug and open lined notebook in exactly the same positions. Change only Haru’s writing hand and expression: lift the tip of the same pen a small distance above the same part of the page as he finishes the note. Keep his other hand on the notebook. His brows relax slightly and his eyes remain on the page, as if double-checking the last entry. Keep the page free of readable writing. Preserve the lamp’s pool of warm light.

GRAPHIC STYLE: Match the reference’s early-2000s PS2-era open-world 3D game screenshot aesthetic: low-poly geometry, slightly blocky hands, low-resolution face, clothing and environment textures, simple baked shadows, existing distance fog where present, and slightly jagged edges. Keep the muted palette and dry game-cutscene humour. No photorealism, modern high-end game rendering or 2D cartoon style. Do not imitate any specific existing game.
CAMERA: Lock to the attached third-person game view. No camera movement, reframing, zoom, rotation, lens change or new crop.
NO TEXT OR UI: No readable letters, real brands, logos, HUD, minimap, health bar, subtitles, watermark, phones, tablets or displayed screens. Preserve any illegible background signage as illegible.
SETTING: Preserve the reference’s Seoul, South Korea setting and all background geometry.
OUTPUT: One portrait 2:3 image, 1024×1536. Keep the face and key action in the central area, with no important new detail in the outer 10% on any side. Preserve alignment for 4:5 and 9:16 cropping. Save only as assets/ps2/scene-5a.png.
```

### 6a. 미소가 나오기 전 첫 모금

- 저장 파일 `assets/ps2/scene-6a.png`
- 첨부할 원본 `assets/ps2/scene-6.webp`

```text
The attached image is the existing render of this exact scene, showing my original character Haru. Use it as the source image and edit it in place to create ONE new keyframe. Match the attached image’s background, lighting, framing, camera angle, lens perspective, scale and composition exactly. Keep all stationary features registered to the same pixel positions. Change only the elements specified under SCENE EDIT.

CHARACTER: Keep the same tall, lanky barista in his early thirties, with a mustard-yellow ribbed fisherman beanie, short boxed dark-brown beard and moustache, large round nose, plain white short-sleeve crew-neck T-shirt, charcoal-black canvas apron with a small chest pocket, straight blue jeans and black sneakers with white soles wherever visible. Preserve the reference’s face and proportions. Preserve the original drinkware in this scene. Any white ceramic mug in the reference retains its orange band. Haru is an original character with no resemblance to any existing game character, real person or mascot.

SCENE EDIT: Keep the sunny Seoul home café, window, espresso equipment and open notebook on the counter in the exact same positions. Keep Haru’s feet planted in the same place. Change only his expression and arms: bring the same upright white mug with the orange band gently to his lips for a careful sip, eyes half-lidded as he evaluates the taste. Lower the free hand to a relaxed position close to his apron, with loose fingers. Preserve the sunlight, counter shadows and the visibility of the notebook.

GRAPHIC STYLE: Match the reference’s early-2000s PS2-era open-world 3D game screenshot aesthetic: low-poly geometry, slightly blocky hands, low-resolution face, clothing and environment textures, simple baked shadows, existing distance fog where present, and slightly jagged edges. Keep the muted palette and dry game-cutscene humour. No photorealism, modern high-end game rendering or 2D cartoon style. Do not imitate any specific existing game.
CAMERA: Lock to the attached third-person game view. No camera movement, reframing, zoom, rotation, lens change or new crop.
NO TEXT OR UI: No readable letters, real brands, logos, HUD, minimap, health bar, subtitles, watermark, phones, tablets or displayed screens. Preserve any illegible background signage as illegible.
SETTING: Preserve the reference’s Seoul, South Korea setting and all background geometry.
OUTPUT: One portrait 2:3 image, 1024×1536. Keep the face and key action in the central area, with no important new detail in the outer 10% on any side. Preserve alignment for 4:5 and 9:16 cropping. Save only as assets/ps2/scene-6a.png.
```

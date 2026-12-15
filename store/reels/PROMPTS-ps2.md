# 캐러셀 · 6편 릴스 — 2000년대 게임 속 하루 (`carousel-ps2.html`, `reel-ps2.html`)

요청 흐름: 사용자가 다른 계정의 "GTA 한국판 이미지 생성 프롬프트" 캐러셀(게임 주인공이 한국 편의점에서 불닭을 먹으며 우는 장면)을 보내 "Gta" →
기존 게임 캐릭터 · 게임 이름 · 실제 브랜드 포장은 쓰지 않고(저작권 · 상표, 없는 제휴처럼 보이는 문제) 같은 공식을 우리 캐릭터로 바꾸자고 제안 →
"버전으로도 만들어줄래" → 같은 장면으로 "영상 만들어봐"(6편 릴스, 아래). 가져온 것은 공식뿐이다: 2000년대 초 3D 게임 그래픽의 향수 + 서울의 일상 + 과장된 무표정 리액션.

- 그림: Codex CLI 이미지 생성. 4편 일러스트 캐스트 A(비니 바리스타 하루)의 `a-neutral` · `a-happy`를 한 장에 붙여 참고로 첨부하고, 그림체는
  "early-2000s PS2-era open-world 3D game"이라고만 적었다(특정 게임 이름 없이, 기존 게임의 모습을 따라 하지 말 것, HUD · 글자 · 로고 · 화면 켜진 폰 없이).
  폰을 그리지 않게 한 까닭은 `img/PROMPTS.md`와 같다: 모델은 우리 앱이 아닌 앱 화면을 그린다. 진짜 앱 화면은 마지막 장에 넣었다(아래 "예시 원두명").
- 장면 6장(1024×1536)을 `assets/ps2/scene-1..6.webp`로 두고, 페이지가 자막 · 표시를 얹는다. 4:5(1080×1350)는 위아래를, 9:16(1080×1920)은 양옆을 잘라서
  프롬프트에 "가장자리 10%에는 중요한 것을 두지 말 것"을 넣었다.
- 렌더: `node store/reels/scripts/render-slides.js --count=7` → `out/ps2/slide-1..7.jpg`(캐러셀), `--h=1920` → `slide-N-916.jpg`(스토리 · 릴스).
- 정직: 모든 장 왼쪽 위에 "가상 캐릭터 하루 · AI로 만든 게임풍 장면", 마지막 장에 "게임풍 장면은 AI로 만든 이미지 · 화면의 기록은 예시예요".
  앱 화면의 22초(신맛이 튐 · 실패) · 29초(단맛 또렷 · 성공) 기록이 5장 자막 "22초는 시고, 29초는 달았다"와 같다. 후기 · 사용자 수 · 순위 · 긴급 압박 없음.

명령(장면 N마다 한 번, 셋씩 동시에):

```bash
codex exec -s workspace-write --skip-git-repo-check -i ref-a.png - < pN.txt      # → scene-N.png
```

## 장면과 자막

| 장 | 장면 | 자막 |
|---|---|---|
| 1 | 신맛 샷에 오만상 + 제목 "하루가 2000년대 게임 속 서울에 산다면" | 하루: 으… 첫 샷부터 시다. |
| 2 | 새벽 6시, 분쇄도 한 칸 | 하루: 한 칸만… 딱 한 칸만 곱게. |
| 3 | 만원 지하철에서 머그 사수 | 하루: 이 커피는… 내가 지킨다. |
| 4 | 한강 바람에 빗나간 물줄기 | 하루: …바람아. 지금 추출 중이야. |
| 5 | 밤에 노트에 적기 | 하루: 22초는 시고, 29초는 달았다. 적어 둔다. |
| 6 | 다음 날 아침, 그 값 그대로 | 하루: 어제 그 값 그대로. …이거지. |
| 7 | 실제 앱 기록 화면(예시 원두명으로 다시 캡처한 `assets/ps2/app-next-shots.webp`) + `이 레시피로 다시 추출` 강조 | "게임 밖 당신의 인생 샷도 적어 두면 다시 내릴 수 있어요" · `인생 샷 기록하기 →` · 프로필 링크에서 · 무료 / 첫 기록은 로그인 없이 |

예시 원두명: 처음에는 2편 캡처(`assets/reel-barista/next-shots.webp`)를 썼는데, 그 화면의 예시 기록 제목이 실제로 파는 원두 이름이었다.
같은 카드에 별점과 "신맛이 튐 · 실패"가 붙어 실제 상품을 깎아내리는 평가처럼 읽힐 수 있어(6편 Codex 1차 검수), 원두 이름만 "예시 하우스 블렌드" 등으로 바꿔
실제 앱을 다시 캡처했다: `NMC_EXAMPLE_BEANS=1 node store/reels/scripts/capture-barista.js store/reels/assets/shots-ps2` → `next-shots` · `rebrew`를
720px 폭 WebP로 줄여 `assets/ps2/app-next-shots.webp` · `app-rebrew.webp`. 캐러셀 6 · 7장은 이 화면과 줄인 6번 자막으로 다시 렌더했다.

## 프롬프트

앞부분(모든 장면 같음):

```
The attached image shows my own original character, Haru, drawn as a flat 2D illustration (two poses of the same man). Use your image generation tool to create ONE new image in which this same man appears as a character inside a video game.

CHARACTER (keep his design recognisable, same in every image): a tall, lanky man barista in his early thirties. Mustard-yellow ribbed fisherman beanie. Short, neat, boxed dark-brown beard covering the jaw, with a moustache. Big round bulb nose. Sleepy half-lidded eyes. Plain white crew-neck T-shirt with short sleeves, a charcoal-black canvas work apron over it (bib with a small chest pocket), straight blue jeans, black sneakers with white soles. When he holds a mug it is a white ceramic mug with an orange band. He is an original character: not based on or resembling any existing video game character, real person, mascot or cartoon.
```

장면(`SCENE:` 뒤):

- **1 신맛 샷에 오만상** — Morning in a small, cosy Seoul apartment home-café corner: a compact espresso machine and a small grinder on a wooden counter, a window behind showing apartment blocks. Haru has just sipped his first espresso of the day from a small white espresso cup and it is far too sour: his whole face scrunches into an exaggerated pained grimace, eyes squeezed shut with one tear on his cheek, lips puckered, shoulders hunched up, his other hand gripping the counter edge. Over-the-top game-character reaction.
- **2 새벽 6시, 분쇄도 한 칸** — 6 a.m. inside a small neighbourhood café in Seoul before opening: chairs still upside down on the tables, cold blue dawn light through the front window, a quiet street outside with a parked delivery scooter. Haru stands at the bar hunched over a coffee grinder, turning its grind dial by one tiny notch with two careful fingers, sweating with intense concentration, eyes narrowed, as if defusing a bomb.
- **3 만원 지하철에서 머그 사수** — Inside a packed Seoul subway car in the morning rush hour (bench seats along the sides, hanging hand straps, commuters in winter coats pressed together). Haru stands squeezed in the middle of the crowd, holding his white mug with an orange band high in front of his chest with both hands, elbows out to shield it, jaw set, eyes wide and determined, as the crowd presses in around him.
- **4 한강 바람에 빗나간 물줄기** — A windy afternoon on a picnic mat in a Han River park in Seoul (the wide river, a long bridge and apartment towers in the hazy distance, grass and a walking path). Haru kneels on the mat pouring hot water from a gooseneck kettle into a pour-over dripper sitting on a glass server, but a strong gust blows the thin stream of water sideways, missing the dripper completely; leaves fly past. He is frozen stiff, staring at the stream with a blank, deadpan face.
- **5 밤에 노트에 적기** — Late at night in a small Seoul apartment: a desk by the window with city lights outside, a warm desk lamp the only light. Haru sits hunched at the desk writing very seriously in an open paper notebook with a pen, brow furrowed in deep focus, his white mug with an orange band beside the notebook. The notebook pages show only blank lines and boxes, no readable writing.
- **6 다음 날 아침, 그 값 그대로** — The next morning back at the same small, sunny Seoul home-café corner (compact espresso machine and grinder on a wooden counter, window with apartment blocks, bright sunlight). Haru takes a sip from his white mug with an orange band and is deeply satisfied: eyes closed as happy upward arcs, a big content grin, his free hand making a small fist pump at shoulder height. An open paper notebook lies on the counter beside the machine.

뒷부분(모든 장면 같음):

```
GRAPHIC STYLE: an in-game screenshot from an early-2000s PS2-era open-world 3D video game. Low-poly 3D character model with slightly blocky hands and simple low-resolution textures on the face and clothes; low-resolution, slightly blurry early-2000s environment textures; flat lighting with simple baked shadows; light distance fog; slightly jagged edges. It must clearly look like a retro video game screenshot: not a photo, not modern high-end game graphics, not a 2D cartoon. Do not copy the look of any specific existing game. Awkward but funny game-character expression, deadpan humour.
CAMERA: third-person game camera, a little above the character, showing him and the surroundings clearly.
NO TEXT: no game HUD, no minimap, no health bar, no on-screen UI, no subtitles, no watermark. No readable letters anywhere: shop signs, posters and packaging use unreadable fake glyphs or plain shapes; no real brand names or logos. No phones, tablets or screens.
SETTING: Seoul, South Korea, with natural, realistic Korean streets, buildings, shops and transport for the scene.
OUTPUT: portrait 2:3 canvas (1024x1536). Keep the character's face and the key action inside the central area; leave the outer 10% on every side free of important details, because the image will be cropped to 4:5 and 9:16.

Save the final image as scene-N.png in the current working directory. Do not create or change any other file.
```

## 게시글 캡션

```
하루가 2000년대 게임 속 서울에 산다면 🎮☕

첫 샷부터 시큼해서 오만상,
새벽 6시 그라인더 앞에선 폭탄 해체하듯 딱 한 칸,
만원 지하철에선 머그 사수,
한강에선 바람이 추출을 방해하고…

그래도 밤에 적어 둔 한 줄이 다음 날 아침을 살렸어요.
22초는 시고, 29초는 달았다.

Note My Coffee에 남겨 두면 '이 레시피로 다시 추출' 한 번에 어제 그 값이 그대로 채워져요.
실패한 샷도 같이 적어 두세요. 다음 샷이 쉬워져요.

여러분은 몇 번째 장면이 제일 공감되나요? 댓글로 번호만 남겨 주세요 👇

설치 없이 웹에서 무료로 쓸 수 있고, 첫 기록은 로그인 없이 남길 수 있어요.
👉 프로필 링크에서 오늘의 한 잔부터 기록해 보세요.

하루는 가상 캐릭터이고, 게임풍 장면은 AI로 만든 이미지예요. 앱 화면의 기록은 예시예요.

#NoteMyCoffee #홈카페 #홈바리스타 #커피기록 #레트로게임
```

해시태그는 5개까지(브랜드 1 · 큰 커뮤니티 2 · 주제 2). 게시할 때 인스타그램의 AI 레이블도 켠다.

## 6편 릴스 (`reel-ps2.html`, 26.0초, v3)

사용자 피드백 "캐릭터가 움직였으면 좋겠고 노트에 적는게 아니라 내 앱을 사용하는거로 해야지 그리고 캐릭터는 반팔인데 나머지는 다 겨울 옷이라
어울리지 않아보여. Gta스럽게 다시 만들어봐."로 다시 만든 판. 연출 · 소재 · 움직임 만드는 법 · 프롬프트는 `STORYBOARD-ps2-v3.md`에 있다.

- **움직임**: 골목에서 하루가 걷고(뒷모습 걷기 스프라이트 8프레임, 등 뒤에 바짝 붙은 추적 카메라), 실내에서는 Codex 키프레임 34장과 그 사이
  광학 흐름 모핑 프레임으로 컵을 들고 마시고 내리고, 다이얼로 손을 뻗어 한 칸 돌린다(`scripts/ps2-motion.py`).
- **앱**: 노트 장면을 빼고, 어깨 너머 폰 화면에 실제 앱 캡처(예시 원두명)를 깔았다. 22.0초 → `이 한 잔 기록하기` → 메모 · 실패 → 저장,
  29.0초 → 메모 · 성공 → 저장 → 실제 기록 목록(29s 성공 위 22s 실패). 폰 화면은 이미지 모델이 그리지 않았다(초록으로 비운 화면을 알파로 뚫음).
- **여름옷**: 골목 NPC까지 모두 반팔 · 부채 · 썬캡 · 반바지 차림. 롱패딩의 지하철, 점퍼의 한강 장면은 뺐다.
- **게임 문법**: 3인칭 추적 카메라, 우리가 그린 원형 미니맵, 목표 문구와 ✓, 목적지 핀과 남은 거리, 대화 상자, "미션 완료" 카드.
  모두 브랜드 색과 Pretendard. GTA의 이름 · 로고 · 글꼴 · 미션 완료 화면 · 수배 별 · 게임 속 폰 UI · 레이더 디자인은 쓰지 않았다.

| 시간 | 장면 | 화면 · 자막 | 소리 |
|---|---|---|---|
| 0–4.19 | 여름 아침 골목 | 하루가 걸어 들어감 · 제목 "하루가 2000년대 게임 속 서울에 산다면" · 목표 "카페로 가서 첫 샷 뽑기" · 미니맵 · 핀 40m→14m | 첫 프레임에 G-funk 비트 · 베이스가 들어옴 · 매미 · 지나가는 스쿠터 · 발소리 9번 |
| 4.19–6.98 | 카페 카운터 | 컵을 들어 마심 → 5.58 오만상 + "으… 첫 샷부터 시다." → 6.28 흘겨봄 · 목표 "첫 샷 맛보기" | 라디오 지직 · 목표 알림 · 블립 |
| 6.98–9.77 | 폰 · 실제 앱 | 22.0초 → 7.67 탭 → 저장 폼, 메모 · 실패 테두리 → 9.07 저장 탭 · 위쪽 한 줄 "22초에 시다." → "앱에 남겨 둔다." | 배경음이 먹먹해짐 · 블립 · 클릭 2 · 저장음 |
| 9.77–12.56 | 그라인더 | 손을 뻗어 잡고 10.81 한 칸 돌림 → 11.51 놓음 · "딱 한 칸만… 곱게." · 목표 "분쇄도 한 칸 곱게" ✓ | 목표 알림 · 블립 · 딸깍 · 목표 완료 |
| 12.56–16.74 | 두 번째 샷 | 마시고 컵을 내림 → 14.30 놀람 + "…29초. 이번엔 달다." → 15.35 웃음 · 작은 주먹 · 목표 "두 번째 샷 맛보기" | 목표 알림 · 블립 |
| 16.74–19.53 | 폰 · 실제 앱 | 29.0초 → 17.27 탭 → 메모 · 성공 테두리 → 18.14 저장 → 기록 목록 · 18.31 "미션 완료 / 인생 샷 29초 레시피 저장" · "이 값은 저장." | 배경음이 먹먹해짐 · 블립 · 클릭 2 · 18.31 음악이 내려가고 미션 완료 스팅어 |
| 19.53–22.33 | 앱 엔드카드 | 실제 로그북(예시 기록) → 29s · 22s 테두리 → 21.39 `이 레시피로 다시 추출` → 어제 값이 채워진 실제 기록 화면 | 음악 복귀 · 목표 알림 · 클릭 · 목표 완료 · 마지막 3박은 저역이 빠짐 |
| 22.33–26.0 | CTA | `인생 샷 기록하기 →` · 프로필 링크에서 · 무료 / 첫 기록은 로그인 없이 | 곡의 드롭(킥 · 베이스가 돌아옴) |

- 표시: 왼쪽 위 "가상 캐릭터 하루 · AI 이미지", 폰 컷에서는 "… · 앱 화면은 실제 캡처 · 예시 기록", 엔드카드부터 "… · 예시 기록"(맨 위 레이어).
  목표 · 자막 · 카드 · CTA는 릴스 UI 안전 영역(위 220 · 아래 320 · 오른쪽 130px) 안.
- 흔들림 없음: 카메라는 장면마다 한 방향 · 일정한 속도, 팝 · 바운스 · 펀치 줌 없음, 앱 화면은 탭한 순간 디졸브 없이 바뀜. 프레임 차이는 컷에서만 튐.
- 캐릭터 둘레 떨림 수정(사용자 피드백 "캐릭터 주변이 흔들리는 오류 잡아줘"): 키프레임을 반투명으로 섞어 소매가 비치고 셔츠가 벽으로 번지던 것,
  모핑이 팔 둘레 벽을 끌던 것, 불투명 크롭 사각형이 다시 그려지며 떨리던 것(크롬 `will-change` 레이어), 쉬고 있는 소매의 색이 키마다 바뀌던 것을
  고쳤다. 크롭은 알파 WebP, 영역 밖은 언제나 첫 그림. 팔뚝이 꺾여 그려진 k4-1b는 다시 그렸다. 자세한 내용은 `STORYBOARD-ps2-v3.md`의 움직임 절.
- 소리(`audio/cues-ps2.json`, 31큐, 소리 4차): 오픈월드 게임의 차 라디오 느낌. 배경음은 사용자가 Pixabay에서 받은 다섯 곡 중 Codex가 고른
  Black-Knight98 "G-Funk Vibes"(`PICK-codex-ps2-bgm.md`)를 음높이를 유지한 채 86 BPM으로 늘려 컷 박자에 맞췄다(곡 74.684초부터, 드롭이 CTA에).
  효과음은 직접 합성한 라디오 지직 · 목표 알림 · 목표 완료 · 매미 · 스쿠터 · 미션 완료 스팅어(`scripts/synth-sfx.py`)와 v3의 `sfx-step` · `sfx-blip` ·
  `sfx-save`, Pixabay 탭 `click`. 특정 게임의 음악 · 효과음 · 징글은 쓰지 않았다. 완성본 −14.3 LUFS · 트루피크 −3.0 dBTP · LRA 2.1 LU.
  Codex 선곡(`PICK-codex-ps2-bgm.md`) → 사운드 최종 검수(`REVIEW-codex-ps2-audio1.md`) 게시 가능. 자세한 내용은 `STORYBOARD-ps2-v3.md`의 소리 절.
- 검수: Codex 9차(`REVIEW-codex-ps2-v9.md`) → 10차 → 11차 → 12차 → 13차(`REVIEW-codex-ps2-v13.md`) → 흔들림 1 · 2 · 3차
  (`REVIEW-codex-ps2-shake3.md` 게시 가능). 항목은 `STORYBOARD-ps2-v3.md`의 검수 절.

### 이전 버전 (v1 · v2)

v2 키프레임(`assets/ps2/scene-1a · 1b · 2a · 3a · 4a · 4b · 5a · 6a.webp`)은 v3에서 쓰지 않아 지웠다. 커밋 8d1cb5d에 남아 있다.

캐러셀과 같은 그림 6장(한강은 키프레임으로 대신) + 장면마다 자세 · 표정만 바뀐 키프레임 8장(v2, 아래), 느린 카메라(장면마다 한 방향으로 일정한 속도의 밀기 · 당기기 · 옆 흐름),
게임 대화 상자 자막, 실제 앱 엔드카드를 얹은 영상판. 컷과 키프레임 교체는 4 · 5편과 같은 배경음 "Chimes"(86 BPM, 한 마디 2.79초, 한 박 0.70초)의 박에 맞추고,
CTA가 곡의 프레이즈 첫 박(22.33초)에 온다.

| 시간 | 장면 | 자막 · 화면 | 소리 |
|---|---|---|---|
| 0–4.19 | 1 신맛 샷 | 제목 "하루가 2000년대 게임 속 서울에 산다면", 얼굴로 천천히 밀기 · `1a` 기대에 찬 첫 모금 → 0.70 오만상 + 하루: 으… 첫 샷부터 시다. → 2.79 `1b` 한쪽 눈으로 잔을 흘겨봄 | 블립 |
| 4.19–6.98 | 2 새벽 카페 | 다이얼로 천천히 밀기 · 하루: 한 칸만… 딱 한 칸만 곱게. · 5.58 `2a` 손을 살짝 뗌(3프레임 디졸브) | 우시 · 블립 · 5.58 다이얼 딸깍 |
| 6.98–9.77 | 3 지하철 | 옆으로 천천히 흐름 · 하루: 이 커피는… 내가 지킨다. · 8.37 `3a` 머그를 가슴팍으로 바짝 당김 | 우시 · 블립 |
| 9.77–12.56 | 4 한강 | 옆으로 천천히 흐름 · `4a` 물줄기가 드리퍼 한가운데로 → 10.47 `4b` 바람에 드리퍼를 넘어 서버 옆에 떨어짐 + 하루: …바람아. / 지금 추출 중이야.(이 장면만 대화 상자를 위쪽 오른편에 두 줄로) | 10.47 바람 우시 · 블립 |
| 12.56–16.74 | 5 밤 노트 | 하루: 22초는 시고, 29초는 달았다. → 13.95 적어 둔다. · 13.86 "기록 저장 중…" → 15.35 "✓ 기록 저장 완료"와 `5a` 펜을 듦(3프레임 디졸브) | 블립 2 · 저장음 |
| 16.74–19.53 | 6 다음 날 | 천천히 당겨 넓게 · `6a` 조심스러운 한 모금 + 하루: 어제 그 값 그대로. → 18.14 미소와 주먹 + …이거지. | 우시 · 블립 · 18.14 딩 |
| 19.53–22.33 | 앱 | 오른쪽에서 밀려 드는 엔드카드: 실제 로그북(예시 기록) → 20.5초 29s · 22s 두 칸 테두리 → 21.39초 `이 레시피로 다시 추출` 탭 → 21.6초 29.0초가 채워진 실제 기록 화면 + "어제 값이 그대로 채워져요" | 우시 · 팝 · 클릭 · 체크 |
| 22.33–26.0 | CTA | `인생 샷 기록하기 →` · 프로필 링크에서 · 무료 / 첫 기록은 로그인 없이 | 벨 |

- 표시: 왼쪽 위에 "가상 캐릭터 하루 · AI 이미지", 엔드카드부터 "… · 예시 기록". 저장 배지 · 자막 · CTA는 릴스 UI 안전 영역(위 220 · 아래 320 · 오른쪽 130px) 안.
- 탭 뒤 화면은 앱이 실제로 하는 일과 같다: 로그북의 `이 레시피로 다시 추출`이 기록 화면을 열고 추출 모드와 수치를 채운다(`logbook.js` · `main.js`).
- 소리(`audio/cues-ps2.json`, 19큐): 4 · 5편과 같은 Pixabay 음원(`bgm-chimes` 곡 22.32초부터, `whoosh`, `click`, `ding`, `pop`, `bell`) +
  직접 합성한 대화 상자 소리 `sfx-blip`(줄마다 한 번, −30), 저장음 `sfx-save`, 체크음 `sfx-check`(`scripts/synth-sfx.py`).
  완성본 −14.9 LUFS · 트루피크 −2.3 dBTP · LRA 2.8 LU(블립과 우시가 겹치는 박에서 AAC 피크가 올라 마스터 목표를 −2.5 dBTP로).
- 검수: Codex 1차(`REVIEW-codex-ps2-v1.md`, 수정 후 재검수 — 실제 원두명 · 저장 배지 오른쪽 여백 · 탭 결과) → 2차(1차 세 건 해결, 첫 제목 '속'이
  오른쪽 안전선을 넘음) → 3차(소스만 고치고 `--still`로 스틸만 찍어 영상이 그대로였던 것을 짚음 — `render.js --still`은 영상을 만들지 않는다)
  → 다시 렌더 · 믹싱한 4차(`REVIEW-codex-ps2-v4.md`) **게시 가능**. 엔드카드 로고 · 헤드라인은 밀기가 끝난 뒤 제자리에서 나타난다.
- 흔들림 수정(사용자 피드백 "너무 어색하고 흔들림이 있어"): 프레임 간 차이를 재 보니 1.4초 펀치 줌(그림이 0.07초에 16% 확대 + 흔들기),
  컷마다 4% 튀던 줌, 5.6초 다이얼 반동, 지하철의 상시 좌우 흔들림 · 기울기, 10.5초 돌풍, 17.4초 펀치가 모두 덜컹으로 보였다. 정지 그림에서는
  4편 피드백처럼 튐 · 흔들기가 어색하다. 카메라를 장면마다 한 방향 · 일정한 속도(이징 없음, 최대 약 1.2px/프레임, 가장자리 여유 20px 이상)로만
  움직이고, 흰 플래시 · CTA 로고 흔들기 · 저장 배지 튕김 · 링 맥박도 뺐다. 고친 뒤 프레임 간 차이는 컷에서만 튀고 장면 안에서는 고르다.
  소리는 펀치에 붙었던 보잉과 돌풍 우시를 빼고, 딩을 '…이거지.' 뒤 박으로 옮김.
  Codex 5차(`REVIEW-codex-ps2-v5.md`) **게시 가능**: 0.1초 간격 197장 · 배경 추적에서 덜컹 · 방향 반전 · 픽셀 계단 떨림 없음. 제안대로 한강 흐름을
  100 → 76px로 줄이고 저장 배지는 문구와 체크만 바뀌게(확대 모션 뺌).
- v2 "코덱스로 연결해서 퀄리티 높게"(`STORYBOARD-ps2-v2.md`): 정지 그림 한 장에 카메라만 움직이니 슬라이드쇼처럼 보였다. 영상 생성은 쓸 수 없어
  Codex가 연출을 짜고(장면마다 "같은 장면 · 같은 카메라에서 바뀐 순간" 키프레임, 웃음이 생기는 전후 대비, 박별 타임라인, 대화 상자 자막),
  그 프롬프트로 원본 그림을 참고로 넣어 키프레임 7장을 편집 생성했다(`codex exec -i scene-N.png`, 넷 · 셋씩 동시에). 배경은 원본과 픽셀 단위로 같아
  (위상 상관 정렬에서 이동 0px, 바깥 띠 차이 중앙값 0) 컷을 해도 배경이 튀지 않는다. 손만 조금 움직이는 2a · 5a는 컷이 튐처럼 보여 3프레임 디졸브.
  웹P는 원본과 같은 품질 90. 자막은 타자 효과 대신 줄 단위 대화 상자(어두운 반투명 상자 + 머스터드 이름표, 둘째 줄 자리를 처음부터 잡아 상자가
  커지지 않고, 이어지는 대사는 컷을 넘어 상자가 그대로)로 바꿔 특정 게임의 자막 모양과도 거리를 뒀다.
  Codex 6차(`REVIEW-codex-ps2-v6.md`, 수정 후 재검수): 한강에서 상자가 드리퍼 · 서버를 가리고 물보라가 오른쪽 버튼 열에 놓임, AAC 트루피크 −1.6 dBTP
  → 한강만 상자를 위(top 300)로, 카메라 1.05배 · 흐름 −90 → −118px로 물보라를 x ≤ 950 안에(10.47초 약 930), 마스터 목표 −2.5 dBTP, 디졸브 0.2 → 0.1초.
  7차(`REVIEW-codex-ps2-v7.md`): 상자가 비니 위를 60px 덮고, 물방울 바깥쪽은 여전히 x > 950. 원본 물보라가 그림 오른쪽 끝(그림 x≈960/1024)이라
  카메라로는 못 피한다(화면 오른쪽 끝까지 그림이 차야 해서 물보라가 버튼 열과 130px 이상 떨어지려면 1.6배 넘게 확대해야 함). 원본을 참고로 넣어
  물줄기만 고친 `scene-4b`를 Codex로 새로 만들고(아래 프롬프트, 배경 이동 0px), 카메라를 1.06배 · −60 → −100px, 상자는 이 장면만 위쪽 오른편
  (top 228 · left 420)에 두 줄로. 원본 `scene-4.webp`는 캐러셀에만 쓴다.
  `scene-4b` SCENE EDIT(앞뒤 문단은 4a와 같음): "Keep the Han River, bridge, skyline, path, pedestrians, tree, grass, picnic mat, glass server, dripper,
  the kettle, Haru's pose and his blank deadpan face exactly as in the attached image. Change only the water stream and its splash: a gust still
  blows the thin stream from the kettle spout sideways so it completely misses the dripper, but the stream now arcs a shorter distance and lands
  on the picnic mat a little to the right of the glass server, about one dripper-width away from it, with a small splash there. The landing point
  and every droplet of the splash must stay well inside the picture, clearly left of the right-hand quarter of the image. Remove the old splash
  near the right edge of the image. Keep the few leaves flying in the air."
  Codex 8차(`REVIEW-codex-ps2-v8.md`) **게시 가능**: 물보라 오른쪽 끝 x≈775 · 아래 y≈1600, 상자는 AI 표기 · 비니와 겹치지 않음, −14.9 LUFS · −2.3 dBTP.

```bash
NMC_EXAMPLE_BEANS=1 node store/reels/scripts/capture-barista.js store/reels/assets/shots-ps2   # 예시 원두명 캡처(줄인 결과만 assets/ps2/에 커밋)
python3 store/reels/scripts/ps2-cutout.py SRC_DIR    # v3: 걷기 스프라이트 · 폰 키잉, 앱 캡처를 폰 화면 비율로(SRC_DIR = Codex가 그린 PNG)
python3 store/reels/scripts/ps2-motion.py SRC_DIR    # v3: 실내 키프레임 → 모핑 중간 프레임 · 크롭 · motion.js
node store/reels/scripts/render.js store/reels/out/reel-ps2-silent.mp4 --page=reel-ps2.html
python3 store/reels/scripts/synth-sfx.py && cd store/reels && python3 scripts/mix-audio.py audio/cues-ps2.json   # → out/note-my-coffee-reel-ps2.mp4
```

### 릴스 캡션

```
하루가 2000년대 게임 속 서울에 산다면 🎮☕

미션: 카페로 가서 첫 샷 뽑기.
첫 모금부터 시큼해서 오만상 😖
22초, 앱에 '실패'로 남겨 두고
분쇄도는 딱 한 칸 곱게.

두 번째 샷 29초… 이번엔 달다.
'성공'으로 저장하면 미션 완료 ✅

Note My Coffee에 남긴 기록은 '이 레시피로 다시 추출' 한 번에 어제 값이 그대로 채워져요.

여러분의 인생 샷은 몇 초였나요? 댓글로 알려 주세요 👇

설치 없이 웹에서 무료로 쓸 수 있고, 첫 기록은 로그인 없이 남길 수 있어요.
👉 프로필 링크에서 오늘의 한 잔부터 기록해 보세요.

하루는 가상 캐릭터이고, 게임풍 장면은 AI로 만든 이미지예요. 앱 화면은 실제 캡처이고, 기록은 예시예요.

#NoteMyCoffee #홈카페 #홈바리스타 #커피기록 #레트로게임
```

캐러셀과 같은 다섯 태그. 게시할 때 인스타그램의 AI 레이블을 켜고, 원본 오디오가 곧 배경음이라 음악을 따로 더하지 않는다.

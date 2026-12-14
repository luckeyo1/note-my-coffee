# 캐러셀 — 2000년대 게임 속 하루 (`carousel-ps2.html`)

요청 흐름: 사용자가 다른 계정의 "GTA 한국판 이미지 생성 프롬프트" 캐러셀(게임 주인공이 한국 편의점에서 불닭을 먹으며 우는 장면)을 보내 "Gta" →
기존 게임 캐릭터 · 게임 이름 · 실제 브랜드 포장은 쓰지 않고(저작권 · 상표, 없는 제휴처럼 보이는 문제) 같은 공식을 우리 캐릭터로 바꾸자고 제안 →
"버전으로도 만들어줄래". 가져온 것은 공식뿐이다: 2000년대 초 3D 게임 그래픽의 향수 + 서울의 일상 + 과장된 무표정 리액션.

- 그림: Codex CLI 이미지 생성. 4편 일러스트 캐스트 A(비니 바리스타 하루)의 `a-neutral` · `a-happy`를 한 장에 붙여 참고로 첨부하고, 그림체는
  "early-2000s PS2-era open-world 3D game"이라고만 적었다(특정 게임 이름 없이, 기존 게임의 모습을 따라 하지 말 것, HUD · 글자 · 로고 · 화면 켜진 폰 없이).
  폰을 그리지 않게 한 까닭은 `img/PROMPTS.md`와 같다: 모델은 우리 앱이 아닌 앱 화면을 그린다. 진짜 앱 화면은 마지막 장에 2편 캡처로 넣었다.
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
| 6 | 다음 날 아침, 그 값 그대로 | 하루: 어제 적어 둔 그 값 그대로. …이거지. |
| 7 | 실제 앱 기록 화면(2편 캡처 `next-shots.webp`) + `이 레시피로 다시 추출` 강조 | "게임 밖 당신의 인생 샷도 적어 두면 다시 내릴 수 있어요" · `인생 샷 기록하기 →` · 프로필 링크에서 · 무료 / 첫 기록은 로그인 없이 |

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

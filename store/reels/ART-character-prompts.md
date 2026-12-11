# 4편 일러스트 캐스트 — Codex 이미지 생성 프롬프트

`?art=a|b|c`의 캐릭터 그림(`assets/characters/*.webp`)은 Codex CLI의 이미지 생성 도구로 그렸다. 사용자가 "캐릭터 그림 방식을 바꾸자 ·
Codex로 퀄리티 높게"라고 해, 코드로 그린 도형(`character-adult.js`) 대신 같은 디자인을 일러스트로 다시 그린 것.

순서: ① 캐릭터마다 기준 그림 1장(사용자가 고른 세 후보 보드 `out/haru-adult-cast.jpg`를 참고로 첨부) → ② 기준 그림을 첨부해 자세 7개
(`think` · `surprise` · `happy` · `poke` · `aim` · `cheer` · `wave`)와 중간 자세 2개(`lower` · `pump`) → ③ `scripts/art-cutout.py`가 마젠타 배경을 지우고 크기 · 위치를 맞춰
WebP와 `meta.js`를 만든다. A의 기준 그림은 머그를 든 손이 화면 왼쪽에 오도록 좌우를 뒤집어 썼다(빈 손이 오른쪽의 폰 · CTA를 가리키도록).
처음 만든 `point`(팔을 끝까지 뻗어 가리키기)는 손끝이 버튼 · CTA보다 훨씬 멀리 나가 `poke`(손가락을 위로) · `aim`(팔을 굽혀 가까이 가리키기)으로 바꿨다.
검수(일러스트 v1)에서 턱 괸 손(1.77초)과 만세한 팔(20.67초)이 한 프레임 만에 바뀐다는 지적을 받아 중간 자세 `lower` · `pump`를 더 그렸고,
B는 놀라며 손을 펼치면 확대 카드의 버튼 글자를 가려 `surprise`만 머그를 두 손으로 쥐는 자세로 다시 그렸다(아래 표).

명령(캐릭터 k, 자세 n마다 한 번):

```bash
codex exec -s workspace-write --skip-git-repo-check -i board.jpg - < hero-k.txt      # → hero-k.png
codex exec -s workspace-write --skip-git-repo-check -i hero-k.png - < k-n.txt        # → pose-k-n.png
python3 store/reels/scripts/art-cutout.py <그림 폴더>                                # → assets/characters/
```

참고 이미지(사용자가 보낸 스트릿 캐릭터 5장)는 이미지 생성에 넣지 않았다. 그림체는 아래 말로만 정했고, 실존 인물 · 브랜드 · 로고 · 글자를
그리지 말라고 매번 적었다.

## 공통 스타일 (모든 프롬프트 끝에 붙임)

```
STYLE (keep identical in every image): flat 2D vector illustration in a street-art sticker style. Thick, even, solid black outlines (about 1.5% of image height). Flat colour fills, no gradients, no textures, at most one slightly darker flat tone for shadows. Simple solid black dot eyes under heavy, half-closed lids; a big round nose; small mouth. Real-ish adult proportions (about 6.5 heads tall), long legs, natural hands with four fingers and a thumb. Deadpan, dry-humour attitude. Retro screen-print feel, crisp and clean, high quality. Original character: not based on any real person, brand, mascot or existing cartoon. No logos, no letters or text anywhere, no patterns with writing.
FRAMING: one character only, full body from head to shoes, standing on nothing, centred, facing the viewer at a slight three-quarter angle, with a small margin around the figure. Portrait 2:3 canvas (1024x1536).
BACKGROUND: completely flat solid pure magenta #FF00FF everywhere behind the character, edge to edge. No floor, no ground shadow, no other objects.
```

## 기준 그림

프롬프트 앞부분: "The attached board shows three original characters I designed (A left, B middle, C right). Redraw character X at much higher illustration quality, keeping his/her design:"

- A — tall, lanky man barista in his early thirties. Mustard-yellow ribbed fisherman beanie. Short, neat, boxed dark-brown beard covering the jaw, with a moustache. Big round bulb nose. Plain white crew-neck T-shirt with short sleeves, a charcoal-black canvas work apron over it (bib with a small chest pocket), straight blue jeans, black sneakers with white soles. Holding a white ceramic coffee mug with an orange band in his left hand at chest height; right arm relaxed at his side. Expression: deadpan, sleepy half-lidded eyes, tiny neutral mouth inside the beard.
- B — a short, round, stocky man in his forties with a soft belly. Dark buzz-cut hair. A thick, droopy dark walrus moustache that hides his upper lip. Very sleepy heavy eyelids over dot eyes. Big round ball nose. Forest-green oversized hoodie with a kangaroo pocket and two white drawstrings, sleeves slightly too long. Black knee-length shorts. White tube socks pulled up to mid-calf with two blue stripes at the top. Black sneakers with white soles. He holds a white ceramic coffee mug with a cobalt-blue band in the hand on the LEFT side of the image, at chest height; the other arm hangs relaxed on the RIGHT side of the image. Expression: deadpan, unimpressed.
- C — a tall, slender woman in her late twenties. Long, straight, glossy black hair falling past her shoulders, with blunt straight-cut bangs. A long straight nose, calm half-lidded dot eyes, small mouth. One small gold hoop earring. An oversized chunky cobalt-blue knit sweater with ribbed cuffs and hem, sleeves pushed slightly. Wide-leg cream trousers. White sneakers. She holds an iced latte in a clear plastic cup with ice cubes and a straw in the hand on the LEFT side of the image, at chest height; the other arm hangs relaxed on the RIGHT side of the image. Expression: deadpan, cool, unbothered. Fully clothed, modest, everyday streetwear.

## 자세

프롬프트 앞부분(기준 그림 첨부): "The attached image is my original character. Draw the SAME character again — identical face, hair, beard or moustache, nose, outfit, colours, drink, proportions, outline weight and drawing style, same size in the frame (head near the top, shoes near the bottom, same scale as the reference) — only the pose and expression change:" — 뒤에 아래 한 줄, 이어서 "Keep the legs and feet standing as in the reference. Do not add any props, effects, motion lines, symbols or text."와 공통 스타일.

| 자세 | 설명 | 릴스에서 |
|---|---|---|
| `think` | Thinking, trying to remember something: the free hand on the RIGHT side of the image is raised so its loose fist rests under the chin; the other hand on the LEFT side of the image still holds the drink at chest height exactly as in the reference. Eyes glance up and to the side under heavy lids, one eyebrow raised, mouth a small flat pout. Puzzled, deadpan. | 0–1.75초 훅(턱 괴기 · ? · 땀방울) |
| `surprise` | Sudden realisation: eyes wide open (bigger round dot eyes, lids lifted), eyebrows high, mouth a small round 'o', shoulders slightly up. The free hand on the RIGHT side of the image is raised beside the shoulder with fingers spread. The drink stays in the hand on the LEFT side of the image. | 4.72초 "번뜩!" |
| `happy` | Pleased and satisfied: eyes closed as upward happy arcs, big open grin showing the top teeth, head tilted slightly. The free hand on the RIGHT side of the image relaxed at the side. The drink stays in the hand on the LEFT side of the image. | 5.25–7.7 · 14.72–16.6초, 엔드카드 도착 |
| `poke` | Pressing a button that is up high: the free arm on the RIGHT side of the image is raised up beside the head, elbow slightly bent, with the index finger extended pointing straight up and a little to the right, the fingertip about one head-height above the top of the head and just to the right of it; other fingers curled. Eyes look up at the fingertip, mouth a small focused line. The drink stays in the hand on the LEFT side of the image. | 11.85–13.0초 버튼 탭(손끝이 버튼 왼쪽 아래 모서리에 닿게 몸을 옮김) |
| `aim` | Pointing at something close by on the right: the free arm on the RIGHT side of the image has the elbow bent and tucked near the waist, the forearm held level in front of the body and the index finger pointing straight to the right, the fingertip only about one head-width beyond the side of the body at chest height; other fingers curled. Eyes look toward the fingertip, small confident smile. The drink stays in the hand on the LEFT side of the image. | 21.35–23.3초 CTA 가리키기 |
| `cheer` | Celebrating a small win: the free hand on the RIGHT side of the image punches straight up above the head in a fist; eyes closed as happy arcs, big open grin showing the top teeth. The drink stays in the hand on the LEFT side of the image. | 19.0–20.6초 만세 |
| `wave` | Saying goodbye with a wink: the free hand on the RIGHT side of the image is raised beside the head with an open palm, waving. The eye on the RIGHT side of the image is winking (closed as a curved line), the other eye open. Friendly closed-mouth smile. The drink stays in the hand on the LEFT side of the image. | 23.3초부터 윙크 · 손 흔들기 |
| `lower` | Lowering the thinking hand: the free hand on the RIGHT side of the image has just left the chin and is halfway down, relaxed and open in front of the chest at about armpit height, elbow bent and close to the body, fingers loosely together. Eyes calm, half-closed lids looking ahead, mouth a small neutral line. The drink stays in the hand on the LEFT side of the image, held exactly as in the reference. | 중간 자세, 몇 프레임만: 1.66초(think → neutral), 11.76초 · 13.0초(poke 앞뒤) |
| `pump` | A small fist pump: the free hand on the RIGHT side of the image is a fist held at shoulder height beside the body, elbow bent and pointing down, forearm vertical; eyes closed as happy arcs, open grin showing the top teeth. The drink stays in the hand on the LEFT side of the image, held exactly as in the reference. | 중간 자세, 몇 프레임만: 18.9초(만세 직전), 20.62초(cheer → happy) |
| B `surprise` (다시 그림) | Startled: eyes wide open (black dot pupils with white showing all around), eyebrows raised high, mouth a small round open 'o'; shoulders lifted a little. BOTH hands now hold the mug close in front of the chest: the free hand on the RIGHT side of the image has come across and wraps around the mug too, so no hand or arm sticks out to the right of the body. | B만 4.72초. 몸이 넓은 B가 손을 펼치면 확대 카드의 "이 레시피로 다시 추출"을 가려서 |
| `neutral` | 기준 그림 그대로 | 나머지 구간(숨쉬기 · 말할 때 살짝 들썩임 · 끄덕임은 코드로) |

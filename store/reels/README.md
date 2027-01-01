# 인스타그램 릴스 (1080 × 1920)

이 폴더는 릴스 홍보 영상의 원본입니다. `store/**`는 호스팅 배포에서 빠지므로 웹에는 올라가지 않습니다.

- **1편 · 앱 소개**(19.8초): 기록 → 타이머 → 저장 → 검색 → 공유 카드 → 공개 레시피. `reel.html`, `STORYBOARD.md`
- **2편 · 바리스타 관점**(22.5초): 오픈 전 다이얼링. 22초 첫 샷(실패) → 분쇄도만 곱게 → 29초(성공) → 로그북 비교 → 다음 날 다시 추출.
  `reel-barista.html`, `STORYBOARD-barista.md`
- **3편 · 게임 미션**(24.5초): 2편의 다이얼링을 오픈월드 액션 게임의 미션 한 판처럼. 미션 카드 → 미션 실패 → 재도전 → 미션 완료 →
  결과 화면 → 다음 날 체크포인트(다시 추출). 특정 게임의 이름·로고·글꼴·화면·음악은 쓰지 않고 장르 공통 문법만(브리프의 "지식재산권 선").
  `reel-mission.html`, `STORYBOARD-mission.md`
- **4편 · 캐릭터**(25.0초): 가상 홈카페 사용자 **고양이 하루**가 말풍선으로 앱을 보여준다. "단맛은 기억나는데 몇 초였지?" → 어제 기록(29초)
  → 그 기록이 남은 과정(타이머 · 맛 노트) → 늘어나는 팔로 다시 추출 → "오늘은 이 값부터". 고전 만화 문법만 빌린 새 캐릭터(원작을 따라 그리지 않음).
  `reel-character.html`, `character.js`, `STORYBOARD-character.md`
- **5편 · 서비스 흐름**(29.9초): 4편 일러스트 캐스트 A **비니 바리스타**가 "오늘 커피가 딱 좋았다면 친구한테도 알려줄까?"로 시작해, 랜딩 `사용 방법`의
  네 단계(01 기록 → 02 추출 → 03 로그북 → 04 공유)를 한 바퀴 돈다. 슬라이더 `IDEAL` → 타이머(빨리 감기) → 저장 → 기록 완료 카드 → 로그북 →
  링크 복사 → 친구가 열어 저장. `reel-service.html`, `STORYBOARD-service.md`
- **6편 · 게임 속 하루**(26.0초, v3): 하루가 PS2 시절 3D 게임풍 여름 서울에서 골목을 걸어 카페로 → 신 첫 샷 → 폰의 실제 앱에 22초 '실패' 저장 →
  분쇄도 한 칸 → 29초 '성공' 저장 → 미션 완료, 끝에 실제 앱의 `이 레시피로 다시 추출`. 3인칭 추적 카메라 · 미니맵 · 목표 문구 같은 오픈 월드 게임 문법을
  우리 브랜드로 그렸다. `reel-ps2.html`, `STORYBOARD-ps2-v3.md`, `PROMPTS-ps2.md`
- **7편 · 트렌드: 합이 0인 둘**(30.0초): 2026년 10월 말부터 숏폼에서 퍼진 '합이 0인 둘' 커피 대참사 밈의 형식(무표정 · 단계마다 사고 · 카메라를 멍하니)을
  하루와 새 친구 소담의 연말 홈파티 핸드드립으로. 계량컵 둘 → 필터 두 겹 → 물줄기 둘 → "…적어 뒀다" → 실제 앱의 `이 레시피로 다시 추출` → 핸드드립 타이머의
  붓기 가이드로 "넌 읽고 난 부을게" → 주간 요약. 조사는 `TREND-2026-12.md`, `reel-trend.html`, `STORYBOARD-trend.md`, `PROMPTS-trend.md`
  v2(입체감 · 연결, Codex 고도화): 키프레임마다 깊이 지도를 깔고 WebGL로 시차 · 돌리 · 초점 이동을 거는 2.5D 카메라, 컷을 넘어 이어지는 카메라 움직임,
  앱 화면은 소담이 든 폰의 초록 화면(Codex 새 원화 K13–K16)에 실제 캡처를 원근 그대로 얹음. `STORYBOARD-trend-v2-codex.md`, `REVIEW-codex-trend-3d-r*.md`
- **8편 · 1인칭 브이로그**(26.0초): 사용자가 직접 찍은 홈카페 에스프레소 원본을 1인칭(POV) 브이로그로. 원두 → 분쇄 → 도징 → 탬핑 → 장착 → 추출(빨리 감기)
  → 저울 0:30 · 36.2g → 크레마 잔 → 실제 앱에 18g · 92°C · 30초 · 36.2g 기록 → 브루 카드. 컷은 배경음 박자 위, 소리는 현장음이 주인공.
  **원본과 원본에서 나온 프레임 · 소리 · 완성본은 커밋하지 않는다**(공개 저장소, 집 · 거울에 비친 사용자). `reel-pov.html`, `STORYBOARD-pov.md`
- **9편 · 봉투 열고 3분 컷**(34.3초): 사용자의 두 번째 원본(한 테이크 약 3분 2초)을 같은 1인칭 브이로그로. 이번엔 봉투를 여는 순간부터 잔을 드는 순간까지,
  오른쪽 위 시계가 원본의 실제 경과 시간(빨리 감기 구간도 프레임마다 원본 시각, 잔에서 2:49)을 보여 주고 자막은 동사만 이어 붙임: 덜고 · 갈고 · 섞고 ·
  담아서 · 꾹, 탬핑 · 장착 · 92°C 추출 → 저울 0:31 · 38.5g → 완성 → 실제 앱에 18g · 92°C · 31초 · 38.5g(1 : 2.1) 기록 → 브루 카드. 배경음은 Pixabay 보사노바
  "Morning Jazz Bossa Nova Podcast Coffee"(78 BPM, 처음 버전의 Chimes에서 바꿈), 컷은 모두 박 위. 8편처럼 원본에서 나온 것은 커밋하지 않는다. `reel-pov2.html`, `STORYBOARD-pov2.md`
- **10편 · 에스프레소 한 잔, 처음부터 끝까지**(66초): 사용자의 세 번째 원본(104.9초)을 "커피내리는 과정을 가급적 생략하지 말고". 모든 컷이 실제 속도로
  도징 · 톡톡 · WDT · 레벨링 · 탬핑 · 장착 · 첫 방울 · 추출 끝 · 저울 0:27 · 39.5g · 잔, 빠진 건 카메라가 바닥(발)을 비추거나 휙 도는 구간뿐.
  원본 화면 전체(발 · 다리까지, 다섯째 판까지의 창형이 확대돼 보인다고 해서 사용자가 고름) · 영상 위 크림색 말풍선에 바리스타 용어 자막(편집 설명 없이). 실제 앱에 18g · 92°C · 27초 ·
  39.5g(1 : 2.2) 기록 → 브루 카드. 배경음은 사용자가 고른 Pixabay "Upbeat Funk Groove"(140 BPM): 컷은 모두 마디 첫 박,
  곡이 조용해지는 여덟 마디에 추출 중 질문, 그루브가 돌아오는 첫 박에 앱, 엔드카드에 곡의 마무리. 원본에서 나온 것은 커밋하지 않는다. `reel-pov3.html`, `STORYBOARD-pov3.md`
- **11편 · 루틴: 원두보다 먼저 여는 것**(39.6초): 사용자의 네 번째 원본(160초 한 테이크)을 "현재 유행하고 있는 릴스 형태로, 1분 이내로". 컷마다 단계를 짧게 끊어
  보여 주는 루틴 형식(첫 판의 실제 시각 표시는 사용자 요청으로 뺌). 앱에서 도징량을 정하며 시작해 펌프와 함께 도는 앱 타이머로 끝난다.
  배경음은 Pixabay "Playful latino hip hop"(98 BPM) 전곡: 조용한 네 마디 뒤 그루브가 터지는 첫 박에 그라인더 모터. 태블릿의 동네 이름은 흐리게 가림.
  원본에서 나온 것은 커밋하지 않는다. `reel-pov4.html`, `STORYBOARD-pov4.md`
- **12편 · 원두 이야기: 아시아·태평양 TOP 100 카페의 원두**(59초): 사용자의 다섯 번째 원본(306초 한 테이크)을 "호커스포커스 원두인데 아시아 탑100에 들어간
  한국 카페야, 약간 설명하며". 새 봉투를 뜯어 첫 샷(51.6초 · 32.8g)을 내리고, 마셔 보고, 맛까지 저장해 브루 카드로 남기기까지(IMG_3283으로 끝 세 컷). 위쪽 카드는 순위 · 카페 · 원두 이야기, 아래쪽은 단계 이름, 둘이 함께. 끝에 저장용 명단(한국 카페 13곳).
  배경음은 Pixabay "G-Funk Beat"(95 BPM): 드럼이 쉬는 두 마디에 탬퍼의 딸깍과 브루 카드. 순위 · 카페 정보의 출처는 스토리보드에. 동네 이름이 보이는 화면은 쓰지 않음.
  원본에서 나온 것은 커밋하지 않는다. `reel-pov5.html`, `STORYBOARD-pov5.md`
- **13편 · 나의 홈카페를 소개합니다**(45초): 가로로 찍은 새 원본 두 개(IMG_6801, IMG_6802)를 "최신 유행하는 나의 홈카페 소개" 형식으로. 가로 화면을 자르지 않고 세 단으로 쌓고,
  번호 이름표로 도구 열 개를 소개한 뒤 박자에 맞춰 한 칸씩 다음 단계로 넘어가 라떼 한 잔까지. 저울 값(51초 · 31.0g)을 앱에 적고 끝. 배경음은 Pixabay "Daily Coffee"(92 BPM):
  후렴 직전 스네어가 한 번 빠지는 자리에 탬퍼의 딸깍, 후렴 첫 박에 포터필터 장착, 마지막 화음에 엔드카드. 배경음 없는 판도 함께. 원본에서 나온 것은 커밋하지 않는다. `reel-pov6.html`, `STORYBOARD-pov6.md`
- **14편 · 봉투에 적힌 맛 4가지, 진짜 날까?**(44초): 13편과 같은 원본으로 원두 하나(키헤이의 하날레이 문 블렌드)를 소개. 위에는 원두 이야기, 가운데는 내리는 과정, 아래는 진짜 라벨. 달이 블렌드 비율(브라질 40 · 과테말라 30 · 콜롬비아 15 · 에티오피아 15%)대로 차고,
  라벨에 적힌 네 가지 맛 중 직접 찾은 하나(로스티드 피칸)를 드럼이 돌아오는 박에 연다. 시티팝. 배경음 없는 판도 함께. 원본에서 나온 것은 커밋하지 않는다. `reel-pov7.html`, `STORYBOARD-pov7.md`
- **15편 · 탁, 탁, 탁**(22초, 초안): 10편과 같은 원본을 41컷으로 짧게. 컷 하나에 소리 하나, 낱말 하나. 배경음은 정하는 중(지금은 현장음만, 120 BPM 기준). 원본에서 나온 것은 커밋하지 않는다. `reel-pov8.html`, `STORYBOARD-pov8.md`
- **새해 피드 · 작심삼일이면 충분해요**(6장, 1080×1350): 3일, 3잔으로 내 커피 기준을 만드는 캐러셀. 양띠 해의 양이 날짜를 센다. 사진은 사용자 것이라 커밋하지 않는다. `carousel-newyear.html`, `scripts/newyear-photos.py`, `scripts/newyear-screens.py`, 글은 `POST-newyear.md`
- **16편 · 양 조절 실패**(바리스타 편 · 홈카페 편, 각 15.6초): 잠이 안 와 양을 세는데 그 양이 오늘 마신 커피의 양. Codex 일러스트(4편 캐스트)와 직접 합성한 자장가. `reel-sheep.html`, `scripts/synth-lullaby.py`, `STORYBOARD-sheep.md`

| 파일 | 내용 |
|---|---|
| `BRIEF.md` | 기획 브리프(Codex와 함께 쓴 입력) |
| `STORYBOARD.md` | **최종 콘티**: 장면표 · 자막 · 안전 영역 · 검수 이력 · 게시글 캡션과 해시태그 |
| `STORYBOARD-codex.md`, `STORYBOARD-claude.md` | Codex 제안과 Claude 초안(최종 콘티의 재료) |
| `REVIEW-codex-v*.md` | 렌더본마다 Codex가 0.5초 간격 프레임을 보고 쓴 검수(v2 → v5, 최종 판정 "게시 가능") |
| `BRIEF-barista.md`, `STORYBOARD-barista*.md`, `REVIEW-codex-barista-v*.md` | 2편의 브리프 · 최종 콘티(와 Codex 제안, Claude 초안) · Codex 검수(v1 → v3, "게시 가능") |
| `reel-barista.html` | 2편 타임라인 |
| `BRIEF-mission.md`, `STORYBOARD-mission*.md`, `REVIEW-codex-mission-v*.md` | 3편의 브리프 · 최종 콘티(와 Codex 제안, Claude 초안) · Codex 검수(v1 → v3, "게시 가능") |
| `reel-mission.html` | 3편 타임라인. 앱 화면은 2편 캡처(`assets/reel-barista/`)를 다시 쓰고, HUD · 컷신 · 배너는 폰 바깥이나 화면 전체에만 |
| `BRIEF-character.md`, `STORYBOARD-character*.md`, `REVIEW-codex-character-*.md` | 4편의 브리프 · 최종 콘티(와 Codex 제안) · Codex 검수(캐릭터 후보 `-cat`, 렌더 v1 → v2, "게시 가능" · 스트릿 유쾌 버전 `-fun-v1` → `-fun-v2`, "게시 가능" · 어른 캐스트 `-adult-v1` → `-adult-v2`, 세 편 모두 "게시 가능") |
| `reel-character.html`, `character.js` | 4편 타임라인과 캐릭터(코드로 그린 SVG 고양이, 프레임마다 `pose()`로 자세를 계산). 색 조합 3안이 들어 있고 `?pal=tabby\|calico`로 바꿔 볼 수 있음(완성본은 `latte`) |
| `character-art.js`, `assets/characters/`, `ART-character-prompts.md` | 4편의 일러스트 캐스트(`?art=a\|b\|c`). 어른 캐스트 세 사람을 Codex 이미지 생성으로 다시 그린 자세별 그림(WebP 10장씩: 자세 8개 + 중간 자세 2개, 배치 정보 `meta.js`)을 박자마다 바꿔 끼우고, 팝 · 깡총 · 손끝 맞추기 · 캐릭터별 구도는 코드로. 프롬프트와 순서는 `ART-character-prompts.md` |
| `character-adult.js` | 4편의 어른 캐스트(사용자 참고 이미지처럼 실제에 가까운 비율 · 점 눈 · 큰 코 · 무표정 유머). `?adult=a\|b\|c`로 A 비니 바리스타 · B 콧수염 아저씨 · C 긴 생머리, 캐릭터별로 한 편씩. 장면 · 대사는 유쾌한 버전과 같고 반짝이 · 볼 터치 · 그레인은 뺌 — 콘티의 "어른 캐스트" 참고 |
| `character-street.js`, `character-ink.js` | 4편의 스트릿 버전(사용자 참고 이미지의 무드). `?cast=a\|b\|c`는 잉크 모노라인 스티커풍 캐스트 셋(A 비니 · B 버킷햇 · C 고양이 하루)에 유쾌한 연출(스탬프 · 컨페티 · CTA 가리키기 · 윙크)을 더한 버전, `?look=ink\|street`는 그 전 실험. 아직 기본값 아님 — 콘티의 "유쾌한 버전" 참고 |
| `BRIEF-service.md`, `STORYBOARD-service*.md`, `REVIEW-codex-service-v*.md` | 5편의 브리프 · 최종 콘티(와 Codex 제안) · Codex 검수(v1 → v3, "게시 가능") |
| `reel-service.html`, `scripts/capture-service.js`, `assets/reel-service/` | 5편 타임라인(그림 캐스트 A, `character-art.js`)과 게스트 모드 캡처. 작은 글씨와 가려지는 버튼은 같은 화면의 3배 크롭(`z-*.webp`)을 폰 밖으로 띄운다. 타이머 · 저장 창은 1편 `assets/reel/` |
| `carousel-ps2.html`, `assets/ps2/`, `PROMPTS-ps2.md`, `scripts/render-slides.js` | 캐러셀 "2000년대 게임 속 하루"(7장, 4:5 · 9:16). 하루(4편 그림 캐스트 A)를 PS2 시절 3D 게임풍으로 Codex가 그린 서울 장면 6장 + 실제 앱 기록 화면. 프롬프트 · 자막 · 캡션은 `PROMPTS-ps2.md`, 완성본은 `out/ps2/` |
| `reel-ps2.html`, `audio/cues-ps2.json`, `STORYBOARD-ps2-v3.md`, `REVIEW-codex-ps2-v*.md`, `PICK-codex-ps2-bgm.md`, `REVIEW-codex-ps2-audio*.md` | 6편 v3: Codex가 그린 여름 골목 · 뒷모습 걷기 스프라이트 · 초록 화면 폰 · 실내 키프레임 34장(`assets/ps2/v3/`), 폰 화면 아래 실제 앱 캡처(`assets/ps2/v3/scr-*.webp`, 예시 원두명), 대화 상자 · 미니맵 · 목표 · 미션 완료 카드, 실제 앱 엔드카드(`assets/ps2/app-*.webp`). v1 · v2 연출안은 `STORYBOARD-ps2-v2.md` |
| `scripts/ps2-cutout.py`, `scripts/ps2-motion.py` | 6편 v3 소재 만들기: 걷기 스프라이트 · 폰 키잉과 앱 캡처 맞춤 / 실내 키프레임 사이 광학 흐름 모핑 프레임과 알파 크롭(`assets/ps2/v3/mo/`, `motion.js`; 캐릭터 둘레가 흔들리지 않게 하는 방법은 `STORYBOARD-ps2-v3.md` 움직임). OpenCV 필요 |
| `TREND-2026-12.md`, `BRIEF-trend.md`, `STORYBOARD-trend*.md`, `PROMPTS-trend.md`, `REVIEW-codex-trend-*.md` | 7편의 트렌드 조사(출처 · 고른 이유) · 브리프 · 최종 콘티(v1 · v2와 Codex 제안, v2 연출안은 `STORYBOARD-trend-v2-codex.md`) · 키프레임 프롬프트(K01–K16)와 게시글 캡션 · Codex 검수(v1은 `-v*`, v2 입체감은 `-3d-r*`) |
| `reel-trend.html`, `assets/trend/`, `scripts/capture-trend.js`, `scripts/prep-trend.py`, `assets/reel-trend/` | 7편 타임라인(v2: WebGL 2.5D 카메라). Codex가 그린 키프레임 `kNN.webp`(K01–K10 · K12 · K13–K16, 기준 장면 K01을 편집해 같은 부엌 · 인물 · 조명, K11은 v1에서만 써서 지움)와 깊이 지도 `dNN.webp`, 폰 초록 화면의 네 모서리 `screens.json`, 게스트 모드 캡처(예시 원두, 핸드드립 20.0g · 93°C · 2:45 · 320g, 12월 14–20일 예시 기록, 3배 크기 WebP)를 폰 화면에 원근 그대로 얹는다 |
| `scripts/depth-trend.py`, `scripts/screens-trend.py` | 7편 v2: 키프레임 → 깊이 지도(Depth Anything V2 Small ONNX, 좌우 반전 평균 · 가이드 필터 · 폰 유리는 한 평면, 모델은 커밋하지 않음: fabio-sim/Depth-Anything-ONNX 릴리스 v2.0.0의 `depth_anything_v2_vits.onnx`, Apache-2.0), 초록 화면 → 네 모서리와 배율 |
| `reel-pov.html`, `STORYBOARD-pov.md`, `scripts/pov-cut.py`, `scripts/capture-pov.js`, `scripts/prep-pov.py`, `assets/reel-pov/`, `audio/cues-pov.json` | 8편: 컷 목록(원본 시간 · 거울과 피규어를 피해 자르는 창 · 추출 빨리 감기 곡선)과 vidstab 흔들림 보정 → `out/pov/`(커밋하지 않음), 게스트 모드 앱 캡처(이 샷의 값, 원두 이름은 "오늘의 블렌드", 브루 카드는 윗부분만), 현장음 + 2편 로파이 큐 시트 |
| `reel-pov2.html`, `STORYBOARD-pov2.md`, `assets/reel-pov2/`, `audio/cues-pov2.json` | 9편: `pov-cut.py --set=pov2`의 컷 목록(78 BPM 박 길이, 거울 · 캐릭터 타이머 · 발을 피해 자르는 창(폭 480–550 px, 약 1.3–1.5배), 압축이 심한 720p 원본이라 자르기 전에 약한 노이즈 제거, 추출 빨리 감기와 저울 숫자 깜빡임을 건너뛰는 시간 곡선, 프레임마다 원본 시각 `times_src` → 시계) → `out/pov2/`(커밋하지 않음), 같은 캡처 스크립트에 이 샷의 값(31.0초 · 38.5g, 콘솔과 브루 카드만), 현장음 + Pixabay 보사노바 큐 시트 |
| `reel-pov3.html`, `STORYBOARD-pov3.md`, `assets/reel-pov3/`, `audio/cues-pov3.json` | 10편: `pov-cut.py --set=pov3`의 컷 목록(모두 실제 속도, 원본 화면 전체를 1080×1920에(1.54배, 사용자 선택), 캐릭터 타이머 · 포스터를 피한 원본 구간, 멈춘 프레임 없이, 컷 길이는 배경음 140 BPM의 마디) → `out/pov3/`(커밋하지 않음), 같은 캡처 스크립트에 이 샷의 값(27.0초 · 39.5g, 콘솔과 브루 카드만), 현장음 + Pixabay 펑크 큐 시트(`fit-funk.py`로 맞춘 곡) |
| `reel-pov4.html`, `STORYBOARD-pov4.md`, `scripts/capture-timer.js`, `audio/cues-pov4.json` | 11편: `pov-cut.py --set=pov4`의 컷 목록(98 BPM의 마디 · 반 마디, 원본 화면 전체, 밝힌 색, 동네 이름을 프레임마다 따라가며 가리는 `redact`) → `out/pov4/`(커밋하지 않음), 앱 타이머를 원본과 같은 순간의 값으로 0.1초마다 캡처 → `assets/reel-pov4/`(커밋하지 않음), 현장음 + Pixabay 라틴 힙합 큐 시트 |
| `reel-pov5.html`, `STORYBOARD-pov5.md`, `audio/cues-pov5.json` | 12편: `pov-cut.py --set=pov5`의 컷 목록(95 BPM의 마디 · 반 마디, 원본 화면 전체, 손이 빠른 컷에만 압축 깨짐을 펴는 `spp`) → `out/pov5/`(커밋하지 않음), 앱 타이머는 `capture-timer.js --set=pov5` → `assets/reel-pov5/`(커밋하지 않음), 현장음 + Pixabay G-Funk Beat 큐 시트 |
| `reel-pov6.html`, `STORYBOARD-pov6.md`, `audio/cues-pov6.json` | 13편: `pov-cut.py --set=pov6`의 컷 목록(가로 띠 1080×632와 두 띠 높이의 판, HDR 원본의 톤 변환, 칸 번호와 시작 프레임) → `out/pov6/`(커밋하지 않음), 앱 화면은 `capture-pov.js` → `assets/shots-pov6/`(커밋하지 않음), 현장음 큐 시트 |
| `reel-pov7.html`, `STORYBOARD-pov7.md`, `audio/cues-pov7.json`, `audio/beats-citypop.json` | 14편: `pov-cut.py --set=pov7`의 컷 목록 → `out/pov7/`, 라벨 사진은 `scripts/bean-label.py` → `assets/pov7/`, 앱 화면은 `scripts/capture-bean.js` → `assets/shots-pov7/`(모두 커밋하지 않음), 점점 빨라지는 곡의 잰 박, 현장음 큐 시트 |
| `reel-pov8.html`, `STORYBOARD-pov8.md`, `audio/cut-pov8.json`, `scripts/cues-pov8.py` | 15편: 컷 목록 · 박 · 낱말 · bpm은 `cut-pov8.json` 한 곳. `pov-cut.py --set=pov8` → `out/pov8/`(커밋하지 않음), `cues-pov8.py` → 큐 시트. 앱 화면은 `assets/reel-pov3/` |
| `reel-sheep.html`, `STORYBOARD-sheep.md`, `audio/cues-sheep-barista.json`, `audio/cues-sheep-home.json`, `scripts/synth-lullaby.py`, `scripts/sheep-cutout.py`, `ART-sheep-prompts.md`, `assets/reel-sheep/` | 16편: 한 페이지에 두 편(`ed=barista` · `ed=home`, `cover=1`이면 표지). 자장가의 마디와 양이 뛰는 시각이 같다 |
| `scripts/fit-bossa.py` | 9편 배경음: 보사노바의 도입부 3–4마디(D–E)를 한 번 더 연주하게 이어 2마디 길게(탬핑 · 추출을 늘린 만큼), 원곡 9마디가 그대로 엔드카드에 → `assets/audio/bgm-bossa-fit.wav`(커밋하지 않음) |
| `scripts/fit-jinglejoy.py` | 7편 배경음(v3): Pixabay "Jingle Joy"(173 BPM 스윙)를 음높이 유지한 채 160 BPM으로 늘려 한 마디 = 1.5초, 21.0초에 같은 화성의 40마디로 건너뛰어 곡의 끝맺음으로 → `assets/audio/bgm-jinglejoy-fit.wav`(커밋하지 않음) |
| `scripts/synth-lounge.py`, `audio/cues-trend.json` | 7편 소리: 효과음과 이전 배경음(직접 작곡 · 합성한 120 BPM 홀리데이 라운지, v2까지)의 원두 · 필터 · 물 · 잔 효과음, v2의 폰으로 들어가는 공기음 `sfx-air` · 긴 물줄기 `sfx-pour-long` → `assets/audio/bgm-lounge.wav`, `sfx-*.wav`(커밋하지 않음) |
| `assets/reel-mission/` | 3편 전용 조각: 둘째 저장 창의 탭 전 결과 줄(첫 저장 창 실제 캡처에서 같은 줄만 잘라냄) |
| `reel.html` | 영상 그 자체. 시간 `t`로 모든 장면을 계산하는 HTML 타임라인. 브라우저로 열면 미리보기가 재생됨(스페이스로 일시정지) |
| `scripts/` | 자산 생성과 렌더링 스크립트 |
| `assets/photos/` | 실제 공유 카드에서 잘라낸 사진 영역 |
| `assets/reel/`, `assets/reel-barista/` | 실제 앱(한국어, 게스트 모드) 화면 캡처, 720px 폭(1편 / 2편) |
| `out/note-my-coffee-reel.mp4`, `out/note-my-coffee-reel-barista.mp4`, `out/note-my-coffee-reel-mission.mp4`, `out/note-my-coffee-reel-character.mp4`, `out/note-my-coffee-reel-service.mp4`, `out/note-my-coffee-reel-ps2.mp4`, `out/note-my-coffee-reel-trend.mp4` | **완성본**(1편 19.8초 / 2편 22.5초 / 3편 24.5초 / 4편 25.0초 / 5편 29.9초 / 6편 26.0초 / 7편 30.0초, 배경음 · 효과음 포함). 4편은 일러스트 캐스트 세 편(`note-my-coffee-reel-character-art-a\|b\|c.mp4`, 각 23MB 안팎 — 그림 질감 때문에 비트레이트가 높음)도 커밋. 다른 렌더는 커밋하지 않음 |
| `audio/` | 사운드: 편마다 큐 시트(`cues-*.json`), 음원 출처와 라이선스(`CREDITS.md`), Codex 기획 검수와 완성본 검수("게시 가능") |
| `assets/audio/` | Pixabay에서 받은 원본 음원. 라이선스상 파일 재배포가 안 되어 커밋하지 않음(`CREDITS.md`의 이름으로 두면 됨). 합성 효과음 `sfx-*.wav`(3 · 4 · 6편)는 `scripts/synth-sfx.py`가, 6편 소리 3차의 합성 배경음 `bgm-gfunk.wav`(지금은 안 씀)는 `scripts/synth-gfunk.py`가, 7편의 배경음 `bgm-lounge.wav`와 효과음은 `scripts/synth-lounge.py`가 여기에 만듦(역시 커밋하지 않음) |

## 다시 만들기 (리포지토리 루트에서)

```sh
python3 store/reels/scripts/prep-photos.py   # 공유 카드 → 사진 영역
node store/reels/scripts/capture-app.js      # 실제 앱 화면 캡처(3x) → assets/shots
python3 store/reels/scripts/prep-screens.py  # → assets/reel (720px WebP, rects.json도 함께 복사)
node store/reels/scripts/render.js store/reels/out/note-my-coffee-reel.mp4
node store/reels/scripts/render.js out.mp4 --still=4.6,9.6   # 특정 시점 정지 화면만

# 2편
node store/reels/scripts/capture-barista.js                          # → assets/shots-barista
python3 store/reels/scripts/prep-screens.py shots-barista reel-barista
node store/reels/scripts/render.js store/reels/out/note-my-coffee-reel-barista.mp4 --page=reel-barista.html

# 3편 (2편 캡처를 그대로 씀) — 무음 렌더 후 사운드를 얹어 완성본으로
node store/reels/scripts/render.js store/reels/out/reel-mission-silent.mp4 --page=reel-mission.html

# 4편 (2편 캡처 + character.js) — 다른 색 조합은 --query=pal=tabby
node store/reels/scripts/render.js store/reels/out/reel-character-silent.mp4 --page=reel-character.html
node store/reels/scripts/render.js store/reels/out/reel-character-street-c-silent.mp4 --page=reel-character.html --query=cast=c   # 스트릿 캐스트(a|b|c), 1프레임에 1초 안팎이라 오래 걸림
node store/reels/scripts/render.js store/reels/out/reel-character-adult-a-silent.mp4 --page=reel-character.html --query=adult=a   # 어른 캐스트(a|b|c), 필터가 없어 스트릿보다 빠름
node store/reels/scripts/render.js store/reels/out/reel-character-art-a-silent.mp4 --page=reel-character.html --query=art=a       # 일러스트 캐스트(a|b|c)
python3 store/reels/scripts/art-cutout.py <Codex가 그린 그림 폴더>   # 마젠타 배경 지우기 · 크기 맞추기 → assets/characters/

# 5편 (그림 캐스트 A + 게스트 모드 캡처, 타이머 · 저장 창은 1편 assets/reel/)
node store/reels/scripts/capture-service.js                          # → assets/shots-service (3x, z-* 크롭 포함)
python3 store/reels/scripts/prep-screens.py shots-service reel-service
node store/reels/scripts/render.js store/reels/out/reel-service-silent.mp4 --page=reel-service.html

# 6편 v3 (Codex가 그린 PNG → assets/ps2/v3/, 예시 원두명 앱 캡처) — 캐러셀은 render-slides.js --count=7 [--h=1920]
NMC_EXAMPLE_BEANS=1 node store/reels/scripts/capture-barista.js store/reels/assets/shots-ps2
python3 store/reels/scripts/ps2-cutout.py SRC_DIR && python3 store/reels/scripts/ps2-motion.py SRC_DIR
node store/reels/scripts/render.js store/reels/out/reel-ps2-silent.mp4 --page=reel-ps2.html

# 7편 (Codex가 그린 키프레임 → assets/trend/, 핸드드립 게스트 모드 캡처)
node store/reels/scripts/capture-trend.js                             # → assets/shots-trend (3x, 타이머는 1초마다)
python3 store/reels/scripts/prep-trend.py                             # 영상에 쓰는 7장 → assets/reel-trend (3x 그대로 WebP)
python3 store/reels/scripts/depth-trend.py MODEL.onnx KEYFRAME_DIR   # v2 깊이 지도 → assets/trend/dNN.webp (KEYFRAME_DIR은 Codex 원본 kNN.png, 커밋하지 않음)
python3 store/reels/scripts/screens-trend.py SRC_DIR store/reels/assets/trend/screens.json k13 k14 k15 k16   # 폰 초록 화면의 네 모서리
node store/reels/scripts/render.js store/reels/out/reel-trend-silent.mp4 --page=reel-trend.html

# 8편 (사용자의 원본 클립이 있어야 함 — 리포지토리에 없음. store/reels에서)
python3 scripts/pov-cut.py 원본.mp4 --audio     # 컷 10개 → out/pov/ (1080×1920 JPEG, cuts.json), 현장음 → assets/audio/pov-src.wav — 둘 다 커밋하지 않음
node scripts/capture-pov.js                      # → assets/shots-pov (3x)
python3 scripts/prep-pov.py                      # → assets/reel-pov (WebP)
node scripts/render.js out/reel-pov-silent.mp4 --page=reel-pov.html --crf=20

# 9편 (사용자의 두 번째 원본 클립이 있어야 함 — 리포지토리에 없음. store/reels에서)
python3 scripts/pov-cut.py 원본.mp4 --set=pov2 --audio                  # 컷 10개 → out/pov2/, 현장음 → assets/audio/pov2-src.wav — 둘 다 커밋하지 않음
node scripts/capture-pov.js assets/shots-pov2 --time=31.0 --yield=38.5  # → assets/shots-pov2 (3x)
python3 scripts/prep-pov.py pov2 --no-form                              # → assets/reel-pov2 (WebP, 콘솔과 브루 카드만)
node scripts/render.js out/reel-pov2-silent.mp4 --page=reel-pov2.html --crf=16

# 10편 (사용자의 세 번째 원본 클립이 있어야 함 — 리포지토리에 없음. store/reels에서)
python3 scripts/pov-cut.py 원본.mp4 --set=pov3 --audio                  # 컷 9개 → out/pov3/ (1080×1920), 현장음 → assets/audio/pov3-src.wav — 둘 다 커밋하지 않음
ffmpeg -ss 47.30 -t 0.5 -i 원본.mp4 -vn -ac 2 -ar 48000 -af "alimiter=limit=0.35:attack=1:release=20:level=false" -c:a pcm_s16le assets/audio/pov3-click.wav  # 탬퍼의 딸깍(압축 전), 커밋하지 않음
node scripts/capture-pov.js assets/shots-pov3 --time=27.0 --yield=39.5  # → assets/shots-pov3 (3x)
python3 scripts/prep-pov.py pov3 --no-form                              # → assets/reel-pov3 (WebP, 콘솔과 브루 카드만)
node scripts/render.js out/reel-pov3-silent.mp4 --page=reel-pov3.html --crf=16

# 11편 (사용자의 네 번째 원본 클립이 있어야 함 — 리포지토리에 없음. store/reels에서)
python3 scripts/pov-cut.py 원본.mp4 --set=pov4 --audio                  # 컷 15개 → out/pov4/, 현장음 → assets/audio/pov4-src.wav — 둘 다 커밋하지 않음
node scripts/capture-timer.js                                           # 앱 타이머 114장 → assets/reel-pov4/ (cuts.json의 원본 시각을 읽음)
node scripts/render.js out/reel-pov4-silent.mp4 --page=reel-pov4.html --crf=16

# 12편 (사용자의 다섯 번째 원본 클립 네 조각과 IMG_3283이 있어야 함 — 리포지토리에 없음. store/reels에서)
python3 scripts/pov-cut.py 조각1.mp4@0 조각2.mp4@77.373 조각3.mp4@140.168 조각4.mp4@229.267 IMG_3283.mp4@400 --set=pov5 --audio   # 컷 25개 → out/pov5/, 현장음 → assets/audio/pov5-src.wav — 둘 다 커밋하지 않음
node scripts/capture-timer.js --set=pov5                                # 앱 타이머 → assets/reel-pov5/
node scripts/render.js out/reel-pov5-silent.mp4 --page=reel-pov5.html --crf=16

# 13편 (사용자의 원본 IMG_6801, IMG_6802가 있어야 함 — 리포지토리에 없음. store/reels에서)
python3 scripts/pov-cut.py IMG_6801.mp4 IMG_6802.mov@400 --set=pov6 --audio   # 컷 18개 → out/pov6/, 현장음 → assets/audio/pov6-src.wav — 둘 다 커밋하지 않음
(cd ../.. && node store/reels/scripts/capture-pov.js store/reels/assets/shots-pov6 --time=51.0 --yield=31.0 --bean='하날레이 문 블렌드')
node scripts/render.js out/reel-pov6-silent.mp4 --page=reel-pov6.html --crf=16

# 14편 (같은 원본과 봉투 앞면 사진 IMG_6834가 있어야 함. store/reels에서)
python3 scripts/pov-cut.py IMG_6801.mp4 IMG_6802.mov@400 --set=pov7      # 컷 17개 → out/pov7/ (현장음은 13편의 pov6-src.wav를 그대로 씀)
python3 scripts/bean-label.py IMG_6834.jpg                              # 봉투 사진 · 편 라벨 → assets/pov7/ — 커밋하지 않음
node scripts/capture-bean.js                                            # 원산지 태그 · 테이스팅 노트 → assets/shots-pov7/
node scripts/render.js out/reel-pov7-silent.mp4 --page=reel-pov7.html --crf=16

# 15편 (10편의 원본이 있어야 함. store/reels에서)
python3 scripts/pov-cut.py IMG_2870.mp4 --set=pov8                       # 컷 41개 → out/pov8/ (현장음은 10편의 pov3-src.wav)
python3 scripts/cues-pov8.py audio/cues-pov8-nomusic.json
node scripts/render.js out/reel-pov8-silent.mp4 --page=reel-pov8.html --crf=16
python3 scripts/mix-audio.py audio/cues-pov8-nomusic.json

# 16편 (store/reels에서, home도 같은 방법)
python3 scripts/synth-lullaby.py
node scripts/render.js out/reel-sheep-barista-silent.mp4 --page=reel-sheep.html --query=ed=barista --crf=15
python3 scripts/mix-audio.py audio/cues-sheep-barista.json

# 새해 피드 (store/reels에서, 마지막 줄만 저장소 루트에서)
python3 scripts/newyear-photos.py 사진A.jpg 사진B.jpg                     # → assets/newyear/ — 커밋하지 않음 (앱 조각은 newyear-screens.py → assets/reel-newyear/)
node store/reels/scripts/render-slides.js --page=carousel-newyear.html --count=6 --out=store/reels/out/newyear/slide

# 사운드 (음원을 assets/audio/에 둔 뒤) — 렌더한 영상에 배경음 · 효과음을 얹어 같은 파일로 씀
python3 store/reels/scripts/audio-info.py                                   # 길이 · 음량 흐름 · 템포와 비트
python3 store/reels/scripts/mix-audio.py audio/cues-intro.json --plot intro.png
python3 store/reels/scripts/mix-audio.py audio/cues-barista.json
python3 store/reels/scripts/synth-sfx.py                                    # 3 · 4 · 6편 합성 효과음 → assets/audio/sfx-*.wav
python3 store/reels/scripts/synth-gfunk.py                                  # 6편 소리 3차의 합성 배경음(지금은 안 씀) → assets/audio/bgm-gfunk.wav
python3 store/reels/scripts/mix-audio.py audio/cues-mission.json            # reel-mission-silent.mp4 → note-my-coffee-reel-mission.mp4
python3 store/reels/scripts/mix-audio.py audio/cues-character.json          # reel-character-silent.mp4 → note-my-coffee-reel-character.mp4
python3 store/reels/scripts/mix-audio.py audio/cues-character-street.json   # reel-character-street-c-silent.mp4 → …-street-c.mp4 (a · b는 파일 이름만 바꿔서)
# 어른 캐스트도 cues-character-street.json을 쓴다(video · out을 reel-character-adult-$k-silent.mp4 · note-my-coffee-reel-character-adult-$k.mp4로 바꿔서)
python3 store/reels/scripts/mix-audio.py audio/cues-character-art.json      # 일러스트 캐스트 a(b · c는 파일 이름만 바꿔서): Pixabay Chimes + Pixabay 효과음
python3 store/reels/scripts/mix-audio.py audio/cues-service.json            # 5편: 4편 일러스트와 같은 Pixabay 음원
python3 store/reels/scripts/mix-audio.py audio/cues-ps2.json                # 6편: Pixabay G-funk(86 BPM으로 늘림) + 합성 라디오 · 목표 · 골목 · 스팅어 효과음 + click
python3 store/reels/scripts/synth-lounge.py                                # 7편 합성 배경음 · 효과음 → assets/audio/bgm-lounge.wav, sfx-*.wav
python3 store/reels/scripts/fit-jinglejoy.py                               # 7편 배경음: Jingle Joy → 1.5초 마디 · 끝맺음 편집 → assets/audio/bgm-jinglejoy-fit.wav
python3 store/reels/scripts/mix-audio.py audio/cues-trend.json              # 7편: Jingle Joy(맞춘 파일) + 합성 효과음 + Pixabay click · ding · bell
python3 store/reels/scripts/mix-audio.py audio/cues-pov.json                # 8편: 원본 현장음(pov-src) + 2편 Coffee Lofi + click · pop → out/note-my-coffee-reel-pov.mp4(커밋하지 않음)
python3 store/reels/scripts/fit-bossa.py                                   # 9편 배경음: 보사노바 도입부 2마디 반복 → assets/audio/bgm-bossa-fit.wav
python3 store/reels/scripts/mix-audio.py audio/cues-pov2.json               # 9편: 원본 현장음(pov2-src) + Pixabay 보사노바(bgm-bossa-fit) + click · pop → out/note-my-coffee-reel-pov2.mp4(커밋하지 않음)
python3 store/reels/scripts/fit-funk.py                                    # 10편 배경음: 첫 킥에서 시작 · 엔드카드에 곡의 마무리 → assets/audio/bgm-funk-fit.wav
python3 store/reels/scripts/mix-audio.py audio/cues-pov3.json               # 10편: 원본 현장음(pov3-src) + Pixabay Upbeat Funk Groove(bgm-funk-fit) + click · pop → out/note-my-coffee-reel-pov3.mp4(커밋하지 않음)
python3 store/reels/scripts/mix-audio.py audio/cues-pov4.json               # 11편: 원본 현장음(pov4-src) + Pixabay 라틴 힙합(bgm-latin) → out/note-my-coffee-reel-pov4.mp4(커밋하지 않음)
python3 store/reels/scripts/mix-audio.py audio/cues-pov5.json               # 12편: 원본 현장음(pov5-src) + Pixabay G-Funk Beat(bgm-wc-djgshot) → out/note-my-coffee-reel-pov5.mp4(커밋하지 않음)
python3 store/reels/scripts/mix-audio.py audio/cues-pov6.json               # 13편: 원본 현장음(pov6-src) + 로파이(bgm-dailycoffee) → out/note-my-coffee-reel-pov6.mp4(커밋하지 않음)
python3 store/reels/scripts/mix-audio.py audio/cues-pov7.json               # 14편: 원본 현장음(pov6-src) + 시티팝(bgm-citypop) → out/note-my-coffee-reel-pov7.mp4(커밋하지 않음)
```

## 랜딩 페이지

랜딩(`index.html`의 `#reels`, 페르소나와 데모 사이)에 두 편을 싣는다. 웹용은 720×1280 · CRF 24 · AAC 128k로 다시 인코딩해
`video/`에, 포스터는 `img/reel-*-poster.webp`에 둔다(각 1.2MB 안팎, `preload="none"`). 완성본을 다시 만들면 웹용도 다시 뽑는다:

```sh
ffmpeg -i store/reels/out/note-my-coffee-reel-barista.mp4 -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 24 \
  -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -ar 48000 -movflags +faststart video/reel-barista.mp4
# 1편은 note-my-coffee-reel.mp4 → video/reel-intro.mp4. 문구를 바꾸면 node scripts/build-lang-pages.mjs 로 en/ja/zh도 다시 생성
```

Playwright(Chromium)와 ffmpeg가 필요합니다. 로컬 서버 없이 Playwright가 파일을 직접 서빙하고(`scripts/lib-serve.js`),
Firebase SDK는 막아 둔 채 게스트 모드로 캡처합니다. 날씨는 서울 22.4°C · 습도 48%로 고정합니다.
상단의 "오늘 N개의 레시피" 배지는 실제 집계를 가져올 수 없어 캡처에서 숨깁니다.

출력: H.264 High, yuv420p, 30fps. `render.js`는 무음 AAC 트랙을 넣고, `mix-audio.py`가 큐 시트대로 배경음과 효과음을 얹어
−14 LUFS · 트루피크 −1.5 dBTP 이하의 AAC(48kHz, 192k)로 바꿉니다. 배경음은 엔드카드 로고가 곡의 프레이즈 시작에 오도록
구간을 골랐습니다. 인스타그램에 올릴 때 음악을 따로 더하지 마세요(원본 오디오가 곧 배경음).

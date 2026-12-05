# 인스타그램 릴스 (1080 × 1920)

이 폴더는 릴스 홍보 영상의 원본입니다. `store/**`는 호스팅 배포에서 빠지므로 웹에는 올라가지 않습니다.

- **1편 · 앱 소개**(19.8초): 기록 → 타이머 → 저장 → 검색 → 공유 카드 → 공개 레시피. `reel.html`, `STORYBOARD.md`
- **2편 · 바리스타 관점**(22.5초): 오픈 전 다이얼링. 22초 첫 샷(실패) → 분쇄도만 곱게 → 29초(성공) → 로그북 비교 → 다음 날 다시 추출.
  `reel-barista.html`, `STORYBOARD-barista.md`

| 파일 | 내용 |
|---|---|
| `BRIEF.md` | 기획 브리프(Codex와 함께 쓴 입력) |
| `STORYBOARD.md` | **최종 콘티**: 장면표 · 자막 · 안전 영역 · 검수 이력 · 게시글 캡션과 해시태그 |
| `STORYBOARD-codex.md`, `STORYBOARD-claude.md` | Codex 제안과 Claude 초안(최종 콘티의 재료) |
| `REVIEW-codex-v*.md` | 렌더본마다 Codex가 0.5초 간격 프레임을 보고 쓴 검수(v2 → v5, 최종 판정 "게시 가능") |
| `BRIEF-barista.md`, `STORYBOARD-barista*.md`, `REVIEW-codex-barista-v*.md` | 2편의 브리프 · 최종 콘티(와 Codex 제안, Claude 초안) · Codex 검수(v1 → v3, "게시 가능") |
| `reel-barista.html` | 2편 타임라인 |
| `reel.html` | 영상 그 자체. 시간 `t`로 모든 장면을 계산하는 HTML 타임라인. 브라우저로 열면 미리보기가 재생됨(스페이스로 일시정지) |
| `scripts/` | 자산 생성과 렌더링 스크립트 |
| `assets/photos/` | 실제 공유 카드에서 잘라낸 사진 영역 |
| `assets/reel/`, `assets/reel-barista/` | 실제 앱(한국어, 게스트 모드) 화면 캡처, 720px 폭(1편 / 2편) |
| `out/note-my-coffee-reel.mp4`, `out/note-my-coffee-reel-barista.mp4` | **완성본**(1편 19.8초 / 2편 22.5초, 무음). 다른 렌더는 커밋하지 않음 |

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
```

Playwright(Chromium)와 ffmpeg가 필요합니다. 로컬 서버 없이 Playwright가 파일을 직접 서빙하고(`scripts/lib-serve.js`),
Firebase SDK는 막아 둔 채 게스트 모드로 캡처합니다. 날씨는 서울 22.4°C · 습도 48%로 고정합니다.
상단의 "오늘 N개의 레시피" 배지는 실제 집계를 가져올 수 없어 캡처에서 숨깁니다.

출력: H.264 High, yuv420p, 30fps, 무음 AAC 트랙. 음악은 업로드할 때 인스타그램에서 고릅니다.

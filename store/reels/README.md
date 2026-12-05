# 인스타그램 릴스 (1080 × 1920)

이 폴더는 릴스 홍보 영상의 원본입니다. `store/**`는 호스팅 배포에서 빠지므로 웹에는 올라가지 않습니다.

| 파일 | 내용 |
|---|---|
| `BRIEF.md` | 기획 브리프(Codex와 함께 쓴 입력) |
| `STORYBOARD-claude.md` | 콘티 초안 |
| `reel.html` | 영상 그 자체. 시간 `t`로 모든 장면을 계산하는 HTML 타임라인. 브라우저로 열면 미리보기가 재생됨(스페이스로 일시정지) |
| `scripts/` | 자산 생성과 렌더링 스크립트 |
| `assets/photos/` | 실제 공유 카드에서 잘라낸 사진 영역 |
| `assets/reel/` | 실제 앱(한국어, 게스트 모드) 화면 캡처, 720px 폭 |
| `out/` | 렌더된 MP4(기본은 커밋하지 않음) |

## 다시 만들기 (리포지토리 루트에서)

```sh
python3 store/reels/scripts/prep-photos.py   # 공유 카드 → 사진 영역
node store/reels/scripts/capture-app.js      # 실제 앱 화면 캡처(3x) → assets/shots
python3 store/reels/scripts/prep-screens.py  # → assets/reel (720px WebP)
node store/reels/scripts/render.js store/reels/out/reel.mp4
node store/reels/scripts/render.js out.mp4 --still=4.6,9.6   # 특정 시점 정지 화면만
```

Playwright(Chromium)와 ffmpeg가 필요합니다. 로컬 서버 없이 Playwright가 파일을 직접 서빙하고(`scripts/lib-serve.js`),
Firebase SDK는 막아 둔 채 게스트 모드로 캡처합니다. 날씨는 서울 22.4°C · 습도 48%로 고정합니다.
상단의 "오늘 N개의 레시피" 배지는 실제 집계를 가져올 수 없어 캡처에서 숨깁니다.

출력: H.264 High, yuv420p, 30fps, 무음 AAC 트랙. 음악은 업로드할 때 인스타그램에서 고릅니다.

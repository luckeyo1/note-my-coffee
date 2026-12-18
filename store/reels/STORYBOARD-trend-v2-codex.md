# Note My Coffee 릴스 7 · v2 연출 설계

1080×1920 · 30 fps · [0,900) · 30.0초 · 120 BPM · 한국어 무성극. 기존 편집점과 대사 길이 전부 유지. 12초에는 말풍선만, 22초에는 시간과 캡처만 바뀐다. 아래는 구현 전 설계이며 신규 원화는 4장 제안한다.

## 1. v1에서 깊이와 연결이 사라진 이유

- 손, 도구, 창문이 한 비율로 커져서 카메라가 움직여도 앞뒤 거리가 드러나지 않는다.
- A에서 화면 아래에 있던 두 컵이 B에서 갑자기 위로 간다. 매번 소품을 다시 찾아야 한다.
- 사고 뒤 얼굴까지 계속 확대돼서 웃음에 필요한 완전한 멈춤이 약하다.
- K08에서 폰 뒷면을 본 뒤 손과 테두리가 모두 사라진다. 같은 흐린 주방 위에 뜨는 카드만으로는 누가 무엇을 읽는지 알기 어렵다.
- K11의 물줄기와 타이머가 서로 다른 평면에 붙어 보인다. 건배 뒤 요약에도 방금 마신 잔이 남지 않는다.

## 2. 세 줄 콘셉트

두 손에서 한 입구로 내려갔다가 같은 눈높이에서 멈춘다. 세 번째만 세 박자를 견딘다.  
소담의 초록 소매를 따라 폰 안으로 들어간다. 두 물줄기가 만나던 자리에 이제 한 줄기만 남고, 그 아래 같은 손이 목표량을 받친다.  
잔 두 개가 닿으면 그 사이로 기록을 다시 본다. 왼쪽의 호박색 전구와 오른쪽의 푸른 유리 반사를 끝까지 유지한다.

## 3. 카메라 입력 규칙과 숏표

시간은 초, 프레임은 0부터, 구간 끝 제외. 원화의 (u,v)는 무대 (1.25u−100,1.25v). 표의 각 키는 **z / lookX,lookY / Px,Py / k / f / b** 순서. look은 화면 중앙에 놓을 원본 무대 좌표. 깊이 d에서 점 q의 출력은 (540,960) + z(1+kd)(q−look) + dP. 블러 반경은 b×|d−f| px. 깊이는 제공된 흑백값/255, 숏별 재정규화 금지. 가장자리까지 좌우 원본 여백을 쓴다.

두 키는 첫 프레임과 마지막 표시 프레임. I = easeInOut(3u²−2u³), O = easeOut(1−(1−u)²), E = easeIn(u²), H = linear 동일 값 유지. 별도 F번호는 절대 프레임. 마지막 키 이후 홀드. A는 얼굴에서 손으로, B는 손에서 입구로 초점을 넘긴다. 전경 상판의 흰색을 주인공 깊이로 쓰지 않는다.

|초|원화 · 자막/칩|키와 보간|눈길|
|---|---|---|---|
|0–1.5|K01 A · 어제처럼 한 잔만|1.04/540,948/−12,0/.012/.32/5 I→ 1.08/540,996/12,−8/.034/.59/7|둘의 시선에서 두 컵 사이로|
|1.5–2.5|K02 B · ① 원두 담기|1.08/540,920/12,−8/.034/.40/7 O→ 1.05/540,976/20,−12/.018/.61/5|원두가 모이는 목에서 넘친 알로|
|2.5–3|K03 F · ① 원두 담기|1/540,960/0,0/0/.84/3 H|렌즈 응시|
|3–4|K04 A · ② 필터 끼우기|1.04/540,948/−12,0/.012/.32/5 I→ 1.08/540,996/12,−8/.034/.50/7|두 종이 끝 사이|
|4–5.5|K05 B · ② 필터가 두 장?|1.08/540,920/12,−8/.034/.36/7 O→ 1.05/540,976/20,−12/.018/.58/5|겹친 귀 두 개|
|5.5–6|K03 F · ② 필터가 두 장?|1/540,960/0,0/0/.84/3 H|첫 멍과 픽셀 일치|
|6–7.5|K06 A · ③ 찬물로 연습|1.04/540,948/−12,0/.012/.32/5 I→ 1.08/540,996/12,−8/.034/.50/7|두 피처의 주둥이|
|7.5–9|K07 B · ③ 찬물로 연습|1.08/540,920/12,−8/.034/.36/6 O→ 1.05/540,976/20,−12/.018/.57/4|V자 물줄기의 꼭짓점|
|9–10.5|K03 F · …|1/540,960/0,0/0/.84/3 H|45프레임 그대로|
|10.5–12|K08 A · 소담 “어제 맛있던 거 / 물 몇 g이었지?”|1.04/540,952/−10,0/.012/.30/5 I→ 1.06/562,974/4,−4/.022/.40/6|빈손에서 소담 눈으로|
|12–13|K08 연속 · 하루 “…적어 뒀다.”|F359 값 H→ F366 I→ F389 1.12/622,1040/18,−10/.038/.48/8|초록 소매와 남색 폰 뒷면|
|13–15|K13 + S1 · 어제의 핸드드립|1/540,960/0,0/0/.75/0 O→ F404 1.06/537.8490566,960/0,0/0/.75/0 H|상단 카드에서 재추출 화살표로|
|15–16.5|K14 + S2 · 어제 값이 채워졌다|1/540,960/0,0/0/.75/0 H|2:45, 320.0g에서 토스트로|
|16.5–17.5|K14 + S3 · 이번엔 한 명씩|동일 1/540,960/0,0/0/.75/0 H|같은 위치의 IDEAL과 타이머|
|17.5–18.5|K09 B · ① 원두 20g|1.06/540,956/−10,0/.022/.40/6 O→ 1.04/540,970/0,−4/.012/.61/4|한 컵과 반대편 빈 컵|
|18.5–19.5|K10 B · ② 필터 한 장|1.04/540,970/0,−4/.012/.57/4 I→ 1.06/558,980/12,−6/.024/.48/6|한 손가락에서 서버를 잡는 손으로|
|19.5–20.5|K16 + S4 · 하루 “넌 읽고 / 난 부을게”|1/540,960/0,0/0/.75/0 H|첫 행 40g만 읽기|
|20.5–22|K15 + S5 · 소담 “뜸은 40g까지”|1/540,960/0,0/0/.75/0 H|물줄기 끝 바로 아래 목표|
|22–23.5|K15 + S6 · 소담 “총 165g까지!” · ⏱ 50초 뒤|동일 H, F690부터 E→ F704 1/540,960/−16,0/0/.75/0|같은 숫자 칸, 마지막에 유리와 주방 분리|
|23.5–25|K12 A · 이제 합이 맞네|1.06/554,982/−12,0/.024/.55/5 O→ 1.03/540,950/0,0/.008/.33/4|맞닿은 잔에서 서로의 눈으로|
|25–27|K16 + S7 · 하루의 최근 7일|1/540,960/0,0/0/.75/0 H→ F794 I→ F809 1.04/538.5384615,960/0,0/0/.75/0|두 잔 사이 7일 막대와 연속 기록|
|27–30|기존 HTML 엔드카드|1/540,960/0,0/0/0/0 H|브랜드 → 결론 → CTA|

K13·16의 확대 중심은 정확히 (502,960), lookX=502+38/z. K15의 폰과 손은 평면 d=.75 고정, 그 외 깊이만 사용. 신규 깊이맵이 없으면 K15의 마지막 P도 0으로 유지한다. K13·14·16은 원화 자체의 피사계 심도를 쓴다.

## 4. 모든 경계

좌표는 변환 전 무대의 시선 기준점(출발 → 도착). 서로 다른 화각의 컷은 같은 축의 다른 숏으로 편집한다. 두 점의 차이를 한 프레임 팬으로 더하지 않는다. 특히 A와 B의 소품 크기가 달라 윤곽을 포개지 않는다. 페데스털은 표에 이미 포함된 세로 이동의 마지막 8f와 다음 첫 8f, 중앙에서 편집한다. 디졸브 N은 경계 F부터 F+N−1까지 다음 영상의 불투명도 I((i+1)/N), 아래 영상은 마지막 키로 계속 불투명. 글자는 별도 레이어.

|초 / F|방식 · 길이|기준점과 연결|
|---|---|---|
|1.5 / 45|페데스털 8+8f|540,1260 → 540,990 두 컵 사이에서 낙하축으로|
|2.5 / 75|하드 컷 0f|540,1000 → 540,930 입구에서 두 눈 사이로|
|3 / 90|하드 컷 0f|540,930 → 540,875 시선이 아래로 바뀜|
|4 / 120|페데스털 8+8f|540,1240 → 540,945 종이 중앙|
|5.5 / 165|하드 컷 0f|540,940 → 540,930 같은 정지|
|6 / 180|하드 컷 0f|540,930 → 540,875 눈높이 복귀|
|7.5 / 225|페데스털 8+8f|540,1200 → 540,955 두 주둥이 사이에서 합류점으로|
|9 / 270|하드 컷 0f|540,955 → 540,930 정지|
|10.5 / 315|하드 컷 0f|760,1010 → 770,875 소담의 눈|
|12 / 360|연속 0f|330,810 → 330,810 하루, 말풍선 교대|
|13 / 390|폰 포털 24+15f, 축 전환 컷 0f|810,1190 → 892,1190 초록 소매 안쪽. 뒷면에서 보는 사람 쪽으로 역숏, 전면에서만 6% 전진|
|15 / 450|하드 컷 0f|388,926 → 388,926 탭 뒤 같은 기기 하단 인서트. 페이지 이동과 함께 구도 교체|
|16.5 / 495|디졸브 4f, 화면만|502,706 → 502,706 토스트만 사라짐|
|17.5 / 525|폰 포털 출구, 하드 컷 후 12f 감속|696,706 → 535,785 버튼에서 원두 궤적으로. K09 첫 12f가 후퇴 시작|
|18.5 / 555|하드 컷 0f|520,1020 → 540,970 그라인더 입구와 필터 테두리|
|19.5 / 585|하드 컷 0f|785,1250 → 892,1250 초록 소매에서 폰 오른쪽으로|
|20.5 / 615|하드 컷 0f|502,947.2 → 502,1213.2 같은 40g을 가이드에서 실전으로|
|22 / 660|하드 컷 0f, 캡처만|502,1213.2 → 502,1213.2 시간 생략, 손과 폰은 고정|
|23.5 / 705|하드 컷 0f|502,1213.2 → 540,1300 목표 숫자에서 잔 접점으로|
|25 / 750|디졸브 6f|540,1300 → 502,1240 두 손 사이에 폰이 놓임|
|27 / 810|디졸브 6f|502,702 → 490,670 따뜻한 요약 영역에서 결론으로|

## 5. 실제 화면 합성 및 글자

K08·K11은 뒷면이다. K08은 그대로 쓰고 K11은 K15의 조명과 물줄기 레퍼런스로 쓴다. 작은 뒷면을 억지로 확대하지 않는다. K13은 소담이 보는 쪽의 인서트, K14는 같은 폰 하단, K16은 두 잔 사이로 내민 폰, K15는 카운터 앞에서 읽는 폰이다. 재추출과 타이머 탭 뒤에는 각각 다음 화면과 준비 동작으로 바로 편집한다.

전체 WebP 1170×2421을 CSS 390×807로 해석. 기본 유리 안쪽 (112,Y)–(892,Y+1614). 실측 네 모서리에 호모그래피로 붙이고 기기 밖은 클립. 원근 정렬 후 아래 목표 사각형에 맞춘다. 화면 밖 모서리는 양쪽 직선과 390:807 비로 연장한다. 베젤과 캡처를 함께 변환하고 UI에 깊이 변형을 주지 않는다. 유리 왼쪽 12px 안쪽에만 흰 반사 최대 4%. 전체 화면을 유지하되 아래 ROI만 읽히면 된다. 나머지 UI는 자연스럽게 프레임 밖으로 이어진다. 카드 배경, 가짜 상태바, 별도 숫자, 가짜 스크롤 없음.

|화면 · 파일|Y|CSS ROI [좌,상,우,하]|기본 무대 [x,y,w,h] @2.00|
|---|---:|---|---|
|S1 log-yesterday|450|6,16,384,272|124,482,756,512|
|S2 rebrew-toast|−150|8,300,382,730|128,450,748,860|
|S3 rebrew|−150|20,312,370,466|152,474,700,308|
|S4 timer-ready|200|8,250,382,546|128,700,748,592|
|S5 timer-010|620|8,196,382,342|128,1012,748,292|
|S6 timer-060|620|8,196,382,342|128,1012,748,292|
|S7 summary|200|8,150,382,352|128,500,748,404|

S1 정착 [101.32,453.32,801.36,542.72] @2.12, S7 끝 [113.04,481.6,777.92,420.16] @2.08. S6 끝 x=116. K15는 물줄기를 y=405–555에 두고 폰 상단을 y=620에 둔다. 커피 바닥과 서버는 폰 뒤에 가린다. S5·6의 시계는 실제 캡처 그대로 두며 시간 점프 칩은 화면 바깥 왼쪽 소매 쪽이 아닌 자막 아래 (76,365)에 고정한다.

기존 RINGS의 CSS [x,y,w,h]에 동일 투영, 8px 여백, 5px 선, 5f 페이드인. S1 [14,216,135,44] 14.0–14.85, S2 [97.5,652.5,195,62.5] 15.35, S3 [33,406,324,44] 16.75–17.35, S4 [16,349.6,358,48] 19.8, S5·6 [16,257.6,358,78] 20.9와 22.3, S7 [252,220,120,58] 25.6. 종료 지정 시 그때부터 3f 감쇠, 나머지는 컷에서 종료. 탭 14.8초 (138,238), 17.3초 (292,428)는 CSS 기준, 지름 46px 고정, 2f 등장 4f 감쇠. 시작 버튼 탭 생략.

- S1 어제 12/19 20.0g · 93° · 2:45 · 320g · 1:16.0 · 성공 ★★★★☆ → 이 레시피로 다시 추출 → S2 실제 토스트와 값 → S3 타이머. 분쇄도 자동 입력이나 맛 보증을 암시하지 않는다.
- S4 누적 40/165/250/320g, 종료 0:35/1:18/2:02/2:45. S5 뜸 들이기 0:25 남음 → S6 1차 붓기 0:18 남음. 10초에서 60초로 건너뛴다. S7 최근 7일 8잔 · 성공률 88% · 연속 기록 7일과 막대.
- 제목 “합이 0인 둘이 / 홈파티 커피 담당” 0–10.5초 (76,262), 칩 (76,428), 이후 칩 (76,270). 캡션 (76,262), 기존 화자 칩과 줄바꿈 유지. 말풍선 소담 (404,300), 하루 (120,330). 글자 카메라 고정, 그림자 (0,4) blur 6px 검정 24%. 외곽선 포함 x64–940, y250–1460.
- 고지 (64,1392), 31px, 한 줄, 불투명도 유지. 0–3 및 27–30 “가상 캐릭터 하루 · 소담 · AI 이미지 · 예시 기록”, 나머지 그림 “가상 캐릭터 · AI 이미지”, S1–4·7 “앱 화면은 실제 캡처 · 예시 기록”, S5–6 “AI 이미지 · 앱 화면은 실제 캡처 · 타이머 일부 장면”. 혼합 숏 전체에 별도 31px 줄 (64,1324)로 S1–4·7은 “가상 캐릭터 · AI 이미지”, S5–6은 “앱 화면은 실제 캡처 · 예시 기록” 병기. 엔드 전환 6f에도 아래 캡처 고지 유지.
- 27–30 기존 카드 그대로. Note My Coffee / 합은 기록에서 나온다 / 어제의 좋은 한 잔, 오늘의 기준으로. / 프로필 링크에서 첫 레시피 기록하기 / 무료 · 설치 없이 / 첫 기록은 로그인 없이 / note-my-coffee.web.app

## 6. 신규 원화 발주안

좌표는 이 절에서만 원본 1024×1536 기준. 먼저 K13의 기기 폭과 소매를 확정하고 파생한다.

### K13 · 소담이 보는 어제 기록 — K08 + K11

Edit K08 into a tight reverse insert from Sodam’s viewing side. Use K11 for the matte navy phone, pine-green knit and lighting. One original portrait 1024x1536 cinematic 3D still. Show the FRONT of the same upright phone nearly parallel to the lens, with straight vertical edges, narrow navy bezel and active display from x=169.6 to 793.6, top y=360, bottom y=1651.2 beyond the crop. The entire active area must be flat uniform pure green #00FF00, without glare, gradient, notch, icons, UI or reflections. Sodam’s anatomically natural hand supports the right outer edge at y=952, fingers entirely outside the display. A cream knit cuff is soft at left. Preserve the oak counter, amber lights left, cool blue window right, warm upper-left key, tactile yarn and subtle fixed grain. No faces, text, logos, labels or watermark. Original designs only.

### K14 · 토스트와 타이머가 함께 보이는 하단 — K13

Edit K13 into a lower framing of the exact same phone at identical lens distance. Keep the exact navy rim width, parallel front view, original cinematic 3D shading, warm oak, amber bokeh left, cool rim right and pine knit grip. Shift the device up in the composition so its active area spans x=169.6 to 793.6, top y=-120 outside the picture, bottom y=1171.2. Show the real bottom bezel and the hand supporting it from behind, no finger over the glass. Fill the active display edge to edge with flat uniform pure green #00FF00. No highlights on green, notch, UI, marks, text, logos or watermark. One original portrait 1024x1536 still.

### K15 · 한 줄기와 읽는 손 — K11 + K13

Edit K11 into a layered counter insert from just behind Sodam’s reading position, matching K13’s front-facing matte navy phone and pine-green cuff. One original 1024x1536 portrait cinematic 3D still. In the upper middle distance keep Haru’s cream sleeve and graphite gooseneck kettle entering from left, one clearly visible thin vertical stream at x=540 from y=324 to 444 into a single teal dripper with dark wet grounds. Keep the entire stream clear above the phone. In the dry foreground, well separated in depth from hot water, Sodam holds the phone square to camera. Its active screen spans x=169.6 to 793.6 from y=496 to 1787.2 beyond the bottom crop. Hide the server behind the phone. Remove the old background phone. Keep fingers outside the display, exactly one hand per person. Screen is uniform pure green #00FF00, no glare, notch, gradients or UI. Retain amber tree lights left, winter blue window right, warm knit textures and quiet grain. No lettering, logos, labels or watermark.

### K16 · 가이드와 주간 요약의 공통 시점 — K13 + K12

Edit K13 to show the same upright phone held between two pale ceramic cups on the oak counter. Use K12 for the cups, cream sleeve, warm pendant key and cool window rim. Show only partial handles and cup shoulders at the far sides near y=992, contents hidden so this insert works before and after brewing. Sodam’s pine-green sleeve supports the right edge from behind. No faces, no extra hands. Straight-on display, narrow navy bezel, active area x=169.6 to 793.6 and y=160 to 1451.2. Fill it edge to edge with flat uniform pure green #00FF00, no reflections, notch, UI or symbols. Preserve amber bokeh left, blue right, tactile cinematic 3D materials and original character styling. No text, logos, labels or watermark. One portrait 1024x1536 still.

## 7. 소리

기존 합성 라운지와 믹스 기준 −14 LUFS, true peak ≤−1.5 dBTP 유지. 대사 녹음 없음. 아래 레벨은 기존 cues의 level 단위.

- 원두 1.433333…초(F43) −15, 종이 F118 −17, 찬물 F223 −15로 각각 2f 먼저 시작. 마지막 2f 감쇠 후 F75·165·270에서 잔향까지 0. [75,90), [165,180), [270,315) 무음, 기존 F300 첼레스타 한 음만 예외.
- 포털에만 부드러운 공기음 F381–402 −31, 앞 9f 뒤 12f 감쇠 곡선으로 연결. 탭 F444·519 −22, 기존 소스 시작 0.225초, 길이 0.1초.
- F525 방울과 원두 −22(원두만), F555 종이 −23. 물소리 F612 −24로 3f 선행, F660 두 번째 물소리 −24와 3f 교차 감쇠, 딩 F660 −22. F705 잔 −18 뒤 F708까지 물소리 꼬리만 남긴다. 요약에는 음악만, F810 벨 −17과 D6/9, F885부터 기존 감쇠.

## 8. 렌더 검수 기준

1. F0–899를 순서대로, 이어서 임의 순서로 seek해 같은 프레임 비교. 모든 경계 ±8f를 1배속과 프레임 단위로 본다. 디졸브 아래 검정, 한 프레임 빈 폰, F660 카메라 리셋이 없어야 한다.
2. 동일 레이어의 연속 프레임에서 d=0,.25,.5,.75,1 각각 네 모서리와 중심, 폰 네 귀를 추적한다. 유효 배율비 변화 ≤4%, 이동 벡터 길이 ≤40px/f, |P|≤40px. 편집 컷의 다른 피사체끼리 보간하지 않는다. 초과 시 해당 이동량을 줄이고 컷 시각은 유지한다.
3. K02 낱알, K05 종이 귀, K07 물줄기, K10 손가락, K15 유리 가장자리를 200%로 본다. 이중 윤곽이나 구멍이 있으면 해당 숏 P와 k를 절반으로, 남으면 0. 얇은 물줄기는 f보다 선명도 우선, b=0까지 낮춘다.
4. 실제 생성본의 녹색 경계를 다시 재고 정렬한다. 네 귀와 중앙에서 CSS 1px당 최소 2px인지 확인하고 부족하면 폰 전체를 균일 확대해 맞춘다. 손가락 침범, 녹색 테두리, 40g 가림, 토스트 잘림, 실제 캡처와 다른 글자는 재작업. K15는 화면 위쪽에 물줄기가 온전히 남아야 한다.
5. 글꼴 로드 뒤 모든 글자·링·말풍선 꼬리의 외곽을 안전 영역과 대조. 작은 휴대폰에서 음소거로 한 번 보고 ‘두 번씩 → 한 사람씩’, 누적 165g, 50초 생략, 예시 기록이 읽히는지 확인한다. 세 멍은 자막 제외 K03 RGB가 전 구간 동일해야 한다. 오디오 파형에서도 잔향 누출을 검사한다.

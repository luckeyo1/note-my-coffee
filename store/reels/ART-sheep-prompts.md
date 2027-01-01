# 16편 일러스트: Codex 이미지 생성 프롬프트

"코덱스로 조금 더 캐릭터의 완성도를 높여줘"라는 요청으로 코드로 그린 도형을 Codex 일러스트로 바꿨다. 4편에서 정한 캐스트가 그대로 나온다:
바리스타 편은 A(비니 바리스타), 홈카페 편은 C(긴 생머리). 참고 그림은 `assets/characters/`의 상반신 세 장을 이어 붙인 것(`ref-a.jpg`, `ref-c.jpg`).

- 사람과 침대는 한 장. 눈은 비워 달라고 하고 눈동자 · 눈꺼풀 · 눈썹 · 눈 밑은 `reel-sheep.html`이 그린다. 그래서 한 그림으로 졸린 눈부터 말똥한 눈까지 흔들림 없이 이어진다.
- 양은 여섯 마리를 한 장에. 서 있는 그림을 첨부해 뛰는 자세, 착지 직전, 카메라를 보는 자세를 같은 칸에 다시 그리게 했다.
- `scripts/sheep-cutout.py 그림폴더`가 마젠타를 지우고 `assets/reel-sheep/`에 WebP와 `meta.js`를 만든다.
- 검수: `REVIEW-codex-sheep-v1.md`. 필수 세 가지와 추천 중 눈썹 · 눈 밑 · 착지 자세를 반영했다. 2차 검수는 Codex 사용 한도 때문에 받지 못했다.

```bash
codex exec -s workspace-write --skip-git-repo-check -i ref-a.jpg - < scene-barista.txt
codex exec -s workspace-write --skip-git-repo-check -i sheep-barista.png - < jump-barista.txt
python3 store/reels/scripts/sheep-cutout.py 그림폴더
```

## 사람과 침대 · 바리스타 편

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./scene-barista.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: portrait, 1024x1536.
SUBJECT: a front view, straight on, of somebody lying in bed who cannot sleep, tucked in up to the chin and looking at the viewer. The headboard of the bed is a wooden picket fence.
CHARACTER (the man in the attached reference, same face design): a lanky barista in his early thirties, mustard-yellow ribbed fisherman beanie still on in bed, big round bulb nose, short neat boxed dark-brown beard and moustache, small closed mouth inside the beard, large simple ears, light warm skin. Head and features a little larger and softer than in the reference, so that the face reads well.
LAYOUT (MUST, measured in pixels from the top left of the 1024x1536 image):
- The top 430 px are only the flat magenta background.
- The headboard: a wide, cream-white wooden picket fence, straight on, from the left image edge to the right image edge, nine pointed pickets with clear gaps between them and two horizontal rails. Picket tips at about y=450. Magenta shows through all the gaps between the pickets.
- A big plump off-white pillow in front of the fence, from about x=210 to x=815, y=650 to y=870.
- The head lies on the pillow, upright, exactly centred on x=512, facing straight to the viewer, perfectly frontal and symmetric, no tilt. Top of the head at about y=540, chin hidden at about y=865. The head is about 300 px wide.
- The blanket covers everything from about y=850 to the bottom edge, full width, edge to edge; its folded-over top edge is a wide cream sheet band that runs across the picture in one gentle curve. Only the head and the two hands are above the blanket: both hands hold the top edge of the blanket, one left and one right of the chin, four fingers each folded over the edge.
- The blanket is a deep denim-blue quilt with large soft diamond stitching, gentle folds and a few shaped shadows. Its lower two thirds are calm and uncluttered, because other figures are added there later.
EYES (MUST): two large, wide-open, perfectly round eyes, each about 76 px in diameter, centred at about (458, 715) and (566, 715), outlined in ink, filled with plain white and completely EMPTY: no pupils, no irises, no eyelids, no reflections. I animate the pupils and eyelids myself.
EYEBROWS (MUST): none. Leave the skin above the eyes bare; I animate the eyebrows myself.
No bags or lines under the eyes. No other person, no animal, no moon, no lamp, no furniture.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
BACKGROUND: completely flat, solid, pure magenta #FF00FF, edge to edge, with no gradient, shadow, glow or texture on it. Nothing else in the picture uses magenta, pink or purple.
```

## 사람과 침대 · 홈카페 편

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./scene-home.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: portrait, 1024x1536.
SUBJECT: a front view, straight on, of somebody lying in bed who cannot sleep, tucked in up to the chin and looking at the viewer. The headboard of the bed is a wooden picket fence.
CHARACTER (the woman in the attached reference, same face design): a home coffee enthusiast in her late twenties, long straight glossy black hair with blunt straight bangs, spread a little over the pillow on both sides, one small gold hoop earring, slim straight nose, small closed mouth, light warm skin. A terracotta-orange sleep mask is pushed up over the bangs onto the top of the forehead (plain, no picture on it). Sleeves of cobalt-blue knit pyjamas show at the wrists. Her whole face from the bangs down to the chin is free of hair.
LAYOUT (MUST, measured in pixels from the top left of the 1024x1536 image):
- The top 430 px are only the flat magenta background.
- The headboard: a wide, cream-white wooden picket fence, straight on, from the left image edge to the right image edge, nine pointed pickets with clear gaps between them and two horizontal rails. Picket tips at about y=450. Magenta shows through all the gaps between the pickets.
- A big plump off-white pillow in front of the fence, from about x=210 to x=815, y=650 to y=870.
- The head lies on the pillow, upright, exactly centred on x=512, facing straight to the viewer, perfectly frontal and symmetric, no tilt. Top of the head at about y=540, chin hidden at about y=865. The head is about 300 px wide.
- The blanket covers everything from about y=850 to the bottom edge, full width, edge to edge; its folded-over top edge is a wide cream sheet band that runs across the picture in one gentle curve. Only the head and the two hands are above the blanket: both hands hold the top edge of the blanket, one left and one right of the chin, four fingers each folded over the edge.
- The blanket is a deep forest-green quilt with large soft square stitching, gentle folds and a few shaped shadows. Its lower two thirds are calm and uncluttered, because other figures are added there later.
EYES (MUST): two large, wide-open, perfectly round eyes, each about 76 px in diameter, centred at about (458, 715) and (566, 715), outlined in ink, filled with plain white and completely EMPTY: no pupils, no irises, no eyelids, no reflections. I animate the pupils and eyelids myself.
EYEBROWS (MUST): none. Leave the skin above the eyes bare; I animate the eyebrows myself.
No bags or lines under the eyes. No other person, no animal, no moon, no lamp, no furniture.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
BACKGROUND: completely flat, solid, pure magenta #FF00FF, edge to edge, with no gradient, shadow, glow or texture on it. Nothing else in the picture uses magenta, pink or purple.
```

## 양 여섯 마리 · 바리스타 편

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./sheep-barista.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: landscape, 1536x1024. A sprite sheet with six separate sheep in a 3 x 2 grid, each centred in its own 512x512 cell.
SHEEP DESIGN (the same family for all six): a small, round, very fluffy sheep in side view, whole body facing LEFT, head turned three quarters to the viewer. Thick cloud-like terracotta wool (#B4532A, shadow #8E3F1F, highlight #CF7446) with a few ink curls, a smooth cream face (#FCF3E4) and cream legs with small dark hooves, two small ears that stick out sideways, a tuft of wool on the forehead, small dark eyes with heavy lids. Deadpan, like someone in a queue. All four legs straight, standing still.
THE SIX:
1. (top row, left) a plain porcelain espresso cup on a saucer balanced on its back; calm, just woken up.
2. (top row, middle) a small glass shot glass with espresso and a golden crema on its back; narrowed, critical eyes.
3. (top row, right) wears a small mustard-yellow raincoat and has an open mustard-yellow umbrella standing on its back, a few blue rain drops falling off the umbrella; grumpy, wet.
4. (bottom row, left) a wide white latte cup on a saucer with a lopsided, failed heart in the milk foam on its back; embarrassed side glance.
5. (bottom row, middle) a tall kraft-paper coffee bean bag with a small terracotta bean symbol strapped on its back; proud, chin up.
6. (bottom row, right) a paper takeaway cup with a mustard lid and a kraft sleeve on its back; exhausted, eyes nearly closed, dark rings.
MUST: every sheep with its object fits completely inside its own cell with at least 30 px of free background on every side; no sheep touches or overlaps another or the image edge. All six sheep have the same body size (the body without the object about 330 px wide) and the same proportions, and all face LEFT. Objects stand upright. No ground, no ground shadow, no grid lines.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
BACKGROUND: completely flat, solid, pure magenta #FF00FF, edge to edge, with no gradient, shadow, glow or texture on it. Nothing else in the picture uses magenta, pink or purple.
```

## 양 여섯 마리 · 홈카페 편

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./sheep-home.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: landscape, 1536x1024. A sprite sheet with six separate sheep in a 3 x 2 grid, each centred in its own 512x512 cell.
SHEEP DESIGN (the same family for all six): a small, round, very fluffy sheep in side view, whole body facing LEFT, head turned three quarters to the viewer. Thick cloud-like terracotta wool (#B4532A, shadow #8E3F1F, highlight #CF7446) with a few ink curls, a smooth cream face (#FCF3E4) and cream legs with small dark hooves, two small ears that stick out sideways, a tuft of wool on the forehead, small dark eyes with heavy lids. Deadpan, like someone in a queue. All four legs straight, standing still.
THE SIX:
1. (top row, left) a big mustard-yellow mug of steaming coffee on its back; messy wool from sleeping, one eye still closed.
2. (top row, middle) a small glass shot glass with espresso and a golden crema on its back; face squeezed together because it tasted something very sour.
3. (top row, right) a plain light-blue espresso cup on a saucer on its back; determined, serious.
4. (bottom row, left) a wide white latte cup on a saucer with a lopsided, failed heart in the milk foam on its back; guilty side glance.
5. (bottom row, middle) a small brown cardboard parcel with cream tape strapped on its back, plain, no label; delighted, sparkling eyes.
6. (bottom row, right) wears a long pointed navy nightcap with a mustard pompom and has a light-blue espresso cup on its back; wide awake, very wide eyes.
MUST: every sheep with its object fits completely inside its own cell with at least 30 px of free background on every side; no sheep touches or overlaps another or the image edge. All six sheep have the same body size (the body without the object about 330 px wide) and the same proportions, and all face LEFT. Objects stand upright. No ground, no ground shadow, no grid lines.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
BACKGROUND: completely flat, solid, pure magenta #FF00FF, edge to edge, with no gradient, shadow, glow or texture on it. Nothing else in the picture uses magenta, pink or purple.
```

## 뛰는 자세 (홈카페 편도 파일 이름만 바꿔 같음)

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./jump-barista.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: landscape, 1536x1024. The attached image is a sprite sheet of six sheep, 3 x 2. Draw the SAME sheet again: the same six sheep in the same cells, same size, same faces, clothes, objects, colours and line weight, all facing LEFT. Only one thing changes: every sheep is now in the middle of a calm, floating leap: both front legs stretched forward (to the left) and slightly down, both back legs stretched backward (to the right) and slightly down, body level, ears lifted a little. The objects stay exactly where they are on the backs.
MUST: every sheep with its object fits completely inside its own 512x512 cell with at least 20 px of free background on every side; nothing overlaps. No motion lines, no ground, no shadows, no grid lines.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
BACKGROUND: completely flat, solid, pure magenta #FF00FF, edge to edge, with no gradient, shadow, glow or texture on it. Nothing else in the picture uses magenta, pink or purple.
```

## 착지 직전

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./land-barista.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: landscape, 1536x1024. The attached image is a sprite sheet of six sheep, 3 x 2. Draw the SAME sheet again: the same six sheep in the same cells, same size, same faces, clothes, objects, colours and line weight, all facing LEFT. Only the legs change: every sheep is in the last moment before its feet touch the ground after a leap: both front legs reach almost straight down, slanting only a little forward (to the left), both back legs are still slanting a little backward (to the right), hooves apart, halfway between standing and leaping. Body level. The objects stay exactly where they are on the backs.
MUST: every sheep with its object fits completely inside its own 512x512 cell with at least 20 px of free background on every side; nothing overlaps. No motion lines, no ground, no shadows, no grid lines.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
BACKGROUND: completely flat, solid, pure magenta #FF00FF, edge to edge, with no gradient, shadow, glow or texture on it. Nothing else in the picture uses magenta, pink or purple.
```

## 카메라를 보는 자세

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./stare-barista.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: landscape, 1536x1024. The attached image is a sprite sheet of six sheep, 3 x 2. Draw the SAME sheet again: the same six sheep in the same cells, same size, same faces, clothes, objects, colours and line weight, all facing LEFT. Only one thing changes: every sheep has turned its head and now looks straight at the viewer, face fully frontal, both eyes wide open and perfectly round with small pupils in the middle, mouth a short straight line: all six have noticed the camera at the same moment and say nothing. Hats, wool tufts, dark rings and blush stay as they are. Bodies, legs, hooves and their positions are exactly the same as in the attached sheet. The objects stay exactly where they are on the backs.
MUST: every sheep with its object fits completely inside its own 512x512 cell with at least 20 px of free background on every side; nothing overlaps. No ground, no shadows, no grid lines.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
BACKGROUND: completely flat, solid, pure magenta #FF00FF, edge to edge, with no gradient, shadow, glow or texture on it. Nothing else in the picture uses magenta, pink or purple.
```

## 밤하늘

```
Use your built-in image generation tool to make exactly ONE image, then copy the generated PNG, unchanged, to ./sky.png in the current directory (do not redraw it with code, do not resize or post-process it). Afterwards look at it once; if a rule marked MUST is broken, generate again (at most 2 more tries) and keep the best one. Reply with one line: the file name and which MUST rules hold.

SIZE: portrait, 1024x1536.
SUBJECT: only a calm night sky, as the backdrop of an animated short. Deep navy at the top (#121831) turning into a slightly lighter blue (#2A3763) towards the bottom. A mustard-yellow crescent moon (#F2C14E) with a clean ink outline, about 130 px wide, centred at about (150, 130). About fifteen tiny cream stars, sparse, and two long thin flat cloud bands, only slightly lighter than the sky, between y=620 and y=800.
MUST: the area from y=190 to y=560 stays very quiet and dark (large text goes there): no clouds and at most four tiny stars near the left and right edges. No ground, no houses, no trees, no characters.
STYLE (identical in every image of this set): premium 2D animated-short illustration, grown out of the flat sticker style of the attached character reference: clean, confident, even dark ink outlines (#17110D, about 6 px at this size, slightly tapered where lines end), rich flat colour fills, ONE clearly shaped darker cel-shadow tone and one small soft highlight per form, a thin cool moonlight rim from the upper left. Dry, deadpan, grown-up humour. Crisp edges, carefully drawn hands, fabric and wool, no sketchiness, no photo texture, no 3D render look, no gradients mesh. Original characters, not based on any existing cartoon, brand or real person. No letters, numbers, logos, signatures or watermarks anywhere.
```

// functions/recipe-pages.js — 공개 레시피를 검색엔진이 읽을 수 있는 HTML로 만든다.
//
// 왜: 공개 레시피(post.html?id=…)는 브라우저가 Firestore에서 읽어 그리는 화면이라,
// 검색엔진이 받는 HTML에는 내용이 없고 사이트맵에도 없었다. 그래서 "나무사이로 브릴리
// 레시피"처럼 원두 이름으로 찾는 사람에게 닿지 못했다.
//
// 서버(Cloud Functions)에서 바로 읽을 수 있는 HTML을 만든다:
//   /r/{postId}            레시피 한 건 — 제목·추출 조건·읽는 법·따라 내리기·구조화 데이터
//   /recipes               공개 레시피 모음(로스터리별) — 검색엔진이 개별 페이지를 찾아가는 길
//   /sitemap-recipes.xml   위 페이지들의 사이트맵
//
// 공개 범위: visibility=='public' && status=='active'만 노출한다. 링크 공유(unlisted)·
// 비공개·숨김(작성자/관리자)은 404 — 앱의 규칙(firestore.rules)과 같은 경계다.
// 사람은 페이지의 "앱에서 이 레시피로 내리기"로 기존 post.html(가져오기 기능)로 간다.
//
// 이 파일은 Firebase에 의존하지 않는 순수 함수다(테스트 가능). Firestore 조회는
// handleRequest(db, req, res)가 주입받은 db로 한다 — index.js가 연결한다.
"use strict";

const SITE = "https://note-my-coffee.web.app";
const OG_IMAGE = SITE + "/og-image.png?v=2";
const LIST_LIMIT = 500;

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}
// JSON-LD는 <script> 안에 들어가므로 </script>·<!-- 로 빠져나가지 못하게 <를 이스케이프한다.
const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");

const finite = (v) => (v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const round1 = (n) => Math.round(n * 10) / 10;
const fmtNum = (n) => String(round1(n));

function toIso(v) {
  if (!v) return "";
  if (typeof v.toDate === "function") return v.toDate().toISOString();
  if (v instanceof Date) return v.toISOString();
  const d = new Date(v);
  return isNaN(d) ? "" : d.toISOString();
}
function fmtDateKo(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  // 서울 기준 날짜(서버는 UTC).
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCFullYear()}년 ${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일`;
}

// Firestore 문서 → 페이지가 쓰는 평평한 모양.
function normalizePost(id, data) {
  const d = data || {};
  const p = d.params || {};
  return {
    id: String(id),
    title: String(d.title || "").trim(),
    description: String(d.description || "").trim(),
    method: d.method === "drip" ? "drip" : "espresso",
    dose: finite(p.dose),
    temp: finite(p.waterTemp),
    timeSec: finite(p.timeSec),
    yield: finite(p.yield),
    bean: String(d.bean || "").trim(),
    roaster: String(d.roaster || "").trim(),
    gear: String(d.gear || "").trim(),
    grinder: String(d.grinder || "").trim(),
    grindSetting: String(d.grindSetting || "").trim(),
    photoUrl: /^https:\/\//.test(d.photoUrl || "") ? d.photoUrl : "",
    ownerName: String(d.ownerName || "").trim(),
    visibility: d.visibility,
    status: d.status || "active",
    hiddenByAdmin: d.hiddenByAdmin === true,
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt) || toIso(d.createdAt),
  };
}

const isPublicPost = (p) =>
  !!p && p.visibility === "public" && p.status === "active" && !p.hiddenByAdmin;

// "[로우키]서울블렌드" → { roaster: "로우키", bean: "서울블렌드" }. 작성자가 로스터리 칸을
// 비워 두고 원두 이름 앞에 괄호로 적는 경우가 많다(실제 게시물 대부분이 이 형태).
// 괄호 없이 "나무사이로 브릴리"처럼 쓴 경우는 잘 알려진 로스터리 이름으로만 나눈다
// (모르는 이름을 억지로 자르면 원두 이름이 망가진다).
const KNOWN_ROASTERS = [
  "나무사이로", "프릳츠", "테라로사", "커피리브레", "모모스", "센터커피", "로우키",
  "앤트러사이트", "펠트", "매뉴팩트", "커피몽타주", "빈브라더스", "블루보틀", "일프로커피",
];
function splitRoaster(post) {
  const raw = (post.bean || post.title || "").trim();
  const m = raw.match(/^\s*[[(（［【]\s*([^\])）］】]{1,30})\s*[\])）］】]\s*(.+)$/);
  if (post.roaster) return { roaster: post.roaster, bean: m ? m[2].trim() : raw };
  if (m) return { roaster: m[1].trim(), bean: m[2].trim() };
  const known = KNOWN_ROASTERS.find((r) => raw.startsWith(r + " "));
  if (known) return { roaster: known, bean: raw.slice(known.length).trim() };
  return { roaster: "", bean: raw };
}

const METHOD_KO = { espresso: "에스프레소", drip: "핸드드립" };

// 앱(main.js qualityRanges)과 같은 권장 범위 — 페이지 설명이 앱의 배지와 어긋나지 않게.
const RANGES = {
  espresso: { dose: [17, 22], temp: [90, 96], time: [25, 35], ratio: [1.5, 2.5] },
  drip: { dose: [15, 25], temp: [90, 96], time: [120, 240], ratio: [13, 18] },
};

function fmtTime(method, sec) {
  if (sec == null) return "";
  if (method === "drip") {
    const s = Math.round(sec);
    return `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ""}`;
  }
  return `${fmtNum(sec)}초`;
}
function isoDuration(sec) {
  if (sec == null) return undefined;
  const s = Math.max(1, Math.round(sec));
  const m = Math.floor(s / 60);
  return `PT${m ? m + "M" : ""}${s % 60 ? (s % 60) + "S" : ""}`;
}
function ratioOf(post) {
  if (!post.dose || !post.yield || post.dose <= 0 || post.yield <= 0) return null;
  return post.yield / post.dose;
}

// 페이지 제목에 쓰는 이름: "로우키 서울블렌드 에스프레소 레시피" — 사람들이 검색하는 모양
// 그대로(로스터리 + 원두) 둔다.
function headline(post) {
  const { roaster, bean } = splitRoaster(post);
  const name = (roaster && bean && !bean.includes(roaster) ? `${roaster} ${bean}` : bean) || post.title || "커피";
  return `${name} ${METHOD_KO[post.method]} 레시피`;
}

// 숫자 한 줄 요약: "원두 20g · 92°C · 25초 · 32g (1:1.6)"
function paramLine(post) {
  const parts = [];
  if (post.dose != null) parts.push(`원두 ${fmtNum(post.dose)}g`);
  if (post.temp != null) parts.push(`${fmtNum(post.temp)}°C`);
  if (post.timeSec != null) parts.push(fmtTime(post.method, post.timeSec));
  if (post.yield != null) parts.push(`${post.method === "drip" ? "물" : "추출"} ${fmtNum(post.yield)}g`);
  const r = ratioOf(post);
  return parts.join(" · ") + (r ? ` (1:${r.toFixed(1)})` : "");
}

// 숫자를 사람이 읽는 말로 — 권장 범위와 비교해 이 레시피가 어떤 쪽인지 알려준다.
// 단정하지 않는다(원두·로스팅·장비에 따라 달라진다).
function readingNotes(post) {
  const R = RANGES[post.method];
  const notes = [];
  const r = ratioOf(post);
  if (r != null) {
    const t = `1:${r.toFixed(1)}`;
    if (post.method === "espresso") {
      if (r < R.ratio[0]) notes.push(`비율 ${t} — 일반적인 에스프레소(1:2 안팎)보다 적게 뽑는 리스트레토 쪽이라 진하고 묵직하게 나옵니다.`);
      else if (r > R.ratio[1]) notes.push(`비율 ${t} — 일반적인 에스프레소보다 많이 뽑는 룽고 쪽이라 가볍고 연하게 나옵니다.`);
      else notes.push(`비율 ${t} — SCA 권장 범위(1:1.5–1:2.5) 안의 표준적인 에스프레소 비율입니다.`);
    } else if (r < R.ratio[0]) notes.push(`비율 ${t} — 권장 범위(1:13–1:18)보다 원두를 많이 쓰는 진한 레시피입니다.`);
    else if (r > R.ratio[1]) notes.push(`비율 ${t} — 권장 범위(1:13–1:18)보다 물이 많은 가벼운 레시피입니다.`);
    else notes.push(`비율 ${t} — 핸드드립 권장 범위(1:13–1:18) 안입니다.`);
  }
  if (post.temp != null) {
    if (post.temp < R.temp[0]) notes.push(`물 온도 ${fmtNum(post.temp)}°C — 권장(90–96°C)보다 낮아 쓴맛이 덜하고 부드러운 쪽입니다. 다크 로스팅 원두에서 자주 씁니다.`);
    else if (post.temp > R.temp[1]) notes.push(`물 온도 ${fmtNum(post.temp)}°C — 권장(90–96°C)보다 높아 추출이 강합니다. 라이트 로스팅 원두에서 자주 씁니다.`);
    else notes.push(`물 온도 ${fmtNum(post.temp)}°C — 권장 범위(90–96°C) 안입니다.`);
  }
  if (post.timeSec != null) {
    const [lo, hi] = R.time;
    const range = post.method === "drip" ? "2–4분" : "25–35초";
    if (post.timeSec < lo) notes.push(`추출 시간 ${fmtTime(post.method, post.timeSec)} — 권장(${range})보다 짧습니다. 시큼하게 느껴지면 분쇄도를 조금 가늘게 해 보세요.`);
    else if (post.timeSec > hi) notes.push(`추출 시간 ${fmtTime(post.method, post.timeSec)} — 권장(${range})보다 깁니다. 쓰거나 텁텁하면 분쇄도를 조금 굵게 해 보세요.`);
    else notes.push(`추출 시간 ${fmtTime(post.method, post.timeSec)} — 권장 범위(${range}) 안입니다.`);
  }
  return notes;
}

function brewSteps(post) {
  const steps = [];
  const grind = [post.grinder, post.grindSetting].filter(Boolean).join(" ");
  if (post.method === "espresso") {
    if (post.dose != null) steps.push(`원두 ${fmtNum(post.dose)}g을 에스프레소용으로 곱게 갈아 포터필터에 담고 고르게 탬핑합니다${grind ? ` (분쇄: ${grind})` : ""}.`);
    if (post.temp != null) steps.push(`머신 물 온도를 ${fmtNum(post.temp)}°C로 맞춥니다.`);
    if (post.timeSec != null || post.yield != null) {
      steps.push(`${post.timeSec != null ? fmtTime(post.method, post.timeSec) + " 동안 " : ""}${post.yield != null ? fmtNum(post.yield) + "g을 " : ""}추출합니다.`);
    }
  } else {
    if (post.dose != null) steps.push(`원두 ${fmtNum(post.dose)}g을 핸드드립용으로 갈아 드리퍼에 담습니다${grind ? ` (분쇄: ${grind})` : ""}.`);
    if (post.temp != null) steps.push(`물을 ${fmtNum(post.temp)}°C로 준비합니다.`);
    steps.push(`원두가 고르게 젖을 만큼 물을 부어 30초쯤 뜸을 들입니다.`);
    if (post.yield != null || post.timeSec != null) {
      steps.push(`${post.yield != null ? "총 " + fmtNum(post.yield) + "g의 물을 " : "남은 물을 "}${post.timeSec != null ? fmtTime(post.method, post.timeSec) + "에 끝나도록 " : ""}나눠 붓습니다.`);
    }
  }
  steps.push("맛을 보고 다음 한 잔을 위해 기록합니다 — 시큼하면 더 가늘게, 쓰면 더 굵게.");
  return steps;
}

function metaDescription(post) {
  const { roaster, bean } = splitRoaster(post);
  const who = [roaster && `${roaster}`, bean].filter(Boolean).join(" ");
  const desc = post.description ? ` ${post.description.replace(/\s+/g, " ")}` : "";
  const s = `${who || "커피"} ${METHOD_KO[post.method]} 추출 레시피: ${paramLine(post)}.${desc} 추출 조건과 따라 내리는 법을 확인하세요.`;
  return s.length > 155 ? s.slice(0, 154) + "…" : s;
}

const STYLE = `
:root{--cream:#FCFAF6;--paper:#FFFFFF;--ink:#241C15;--muted:#5A4F44;--line:#E7DFD3;--clay:#B4532A}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--cream);color:var(--ink);font-family:Pretendard,system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;line-height:1.7;word-break:keep-all;-webkit-font-smoothing:antialiased}
a{color:inherit}
.wrap{max-width:720px;margin:0 auto;padding:20px 18px 64px}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:16px;border-bottom:1px solid var(--line);margin-bottom:22px}
.brand{display:inline-flex;align-items:center;gap:8px;font-weight:700;text-decoration:none}
.brand img{height:22px;width:auto}
.top a.cta-sm{font-size:13px;font-weight:600;color:var(--clay);text-decoration:none}
.crumbs{font-size:12.5px;color:var(--muted);margin-bottom:10px}
.crumbs a{text-decoration:none}
.eyebrow{font-size:13px;font-weight:700;color:var(--clay);letter-spacing:.02em}
h1{font-size:clamp(24px,6vw,32px);line-height:1.3;margin:4px 0 8px}
.byline{font-size:13px;color:var(--muted)}
.photo{margin:18px 0 6px;border-radius:14px;overflow:hidden;background:var(--line)}
.photo img{display:block;width:100%;height:auto;max-height:520px;object-fit:cover}
.params{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:20px 0}
.param{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.param dt{font-size:12px;color:var(--muted)}
.param dd{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}
h2{font-size:18px;margin:28px 0 10px}
.notes,.steps{padding-left:20px}
.notes li,.steps li{margin:6px 0}
.desc{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:14px 16px;white-space:pre-wrap}
.gear{font-size:14px;color:var(--muted);margin-top:8px}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0 8px}
.btn{display:inline-block;padding:12px 18px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;border:1px solid var(--ink)}
.btn-solid{background:var(--ink);color:var(--cream)}
.related{list-style:none;display:grid;gap:8px}
.related a{display:block;background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:12px 14px;text-decoration:none}
.related b{display:block;font-size:15px}
.related span{font-size:13px;color:var(--muted)}
.group{margin-top:26px}
.foot{margin-top:40px;padding-top:16px;border-top:1px solid var(--line);font-size:12.5px;color:var(--muted)}
.foot a{margin-right:12px}
`;

function shell({ title, description, canonical, ogImage, ogType, jsonLds, body, noindex }) {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(canonical)}">`}
<meta name="theme-color" content="#FCFAF6">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/font/pretendard/pretendard.css">
<meta property="og:type" content="${esc(ogType || "website")}">
<meta property="og:site_name" content="Note My Coffee">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ""}
<meta property="og:image" content="${esc(ogImage || OG_IMAGE)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(ogImage || OG_IMAGE)}">
${(jsonLds || []).map((o) => `<script type="application/ld+json">${jsonLd(o)}</script>`).join("\n")}
<style>${STYLE}</style>
</head>
<body>
<div class="wrap">
<header class="top">
  <a class="brand" href="/"><img src="/logo-dark.svg" alt="" width="16" height="22">Note My Coffee</a>
  <a class="cta-sm" href="/app.html?utm_source=recipe_page">내 레시피 기록하기 →</a>
</header>
${body}
<footer class="foot">
  <a href="/recipes">공개 레시피 모음</a><a href="/cheatsheet">다이얼링 치트시트</a><a href="/">Note My Coffee 소개</a>
  <p style="margin-top:8px">숫자 네 개로 30초 만에 남기는 커피 추출 기록 — 바리스타가 만든 커피 노트.</p>
</footer>
</div>
</body>
</html>`;
}

function relatedItem(p) {
  const { roaster } = splitRoaster(p);
  return `<li><a href="/r/${esc(encodeURIComponent(p.id))}"><b>${esc(headline(p))}</b><span>${esc([roaster, paramLine(p)].filter(Boolean).join(" · "))}</span></a></li>`;
}

// 같은 로스터리 → 같은 추출 방식 → 최신 순으로 최대 n개.
function pickRelated(post, all, n = 6) {
  const { roaster } = splitRoaster(post);
  const others = (all || []).filter((p) => p.id !== post.id && isPublicPost(p));
  const score = (p) => (roaster && splitRoaster(p).roaster === roaster ? 2 : 0) + (p.method === post.method ? 1 : 0);
  return others
    .map((p, i) => ({ p, s: score(p), i }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n)
    .map((x) => x.p);
}

function renderRecipePage(post, all) {
  const { roaster, bean } = splitRoaster(post);
  const url = `${SITE}/r/${encodeURIComponent(post.id)}`;
  const title = `${headline(post)} · ${paramLine(post)} | Note My Coffee`;
  const description = metaDescription(post);
  const notes = readingNotes(post);
  const steps = brewSteps(post);
  const related = pickRelated(post, all);
  const r = ratioOf(post);

  const params = [
    post.dose != null && ["원두", `${fmtNum(post.dose)}g`],
    post.temp != null && ["물 온도", `${fmtNum(post.temp)}°C`],
    post.timeSec != null && ["추출 시간", fmtTime(post.method, post.timeSec)],
    post.yield != null && [post.method === "drip" ? "물" : "추출량", `${fmtNum(post.yield)}g`],
    r != null && ["비율", `1:${r.toFixed(1)}`],
  ].filter(Boolean);

  const gear = [post.gear && `장비 ${post.gear}`, post.grinder && `그라인더 ${post.grinder}`, post.grindSetting && `분쇄 ${post.grindSetting}`].filter(Boolean);

  const body = `
<nav class="crumbs" aria-label="경로"><a href="/">홈</a> › <a href="/recipes">공개 레시피</a>${roaster ? ` › ${esc(roaster)}` : ""}</nav>
<main>
<article>
  <p class="eyebrow">${esc([roaster, METHOD_KO[post.method]].filter(Boolean).join(" · "))}</p>
  <h1>${esc(headline(post))}</h1>
  <p class="byline">${esc(post.ownerName || "익명")}님의 기록${post.createdAt ? ` · ${esc(fmtDateKo(post.createdAt))}` : ""}</p>
  ${post.photoUrl ? `<figure class="photo"><img src="${esc(post.photoUrl)}" alt="${esc(bean || post.title)} 추출 사진" loading="lazy" decoding="async"></figure>` : ""}
  <dl class="params">${params.map(([k, v]) => `<div class="param"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  ${post.description ? `<h2>작성자 메모</h2><p class="desc">${esc(post.description)}</p>` : ""}
  ${gear.length ? `<p class="gear">${esc(gear.join(" · "))}</p>` : ""}
  ${notes.length ? `<h2>이 레시피 읽는 법</h2><ul class="notes">${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
  <h2>따라 내리기</h2>
  <ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
  <div class="actions">
    <a class="btn btn-solid" href="/post.html?id=${esc(encodeURIComponent(post.id))}">앱에서 이 레시피로 내리기</a>
    <a class="btn" href="/app.html?utm_source=recipe_page">내 레시피 기록하기</a>
  </div>
</article>
${related.length ? `<section><h2>${roaster && related.some((p) => splitRoaster(p).roaster === roaster) ? `${esc(roaster)} 원두와 비슷한 레시피` : "다른 공개 레시피"}</h2><ul class="related">${related.map(relatedItem).join("")}</ul></section>` : ""}
</main>`;

  const recipeLd = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: headline(post),
    description,
    url,
    datePublished: post.createdAt || undefined,
    dateModified: post.updatedAt || undefined,
    author: { "@type": "Person", name: post.ownerName || "Note My Coffee 사용자" },
    recipeCategory: `커피 · ${METHOD_KO[post.method]}`,
    keywords: [bean, roaster, METHOD_KO[post.method], "커피 레시피", "홈카페"].filter(Boolean).join(", "),
    recipeYield: "1잔",
    totalTime: isoDuration(post.timeSec),
    recipeIngredient: [
      post.dose != null && `${bean || "원두"} ${fmtNum(post.dose)}g`,
      post.yield != null && post.method === "drip" && `물 ${fmtNum(post.yield)}g${post.temp != null ? ` (${fmtNum(post.temp)}°C)` : ""}`,
      post.method === "espresso" && post.temp != null && `물 (${fmtNum(post.temp)}°C)`,
    ].filter(Boolean),
    recipeInstructions: steps.map((t) => ({ "@type": "HowToStep", text: t })),
    ...(post.photoUrl ? { image: [post.photoUrl] } : {}),
  };
  const crumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Note My Coffee", item: SITE + "/" },
      { "@type": "ListItem", position: 2, name: "공개 레시피", item: SITE + "/recipes" },
      { "@type": "ListItem", position: 3, name: headline(post), item: url },
    ],
  };
  return shell({ title, description, canonical: url, ogImage: post.photoUrl, ogType: "article", jsonLds: [recipeLd, crumbLd], body });
}

function renderIndexPage(posts) {
  const list = (posts || []).filter(isPublicPost);
  const groups = new Map();
  for (const p of list) {
    const key = splitRoaster(p).roaster || "기타 원두";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  // 레시피가 많은 로스터리부터, '기타 원두'는 맨 뒤.
  const ordered = [...groups.entries()].sort((a, b) =>
    (a[0] === "기타 원두") - (b[0] === "기타 원두") || b[1].length - a[1].length || a[0].localeCompare(b[0], "ko"));
  const roasters = ordered.map(([k]) => k).filter((k) => k !== "기타 원두");
  const title = "원두별 커피 추출 레시피 모음 — 에스프레소·핸드드립 | Note My Coffee";
  const description = `홈카페 사용자들이 실제로 내린 원두별 추출 레시피 ${list.length}개.`
    + (roasters.length ? ` ${roasters.slice(0, 6).join("·")} 등 로스터리 원두의 도징·물 온도·추출 시간·비율을 확인하세요.` : " 도징·물 온도·추출 시간·비율을 확인하세요.");
  const body = `
<nav class="crumbs" aria-label="경로"><a href="/">홈</a> › 공개 레시피</nav>
<main>
  <h1>원두별 추출 레시피 모음</h1>
  <p class="byline">Note My Coffee 사용자들이 직접 내리고 공개한 레시피 ${list.length}개 · 로스터리별로 묶었습니다.</p>
  ${list.length ? ordered.map(([name, items]) => `
  <section class="group">
    <h2>${esc(name)} <span class="byline">${items.length}개</span></h2>
    <ul class="related">${items.map(relatedItem).join("")}</ul>
  </section>`).join("") : `<p class="desc" style="margin-top:20px">아직 공개된 레시피가 없습니다. 앱에서 내 레시피를 기록하고 공개해 보세요.</p>`}
  <div class="actions"><a class="btn btn-solid" href="/app.html?utm_source=recipe_index">내 레시피 기록하기</a><a class="btn" href="/discover.html">앱에서 둘러보기</a></div>
</main>`;
  const listLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "원두별 커피 추출 레시피 모음",
    itemListElement: list.slice(0, 100).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/r/${encodeURIComponent(p.id)}`, name: headline(p) })),
  };
  return shell({ title, description, canonical: SITE + "/recipes", jsonLds: [listLd], body });
}

function renderNotFound() {
  const body = `<main><h1>레시피를 찾을 수 없습니다</h1>
<p class="byline">비공개로 바뀌었거나 삭제된 레시피입니다.</p>
<div class="actions"><a class="btn btn-solid" href="/recipes">공개 레시피 모음 보기</a><a class="btn" href="/app.html">내 레시피 기록하기</a></div></main>`;
  return shell({ title: "레시피를 찾을 수 없습니다 | Note My Coffee", description: "비공개로 바뀌었거나 삭제된 레시피입니다.", noindex: true, body });
}

function renderSitemap(posts) {
  const list = (posts || []).filter(isPublicPost);
  const latest = list.reduce((m, p) => (p.updatedAt > m ? p.updatedAt : m), "");
  const url = (loc, lastmod) => `  <url><loc>${esc(loc)}</loc>${lastmod ? `<lastmod>${esc(lastmod.slice(0, 10))}</lastmod>` : ""}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[url(SITE + "/recipes", latest), ...list.map((p) => url(`${SITE}/r/${encodeURIComponent(p.id)}`, p.updatedAt))].join("\n")}
</urlset>
`;
}

// ── 요청 처리 ────────────────────────────────────────────────────────────────
// db: firebase-admin Firestore. 공개 목록은 발견 피드와 같은 쿼리(복합 색인이 이미 있다).
async function listPublic(db) {
  const snap = await db.collection("posts")
    .where("visibility", "==", "public")
    .where("status", "==", "active")
    .orderBy("createdAt", "desc")
    .limit(LIST_LIMIT)
    .get();
  const out = [];
  snap.forEach((d) => out.push(normalizePost(d.id, d.data())));
  return out.filter(isPublicPost);
}

// 호스팅 CDN이 응답을 잠시 저장하게 한다(s-maxage). 공개를 거두면 길어야 이 시간 뒤에 내려간다.
const CACHE_PAGE = "public, max-age=300, s-maxage=900";
const CACHE_404 = "public, max-age=60, s-maxage=60";

async function handleRequest(db, req, res) {
  const path = String(req.path || "/").replace(/\/+$/, "") || "/";
  res.set("X-Content-Type-Options", "nosniff");
  try {
    if (path === "/sitemap-recipes.xml") {
      const all = await listPublic(db);
      res.set("Cache-Control", "public, max-age=900, s-maxage=3600");
      res.type("application/xml").status(200).send(renderSitemap(all));
      return;
    }
    if (path === "/recipes") {
      const all = await listPublic(db);
      res.set("Cache-Control", CACHE_PAGE);
      res.type("html").status(200).send(renderIndexPage(all));
      return;
    }
    const m = path.match(/^\/r\/([A-Za-z0-9_-]{1,64})$/);
    if (m) {
      const snap = await db.collection("posts").doc(m[1]).get();
      const post = snap.exists ? normalizePost(snap.id, snap.data()) : null;
      if (!isPublicPost(post)) {
        res.set("Cache-Control", CACHE_404);
        res.type("html").status(404).send(renderNotFound());
        return;
      }
      const all = await listPublic(db).catch(() => []);
      res.set("Cache-Control", CACHE_PAGE);
      res.type("html").status(200).send(renderRecipePage(post, all));
      return;
    }
    res.set("Cache-Control", CACHE_404);
    res.type("html").status(404).send(renderNotFound());
  } catch (e) {
    // 잠깐의 장애를 검색엔진이 '없는 페이지'로 기억하지 않게 503으로 돌려준다.
    res.set("Cache-Control", "no-store");
    res.set("Retry-After", "120");
    res.type("text/plain").status(503).send("Temporarily unavailable");
    console.error("[recipePages] 렌더 실패", path, e);
  }
}

module.exports = {
  SITE, esc, normalizePost, isPublicPost, splitRoaster, headline, paramLine, readingNotes, brewSteps,
  pickRelated, renderRecipePage, renderIndexPage, renderNotFound, renderSitemap, listPublic, handleRequest,
};

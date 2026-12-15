// admin.js — 운영 지표 대시보드
//
// 접근 제어에 대해: 관리자 판정(admin-access.js)은 화면을 가리는 용도일 뿐 보안 장치가
// 아니다. 실제 차단은 Firestore 보안 규칙에서 해야 한다. 규칙이 관리자에게 recipes 전체
// 읽기를 허용하지 않으면 이 페이지의 조회는 permission-denied로 실패한다.
// (필요한 규칙은 ADMIN.md 참고)
// 앱의 설정 시트에 뜨는 '관리자 페이지' 링크(admin-entry.js)도 같은 판정을 쓴다.
import { isAdminUser } from './admin-access.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const el = (id) => document.getElementById(id);
const isDemo = new URLSearchParams(location.search).get('demo') === '1';

let allRecipes = [];
let rangeDays = 30;
let userSort = 'count';   // 사용자 목록 정렬: 'count'(기록순) | 'recent'(최근순)
let leads = [];           // 리드마그넷으로 수집된 이메일 (leads 컬렉션)
let visits = new Map();   // dayKey → { sessions, visitors, p_* } (stats_visits 컬렉션)
// 리드·방문은 대시보드를 먼저 띄운 뒤 배경에서 받는다. 도착 전에 '아직 없습니다'를
// 보여주면 잠시 뒤 숫자로 바뀌어 거짓말이 된다 — 그래서 로딩 중임을 구분한다.
let secondaryReady = false;

// 데이터 출처. 'aggregate'는 stats_daily/users를 읽는 가벼운 경로,
// 'scan'은 recipes 전체를 내려받는 예전 경로다(집계가 아직 없거나 권한이 없을 때).
// docs/admin-roadmap.md Phase 1 참고.
let dataMode = 'scan';
let agg = null;   // { daily: Map<dayKey, obj>, users: [], beanNames: Map<id,name>, recent: [] }
let fbRef = null; // 로드된 firebase-config 모듈. '집계 재생성' 버튼이 쓴다.

// 섹션 탭 — 앱(폰) 안에서 열면 카드가 한 줄로 쌓여 끝없이 길어지므로 주제별로 나눈다.
// 기간 필터는 기간이 의미 있는 탭에서만 보인다(커뮤니티·운영은 누적/현재 상태).
const SECTIONS = ['overview', 'users', 'community', 'beans', 'ops'];
const FILTER_SECTIONS = new Set(['overview', 'users', 'beans']);
let currentSection = 'overview';

// 긴 목록(사용자·리드·최근 기록)은 앞부분만 보이고 '전체 보기'로 펼친다.
const LIST_PREVIEW = 10;
const expanded = { users: false, leads: false, recent: false };

// 커뮤니티 관리(신고·게시물)와 아침 알림 구독. 대시보드를 먼저 띄운 뒤 배경에서 받는다.
// status: 'idle' | 'loading' | 'ready' | 'error'
let community = { status: 'idle', error: null, reports: [], posts: new Map(), recent: [], cursor: null, done: true, counts: null };
let showHandledReports = false;
let push = { status: 'idle', error: null, tokens: [] };

/* ────────────────────────── helpers ────────────────────────── */

const svg = (name, attrs = {}) => {
    const node = document.createElementNS(SVG_NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    return node;
};

const nfInt = new Intl.NumberFormat('ko-KR');
const fmt = (n) => nfInt.format(n);
const compact = (n) => (n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : fmt(n));

const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); };

const dayKey = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};
const shortDate = (key) => key.slice(5).replace('-', '.');

// 값(길이)이 이미 크기를 말해주므로 막대 색은 정체성만 담당한다.
const cssVar = (name) => `var(${name})`;

/* ────────────────────────── demo data ────────────────────────── */

// 시드 고정 PRNG — 새로고침해도 같은 화면이 나와야 디자인 검토가 가능하다.
function mulberry32(seed) {
    return function () {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function makeDemoRecipes() {
    const rnd = mulberry32(20260727);
    const beans = [
        'Ethiopia Yirgacheffe', 'Colombia Huila', 'Kenya AA', 'Brazil Cerrado',
        'Guatemala Antigua', 'Costa Rica Tarrazu', 'Panama Geisha',
        'Indonesia Mandheling', 'Ethiopia Sidamo', 'Peru Cajamarca', 'Rwanda Kivu',
    ];
    const notes = ['Floral · Peach', 'Chocolate · Nutty', 'Citrus · Bright', 'Caramel · Round', 'Berry · Juicy'];
    // 사용자마다 '합류일'을 준다. 이게 없으면(매 기록마다 무작위 배정) 모든 사용자의
    // 첫 기록이 초반에 몰려서, 신규 유입 추이가 0으로 깔리고 리텐션 코호트도 한 줄만
    // 생긴다 — 데모 모드로 그 카드들을 검증할 수 없다.
    // joinDay는 '며칠 전'이며 89(가장 오래전)~0(오늘) 범위다.
    const users = Array.from({ length: 52 }, (_, i) => ({
        id: 'demoUser' + String(i).padStart(3, '0'),
        // 지수를 1보다 작게 둬서 최근으로 갈수록 합류가 조금씩 늘어난다(완만한 성장)
        joinDay: Math.floor(89 * Math.pow(rnd(), 1.25)),
    }));
    const out = [];
    const now = Date.now();

    const pushRecipe = (user, day) => {
        const d = new Date(now - day * 864e5);
        d.setHours(6 + Math.floor(rnd() * 15), Math.floor(rnd() * 60), 0, 0);
        const espresso = rnd() < 0.62;
        const rr = rnd();
        const rating = rr < 0.06 ? 1 : rr < 0.16 ? 2 : rr < 0.38 ? 3 : rr < 0.74 ? 4 : 5;
        const bi = Math.min(beans.length - 1, Math.floor(Math.pow(rnd(), 1.7) * beans.length));
        out.push({
            id: 'demo-' + day + '-' + user.id + '-' + out.length,
            userId: user.id,
            date: d.toISOString(),
            mode: espresso ? 'espresso' : 'drip',
            dosing: espresso ? 17 + Math.round(rnd() * 40) / 10 : 14 + Math.round(rnd() * 60) / 10,
            temp: 90 + Math.round(rnd() * 60) / 10,
            time: espresso ? 24 + Math.round(rnd() * 120) / 10 : 150 + Math.round(rnd() * 900) / 10,
            yield: espresso ? 30 + Math.round(rnd() * 150) / 10 : 220 + Math.round(rnd() * 1200) / 10,
            beanName: beans[bi],
            origin: '',
            tasteNotes: notes[Math.floor(rnd() * notes.length)],
            overallRating: rating,
            success: rating >= 4,
            beanStatus: 'opened',
        });
    };

    for (let day = 89; day >= 0; day--) {
        const weekend = [0, 6].includes(new Date(now - day * 864e5).getDay()) ? 1.45 : 1;

        // 1) 오늘 합류한 사람은 반드시 첫 기록을 남긴다 → 첫 기록일 = 합류일
        for (const u of users) {
            if (u.joinDay === day) pushRecipe(u, day);
        }

        // 2) 기존 사용자의 재방문 — 합류 후 시간이 지날수록 확률이 떨어진다(리텐션 감쇠)
        for (const u of users) {
            if (u.joinDay <= day) continue;              // 아직 합류 전
            const weeksSince = (u.joinDay - day) / 7;
            const p = 0.34 * Math.exp(-weeksSince / 5) * weekend;
            if (rnd() < p) pushRecipe(u, day);
        }
    }
    return out;
}

/* ────────────────────────── aggregation ────────────────────────── */

function sliceByRange(recipes, days) {
    if (!days) return recipes.slice();
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (days - 1));
    return recipes.filter((r) => {
        const t = new Date(r.date);
        return !isNaN(t) && t >= from;
    });
}

function aggregate(recipes, days) {
    const valid = recipes.filter((r) => r && r.date && !isNaN(new Date(r.date)));

    // 일별 시계열 — 기록이 0인 날도 자리를 지켜야 추이가 왜곡되지 않는다.
    const span = days || (() => {
        if (!valid.length) return 30;
        const oldest = valid.reduce((a, r) => Math.min(a, new Date(r.date).getTime()), Infinity);
        return Math.min(365, Math.max(7, Math.ceil((Date.now() - oldest) / 864e5) + 1));
    })();

    const byDay = new Map();
    for (let i = span - 1; i >= 0; i--) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        byDay.set(dayKey(d), 0);
    }
    for (const r of valid) {
        const k = dayKey(new Date(r.date));
        if (byDay.has(k)) byDay.set(k, byDay.get(k) + 1);
    }

    const users = new Set(valid.map((r) => r.userId).filter(Boolean));

    // 활성화 → 유지 퍼널 (Firestore 부분 퍼널).
    // 랜딩·CTA·가입 단계는 GA4에만 있어 여기서 못 그린다(docs/funnel.md 참고).
    // Firestore recipes로 그릴 수 있는 건 '기록을 남긴 사용자'가 얼마나 깊이
    // 정착하는가다 — 사용자별 기록 수로 단계를 나눈다. 각 단계는 앞 단계의
    // 부분집합이라 반드시 단조 감소한다(진짜 퍼널). 선택한 기간으로 스코프된다.
    const perUser = new Map();
    for (const r of valid) {
        if (!r.userId) continue;
        perUser.set(r.userId, (perUser.get(r.userId) || 0) + 1);
    }
    const perUserCounts = [...perUser.values()];
    const funnel = [
        { label: '기록 사용자', hint: '1건 이상 저장', min: 1 },
        { label: '재기록', hint: '2건 이상 — 다시 돌아옴', min: 2 },
        { label: '정착', hint: '5건 이상 — 습관화', min: 5 },
        { label: '헤비 유저', hint: '10건 이상', min: 10 },
    ].map((s) => ({ ...s, users: perUserCounts.filter((c) => c >= s.min).length }));

    const todayK = dayKey(new Date());
    const today = valid.filter((r) => dayKey(new Date(r.date)) === todayK).length;

    const rated = valid.filter((r) => Number.isFinite(Number(r.overallRating)));
    const avgRating = rated.length
        ? rated.reduce((a, r) => a + Number(r.overallRating), 0) / rated.length
        : 0;

    const ratingCounts = [1, 2, 3, 4, 5].map(
        (n) => rated.filter((r) => Number(r.overallRating) === n).length
    );

    const espresso = valid.filter((r) => r.mode === 'espresso').length;
    const drip = valid.filter((r) => r.mode && r.mode !== 'espresso').length;

    const successCount = valid.filter((r) => r.success === true).length;
    const successRate = valid.length ? successCount / valid.length : 0;

    const beanMap = new Map();
    for (const r of valid) {
        const name = (r.beanName || '').trim();
        if (!name) continue;
        beanMap.set(name, (beanMap.get(name) || 0) + 1);
    }
    const beans = [...beanMap.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, 10);

    const recent = valid
        .slice()
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 20);

    return {
        total: valid.length,
        series: [...byDay.entries()].map(([key, count]) => ({ key, count })),
        users: users.size,
        funnel,
        today,
        avgRating,
        ratingCounts,
        ratedTotal: rated.length,
        espresso,
        drip,
        successCount,
        successRate,
        beans,
        recent,
    };
}

/* ──────────────── 마케팅 지표: 신규 유입 · 리텐션 · 활동 시간대 ────────────────
 *
 * 이 블록의 계산은 **항상 전체 기록(allRecipes)을 받아야 한다.** 기간으로 자른
 * 데이터로 '첫 기록일'을 구하면, 60일 전에 시작한 사용자가 "최근 30일" 화면에서
 * 신규로 잡힌다 — 유입이 실제보다 부풀려지는 치명적 오독이다.
 *
 * 가입일 필드가 따로 없으므로 **첫 기록일을 가입 시점의 프록시**로 쓴다. 또한
 * Firestore에는 로그인 사용자의 기록만 올라오므로 게스트는 잡히지 않는다.
 */

// 주 시작(월요일 00:00)으로 내림
function weekStart(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // 월=0
    return x;
}

// userId → 첫 기록 시각(ms)
function firstSeenMap(allRecipes) {
    const m = new Map();
    for (const r of allRecipes) {
        if (!r || !r.userId || !r.date) continue;
        const t = new Date(r.date).getTime();
        if (!Number.isFinite(t)) continue;
        const prev = m.get(r.userId);
        if (prev === undefined || t < prev) m.set(r.userId, t);
    }
    return m;
}

// 선택 기간의 일별 **신규** 사용자 수.
// 기존 '사용자 수' 타일은 기간 내 기록을 남긴 계정 수라 신규와 복귀가 섞여 있다.
// 이건 그 기간에 '처음' 기록한 사람만 센다 — 획득(acquisition) 지표.
function newUserSeries(allRecipes, days) {
    const firstSeen = firstSeenMap(allRecipes);
    const times = [...firstSeen.values()];

    const span = days || (() => {
        if (!times.length) return 30;
        const oldest = Math.min(...times);
        return Math.min(365, Math.max(7, Math.ceil((Date.now() - oldest) / 864e5) + 1));
    })();

    const byDay = new Map();
    for (let i = span - 1; i >= 0; i--) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        byDay.set(dayKey(d), 0);
    }
    for (const t of times) {
        const k = dayKey(new Date(t));
        if (byDay.has(k)) byDay.set(k, byDay.get(k) + 1);
    }
    return {
        series: [...byDay.entries()].map(([key, count]) => ({ key, count })),
        total: times.filter((t) => byDay.has(dayKey(new Date(t)))).length,
    };
}

// 주간 리텐션 코호트. 첫 기록 주차로 사람을 묶고, 그 뒤 N주차에 다시 기록했는지 본다.
// 기간 필터와 무관하게 전체 데이터로 계산한다 — 코호트는 원래 시간축 전체가 필요하다.
function retentionCohorts(allRecipes, cohortCount, horizon) {
    const firstSeen = firstSeenMap(allRecipes);

    // userId → 활동한 주차 집합
    const active = new Map();
    for (const r of allRecipes) {
        if (!r || !r.userId || !r.date) continue;
        const d = new Date(r.date);
        if (isNaN(d)) continue;
        const k = dayKey(weekStart(d));
        if (!active.has(r.userId)) active.set(r.userId, new Set());
        active.get(r.userId).add(k);
    }

    // 코호트 주차 → 멤버 (한 번만 훑는다)
    const byCohort = new Map();
    for (const [uid, t] of firstSeen) {
        const k = dayKey(weekStart(new Date(t)));
        if (!byCohort.has(k)) byCohort.set(k, []);
        byCohort.get(k).push(uid);
    }

    const thisWeek = weekStart(new Date());
    const out = [];
    for (let i = cohortCount - 1; i >= 0; i--) {
        const ws = new Date(thisWeek);
        ws.setDate(ws.getDate() - i * 7);
        const key = dayKey(ws);
        const members = byCohort.get(key) || [];

        const cells = [];
        for (let w = 0; w <= horizon; w++) {
            const target = new Date(ws);
            target.setDate(target.getDate() + w * 7);
            if (target > thisWeek) { cells.push(null); continue; } // 아직 오지 않은 주는 0%가 아니라 빈칸
            const tk = dayKey(target);
            const n = members.filter((u) => active.get(u) && active.get(u).has(tk)).length;
            cells.push({ n, pct: members.length ? n / members.length : 0 });
        }
        out.push({ key, label: shortDate(key), size: members.length, cells });
    }
    return out;
}

// 요일(월=0) × 시간(0~23) 기록 수. 언제 푸시·포스팅할지 정하는 데 쓴다.
// 이건 '기간 내 활동 분포'라 스코프된 기록을 받는 게 맞다.
function hourDowMatrix(recipes) {
    const m = Array.from({ length: 7 }, () => new Array(24).fill(0));
    for (const r of recipes) {
        const d = new Date(r.date);
        if (isNaN(d)) continue;
        m[(d.getDay() + 6) % 7][d.getHours()] += 1;
    }
    return m;
}

/* ─────────────── 집계 문서에서 뷰 만들기 (Phase 1 경로) ───────────────
 *
 * 전체 스캔 경로의 aggregate()/newUserSeries()/retentionCohorts()/hourDowMatrix()가
 * 만들어내는 것과 **같은 모양**을 stats_daily·users에서 만든다. 그래야 렌더러를
 * 그대로 쓰고 화면 의미도 안 바뀐다.
 *
 * 기간 스코프가 유지되는 건 일별 문서에 uc(사용자별)·bn(원두별) 맵이 있기 때문이다.
 * 이게 없으면 '기간 내 사용자 수'와 퍼널이 생애 기준으로 밀린다.
 */

// 선택 기간에 해당하는 일별 문서 키 목록(오래된 것부터). days=0이면 전체.
function rangeDayKeys(dailyMap, days) {
    if (!days) return [...dailyMap.keys()].sort();
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        out.push(dayKey(d));
    }
    return out;
}

function buildViewFromAggregates(a, days) {
    const keys = rangeDayKeys(a.daily, days);
    const get = (k) => a.daily.get(k) || {};
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

    const series = keys.map((k) => ({ key: k, count: num(get(k).count) }));
    const total = series.reduce((s, d) => s + d.count, 0);

    let espresso = 0, drip = 0, successCount = 0, ratedTotal = 0;
    const ratingCounts = [0, 0, 0, 0, 0];
    const perUser = new Map();   // 기간 내 사용자별 기록 수 → 사용자 수와 퍼널
    const perBean = new Map();   // 기간 내 원두별 기록 수 → TOP 10
    const hourDow = Array.from({ length: 7 }, () => new Array(24).fill(0));

    for (const k of keys) {
        const d = get(k);
        espresso += num(d.espresso);
        drip += num(d.drip);
        successCount += num(d.successCount);
        ratedTotal += num(d.ratedCount);
        for (let r = 1; r <= 5; r++) ratingCounts[r - 1] += num(d['rating' + r]);

        const dow = (new Date(k + 'T00:00:00').getDay() + 6) % 7;
        for (let h = 0; h < 24; h++) hourDow[dow][h] += num(d['h' + h]);

        for (const [uid, n] of Object.entries(d.uc || {})) {
            perUser.set(uid, (perUser.get(uid) || 0) + num(n));
        }
        for (const [bid, n] of Object.entries(d.bn || {})) {
            perBean.set(bid, (perBean.get(bid) || 0) + num(n));
        }
    }

    const ratingSum = ratingCounts.reduce((s, c, i) => s + c * (i + 1), 0);
    const perUserCounts = [...perUser.values()].filter((n) => n > 0);

    const funnel = [
        { label: '기록 사용자', hint: '1건 이상 저장', min: 1 },
        { label: '재기록', hint: '2건 이상 — 다시 돌아옴', min: 2 },
        { label: '정착', hint: '5건 이상 — 습관화', min: 5 },
        { label: '헤비 유저', hint: '10건 이상', min: 10 },
    ].map((s) => ({ ...s, users: perUserCounts.filter((c) => c >= s.min).length }));

    const beans = [...perBean.entries()]
        .map(([id, count]) => ({ name: a.beanNames.get(id) || '(이름 없음)', count }))
        .sort((x, y) => y.count - x.count || x.name.localeCompare(y.name))
        .slice(0, 10);

    const todayK = dayKey(new Date());

    return {
        total,
        series,
        users: perUserCounts.length,
        today: num(get(todayK).count),
        avgRating: ratedTotal ? ratingSum / ratedTotal : 0,
        ratingCounts,
        ratedTotal,
        espresso,
        drip,
        successCount,
        successRate: total ? successCount / total : 0,
        beans,
        recent: a.recent,
        funnel,
        hourDow,
    };
}

// users 컬렉션의 firstSeenAt으로 신규 유입 시계열. 전체 스캔 경로의
// newUserSeries()와 같은 모양을 돌려준다 — 다만 여기서는 프록시가 아니라 실제 값이다.
function newUserSeriesFromUsers(users, days) {
    const times = users
        .map((u) => new Date(u.firstSeenAt).getTime())
        .filter((t) => Number.isFinite(t));

    const span = days || (() => {
        if (!times.length) return 30;
        return Math.min(365, Math.max(7, Math.ceil((Date.now() - Math.min(...times)) / 864e5) + 1));
    })();

    const byDay = new Map();
    for (let i = span - 1; i >= 0; i--) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        byDay.set(dayKey(d), 0);
    }
    for (const t of times) {
        const k = dayKey(new Date(t));
        if (byDay.has(k)) byDay.set(k, byDay.get(k) + 1);
    }
    return {
        series: [...byDay.entries()].map(([key, count]) => ({ key, count })),
        total: times.filter((t) => byDay.has(dayKey(new Date(t)))).length,
    };
}

// 코호트 — 소속은 users.firstSeenAt으로, 주차별 활동은 stats_daily.uc로 판정한다.
function retentionFromAggregates(a, cohortCount, horizon) {
    const byCohort = new Map();
    for (const u of a.users) {
        const t = new Date(u.firstSeenAt).getTime();
        if (!Number.isFinite(t)) continue;
        const k = dayKey(weekStart(new Date(t)));
        if (!byCohort.has(k)) byCohort.set(k, []);
        byCohort.get(k).push(u.id);
    }

    // uid → 활동한 주차 집합
    const active = new Map();
    for (const [dk, d] of a.daily) {
        const wk = dayKey(weekStart(new Date(dk + 'T00:00:00')));
        for (const [uid, n] of Object.entries(d.uc || {})) {
            if (!Number(n)) continue;
            if (!active.has(uid)) active.set(uid, new Set());
            active.get(uid).add(wk);
        }
    }

    const thisWeek = weekStart(new Date());
    const out = [];
    for (let i = cohortCount - 1; i >= 0; i--) {
        const ws = new Date(thisWeek);
        ws.setDate(ws.getDate() - i * 7);
        const key = dayKey(ws);
        const members = byCohort.get(key) || [];
        const cells = [];
        for (let w = 0; w <= horizon; w++) {
            const target = new Date(ws);
            target.setDate(target.getDate() + w * 7);
            if (target > thisWeek) { cells.push(null); continue; }
            const tk = dayKey(target);
            const n = members.filter((u) => active.get(u) && active.get(u).has(tk)).length;
            cells.push({ n, pct: members.length ? n / members.length : 0 });
        }
        out.push({ key, label: shortDate(key), size: members.length, cells });
    }
    return out;
}

/* ─────────────── Phase 2: 휴면 · 급상승 원두 · 실패율 ───────────────
 *
 * 세 지표 모두 집계 경로와 스캔 폴백 양쪽에서 **같은 모양**을 만들어야 한다.
 * 그래야 규칙 게시 전후로 화면이 달라지지 않는다.
 */

// 마지막 활동 이후 경과일 구간. 리인게이지먼트 대상 규모를 본다.
// 기간 필터와 무관한 '현재 시점 상태'다 — 코호트와 같은 성격.
const DORMANCY_BUCKETS = [
    { label: '활성', hint: '6일 이내', max: 6 },
    { label: '주의', hint: '7–13일', max: 13 },
    { label: '위험', hint: '14–29일', max: 29 },
    { label: '휴면', hint: '30일 이상', max: Infinity },
];

function dormancyFromLastSeen(lastSeenList) {
    const now = Date.now();
    const buckets = DORMANCY_BUCKETS.map((b) => ({ ...b, users: 0 }));
    for (const iso of lastSeenList) {
        const t = new Date(iso).getTime();
        if (!Number.isFinite(t)) continue;
        const days = Math.floor((now - t) / 864e5);
        for (const b of buckets) {
            if (days <= b.max) { b.users += 1; break; }
        }
    }
    return buckets;
}

// 원두별 {기간 내 건수, 직전 동일 기간 건수, 성공 건수}
// days=0(전체)이면 직전 기간이 없으므로 prev는 전부 0이고 급상승 카드는 안내로 대체된다.
function beanStatsFromAggregates(a, days) {
    const cur = new Map(), prev = new Map(), suc = new Map();

    const addTo = (map, obj) => {
        for (const [id, n] of Object.entries(obj || {})) {
            map.set(id, (map.get(id) || 0) + (Number(n) || 0));
        }
    };

    if (!days) {
        for (const d of a.daily.values()) { addTo(cur, d.bn); addTo(suc, d.bs); }
    } else {
        const inRange = (offset) => {
            const keys = [];
            for (let i = days - 1; i >= 0; i--) {
                const d = new Date();
                d.setHours(0, 0, 0, 0);
                d.setDate(d.getDate() - i - offset);
                keys.push(dayKey(d));
            }
            return keys;
        };
        for (const k of inRange(0)) {
            const d = a.daily.get(k); if (!d) continue;
            addTo(cur, d.bn); addTo(suc, d.bs);
        }
        for (const k of inRange(days)) {
            const d = a.daily.get(k); if (!d) continue;
            addTo(prev, d.bn);
        }
    }

    return [...cur.entries()].map(([id, count]) => ({
        name: a.beanNames.get(id) || '(이름 없음)',
        count,
        prev: prev.get(id) || 0,
        success: suc.get(id) || 0,
    }));
}

function beanStatsFromScan(allRecipes, days) {
    const key = (r) => (r.beanName || '').trim();
    const now = new Date(); now.setHours(0, 0, 0, 0);

    const from = (offset) => {
        if (!days) return null;
        const f = new Date(now); f.setDate(f.getDate() - (days - 1) - offset);
        const t = new Date(now); t.setDate(t.getDate() + 1 - offset);
        return [f, t];
    };
    const within = (r, span) => {
        if (!span) return true;
        const d = new Date(r.date);
        return !isNaN(d) && d >= span[0] && d < span[1];
    };

    const curSpan = from(0), prevSpan = from(days);
    const cur = new Map(), prev = new Map(), suc = new Map();

    for (const r of allRecipes) {
        const name = key(r);
        if (!name) continue;
        if (within(r, curSpan)) {
            cur.set(name, (cur.get(name) || 0) + 1);
            if (r.success === true) suc.set(name, (suc.get(name) || 0) + 1);
        }
        if (days && within(r, prevSpan)) prev.set(name, (prev.get(name) || 0) + 1);
    }

    return [...cur.entries()].map(([name, count]) => ({
        name, count, prev: prev.get(name) || 0, success: suc.get(name) || 0,
    }));
}

// 급상승 — 직전 기간 대비 증가분 기준. 신규 진입(prev 0)도 포함한다.
function risingBeans(stats, topN) {
    return stats
        .filter((b) => b.count > b.prev)
        .map((b) => ({
            ...b,
            delta: b.count - b.prev,
            // prev가 0이면 증가율이 무한대라 숫자 대신 '신규'로 표시한다
            pct: b.prev ? (b.count - b.prev) / b.prev : null,
        }))
        .sort((x, y) => y.delta - x.delta || y.count - x.count || x.name.localeCompare(y.name))
        .slice(0, topN);
}

// 실패율 — 표본이 적으면 요동친다. 최소 표본 미만은 제외한다.
// 이걸 안 하면 1건 기록해 1건 실패한 원두가 100%로 1위에 올라 목록이 쓸모없어진다.
const FAILURE_MIN_SAMPLE = 5;

function failingBeans(stats, topN) {
    return stats
        .filter((b) => b.count >= FAILURE_MIN_SAMPLE)
        .map((b) => ({ ...b, failed: b.count - b.success, rate: (b.count - b.success) / b.count }))
        .filter((b) => b.failed > 0)
        .sort((x, y) => y.rate - x.rate || y.count - x.count || x.name.localeCompare(y.name))
        .slice(0, topN);
}

/* ────────────────────────── chart: trend ────────────────────────── */

function renderTrend(wrap, series, ariaLabel) {
    clear(wrap);
    const W = Math.max(320, wrap.clientWidth || 640);
    const H = 250;
    const pad = { t: 16, r: 18, b: 30, l: 44 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const max = Math.max(1, ...series.map((d) => d.count));
    const niceMax = max <= 5 ? 5 : Math.ceil(max / 5) * 5;
    const x = (i) => pad.l + (series.length <= 1 ? pw / 2 : (i / (series.length - 1)) * pw);
    const y = (v) => pad.t + ph - (v / niceMax) * ph;

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' });
    s.setAttribute('aria-label', ariaLabel || '일별 기록 추이');

    // 하한선 위 격자 — 실선 헤어라인, 뒤로 물러나게
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
        const v = (niceMax / ticks) * i;
        const gy = y(v);
        const line = svg('line', { x1: pad.l, x2: W - pad.r, y1: gy, y2: gy, 'stroke-width': 1 });
        line.style.stroke = i === 0 ? cssVar('--axis') : cssVar('--grid');
        s.appendChild(line);

        const t = svg('text', { x: pad.l - 10, y: gy + 4, 'text-anchor': 'end', 'font-size': 11 });
        t.style.fill = cssVar('--muted');
        t.style.fontVariantNumeric = 'tabular-nums';
        t.textContent = fmt(Math.round(v));
        s.appendChild(t);
    }

    // 면적: 시리즈 색 10% 워시
    const areaPts = series.map((d, i) => `${x(i)},${y(d.count)}`).join(' ');
    const area = svg('polygon', {
        points: `${pad.l},${pad.t + ph} ${areaPts} ${x(series.length - 1)},${pad.t + ph}`,
    });
    area.style.fill = cssVar('--series-1');
    area.style.opacity = '0.1';
    s.appendChild(area);

    // 선: 2px, 둥근 조인
    const line = svg('polyline', {
        points: areaPts, fill: 'none', 'stroke-width': 2,
        'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    });
    line.style.stroke = cssVar('--series-1');
    s.appendChild(line);

    // 끝점 마커 — 표면색 2px 링
    const last = series.length - 1;
    if (last >= 0) {
        const ring = svg('circle', { cx: x(last), cy: y(series[last].count), r: 6.5 });
        ring.style.fill = cssVar('--surface');
        s.appendChild(ring);
        const dot = svg('circle', { cx: x(last), cy: y(series[last].count), r: 4.5 });
        dot.style.fill = cssVar('--series-1');
        s.appendChild(dot);

        // 직접 라벨은 선별적으로 — 끝점 하나만
        const lbl = svg('text', {
            x: x(last), y: y(series[last].count) - 13,
            'text-anchor': 'end', 'font-size': 12, 'font-weight': 600,
        });
        lbl.style.fill = cssVar('--ink');
        lbl.textContent = fmt(series[last].count);
        s.appendChild(lbl);
    }

    // x축 라벨 — 처음/중간/끝만
    const marks = series.length > 1 ? [0, Math.floor(last / 2), last] : [0];
    for (const i of new Set(marks)) {
        const t = svg('text', {
            x: x(i), y: H - 8, 'font-size': 11,
            'text-anchor': i === 0 ? 'start' : i === last ? 'end' : 'middle',
        });
        t.style.fill = cssVar('--muted');
        t.textContent = shortDate(series[i].key);
        s.appendChild(t);
    }

    // 크로스헤어 — 독자는 2px 선이 아니라 날짜를 겨냥한다
    const cross = svg('line', {
        y1: pad.t, y2: pad.t + ph, 'stroke-width': 1, opacity: 0,
    });
    cross.style.stroke = cssVar('--axis');
    s.appendChild(cross);
    const hover = svg('circle', { r: 4.5, opacity: 0 });
    hover.style.fill = cssVar('--series-1');
    s.appendChild(hover);

    const hit = svg('rect', {
        x: pad.l, y: pad.t, width: pw, height: ph, fill: 'transparent',
    });
    hit.style.cursor = 'crosshair';
    s.appendChild(hit);

    wrap.appendChild(s);

    const tip = document.createElement('div');
    tip.className = 'tip';
    wrap.appendChild(tip);

    const show = (i, clientX) => {
        const d = series[i];
        cross.setAttribute('x1', x(i));
        cross.setAttribute('x2', x(i));
        cross.setAttribute('opacity', 1);
        hover.setAttribute('cx', x(i));
        hover.setAttribute('cy', y(d.count));
        hover.setAttribute('opacity', 1);

        clear(tip);
        const head = document.createElement('div');
        head.className = 'tip-head';
        head.textContent = shortDate(d.key);
        tip.appendChild(head);

        const row = document.createElement('div');
        row.className = 'tip-row';
        const key = document.createElement('span');
        key.className = 'tip-key';
        key.style.background = cssVar('--series-1');
        const val = document.createElement('span');
        val.className = 'tip-val';
        val.textContent = fmt(d.count);
        const name = document.createElement('span');
        name.className = 'tip-name';
        name.textContent = '건';
        row.append(key, val, name);
        tip.appendChild(row);

        tip.classList.add('on');
        const wrapBox = wrap.getBoundingClientRect();
        const px = clientX != null ? clientX - wrapBox.left : x(i) * (wrapBox.width / W);
        tip.style.left = Math.min(Math.max(8, px + 14), wrapBox.width - tip.offsetWidth - 8) + 'px';
        tip.style.top = Math.max(4, y(d.count) * (wrapBox.height / H) - 12) + 'px';
    };

    const hide = () => {
        cross.setAttribute('opacity', 0);
        hover.setAttribute('opacity', 0);
        tip.classList.remove('on');
    };

    const nearest = (clientX) => {
        const box = s.getBoundingClientRect();
        const rel = ((clientX - box.left) / box.width) * W;
        const ratio = (rel - pad.l) / pw;
        return Math.max(0, Math.min(series.length - 1, Math.round(ratio * (series.length - 1))));
    };

    hit.addEventListener('pointermove', (e) => show(nearest(e.clientX), e.clientX));
    hit.addEventListener('pointerleave', hide);

    // 키보드로도 같은 정보에 닿을 수 있어야 한다
    s.setAttribute('tabindex', '0');
    let focusIdx = last;
    s.addEventListener('focus', () => show(focusIdx));
    s.addEventListener('blur', hide);
    s.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        focusIdx = Math.max(0, Math.min(series.length - 1, focusIdx + (e.key === 'ArrowRight' ? 1 : -1)));
        show(focusIdx);
    });
}

/* ────────────────────────── chart: sparkline ────────────────────────── */

function renderSpark(wrap, series) {
    clear(wrap);
    const pts = series.slice(-12);
    if (pts.length < 2) return;
    const W = 168, H = 46, pad = 5;
    const max = Math.max(1, ...pts.map((d) => d.count));
    const x = (i) => pad + (i / (pts.length - 1)) * (W - pad * 2);
    const y = (v) => H - pad - (v / max) * (H - pad * 2);

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' });
    const line = svg('polyline', {
        points: pts.map((d, i) => `${x(i)},${y(d.count)}`).join(' '),
        fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    });
    line.style.stroke = cssVar('--muted');
    line.style.opacity = '0.5';
    s.appendChild(line);

    // 마지막 구간만 강조색
    const tailPts = pts.slice(-2).map((d, i) => `${x(pts.length - 2 + i)},${y(d.count)}`).join(' ');
    const tail = svg('polyline', {
        points: tailPts, fill: 'none', 'stroke-width': 2, 'stroke-linecap': 'round',
    });
    tail.style.stroke = cssVar('--series-1');
    s.appendChild(tail);

    const ring = svg('circle', { cx: x(pts.length - 1), cy: y(pts[pts.length - 1].count), r: 5 });
    ring.style.fill = cssVar('--surface');
    s.appendChild(ring);
    const dot = svg('circle', { cx: x(pts.length - 1), cy: y(pts[pts.length - 1].count), r: 3.5 });
    dot.style.fill = cssVar('--series-1');
    s.appendChild(dot);

    wrap.appendChild(s);
}

/* ────────────────────────── chart: mode split ────────────────────────── */

function renderModeSplit(wrap, legendBox, espresso, drip) {
    clear(wrap);
    clear(legendBox);

    const total = espresso + drip;
    const items = [
        { name: '에스프레소', value: espresso, color: '--series-1' },
        { name: '핸드드립', value: drip, color: '--series-2' },
    ];

    // 시리즈가 둘 이상이면 범례는 항상 있다
    for (const it of items) {
        const wrapEl = document.createElement('span');
        wrapEl.className = 'legend-item';
        const key = document.createElement('span');
        key.className = 'legend-key';
        key.style.background = cssVar(it.color);
        const label = document.createElement('span');
        label.textContent = `${it.name} ${total ? Math.round((it.value / total) * 100) : 0}%`;
        wrapEl.append(key, label);
        legendBox.appendChild(wrapEl);
    }

    if (!total) {
        const p = document.createElement('p');
        p.className = 'card-sub';
        p.textContent = '이 기간에는 기록이 없습니다.';
        wrap.appendChild(p);
        return;
    }

    const W = Math.max(280, wrap.clientWidth || 420);
    const BAR = 24;            // 막대는 24px를 넘지 않는다
    const H = BAR + 34;
    const GAP = 2;             // 세그먼트를 가르는 건 표면색 2px 틈
    const R = 4;

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' });
    s.setAttribute('aria-label', '추출 모드 분포');

    const usable = W - GAP;
    let cursor = 0;
    const tip = document.createElement('div');
    tip.className = 'tip';

    items.forEach((it, idx) => {
        const w = (it.value / total) * usable;
        if (w <= 0) return;
        const isFirst = idx === 0;
        const x0 = cursor + (isFirst ? 0 : GAP);
        // 바깥쪽 끝만 둥글게, 맞닿는 쪽은 각지게
        const path = isFirst
            ? `M${x0 + R},0 H${x0 + w} V${BAR} H${x0 + R} A${R},${R} 0 0 1 ${x0},${BAR - R} V${R} A${R},${R} 0 0 1 ${x0 + R},0 Z`
            : `M${x0},0 H${x0 + w - R} A${R},${R} 0 0 1 ${x0 + w},${R} V${BAR - R} A${R},${R} 0 0 1 ${x0 + w - R},${BAR} H${x0} Z`;
        const seg = svg('path', { d: path });
        seg.style.fill = cssVar(it.color);
        seg.style.cursor = 'pointer';
        s.appendChild(seg);

        // 라벨은 여유를 두고 들어갈 때만 안에 — 잘릴 바엔 넣지 않는다
        const text = `${fmt(it.value)}건`;
        if (w > text.length * 8 + 20) {
            const t = svg('text', {
                x: x0 + w / 2, y: BAR / 2 + 4, 'text-anchor': 'middle',
                'font-size': 12, 'font-weight': 600,
            });
            t.style.fill = '#FFFFFF';   // 채워진 면 위 라벨은 명도로 대비를 맞춘다
            t.textContent = text;
            s.appendChild(t);
        }

        const cap = svg('text', { x: x0 + w / 2, y: BAR + 22, 'text-anchor': 'middle', 'font-size': 11.5 });
        cap.style.fill = cssVar('--muted');
        cap.textContent = `${Math.round((it.value / total) * 100)}%`;
        s.appendChild(cap);

        seg.addEventListener('pointerenter', () => {
            clear(tip);
            const head = document.createElement('div');
            head.className = 'tip-head';
            head.textContent = it.name;
            const row = document.createElement('div');
            row.className = 'tip-row';
            const key = document.createElement('span');
            key.className = 'tip-key';
            key.style.background = cssVar(it.color);
            const val = document.createElement('span');
            val.className = 'tip-val';
            val.textContent = fmt(it.value) + '건';
            row.append(key, val);
            tip.append(head, row);
            tip.classList.add('on');
            tip.style.left = Math.min(x0 + w / 2, W - 130) + 'px';
            tip.style.top = '-6px';
        });
        seg.addEventListener('pointerleave', () => tip.classList.remove('on'));

        cursor = x0 + w;
    });

    wrap.appendChild(s);
    wrap.appendChild(tip);
}

/* ────────────────────────── chart: rating distribution ────────────────────────── */

function renderRatings(wrap, counts) {
    clear(wrap);
    const W = Math.max(280, wrap.clientWidth || 420);
    const H = 230;
    const pad = { t: 22, r: 8, b: 34, l: 34 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const max = Math.max(1, ...counts);
    const band = pw / counts.length;
    const BAR = Math.min(24, band - 14);   // 슬롯을 다 채우지 않는다 — 남는 건 공기
    const R = 4;

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' });
    s.setAttribute('aria-label', '평점 분포');

    // 기준선
    const base = svg('line', { x1: pad.l, x2: W - pad.r, y1: pad.t + ph, y2: pad.t + ph, 'stroke-width': 1 });
    base.style.stroke = cssVar('--axis');
    s.appendChild(base);

    const tip = document.createElement('div');
    tip.className = 'tip';

    counts.forEach((c, i) => {
        const h = (c / max) * ph;
        const cx = pad.l + band * i + band / 2;
        const x0 = cx - BAR / 2;
        const y0 = pad.t + ph - h;

        if (h > 0) {
            // 데이터 끝은 4px 둥글게, 기준선 쪽은 각지게
            const rr = Math.min(R, h);
            const path = `M${x0},${pad.t + ph} V${y0 + rr} A${rr},${rr} 0 0 1 ${x0 + rr},${y0} H${x0 + BAR - rr} A${rr},${rr} 0 0 1 ${x0 + BAR},${y0 + rr} V${pad.t + ph} Z`;
            const bar = svg('path', { d: path });
            bar.style.fill = cssVar(`--ord-${i + 1}`);
            s.appendChild(bar);
        }

        // 값은 캡 위에
        const v = svg('text', { x: cx, y: Math.max(pad.t - 6, y0 - 8), 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600 });
        v.style.fill = cssVar('--ink');
        v.textContent = fmt(c);
        s.appendChild(v);

        const lb = svg('text', { x: cx, y: H - 12, 'text-anchor': 'middle', 'font-size': 12 });
        lb.style.fill = cssVar('--muted');
        lb.textContent = '★'.repeat(i + 1);
        s.appendChild(lb);

        // 히트 영역은 마크보다 넉넉하게
        const hit = svg('rect', { x: pad.l + band * i, y: pad.t, width: band, height: ph, fill: 'transparent' });
        hit.style.cursor = 'pointer';
        hit.addEventListener('pointerenter', () => {
            clear(tip);
            const head = document.createElement('div');
            head.className = 'tip-head';
            head.textContent = `${i + 1}점`;
            const row = document.createElement('div');
            row.className = 'tip-row';
            const key = document.createElement('span');
            key.className = 'tip-key';
            key.style.background = cssVar(`--ord-${i + 1}`);
            const val = document.createElement('span');
            val.className = 'tip-val';
            val.textContent = fmt(c) + '건';
            row.append(key, val);
            tip.append(head, row);
            tip.classList.add('on');
            tip.style.left = Math.min(cx, W - 130) + 'px';
            tip.style.top = '0px';
        });
        hit.addEventListener('pointerleave', () => tip.classList.remove('on'));
        s.appendChild(hit);
    });

    wrap.appendChild(s);
    wrap.appendChild(tip);
}

/* ────────────────────────── chart: top beans ────────────────────────── */

function renderBeans(wrap, beans) {
    clear(wrap);
    if (!beans.length) {
        const p = document.createElement('p');
        p.className = 'card-sub';
        p.textContent = '원두 이름이 입력된 기록이 아직 없습니다.';
        wrap.appendChild(p);
        return;
    }

    const W = Math.max(320, wrap.clientWidth || 640);
    const labelW = Math.min(210, Math.max(120, W * 0.3));
    const valueW = 52;
    const BAR = 18;
    const ROW = 32;
    const H = beans.length * ROW + 10;
    const pw = W - labelW - valueW - 12;
    const max = Math.max(1, ...beans.map((b) => b.count));
    const R = 4;

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' });
    s.setAttribute('aria-label', '많이 기록된 원두');

    const tip = document.createElement('div');
    tip.className = 'tip';

    beans.forEach((b, i) => {
        const cy = i * ROW + ROW / 2;
        const w = Math.max(2, (b.count / max) * pw);
        const y0 = cy - BAR / 2;

        const name = svg('text', { x: labelW - 12, y: cy + 4, 'text-anchor': 'end', 'font-size': 12.5 });
        name.style.fill = cssVar('--ink-2');
        // 사용자 입력이므로 textContent로만 넣는다
        name.textContent = b.name.length > 22 ? b.name.slice(0, 21) + '…' : b.name;
        const title = svg('title');
        title.textContent = b.name;
        name.appendChild(title);
        s.appendChild(name);

        // 명목형이라 전부 같은 색 — 길이가 이미 크기를 말한다
        const rr = Math.min(R, w);
        const path = `M${labelW},${y0} H${labelW + w - rr} A${rr},${rr} 0 0 1 ${labelW + w},${y0 + rr} V${y0 + BAR - rr} A${rr},${rr} 0 0 1 ${labelW + w - rr},${y0 + BAR} H${labelW} Z`;
        const bar = svg('path', { d: path });
        bar.style.fill = cssVar('--series-1');
        s.appendChild(bar);

        // 값은 막대 끝 바깥에 — 안에 넣으면 짧은 막대에서 잘린다
        const v = svg('text', { x: labelW + w + 10, y: cy + 4, 'font-size': 12, 'font-weight': 600 });
        v.style.fill = cssVar('--ink');
        v.style.fontVariantNumeric = 'tabular-nums';
        v.textContent = fmt(b.count);
        s.appendChild(v);

        const hit = svg('rect', { x: labelW, y: cy - ROW / 2, width: pw + valueW, height: ROW, fill: 'transparent' });
        hit.style.cursor = 'pointer';
        hit.addEventListener('pointerenter', () => {
            clear(tip);
            const head = document.createElement('div');
            head.className = 'tip-head';
            head.textContent = b.name;
            const row = document.createElement('div');
            row.className = 'tip-row';
            const key = document.createElement('span');
            key.className = 'tip-key';
            key.style.background = cssVar('--series-1');
            const val = document.createElement('span');
            val.className = 'tip-val';
            val.textContent = fmt(b.count) + '건';
            row.append(key, val);
            tip.append(head, row);
            tip.classList.add('on');
            tip.style.left = Math.min(labelW + 10, W - 160) + 'px';
            tip.style.top = Math.max(0, cy - 44) + 'px';
        });
        hit.addEventListener('pointerleave', () => tip.classList.remove('on'));
        s.appendChild(hit);
    });

    wrap.appendChild(s);
    wrap.appendChild(tip);
}

/* ──────────────────── chart: 활성화·유지 퍼널 ──────────────────── */

function renderFunnel(wrap, funnel) {
    clear(wrap);
    const top = funnel[0] ? funnel[0].users : 0;
    if (!top) {
        const p = document.createElement('p');
        p.className = 'card-sub';
        p.textContent = '기록을 남긴 사용자가 아직 없습니다.';
        wrap.appendChild(p);
        return;
    }

    const W = Math.max(320, wrap.clientWidth || 640);
    const labelW = Math.min(150, Math.max(96, W * 0.24));
    const valueW = 96;
    const BAR = 26;
    const ROW = 52;
    const H = funnel.length * ROW + 8;
    const pw = W - labelW - valueW - 12;
    const R = 5;

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' });
    s.setAttribute('aria-label', '활성화·유지 퍼널 — 사용자별 기록 깊이');

    const tip = document.createElement('div');
    tip.className = 'tip';

    funnel.forEach((stage, i) => {
        const cy = i * ROW + ROW / 2;
        // 막대 길이는 최상단(기록 사용자) 대비 비율 — 100%에서 좁아지는 퍼널
        const share = stage.users / top;
        const w = Math.max(2, share * pw);
        const y0 = cy - BAR / 2;
        const pctTop = Math.round(share * 100);
        // 직전 단계 대비 전환율 — 어디서 사람이 빠지는지
        const prev = i > 0 ? funnel[i - 1].users : stage.users;
        const stepPct = prev ? Math.round((stage.users / prev) * 100) : 100;

        const name = svg('text', { x: labelW - 12, y: cy - 1, 'text-anchor': 'end', 'font-size': 12.5 });
        name.style.fill = cssVar('--ink-2');
        name.textContent = stage.label;
        s.appendChild(name);

        const sub = svg('text', { x: labelW - 12, y: cy + 14, 'text-anchor': 'end', 'font-size': 10.5 });
        sub.style.fill = cssVar('--muted');
        sub.textContent = stage.hint;
        s.appendChild(sub);

        const rr = Math.min(R, w);
        const path = `M${labelW},${y0} H${labelW + w - rr} A${rr},${rr} 0 0 1 ${labelW + w},${y0 + rr} V${y0 + BAR - rr} A${rr},${rr} 0 0 1 ${labelW + w - rr},${y0 + BAR} H${labelW} Z`;
        const bar = svg('path', { d: path });
        bar.style.fill = cssVar('--series-1');
        // 단계가 깊어질수록 옅게 — 좁아지는 퍼널의 시각적 신호
        bar.style.opacity = (1 - i * 0.16).toFixed(2);
        s.appendChild(bar);

        // 값: 사용자 수 + 최상단 대비 %
        const v = svg('text', { x: labelW + w + 10, y: cy - 1, 'font-size': 12.5, 'font-weight': 600 });
        v.style.fill = cssVar('--ink');
        v.style.fontVariantNumeric = 'tabular-nums';
        v.textContent = `${fmt(stage.users)}명 · ${pctTop}%`;
        s.appendChild(v);

        // 직전 단계 대비 전환(첫 단계 제외) — 이탈 지점 판독
        if (i > 0) {
            const step = svg('text', { x: labelW + w + 10, y: cy + 14, 'font-size': 10.5 });
            step.style.fill = cssVar('--muted');
            step.style.fontVariantNumeric = 'tabular-nums';
            step.textContent = `직전 대비 ${stepPct}%`;
            s.appendChild(step);
        }

        const hit = svg('rect', { x: 0, y: cy - ROW / 2, width: W, height: ROW, fill: 'transparent' });
        hit.style.cursor = 'pointer';
        hit.addEventListener('pointerenter', () => {
            clear(tip);
            const head = document.createElement('div');
            head.className = 'tip-head';
            head.textContent = stage.label;
            const row = document.createElement('div');
            row.className = 'tip-row';
            const key = document.createElement('span');
            key.className = 'tip-key';
            key.style.background = cssVar('--series-1');
            const val = document.createElement('span');
            val.className = 'tip-val';
            val.textContent = `${fmt(stage.users)}명 (전체의 ${pctTop}%${i > 0 ? `, 직전 대비 ${stepPct}%` : ''})`;
            row.append(key, val);
            tip.append(head, row);
            tip.classList.add('on');
            tip.style.left = Math.min(labelW + 10, W - 200) + 'px';
            tip.style.top = Math.max(0, cy - 46) + 'px';
        });
        hit.addEventListener('pointerleave', () => tip.classList.remove('on'));
        s.appendChild(hit);
    });

    wrap.appendChild(s);
    wrap.appendChild(tip);
}

/* ──────────────────── chart: 주간 리텐션 코호트 ──────────────────── */

function renderRetention(wrap, cohorts, horizon) {
    clear(wrap);
    const withMembers = cohorts.filter((c) => c.size > 0);
    if (!withMembers.length) {
        const p = document.createElement('p');
        p.className = 'card-sub';
        p.textContent = '아직 코호트를 만들 만큼 데이터가 쌓이지 않았습니다.';
        wrap.appendChild(p);
        return;
    }

    const scroll = document.createElement('div');
    scroll.className = 'scroll-x';
    const t = document.createElement('table');
    t.className = 'cohort';

    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['시작 주', '유입'].concat(
        Array.from({ length: horizon + 1 }, (_, i) => `W${i}`)
    ).forEach((label) => {
        const th = document.createElement('th');
        th.textContent = label;
        hr.appendChild(th);
    });
    thead.appendChild(hr);
    t.appendChild(thead);

    const tbody = document.createElement('tbody');
    withMembers.forEach((c) => {
        const tr = document.createElement('tr');

        const tdWeek = document.createElement('td');
        tdWeek.textContent = c.label;
        tr.appendChild(tdWeek);

        const tdSize = document.createElement('td');
        tdSize.className = 'num';
        tdSize.textContent = fmt(c.size) + '명';
        tr.appendChild(tdSize);

        c.cells.forEach((cell) => {
            const td = document.createElement('td');
            td.className = 'num cohort-cell';
            if (!cell) {                      // 아직 오지 않은 주 — 0%가 아니라 빈칸
                td.textContent = '';
                td.classList.add('cohort-future');
            } else {
                const pct = Math.round(cell.pct * 100);
                td.textContent = pct + '%';
                // 순차 램프: 잔존율이 높을수록 진하게. 값이 이미 크기를 말하므로 채도만 쓴다.
                td.style.background = `color-mix(in srgb, var(--series-1) ${Math.round(cell.pct * 62)}%, transparent)`;
                td.title = `${fmt(cell.n)}명 / ${fmt(c.size)}명`;
            }
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    t.appendChild(tbody);
    scroll.appendChild(t);
    wrap.appendChild(scroll);
}

/* ─────────── chart: 범용 수평 막대 (Phase 2 카드 3장 공용) ───────────
 * renderBeans의 규약(labelW · BAR · ROW · tip)을 그대로 따르되, 라벨 아래 보조
 * 설명과 막대별 색을 받을 수 있게 일반화했다. 카드마다 차트 함수를 새로 만들면
 * 규약이 조금씩 어긋나므로 하나로 묶는다.
 *
 * items: { label, sub, value, valueText, color, tip }
 */
function renderHBars(wrap, items, opts) {
    const o = opts || {};
    clear(wrap);
    if (!items.length) {
        const p = document.createElement('p');
        p.className = 'card-sub';
        p.textContent = o.emptyText || '표시할 데이터가 없습니다.';
        wrap.appendChild(p);
        return;
    }

    const W = Math.max(320, wrap.clientWidth || 640);
    const labelW = Math.min(200, Math.max(112, W * 0.28));
    const valueW = o.valueW || 96;
    const BAR = 18, ROW = o.sub ? 42 : 32, R = 4;
    const H = items.length * ROW + 10;
    const pw = W - labelW - valueW - 12;
    const max = Math.max(1, ...items.map((d) => d.value));

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' });
    s.setAttribute('aria-label', o.ariaLabel || '');

    const tip = document.createElement('div');
    tip.className = 'tip';

    items.forEach((d, i) => {
        const cy = i * ROW + ROW / 2;
        const w = Math.max(2, (d.value / max) * pw);
        const y0 = cy - BAR / 2;
        const color = d.color || cssVar('--series-1');

        const name = svg('text', {
            x: labelW - 12, y: d.sub ? cy - 1 : cy + 4,
            'text-anchor': 'end', 'font-size': 12.5,
        });
        name.style.fill = cssVar('--ink-2');
        name.textContent = d.label.length > 22 ? d.label.slice(0, 21) + '…' : d.label;
        const title = svg('title');
        title.textContent = d.label;
        name.appendChild(title);
        s.appendChild(name);

        if (d.sub) {
            const sub = svg('text', { x: labelW - 12, y: cy + 13, 'text-anchor': 'end', 'font-size': 10.5 });
            sub.style.fill = cssVar('--muted');
            sub.textContent = d.sub;
            s.appendChild(sub);
        }

        const rr = Math.min(R, w);
        const path = `M${labelW},${y0} H${labelW + w - rr} A${rr},${rr} 0 0 1 ${labelW + w},${y0 + rr} V${y0 + BAR - rr} A${rr},${rr} 0 0 1 ${labelW + w - rr},${y0 + BAR} H${labelW} Z`;
        const bar = svg('path', { d: path });
        bar.style.fill = color;
        s.appendChild(bar);

        const v = svg('text', { x: labelW + w + 10, y: cy + 4, 'font-size': 12, 'font-weight': 600 });
        v.style.fill = cssVar('--ink');
        v.style.fontVariantNumeric = 'tabular-nums';
        v.textContent = d.valueText;
        s.appendChild(v);

        const hit = svg('rect', { x: 0, y: cy - ROW / 2, width: W, height: ROW, fill: 'transparent' });
        hit.style.cursor = 'pointer';
        hit.addEventListener('pointerenter', () => {
            clear(tip);
            const head = document.createElement('div');
            head.className = 'tip-head';
            head.textContent = d.label;
            const row = document.createElement('div');
            row.className = 'tip-row';
            const k = document.createElement('span');
            k.className = 'tip-key';
            k.style.background = color;
            const val = document.createElement('span');
            val.className = 'tip-val';
            val.textContent = d.tip || d.valueText;
            row.append(k, val);
            tip.append(head, row);
            tip.classList.add('on');
            tip.style.left = Math.min(labelW + 10, W - 190) + 'px';
            tip.style.top = Math.max(0, cy - 44) + 'px';
        });
        hit.addEventListener('pointerleave', () => tip.classList.remove('on'));
        s.appendChild(hit);
    });

    wrap.appendChild(s);
    wrap.appendChild(tip);
}

/* ──────────────── chart: 요일 × 시간대 활동 히트맵 ──────────────── */

const DOW_KO = ['월', '화', '수', '목', '금', '토', '일'];

function renderHeatmap(wrap, matrix) {
    clear(wrap);
    const max = Math.max(0, ...matrix.flat());
    if (!max) {
        const p = document.createElement('p');
        p.className = 'card-sub';
        p.textContent = '표시할 기록이 없습니다.';
        wrap.appendChild(p);
        return;
    }

    const CELL = 22, GAP = 2, LABEL_W = 26, TOP_H = 16;
    const W = LABEL_W + 24 * (CELL + GAP);
    const H = TOP_H + 7 * (CELL + GAP) + 4;

    const scroll = document.createElement('div');
    scroll.className = 'scroll-x';
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' });
    s.setAttribute('aria-label', '요일과 시간대별 기록 분포');

    // 시간 눈금 — 3시간 간격만 적어 라벨이 뭉개지지 않게
    for (let h = 0; h < 24; h += 3) {
        const tx = svg('text', {
            x: LABEL_W + h * (CELL + GAP) + CELL / 2, y: TOP_H - 5,
            'text-anchor': 'middle', 'font-size': 9.5,
        });
        tx.style.fill = cssVar('--muted');
        tx.style.fontVariantNumeric = 'tabular-nums';
        tx.textContent = h;
        s.appendChild(tx);
    }

    const tip = document.createElement('div');
    tip.className = 'tip';

    matrix.forEach((row, dow) => {
        const ty = svg('text', {
            x: LABEL_W - 8, y: TOP_H + dow * (CELL + GAP) + CELL / 2 + 3.5,
            'text-anchor': 'end', 'font-size': 10.5,
        });
        ty.style.fill = cssVar('--ink-2');
        ty.textContent = DOW_KO[dow];
        s.appendChild(ty);

        row.forEach((n, h) => {
            const x = LABEL_W + h * (CELL + GAP);
            const y = TOP_H + dow * (CELL + GAP);
            const rect = svg('rect', { x, y, width: CELL, height: CELL, rx: 3 });
            // 0은 격자만 남겨 '데이터 없음'과 '적음'을 구분한다
            rect.style.fill = n === 0
                ? cssVar('--grid')
                : `color-mix(in srgb, var(--series-1) ${Math.round((n / max) * 88) + 12}%, transparent)`;
            rect.style.cursor = 'pointer';
            rect.addEventListener('pointerenter', () => {
                clear(tip);
                const head = document.createElement('div');
                head.className = 'tip-head';
                head.textContent = `${DOW_KO[dow]} ${String(h).padStart(2, '0')}시`;
                const r2 = document.createElement('div');
                r2.className = 'tip-row';
                const k = document.createElement('span');
                k.className = 'tip-key';
                k.style.background = cssVar('--series-1');
                const v = document.createElement('span');
                v.className = 'tip-val';
                v.textContent = fmt(n) + '건';
                r2.append(k, v);
                tip.append(head, r2);
                tip.classList.add('on');
                tip.style.left = Math.min(x, W - 150) + 'px';
                tip.style.top = Math.max(0, y - 44) + 'px';
            });
            rect.addEventListener('pointerleave', () => tip.classList.remove('on'));
            s.appendChild(rect);
        });
    });

    scroll.appendChild(s);
    wrap.appendChild(scroll);
    wrap.appendChild(tip);
}

/* ────────────────────────── table views ────────────────────────── */

function buildTable(cols, rows) {
    const scroll = document.createElement('div');
    scroll.className = 'scroll-x';
    const t = document.createElement('table');

    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    cols.forEach((c) => {
        const th = document.createElement('th');
        if (c.num) th.className = 'num';
        th.textContent = c.label;
        htr.appendChild(th);
    });
    thead.appendChild(htr);
    t.appendChild(thead);

    const tbody = document.createElement('tbody');
    rows.forEach((r) => {
        const tr = document.createElement('tr');
        cols.forEach((c) => {
            const td = document.createElement('td');
            if (c.num) td.className = 'num';
            if (c.render) td.appendChild(c.render(r[c.key]));
            else td.textContent = r[c.key] == null ? '—' : String(r[c.key]);
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    t.appendChild(tbody);

    scroll.appendChild(t);
    return scroll;
}

/* ─────────────────── 사용자 목록 · 드릴다운 ───────────────────
 *
 * 목록은 기간 필터와 무관한 '누적 로스터'다(휴면 카드와 같은 현재 시점 관점).
 * 집계 경로면 users 컬렉션에서, 폴백/데모면 recipes를 사용자별로 묶어 만든다.
 * 행을 누르면 그 사용자의 개인 지표 + 레시피 이력을 모달로 연다.
 */

const shortUid = (u) => (u && u.length > 12 ? u.slice(0, 10) + '…' : (u || '—'));
const fmtDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return isNaN(d) ? '—' : dayKey(d).replace(/-/g, '.');
};
const agoText = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    const days = Math.floor((Date.now() - d.getTime()) / 864e5);
    return days <= 0 ? '오늘' : `${fmt(days)}일 전`;
};
const numTd = (txt) => { const td = document.createElement('td'); td.className = 'num'; td.textContent = txt; return td; };
const txtTd = (txt) => { const td = document.createElement('td'); td.textContent = txt; return td; };

function userRows() {
    if (dataMode === 'aggregate' && agg) {
        return agg.users.map((u) => ({
            uid: u.id,
            name: u.displayName || '',
            email: u.email || '',
            count: Number(u.recipeCount) || 0,
            first: u.firstSeenAt || null,
            last: u.lastSeenAt || null,
        }));
    }
    // 스캔/데모: recipes를 사용자별로 묶는다 (이름/이메일은 없다 — uid로 표시)
    const m = new Map();
    for (const r of allRecipes) {
        if (!r.userId) continue;
        const e = m.get(r.userId) || { uid: r.userId, name: '', email: '', count: 0, first: r.date, last: r.date };
        e.count += 1;
        if (r.date) {
            if (!e.first || new Date(r.date) < new Date(e.first)) e.first = r.date;
            if (!e.last || new Date(r.date) > new Date(e.last)) e.last = r.date;
        }
        m.set(r.userId, e);
    }
    return [...m.values()];
}

function sortedUserRows() {
    const rows = userRows();
    const lastT = (r) => (r.last ? new Date(r.last).getTime() : 0);
    if (userSort === 'recent') rows.sort((a, b) => lastT(b) - lastT(a) || b.count - a.count);
    else rows.sort((a, b) => b.count - a.count || lastT(b) - lastT(a));
    return rows;
}

function renderUsers(wrap, rows) {
    clear(wrap);
    el('users-sub').textContent = rows.length
        ? `전체 ${fmt(rows.length)}명 · 누적 기준(기간 필터와 무관) · 행을 눌러 상세 보기`
        : '아직 기록을 남긴 사용자가 없습니다.';
    if (!rows.length) return;

    const scroll = document.createElement('div');
    scroll.className = 'scroll-x';
    const t = document.createElement('table');

    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    [['사용자', ''], ['기록', 'num'], ['첫 기록', ''], ['마지막', ''], ['경과', 'num'], ['', 'num']]
        .forEach(([label, cls]) => {
            const th = document.createElement('th');
            if (cls) th.className = cls;
            th.textContent = label;
            htr.appendChild(th);
        });
    thead.appendChild(htr);
    t.appendChild(thead);

    const tbody = document.createElement('tbody');
    const shown = expanded.users ? rows : rows.slice(0, LIST_PREVIEW);
    shown.forEach((row) => {
        const tr = document.createElement('tr');
        tr.className = 'user-row';
        tr.tabIndex = 0;
        tr.setAttribute('role', 'button');
        const open = () => openUserDetail(row);
        tr.addEventListener('click', open);
        tr.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
        });

        const tdU = document.createElement('td');
        const nameEl = document.createElement('div');
        nameEl.className = 'user-name';
        nameEl.textContent = row.name || row.email || '익명 사용자';
        const subEl = document.createElement('div');
        subEl.className = 'user-uid';
        // 이름이 있으면 아래에 이메일을, 없으면 uid를 병기해 서로 구분되게 한다
        subEl.textContent = (row.email && row.name) ? row.email : shortUid(row.uid);
        tdU.appendChild(nameEl);
        tdU.appendChild(subEl);
        tr.appendChild(tdU);

        tr.appendChild(numTd(fmt(row.count)));
        tr.appendChild(txtTd(fmtDate(row.first)));
        tr.appendChild(txtTd(fmtDate(row.last)));
        tr.appendChild(numTd(agoText(row.last)));
        const cta = numTd('›');
        cta.classList.add('user-cta');
        tr.appendChild(cta);

        tbody.appendChild(tr);
    });
    t.appendChild(tbody);
    scroll.appendChild(t);
    wrap.appendChild(scroll);
    appendMoreToggle(wrap, 'users', rows.length, '명', () => renderUsers(wrap, rows));
}

// 스캔/데모엔 이미 전체 레시피가 있으니 거기서 거른다(추가 조회 없음).
// 집계 경로에서만 그 사용자 것만 라이브로 읽는다 — 단일 필드 조건이라 인덱스 불필요.
async function loadUserRecipes(uid) {
    if (allRecipes.length) {
        return allRecipes.filter((r) => r.userId === uid)
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    }
    if (!fbRef) return [];
    const snap = await fbRef.getDocs(fbRef.query(
        fbRef.collection(fbRef.db, 'recipes'),
        fbRef.where('userId', '==', uid)
    ));
    const out = [];
    snap.forEach((d) => {
        const data = d.data();
        delete data.imageUrl;   // 받은 뒤 버린다 — 상세엔 사진을 쓰지 않는다
        out.push({ id: d.id, ...data });
    });
    return out.sort((a, b) => new Date(b.date) - new Date(a.date));
}

async function openUserDetail(row) {
    const modal = el('user-modal');
    el('um-title').textContent = row.name || row.email || '익명 사용자';
    el('um-sub').textContent = [
        (row.email && row.name) ? row.email : null,
        'UID ' + row.uid,
    ].filter(Boolean).join(' · ');

    const body = el('um-body');
    clear(body);
    const loading = document.createElement('p');
    loading.className = 'modal-empty';
    loading.textContent = '기록을 불러오는 중…';
    body.appendChild(loading);
    modal.classList.remove('hidden');
    el('um-close').focus();

    let recipes;
    try {
        recipes = await loadUserRecipes(row.uid);
    } catch (e) {
        clear(body);
        const p = document.createElement('p');
        p.className = 'modal-empty';
        p.textContent = `기록을 불러오지 못했습니다 (${e.code || e.message}).`;
        body.appendChild(p);
        return;
    }
    renderUserDetail(body, recipes);
}

function renderUserDetail(body, recipes) {
    clear(body);
    const total = recipes.length;
    const rated = recipes.filter((r) => {
        const n = Number(r.overallRating);
        return Number.isFinite(n) && n >= 1 && n <= 5;
    });
    const avg = rated.length ? rated.reduce((s, r) => s + Number(r.overallRating), 0) / rated.length : 0;
    const successCount = recipes.filter((r) => r.success === true).length;
    const espresso = recipes.filter((r) => r.mode === 'espresso').length;
    const drip = total - espresso;
    const beanCount = new Map();
    recipes.forEach((r) => {
        const b = (r.beanName || '').trim();
        if (b) beanCount.set(b, (beanCount.get(b) || 0) + 1);
    });
    const topBean = [...beanCount.entries()].sort((a, b) => b[1] - a[1])[0];

    const stats = document.createElement('div');
    stats.className = 'modal-stats';
    const tile = (label, value, sub) => {
        const d = document.createElement('div');
        d.className = 'tile';
        const l = document.createElement('div'); l.className = 'tile-label'; l.textContent = label;
        const v = document.createElement('div'); v.className = 'tile-value'; v.textContent = value;
        d.appendChild(l); d.appendChild(v);
        if (sub) { const s = document.createElement('div'); s.className = 'tile-sub'; s.textContent = sub; d.appendChild(s); }
        return d;
    };
    stats.appendChild(tile('총 기록', fmt(total)));
    stats.appendChild(tile('평균 평점', rated.length ? avg.toFixed(2) : '—', rated.length ? `${fmt(rated.length)}건 평가` : '평가 없음'));
    stats.appendChild(tile('성공률', total ? Math.round((successCount / total) * 100) + '%' : '—', `${fmt(successCount)}/${fmt(total)}건`));
    stats.appendChild(tile('에스프레소 비중', total ? Math.round((espresso / total) * 100) + '%' : '—', `ES ${fmt(espresso)} · 드립 ${fmt(drip)}`));
    body.appendChild(stats);

    if (total) {
        const meta = document.createElement('p');
        meta.className = 'card-sub';
        meta.textContent = `${fmtDate(recipes[recipes.length - 1].date)} ~ ${fmtDate(recipes[0].date)}`
            + (topBean ? ` · 자주 쓴 원두 ${topBean[0]} (${fmt(topBean[1])}건)` : '');
        body.appendChild(meta);
    }

    const title = document.createElement('div');
    title.className = 'modal-section-title';
    title.textContent = `레시피 이력 (${fmt(total)}건)`;
    body.appendChild(title);

    if (!total) {
        const p = document.createElement('p');
        p.className = 'modal-empty';
        p.textContent = '이 사용자의 클라우드 레시피가 없습니다.';
        body.appendChild(p);
        return;
    }

    body.appendChild(buildTable(
        [
            { key: 'd', label: '날짜' }, { key: 'b', label: '원두' }, { key: 'm', label: '모드' },
            { key: 'do', label: '도징', num: true }, { key: 'tp', label: '온도', num: true },
            { key: 'ti', label: '시간', num: true }, { key: 'y', label: '수율', num: true },
            { key: 'r', label: '평점', num: true },
            {
                key: 's', label: '결과',
                render: (ok) => {
                    const chip = document.createElement('span');
                    chip.className = 'chip ' + (ok ? 'chip-good' : 'chip-bad');
                    chip.textContent = ok ? '성공' : '실패';
                    return chip;
                },
            },
        ],
        recipes.map((r) => {
            const d = new Date(r.date);
            return {
                d: isNaN(d) ? '—' : `${dayKey(d).slice(5)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
                b: r.beanName || '—',
                m: r.mode === 'espresso' ? '에스프레소' : '핸드드립',
                do: r.dosing != null ? r.dosing + 'g' : '—',
                tp: r.temp != null ? r.temp + '°C' : '—',
                ti: r.time != null ? r.time + 's' : '—',
                y: r.yield != null ? r.yield + 'g' : '—',
                r: r.overallRating != null ? r.overallRating : '—',
                s: r.success === true,
            };
        })
    ));
}

function closeUserModal() {
    el('user-modal').classList.add('hidden');
    clear(el('um-body'));
}

/* ─────────────────── 리드 (이메일 수집) ───────────────────
 *
 * 취향 검사 결과의 옵트인이 leads 컬렉션에 쌓는다(landing.js). 여기선 관리자만
 * 읽어 목록으로 보여주고 CSV로 내보낸다. 발송 백엔드는 없다 — 리스트만 모은다.
 */

const SOURCE_KO = { quiz: '취향 검사' };

async function loadLeads(fb) {
    try {
        const snap = await fb.getDocs(fb.collection(fb.db, 'leads'));
        const out = [];
        snap.forEach((d) => out.push({ id: d.id, ...d.data() }));
        return out.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } catch (e) {
        // 규칙에 leads가 없거나 권한이 없다 → 카드만 비운다(대시보드는 정상).
        console.warn('[Leads] 리드를 읽지 못했습니다 (규칙에 leads가 있는지 확인).', e);
        return [];
    }
}

function renderLeads(wrap, rows) {
    clear(wrap);
    el('leads-sub').textContent = rows.length
        ? `총 ${fmt(rows.length)}명 · 취향 검사 결과에서 이메일을 남긴 방문자`
        : secondaryReady
            ? '아직 수집된 이메일이 없습니다. (취향 검사 결과 화면의 옵트인으로 쌓입니다)'
            : '불러오는 중…';
    el('leads-export').disabled = !rows.length;
    if (!rows.length) return;

    wrap.appendChild(buildTable(
        [
            { key: 'email', label: '이메일' },
            { key: 'src', label: '출처' },
            { key: 'when', label: '수집일' },
        ],
        (expanded.leads ? rows : rows.slice(0, LIST_PREVIEW)).map((r) => ({
            email: r.email || '—',
            src: (SOURCE_KO[r.source] || r.source || '—') + (r.profileTitle ? ` · ${r.profileTitle}` : ''),
            when: fmtDate(r.createdAt),
        }))
    ));
    appendMoreToggle(wrap, 'leads', rows.length, '명', () => renderLeads(wrap, rows));
}

function exportLeadsCsv(rows) {
    if (!rows.length) return;
    const cols = ['email', 'source', 'profile', 'profileTitle', 'createdAt'];
    const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const csv = [cols.join(',')]
        .concat(rows.map((r) => cols.map((k) => esc(r[k])).join(',')))
        .join('\r\n');
    // 앞의 BOM은 엑셀이 UTF-8 한글을 깨지 않게 한다.
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-${dayKey(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// 데모용 가짜 리드 — 시드 고정이라 새로고침해도 같은 화면.
function makeDemoLeads() {
    const rnd = mulberry32(20260728);
    const titles = ['화사한 향미 탐험가', '밸런스의 클래식', '고소한 위로 한 잔', '묵직한 바디 애호가'];
    const profs = ['A', 'B', 'C', 'D'];
    const out = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
        const p = Math.floor(rnd() * 4);
        out.push({
            id: 'demo-lead-' + i,
            email: `taster${String(i + 1).padStart(2, '0')}@example.com`,
            source: 'quiz',
            profile: profs[p],
            profileTitle: titles[p],
            createdAt: new Date(Date.now() - Math.floor(rnd() * 60) * 864e5).toISOString(),
        });
    }
    return out.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/* ─────────────────── 사이트 방문 (stats_visits) ───────────────────
 *
 * 기록을 남기지 않고 떠난 방문자까지 잡는 유일한 카드다. 개인은 식별하지 않는다 —
 * 익명 카운터일 뿐이고, 누가 왔는지는 애초에 저장하지 않는다(firebase-config.js).
 *
 * visitors는 '브라우저·하루당 1회'라 순 방문자의 근사치다. 시크릿 모드·캐시 삭제·
 * 다른 기기는 새로 센다. sessions는 세션당 1회다.
 */

const PAGE_KO = { landing: '랜딩', app: '기록 화면', logbook: '로그북' };

async function loadVisits(fb) {
    try {
        const snap = await fb.getDocs(fb.collection(fb.db, 'stats_visits'));
        const m = new Map();
        snap.forEach((d) => m.set(d.id, d.data()));
        return m;
    } catch (e) {
        // 규칙에 stats_visits가 없거나 권한이 없다 → 카드만 비운다.
        console.warn('[Visits] 방문 집계를 읽지 못했습니다 (규칙 확인).', e);
        return new Map();
    }
}

function visitView(map, days) {
    const keys = rangeDayKeys(map, days);
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
    const series = keys.map((k) => ({ key: k, count: num((map.get(k) || {}).visitors) }));
    let visitors = 0, sessions = 0;
    const pages = new Map();
    for (const k of keys) {
        const d = map.get(k) || {};
        visitors += num(d.visitors);
        sessions += num(d.sessions);
        for (const [field, v] of Object.entries(d)) {
            if (field.startsWith('p_')) {
                const p = field.slice(2);
                pages.set(p, (pages.get(p) || 0) + num(v));
            }
        }
    }
    return {
        series,
        visitors,
        sessions,
        rows: keys.map((k) => {
            const d = map.get(k) || {};
            return { k, visitors: num(d.visitors), sessions: num(d.sessions) };
        }),
        pages: [...pages.entries()].sort((a, b) => b[1] - a[1]),
    };
}

// 데모용 방문 — 시드 고정. 기록 수보다 훨씬 많아야 '대부분은 그냥 떠난다'가 보인다.
function makeDemoVisits() {
    const rnd = mulberry32(20260729);
    const m = new Map();
    for (let i = 89; i >= 0; i--) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const weekend = [0, 6].includes(d.getDay()) ? 1.4 : 1;
        const visitors = Math.round((14 + rnd() * 26) * weekend * (1 + (89 - i) / 160));
        const sessions = visitors + Math.round(rnd() * visitors * 0.5);
        const landing = Math.round(sessions * (0.62 + rnd() * 0.1));
        const app = Math.round((sessions - landing) * (0.7 + rnd() * 0.2));
        // 채널·유입·앱 첫 실행은 최근 45일부터 쌓였다고 가정한다(실제로도 배포 이후부터 쌓인다).
        const extra = {};
        if (i < 45) {
            const twa = Math.round(sessions * (0.12 + rnd() * 0.08));
            const pwa = Math.round(sessions * (0.04 + rnd() * 0.03));
            const web = Math.max(0, sessions - twa - pwa);
            Object.assign(extra, { ch_twa: twa, ch_pwa: pwa, ch_web: web });
            const share = { direct: 0.34, kakao: 0.2, instagram: 0.17, naver: 0.1, google: 0.08, threads: 0.05, youtube: 0.03, other: 0.03 };
            for (const [k, w] of Object.entries(share)) extra['src_' + k] = Math.round(web * w * (0.8 + rnd() * 0.4));
            extra.first_twa = Math.round(rnd() * 3.2 * weekend);
            extra.first_pwa = rnd() < 0.35 ? 1 : 0;
            extra.pwa_installed = rnd() < 0.25 ? 1 : 0;
        }
        m.set(dayKey(d), {
            visitors, sessions,
            p_landing: landing,
            p_app: app,
            p_logbook: Math.max(0, sessions - landing - app),
            ...extra,
        });
    }
    return m;
}

/* ─────────────────── 앱 설치 · 접속 채널 · 유입 경로 ───────────────────
 *
 * 전부 stats_visits의 같은 일별 문서에서 나온다(firebase-config.js bumpVisit). 개인을 식별하지
 * 않는 숫자뿐이다. 기간 필터를 따른다. 채널·유입 필드는 이 계측을 배포한 날부터 쌓인다.
 *  - first_twa  Play 스토어 앱을 처음 연 기기(기기당 1회) ≈ 다운로드 후 첫 실행
 *  - first_pwa  홈 화면 웹앱을 처음 연 기기
 *  - pwa_installed  브라우저의 설치 버튼으로 웹앱을 설치한 횟수(appinstalled)
 *  - ch_web/ch_twa/ch_pwa  채널별 세션,  src_*  브라우저 세션의 유입 경로
 */

const CHANNEL_KO = { web: '브라우저', twa: 'Play 스토어 앱', pwa: '홈 화면 웹앱' };
const REFERRER_KO = {
    direct: '직접 입력·북마크', kakao: '카카오톡', instagram: '인스타그램', threads: '스레드', naver: '네이버',
    google: '구글', youtube: '유튜브', facebook: '페이스북', x: 'X(트위터)', daum: '다음', bing: '빙', other: '기타 사이트',
};

function acquisitionView(map, days) {
    const keys = rangeDayKeys(map, days);
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
    let firstTwa = 0, firstPwa = 0, installed = 0, tracked = 0;
    const channels = new Map(), sources = new Map();
    const series = keys.map((k) => {
        const d = map.get(k) || {};
        const ft = num(d.first_twa), fp = num(d.first_pwa);
        firstTwa += ft; firstPwa += fp; installed += num(d.pwa_installed);
        let dayTracked = false;
        for (const [field, v] of Object.entries(d)) {
            if (field.startsWith('ch_')) { channels.set(field.slice(3), (channels.get(field.slice(3)) || 0) + num(v)); dayTracked = true; }
            else if (field.startsWith('src_')) sources.set(field.slice(4), (sources.get(field.slice(4)) || 0) + num(v));
        }
        if (dayTracked) tracked += 1;
        return { key: k, count: ft + fp };
    });
    const sortDesc = (m) => [...m.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    return { firstTwa, firstPwa, installed, tracked, series, channels: sortDesc(channels), sources: sortDesc(sources) };
}

function miniKpi(label, value, sub) {
    const box = document.createElement('div');
    box.className = 'mini-kpi';
    box.innerHTML = '<div class="mini-kpi-label"></div><div class="mini-kpi-value"></div><div class="mini-kpi-sub"></div>';
    box.children[0].textContent = label;
    box.children[1].textContent = value;
    box.children[2].textContent = sub || '';
    return box;
}

function renderAcquisition(label) {
    const v = acquisitionView(visits, rangeDays);
    const pending = !secondaryReady && !isDemo;

    // ── 앱 설치 · 첫 실행 ──
    el('installs-sub').textContent = pending
        ? '불러오는 중…'
        : v.tracked
            ? `${label} · 앱을 설치하고 처음 연 기기 ${fmt(v.firstTwa + v.firstPwa)}대`
            : '아직 집계가 없습니다. 이 계측이 배포된 뒤 앱을 처음 여는 기기부터 쌓입니다.';
    const kpis = el('installs-kpis');
    clear(kpis);
    kpis.appendChild(miniKpi('Play 앱 첫 실행', pending ? '—' : fmt(v.firstTwa), '다운로드 후 연 기기'));
    kpis.appendChild(miniKpi('웹앱 첫 실행', pending ? '—' : fmt(v.firstPwa), '홈 화면에 설치해 연 기기'));
    kpis.appendChild(miniKpi('브라우저 설치', pending ? '—' : fmt(v.installed), '설치 버튼을 누른 횟수'));
    renderTrend(el('installs-trend'), v.series, '일별 앱 첫 실행 추이');
    clear(el('tv-installs'));
    el('tv-installs').appendChild(buildTable(
        [{ key: 'd', label: '날짜' }, { key: 'c', label: '앱 첫 실행', num: true }],
        v.series.map((r) => ({ d: r.key, c: fmt(r.count) }))
    ));

    // ── 접속 채널 · 유입 경로 ──
    const chTotal = v.channels.reduce((s2, [, n]) => s2 + n, 0);
    const srcTotal = v.sources.reduce((s2, [, n]) => s2 + n, 0);
    el('sources-sub').textContent = pending
        ? '불러오는 중…'
        : chTotal
            ? `${label} · 세션 ${fmt(chTotal)}회 중 앱(Play·웹앱) ${chTotal ? Math.round(((chTotal - (v.channels.find(([k]) => k === 'web') || [0, 0])[1]) / chTotal) * 100) : 0}%`
            : '아직 집계가 없습니다. 이 계측이 배포된 뒤 새 방문부터 쌓입니다.';
    const bars = (rows, total, names) => rows.map(([k, n]) => ({
        label: names[k] || k,
        value: n,
        valueText: `${fmt(n)} · ${total ? Math.round((n / total) * 100) : 0}%`,
        tip: `${names[k] || k} ${fmt(n)}회`,
    }));
    renderHBars(el('channels-bars'), bars(v.channels, chTotal, CHANNEL_KO),
        { ariaLabel: '접속 채널별 세션', emptyText: pending ? '불러오는 중…' : '아직 데이터가 없습니다.', valueW: 96 });
    renderHBars(el('sources-bars'), bars(v.sources, srcTotal, REFERRER_KO),
        { ariaLabel: '유입 경로별 브라우저 세션', emptyText: pending ? '불러오는 중…' : '아직 데이터가 없습니다.', valueW: 96 });
    clear(el('tv-sources'));
    el('tv-sources').appendChild(buildTable(
        [{ key: 'g', label: '구분' }, { key: 'k', label: '항목' }, { key: 'n', label: '세션', num: true }],
        [
            ...v.channels.map(([k, n]) => ({ g: '채널', k: CHANNEL_KO[k] || k, n: fmt(n) })),
            ...v.sources.map(([k, n]) => ({ g: '유입', k: REFERRER_KO[k] || k, n: fmt(n) })),
        ]
    ));
}

/* ─────────────────── 사이트 접속 상태 ───────────────────
 *
 * 관리자 브라우저에서 두 배포 주소를 직접 열어 본다(no-cors — 응답 내용은 못 읽지만 연결·응답
 * 여부와 걸린 시간은 잴 수 있다). 서버 쪽 감시가 아니라 '지금 이 기기에서 열리나'다.
 */
const SITES = [
    { name: 'Firebase Hosting', url: 'https://note-my-coffee.web.app/' },
    { name: 'Cloudflare Pages', url: 'https://note-my-coffee.pages.dev/' },
];
let siteChecking = false;
async function checkSites() {
    if (siteChecking) return;
    siteChecking = true;
    const wrap = el('site-wrap');
    const btn = el('btn-site-check');
    btn.disabled = true;
    el('site-sub').textContent = '확인하는 중…';
    const results = await Promise.all(SITES.map(async (site) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        const t0 = performance.now();
        try {
            await fetch(site.url + '?ping=' + Date.now(), { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
            return { ...site, ok: true, ms: Math.round(performance.now() - t0) };
        } catch (e) {
            return { ...site, ok: false, ms: null, why: e.name === 'AbortError' ? '8초 안에 응답 없음' : '연결 실패' };
        } finally {
            clearTimeout(timer);
        }
    }));
    clear(wrap);
    const list = document.createElement('div');
    list.className = 'site-list';
    results.forEach((r) => {
        const row = document.createElement('div');
        row.className = 'site-row';
        const left = document.createElement('div');
        left.innerHTML = '<div class="site-name"></div><div class="site-url"></div>';
        left.children[0].textContent = r.name + (location.origin + '/' === r.url ? ' (지금 이 주소)' : '');
        left.children[1].textContent = r.url;
        const right = document.createElement('div');
        right.className = 'site-right';
        right.appendChild(chipEl(r.ok ? '정상' : '응답 없음', r.ok ? 'chip-good' : 'chip-bad'));
        const ms = document.createElement('div');
        ms.className = 'site-ms';
        ms.textContent = r.ok ? `${fmt(r.ms)}ms` : r.why;
        right.appendChild(ms);
        row.appendChild(left);
        row.appendChild(right);
        list.appendChild(row);
    });
    wrap.appendChild(list);
    const now = new Date();
    el('site-sub').textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} 확인 · `
        + (results.every((r) => r.ok) ? '두 주소 모두 열립니다' : '열리지 않는 주소가 있습니다');
    btn.disabled = false;
    siteChecking = false;
}

/* ─────────────────── 커뮤니티 관리 (posts · reports) ───────────────────
 *
 * Google Play UGC 정책: 신고를 받았으면 검토하고 조치할 수단이 있어야 한다.
 * - 숨기기: posts.status='hidden' + hiddenByAdmin=true. 피드·공개 링크·프로필에서 내려가고,
 *   작성자는 스스로 되돌릴 수 없다(firestore.rules의 posts 작성자 update 규칙).
 * - 숨김 해제: status='active' + hiddenByAdmin=false. 관리자가 숨긴 것만 되돌린다 —
 *   작성자가 스스로 숨긴 게시물을 관리자가 다시 열면 안 된다.
 * - 신고 기각: 게시물은 두고 신고만 status='dismissed'로 닫는다.
 * 쓰기 권한은 규칙의 isAdmin()(posts update · reports update)이 막는다.
 */

const REPORT_FETCH = 200;   // 최근 신고 최대 건수 — 처리 대기 큐에는 이 정도면 충분하다
const POSTS_PAGE = 20;      // 최근 게시물 한 번에 읽는 수

// serverTimestamp로 쓴 Timestamp, ISO 문자열, Date를 모두 Date로.
const toDate = (v) => {
    if (!v) return null;
    if (typeof v.toDate === 'function') return v.toDate();
    const d = new Date(v);
    return isNaN(d) ? null : d;
};
const agoFrom = (v) => {
    const d = toDate(v);
    if (!d) return '—';
    const mins = Math.floor((Date.now() - d.getTime()) / 60000);
    if (mins < 2) return '방금';
    if (mins < 60) return `${mins}분 전`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}시간 전`;
    return `${fmt(Math.floor(hours / 24))}일 전`;
};

const reportState = (r) => (r.status === 'resolved' || r.status === 'dismissed' ? r.status : 'pending');
const METHOD_KO = { espresso: '에스프레소', drip: '핸드드립' };

async function loadCommunity(fb) {
    const out = { status: 'ready', error: null, reports: [], posts: new Map(), recent: [], cursor: null, done: true, counts: null };

    // 신고 — 최신순. createdAt 단일 필드 정렬이라 복합 색인이 필요 없다.
    const rs = await fb.getDocs(fb.query(fb.collection(fb.db, 'reports'), fb.orderBy('createdAt', 'desc'), fb.limit(REPORT_FETCH)));
    rs.forEach((d) => out.reports.push({ id: d.id, ...d.data() }));

    // 최근 게시물(공개·링크·비공개·숨김 전부 — 관리자 list 권한).
    const ps = await fb.getDocs(fb.query(fb.collection(fb.db, 'posts'), fb.orderBy('createdAt', 'desc'), fb.limit(POSTS_PAGE)));
    ps.forEach((d) => {
        out.posts.set(d.id, { id: d.id, ...d.data() });
        out.recent.push(d.id);
    });
    out.cursor = ps.docs.length ? ps.docs[ps.docs.length - 1] : null;
    out.done = ps.docs.length < POSTS_PAGE;

    // 신고됐지만 최근 목록에 없는 게시물은 단건으로 읽는다(관리자는 숨김·비공개도 get 가능).
    const missing = [...new Set(out.reports.map((r) => r.targetPostId).filter((id) => id && !out.posts.has(id)))];
    await Promise.all(missing.map(async (id) => {
        try {
            const snap = await fb.getDoc(fb.doc(fb.db, 'posts', id));
            out.posts.set(id, snap.exists() ? { id, ...snap.data() } : { id, deleted: true });
        } catch (e) {
            out.posts.set(id, { id, unreadable: true });
        }
    }));

    // 게시물 수 — 문서를 내려받지 않고 서버에서 센다. 실패해도 목록은 그대로 보여준다.
    try {
        const col = fb.collection(fb.db, 'posts');
        const [total, pub, hidden] = await Promise.all([
            fb.getCountFromServer(col),
            fb.getCountFromServer(fb.query(col, fb.where('visibility', '==', 'public'), fb.where('status', '==', 'active'))),
            fb.getCountFromServer(fb.query(col, fb.where('status', '==', 'hidden'))),
        ]);
        out.counts = { total: total.data().count, public: pub.data().count, hidden: hidden.data().count };
    } catch (e) {
        console.warn('[Community] 게시물 수를 세지 못했습니다.', e);
    }
    return out;
}

async function loadMorePosts() {
    if (isDemo || !fbRef || community.done || !community.cursor) return;
    const fb = fbRef;
    const ps = await fb.getDocs(fb.query(
        fb.collection(fb.db, 'posts'), fb.orderBy('createdAt', 'desc'), fb.startAfter(community.cursor), fb.limit(POSTS_PAGE)
    ));
    ps.forEach((d) => {
        community.posts.set(d.id, { id: d.id, ...d.data() });
        if (!community.recent.includes(d.id)) community.recent.push(d.id);
    });
    if (ps.docs.length) community.cursor = ps.docs[ps.docs.length - 1];
    community.done = ps.docs.length < POSTS_PAGE;
}

// 신고를 게시물별로 묶는다. 서로 다른 신고자가 많은 게시물이 위로 온다.
function reportGroups(includeHandled) {
    const m = new Map();
    for (const r of community.reports) {
        const state = reportState(r);
        if (!includeHandled && state !== 'pending') continue;
        const id = r.targetPostId || '';
        const g = m.get(id) || { postId: id, reports: [], pending: 0, reasons: new Map(), reporters: new Set(), latest: 0, handled: new Set() };
        g.reports.push(r);
        if (state === 'pending') g.pending += 1;
        else g.handled.add(r.resolution || state);
        const reason = (r.reason || '기타').trim() || '기타';
        g.reasons.set(reason, (g.reasons.get(reason) || 0) + 1);
        if (r.reporterId) g.reporters.add(r.reporterId);
        const t = toDate(r.createdAt);
        if (t && t.getTime() > g.latest) g.latest = t.getTime();
        m.set(id, g);
    }
    return [...m.values()].sort((a, b) =>
        (b.pending > 0) - (a.pending > 0) || b.reporters.size - a.reporters.size || b.latest - a.latest);
}

function postStateChip(p) {
    if (!p || p.deleted) return ['삭제된 게시물', 'chip-muted'];
    if (p.unreadable) return ['읽기 실패', 'chip-muted'];
    if (p.status === 'hidden') return p.hiddenByAdmin ? ['관리자 숨김', 'chip-bad'] : ['작성자가 숨김', 'chip-muted'];
    if (p.visibility === 'public') return ['공개 중', 'chip-good'];
    if (p.visibility === 'unlisted') return ['링크 공유', 'chip-warn'];
    return ['비공개', 'chip-muted'];
}

function chipEl(text, cls) {
    const c = document.createElement('span');
    c.className = 'chip ' + cls;
    c.textContent = text;
    return c;
}

function modButton(label, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-sm' + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
}

function setModStatus(msg, isError) {
    const s = el('mod-status');
    if (!s) return;
    s.textContent = msg;
    s.classList.toggle('is-error', !!isError);
}

// 게시물 한 건의 카드(신고 큐·최근 게시물 공용).
function modItemEl(post, postId, metaText, extraChips) {
    const item = document.createElement('div');
    item.className = 'mod-item';
    if (post && post.photoUrl) {
        const img = document.createElement('img');
        img.className = 'mod-thumb';
        img.src = post.photoUrl;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        item.appendChild(img);
    }
    const body = document.createElement('div');
    body.className = 'mod-body';
    const title = document.createElement('div');
    title.className = 'mod-title';
    title.textContent = (post && !post.deleted && post.title) ? post.title : (post && post.deleted ? '(삭제된 게시물)' : '(제목 없음)');
    const meta = document.createElement('div');
    meta.className = 'mod-meta';
    meta.textContent = metaText;
    const chips = document.createElement('div');
    chips.className = 'mod-chips';
    const [stateText, stateCls] = postStateChip(post);
    chips.appendChild(chipEl(stateText, stateCls));
    (extraChips || []).forEach((c) => chips.appendChild(c));
    const actions = document.createElement('div');
    actions.className = 'mod-actions';

    const canAct = post && !post.deleted && !post.unreadable;
    if (canAct) {
        const view = document.createElement('a');
        view.className = 'btn btn-sm';
        view.href = `post.html?id=${encodeURIComponent(postId)}`;
        view.textContent = '게시물 보기';
        actions.appendChild(view);
        if (post.status === 'hidden' && post.hiddenByAdmin) {
            actions.appendChild(modButton('숨김 해제', '', () => runModeration('unhide', postId, item)));
        } else if (post.status !== 'hidden') {
            actions.appendChild(modButton('숨기기', 'btn-danger', () => runModeration('hide', postId, item)));
        }
    }
    const pendingCount = community.reports.filter((r) => r.targetPostId === postId && reportState(r) === 'pending').length;
    if (pendingCount) {
        actions.appendChild(modButton(canAct ? `신고 기각 (${pendingCount})` : `신고 정리 (${pendingCount})`, '', () => runModeration('dismiss', postId, item)));
    }

    body.appendChild(title);
    body.appendChild(meta);
    body.appendChild(chips);
    if (actions.childNodes.length) body.appendChild(actions);
    item.appendChild(body);
    return item;
}

const postTitleOf = (postId) => {
    const p = community.posts.get(postId);
    return (p && p.title) ? `“${p.title}”` : '게시물';
};

async function runModeration(kind, postId, itemEl) {
    const post = community.posts.get(postId);
    const pending = community.reports.filter((r) => r.targetPostId === postId && reportState(r) === 'pending');
    const name = postTitleOf(postId);
    const question = {
        hide: `${name}을(를) 숨길까요?\n\n피드·공개 링크·프로필에서 내려가고, 작성자는 스스로 다시 공개할 수 없습니다.`
            + (pending.length ? `\n이 게시물의 신고 ${pending.length}건은 '처리 완료'로 표시됩니다.` : ''),
        unhide: `${name}의 숨김을 해제할까요?\n\n작성자가 정한 공개 범위로 다시 보입니다.`,
        dismiss: `${name}에 대한 신고 ${pending.length}건을 기각할까요?\n\n게시물은 그대로 둡니다.`,
    }[kind];
    if (!window.confirm(question)) return;

    if (itemEl) itemEl.classList.add('is-busy');
    setModStatus('처리 중…');
    const now = new Date().toISOString();
    try {
        if (!isDemo) {
            const fb = fbRef;
            if (kind === 'hide' || kind === 'unhide') {
                await fb.updateDoc(fb.doc(fb.db, 'posts', postId), {
                    status: kind === 'hide' ? 'hidden' : 'active',
                    hiddenByAdmin: kind === 'hide',
                    moderatedAt: now,
                    updatedAt: fb.serverTimestamp(),
                });
            }
            if (kind === 'hide' || kind === 'dismiss') {
                const status = kind === 'hide' ? 'resolved' : 'dismissed';
                const resolution = kind === 'hide' ? 'hidden' : 'dismissed';
                await Promise.all(pending.map((r) =>
                    fb.updateDoc(fb.doc(fb.db, 'reports', r.id), { status, resolution, resolvedAt: now })));
            }
        }
        // 화면 상태를 서버에 쓴 값과 맞춘다(다시 읽지 않는다).
        if (post && (kind === 'hide' || kind === 'unhide')) {
            const before = { ...post };
            Object.assign(post, { status: kind === 'hide' ? 'hidden' : 'active', hiddenByAdmin: kind === 'hide', moderatedAt: now });
            adjustCounts(before, post);
        }
        if (kind === 'hide' || kind === 'dismiss') {
            pending.forEach((r) => Object.assign(r, {
                status: kind === 'hide' ? 'resolved' : 'dismissed',
                resolution: kind === 'hide' ? 'hidden' : 'dismissed',
                resolvedAt: now,
            }));
        }
        const done = { hide: '숨겼습니다', unhide: '숨김을 해제했습니다', dismiss: '신고를 기각했습니다' }[kind];
        renderCommunity();
        setModStatus(`${name} — ${done}.` + (isDemo ? ' (데모 모드라 실제 데이터는 바뀌지 않습니다)' : ''));
    } catch (e) {
        console.error('[Community] 조치 실패', e);
        if (itemEl) itemEl.classList.remove('is-busy');
        setModStatus(`처리하지 못했습니다 (${e.code || e.message}). Firestore 규칙에서 관리자에게 posts·reports 수정 권한이 있어야 합니다.`, true);
    }
}

function adjustCounts(before, after) {
    const c = community.counts;
    if (!c) return;
    const isPub = (p) => p.visibility === 'public' && (p.status || 'active') === 'active';
    const isHid = (p) => p.status === 'hidden';
    c.public += (isPub(after) ? 1 : 0) - (isPub(before) ? 1 : 0);
    c.hidden += (isHid(after) ? 1 : 0) - (isHid(before) ? 1 : 0);
}

function updateCommunityBadge() {
    const badge = el('tab-count-community');
    if (!badge) return;
    const n = community.status === 'ready' ? reportGroups(false).length : 0;
    badge.textContent = n ? String(n) : '';
    badge.classList.toggle('hidden', !n);
    const tab = el('tab-community');
    if (tab) tab.setAttribute('aria-label', n ? `커뮤니티 — 처리 대기 신고 게시물 ${n}개` : '커뮤니티');
}

function renderCommunityKpis() {
    const set = (id, v, sub) => { el(id).textContent = v; el(id + '-sub').textContent = sub; };
    if (community.status !== 'ready') {
        const msg = community.status === 'error' ? '불러오지 못했습니다' : '불러오는 중…';
        ['ck-pending', 'ck-public', 'ck-hidden', 'ck-total'].forEach((id) => set(id, '—', msg));
        return;
    }
    const pendingReports = community.reports.filter((r) => reportState(r) === 'pending').length;
    const pendingPosts = reportGroups(false).length;
    set('ck-pending', fmt(pendingReports), pendingReports ? `게시물 ${fmt(pendingPosts)}개에 대한 신고` : '처리할 신고가 없습니다');
    const c = community.counts;
    if (c) {
        set('ck-public', fmt(c.public), '피드에 보이는 게시물');
        set('ck-hidden', fmt(c.hidden), '관리자·작성자 숨김 포함');
        set('ck-total', fmt(c.total), '비공개·링크 공유 포함');
    } else {
        ['ck-public', 'ck-hidden', 'ck-total'].forEach((id) => set(id, '—', '개수를 세지 못했습니다'));
    }
}

function renderReports() {
    const wrap = el('reports-wrap');
    clear(wrap);
    const sub = el('reports-sub');
    el('reports-filter').textContent = showHandledReports ? '대기 중인 신고만 보기' : '처리한 신고도 보기';
    if (community.status === 'error') {
        sub.textContent = `신고·게시물을 읽지 못했습니다 (${community.error}). Firestore 규칙에 posts·reports 관리자 읽기(firestore.rules)가 게시돼 있어야 합니다.`;
        return;
    }
    if (community.status !== 'ready') { sub.textContent = '불러오는 중…'; return; }

    const groups = reportGroups(showHandledReports);
    const pendingPosts = reportGroups(false).length;
    sub.textContent = showHandledReports
        ? `최근 신고 ${fmt(community.reports.length)}건 · 게시물별로 묶음`
        : pendingPosts
            ? `처리 대기 게시물 ${fmt(pendingPosts)}개 · 신고한 사람이 많은 순서 · 숨기면 피드·공개 링크에서 내려갑니다`
            : '처리할 신고가 없습니다.';
    if (!groups.length) {
        const p = document.createElement('p');
        p.className = 'mod-empty';
        p.textContent = showHandledReports ? '아직 들어온 신고가 없습니다.' : '대기 중인 신고가 없습니다. 처리한 내역은 위 버튼으로 볼 수 있습니다.';
        wrap.appendChild(p);
        return;
    }
    const list = document.createElement('div');
    list.className = 'mod-list';
    groups.forEach((g) => {
        const post = community.posts.get(g.postId);
        const owner = post && post.ownerName ? post.ownerName : '작성자 미상';
        const meta = `${owner} · 신고 ${fmt(g.reports.length)}건(${fmt(g.reporters.size)}명) · 최근 ${agoFrom(g.latest ? new Date(g.latest) : null)}`;
        const chips = [...g.reasons.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([reason, n]) => {
                const c = document.createElement('span');
                c.className = 'mod-reason';
                c.textContent = n > 1 ? `${reason} ×${n}` : reason;
                return c;
            });
        if (g.pending) chips.unshift(chipEl(`대기 ${g.pending}`, 'chip-bad'));
        if (g.handled.has('hidden')) chips.push(chipEl('처리: 숨김', 'chip-muted'));
        if (g.handled.has('dismissed')) chips.push(chipEl('처리: 기각', 'chip-muted'));
        list.appendChild(modItemEl(post, g.postId, meta, chips));
    });
    wrap.appendChild(list);
}

function renderPosts() {
    const wrap = el('posts-wrap');
    clear(wrap);
    const sub = el('posts-sub');
    if (community.status === 'error') { sub.textContent = '게시물을 읽지 못했습니다.'; return; }
    if (community.status !== 'ready') { sub.textContent = '불러오는 중…'; return; }
    const ids = community.recent;
    sub.textContent = ids.length
        ? `최근 ${fmt(ids.length)}개 · 신고가 없어도 먼저 살펴볼 수 있다`
        : '아직 올라온 게시물이 없습니다.';
    if (!ids.length) return;

    const list = document.createElement('div');
    list.className = 'mod-list';
    ids.forEach((id) => {
        const p = community.posts.get(id);
        if (!p) return;
        const created = toDate(p.createdAt);
        const parts = [p.ownerName || '작성자 미상', created ? `${dayKey(created).replace(/-/g, '.')} (${agoFrom(created)})` : null,
            METHOD_KO[p.method] || null, p.bean || null].filter(Boolean);
        const pending = community.reports.filter((r) => r.targetPostId === id && reportState(r) === 'pending').length;
        list.appendChild(modItemEl(p, id, parts.join(' · '), pending ? [chipEl(`신고 대기 ${pending}`, 'chip-bad')] : []));
    });
    wrap.appendChild(list);

    if (!community.done && !isDemo) {
        const more = modButton('더 보기', 'more-toggle', async () => {
            more.disabled = true;
            more.textContent = '불러오는 중…';
            try { await loadMorePosts(); } catch (e) { console.warn('[Community] 더 보기 실패', e); }
            renderPosts();
        });
        wrap.appendChild(more);
    }
}

function renderCommunity() {
    renderCommunityKpis();
    renderReports();
    renderPosts();
    updateCommunityBadge();
}

async function refreshCommunity() {
    if (isDemo || !fbRef) return;
    community = { ...community, status: 'loading' };
    renderCommunity();
    try {
        community = await loadCommunity(fbRef);
    } catch (e) {
        console.warn('[Community] 신고·게시물을 읽지 못했습니다 (규칙 확인).', e);
        community = { ...community, status: 'error', error: e.code || e.message };
    }
    renderCommunity();
}

// 데모용 커뮤니티 — 시드 고정. 신고 큐·숨김·작성자 숨김이 모두 보이게 섞는다.
function makeDemoCommunity() {
    const rnd = mulberry32(20261128);
    const titles = [
        '에티오피아 예가체프 — 꽃향 살리는 92°C', '아침 라떼용 다크 로스트 레시피', '1:16 하리오 V60 기본기',
        '무료 원두 나눔합니다 (링크 클릭)', '케냐 AA 산미 정리 노트', '에스프레소 25초 → 30초 비교',
        '콜롬비아 우일라 밸런스 찾기', '시판 원두 그대로 홍보 문구 복붙', '과테말라 안티구아 초콜릿 노트',
        '브라질 세하도 데일리 커피', '코스타리카 허니 프로세스 첫 도전', '인도네시아 만델링 진하게',
        '파나마 게이샤 아껴 마시기', '디카페인도 맛있을 수 있다',
    ];
    const owners = ['라떼러버', '드립장인', '모카포트', '커피메이트', '산미파', '바디감', '홈카페초보'];
    const posts = new Map();
    const recent = [];
    titles.forEach((title, i) => {
        const id = 'demo-post-' + i;
        const createdAt = new Date(Date.now() - Math.floor(i * 1.6 * 864e5 + rnd() * 6e7)).toISOString();
        const p = {
            id, title, createdAt,
            ownerId: 'demo-owner-' + (i % owners.length),
            ownerName: owners[i % owners.length],
            method: rnd() < 0.55 ? 'drip' : 'espresso',
            bean: title.split(' — ')[0].split(' ')[0],
            visibility: i === 6 ? 'unlisted' : (i === 11 ? 'private' : 'public'),
            status: 'active',
            hiddenByAdmin: false,
            photoUrl: '',
        };
        if (i === 7) Object.assign(p, { status: 'hidden', hiddenByAdmin: true });   // 이미 관리자가 숨김
        if (i === 9) Object.assign(p, { status: 'hidden', hiddenByAdmin: false });  // 작성자가 숨김
        posts.set(id, p);
        recent.push(id);
    });
    const rep = (n, postIdx, reason, hoursAgo, extra) => ({
        id: 'demo-report-' + n, targetPostId: 'demo-post-' + postIdx, reporterId: 'demo-reporter-' + n,
        reason, createdAt: new Date(Date.now() - hoursAgo * 36e5).toISOString(), ...(extra || {}),
    });
    const reports = [
        rep(1, 3, '스팸·광고', 2), rep(2, 3, '스팸·광고', 5), rep(3, 3, '기타', 9),
        rep(4, 1, '부적절하거나 불쾌한 콘텐츠', 20), rep(5, 1, '부적절하거나 불쾌한 콘텐츠', 26),
        rep(6, 4, '저작권·명의 도용', 40),
        rep(7, 7, '스팸·광고', 70, { status: 'resolved', resolution: 'hidden', resolvedAt: new Date(Date.now() - 60 * 36e5).toISOString() }),
        rep(8, 0, '기타', 90, { status: 'dismissed', resolution: 'dismissed', resolvedAt: new Date(Date.now() - 80 * 36e5).toISOString() }),
    ];
    const all = [...posts.values()];
    return {
        status: 'ready', error: null, reports, posts, recent, cursor: null, done: true,
        counts: {
            total: all.length,
            public: all.filter((p) => p.visibility === 'public' && p.status === 'active').length,
            hidden: all.filter((p) => p.status === 'hidden').length,
        },
    };
}

/* ─────────────────── 아침 알림 구독 (pushTokens) ───────────────────
 *
 * 문서 하나가 기기 하나다(문서 ID = FCM 토큰). enabled=true인 기기만 매일 아침 발송된다
 * (functions/index.js dailyPush). 사람 수가 아니라 기기 수라는 점을 화면에도 적는다.
 */

const LANG_KO = { ko: '한국어', en: '영어', ja: '일본어', zh: '중국어(번체)' };
const deviceOf = (ua) => {
    if (/Android/i.test(ua)) return 'Android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone · iPad';
    return '데스크톱 · 기타';
};

async function loadPush(fb) {
    const snap = await fb.getDocs(fb.collection(fb.db, 'pushTokens'));
    const tokens = [];
    snap.forEach((d) => tokens.push({ id: d.id, ...d.data() }));
    return { status: 'ready', error: null, tokens };
}

function renderPush() {
    const sub = el('push-sub');
    const lang = el('push-lang');
    const device = el('push-device');
    const tv = el('tv-push');
    if (push.status === 'error') {
        sub.textContent = `알림 구독을 읽지 못했습니다 (${push.error}). 규칙에 pushTokens 관리자 읽기가 있어야 합니다.`;
        [lang, device, tv].forEach(clear);
        return;
    }
    if (push.status !== 'ready') { sub.textContent = '불러오는 중…'; return; }

    const tokens = push.tokens;
    const on = tokens.filter((t) => t.enabled === true);
    const off = tokens.filter((t) => t.enabled === false).length;
    const unknown = tokens.length - on.length - off;
    const linked = on.filter((t) => t.uid).length;
    const weekAgo = Date.now() - 7 * 864e5;
    const fresh = tokens.filter((t) => { const d = toDate(t.updatedAt); return d && d.getTime() >= weekAgo; }).length;
    sub.textContent = tokens.length
        ? `켜짐 ${fmt(on.length)}대 · 꺼짐 ${fmt(off)}대` + (unknown ? ` · 상태 미확인 ${fmt(unknown)}대` : '')
            + ` · 켜진 기기 중 로그인 연결 ${fmt(linked)}대 · 최근 7일 갱신 ${fmt(fresh)}대 (기기 단위라 사람 수와 다를 수 있다)`
        : '아직 알림을 켠 기기가 없습니다.';

    const tally = (list, keyFn) => {
        const m = new Map();
        list.forEach((t) => { const k = keyFn(t); m.set(k, (m.get(k) || 0) + 1); });
        return [...m.entries()].sort((a, b) => b[1] - a[1]);
    };
    const langs = tally(on, (t) => LANG_KO[t.lang] || t.lang || '알 수 없음');
    const devices = tally(on, (t) => deviceOf(String(t.platform || '')));
    const bars = (rows) => rows.map(([k, n]) => ({
        label: k,
        value: n,
        valueText: `${fmt(n)}대 · ${on.length ? Math.round((n / on.length) * 100) : 0}%`,
        tip: `${k} ${fmt(n)}대`,
    }));
    renderHBars(lang, bars(langs), { ariaLabel: '언어별 알림 켜짐 기기 수', emptyText: '켜진 기기가 없습니다.', valueW: 92 });
    renderHBars(device, bars(devices), { ariaLabel: '기기별 알림 켜짐 기기 수', emptyText: '켜진 기기가 없습니다.', valueW: 92 });

    clear(tv);
    tv.appendChild(buildTable(
        [{ key: 'g', label: '구분' }, { key: 'k', label: '항목' }, { key: 'n', label: '기기 수', num: true }],
        [
            { g: '상태', k: '켜짐', n: fmt(on.length) },
            { g: '상태', k: '꺼짐', n: fmt(off) },
            ...(unknown ? [{ g: '상태', k: '미확인', n: fmt(unknown) }] : []),
            ...langs.map(([k, n]) => ({ g: '언어 (켜짐)', k, n: fmt(n) })),
            ...devices.map(([k, n]) => ({ g: '기기 (켜짐)', k, n: fmt(n) })),
        ]
    ));
}

// 데모용 알림 구독 — 시드 고정.
function makeDemoPush() {
    const rnd = mulberry32(20261129);
    const uas = [
        'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
    ];
    const langs = ['ko', 'ko', 'ko', 'ko', 'en', 'ja', 'zh'];
    const tokens = [];
    for (let i = 0; i < 46; i++) {
        const r = rnd();
        tokens.push({
            id: 'demo-token-' + i,
            enabled: rnd() < 0.78,
            uid: rnd() < 0.62 ? 'demo-user-' + i : null,
            lang: langs[Math.floor(rnd() * langs.length)],
            platform: uas[r < 0.62 ? 0 : (r < 0.86 ? 1 : 2)],
            updatedAt: new Date(Date.now() - Math.floor(rnd() * 30) * 864e5).toISOString(),
        });
    }
    return { status: 'ready', error: null, tokens };
}

async function refreshPush() {
    if (isDemo || !fbRef) return;
    push = { ...push, status: 'loading' };
    renderPush();
    try {
        push = await loadPush(fbRef);
    } catch (e) {
        console.warn('[Push] 알림 구독을 읽지 못했습니다 (규칙 확인).', e);
        push = { ...push, status: 'error', error: e.code || e.message };
    }
    renderPush();
}

/* ────────────────────── 섹션 탭 · 목록 접기 ────────────────────── */

function initialSection() {
    const fromHash = (location.hash || '').replace('#', '');
    if (SECTIONS.includes(fromHash)) return fromHash;
    try {
        const saved = localStorage.getItem('nmcAdminSection');
        if (SECTIONS.includes(saved)) return saved;
    } catch (e) { /* 저장소를 못 쓰는 환경 — 기본 탭 */ }
    return 'overview';
}

function showSection(name) {
    if (!SECTIONS.includes(name)) name = 'overview';
    currentSection = name;
    document.querySelectorAll('.section-tab').forEach((tab) => {
        const on = tab.dataset.section === name;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('.dash-section').forEach((sec) => { sec.hidden = sec.dataset.section !== name; });
    el('filters').hidden = !FILTER_SECTIONS.has(name);
    try { localStorage.setItem('nmcAdminSection', name); } catch (e) { /* 무시 */ }
    if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    // 숨겨져 있던 차트는 폭 0에서 그려졌다 — 보이는 지금 실제 폭으로 다시 그린다.
    render();
    // 사진이 딸린 최근 기록은 원두 탭을 실제로 열 때만 받는다.
    if (name === 'beans') ensureRecent();
    if (name === 'ops') checkSites();
}

// 긴 목록은 앞의 LIST_PREVIEW개만 보이고, 이 버튼으로 펼치고 접는다.
function appendMoreToggle(wrap, key, total, unit, rerender) {
    if (total <= LIST_PREVIEW) return;
    const btn = modButton(expanded[key] ? '접기' : `전체 ${fmt(total)}${unit} 보기`, 'more-toggle', () => {
        expanded[key] = !expanded[key];
        rerender();
    });
    btn.setAttribute('aria-expanded', String(expanded[key]));
    wrap.appendChild(btn);
}

/* ────────────────────────── render ────────────────────────── */

function render() {
    // 집계 경로가 살아 있으면 그걸 쓰고, 아니면 예전 전체 스캔 경로로 떨어진다.
    // 두 경로가 같은 모양을 돌려주므로 아래 렌더 코드는 출처를 몰라도 된다.
    const useAgg = dataMode === 'aggregate' && agg;
    const scoped = useAgg ? null : sliceByRange(allRecipes, rangeDays);
    const a = useAgg ? buildViewFromAggregates(agg, rangeDays) : aggregate(scoped, rangeDays);
    const label = rangeDays ? `최근 ${rangeDays}일` : '전체 기간';

    el('hero-label').textContent = `${label} 기록된 레시피`;
    el('hero-value').textContent = compact(a.total);
    el('hero-note').textContent = a.users
        ? `${fmt(a.users)}명이 기록 · 1인당 평균 ${(a.total / a.users).toFixed(1)}건`
        : '아직 기록이 없습니다.';
    renderSpark(el('hero-spark'), a.series);

    el('kpi-users').textContent = fmt(a.users);
    el('kpi-users-sub').textContent = `${label} 내 기록을 남긴 계정`;

    el('kpi-today').textContent = fmt(a.today);
    el('kpi-today-sub').textContent = '오늘 저장된 레시피';

    el('kpi-rating').textContent = a.ratedTotal ? a.avgRating.toFixed(2) : '—';
    el('kpi-rating-sub').textContent = a.ratedTotal ? `${fmt(a.ratedTotal)}건 기준 (5점 만점)` : '평점 데이터 없음';

    el('kpi-success').textContent = a.total ? Math.round(a.successRate * 100) + '%' : '—';
    el('kpi-success-sub').textContent = a.total ? `${fmt(a.successCount)}건 성공 / ${fmt(a.total)}건` : '데이터 없음';

    // 성공률 미터 — 채움은 시리즈 색, 트랙은 같은 램프의 옅은 단계
    const successTile = el('kpi-success').parentElement;
    let meter = successTile.querySelector('.meter-track');
    if (!meter) {
        meter = document.createElement('div');
        meter.className = 'meter-track';
        const fill = document.createElement('div');
        fill.className = 'meter-fill';
        meter.appendChild(fill);
        successTile.insertBefore(meter, el('kpi-success-sub'));
    }
    meter.firstChild.style.width = Math.round(a.successRate * 100) + '%';

    // 사이트 방문 — 기록을 남기지 않고 떠난 사람까지 포함하는 유일한 카드다.
    const v = visitView(visits, rangeDays);
    // 방문 → 기록 전환. 분모(브라우저)와 분자(계정)의 모집단이 달라 정확한 비율은
    // 아니지만, 방향을 보는 데는 이게 유일한 단서다. 그래서 '약'이라고 못박는다.
    const convText = v.visitors && a.users
        ? ` · 이 중 약 ${Math.round((a.users / v.visitors) * 100)}%가 기록으로 이어짐`
        : '';
    el('visits-sub').textContent = v.visitors || v.sessions
        ? `${label} · 방문자 ${fmt(v.visitors)}명 · 세션 ${fmt(v.sessions)}회`
            + (v.pages.length ? ` · ${v.pages.map(([p, n]) => `${PAGE_KO[p] || p} ${fmt(n)}`).join(' · ')}` : '')
            + convText
        : secondaryReady
            ? '아직 방문 집계가 없습니다. (배포 후 방문이 쌓이면 표시됩니다)'
            : '불러오는 중…';
    renderTrend(el('visits-wrap'), v.series, '일별 방문자 추이');
    renderAcquisition(label);

    el('trend-sub').textContent = `${label} · 하루에 저장된 레시피 수`;
    renderTrend(el('trend-wrap'), a.series);
    renderModeSplit(el('mode-wrap'), el('mode-legend'), a.espresso, a.drip);
    renderRatings(el('rating-wrap'), a.ratingCounts);
    renderBeans(el('beans-wrap'), a.beans);

    el('funnel-sub').textContent = `${label} · 기록을 남긴 사용자가 얼마나 정착하는가`;
    renderFunnel(el('funnel-wrap'), a.funnel);

    // 사용자 목록 — 누적 로스터라 기간과 무관하지만, 렌더 흐름상 여기서 함께 그린다.
    renderUsers(el('users-wrap'), sortedUserRows());
    // 리드 — 누적. 부팅 때 한 번 읽어둔 leads를 그린다.
    renderLeads(el('leads-wrap'), leads);

    // ── 마케팅 지표 ──
    // 신규 유입·리텐션은 **allRecipes**(전체)로 계산한다. scoped를 넘기면 기간 밖에서
    // 시작한 사용자가 신규로 잡혀 유입이 부풀려진다.
    const nu = useAgg
        ? newUserSeriesFromUsers(agg.users, rangeDays)
        : newUserSeries(allRecipes, rangeDays);
    el('newusers-sub').textContent = `${label} · 처음 기록을 남긴 사용자 ${fmt(nu.total)}명`;
    renderTrend(el('newusers-wrap'), nu.series, '일별 신규 사용자 추이');

    const RETENTION_HORIZON = 4;
    const cohorts = useAgg
        ? retentionFromAggregates(agg, 6, RETENTION_HORIZON)
        : retentionCohorts(allRecipes, 6, RETENTION_HORIZON);
    renderRetention(el('retention-wrap'), cohorts, RETENTION_HORIZON);

    const heat = useAgg ? a.hourDow : hourDowMatrix(scoped);
    el('heatmap-sub').textContent = `${label} · 기록이 저장된 요일과 시각`;
    renderHeatmap(el('heatmap-wrap'), heat);

    // ── Phase 2 — 행동으로 이어지는 카드들 ──

    // 휴면: 기간 필터와 무관한 '현재 시점' 상태다. 마지막 활동 시각만 있으면 된다.
    const lastSeen = useAgg
        ? agg.users.map((u) => u.lastSeenAt).filter(Boolean)
        : [...allRecipes.reduce((m, r) => {
            if (!r.userId || !r.date) return m;
            const prev = m.get(r.userId);
            if (!prev || new Date(r.date) > new Date(prev)) m.set(r.userId, r.date);
            return m;
        }, new Map()).values()];
    const dormancy = dormancyFromLastSeen(lastSeen);
    const dormancyTotal = dormancy.reduce((s, b) => s + b.users, 0);
    el('dormancy-sub').textContent = dormancyTotal
        ? `현재 시점 · 전체 ${fmt(dormancyTotal)}명 기준 (기간 필터와 무관)`
        : '아직 사용자가 없습니다.';
    // 좋음 → 나쁨 순서. 상태색은 액센트(--series-1)와 별개 체계다.
    const DORMANCY_COLORS = ['--good', '--series-1', '--warn', '--danger'];
    renderHBars(el('dormancy-wrap'), dormancy.map((b, i) => ({
        label: b.label,
        sub: b.hint,
        value: b.users,
        valueText: `${fmt(b.users)}명 · ${dormancyTotal ? Math.round((b.users / dormancyTotal) * 100) : 0}%`,
        color: cssVar(DORMANCY_COLORS[i]),
        tip: `${fmt(b.users)}명 (마지막 기록 ${b.hint})`,
    })), { ariaLabel: '마지막 활동 이후 경과일 분포', sub: true, valueW: 108 });

    // 원두 인사이트 — 급상승과 실패율은 같은 통계에서 나온다.
    const beanStats = useAgg
        ? beanStatsFromAggregates(agg, rangeDays)
        : beanStatsFromScan(allRecipes, rangeDays);

    const rising = rangeDays ? risingBeans(beanStats, 8) : [];
    el('rising-sub').textContent = rangeDays
        ? `${label} vs 직전 ${rangeDays}일 · 증가폭이 큰 순서`
        : '전체 기간에는 비교할 직전 구간이 없습니다. 7·30·90일을 선택하세요.';
    renderHBars(el('rising-wrap'), rising.map((b) => ({
        label: b.name,
        sub: b.prev ? `직전 ${fmt(b.prev)}건 → ${fmt(b.count)}건` : '직전 기간에 없던 원두',
        value: b.delta,
        valueText: b.pct === null ? `+${fmt(b.delta)} · 신규` : `+${fmt(b.delta)} · ${Math.round(b.pct * 100)}%`,
        tip: `${fmt(b.prev)}건 → ${fmt(b.count)}건 (증가 ${fmt(b.delta)})`,
    })), {
        ariaLabel: '급상승 원두',
        sub: true,
        valueW: 116,
        emptyText: rangeDays ? '직전 기간보다 늘어난 원두가 없습니다.' : '기간을 선택하면 비교합니다.',
    });

    const failing = failingBeans(beanStats, 8);
    el('failing-sub').textContent =
        `${label} · 표본 ${FAILURE_MIN_SAMPLE}건 이상인 원두만 (표본이 적으면 비율이 요동칩니다)`;
    renderHBars(el('failing-wrap'), failing.map((b) => ({
        label: b.name,
        sub: `실패 ${fmt(b.failed)} / 총 ${fmt(b.count)}건`,
        value: b.rate,
        valueText: Math.round(b.rate * 100) + '%',
        color: cssVar('--danger'),
        tip: `실패율 ${Math.round(b.rate * 100)}% (${fmt(b.failed)}/${fmt(b.count)}건)`,
    })), {
        ariaLabel: '실패율이 높은 원두',
        sub: true,
        emptyText: `표본 ${FAILURE_MIN_SAMPLE}건 이상이면서 실패가 있는 원두가 없습니다.`,
    });

    // 표 뷰 — 모든 차트는 표로도 읽을 수 있어야 한다
    clear(el('tv-visits'));
    el('tv-visits').appendChild(buildTable(
        [
            { key: 'd', label: '날짜' },
            { key: 'v', label: '방문자', num: true },
            { key: 's', label: '세션', num: true },
        ],
        v.rows.map((r) => ({ d: r.k, v: fmt(r.visitors), s: fmt(r.sessions) }))
    ));

    clear(el('tv-trend'));
    el('tv-trend').appendChild(buildTable(
        [{ key: 'd', label: '날짜' }, { key: 'c', label: '기록 수', num: true }],
        a.series.map((s) => ({ d: s.key, c: fmt(s.count) }))
    ));

    clear(el('tv-mode'));
    const modeTotal = a.espresso + a.drip;
    el('tv-mode').appendChild(buildTable(
        [{ key: 'm', label: '모드' }, { key: 'c', label: '기록 수', num: true }, { key: 'p', label: '비중', num: true }],
        [
            { m: '에스프레소', c: fmt(a.espresso), p: (modeTotal ? Math.round((a.espresso / modeTotal) * 100) : 0) + '%' },
            { m: '핸드드립', c: fmt(a.drip), p: (modeTotal ? Math.round((a.drip / modeTotal) * 100) : 0) + '%' },
        ]
    ));

    clear(el('tv-rating'));
    el('tv-rating').appendChild(buildTable(
        [{ key: 'r', label: '평점' }, { key: 'c', label: '기록 수', num: true }],
        a.ratingCounts.map((c, i) => ({ r: `${i + 1}점`, c: fmt(c) }))
    ));

    clear(el('tv-beans'));
    el('tv-beans').appendChild(buildTable(
        [{ key: 'n', label: '원두' }, { key: 'c', label: '기록 수', num: true }],
        a.beans.map((b) => ({ n: b.name, c: fmt(b.count) }))
    ));

    clear(el('tv-newusers'));
    el('tv-newusers').appendChild(buildTable(
        [{ key: 'd', label: '날짜' }, { key: 'c', label: '신규 사용자', num: true }],
        nu.series.map((s) => ({ d: s.key, c: fmt(s.count) }))
    ));

    clear(el('tv-retention'));
    el('tv-retention').appendChild(buildTable(
        [{ key: 'w', label: '시작 주' }, { key: 'n', label: '유입', num: true }].concat(
            Array.from({ length: RETENTION_HORIZON + 1 }, (_, i) => ({ key: 'w' + i, label: `W${i}`, num: true }))
        ),
        cohorts.filter((c) => c.size > 0).map((c) => {
            const row = { w: c.label, n: fmt(c.size) };
            c.cells.forEach((cell, i) => {
                row['w' + i] = cell ? Math.round(cell.pct * 100) + '%' : '—';
            });
            return row;
        })
    ));

    clear(el('tv-heatmap'));
    el('tv-heatmap').appendChild(buildTable(
        [{ key: 'd', label: '요일' }].concat(
            Array.from({ length: 24 }, (_, h) => ({ key: 'h' + h, label: String(h), num: true }))
        ),
        heat.map((row, dow) => {
            const o = { d: DOW_KO[dow] };
            row.forEach((n, h) => { o['h' + h] = fmt(n); });
            return o;
        })
    ));

    clear(el('tv-dormancy'));
    el('tv-dormancy').appendChild(buildTable(
        [{ key: 's', label: '상태' }, { key: 'u', label: '사용자', num: true }, { key: 'p', label: '비중', num: true }],
        dormancy.map((b) => ({
            s: `${b.label} (${b.hint})`,
            u: fmt(b.users),
            p: (dormancyTotal ? Math.round((b.users / dormancyTotal) * 100) : 0) + '%',
        }))
    ));

    clear(el('tv-rising'));
    el('tv-rising').appendChild(buildTable(
        [
            { key: 'n', label: '원두' }, { key: 'p', label: '직전', num: true },
            { key: 'c', label: '현재', num: true }, { key: 'd', label: '증가', num: true },
            { key: 'r', label: '증가율', num: true },
        ],
        rising.map((b) => ({
            n: b.name, p: fmt(b.prev), c: fmt(b.count),
            d: '+' + fmt(b.delta), r: b.pct === null ? '신규' : Math.round(b.pct * 100) + '%',
        }))
    ));

    clear(el('tv-failing'));
    el('tv-failing').appendChild(buildTable(
        [
            { key: 'n', label: '원두' }, { key: 'f', label: '실패', num: true },
            { key: 't', label: '총 기록', num: true }, { key: 'r', label: '실패율', num: true },
        ],
        failing.map((b) => ({
            n: b.name, f: fmt(b.failed), t: fmt(b.count), r: Math.round(b.rate * 100) + '%',
        }))
    ));

    clear(el('tv-funnel'));
    const funnelTop = a.funnel[0] ? a.funnel[0].users : 0;
    el('tv-funnel').appendChild(buildTable(
        [
            { key: 's', label: '단계' }, { key: 'u', label: '사용자', num: true },
            { key: 'pt', label: '전체 대비', num: true }, { key: 'sp', label: '직전 대비', num: true },
        ],
        a.funnel.map((stage, i) => ({
            s: `${stage.label} (${stage.hint})`,
            u: fmt(stage.users),
            pt: (funnelTop ? Math.round((stage.users / funnelTop) * 100) : 0) + '%',
            sp: i === 0
                ? '—'
                : (a.funnel[i - 1].users ? Math.round((stage.users / a.funnel[i - 1].users) * 100) : 0) + '%',
        }))
    ));

    // 최근 기록 — 앞의 LIST_PREVIEW건만 보이고 펼칠 수 있다.
    renderRecent(el('recent-wrap'), a.recent);

    // 기간과 무관한 카드들 — 데이터가 배경에서 도착하면 각자 다시 그린다.
    renderCommunity();
    renderPush();

    // 어떤 경로로 읽었는지는 숫자를 해석할 때 중요하다 — 반드시 표기한다.
    el('foot').textContent = (timingText() ? timingText() + ' · ' : '') + (isDemo
        ? '데모 데이터 · 실제 Firestore를 조회하지 않았습니다.'
        : useAgg
            ? `집계 문서(stats_daily ${fmt(agg.daily.size)}일 · users ${fmt(agg.users.length)}명)를 읽었습니다. recipes 전체는 내려받지 않습니다.`
            : `Firestore recipes 컬렉션 전체 ${fmt(allRecipes.length)}건을 불러와 브라우저에서 집계했습니다. 집계 문서가 준비되면 이 전체 조회는 사라집니다.`);
}

function renderRecent(wrap, recentRows) {
    clear(wrap);
    // 집계 경로에선 원두 탭을 열 때 따로 받는다(ensureRecent) — 그 전·도중·실패 상태를 알린다.
    if (dataMode === 'aggregate' && !isDemo && recentState !== 'ready') {
        const p = document.createElement('p');
        p.className = 'loading-note';
        p.textContent = recentState === 'error'
            ? '최근 기록을 불러오지 못했습니다. 상단 새로고침으로 다시 시도하세요.'
            : '불러오는 중…';
        wrap.appendChild(p);
        return;
    }
    const rowsShown = expanded.recent ? recentRows : recentRows.slice(0, LIST_PREVIEW);
    wrap.appendChild(buildTable(
        [
            { key: 'd', label: '날짜' }, { key: 'b', label: '원두' }, { key: 'm', label: '모드' },
            { key: 'do', label: '도징', num: true }, { key: 'tp', label: '온도', num: true },
            { key: 'ti', label: '시간', num: true }, { key: 'y', label: '수율', num: true },
            { key: 'r', label: '평점', num: true },
            {
                key: 's', label: '결과',
                // 상태는 색만으로 말하지 않는다 — 칩 안에 항상 글자가 같이 있다
                render: (ok) => {
                    const chip = document.createElement('span');
                    chip.className = 'chip ' + (ok ? 'chip-good' : 'chip-bad');
                    chip.textContent = ok ? '성공' : '실패';
                    return chip;
                },
            },
        ],
        rowsShown.map((r) => {
            const d = new Date(r.date);
            return {
                d: `${dayKey(d).slice(5)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
                b: (r.beanName || '—'),
                m: r.mode === 'espresso' ? '에스프레소' : '핸드드립',
                do: r.dosing != null ? r.dosing + 'g' : '—',
                tp: r.temp != null ? r.temp + '°C' : '—',
                ti: r.time != null ? r.time + 's' : '—',
                y: r.yield != null ? r.yield + 'g' : '—',
                r: r.overallRating != null ? r.overallRating : '—',
                s: r.success === true,
            };
        })
    ));
    appendMoreToggle(wrap, 'recent', recentRows.length, '건', () => renderRecent(wrap, recentRows));
}

/* ──────────────────── 데이터 로딩 (Phase 1) ────────────────────
 *
 * 집계 문서를 먼저 시도하고, 없거나 권한이 없으면 예전 전체 스캔으로 떨어진다.
 * 이 폴백 덕분에 보안 규칙 게시나 백필 전에도 대시보드가 그대로 뜬다.
 */

// 예전 경로. recipes를 통째로 받는다 — 사진(base64)까지 딸려와 무겁다.
async function loadAllRecipes(fb) {
    const snap = await fb.getDocs(fb.collection(fb.db, 'recipes'));
    const out = [];
    snap.forEach((d) => {
        const data = d.data();
        // 받은 뒤 버릴 뿐 전송은 이미 끝났다 — 클라이언트 SDK엔 필드 선택이 없다.
        delete data.imageUrl;
        out.push({ id: d.id, ...data });
    });
    return out;
}

// 집계 경로. 셋 다 작은 문서라 합쳐도 수십 KB 수준이다.
// 집계가 비어 있으면(=아직 백필 전) null을 돌려 폴백을 유도한다.
//
// source='cache'는 지난번에 받아 IndexedDB(Firestore 영속 캐시)에 남은 문서만 읽는다 —
// 네트워크를 기다리지 않아 대시보드를 즉시 그리고, 이어서 'server'로 최신 값을 받아 바꾼다.
//
// ⚠️ 최근 기록(recipes 최신 N건)은 여기서 받지 않는다. 레시피 문서에는 사진이 base64로
// 통째로 들어 있어(문서당 수백 KB) 이 조회 하나가 첫 화면을 몇 MB씩 붙잡고 있었다.
// 최근 기록은 원두 탭을 열 때 따로 받는다(ensureRecent).
async function loadAggregates(fb, source = 'server') {
    const read = source === 'cache' ? fb.getDocsFromCache : fb.getDocs;
    if (typeof read !== 'function') return null;
    try {
        const [dailySnap, usersSnap, beansSnap] = await Promise.all([
            read(fb.collection(fb.db, 'stats_daily')),
            read(fb.collection(fb.db, 'users')),
            read(fb.collection(fb.db, 'stats_beans')),
        ]);

        if (dailySnap.empty || usersSnap.empty) return null;   // 아직 집계가 없다(또는 캐시가 비었다)

        const daily = new Map();
        dailySnap.forEach((d) => daily.set(d.id, d.data()));

        const users = [];
        usersSnap.forEach((d) => users.push({ id: d.id, ...d.data() }));

        const beanNames = new Map();
        beansSnap.forEach((d) => beanNames.set(d.id, (d.data() || {}).name || ''));

        return { daily, users, beanNames, recent: [] };
    } catch (e) {
        // 권한이 없거나 컬렉션이 없다 → 폴백. 대시보드를 막지는 않는다.
        if (source === 'server') console.warn('[Stats] 집계를 읽지 못해 전체 스캔으로 대체합니다.', e);
        return null;
    }
}

// 최근 기록 — 원두 탭을 처음 열 때만 받는다(사진이 딸려 와 무겁다). 집계 경로 전용:
// 전체 스캔 경로에서는 이미 받은 allRecipes에서 뽑는다.
const RECENT_LIMIT = 10;
let recentState = 'idle';   // 'idle' | 'loading' | 'ready' | 'error'
async function ensureRecent() {
    if (isDemo || !fbRef || dataMode !== 'aggregate' || !agg) return;
    if (recentState === 'loading' || recentState === 'ready') return;
    recentState = 'loading';
    renderRecent(el('recent-wrap'), []);
    try {
        const snap = await fbRef.getDocs(fbRef.query(
            fbRef.collection(fbRef.db, 'recipes'), fbRef.orderBy('date', 'desc'), fbRef.limit(RECENT_LIMIT)
        ));
        const recent = [];
        snap.forEach((d) => {
            const data = d.data();
            delete data.imageUrl;   // 받은 뒤 버린다 — 메모리에는 남기지 않는다
            recent.push({ id: d.id, ...data });
        });
        if (agg) agg.recent = recent;
        recentState = 'ready';
    } catch (e) {
        console.warn('[Admin] 최근 기록을 읽지 못했습니다.', e);
        recentState = 'error';
    }
    if (currentSection === 'beans') render();
}

/**
 * 집계 재생성(백필). recipes를 한 번 전부 읽어 stats_daily·users·stats_beans를
 * 처음부터 다시 만든다. 과거 데이터 이관과 정합성 복구를 겸한다 —
 * 삭제 중 집계 갱신이 실패해 원본과 어긋났을 때 되돌리는 수단이기도 하다.
 *
 * 평소 경로에서는 절대 부르지 않는다. 이 버튼을 누를 때만 전체를 읽는다.
 */
async function rebuildAggregates(fb, onProgress) {
    const recipes = await loadAllRecipes(fb);
    onProgress(`기록 ${fmt(recipes.length)}건을 읽었습니다. 집계를 계산합니다…`);

    const daily = new Map();
    const users = new Map();
    const beans = new Map();

    const beanId = (name) => {
        let h = 0x811c9dc5;
        for (let i = 0; i < name.length; i++) {
            h ^= name.charCodeAt(i);
            h = Math.imul(h, 0x01000193) >>> 0;
        }
        return 'b' + h.toString(36);
    };

    for (const r of recipes) {
        const d = new Date(r.date);
        if (isNaN(d) || !r.userId) continue;
        const k = dayKey(d);
        if (!daily.has(k)) daily.set(k, {
            count: 0, espresso: 0, drip: 0, successCount: 0, es: 0, ds: 0,
            ratedCount: 0, uc: {}, bn: {}, bs: {},
        });
        const day = daily.get(k);

        const isEspresso = r.mode === 'espresso';
        day.count += 1;
        if (isEspresso) day.espresso += 1; else day.drip += 1;
        day['h' + d.getHours()] = (day['h' + d.getHours()] || 0) + 1;
        // 필드 구성은 storage.js의 bumpAggregates와 반드시 같아야 한다 —
        // 어긋나면 실시간 집계와 백필 결과가 달라진다.
        if (r.success === true) {
            day.successCount += 1;
            if (isEspresso) day.es += 1; else day.ds += 1;
        }
        const rating = Number(r.overallRating);
        if (Number.isFinite(rating) && rating >= 1 && rating <= 5) {
            day.ratedCount += 1;
            day['rating' + rating] = (day['rating' + rating] || 0) + 1;
        }
        day.uc[r.userId] = (day.uc[r.userId] || 0) + 1;

        const bean = (r.beanName || '').trim();
        if (bean) {
            const id = beanId(bean);
            day.bn[id] = (day.bn[id] || 0) + 1;
            if (r.success === true) day.bs[id] = (day.bs[id] || 0) + 1;
            beans.set(id, bean);
        }

        const u = users.get(r.userId) || { firstSeenAt: r.date, lastSeenAt: r.date, recipeCount: 0 };
        u.recipeCount += 1;
        if (new Date(r.date) < new Date(u.firstSeenAt)) u.firstSeenAt = r.date;
        if (new Date(r.date) > new Date(u.lastSeenAt)) u.lastSeenAt = r.date;
        users.set(r.userId, u);
    }

    // merge:false로 덮어써야 이전 잘못된 값이 남지 않는다(정합성 복구가 목적이므로).
    let written = 0;
    const total = daily.size + users.size + beans.size;
    for (const [k, v] of daily) {
        await fb.setDoc(fb.doc(fb.db, 'stats_daily', k), v);
        onProgress(`집계 기록 중… ${fmt(++written)}/${fmt(total)}`);
    }
    for (const [uid, v] of users) {
        await fb.setDoc(fb.doc(fb.db, 'users', uid), v, { merge: true });
        onProgress(`집계 기록 중… ${fmt(++written)}/${fmt(total)}`);
    }
    for (const [id, name] of beans) {
        await fb.setDoc(fb.doc(fb.db, 'stats_beans', id), { name });
        onProgress(`집계 기록 중… ${fmt(++written)}/${fmt(total)}`);
    }
    return { recipes: recipes.length, days: daily.size, users: users.size, beans: beans.size };
}

/* ────────────────────────── wiring ────────────────────────── */

let wired = false;
function wireUI() {
    // 캐시로 먼저 그린 뒤 서버 데이터로 다시 그릴 때 showDash가 두 번 불릴 수 있다 —
    // 이벤트를 두 번 달면 버튼 한 번에 동작이 두 번 일어난다.
    if (wired) return;
    wired = true;

    el('btn-refresh').addEventListener('click', () => refreshAll());
    el('scan-banner-go').addEventListener('click', () => {
        showSection('ops');
        el('btn-rebuild').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    el('btn-site-check').addEventListener('click', () => checkSites());

    // ── 섹션 탭: 클릭 + 좌우 화살표/Home/End(WAI-ARIA 탭 패턴) ──
    const tablist = el('section-tabs');
    tablist.addEventListener('click', (e) => {
        const tab = e.target.closest('.section-tab');
        if (tab) showSection(tab.dataset.section);
    });
    tablist.addEventListener('keydown', (e) => {
        const tabs = [...tablist.querySelectorAll('.section-tab')];
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        let next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        e.preventDefault();
        next.focus();
        showSection(next.dataset.section);
    });
    window.addEventListener('hashchange', () => {
        const h = (location.hash || '').replace('#', '');
        if (SECTIONS.includes(h) && h !== currentSection) showSection(h);
    });

    // ── 커뮤니티: 처리한 신고 보기 토글 · 새로고침 ──
    el('reports-filter').addEventListener('click', () => {
        showHandledReports = !showHandledReports;
        renderReports();
    });
    el('posts-refresh').addEventListener('click', () => {
        if (isDemo) { setModStatus('데모 모드에서는 새로 불러올 데이터가 없습니다.'); return; }
        setModStatus('');
        refreshCommunity();
    });

    el('range-seg').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-days]');
        if (!btn) return;
        [...el('range-seg').querySelectorAll('button')].forEach((b) =>
            b.setAttribute('aria-pressed', String(b === btn))
        );
        rangeDays = Number(btn.dataset.days);
        render();
    });

    document.querySelectorAll('.card-toggle').forEach((btn) => {
        btn.addEventListener('click', () => {
            // 같은 스타일을 쓰지만 표 토글이 아닌 버튼(집계 재생성)이 섞여 있다.
            if (!btn.dataset.tv) return;
            const tv = el(btn.dataset.tv);
            const chart = tv.previousElementSibling;
            const showTable = !tv.classList.contains('on');
            tv.classList.toggle('on', showTable);
            chart.classList.toggle('off', showTable);
            btn.textContent = showTable ? '차트로 보기' : '표로 보기';
        });
    });

    // ── 사용자 목록 정렬 토글 + 상세 모달 닫기 ──
    const sortBtn = el('users-sort');
    if (sortBtn) {
        sortBtn.addEventListener('click', () => {
            userSort = userSort === 'count' ? 'recent' : 'count';
            sortBtn.textContent = userSort === 'count' ? '기록순' : '최근순';
            renderUsers(el('users-wrap'), sortedUserRows());
        });
    }
    const modal = el('user-modal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target.closest('[data-close]')) closeUserModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeUserModal();
        });
    }

    // 리드 CSV 내보내기
    const leadsExport = el('leads-export');
    if (leadsExport) leadsExport.addEventListener('click', () => exportLeadsCsv(leads));

    // ── 집계 재생성 ──
    // 평소 경로에서 사라진 '전체 읽기'를 여기서만 의도적으로 한 번 수행한다.
    const btnRebuild = el('btn-rebuild');
    if (btnRebuild) {
        btnRebuild.addEventListener('click', async () => {
            const status = el('rebuild-status');
            if (isDemo || !fbRef) {
                status.textContent = '데모 모드에서는 집계를 재생성할 수 없습니다.';
                return;
            }
            btnRebuild.disabled = true;
            const original = btnRebuild.textContent;
            btnRebuild.textContent = '재생성 중…';
            try {
                const r = await rebuildAggregates(fbRef, (msg) => { status.textContent = msg; });
                status.textContent =
                    `완료 — 기록 ${fmt(r.recipes)}건에서 일별 ${fmt(r.days)}일 · 사용자 ${fmt(r.users)}명 · 원두 ${fmt(r.beans)}종을 만들었습니다. 새로고침하면 집계 경로로 열립니다.`;
                // 방금 만든 집계로 즉시 갈아탄다 — 새로고침을 기다릴 필요가 없다.
                agg = await loadAggregates(fbRef);
                if (agg) {
                    dataMode = 'aggregate'; allRecipes = []; recentState = 'idle';
                    el('scan-banner').classList.add('hidden');
                    render();
                    if (currentSection === 'beans') ensureRecent();
                }
            } catch (e) {
                console.error('집계 재생성 실패', e);
                status.textContent =
                    `재생성에 실패했습니다 (${e.code || e.message}). 보안 규칙에서 stats_daily·users·stats_beans 쓰기를 관리자에게 허용해야 합니다.`;
            } finally {
                btnRebuild.disabled = false;
                btnRebuild.textContent = original;
            }
        });
    }

    let t;
    window.addEventListener('resize', () => {
        clearTimeout(t);
        t = setTimeout(render, 160);
    });
}

function showDash() {
    el('gate').classList.add('hidden');
    el('dash').classList.remove('hidden');
    wireUI();
    // 마지막으로 보던 탭(#해시 → localStorage → 개요)을 열고, 그 안에서 render()한다.
    showSection(initialSection());
}

function showGate(title, msg, node) {
    el('dash').classList.add('hidden');
    el('gate').classList.remove('hidden');
    el('gate-title').textContent = title;
    el('gate-msg').textContent = msg;
    if (node) el('gate-msg').appendChild(node);
}

/* ──────────────────── 로딩 시간 · 신선도 · 새로고침 ──────────────────── */

// 어디서 시간이 걸리는지 화면(푸터)에 남긴다 — '느리다'를 숫자로 확인할 수 있게.
// performance.now()는 페이지 이동 시작부터의 경과 시간이다.
const marks = {};
const mark = (k) => { if (!(k in marks)) marks[k] = performance.now(); };
const sec = (ms) => (ms / 1000).toFixed(1) + '초';
function timingText() {
    if (isDemo || !marks.shown) return '';
    const parts = [`첫 화면 ${sec(marks.shown)}`];
    if (marks.fresh && marks.fresh !== marks.shown) parts.push(`최신 데이터 ${sec(marks.fresh)}`);
    const detail = [];
    if (marks.fb) detail.push(`Firebase ${sec(marks.fb)}`);
    if (marks.auth && marks.fb) detail.push(`로그인 확인 +${sec(marks.auth - marks.fb)}`);
    if (marks.fresh && marks.auth) detail.push(`데이터 +${sec(marks.fresh - marks.auth)}`);
    return `불러오기: ${parts.join(' · ')}` + (detail.length ? ` (${detail.join(', ')})` : '');
}

let lastFreshAt = 0;
function setSync(state, msg) {
    const s = el('sync-status');
    s.classList.remove('is-loading', 'is-fresh', 'is-error');
    if (state === 'loading') { s.classList.add('is-loading'); s.textContent = msg || '최신 데이터 받는 중…'; }
    else if (state === 'fresh') { s.classList.add('is-fresh'); lastFreshAt = Date.now(); s.textContent = '방금 갱신'; }
    else if (state === 'error') { s.classList.add('is-error'); s.textContent = msg || '갱신 실패 — 저장된 데이터를 보여주는 중'; }
    else s.textContent = '';
}
// '방금 갱신' → 'N분 전 갱신'으로 흘러가게.
setInterval(() => {
    if (!lastFreshAt || !el('sync-status').classList.contains('is-fresh')) return;
    const mins = Math.floor((Date.now() - lastFreshAt) / 60000);
    el('sync-status').textContent = mins < 1 ? '방금 갱신' : `${mins}분 전 갱신`;
}, 30000);

// 핵심 데이터(집계, 없으면 전체 스캔)를 서버에서 받는다.
async function loadCore(fb) {
    const fresh = await loadAggregates(fb, 'server');
    if (fresh) {
        // 이미 받아 둔 최근 기록은 유지한다(다시 받을지는 아래에서 정한다).
        if (agg && agg.recent && agg.recent.length) fresh.recent = agg.recent;
        agg = fresh;
        dataMode = 'aggregate';
        allRecipes = [];
    } else {
        // 집계가 아직 없거나 권한이 없다 → 예전 전체 스캔으로 떨어진다.
        // 규칙 게시·백필 전에도 대시보드가 멀쩡히 뜨게 하려는 안전망이다.
        dataMode = 'scan';
        agg = null;
        allRecipes = await loadAllRecipes(fb);
    }
    el('scan-banner').classList.toggle('hidden', dataMode !== 'scan');
}

// 리드·방문·커뮤니티·알림 구독 — 보조 카드. 병렬로 받고 도착하면 다시 그린다.
// 규칙에 없거나 권한이 없으면 각자 조용히 비어서 떨어진다.
function loadSecondary(fb) {
    const done = Promise.all([loadLeads(fb), loadVisits(fb)])
        .then(([l, v]) => { leads = l; visits = v; })
        .catch((e) => console.warn('[Admin] 보조 지표를 불러오지 못했습니다.', e))
        .finally(() => { secondaryReady = true; render(); });
    // 커뮤니티 탭 배지가 처리 대기 신고 수를 바로 보이도록 탭을 열기 전에 미리 읽는다.
    refreshCommunity();
    refreshPush();
    return done;
}

// 랜딩의 사회적 증거용 공개 집계. recipes 자체는 비공개라 익명 방문자가 셀 수 없으므로
// 여기서 숫자만 공개 문서에 남긴다. 화면과 무관한 부수 효과라 기다리지 않는다.
function publishLandingCount(fb) {
    const totalCount = dataMode === 'aggregate'
        ? [...agg.daily.values()].reduce((s2, d) => s2 + (Number(d.count) || 0), 0)
        : allRecipes.length;
    fb.setDoc(fb.doc(fb.db, 'public_stats', 'landing'), {
        recipeCount: totalCount,
        updatedAt: new Date().toISOString(),
    }).catch((statErr) => console.warn('public_stats 갱신 실패 (대시보드에는 영향 없음)', statErr));
}

let refreshing = false;
async function refreshAll() {
    if (isDemo || !fbRef || refreshing) return;
    refreshing = true;
    el('btn-refresh').disabled = true;
    setSync('loading');
    try {
        await loadCore(fbRef);
        // 최근 기록도 다시 받게 한다 — 원두 탭이 열려 있으면 바로, 아니면 다음에 열 때.
        if (dataMode === 'aggregate') recentState = 'idle';
        render();
        if (currentSection === 'beans') ensureRecent();
        await loadSecondary(fbRef);
        setSync('fresh');
    } catch (e) {
        console.warn('[Admin] 새로고침 실패', e);
        setSync('error', `갱신 실패 (${e.code || e.message})`);
    } finally {
        refreshing = false;
        el('btn-refresh').disabled = false;
    }
}

/* ────────────────────────── boot ────────────────────────── */

if (isDemo) {
    allRecipes = makeDemoRecipes();
    leads = makeDemoLeads();
    visits = makeDemoVisits();
    community = makeDemoCommunity();
    push = makeDemoPush();
    secondaryReady = true;
    el('demo-banner').classList.remove('hidden');
    el('who').textContent = '데모 모드';
    el('btn-logout').classList.add('hidden');
    el('btn-refresh').classList.add('hidden');
    showDash();
} else {
    // 처음엔 로그인 화면이 아니라 '여는 중'을 보인다 — Firebase를 받고 로그인 상태를 확인하기
    // 전에 로그인 버튼이 번쩍이면 '로그인이 풀렸나' 하고 오해한다.
    el('gate').classList.remove('hidden');

    import('./firebase-config.js')
        .then((fb) => {
            fbRef = fb;
            mark('fb');
            el('btn-login').addEventListener('click', async () => {
                try {
                    await fb.signInWithPopup(fb.auth, fb.googleProvider);
                } catch (err) {
                    if (err.code !== 'auth/popup-closed-by-user') {
                        el('gate-err').textContent = '로그인 실패: ' + err.message;
                        el('gate-err').classList.remove('hidden');
                    }
                }
            });

            const signOut = async () => {
                await fb.signOut(fb.auth);
                location.reload();
            };
            el('btn-logout').addEventListener('click', signOut);
            el('btn-signout-gate').addEventListener('click', signOut);

            fb.onAuthStateChanged(fb.auth, async (user) => {
                el('gate-progress').classList.add('hidden');
                if (!user) {
                    el('btn-login').classList.remove('hidden');
                    el('btn-signout-gate').classList.add('hidden');
                    showGate('관리자 로그인', '이 페이지는 서비스 운영 지표를 봅니다. 관리자 계정으로 로그인해주세요.');
                    return;
                }

                // 화면 가리기용 확인. 진짜 차단은 Firestore 규칙이 한다.
                if (!isAdminUser(user)) {
                    showGate('접근 권한이 없습니다', '관리자로 등록된 계정이 아닙니다. 현재 로그인한 계정은 ');
                    const code = document.createElement('code');
                    code.textContent = user.email || user.uid;
                    el('gate-msg').appendChild(code);
                    el('gate-msg').appendChild(document.createTextNode(' 입니다.'));
                    // 로그인은 됐지만 권한이 없는 상태 — 계정을 바꿀 길을 열어둔다
                    el('btn-signout-gate').classList.remove('hidden');
                    el('btn-login').classList.add('hidden');
                    return;
                }

                mark('auth');
                el('who').textContent = user.email || user.uid;
                el('btn-login').classList.add('hidden');
                el('btn-signout-gate').classList.add('hidden');

                // ① 지난번 데이터로 즉시 그린다 — Firestore 영속 캐시(IndexedDB)에서 네트워크 없이.
                //    처음 여는 기기면 캐시가 비어 있어 건너뛴다.
                let shown = false;
                const cached = await loadAggregates(fb, 'cache');
                if (cached) {
                    agg = cached;
                    dataMode = 'aggregate';
                    allRecipes = [];
                    mark('shown');
                    showDash();
                    shown = true;
                    setSync('loading', '저장된 데이터 표시 중 · 최신 데이터 받는 중…');
                } else {
                    showGate('불러오는 중…', '운영 지표를 가져오고 있습니다.');
                    el('gate-progress').classList.remove('hidden');
                    setSync('loading');
                }

                // ② 서버에서 최신 값을 받아 바꾼다.
                try {
                    await loadCore(fb);
                    mark('fresh');
                    if (!shown) { mark('shown'); showDash(); shown = true; }
                    else render();
                    if (currentSection === 'beans') ensureRecent();
                    loadSecondary(fb).finally(() => setSync('fresh'));
                    publishLandingCount(fb);
                } catch (err) {
                    if (shown) {
                        // 저장된 데이터로는 이미 보이고 있다 — 화면을 지우지 않고 알리기만 한다.
                        setSync('error', `갱신 실패 (${err.code || err.message}) — 저장된 데이터를 보여주는 중`);
                        loadSecondary(fb);
                        return;
                    }
                    const hint = document.createElement('code');
                    hint.textContent = user.uid;
                    showGate(
                        '데이터를 불러오지 못했습니다',
                        `Firestore 조회가 거부됐습니다 (${err.code || err.message}). 보안 규칙에서 관리자에게 recipes 전체 읽기를 허용해야 합니다. 현재 UID는 `
                    );
                    el('gate-msg').appendChild(hint);
                    el('gate-msg').appendChild(document.createTextNode(' 입니다. ADMIN.md를 참고하세요.'));
                    el('gate-progress').classList.add('hidden');
                    // 로딩 중에 감췄던 버튼을 되살린다 — 실패 화면에 빠져나갈 길이 없으면 안 된다.
                    el('btn-login').classList.remove('hidden');
                    el('btn-signout-gate').classList.remove('hidden');
                }
            });
        })
        .catch(() => {
            el('gate-progress').classList.add('hidden');
            showGate('Firebase를 불러오지 못했습니다', '네트워크를 확인하거나 데모 모드로 확인해보세요.');
        });
}

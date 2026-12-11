// storage.js
import {
    db,
    collection,
    addDoc,
    getDocs,
    query,
    where,
    doc,
    deleteDoc,
    updateDoc,
    getDoc,
    setDoc,
    increment
} from "./firebase-config.js";

// Firestore 읽기(getDocs 등)는 연결이 끊겨도 에러 없이 '멈추는(hang)' 경우가 있다
// (오프라인·불안정망). 그러면 await가 영원히 안 끝나 호출부가 "Loading…"에 갇힌다
// (로그북에서 실제 보고된 증상). 타임아웃을 걸어 멈춤을 reject로 바꿔, 호출부의
// 실패 처리(null → 재시도 UI)가 뜨게 한다. 성공하면 타이머를 즉시 정리한다.
function withTimeout(promise, ms = 12000) {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// ── 집계 (docs/admin-roadmap.md Phase 1) ────────────────────────────────
// 관리자 대시보드가 recipes 컬렉션을 통째로 내려받던 구조를 대체한다. 사진이
// base64로 문서에 들어 있어 기록이 쌓이면 한 번 여는 데 수백 MB가 나갔다.
// 저장·삭제 시점에 카운터를 올려두면 대시보드는 이 작은 문서들만 읽으면 된다.
//
// 집계는 부가 기능이다 — 실패해도 레시피 저장/삭제 자체는 성공으로 유지한다.
// track()이 절대 throw하지 않는 것과 같은 태도다.

const dayKeyOf = (iso) => {
    const d = new Date(iso);
    if (isNaN(d)) return null;
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// 원두 이름은 사용자 입력이라 문서 ID로 바로 쓸 수 없다(/ . # $ [ ] 금지, 길이 제한).
// FNV-1a로 짧고 안정적인 ID를 만들고, 사람이 읽을 이름은 문서 안에 따로 담는다.
const beanDocId = (name) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < name.length; i++) {
        h ^= name.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return 'b' + h.toString(36);
};

/**
 * 레시피 1건이 추가(+1)되거나 삭제(-1)될 때 집계를 갱신한다.
 * @param {Object} recipe 레시피(‑1일 때도 원본 필드가 필요하다)
 * @param {string} uid
 * @param {1|-1} delta
 */
async function bumpAggregates(recipe, uid, delta, profile) {
    const key = dayKeyOf(recipe && recipe.date);
    if (!key || !uid) return;

    const espresso = recipe.mode === 'espresso';
    const rating = Number(recipe.overallRating);
    const rated = Number.isFinite(rating) && rating >= 1 && rating <= 5;
    const hour = new Date(recipe.date).getHours();

    // 일별 집계 — 전부 increment라 원자적이고 읽기가 필요 없다.
    //
    // uc(사용자별)·bn(원두별) 맵을 같이 두는 이유: 이게 없으면 대시보드에서
    // '기간 내 사용자 수'와 '기간 내 퍼널·원두 TOP'을 만들 수 없어, 집계로 옮기는
    // 순간 그 카드들이 생애 기준으로 바뀌어버린다. 맵을 두면 기간 스코프가 유지된다.
    // 하루치 항목 수는 그날 활동한 사용자/원두 수라 문서 1MB 한도에 여유가 크다.
    const daily = {
        count: increment(delta),
        [espresso ? 'espresso' : 'drip']: increment(delta),
        ['h' + hour]: increment(delta),
        uc: { [uid]: increment(delta) },
    };
    // 성공은 총계(successCount)뿐 아니라 모드별(es/ds)·원두별(bs)로도 쪼갠다.
    // 총계만 있으면 "어떤 원두·모드에서 실패가 잦은가"를 만들 수 없다 — 그게
    // 가이드 콘텐츠 소재이자 제휴 판단 근거다. (docs/admin-roadmap.md Phase 2)
    if (recipe.success === true) {
        daily.successCount = increment(delta);
        daily[espresso ? 'es' : 'ds'] = increment(delta);
    }
    if (rated) {
        daily.ratedCount = increment(delta);
        daily['rating' + rating] = increment(delta);
    }
    const beanName = (recipe.beanName || '').trim();
    if (beanName) {
        const bid = beanDocId(beanName);
        daily.bn = { [bid]: increment(delta) };
        if (recipe.success === true) daily.bs = { [bid]: increment(delta) };
    }

    await setDoc(doc(db, 'stats_daily', key), daily, { merge: true });

    // 사용자 집계 — firstSeenAt은 처음 한 번만 쓴다. 같은 사용자가 동시에 두 건을
    // 저장해 둘 다 '없음'으로 읽는 경쟁은 이론상 가능하지만, 그래도 거의 같은
    // 시각이 두 번 써질 뿐이라 무해하다(recipeCount는 increment라 영향 없다).
    const userRef = doc(db, 'users', uid);
    const patch = { lastSeenAt: new Date().toISOString(), recipeCount: increment(delta) };
    // 이름/이메일은 본인이 자기 users 문서에 쓰는 것이라 규칙 변경이 필요 없다.
    // 제공자가 값을 준 경우에만 남기고, 빈 값으로 기존 값을 덮어쓰지 않는다.
    if (profile) {
        if (profile.displayName) patch.displayName = profile.displayName;
        if (profile.email) patch.email = profile.email;
    }
    if (delta > 0) {
        const snap = await getDoc(userRef);
        if (!snap.exists() || !snap.data().firstSeenAt) {
            // 가입일 필드가 없어 지금까지 '첫 기록일'을 프록시로 썼다. 이제 실제로 남긴다.
            patch.firstSeenAt = recipe.date || new Date().toISOString();
        }
    }
    await setDoc(userRef, patch, { merge: true });

    // 원두 이름 사전 — 위 bn 맵은 ID만 담으므로 사람이 읽을 이름을 여기서 찾는다.
    // 이름이 비어 있으면 만들지 않는다(빈 이름 문서가 생기면 TOP 목록이 더러워진다).
    if (beanName) {
        await setDoc(doc(db, 'stats_beans', beanDocId(beanName)),
            { name: beanName }, { merge: true });
    }
}

// 집계 실패가 본 기능을 끌고 내려가지 않게 감싼다.
async function bumpAggregatesSafe(recipe, uid, delta, profile) {
    try {
        await bumpAggregates(recipe, uid, delta, profile);
    } catch (e) {
        console.warn('[Stats] 집계 갱신 실패 — 기록 자체는 정상 처리됐습니다.', e);
    }
}

// getRecipes()의 두 경로(Firestore·localStorage)가 같은 순서를 내도록 하나로 둔다.
// 로컬 배열에는 null 같은 깨진 항목이 섞일 수 있어 a/b가 비어 있어도 던지지 않게 한다
// (던지면 getRecipes가 읽기 실패 null로 떨어져 로그북 전체가 "불러오기 실패"가 된다).
const byDateDesc = (a, b) => new Date(b && b.date) - new Date(a && a.date);

const CoffeeNotesStorage = {
    KEY: 'coffeeRecipes',
    currentUser: null,

    setCurrentUser(user) {
        this.currentUser = user;
    },

    // 관리자 대시보드에서 uid 대신 사람이 알아볼 이름/이메일로 보이게 하려고
    // 집계에 함께 넘긴다. 값이 없으면(제공자가 안 준 경우) null.
    _profile() {
        const u = this.currentUser;
        if (!u) return null;
        return { displayName: u.displayName || '', email: u.email || '' };
    },

    /**
     * 레시피 목록을 읽어온다.
     *
     * 반환값 규약이 중요하다:
     *   - 배열  → 성공. 빈 배열은 "기록이 정말 없다"는 뜻.
     *   - null  → 읽기 실패(네트워크·권한·손상된 저장소).
     *
     * 예전에는 실패도 []를 돌려줬다. 그래서 일시적인 네트워크 오류가 로그북에
     * "아직 기록된 레시피가 없습니다"로 표시되고 배지가 0으로 떨어져서,
     * 사용자에게는 기록이 전부 사라진 것처럼 보였다. 호출부가 두 경우를
     * 다르게 처리할 수 있어야 한다.
     */
    async getRecipes() {
        // If logged in, get from Firestore
        if (this.currentUser) {
            try {
                const q = query(collection(db, "recipes"), where("userId", "==", this.currentUser.uid));
                // 타임아웃으로 감싼다 — getDocs가 멈추면 "Loading…" 무한 대신 아래 catch로
                // 떨어져 null을 반환하고, 로그북이 "불러오기 실패 + 재시도"를 보여준다.
                const querySnapshot = await withTimeout(getDocs(q), 12000);
                const recipes = [];
                querySnapshot.forEach((doc) => {
                    recipes.push({ id: doc.id, ...doc.data() });
                });
                return recipes.sort(byDateDesc);
            } catch (e) {
                console.error("Error getting recipes from Firestore", e);
                return null; // 실패 — "기록 없음"과 구분되어야 한다
            }
        }

        // Fallback to localStorage
        try {
            const recipesString = localStorage.getItem(this.KEY);
            const recipes = recipesString ? JSON.parse(recipesString) : [];
            // 값이 있는데 배열이 아니면 손상된 저장소다 — 빈 목록이 아니라 실패다.
            if (!Array.isArray(recipes)) return null;
            // 저장소는 saveRecipe가 push로 쌓아 오래된 순이다. Firestore 경로와 같은
            // 최신순으로 돌려준다 — 안 그러면 게스트 로그북은 오래된 것부터 나오고,
            // 공유 링크로 방금 가져온 레시피가 맨 아래에 붙는다. 쓰기 경로는
            // _localRecipesForWrite()를 쓰므로 저장 순서는 그대로 둔다.
            return recipes.sort(byDateDesc);
        } catch (e) {
            console.error("Error getting recipes from localStorage", e);
            return null; // 실패 — "기록 없음"과 구분되어야 한다
        }
    },

    // 게스트 쓰기 경로용. getRecipes()는 실패를 null로 알리지만 쓰기 경로는
    // 항상 배열이 필요하다(null.push는 던진다). 저장소가 손상됐으면 빈 배열로
    // 시작한다 — 읽을 수 없는 값을 보존해봐야 쓸 수 없고, 새 기록은 저장돼야 한다.
    _localRecipesForWrite() {
        try {
            const s = localStorage.getItem(this.KEY);
            const parsed = s ? JSON.parse(s) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            console.error("Local store unreadable; starting a fresh list", e);
            return [];
        }
    },

    // How many recipes the (not-logged-in) visitor has stored on this device.
    // Used to gate the free guest trial before requiring login.
    getLocalRecipeCount() {
        try {
            const recipesString = localStorage.getItem(this.KEY);
            const recipes = recipesString ? JSON.parse(recipesString) : [];
            return Array.isArray(recipes) ? recipes.length : 0;
        } catch (e) {
            return 0;
        }
    },

    // Move any recipes saved as a guest (localStorage) into the now-logged-in
    // user's cloud account, then clear local. Lets a trial recipe follow the
    // customer into their account on sign-up. Idempotent: a no-op once local
    // is empty, and guarded against concurrent runs from multiple auth events.
    async migrateLocalToCloud() {
        if (!this.currentUser || this._migrating) return 0;
        this._migrating = true;
        try {
            let local = [];
            try {
                const s = localStorage.getItem(this.KEY);
                local = s ? JSON.parse(s) : [];
            } catch (e) { local = []; }
            if (!Array.isArray(local) || local.length === 0) return 0;

            let migrated = 0;
            for (const r of local) {
                try {
                    const data = { ...r, userId: this.currentUser.uid, updatedAt: new Date().toISOString() };
                    delete data.id; // Firestore assigns its own id
                    await addDoc(collection(db, "recipes"), data);
                    await bumpAggregatesSafe(data, this.currentUser.uid, 1, this._profile());
                    migrated++;
                } catch (e) {
                    console.error("Error migrating local recipe to cloud", e);
                }
            }
            // Only clear local once every recipe moved, so a partial failure
            // never loses the customer's data.
            if (migrated === local.length) {
                try { localStorage.removeItem(this.KEY); } catch (e) { /* ignore */ }
            }
            return migrated;
        } finally {
            this._migrating = false;
        }
    },

    async saveRecipe(recipe) {
        // If logged in, save to Firestore
        if (this.currentUser) {
            try {
                const recipeData = {
                    ...recipe,
                    userId: this.currentUser.uid,
                    updatedAt: new Date().toISOString()
                };
                // Remove local id if it exists, Firestore will generate one
                delete recipeData.id;
                const docRef = await addDoc(collection(db, "recipes"), recipeData);
                await bumpAggregatesSafe(recipeData, this.currentUser.uid, 1, this._profile());
                return docRef.id;
            } catch (e) {
                console.error("Error saving recipe to Firestore", e);
                alert("Firestore 저장 실패: " + e.message);
                return false;
            }
        }

        // Save to localStorage
        const recipes = this._localRecipesForWrite();
        if (!recipe.id) {
            recipe.id = Date.now().toString();
        }
        recipes.push(recipe);
        try {
            localStorage.setItem(this.KEY, JSON.stringify(recipes));
            return true;
        } catch (e) {
            console.error("Error saving recipe to localStorage", e);
            return false;
        }
    },

    async deleteRecipe(id) {
        if (this.currentUser) {
            try {
                // 지우기 전에 원본을 읽어둔다 — 어떤 날짜·모드·평점의 카운터를 내려야
                // 하는지는 문서 안에만 있다. 이걸 안 하면 집계가 원본과 어긋난다.
                // (읽기에 실패해도 삭제는 진행한다. 집계 표류는 '집계 재생성'으로 복구된다.)
                let prior = null;
                try {
                    const snap = await getDoc(doc(db, "recipes", id));
                    if (snap.exists()) prior = snap.data();
                } catch (e) {
                    console.warn('[Stats] 삭제 전 원본을 읽지 못했습니다. 집계가 어긋날 수 있습니다.', e);
                }

                await deleteDoc(doc(db, "recipes", id));
                if (prior) await bumpAggregatesSafe(prior, this.currentUser.uid, -1, this._profile());
                return true;
            } catch (e) {
                console.error("Error deleting recipe from Firestore", e);
                return false;
            }
        }

        let recipes = this._localRecipesForWrite();
        const initialLength = recipes.length;
        recipes = recipes.filter(recipe => recipe.id !== id);
        if (recipes.length < initialLength) {
            try {
                localStorage.setItem(this.KEY, JSON.stringify(recipes));
                return true;
            } catch (e) {
                console.error("Error deleting recipe from localStorage", e);
                return false;
            }
        }
        return false;
    },

    async updateRecipe(updatedRecipe) {
        if (this.currentUser) {
            try {
                const recipeRef = doc(db, "recipes", updatedRecipe.id);
                const recipeData = { ...updatedRecipe };
                delete recipeData.id; // Don't save the id inside the document
                await updateDoc(recipeRef, recipeData);
                return true;
            } catch (e) {
                console.error("Error updating recipe in Firestore", e);
                return false;
            }
        }

        let recipes = this._localRecipesForWrite();
        let updated = false;
        recipes = recipes.map(recipe => {
            if (recipe.id === updatedRecipe.id) {
                updated = true;
                return updatedRecipe;
            }
            return recipe;
        });
        if (updated) {
            try {
                localStorage.setItem(this.KEY, JSON.stringify(recipes));
                return true;
            } catch (e) {
                console.error("Error updating recipe in localStorage", e);
                return false;
            }
        }
        return false;
    },

    // Helper to get unique bean names for "Opened" status
    async getRecentBeans() {
        const recipes = (await this.getRecipes()) || [];
        const beans = recipes
            .filter(r => r.beanName)
            .map(r => r.beanName);
        return [...new Set(beans)].slice(0, 10); // Return top 10 unique recent beans
    }
};

// ── 언어 선택 유지 ──────────────────────────────────────────────────────
// 레시피를 저장하면 logbook.html로 페이지가 통째로 넘어간다. 언어가 JS 변수에만
// 있으면 그 순간 초기값(en)으로 돌아가, 한국어로 쓰던 사람이 저장하자마자 영어
// 화면을 만나게 된다. 그래서 선택을 기기에 남긴다.
//
// app.html·logbook.html 두 곳이 같은 값을 읽고 써야 하므로 여기 둔다 —
// 양쪽이 이미 이 모듈을 가져다 쓴다. 키가 갈라지면 유지가 깨진다.
const LANG_KEY = 'nmcLang';
const SUPPORTED_LANGS = ['en', 'ko', 'ja', 'zh'];

// 시크릿 모드·저장소 차단 환경에서는 접근 자체가 throw한다. 언어 때문에
// 앱이 멎어선 안 되므로 삼키고 기본값으로 간다.
export function loadLang(fallback = 'en') {
    try {
        const saved = localStorage.getItem(LANG_KEY);
        return SUPPORTED_LANGS.includes(saved) ? saved : fallback;
    } catch (e) {
        return fallback;
    }
}

export function saveLang(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    try {
        localStorage.setItem(LANG_KEY, lang);
    } catch (e) { /* 저장 못 해도 이번 세션 동안은 정상 동작한다 */ }
}

export default CoffeeNotesStorage;

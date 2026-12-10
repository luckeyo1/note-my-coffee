// "하루" street-ink cut: the same cat (same skeleton and pose API as character.js), redrawn in the
// monoline street-illustration manner: one heavy ink line, flat paper-white fur with ink points, small deadpan
// half-lidded eyes, a few spot colours, riso-like speckle and a die-cut sticker edge.
// Usage: const c = CharacterInk(svgEl, { outfit: 'stripe' }); c.pose({ ... })  (pose keys as in character.js)
// Outfits: stripe (black beanie + Breton tee + cobalt apron), sweat (orange cap + halftone sweatshirt + app sticker),
//          chore (cobalt bucket hat + ink chore jacket + orange tee).
// Coordinates: viewBox -100 0 800 1600; head centre (300, 330), shoulders (240, 450) / (360, 450).
// Signature: the ink coffee-bean mark (forehead, or the hat's label), the two-lobed muzzle, the app's mark on the
// outfit or mug. Deliberately not: a black cat with a white face mask, big white eyes, a grin from ear to ear,
// brand logos or lettering from any real label.
(function () {
  const INK = '#1C1916', PAPER = '#FFFDF7', ORANGE = '#EE6A35', COBALT = '#2F5BD0', CLAY = '#B4532A', TONGUE = '#EE6A35';
  const OUTFITS = {
    stripe: { name: '비니 + 스트라이프 티 + 코발트 앞치마' },
    sweat: { name: '캡 + 하프톤 스웨트셔츠' },
    chore: { name: '버킷햇 + 초어재킷' },
  };

  function tube(S, H, bend) {
    const dx = H[0] - S[0], dy = H[1] - S[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const c1 = [S[0] + dx * 0.33 + nx * bend, S[1] + dy * 0.33 + ny * bend];
    const c2 = [S[0] + dx * 0.7 + nx * bend, S[1] + dy * 0.7 + ny * bend];
    return { d: `M ${S[0]} ${S[1]} C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${H[0]} ${H[1]}`, c1, c2, L };
  }
  function tail(P0, P1, P2, P3, t0) {
    const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const a = L(P0, P1, t0), b = L(P1, P2, t0), c = L(P2, P3, t0), d = L(a, b, t0), e = L(b, c, t0), f = L(d, e, t0);
    return `M ${f[0]} ${f[1]} C ${e[0]} ${e[1]} ${c[0]} ${c[1]} ${P3[0]} ${P3[1]}`;
  }

  const EYE = { L: 238, R: 362, cy: 322, r: 28 };

  function markup(o) {
    const W = o.line || 11, uid = 'k' + Math.random().toString(36).slice(2, 7), out = o.outfit || 'stripe';
    const O = `stroke="${INK}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"`;
    const HEAD = 'M 300 176 C 408 176, 488 232, 494 326 C 500 420, 428 494, 300 496 C 172 494, 100 420, 106 326 C 112 232, 192 176, 300 176 Z';
    const TORSO = 'M 222 466 C 166 492, 132 590, 130 760 L 114 1600 L 486 1600 L 470 760 C 468 590, 434 492, 378 466 Z';
    const ear = `<path d="M 124 300 C 112 226, 120 156, 146 116 C 156 101, 174 100, 186 110 C 222 140, 252 170, 274 202 Z" fill="${INK}" ${O}/>
        <path d="M 156 250 C 152 206, 158 170, 170 150" fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round"/>`;
    // the app's mark (a drop with a crease), used on the mug and the outfit
    const mark = (fill, line) => `<path d="M 0 -14 C 13 -14 19 -3 19 7 C 19 18 11 25 0 36 C -11 25 -19 18 -19 7 C -19 -3 -13 -14 0 -14 Z" fill="${fill}"/>
          <path d="M 0 2 C -3 14 3 24 0 36" fill="none" stroke="${line}" stroke-width="4"/>`;
    const bean = (x, y, s, rot, fill = INK, line = PAPER) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
          <ellipse rx="28" ry="18" fill="${fill}"/>
          <path d="M -20 -5 C -7 -1, 6 4, 20 5" fill="none" stroke="${line}" stroke-width="5" stroke-linecap="round"/></g>`;
    const eye = (side) => {
      const x = EYE[side], { cy, r } = EYE;
      return `<g class="eye" data-x="${x}"><g class="lid">
          <circle cx="${x}" cy="${cy}" r="${r}" fill="${PAPER}"/>
          <g clip-path="url(#${uid}e${side})">
            <circle class="pupil" cx="${x}" cy="${cy + 6}" r="11" fill="${INK}"/>
            <rect class="lidfill" x="${x - r - 4}" y="${cy - r - 4}" width="${2 * r + 8}" height="0" fill="${PAPER}"/>
            <path class="lidline" d="M ${x - r - 4} ${cy} L ${x + r + 4} ${cy}" stroke="${INK}" stroke-width="8"/>
          </g>
          <circle cx="${x}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="8"/>
        </g></g>`;
    };
    const mug = (cls) => `
        <g class="${cls}" visibility="hidden"><g class="mug-flip">
          <path d="M -40 -24 C -86 -24 -86 26 -38 26" fill="none" stroke="${INK}" stroke-width="${14 + W}" stroke-linecap="round"/>
          <path d="M -40 -24 C -86 -24 -86 26 -38 26" fill="none" stroke="${PAPER}" stroke-width="10" stroke-linecap="round"/>
          <path d="M -46 -48 L 46 -48 L 41 44 Q 0 54 -41 44 Z" fill="${PAPER}" ${O}/>
          <ellipse cx="0" cy="-48" rx="46" ry="11" fill="${INK}" ${O}/>
          <g transform="translate(0 4) scale(.95)">${mark(CLAY, PAPER)}</g>
          <g class="steam" visibility="hidden" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round">
            <path d="M -14 -66 C -30 -82 0 -94 -14 -112"/><path d="M 16 -62 C 0 -78 30 -90 16 -108"/>
          </g>
        </g></g>`;
    // paw: plain paper mitten with two toe lines
    const paw = (id) => `
        <g id="${id}">
          <circle r="31" fill="${PAPER}" ${O}/>
          <path d="M -11 32 L -10 17 M 11 32 L 10 17" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
        </g>`;
    const stripes = (x0, x1, y0, y1, step, h) => {
      let s = '';
      for (let y = y0; y < y1; y += step) s += `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="${INK}"/>`;
      return s;
    };

    // ---- outfit pieces ----
    let torsoFill = PAPER, torsoInner = '', clothes = '', hat = bean(300, 230, 1, -14), sleeve;
    if (out === 'stripe') {
      torsoInner = stripes(100, 500, 520, 1600, 48, 22);
      sleeve = { base: PAPER, dash: INK, dashArray: '22 26' };
      clothes = `
        <path d="M 230 470 C 252 510, 348 510, 370 470" fill="none" ${O}/>
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${INK}" stroke-width="${12 + W * 2}" stroke-linecap="round"/>
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${COBALT}" stroke-width="12" stroke-linecap="round"/>
        <path d="M 212 600 L 388 600 L 394 760 C 432 768, 460 800, 462 860 L 466 1600 L 134 1600 L 138 860 C 140 800, 168 768, 206 760 Z" fill="${COBALT}" ${O}/>
        <path d="M 236 820 L 364 820 L 360 916 L 240 916 Z" fill="none" ${O}/>
        <path d="M 300 820 L 300 916" stroke="${INK}" stroke-width="7"/>
        <g transform="translate(300 690)"><circle r="34" fill="${PAPER}" ${O}/><g transform="translate(0 -9) scale(.95)">${mark(INK, PAPER)}</g></g>`;
      hat = `
        <path d="M 164 228 C 164 118, 436 118, 436 228 Z" fill="${INK}" ${O}/>
        <g stroke="${PAPER}" stroke-width="5" stroke-linecap="round">${[212, 256, 300, 344, 388].map((x) => `<path d="M ${x} ${160 + Math.abs(x - 300) * 0.3} L ${x} 206"/>`).join('')}</g>
        <path d="M 150 206 Q 300 190 450 206 L 452 256 Q 300 240 148 256 Z" fill="${INK}" ${O}/>
        <path d="M 156 210 Q 300 195 444 210" fill="none" stroke="${PAPER}" stroke-width="5"/>
        <g stroke="${PAPER}" stroke-width="4" stroke-opacity=".9">${[176, 202, 228, 372, 398, 424].map((x) => { const dy = (x < 300 ? x - 150 : 450 - x) * 0.1; return `<path d="M ${x} ${214 - dy} L ${x} ${248 - dy}"/>`; }).join('')}</g>
        <rect x="258" y="202" width="84" height="44" rx="6" fill="${ORANGE}" stroke="${INK}" stroke-width="6"/>
        ${bean(300, 224, 0.62, -8)}`;
    } else if (out === 'sweat') {
      torsoFill = `url(#${uid}ht)`;
      sleeve = { base: `url(#${uid}ht)` };
      clothes = `
        <path d="M 214 474 C 236 528, 364 528, 386 474 L 394 492 C 372 552, 228 552, 206 492 Z" fill="${PAPER}" ${O}/>
        <g stroke="${INK}" stroke-width="4">${[236, 262, 288, 314, 340, 366].map((x) => `<path d="M ${x} ${500 + (x < 300 ? 300 - x : x - 300) * -0.12 + 6} L ${x} ${526 + (x < 300 ? 300 - x : x - 300) * -0.2}"/>`).join('')}</g>
        <g transform="translate(362 640) rotate(8)">
          <rect x="-58" y="-42" width="116" height="84" rx="12" fill="${PAPER}" ${O}/>
          <g transform="translate(-24 -6) scale(1.05)">${mark(CLAY, PAPER)}</g>
          <path d="M 4 -14 L 38 -14 M 4 4 L 38 4 M 4 22 L 28 22" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
        </g>
        <path d="M 300 560 L 300 1600" stroke="${INK}" stroke-width="5" stroke-opacity=".35"/>`;
      hat = `
        <path d="M 172 240 C 172 120, 428 120, 428 240 Z" fill="${ORANGE}" ${O}/>
        <path d="M 300 152 L 300 232 M 236 160 C 222 190, 220 214, 224 236 M 364 160 C 378 190, 380 214, 376 236" fill="none" stroke="${INK}" stroke-width="6"/>
        <ellipse cx="300" cy="152" rx="13" ry="8" fill="${INK}"/>
        <path d="M 160 236 C 200 214, 400 214, 440 236 C 450 268, 380 284, 300 284 C 220 284, 150 268, 160 236 Z" fill="${INK}" ${O}/>
        <path d="M 182 246 C 230 232, 370 232, 418 246" fill="none" stroke="${PAPER}" stroke-width="4" stroke-dasharray="9 8"/>
        <rect x="266" y="168" width="68" height="44" rx="8" fill="${PAPER}" stroke="${INK}" stroke-width="6"/>
        ${bean(300, 190, 0.6, -8)}`;
    } else { // chore
      torsoFill = INK;
      torsoInner = `<path d="M 200 470 L 300 560 L 400 470 Z" fill="${ORANGE}"/>`;
      sleeve = { base: INK, keyline: true };
      const pocket = (x) => `<g transform="translate(${x} 650)">
          <path d="M -42 -34 L 42 -34 L 42 34 Q 0 44 -42 34 Z" fill="none" stroke="${PAPER}" stroke-width="4"/>
          <path d="M -42 -34 L 42 -34 L 42 -12 L -42 -12 Z" fill="none" stroke="${PAPER}" stroke-width="4"/>
          <path d="M -34 24 Q 0 32 34 24" fill="none" stroke="${PAPER}" stroke-width="3" stroke-dasharray="6 6"/></g>`;
      clothes = `
        <path d="M 212 488 L 300 566 L 388 488" fill="none" stroke="${PAPER}" stroke-width="4"/>
        <path d="M 300 566 L 300 1600" stroke="${PAPER}" stroke-width="4"/>
        <path d="M 312 566 L 312 1600" stroke="${PAPER}" stroke-width="3" stroke-dasharray="7 7"/>
        ${[620, 720, 820].map((y) => `<circle cx="300" cy="${y}" r="9" fill="${PAPER}"/>`).join('')}
        ${pocket(226)}${pocket(374)}
        <path d="M 226 468 L 300 560 L 246 590 L 194 498 Z" fill="${ORANGE}" ${O}/>
        <path d="M 374 468 L 300 560 L 354 590 L 406 498 Z" fill="${ORANGE}" ${O}/>
        <g stroke="${INK}" stroke-width="3.5" stroke-opacity=".75">${[0, 1, 2, 3].map((i) => `<path d="M ${214 + i * 12} ${496 + i * 6} L ${242 + i * 12} ${474 + i * 22}"/><path d="M ${386 - i * 12} ${496 + i * 6} L ${358 - i * 12} ${474 + i * 22}"/>`).join('')}</g>
        <g transform="translate(374 640)"><circle r="22" fill="${PAPER}" stroke="${INK}" stroke-width="5"/><g transform="translate(0 -6) scale(.62)">${mark(CLAY, PAPER)}</g></g>`;
      hat = `
        <path d="M 184 222 C 184 104, 416 104, 416 222 Z" fill="${COBALT}" ${O}/>
        <path d="M 186 200 L 414 200" stroke="${INK}" stroke-width="16"/>
        <path d="M 126 234 C 168 200, 432 200, 474 234 C 488 270, 112 270, 126 234 Z" fill="${COBALT}" ${O}/>
        <path d="M 150 238 C 196 218, 404 218, 450 238" fill="none" stroke="${PAPER}" stroke-width="4" stroke-dasharray="9 8"/>
        <path d="M 216 186 C 222 154, 258 140, 300 140 C 342 140, 378 154, 384 186" fill="none" stroke="${PAPER}" stroke-width="5" stroke-dasharray="9 8"/>
        ${bean(300, 164, 0.8, -14, INK, COBALT)}`;
    }

    const armPaths = (side) => {
      const base = `<path class="a-out ${side}" stroke="${INK}" stroke-width="${36 + 2 * W}"/>`;
      if (sleeve.keyline) return base + `<path class="a-key ${side}" stroke="${PAPER}" stroke-width="44"/><path class="a-fill ${side}" stroke="${INK}" stroke-width="36"/>`;
      return base + `<path class="a-fill ${side}" stroke="${sleeve.base}" stroke-width="38"/>` +
        (sleeve.dash ? `<path class="a-dash ${side}" stroke="${sleeve.dash}" stroke-width="38" stroke-linecap="butt" stroke-dasharray="${sleeve.dashArray}"/>` : '');
    };

    return `
      <defs>
        <clipPath id="${uid}h"><path d="${HEAD}"/></clipPath><clipPath id="${uid}t"><path d="${TORSO}"/></clipPath>
        <clipPath id="${uid}eL"><circle cx="${EYE.L}" cy="${EYE.cy}" r="${EYE.r}"/></clipPath>
        <clipPath id="${uid}eR"><circle cx="${EYE.R}" cy="${EYE.cy}" r="${EYE.r}"/></clipPath>
        <pattern id="${uid}ht" width="17" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="17" height="17" fill="${PAPER}"/><circle cx="8.5" cy="8.5" r="4.6" fill="${INK}"/>
        </pattern>
        <filter id="${uid}st" x="-20%" y="-10%" width="140%" height="120%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="11" result="d"/>
          <feFlood flood-color="${PAPER}"/><feComposite in2="d" operator="in" result="edge"/>
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="4" result="n2"/>
          <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="11" result="n1"/>
          <feComposite in="n1" in2="n2" operator="arithmetic" k2=".45" k3=".55" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  14 0 0 0 -9.4" result="spk"/>
          <feComposite in="SourceGraphic" in2="spk" operator="out" result="art"/>
          <feMerge><feMergeNode in="edge"/><feMergeNode in="art"/></feMerge>
        </filter>
      </defs>
      <g filter="url(#${uid}st)">
      <g id="ch-body">
        <g id="ch-tail" fill="none" stroke-linecap="round">
          <path class="t-out" stroke="${INK}" stroke-width="${24 + 2 * W}"/>
          <path class="t-fill" stroke="${PAPER}" stroke-width="24"/>
          <path class="t-tip" stroke="${INK}" stroke-width="24"/>
        </g>
        <path d="${TORSO}" fill="${torsoFill}"/>
        <g clip-path="url(#${uid}t)">${torsoInner}</g>
        <path d="${TORSO}" fill="none" ${O}/>
        ${clothes}
      </g>
      <g id="ch-arms" fill="none" stroke-linecap="round">${armPaths('L')}${armPaths('R')}</g>
      <g id="ch-head">
        <g class="earL">${ear}</g>
        <g class="earR"><g transform="translate(600 0) scale(-1 1)">${ear}</g></g>
        <path d="${HEAD}" fill="${PAPER}" ${O}/>
        ${hat}
        <g class="brows" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round">
          <path class="bl" d="M 214 279 L 258 272"/><path class="br" d="M 386 279 L 342 272"/>
        </g>
        <g class="open">${eye('L')}${eye('R')}</g>
        <g class="happy" visibility="hidden" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round">
          <path d="M ${EYE.L - 26} 334 Q ${EYE.L} 300 ${EYE.L + 26} 334"/><path d="M ${EYE.R - 26} 334 Q ${EYE.R} 300 ${EYE.R + 26} 334"/>
        </g>
        <g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round">
          <path d="M 200 404 L 136 394"/><path d="M 202 422 L 140 432"/>
          <path d="M 400 404 L 464 394"/><path d="M 398 422 L 460 432"/>
        </g>
        <path d="M 300 386 C 280 364, 232 370, 230 406 C 228 440, 266 456, 300 444 C 334 456, 372 440, 370 406 C 368 370, 320 364, 300 386 Z" fill="${PAPER}" stroke="${INK}" stroke-width="7"/>
        <g fill="${INK}">${[[258, 404], [250, 420], [266, 424], [342, 404], [350, 420], [334, 424]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
        <g class="mouths" stroke="${INK}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
          <g class="m-hmm"><path d="M 300 398 L 300 414 M 282 426 L 318 420" fill="none"/></g>
          <g class="m-smile"><path d="M 300 398 L 300 412 M 280 412 Q 290 426 300 412 Q 310 426 320 412" fill="none"/></g>
          <g class="m-talk"><path d="M 300 398 L 300 410" fill="none"/>
            <path d="M 280 414 L 320 414 Q 318 452 300 454 Q 282 452 280 414 Z" fill="${INK}"/>
            <path d="M 288 444 Q 300 434 312 444 Q 308 453 300 454 Q 292 453 288 444 Z" fill="${TONGUE}" stroke="none"/></g>
          <g class="m-grin"><path d="M 300 398 L 300 410" fill="none"/>
            <path d="M 270 412 Q 300 418 330 412 Q 326 458 300 460 Q 274 458 270 412 Z" fill="${INK}"/>
            <path d="M 284 448 Q 300 434 316 448 Q 312 459 300 460 Q 288 459 284 448 Z" fill="${TONGUE}" stroke="none"/></g>
          <g class="m-o"><path d="M 300 398 L 300 410" fill="none"/><ellipse cx="300" cy="430" rx="12" ry="15" fill="${INK}"/></g>
        </g>
        <path d="M 284 380 C 284 370, 316 370, 316 380 C 316 390, 306 397, 300 399 C 294 397, 284 390, 284 380 Z" fill="${INK}"/>
      </g>
      <g id="ch-hands">${mug('mugL')}${paw('pawL')}${mug('mugR')}${paw('pawR')}</g>
      <g id="ch-pop" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" visibility="hidden">
        <path d="M 470 176 L 504 142"/><path d="M 496 212 L 540 204"/><path d="M 446 148 L 458 108"/>
      </g>
      </g>`;
  }

  window.CharacterInk = function (svg, opts = {}) {
    svg.setAttribute('viewBox', '-100 0 800 1600');
    svg.innerHTML = markup(opts);
    const q = (s) => svg.querySelector(s), qa = (s) => [...svg.querySelectorAll(s)];
    const head = q('#ch-head'), body = q('#ch-body'), arms = q('#ch-arms'), hands = q('#ch-hands'), pop = q('#ch-pop');
    const open = q('.open'), happy = q('.happy'), eyes = qa('.eye');
    const mouths = Object.fromEntries(['smile', 'hmm', 'talk', 'grin', 'o'].map((m) => [m, q('.m-' + m)]));
    const bl = q('.bl'), br = q('.br'), earL = q('.earL'), earR = q('.earR');
    const tOut = q('.t-out'), tFill = q('.t-fill'), tTip = q('.t-tip');
    const SH = { L: [240, 450], R: [360, 450] };
    const part = (side) => ({ strokes: qa(`#ch-arms .${side}`), paw: q('#paw' + side), mug: q('.mug' + side) });
    const parts = { L: part('L'), R: part('R') };
    const REST = { L: [168, 700, 70], R: [432, 700, 70] };

    function arm(side, spec, mug, steam) {
      const [x, y, bend] = spec || REST[side];
      const P = parts[side], S = SH[side];
      const b = side === 'L' ? bend : -bend;
      const { d, c2 } = tube(S, [x, y], b);
      P.strokes.forEach((s) => s.setAttribute('d', d));
      const ang = Math.atan2(y - c2[1], x - c2[0]) * 180 / Math.PI - 90;
      P.paw.setAttribute('transform', `translate(${x} ${y}) rotate(${ang})`);
      if (mug) {
        const dir = side === 'L' ? 1 : -1;
        P.mug.setAttribute('transform', `translate(${x + dir * 66} ${y - 36})`);
        P.mug.firstElementChild.setAttribute('transform', `scale(${dir} 1)`);
        P.mug.querySelector('.steam').setAttribute('visibility', steam ? 'visible' : 'hidden');
      }
      P.mug.setAttribute('visibility', mug ? 'visible' : 'hidden');
    }

    function pose(p = {}) {
      const by = p.bodyY || 0;
      const lean = `rotate(${p.lean || 0} 300 1000)`;
      for (const g of [body, arms, hands]) g.setAttribute('transform', `translate(0 ${by}) ${lean}`);
      const sq = p.squash || 1, hy = by + (p.headY || 0);
      head.setAttribute('transform', `translate(0 ${hy}) ${lean} rotate(${p.headTilt || 0} 300 470) translate(300 496) scale(${1 / Math.sqrt(sq)} ${sq}) translate(-300 -496)`);
      earL.setAttribute('transform', `rotate(${-(p.ears || 0) * 10} 196 236)`);
      earR.setAttribute('transform', `rotate(${(p.ears || 0) * 10} 404 236)`);
      const isHappy = p.eyes === 'happy';
      open.setAttribute('visibility', isHappy ? 'hidden' : 'visible');
      happy.setAttribute('visibility', isHappy ? 'visible' : 'hidden');
      // eyes: half-lidded by default (deadpan), the lid lifts when surprised; blink squashes the eye flat
      const wide = p.wide || 0, lid = Math.max(0.08, 1 - (p.blink || 0));
      const frac = 0.36 * (1 - wide), { cy, r } = EYE;
      const ly = cy - r + 2 * r * frac;
      eyes.forEach((g) => {
        const x = +g.dataset.x;
        g.firstElementChild.setAttribute('transform', `translate(${x} ${cy}) scale(${1 + 0.12 * wide} ${lid * (1 + 0.12 * wide)}) translate(${-x} ${-cy})`);
        const pu = g.querySelector('.pupil');
        pu.setAttribute('cx', x + (p.look || 0) * 12);
        pu.setAttribute('cy', cy + 7 - 7 * wide + (p.lookY || 0) * 7);
        pu.setAttribute('r', 11 + 2 * wide);
        g.querySelector('.lidfill').setAttribute('height', Math.max(0, ly - (cy - r - 4)));
        const ll = g.querySelector('.lidline');
        ll.setAttribute('d', `M ${x - r - 4} ${ly} L ${x + r + 4} ${ly}`);
        ll.setAttribute('visibility', frac > 0.04 ? 'visible' : 'hidden');
      });
      const b = p.brows || 0, qk = p.quirk || 0;
      bl.setAttribute('transform', `translate(0 ${-6 * b - 10 * wide}) rotate(${-12 * b} 236 266)`);
      br.setAttribute('transform', `translate(0 ${-6 * b - 10 * wide - 16 * qk}) rotate(${12 * b - 12 * qk} 364 266)`);
      const m = p.mouth || 'smile';
      for (const k in mouths) mouths[k].setAttribute('visibility', k === m ? 'visible' : 'hidden');
      const sw = p.tail || 0;
      const T0 = [210, 1150], T1 = [30, 1130], T2 = [-50 + 26 * sw, 620], T3 = [96 + 30 * sw, 590 + 14 * Math.abs(sw)];
      const td = `M ${T0[0]} ${T0[1]} C ${T1[0]} ${T1[1]} ${T2[0]} ${T2[1]} ${T3[0]} ${T3[1]}`;
      tOut.setAttribute('d', td); tFill.setAttribute('d', td); tTip.setAttribute('d', tail(T0, T1, T2, T3, 0.84));
      arm('L', p.armL, p.mugL, p.steam);
      arm('R', p.armR, p.mugR, p.steam);
      const k = p.pop || 0;
      pop.setAttribute('visibility', k > 0.01 ? 'visible' : 'hidden');
      pop.setAttribute('opacity', Math.min(1, k * 2));
      pop.setAttribute('transform', `translate(0 ${hy}) translate(470 170) scale(${0.6 + 0.4 * k}) translate(-470 -170)`);
    }
    pose({});
    return { pose, shoulder: SH, outfits: Object.keys(OUTFITS) };
  };
  window.CharacterInk.OUTFITS = OUTFITS;
})();

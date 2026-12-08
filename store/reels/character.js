// "하루" — the reel-4 character: an original cartoon cat drawn in the classic rubber-hose manner
// (noodle arms, round paws, solid oval eyes, outlined flat shapes). Posed from time t, one call per frame.
// Usage: const c = Character(svgEl, 'latte'); c.pose({ ... }). Palettes: latte (the one used in reel 4), tabby, calico.
// Coordinates: viewBox -100 0 800 1600; head centre (300, 330), ear tips y ≈ 105, shoulders (240, 450) / (360, 450)
// hidden under the head. The torso runs to y 1600 so a counter or the frame edge hides its end.
// Expression extras: wide (eyes pop), pop (surprise marks), quirk (one brow up), ears, squash, tail (swish).
// Arms are tubes from the shoulder to a hand point: armL / armR = [x, y, bend] in viewBox units
// (L = viewer's left; bend > 0 bows the tube outward). Hands may hold a mug (mugL / mugR).
// Design notes: not a black-and-white cat, no white face mask, no big white eyes — the signature is the
// coffee-bean mark on the forehead, the two-lobed cream muzzle and the apron with the app's mark.
(function () {
  const INK = '#241C15', CLAY = '#B4532A';
  const PALETTES = {
    tabby: {
      name: '클레이 태비', fur: '#D9773F', furShade: '#BC5F30', mark: '#9E4A22', earL: '#D9773F', earR: '#D9773F', innerEar: '#F3B49B',
      cream: '#FFF3E3', paw: '#FFF3E3', tailTip: '#9E4A22', stripes: true, apron: '#7E9772', apronShade: '#677F5D', patch: '#FFF3E3',
    },
    latte: {
      name: '라떼 포인트', fur: '#EED7B8', furShade: '#D9BD98', mark: '#6B4430', earL: '#6B4430', earR: '#6B4430', innerEar: '#B98468',
      cream: '#FFF9F0', paw: '#6B4430', tailTip: '#6B4430', stripes: false, apron: CLAY, apronShade: '#953F1C', patch: '#FFF3E3',
    },
    calico: {
      name: '삼색', fur: '#FFF7EC', furShade: '#EBDCC6', mark: '#5E3B2A', earL: '#E0894B', earR: '#5E3B2A', innerEar: '#F3B49B',
      cream: '#FFFFFF', paw: '#FFFFFF', tailTip: '#5E3B2A', stripes: false, apron: '#7E9772', apronShade: '#677F5D', patch: '#FFF3E3',
      headPatches: [
        ['M 96 150 L 262 140 C 268 232, 236 300, 178 336 C 140 356, 100 352, 86 330 Z', '#E0894B'],
        ['M 334 160 C 392 146, 470 176, 506 236 L 506 312 C 470 300, 420 268, 392 236 C 364 208, 346 192, 334 160 Z', '#5E3B2A'],
      ],
      bodyPatches: [['M 380 470 C 450 470, 500 520, 500 600 C 470 620, 420 610, 390 580 Z', '#E0894B']],
      tailColor: '#E0894B',
    },
  };

  // cubic from S to H, bowed sideways by `bend` (positive = to the left of the S→H direction)
  function tube(S, H, bend) {
    const dx = H[0] - S[0], dy = H[1] - S[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const c1 = [S[0] + dx * 0.33 + nx * bend, S[1] + dy * 0.33 + ny * bend];
    const c2 = [S[0] + dx * 0.7 + nx * bend, S[1] + dy * 0.7 + ny * bend];
    return { d: `M ${S[0]} ${S[1]} C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${H[0]} ${H[1]}`, c2 };
  }
  // the last part (from t0) of a cubic, by de Casteljau
  function tail(P0, P1, P2, P3, t0) {
    const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const a = L(P0, P1, t0), b = L(P1, P2, t0), c = L(P2, P3, t0), d = L(a, b, t0), e = L(b, c, t0), f = L(d, e, t0);
    return `M ${f[0]} ${f[1]} C ${e[0]} ${e[1]} ${c[0]} ${c[1]} ${P3[0]} ${P3[1]}`;
  }

  function markup(C) {
    const O = `stroke="${INK}" stroke-width="7" stroke-linejoin="round"`;
    const ear = (fill) => `
        <path d="M 124 300 C 112 226, 120 156, 146 116 C 156 101, 174 100, 186 110 C 222 140, 252 170, 274 202 Z" fill="${fill}" ${O}/>
        <path d="M 150 258 C 144 206, 150 166, 164 140 C 170 132, 178 132, 184 138 C 206 160, 224 182, 236 202 Z" fill="${C.innerEar}"/>`;
    const eye = (x) => `
        <g class="eye" data-x="${x}"><g class="lid">
          <ellipse cx="${x}" cy="322" rx="30" ry="42" fill="${INK}"/>
          <ellipse cx="${x + 9}" cy="306" rx="9" ry="13" fill="#fff" transform="rotate(-18 ${x + 9} 306)"/>
          <circle cx="${x - 9}" cy="340" r="4.5" fill="#fff" opacity=".8"/>
        </g></g>`;
    const mugMark = `<path d="M 0 -14 C 13 -14 19 -3 19 7 C 19 18 11 25 0 36 C -11 25 -19 18 -19 7 C -19 -3 -13 -14 0 -14 Z" fill="${CLAY}"/>
          <path d="M 0 2 C -3 14 3 24 0 36" fill="none" stroke="#FFF3E3" stroke-width="4"/>`;
    const mug = (cls) => `
        <g class="${cls}" visibility="hidden"><g class="mug-flip">
          <path d="M -40 -24 C -84 -24 -84 26 -38 26" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>
          <path d="M -40 -24 C -84 -24 -84 26 -38 26" fill="none" stroke="#FFF3E3" stroke-width="9" stroke-linecap="round"/>
          <path d="M -46 -48 L 46 -48 L 40 44 Q 0 56 -40 44 Z" fill="#FFF3E3"/>
          <path d="M -46 -48 L 46 -48 L 45 -32 Q 0 -22 -45 -32 Z" fill="${CLAY}"/>
          <path d="M -46 -48 L 46 -48 L 40 44 Q 0 56 -40 44 Z" fill="none" ${O}/>
          <ellipse cx="0" cy="-48" rx="46" ry="11" fill="#FFF3E3" ${O}/>
          <ellipse cx="0" cy="-47" rx="36" ry="6.5" fill="#D9C3A5"/>
          <g transform="translate(0 2) scale(.9)">${mugMark}</g>
          <g class="steam" visibility="hidden" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="6" stroke-linecap="round">
            <path d="M -14 -64 C -26 -80 -2 -92 -14 -110"/><path d="M 14 -60 C 2 -76 26 -88 14 -106"/>
          </g>
        </g></g>`;
    const paw = (id) => `
        <g id="${id}">
          <circle cx="0" cy="0" r="31" fill="${C.paw}" ${O}/>
          <path d="M -11 31 L -10 17 M 11 31 L 10 17" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        </g>`;
    const clip = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    const HEAD = 'M 300 168 C 404 168, 482 226, 492 322 C 502 416, 428 494, 300 496 C 172 494, 98 416, 108 322 C 118 226, 196 168, 300 168 Z';
    const TORSO = 'M 222 466 C 166 492, 132 590, 130 760 L 114 1600 L 486 1600 L 470 760 C 468 590, 434 492, 378 466 Z';
    const uid = 'c' + Math.random().toString(36).slice(2, 7);
    return `
      <defs>${clip(uid + 'h', HEAD)}${clip(uid + 't', TORSO)}</defs>
      <g id="ch-body">
        <g id="ch-tail" fill="none" stroke-linecap="round">
          <path class="t-out" stroke="${INK}" stroke-width="36"/>
          <path class="t-fill" stroke="${C.tailColor || C.fur}" stroke-width="22"/>
          <path class="t-tip" stroke="${C.tailTip}" stroke-width="22"/>
        </g>
        <path d="${TORSO}" fill="${C.fur}"/>
        <g clip-path="url(#${uid}t)">
          ${(C.bodyPatches || []).map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join('')}
          <ellipse cx="300" cy="500" rx="170" ry="46" fill="${C.furShade}"/>
          <path d="M 232 470 C 250 556, 350 556, 368 470 Z" fill="${C.cream}"/>
        </g>
        <path d="${TORSO}" fill="none" ${O}/>
        <!-- apron -->
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${C.apronShade}" stroke-width="9" stroke-linecap="round"/>
        <path d="M 214 600 L 386 600 L 394 760 C 432 768, 460 800, 462 860 L 466 1600 L 134 1600 L 138 860 C 140 800, 168 768, 206 760 Z" fill="${C.apron}" ${O}/>
        <path d="M 206 760 C 262 774, 338 774, 394 760" fill="none" stroke="${C.apronShade}" stroke-width="10"/>
        <rect x="236" y="820" width="128" height="92" rx="14" fill="${C.apronShade}"/>
        <g transform="translate(371 556)">
          <circle r="27" fill="${C.patch}" stroke="${INK}" stroke-width="5"/>
          <g transform="translate(0 -7) scale(.74)">${mugMark}</g>
        </g>
      </g>
      <g id="ch-arms" fill="none" stroke-linecap="round">
        <path class="a-out L" stroke="${INK}" stroke-width="50"/><path class="a-fill L" stroke="${C.fur}" stroke-width="36"/>
        <path class="a-out R" stroke="${INK}" stroke-width="50"/><path class="a-fill R" stroke="${C.fur}" stroke-width="36"/>
      </g>
      <g id="ch-head">
        <g class="earL">${ear(C.earL)}</g>
        <g class="earR"><g transform="translate(600 0) scale(-1 1)">${ear(C.earR)}</g></g>
        <path d="${HEAD}" fill="${C.fur}"/>
        <g clip-path="url(#${uid}h)">
          ${(C.headPatches || []).map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join('')}
          ${C.stripes ? `<g stroke="${C.mark}" stroke-width="9" stroke-linecap="round">
            <path d="M 108 360 L 144 344"/><path d="M 492 360 L 456 344"/>
          </g>` : ''}
          <path d="M 168 240 C 194 206, 236 188, 272 184" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="12" stroke-linecap="round"/>
        </g>
        <path d="${HEAD}" fill="none" ${O}/>
        <g transform="rotate(-14 300 222)">
          <ellipse cx="300" cy="222" rx="31" ry="21" fill="${C.mark}"/>
          <path d="M 278 216 C 292 220, 306 226, 322 228" fill="none" stroke="${C.fur}" stroke-width="5" stroke-linecap="round"/>
        </g>
        <ellipse cx="190" cy="402" rx="28" ry="15" fill="#F08F7A" opacity=".45"/>
        <ellipse cx="410" cy="402" rx="28" ry="15" fill="#F08F7A" opacity=".45"/>
        <g class="brows" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round">
          <path class="bl" d="M 206 266 Q 226 254 250 260"/><path class="br" d="M 394 266 Q 374 254 350 260"/>
        </g>
        <g class="open">${eye(232)}${eye(368)}</g>
        <g class="happy" visibility="hidden" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round">
          <path d="M 202 334 Q 232 292 262 334"/><path d="M 338 334 Q 368 292 398 334"/>
        </g>
        <path d="M 300 378 C 278 356, 222 362, 220 402 C 218 440, 262 458, 300 444 C 338 458, 382 440, 380 402 C 378 362, 322 356, 300 378 Z" fill="${C.cream}" stroke="${INK}" stroke-width="5.5"/>
        <g fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round">
          <path d="M 226 396 L 158 384"/><path d="M 224 412 L 152 414"/><path d="M 228 428 L 164 446"/>
          <path d="M 374 396 L 442 384"/><path d="M 376 412 L 448 414"/><path d="M 372 428 L 436 446"/>
        </g>
        <g class="mouths" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
          <g class="m-smile"><path d="M 300 398 L 300 413 M 272 411 Q 286 430 300 413 Q 314 430 328 411" fill="none"/></g>
          <g class="m-hmm"><path d="M 300 398 L 300 412 M 278 426 Q 290 416 300 419 Q 312 422 324 413" fill="none"/></g>
          <g class="m-talk"><path d="M 300 398 L 300 410" fill="none"/>
            <path d="M 276 412 Q 300 406 324 412 Q 324 462 300 464 Q 276 462 276 412 Z" fill="#7A3527"/>
            <path d="M 284 450 Q 300 438 316 450 Q 312 463 300 464 Q 288 463 284 450 Z" fill="#E07A68" stroke="none"/>
            <path d="M 276 412 Q 300 406 324 412 Q 324 462 300 464 Q 276 462 276 412 Z" fill="none"/></g>
          <g class="m-grin"><path d="M 300 398 L 300 412" fill="none"/>
            <path d="M 264 412 Q 300 418 336 412 Q 332 466 300 468 Q 268 466 264 412 Z" fill="#7A3527"/>
            <path d="M 280 452 Q 300 436 320 452 Q 314 467 300 468 Q 286 467 280 452 Z" fill="#E07A68" stroke="none"/>
            <path d="M 264 412 Q 300 418 336 412 Q 332 466 300 468 Q 268 466 264 412 Z" fill="none"/></g>
          <g class="m-o"><path d="M 300 398 L 300 410" fill="none"/><ellipse cx="300" cy="430" rx="14" ry="17" fill="#7A3527"/></g>
        </g>
        <path d="M 281 380 C 281 369, 319 369, 319 380 C 319 390, 307 398, 300 400 C 293 398, 281 390, 281 380 Z" fill="#5A2A1C"/>
        <ellipse cx="292" cy="377" rx="6" ry="3.5" fill="#fff" opacity=".6"/>
      </g>
      <g id="ch-hands">${mug('mugL')}${paw('pawL')}${mug('mugR')}${paw('pawR')}</g>
      <g id="ch-pop" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" visibility="hidden">
        <path d="M 468 172 L 500 140"/><path d="M 494 206 L 536 198"/><path d="M 446 146 L 458 108"/>
      </g>`;
  }

  window.Character = function (svg, paletteName = 'latte') {
    const C = PALETTES[paletteName] || PALETTES.latte;
    svg.setAttribute('viewBox', '-100 0 800 1600');
    svg.innerHTML = markup(C);
    const q = (s) => svg.querySelector(s), qa = (s) => [...svg.querySelectorAll(s)];
    const head = q('#ch-head'), body = q('#ch-body'), arms = q('#ch-arms'), hands = q('#ch-hands'), pop = q('#ch-pop');
    const open = q('.open'), happy = q('.happy'), eyes = qa('.eye');
    const mouths = Object.fromEntries(['smile', 'hmm', 'talk', 'grin', 'o'].map((m) => [m, q('.m-' + m)]));
    const bl = q('.bl'), br = q('.br'), earL = q('.earL'), earR = q('.earR');
    const tOut = q('.t-out'), tFill = q('.t-fill'), tTip = q('.t-tip');
    const SH = { L: [240, 450], R: [360, 450] };
    const parts = { L: { out: q('.a-out.L'), fill: q('.a-fill.L'), paw: q('#pawL'), mug: q('.mugL') },
                    R: { out: q('.a-out.R'), fill: q('.a-fill.R'), paw: q('#pawR'), mug: q('.mugR') } };
    const REST = { L: [168, 700, 70], R: [432, 700, 70] };

    function arm(side, spec, mug, steam) {
      const [x, y, bend] = spec || REST[side];
      const P = parts[side], S = SH[side];
      const b = side === 'L' ? bend : -bend; // positive bend bows outward on both sides
      const { d, c2 } = tube(S, [x, y], b);
      P.out.setAttribute('d', d); P.fill.setAttribute('d', d);
      const ang = Math.atan2(y - c2[1], x - c2[0]) * 180 / Math.PI - 90; // toes point along the arm
      P.paw.setAttribute('transform', `translate(${x} ${y}) rotate(${ang})`);
      if (mug) {
        const dir = side === 'L' ? 1 : -1; // mug sits on the inner side, handle toward the paw
        P.mug.setAttribute('transform', `translate(${x + dir * 66} ${y - 36})`);
        P.mug.firstElementChild.setAttribute('transform', `scale(${dir} 1)`);
        P.mug.querySelector('.steam').setAttribute('visibility', steam ? 'visible' : 'hidden');
      }
      P.mug.setAttribute('visibility', mug ? 'visible' : 'hidden');
    }

    function pose(p = {}) {
      const by = p.bodyY || 0;
      const lean = `rotate(${p.lean || 0} 300 1000)`;
      body.setAttribute('transform', `translate(0 ${by}) ${lean}`);
      arms.setAttribute('transform', `translate(0 ${by}) ${lean}`);
      hands.setAttribute('transform', `translate(0 ${by}) ${lean}`);
      // head: tilt about the neck, bob, squash/stretch (sq > 1 = taller)
      const sq = p.squash || 1, hy = by + (p.headY || 0);
      head.setAttribute('transform', `translate(0 ${hy}) ${lean} rotate(${p.headTilt || 0} 300 470) translate(300 496) scale(${1 / Math.sqrt(sq)} ${sq}) translate(-300 -496)`);
      earL.setAttribute('transform', `rotate(${-(p.ears || 0) * 10} 196 236)`);
      earR.setAttribute('transform', `rotate(${(p.ears || 0) * 10} 404 236)`);
      // eyes
      const isHappy = p.eyes === 'happy';
      open.setAttribute('visibility', isHappy ? 'hidden' : 'visible');
      happy.setAttribute('visibility', isHappy ? 'visible' : 'hidden');
      const wide = p.wide || 0, lid = Math.max(0.08, 1 - (p.blink || 0));
      eyes.forEach((g) => {
        const x = +g.dataset.x;
        g.setAttribute('transform', `translate(${(p.look || 0) * 11} ${(p.lookY || 0) * 8})`);
        g.firstElementChild.setAttribute('transform', `translate(${x} 322) scale(${1 + 0.2 * wide} ${lid * (1 + 0.2 * wide)}) translate(${-x} -322)`);
      });
      const b = p.brows || 0;
      bl.setAttribute('transform', `translate(0 ${-6 * b - 8 * wide}) rotate(${-16 * b} 228 260)`);
      const qk = p.quirk || 0; // one brow up (thinking)
      br.setAttribute('transform', `translate(0 ${-6 * b - 8 * wide - 16 * qk}) rotate(${16 * b - 14 * qk} 372 260)`);
      const m = p.mouth || 'smile';
      for (const k in mouths) mouths[k].setAttribute('visibility', k === m ? 'visible' : 'hidden');
      // tail: base hidden low behind the body, tip swishes
      const sw = p.tail || 0;
      const T0 = [210, 1150], T1 = [30, 1130], T2 = [-50 + 26 * sw, 620], T3 = [96 + 30 * sw, 590 + 14 * Math.abs(sw)];
      const td = `M ${T0[0]} ${T0[1]} C ${T1[0]} ${T1[1]} ${T2[0]} ${T2[1]} ${T3[0]} ${T3[1]}`;
      tOut.setAttribute('d', td); tFill.setAttribute('d', td); tTip.setAttribute('d', tail(T0, T1, T2, T3, 0.86));
      arm('L', p.armL, p.mugL, p.steam);
      arm('R', p.armR, p.mugR, p.steam);
      const k = p.pop || 0;
      pop.setAttribute('visibility', k > 0.01 ? 'visible' : 'hidden');
      pop.setAttribute('opacity', Math.min(1, k * 2));
      pop.setAttribute('transform', `translate(0 ${hy}) translate(470 170) scale(${0.6 + 0.4 * k}) translate(-470 -170)`);
    }
    pose({});
    return { pose, colors: C, shoulder: SH, palettes: Object.keys(PALETTES) };
  };
  window.Character.PALETTES = PALETTES;
})();

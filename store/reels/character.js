// "하루" — the reel-4 character: an original cartoon cat drawn in the classic rubber-hose manner
// (noodle arms, round paws, solid oval eyes, outlined flat shapes). Posed from time t, one call per frame.
// Usage: const c = Character(svgEl, 'latte', { outfit: 'hoodie', pie: true, line: 9, sticker: true }); c.pose({ ... }).
// Palettes (fur): latte (the one used in reel 4), tabby, calico.
// Outfits: apron (first cut), hoodie (beanie + hoodie + canvas apron), varsity (varsity jacket), work (bucket hat + work jacket).
// Options: pie (pie-cut eyes, the 1930s convention), line (ink width), sticker (white die-cut edge + soft shadow),
// print (worn screen-print speckle through to the sticker edge; needs sticker).
// Coordinates: viewBox -100 0 800 1600; head centre (300, 330), ear tips y ≈ 105, shoulders (240, 450) / (360, 450)
// hidden under the head. The torso runs to y 1600 so a counter or the frame edge hides its end.
// Expression extras: wide (eyes pop), pop (surprise marks), quirk (one brow up), ears, squash, tail (swish).
// Arms are tubes from the shoulder to a hand point: armL / armR = [x, y, bend] in viewBox units
// (L = viewer's left; bend > 0 bows the tube outward). Hands may hold a mug (mugL / mugR).
// Design notes: not a black-and-white cat, no white face mask, no big white eyes — the signature is the
// coffee-bean mark (forehead, or the hat's patch), the two-lobed cream muzzle and the app's mark on the outfit.
(function () {
  const INK = '#241C15', CLAY = '#B4532A', CREAM = '#FFF3E3';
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
  // clothes (independent of the fur palette)
  const OUTFITS = {
    apron: { name: '앞치마' },
    hoodie: { name: '비니 + 후디', body: '#3B3632', shade: '#2B2724', sleeve: '#3B3632', cuff: '#2B2724', hat: 'beanie',
      hatColor: CLAY, hatShade: '#953F1C', apron: '#E8D9BF', apronShade: '#CDB993', strap: '#6B4430' },
    varsity: { name: '바시티 재킷', body: CLAY, shade: '#953F1C', sleeve: '#F4E8D4', cuff: INK, rib: INK, ribStripe: CREAM },
    work: { name: '버킷햇 + 워크재킷', body: '#3E5876', shade: '#30465F', sleeve: '#3E5876', cuff: '#30465F', hat: 'bucket',
      hatColor: '#E8D9BF', hatShade: '#CDB993', collar: '#7A5236', stitch: '#D2AE72' },
  };

  // cubic from S to H, bowed sideways by `bend` (positive = to the left of the S→H direction)
  function tube(S, H, bend) {
    const dx = H[0] - S[0], dy = H[1] - S[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const c1 = [S[0] + dx * 0.33 + nx * bend, S[1] + dy * 0.33 + ny * bend];
    const c2 = [S[0] + dx * 0.7 + nx * bend, S[1] + dy * 0.7 + ny * bend];
    return { d: `M ${S[0]} ${S[1]} C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${H[0]} ${H[1]}`, c1, c2, L };
  }
  // the last part (from t0) of a cubic, by de Casteljau
  function tail(P0, P1, P2, P3, t0) {
    const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const a = L(P0, P1, t0), b = L(P1, P2, t0), c = L(P2, P3, t0), d = L(a, b, t0), e = L(b, c, t0), f = L(d, e, t0);
    return `M ${f[0]} ${f[1]} C ${e[0]} ${e[1]} ${c[0]} ${c[1]} ${P3[0]} ${P3[1]}`;
  }

  function markup(C, o) {
    const W = o.line || 7, F = OUTFITS[o.outfit] || OUTFITS.apron, dressed = o.outfit && o.outfit !== 'apron';
    const O = `stroke="${INK}" stroke-width="${W}" stroke-linejoin="round"`;
    const ear = (fill) => `
        <path d="M 124 300 C 112 226, 120 156, 146 116 C 156 101, 174 100, 186 110 C 222 140, 252 170, 274 202 Z" fill="${fill}" ${O}/>
        <path d="M 150 258 C 144 206, 150 166, 164 140 C 170 132, 178 132, 184 138 C 206 160, 224 182, 236 202 Z" fill="${C.innerEar}"/>`;
    const eye = (x) => o.pie ? `
        <g class="eye" data-x="${x}"><g class="lid">
          <ellipse cx="${x}" cy="322" rx="30" ry="42" fill="${INK}"/>
          <path d="M ${x + 3} 314 L ${x + 11} 277 L ${x + 32} 299 Z" fill="${C.fur}"/>
        </g></g>` : `
        <g class="eye" data-x="${x}"><g class="lid">
          <ellipse cx="${x}" cy="322" rx="30" ry="42" fill="${INK}"/>
          <ellipse cx="${x + 9}" cy="306" rx="9" ry="13" fill="#fff" transform="rotate(-18 ${x + 9} 306)"/>
          <circle cx="${x - 9}" cy="340" r="4.5" fill="#fff" opacity=".8"/>
        </g></g>`;
    const mugMark = `<path d="M 0 -14 C 13 -14 19 -3 19 7 C 19 18 11 25 0 36 C -11 25 -19 18 -19 7 C -19 -3 -13 -14 0 -14 Z" fill="${CLAY}"/>
          <path d="M 0 2 C -3 14 3 24 0 36" fill="none" stroke="#FFF3E3" stroke-width="4"/>`;
    const mug = (cls) => `
        <g class="${cls}" visibility="hidden"><g class="mug-flip">
          <path d="M -40 -24 C -84 -24 -84 26 -38 26" fill="none" stroke="${INK}" stroke-width="${15 + W}" stroke-linecap="round"/>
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
    const pin = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${C.patch}" stroke="${INK}" stroke-width="5"/>
          <g transform="translate(0 ${-r * 0.26}) scale(${r / 36.5})">${mugMark}</g></g>`;
    const apron = (fill, shade, strap, pinAt) => `
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${INK}" stroke-width="${13 + W}" stroke-linecap="round"/>
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${strap}" stroke-width="9" stroke-linecap="round"/>
        <path d="M 214 600 L 386 600 L 394 760 C 432 768, 460 800, 462 860 L 466 1600 L 134 1600 L 138 860 C 140 800, 168 768, 206 760 Z" fill="${fill}" ${O}/>
        <path d="M 206 760 C 262 774, 338 774, 394 760" fill="none" stroke="${shade}" stroke-width="10"/>
        <rect x="236" y="820" width="128" height="92" rx="14" fill="${shade}"/>
        ${pinAt ? pin(...pinAt, 27) : ''}`;

    // what the torso wears
    let clothes = '';
    if (o.outfit === 'hoodie') {
      clothes = `
        <path d="M 196 478 C 214 540, 386 540, 404 478 L 414 500 C 394 572, 206 572, 186 500 Z" fill="${F.shade}" ${O}/>
        <g stroke-linecap="round"><path d="M 274 540 L 268 626 M 326 540 L 332 626" stroke="${INK}" stroke-width="${8 + W}"/>
          <path d="M 274 540 L 268 626 M 326 540 L 332 626" stroke="${CREAM}" stroke-width="8"/></g>
        ${apron(F.apron, F.apronShade, F.strap, [371, 556])}`;
    } else if (o.outfit === 'varsity') {
      clothes = `
        <path d="M 300 520 L 300 1600" stroke="${F.shade}" stroke-width="6"/>
        ${[612, 700].map((y) => `<circle cx="300" cy="${y}" r="9" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>`).join('')}
        <path d="M 202 480 C 222 538, 378 538, 398 480 L 408 500 C 388 566, 212 566, 192 500 Z" fill="${F.rib}" ${O}/>
        <path d="M 198 492 C 218 552, 382 552, 402 492" fill="none" stroke="${F.ribStripe}" stroke-width="7"/>
        <g transform="translate(374 616) rotate(-6)">
          <rect x="-36" y="-40" width="72" height="80" rx="16" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>
          <path d="M -15 -22 L -15 22 M 15 -22 L 15 22 M -15 0 L 15 0" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>
          <path d="M -15 -22 L -15 22 M 15 -22 L 15 22 M -15 0 L 15 0" fill="none" stroke="${CLAY}" stroke-width="10" stroke-linecap="round"/>
        </g>
        ${pin(236, 560, 22)}`;
    } else if (o.outfit === 'work') {
      const pocket = (x) => `<g transform="translate(${x} 640)">
          <rect x="-40" y="-34" width="80" height="74" rx="8" fill="${F.shade}" ${O.replace(`stroke-width="${W}"`, 'stroke-width="5"')}/>
          <path d="M -40 -34 L 40 -34 L 40 -8 L 0 0 L -40 -8 Z" fill="${F.body}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M -32 30 L 32 30" stroke="${F.stitch}" stroke-width="3" stroke-dasharray="7 6"/></g>`;
      clothes = `
        <path d="M 300 540 L 300 1600" stroke="${F.shade}" stroke-width="6"/>
        <path d="M 306 540 L 306 1600" stroke="${F.stitch}" stroke-width="3" stroke-dasharray="7 6"/>
        ${[600, 690].map((y) => `<circle cx="300" cy="${y}" r="9" fill="${F.stitch}" stroke="${INK}" stroke-width="4"/>`).join('')}
        ${pocket(232)}${pocket(368)}
        <path d="M 230 470 L 300 548 L 252 572 L 200 494 Z" fill="${F.collar}" ${O}/>
        <path d="M 370 470 L 300 548 L 348 572 L 400 494 Z" fill="${F.collar}" ${O}/>
        ${pin(368, 598, 19)}`;
    } else {
      clothes = `<!-- apron -->${apron(C.apron, C.apronShade, C.apronShade, [371, 556])}`;
    }

    // what the head wears (the bean mark moves onto the hat)
    const bean = (x, y, s, rot = -14) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
          <ellipse rx="31" ry="21" fill="${C.mark}"/>
          <path d="M -22 -6 C -8 -2, 6 4, 22 6" fill="none" stroke="${C.fur}" stroke-width="5" stroke-linecap="round"/></g>`;
    let hat = '';
    if (F.hat === 'beanie') {
      hat = `
        <path d="M 158 216 C 160 124, 440 124, 442 216 Z" fill="${F.hatColor}" ${O}/>
        <g stroke="${F.hatShade}" stroke-width="5" stroke-linecap="round">${[208, 254, 300, 346, 392].map((x) => `<path d="M ${x} ${150 + Math.abs(x - 300) * 0.25} L ${x} 204"/>`).join('')}</g>
        <circle cx="300" cy="128" r="26" fill="${CREAM}" ${O}/>
        <path d="M 148 200 Q 300 184 452 200 L 454 246 Q 300 230 146 246 Z" fill="${F.hatShade}" ${O}/>
        <g stroke="${INK}" stroke-opacity=".28" stroke-width="4">${[176, 206, 236, 364, 394, 424].map((x) => `<path d="M ${x} ${200 - (x < 300 ? (x - 148) : (452 - x)) * 0.1} L ${x} ${244 - (x < 300 ? (x - 148) : (452 - x)) * 0.1}"/>`).join('')}</g>
        <rect x="262" y="196" width="76" height="40" rx="10" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>
        ${bean(300, 216, 0.62, -8)}`;
    } else if (F.hat === 'bucket') {
      hat = `
        <path d="M 192 214 C 196 126, 404 126, 408 214 Z" fill="${F.hatColor}" ${O}/>
        <path d="M 192 196 L 408 196 L 409 216 L 191 216 Z" fill="${INK}"/>
        <path d="M 128 228 C 168 196, 432 196, 472 228 C 486 258, 114 258, 128 228 Z" fill="${F.hatColor}" ${O}/>
        <path d="M 150 232 C 190 212, 410 212, 450 232" fill="none" stroke="${F.hatShade}" stroke-width="4" stroke-dasharray="8 7"/>
        ${bean(300, 168, 0.8)}`;
    } else {
      hat = bean(300, 222, 1);
    }

    const furTorso = !dressed;
    return `
      <defs>${clip(uid + 'h', HEAD)}${clip(uid + 't', TORSO)}
        <filter id="${uid}st" x="-20%" y="-10%" width="140%" height="120%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="9" result="d"/>
          <feFlood flood-color="#FFFDF8"/><feComposite in2="d" operator="in" result="edge"/>
          <feOffset in="d" dx="10" dy="14" result="o"/><feFlood flood-color="${INK}" flood-opacity=".16"/><feComposite in2="o" operator="in" result="sh"/>
          ${o.print ? `<feTurbulence type="fractalNoise" baseFrequency=".032" numOctaves="2" seed="3" result="n1"/>
          <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="1" seed="9" result="n2"/>
          <feComposite in="n1" in2="n2" operator="arithmetic" k2=".55" k3=".45" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  13 0 0 0 -8.75" result="spk"/>
          <feComponentTransfer in="spk" result="spk2"><feFuncA type="linear" slope=".7"/></feComponentTransfer>
          <feComposite in="SourceGraphic" in2="spk2" operator="out" result="art"/>` : ''}
          <feMerge><feMergeNode in="sh"/><feMergeNode in="edge"/><feMergeNode in="${o.print ? 'art' : 'SourceGraphic'}"/></feMerge>
        </filter>
      </defs>
      <g ${o.sticker ? `filter="url(#${uid}st)"` : ''}>
      <g id="ch-body">
        <g id="ch-tail" fill="none" stroke-linecap="round">
          <path class="t-out" stroke="${INK}" stroke-width="${22 + 2 * W}"/>
          <path class="t-fill" stroke="${C.tailColor || C.fur}" stroke-width="22"/>
          <path class="t-tip" stroke="${C.tailTip}" stroke-width="22"/>
        </g>
        <path d="${TORSO}" fill="${furTorso ? C.fur : F.body}"/>
        <g clip-path="url(#${uid}t)">
          ${furTorso ? (C.bodyPatches || []).map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join('') : ''}
          <ellipse cx="300" cy="500" rx="170" ry="46" fill="${furTorso ? C.furShade : F.shade}"/>
          ${furTorso ? `<path d="M 232 470 C 250 556, 350 556, 368 470 Z" fill="${C.cream}"/>` : ''}
        </g>
        <path d="${TORSO}" fill="none" ${O}/>
        ${clothes}
      </g>
      <g id="ch-arms" fill="none" stroke-linecap="round">
        <path class="a-out L" stroke="${INK}" stroke-width="${36 + 2 * W}"/><path class="a-fill L" stroke="${dressed ? F.sleeve : C.fur}" stroke-width="36"/>
        <path class="a-cuff L" stroke="${dressed ? F.cuff : 'none'}" stroke-width="36" stroke-linecap="butt"/>
        <path class="a-out R" stroke="${INK}" stroke-width="${36 + 2 * W}"/><path class="a-fill R" stroke="${dressed ? F.sleeve : C.fur}" stroke-width="36"/>
        <path class="a-cuff R" stroke="${dressed ? F.cuff : 'none'}" stroke-width="36" stroke-linecap="butt"/>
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
        ${hat}
        <ellipse cx="190" cy="402" rx="28" ry="15" fill="#F08F7A" opacity=".45"/>
        <ellipse cx="410" cy="402" rx="28" ry="15" fill="#F08F7A" opacity=".45"/>
        <g class="brows" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round">
          <path class="bl" d="M 206 266 Q 226 254 250 260"/><path class="br" d="M 394 266 Q 374 254 350 260"/>
        </g>
        <g class="open">${eye(232)}${eye(368)}</g>
        <g class="happy" visibility="hidden" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round">
          <path d="M 202 334 Q 232 292 262 334"/><path d="M 338 334 Q 368 292 398 334"/>
        </g>
        <path d="M 300 378 C 278 356, 222 362, 220 402 C 218 440, 262 458, 300 444 C 338 458, 382 440, 380 402 C 378 362, 322 356, 300 378 Z" fill="${C.cream}" stroke="${INK}" stroke-width="${Math.max(5.5, W - 2)}"/>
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
      </g>
      </g>`;
  }

  window.Character = function (svg, paletteName = 'latte', opts = {}) {
    const C = PALETTES[paletteName] || PALETTES.latte;
    svg.setAttribute('viewBox', '-100 0 800 1600');
    svg.innerHTML = markup(C, opts);
    const q = (s) => svg.querySelector(s), qa = (s) => [...svg.querySelectorAll(s)];
    const head = q('#ch-head'), body = q('#ch-body'), arms = q('#ch-arms'), hands = q('#ch-hands'), pop = q('#ch-pop');
    const open = q('.open'), happy = q('.happy'), eyes = qa('.eye');
    const mouths = Object.fromEntries(['smile', 'hmm', 'talk', 'grin', 'o'].map((m) => [m, q('.m-' + m)]));
    const bl = q('.bl'), br = q('.br'), earL = q('.earL'), earR = q('.earR');
    const tOut = q('.t-out'), tFill = q('.t-fill'), tTip = q('.t-tip');
    const SH = { L: [240, 450], R: [360, 450] };
    const parts = { L: { out: q('.a-out.L'), fill: q('.a-fill.L'), cuff: q('.a-cuff.L'), paw: q('#pawL'), mug: q('.mugL') },
                    R: { out: q('.a-out.R'), fill: q('.a-fill.R'), cuff: q('.a-cuff.R'), paw: q('#pawR'), mug: q('.mugR') } };
    const REST = { L: [168, 700, 70], R: [432, 700, 70] };

    function arm(side, spec, mug, steam) {
      const [x, y, bend] = spec || REST[side];
      const P = parts[side], S = SH[side];
      const b = side === 'L' ? bend : -bend; // positive bend bows outward on both sides
      const { d, c1, c2, L } = tube(S, [x, y], b);
      P.out.setAttribute('d', d); P.fill.setAttribute('d', d);
      P.cuff.setAttribute('d', tail(S, c1, c2, [x, y], Math.max(0.5, 1 - 62 / Math.max(L, 1)))); // a cuff band just above the paw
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
    return { pose, colors: C, shoulder: SH, palettes: Object.keys(PALETTES), outfits: Object.keys(OUTFITS) };
  };
  window.Character.PALETTES = PALETTES;
  window.Character.OUTFITS = OUTFITS;
})();

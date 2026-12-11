// "하루" street cast: full-body characters in the monoline street-illustration mood — one even ink line that
// wobbles a little like a hand-drawn line, chunky proportions (big head, oversized top, wide pants, low sneakers),
// small eyes with a catchlight (a little lidded when cool, wide when delighted), blush, comic marks (? ! sweat, sparkles), ink + paper + two or three spot colours, riso speckle and a die-cut sticker edge.
// Same skeleton and pose API as character.js / character-ink.js, so the reel drives any of them.
// Usage: const c = CharacterStreet(svgEl, { cast: 'a' }); c.pose({ ..., boil: frameIndex })
// Cast (all original): a = person, fisherman beanie + cobalt knit + canvas apron;
//                      b = person, bucket hat + round glasses + yellow hoodie + shorts;
//                      c = the cat Haru, beanie + Breton tee + cobalt apron + wide pants.
// Coordinates: viewBox -100 0 800 1600; head centre (300, 330); shoulders (240, 450) / (360, 450) under the head;
// hip ≈ y 1000, shoes end ≈ y 1420. The reel's counter hides everything below the chest.
// Signature on every cast member: a coffee bean (beanie label, earring, hat patch or forehead) and the app's mark.
(function () {
  const INK = '#1C1916', PAPER = '#FFFDF7', ORANGE = '#EE6A35', COBALT = '#2F5BD0', CLAY = '#B4532A';
  const SKIN = '#F7CFB2', HAIR = '#2B211B', YELLOW = '#F3C33C';
  const CAST = {
    a: { name: '사람 · 피셔맨 비니 + 니트 + 앞치마', skin: SKIN, sleeve: COBALT, cuff: '#2447A6' },
    b: { name: '사람 · 버킷햇 + 안경 + 후디', skin: PAPER, sleeve: YELLOW, cuff: '#D9A821' },
    c: { name: '고양이 하루 · 비니 + 스트라이프 + 앞치마', skin: PAPER, sleeve: PAPER, stripes: true },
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

  function markup(o) {
    const W = 11, uid = 's' + Math.random().toString(36).slice(2, 7), K = CAST[o.cast] ? o.cast : 'a', C = CAST[K];
    const O = `stroke="${INK}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"`;
    const O6 = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
    const HEAD = 'M 300 176 C 408 176, 488 232, 494 326 C 500 420, 428 494, 300 496 C 172 494, 100 420, 106 326 C 112 232, 192 176, 300 176 Z';
    const TOP = 'M 212 468 C 132 492, 98 600, 98 780 L 102 1000 C 150 1022, 450 1022, 498 1000 L 502 780 C 502 600, 468 492, 388 468 Z';
    const mark = (fill, line) => `<path d="M 0 -14 C 13 -14 19 -3 19 7 C 19 18 11 25 0 36 C -11 25 -19 18 -19 7 C -19 -3 -13 -14 0 -14 Z" fill="${fill}"/>
          <path d="M 0 2 C -3 14 3 24 0 36" fill="none" stroke="${line}" stroke-width="4"/>`;
    const bean = (x, y, s, rot, fill = INK, line = PAPER) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
          <ellipse rx="28" ry="18" fill="${fill}"/>
          <path d="M -20 -5 C -7 -1, 6 4, 20 5" fill="none" stroke="${line}" stroke-width="5" stroke-linecap="round"/></g>`;
    const pin = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${PAPER}" ${O6}/><g transform="translate(0 ${-r * 0.26}) scale(${r / 36})">${mark(CLAY, PAPER)}</g></g>`;
    const clips = [];
    // eyes: a sclera eye (cat) or a plain dot eye (people); both half-lidded, lid lifts with `wide`
    const eye = (side, x, cy, kind, lidColor) => {
      const r = kind === 'dot' ? 15 : 28, id = `${uid}e${side}`;
      clips.push(`<clipPath id="${id}"><circle cx="${x}" cy="${cy}" r="${r}"/></clipPath>`);
      return `<g class="eye" data-x="${x}" data-cy="${cy}" data-r="${r}" data-kind="${kind}"><g class="lid">
          ${kind === 'dot' ? '' : `<circle cx="${x}" cy="${cy}" r="${r}" fill="${PAPER}"/>`}
          <g clip-path="url(#${id})">
            <circle class="pupil" cx="${x}" cy="${cy}" r="${kind === 'dot' ? 13 : 11}" fill="${INK}"/>
            <circle class="glint" cx="${x + 4}" cy="${cy - 5}" r="${kind === 'dot' ? 4.2 : 4.6}" fill="#fff"/>
            <rect class="lidfill" x="${x - r - 4}" y="${cy - r - 4}" width="${2 * r + 8}" height="0" fill="${lidColor}"/>
          </g>
          ${kind === 'dot' ? '' : `<circle cx="${x}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="8"/>`}
          <path class="lidline" stroke="${INK}" stroke-width="${kind === 'dot' ? 7 : 8}" stroke-linecap="round"/>
        </g></g>`;
    };
    const happy = (xl, xr, y) => `<g fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round">
          <path class="hL" visibility="hidden" d="M ${xl - 22} ${y} Q ${xl} ${y - 28} ${xl + 22} ${y}"/><path class="hR" visibility="hidden" d="M ${xr - 22} ${y} Q ${xr} ${y - 28} ${xr + 22} ${y}"/></g>`;
    const blush = (xl, xr, y) => `<g fill="#F7907A" fill-opacity=".55"><ellipse cx="${xl}" cy="${y}" rx="30" ry="15"/><ellipse cx="${xr}" cy="${y}" rx="30" ry="15"/></g>`;
    // mouths around (mx, my): the nose line ends at my
    const mouths = (mx, my, tongue = ORANGE) => `
        <g class="mouths" stroke="${INK}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
          <g class="m-hmm"><path d="M ${mx - 18} ${my + 18} L ${mx + 18} ${my + 13}" fill="none"/></g>
          <g class="m-smile"><path d="M ${mx - 22} ${my + 8} Q ${mx} ${my + 26} ${mx + 22} ${my + 8}" fill="none"/></g>
          <g class="m-talk"><path d="M ${mx - 20} ${my + 6} L ${mx + 20} ${my + 6} Q ${mx + 18} ${my + 44} ${mx} ${my + 46} Q ${mx - 18} ${my + 44} ${mx - 20} ${my + 6} Z" fill="${INK}"/>
            <path d="M ${mx - 12} ${my + 36} Q ${mx} ${my + 26} ${mx + 12} ${my + 36} Q ${mx + 8} ${my + 45} ${mx} ${my + 46} Q ${mx - 8} ${my + 45} ${mx - 12} ${my + 36} Z" fill="${tongue}" stroke="none"/></g>
          <g class="m-grin"><path d="M ${mx - 30} ${my + 4} Q ${mx} ${my + 10} ${mx + 30} ${my + 4} Q ${mx + 26} ${my + 50} ${mx} ${my + 52} Q ${mx - 26} ${my + 50} ${mx - 30} ${my + 4} Z" fill="${INK}"/>
            <path d="M ${mx - 16} ${my + 40} Q ${mx} ${my + 26} ${mx + 16} ${my + 40} Q ${mx + 12} ${my + 51} ${mx} ${my + 52} Q ${mx - 12} ${my + 51} ${mx - 16} ${my + 40} Z" fill="${tongue}" stroke="none"/></g>
          <g class="m-o"><ellipse cx="${mx}" cy="${my + 22}" rx="12" ry="15" fill="${INK}"/></g>
        </g>`;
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
    // hands: people get a puffy fist with finger bumps, the cat a paper mitten; local +y points along the arm
    // (a pointing variant puts one finger out along the arm)
    const finger = `<path d="M -9 14 L -9 70 C -9 82, 9 82, 9 70 L 9 14 Z" fill="${C.skin}" ${O}/>`;
    const hand = (id) => K === 'c' ? `
        <g id="${id}"><g class="point" visibility="hidden">${finger}</g><circle r="31" fill="${PAPER}" ${O}/>
          <path class="fist" d="M -11 32 L -10 17 M 11 32 L 10 17" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>` : `
        <g id="${id}"><g class="point" visibility="hidden">${finger}</g>
          <path d="M -31 -4 C -31 -32, 31 -32, 31 -4 L 31 16 C 31 26, 24 30, 18 27 C 16 38, 4 40, 0 31 C -4 40, -16 38, -18 27 C -24 30, -31 26, -31 16 Z" fill="${C.skin}" ${O}/>
          <path d="M -8 -12 C -2 -4, 8 -4, 14 -10" fill="none" ${O6}/></g>`;
    const shoe = (cx, dir, upper, sole, tab, SY = 1420) => {
      const X = (v) => cx + dir * v;
      return `<g>
          <path d="M ${X(-60)} ${SY} L ${X(-62)} ${SY - 44} C ${X(-60)} ${SY - 70}, ${X(-40)} ${SY - 82}, ${X(-10)} ${SY - 82} L ${X(30)} ${SY - 80} C ${X(70)} ${SY - 76}, ${X(108)} ${SY - 54}, ${X(110)} ${SY - 22} L ${X(110)} ${SY} Z" fill="${upper}" ${O}/>
          <path d="M ${X(-64)} ${SY - 22} L ${X(110)} ${SY - 22} L ${X(110)} ${SY} L ${X(-60)} ${SY} Z" fill="${sole}" ${O}/>
          <path d="M ${X(0)} ${SY - 72} L ${X(16)} ${SY - 48} M ${X(16)} ${SY - 74} L ${X(32)} ${SY - 50} M ${X(32)} ${SY - 72} L ${X(48)} ${SY - 48}" stroke="${upper === INK ? PAPER : INK}" stroke-width="5" stroke-linecap="round"/>
          ${tab ? `<path d="M ${X(-62)} ${SY - 60} L ${X(-40)} ${SY - 60} L ${X(-40)} ${SY - 26} L ${X(-62)} ${SY - 26} Z" fill="${tab}" ${O6}/>` : ''}
        </g>`;
    };
    const widePants = (fill) => `
        <path d="M 120 990 L 480 990 L 492 1350 L 312 1350 L 300 1100 L 288 1350 L 108 1350 Z" fill="${fill}" ${O}/>
        <path d="M 112 1312 L 288 1312 M 312 1312 L 488 1312" stroke="${fill === INK ? PAPER : INK}" stroke-width="5"/>
        <path d="M 204 1040 L 198 1300 M 396 1040 L 402 1300" stroke="${fill === INK ? PAPER : INK}" stroke-width="4" stroke-opacity=".7"/>`;
    const apron = (fill, strap, pocket, bottom = 1060) => `
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${INK}" stroke-width="${12 + W * 2}" stroke-linecap="round"/>
        <path d="M 226 610 L 240 470 M 374 610 L 360 470" stroke="${strap}" stroke-width="12" stroke-linecap="round"/>
        <path d="M 212 600 L 388 600 L 396 760 C 434 770, 462 800, 464 860 L 470 ${bottom} L 130 ${bottom} L 136 860 C 138 800, 166 770, 204 760 Z" fill="${fill}" ${O}/>
        <path d="M 236 830 L 364 830 L 360 920 L 240 920 Z" fill="${pocket}" ${O}/>
        <path d="M 300 830 L 300 920" stroke="${INK}" stroke-width="6"/>
        ${pin(300, 690, 34)}`;

    // ---------------- per cast: behind-head, legs, top, clothes, head ----------------
    let behind = '', legs = '', topFill = PAPER, topInner = '', clothes = '', headArt = '', tailArt = '';
    if (K === 'a') {
      legs = widePants(INK) + shoe(206, -1, PAPER, INK, ORANGE) + shoe(394, 1, PAPER, INK, ORANGE);
      topFill = COBALT;
      topInner = `<path d="M 90 968 C 150 990, 450 990, 510 968" fill="none" stroke="${INK}" stroke-width="${W}"/>
        <g stroke="${INK}" stroke-width="4" stroke-opacity=".6">${Array.from({ length: 21 }, (_, i) => `<path d="M ${110 + i * 19} ${980 + Math.abs(300 - 110 - i * 19) * -0.04 + 6} L ${110 + i * 19} 1010"/>`).join('')}</g>`;
      clothes = `<path d="M 226 474 C 250 516, 350 516, 374 474" fill="none" ${O}/>
        <path d="M 236 490 C 258 524, 342 524, 364 490" fill="none" stroke="${INK}" stroke-width="4"/>
        ${apron(PAPER, INK, ORANGE)}`;
      headArt = `
        <path d="M 116 300 C 78 292, 70 372, 116 372" fill="${C.skin}" ${O}/><path d="M 108 318 C 94 322, 94 346, 108 350" fill="none" ${O6}/>
        <path d="M 484 300 C 522 292, 530 372, 484 372" fill="${C.skin}" ${O}/><path d="M 492 318 C 506 322, 506 346, 492 350" fill="none" ${O6}/>
        ${bean(504, 376, 0.42, 70)}
        <path d="${HEAD}" fill="${C.skin}"/>
        <g clip-path="url(#${uid}h)">
          <path d="M 80 262 L 128 252 L 160 268 L 200 250 L 238 266 L 280 248 L 318 264 L 356 248 L 396 266 L 434 250 L 470 264 L 520 256 L 520 120 L 80 120 Z" fill="${HAIR}"/>
        </g>
        <path d="${HEAD}" fill="none" ${O}/>
        <path d="M 186 196 C 190 110, 410 110, 414 196 Z" fill="${ORANGE}" ${O}/>
        <g stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-opacity=".75">${[226, 263, 300, 337, 374].map((x) => `<path d="M ${x} ${136 + Math.abs(x - 300) * 0.25} L ${x} 184"/>`).join('')}</g>
        <path d="M 172 178 Q 300 166 428 178 L 430 222 Q 300 210 170 222 Z" fill="${ORANGE}" ${O}/>
        <g stroke="${INK}" stroke-width="4" stroke-opacity=".75">${[196, 222, 248, 352, 378, 404].map((x) => `<path d="M ${x} ${184} L ${x} ${214}"/>`).join('')}</g>
        <rect x="268" y="178" width="64" height="36" rx="5" fill="${PAPER}" stroke="${INK}" stroke-width="6"/>
        ${bean(300, 196, 0.5, -8)}
        <g class="brows" fill="none" stroke="${HAIR}" stroke-width="12" stroke-linecap="round">
          <path class="bl" data-cx="242" data-cy="292" d="M 220 296 L 264 290"/><path class="br" data-cx="358" data-cy="292" d="M 380 296 L 336 290"/>
        </g>
        <g class="open">${eye('L', 244, 336, 'dot', C.skin)}${eye('R', 356, 336, 'dot', C.skin)}</g>
        ${happy(244, 356, 344)}
        ${blush(200, 400, 394)}
        <g fill="${INK}" fill-opacity=".55">${[[196, 384], [214, 396], [190, 404], [404, 384], [386, 396], [410, 404]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`).join('')}</g>
        <path d="M 304 344 L 286 398 Q 296 410 318 402" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        ${mouths(300, 418)}`;
    } else if (K === 'b') {
      legs = `
        <path d="M 170 1170 L 244 1170 L 242 1362 L 172 1362 Z M 356 1170 L 430 1170 L 428 1362 L 358 1362 Z" fill="${C.skin}" ${O}/>
        <path d="M 168 1258 L 246 1258 L 244 1362 L 170 1362 Z M 354 1258 L 432 1258 L 430 1362 L 356 1362 Z" fill="${PAPER}" ${O}/>
        <path d="M 170 1278 L 244 1278 M 170 1296 L 244 1296 M 356 1278 L 430 1278 M 356 1296 L 430 1296" stroke="${ORANGE}" stroke-width="9"/>
        <path d="M 120 990 L 480 990 L 496 1180 L 312 1186 L 300 1090 L 288 1186 L 104 1180 Z" fill="${COBALT}" ${O}/>
        ${shoe(206, -1, INK, PAPER)}${shoe(394, 1, INK, PAPER)}`;
      topFill = YELLOW;
      topInner = `<path d="M 90 968 C 150 990, 450 990, 510 968" fill="none" stroke="${INK}" stroke-width="${W}"/>`;
      behind = `<path d="M 150 560 C 136 450, 200 404, 300 404 C 400 404, 464 450, 450 560 C 420 520, 180 520, 150 560 Z" fill="${YELLOW}" ${O}/>`;
      clothes = `
        <g stroke-linecap="round"><path d="M 268 506 L 260 650 M 332 506 L 340 650" stroke="${INK}" stroke-width="${10 + W * 2}"/>
          <path d="M 268 506 L 260 650 M 332 506 L 340 650" stroke="${PAPER}" stroke-width="10"/></g>
        <circle cx="260" cy="656" r="11" fill="${PAPER}" ${O6}/><circle cx="340" cy="656" r="11" fill="${PAPER}" ${O6}/>
        <path d="M 188 816 L 412 816 L 438 950 L 162 950 Z" fill="none" ${O}/>
        <path d="M 188 816 C 206 860, 204 912, 186 950 M 412 816 C 394 860, 396 912, 414 950" fill="none" ${O6}/>
        ${pin(368, 760, 30)}`;
      headArt = `
        <path d="M 112 240 C 104 160, 496 160, 488 240 L 506 472 C 470 486, 436 480, 420 470 L 416 330 L 184 330 L 180 470 C 164 480, 130 486, 94 472 Z" fill="${HAIR}" ${O}/>
        <path d="${HEAD}" fill="${C.skin}"/>
        <g clip-path="url(#${uid}h)"><path d="M 60 120 L 540 120 L 540 286 L 60 286 Z" fill="${HAIR}"/></g>
        <path d="${HEAD}" fill="none" ${O}/>
        <path d="M 104 290 C 104 360, 130 430, 176 478 M 496 290 C 496 360, 470 430, 424 478" fill="none" stroke="${HAIR}" stroke-width="22"/>
        <path d="M 184 230 C 186 116, 414 116, 416 230 Z" fill="${INK}" ${O}/>
        <path d="M 198 178 C 214 140, 260 128, 300 128 C 340 128, 386 140, 402 178" fill="none" stroke="${PAPER}" stroke-width="4" stroke-dasharray="9 8"/>
        <path d="M 118 252 C 160 210, 440 210, 482 252 C 496 290, 104 290, 118 252 Z" fill="${INK}" ${O}/>
        <path d="M 142 254 C 190 230, 410 230, 458 254" fill="none" stroke="${PAPER}" stroke-width="4" stroke-dasharray="9 8"/>
        <g transform="translate(300 182)"><rect x="-34" y="-22" width="68" height="44" rx="6" fill="${YELLOW}" stroke="${PAPER}" stroke-width="4"/>${bean(0, 0, 0.55, -8)}</g>
        <g class="brows" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round">
          <path class="bl" data-cx="244" data-cy="300" d="M 222 304 L 264 298"/><path class="br" data-cx="356" data-cy="300" d="M 378 304 L 336 298"/>
        </g>
        <g class="open">${eye('L', 244, 344, 'dot', C.skin)}${eye('R', 356, 344, 'dot', C.skin)}</g>
        ${happy(244, 356, 352)}
        <g fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round">
          <circle cx="244" cy="342" r="40"/><circle cx="356" cy="342" r="40"/>
          <path d="M 284 336 Q 300 326 316 336 M 204 334 L 132 316 M 396 334 L 468 316"/>
        </g>
        ${blush(214, 386, 410)}
        <path d="M 300 380 Q 286 404 304 408" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
        <circle cx="390" cy="420" r="4.5" fill="${INK}"/>
        ${mouths(300, 420)}`;
    } else { // c: the cat
      legs = widePants(INK) + shoe(206, -1, PAPER, INK, COBALT) + shoe(394, 1, PAPER, INK, COBALT);
      tailArt = `<g id="ch-tail" fill="none" stroke-linecap="round">
          <path class="t-out" stroke="${INK}" stroke-width="${24 + 2 * W}"/><path class="t-fill" stroke="${PAPER}" stroke-width="24"/><path class="t-tip" stroke="${INK}" stroke-width="24"/></g>`;
      topInner = Array.from({ length: 13 }, (_, i) => `<rect x="100" y="${520 + i * 46}" width="400" height="21" fill="${INK}"/>`).join('');
      clothes = `<path d="M 230 472 C 252 512, 348 512, 370 472" fill="none" ${O}/>${apron(COBALT, COBALT, COBALT)}`;
      const ear = `<path d="M 124 300 C 112 226, 120 156, 146 116 C 156 101, 174 100, 186 110 C 222 140, 252 170, 274 202 Z" fill="${INK}" ${O}/>`;
      headArt = `
        <g class="earL">${ear}</g><g class="earR"><g transform="translate(600 0) scale(-1 1)">${ear}</g></g>
        <path d="${HEAD}" fill="${PAPER}" ${O}/>
        <path d="M 164 228 C 164 118, 436 118, 436 228 Z" fill="${INK}" ${O}/>
        <g stroke="${PAPER}" stroke-width="5" stroke-linecap="round">${[212, 256, 300, 344, 388].map((x) => `<path d="M ${x} ${160 + Math.abs(x - 300) * 0.3} L ${x} 206"/>`).join('')}</g>
        <path d="M 150 206 Q 300 190 450 206 L 452 256 Q 300 240 148 256 Z" fill="${INK}" ${O}/>
        <path d="M 156 210 Q 300 195 444 210" fill="none" stroke="${PAPER}" stroke-width="5"/>
        <rect x="258" y="202" width="84" height="44" rx="6" fill="${ORANGE}" stroke="${INK}" stroke-width="6"/>
        ${bean(300, 224, 0.62, -8)}
        <g class="brows" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round">
          <path class="bl" data-cx="236" data-cy="274" d="M 214 279 L 258 272"/><path class="br" data-cx="364" data-cy="274" d="M 386 279 L 342 272"/>
        </g>
        <g class="open">${eye('L', 238, 322, 'cat', PAPER)}${eye('R', 362, 322, 'cat', PAPER)}</g>
        ${happy(238, 362, 334)}
        ${blush(192, 408, 392)}
        <g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round">
          <path d="M 200 404 L 136 394"/><path d="M 202 422 L 140 432"/><path d="M 400 404 L 464 394"/><path d="M 398 422 L 460 432"/>
        </g>
        <path d="M 300 386 C 280 364, 232 370, 230 406 C 228 440, 266 456, 300 444 C 334 456, 372 440, 370 406 C 368 370, 320 364, 300 386 Z" fill="${PAPER}" stroke="${INK}" stroke-width="7"/>
        <g fill="${INK}">${[[258, 404], [250, 420], [266, 424], [342, 404], [350, 420], [334, 424]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
        <path d="M 284 380 C 284 370, 316 370, 316 380 C 316 390, 306 397, 300 399 C 294 397, 284 390, 284 380 Z" fill="${INK}"/>
        <path d="M 300 398 L 300 410" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>
        ${mouths(300, 404)}`;
    }

    const arms = (side) => {
      if (C.stripes) return `<path class="a-out ${side}" stroke="${INK}" stroke-width="${46 + 2 * W}"/><path class="a-fill ${side}" stroke="${PAPER}" stroke-width="46"/>
        <path class="a-dash ${side}" stroke="${INK}" stroke-width="46" stroke-linecap="butt" stroke-dasharray="21 25"/>`;
      return `<path class="a-out ${side}" stroke="${INK}" stroke-width="${56 + 2 * W}"/><path class="a-fill ${side}" stroke="${C.sleeve}" stroke-width="56"/>
        <path class="a-cuff ${side}" stroke="${C.cuff}" stroke-width="56" stroke-linecap="butt"/>`;
    };

    return `
      <defs>
        <clipPath id="${uid}h"><path d="${HEAD}"/></clipPath><clipPath id="${uid}t"><path d="${TOP}"/></clipPath>
        ${clips.join('')}
        <filter id="${uid}st" x="-20%" y="-8%" width="140%" height="116%">
          <feTurbulence class="wob" type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="1" result="w"/>
          <feDisplacementMap in="SourceGraphic" in2="w" scale="9" xChannelSelector="R" yChannelSelector="G" result="g"/>
          <feMorphology in="g" operator="dilate" radius="11" result="d"/>
          <feFlood flood-color="${PAPER}"/><feComposite in2="d" operator="in" result="edge"/>
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="4" result="n2"/>
          <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="11" result="n1"/>
          <feComposite in="n1" in2="n2" operator="arithmetic" k2=".45" k3=".55" result="n"/>
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  14 0 0 0 -9.4" result="spk"/>
          <feComposite in="g" in2="spk" operator="out" result="art"/>
          <feMerge><feMergeNode in="edge"/><feMergeNode in="art"/></feMerge>
        </filter>
      </defs>
      <g filter="url(#${uid}st)">
      <g id="ch-body">
        ${tailArt}
        ${legs}
        ${behind}
        <path d="${TOP}" fill="${topFill}"/>
        <g clip-path="url(#${uid}t)">${topInner}</g>
        <path d="${TOP}" fill="none" ${O}/>
        ${clothes}
      </g>
      <g id="ch-arms" fill="none" stroke-linecap="round">${arms('L')}${arms('R')}</g>
      <g id="ch-head">${headArt}</g>
      <g id="ch-hands">${mug('mugL')}${hand('pawL')}${mug('mugR')}${hand('pawR')}</g>
      <g id="ch-pop" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" visibility="hidden">
        <path d="M 470 176 L 504 142"/><path d="M 496 212 L 540 204"/><path d="M 446 148 L 458 108"/>
      </g>
      <g id="ch-fx" font-family="'Pretendard Variable', Pretendard, sans-serif" font-weight="900" stroke="${INK}" stroke-width="9" stroke-linejoin="round" paint-order="stroke">
        <g class="fx-q" visibility="hidden"><text x="452" y="196" font-size="132" fill="${YELLOW}" transform="rotate(12 490 150)">?</text>
          <text x="540" y="262" font-size="92" fill="${PAPER}" transform="rotate(24 560 230)">?</text></g>
        <g class="fx-sweat" visibility="hidden"><path d="M 470 228 C 482 248, 492 262, 492 274 C 492 288, 482 296, 470 296 C 458 296, 448 288, 448 274 C 448 262, 458 248, 470 228 Z" fill="#A8CBFF" stroke-width="6"/>
          <path d="M 461 270 C 461 262, 466 256, 470 252" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
        <g class="fx-bang" visibility="hidden"><text x="462" y="178" font-size="160" fill="${YELLOW}" transform="rotate(10 490 120)">!</text></g>
        <g class="fx-spark">${[[92, 168, 0.95, 92, 168], [528, 104, 1.15, 262, 66], [566, 360, 0.75, 70, 318]].map(([x, y, k, ax, ay], i) => `<path class="sp" data-x="${x}" data-y="${y}" data-k="${k}" data-i="${i}" data-ax="${ax}" data-ay="${ay}" visibility="hidden"
          d="M ${x} ${y - 34} C ${x + 4} ${y - 8}, ${x + 8} ${y - 4}, ${x + 34} ${y} C ${x + 8} ${y + 4}, ${x + 4} ${y + 8}, ${x} ${y + 34} C ${x - 4} ${y + 8}, ${x - 8} ${y + 4}, ${x - 34} ${y} C ${x - 8} ${y - 4}, ${x - 4} ${y - 8}, ${x} ${y - 34} Z" fill="${YELLOW}" stroke-width="5"/>`).join('')}</g>
      </g>
      </g>`;
  }

  window.CharacterStreet = function (svg, opts = {}) {
    svg.setAttribute('viewBox', '-100 0 800 1600');
    svg.innerHTML = markup(opts);
    const q = (s) => svg.querySelector(s), qa = (s) => [...svg.querySelectorAll(s)];
    const head = q('#ch-head'), body = q('#ch-body'), arms = q('#ch-arms'), hands = q('#ch-hands'), pop = q('#ch-pop');
    const open = q('.open'), hL = q('.hL'), hR = q('.hR'), eyes = qa('.eye'), wob = q('.wob');
    const fx = q('#ch-fx'), fxQ = q('.fx-q'), fxSweat = q('.fx-sweat'), fxBang = q('.fx-bang'), sparks = qa('.sp');
    const mouths = Object.fromEntries(['smile', 'hmm', 'talk', 'grin', 'o'].map((m) => [m, q('.m-' + m)]));
    const bl = q('.bl'), br = q('.br'), earL = q('.earL'), earR = q('.earR');
    const tOut = q('.t-out'), tFill = q('.t-fill'), tTip = q('.t-tip');
    const SH = { L: [240, 450], R: [360, 450] };
    const part = (side) => ({ strokes: qa(`#ch-arms .a-out.${side}, #ch-arms .a-fill.${side}, #ch-arms .a-dash.${side}`), cuff: q(`#ch-arms .a-cuff.${side}`),
      paw: q('#paw' + side), mug: q('.mug' + side) });
    const parts = { L: part('L'), R: part('R') };
    const REST = { L: [168, 700, 70], R: [432, 700, 70] };

    function arm(side, spec, mug, steam) {
      const [x, y, bend] = spec || REST[side];
      const P = parts[side], S = SH[side];
      const { d, c1, c2, L } = tube(S, [x, y], side === 'L' ? bend : -bend);
      P.strokes.forEach((s) => s.setAttribute('d', d));
      if (P.cuff) P.cuff.setAttribute('d', tail(S, c1, c2, [x, y], Math.max(0.45, 1 - 70 / Math.max(L, 1))));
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
      if (p.boil !== undefined) wob.setAttribute('seed', 1 + (p.boil % 3)); // a slow line boil, like hand-inked frames
      const by = p.bodyY || 0, lean = `rotate(${p.lean || 0} 300 1000)`;
      for (const g of [body, arms, hands]) g.setAttribute('transform', `translate(0 ${by}) ${lean}`);
      const sq = p.squash || 1, hy = by + (p.headY || 0);
      head.setAttribute('transform', `translate(0 ${hy}) ${lean} rotate(${p.headTilt || 0} 300 470) translate(300 496) scale(${1 / Math.sqrt(sq)} ${sq}) translate(-300 -496)`);
      if (earL) {
        earL.setAttribute('transform', `rotate(${-(p.ears || 0) * 10} 196 236)`);
        earR.setAttribute('transform', `rotate(${(p.ears || 0) * 10} 404 236)`);
      }
      // eyes: happy arcs, a wink (right eye arcs), or open — open eyes are a little lidded (p.lid) unless surprised
      const isHappy = p.eyes === 'happy', wink = !isHappy && p.wink;
      open.setAttribute('visibility', isHappy ? 'hidden' : 'visible');
      hL.setAttribute('visibility', isHappy ? 'visible' : 'hidden');
      hR.setAttribute('visibility', isHappy || wink ? 'visible' : 'hidden');
      eyes[1].setAttribute('visibility', wink ? 'hidden' : 'inherit');
      const wide = p.wide || 0, lid = Math.max(0.08, 1 - (p.blink || 0)), frac = (p.lid ?? 0.12) * (1 - wide);
      eyes.forEach((g) => {
        const x = +g.dataset.x, cy = +g.dataset.cy, r = +g.dataset.r, dot = g.dataset.kind === 'dot';
        g.setAttribute('transform', dot ? `translate(${(p.look || 0) * 9} ${(p.lookY || 0) * 6})` : '');
        g.firstElementChild.setAttribute('transform', `translate(${x} ${cy}) scale(${1 + 0.12 * wide} ${lid * (1 + 0.12 * wide)}) translate(${-x} ${-cy})`);
        const pu = g.querySelector('.pupil');
        pu.setAttribute('cx', x + (dot ? 0 : (p.look || 0) * 12));
        pu.setAttribute('cy', cy + (dot ? 2 : 7 - 7 * wide + (p.lookY || 0) * 7));
        pu.setAttribute('r', (dot ? 13 : 11) + 2 * wide);
        const gl = g.querySelector('.glint');
        gl.setAttribute('cx', +pu.getAttribute('cx') + 4); gl.setAttribute('cy', +pu.getAttribute('cy') - 5);
        const ly = cy - r + 2 * r * frac;
        g.querySelector('.lidfill').setAttribute('height', Math.max(0, ly - (cy - r - 4)));
        const hl = Math.sqrt(Math.max(0, r * r - (cy - ly) * (cy - ly))) + (dot ? 9 : 0);
        const ll = g.querySelector('.lidline');
        ll.setAttribute('d', `M ${x - hl} ${ly} L ${x + hl} ${ly}`);
        ll.setAttribute('visibility', frac > 0.04 ? 'visible' : 'hidden');
      });
      const b = p.brows || 0, qk = p.quirk || 0;
      bl.setAttribute('transform', `translate(0 ${-6 * b - 10 * wide}) rotate(${-12 * b} ${bl.dataset.cx} ${bl.dataset.cy})`);
      br.setAttribute('transform', `translate(0 ${-6 * b - 10 * wide - 14 * qk}) rotate(${12 * b - 12 * qk} ${br.dataset.cx} ${br.dataset.cy})`);
      const m = p.mouth || 'smile';
      for (const k in mouths) mouths[k].setAttribute('visibility', k === m ? 'visible' : 'hidden');
      if (tOut) {
        const sw = p.tail || 0;
        const T0 = [210, 1150], T1 = [30, 1130], T2 = [-50 + 26 * sw, 620], T3 = [96 + 30 * sw, 590 + 14 * Math.abs(sw)];
        const td = `M ${T0[0]} ${T0[1]} C ${T1[0]} ${T1[1]} ${T2[0]} ${T2[1]} ${T3[0]} ${T3[1]}`;
        tOut.setAttribute('d', td); tFill.setAttribute('d', td); tTip.setAttribute('d', tail(T0, T1, T2, T3, 0.84));
      }
      arm('L', p.armL, p.mugL, p.steam);
      arm('R', p.armR, p.mugR, p.steam);
      for (const side of ['L', 'R']) {
        const pt = !!p['point' + side];
        parts[side].paw.querySelector('.point').setAttribute('visibility', pt ? 'visible' : 'hidden');
      }
      // comic marks around the head: ? (puzzled), sweat drop, ! (got it), sparkles (delight)
      fx.setAttribute('transform', `translate(0 ${hy})`);
      const pop1 = (el, k, cx, cy, extra = '') => {
        el.setAttribute('visibility', k > 0.01 ? 'visible' : 'hidden');
        el.setAttribute('opacity', Math.min(1, k * 2.5));
        el.setAttribute('transform', `translate(${cx} ${cy}) scale(${0.4 + 0.6 * Math.min(1, k * 1.4) - 0.08 * Math.max(0, k * 1.4 - 1)}) ${extra} translate(${-cx} ${-cy})`);
      };
      pop1(fxQ, p.qm || 0, 500, 200, `rotate(${6 * Math.sin((p.twinkle || 0) * 5)})`);
      fxSweat.setAttribute('visibility', (p.sweat || 0) > 0.01 ? 'visible' : 'hidden');
      fxSweat.setAttribute('opacity', Math.min(1, (p.sweat || 0) * 3));
      fxSweat.setAttribute('transform', `translate(0 ${-18 * (1 - (p.sweat || 0))})`);
      pop1(fxBang, p.bang || 0, 490, 130);
      const spk = p.sparkle || 0;
      sparks.forEach((sp) => {
        const x = +sp.dataset.x, y = +sp.dataset.y, k = +sp.dataset.k, i = +sp.dataset.i;
        const cx = p.sparkLeft ? +sp.dataset.ax : x, cy = p.sparkLeft ? +sp.dataset.ay : y; // the path is drawn at (x, y)
        const tw = spk * k * (0.7 + 0.3 * Math.sin((p.twinkle || 0) * 9 + i * 2.1));
        sp.setAttribute('visibility', tw > 0.02 ? 'visible' : 'hidden');
        sp.setAttribute('transform', `translate(${cx} ${cy}) scale(${tw}) rotate(${(p.twinkle || 0) * 40 + i * 20}) translate(${-x} ${-y})`);
      });
      const k = p.pop || 0;
      pop.setAttribute('visibility', k > 0.01 ? 'visible' : 'hidden');
      pop.setAttribute('opacity', Math.min(1, k * 2));
      pop.setAttribute('transform', `translate(0 ${hy}) translate(470 170) scale(${0.6 + 0.4 * k}) translate(-470 -170)`);
    }
    pose({});
    return { pose, shoulder: SH, cast: Object.keys(CAST) };
  };
  window.CharacterStreet.CAST = CAST;
})();

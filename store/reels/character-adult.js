// "하루" adult cast: grown-up characters in the flat street-illustration mood the user pointed to — real-ish proportions
// (small head, long body), dot eyes, a big nose, a deadpan face, one even ink line and flat fills. No blush, no sparkles,
// no texture: the humour comes from the face and the timing.
// Same pose API as character.js / character-street.js, so the reel drives any of them; `anchors` tells the reel where
// this figure's hands, head and framings sit.
// Usage: const c = CharacterAdult(svgEl, { cast: 'a' }); c.pose({ ... })
// Cast (all original):  a = lanky barista: mustard beanie, short boxed beard, white tee, charcoal apron, blue jeans;
//                       b = round morning guy: buzz cut, walrus moustache, sleepy lids, green hoodie, shorts, tube socks;
//                       c = tall, long straight hair with blunt bangs, long nose, small hoop, oversized cobalt knit, iced latte.
// Coordinates: viewBox -100 0 800 1600; head centre ≈ (300, 290); shoulders ≈ y 470; shoes end at y 1440.
(function () {
  const INK = '#1B1714', SKIN = '#F4C7A5', WHITE = '#FFFFFF', COBALT = '#2D5BD8', HAIR = '#2A1E18', BEARD = '#3B2A20',
    GREEN = '#2F6E4E', GREEN2 = '#275C42', CREAM = '#EDE3CC', MUSTARD = '#E9A93B', ORANGE = '#EE5A2A', YELLOW = '#F3C33C',
    LIP = '#D9826B', MOUTH = '#7E3427';

  const o = (w = 9) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (d, fill, w = 9, extra = '') => `<path d="${d}" fill="${fill}" ${o(w)} ${extra}/>`;
  const L = (d, w = 5, c = INK, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const sneaker = (x, dir, sole = WHITE, body = INK) => {
    const a = dir < 0 ? `M ${x + 58} 1388 L ${x - 58} 1388 C ${x - 74} 1392, ${x - 84} 1408, ${x - 80} 1426 L ${x + 60} 1426 Z`
      : `M ${x - 58} 1388 L ${x + 58} 1388 C ${x + 74} 1392, ${x + 84} 1408, ${x + 80} 1426 L ${x - 60} 1426 Z`;
    const s = dir < 0 ? `M ${x - 82} 1424 L ${x + 62} 1424 L ${x + 62} 1440 L ${x - 84} 1440 Z` : `M ${x - 62} 1424 L ${x + 82} 1424 L ${x + 84} 1440 L ${x - 62} 1440 Z`;
    return P(a, body, 8) + P(s, sole, 7);
  };

  // per cast: static art (body behind the arms, head), face anchors, arm look, anchors for the reel
  const CAST = {
    a: {
      name: '비니 바리스타', head: [300, 285], neck: [300, 420], fx: [0, 0], lid: 0.16,
      eyes: [[268, 278], [330, 278]], mouth: [300, 356], mouthKind: 'beard', mug: { band: ORANGE },
      shoulder: { L: [224, 472], R: [376, 472] },
      arm: { skin: true, sleeve: WHITE, sleeveLen: 0.32, w: [52, 36], sw: [68, 52] },
      body: [
        sneaker(238, -1), sneaker(364, 1),
        P('M 214 770 L 302 770 L 298 1392 L 194 1392 Z', COBALT), P('M 298 770 L 386 770 L 406 1392 L 302 1392 Z', COBALT),
        L('M 196 1350 L 298 1350 M 302 1350 L 404 1350', 5), L('M 250 1010 L 248 1330 M 354 1010 L 358 1330', 3.5, '#1F45AE'),
        P('M 276 380 L 276 440 L 324 440 L 324 380 Z', SKIN, 8),
        P('M 212 448 C 240 430, 360 430, 388 448 C 398 500, 396 540, 392 580 L 386 772 L 214 772 L 208 580 C 204 540, 202 500, 212 448 Z', WHITE),
        L('M 270 434 C 282 458, 318 458, 330 434', 6),
        P('M 244 506 L 356 506 L 362 566 C 386 590, 392 720, 392 992 L 208 992 C 208 720, 214 590, 238 566 Z', '#2C2622'),
        L('M 247 508 L 270 440 M 353 508 L 330 440', 7), P('M 262 650 L 338 650 L 338 712 L 262 712 Z', '#3B342E', 5),
        `<ellipse cx="300" cy="548" rx="12" ry="16" fill="${CREAM}" ${o(5)}/>`, L('M 300 534 C 294 544, 306 552, 300 562', 3.5),
        L('M 208 770 C 190 780, 182 806, 188 836', 6),
      ].join(''),
      headBack: '',
      headArt: (face) => [
        P('M 232 262 C 204 252, 198 306, 232 304 Z', SKIN, 8), P('M 368 262 C 396 252, 402 306, 368 304 Z', SKIN, 8),
        P('M 230 236 C 230 186, 370 186, 370 236 L 372 304 C 372 352, 340 376, 300 376 C 260 376, 228 352, 228 304 Z', SKIN),
        P('M 229 290 C 232 356, 262 400, 300 400 C 338 400, 368 356, 371 290 C 360 316, 342 324, 324 322 C 316 314, 284 314, 276 322 C 258 324, 240 316, 229 290 Z', BEARD),
        face.mouths,
        L('M 296 268 C 294 284, 292 294, 294 302', 6), `<ellipse cx="306" cy="314" rx="21" ry="17" fill="${SKIN}" ${o(7)}/>`,
        face.eyes,
        `<g class="bl" data-cx="268" data-cy="255">${L('M 252 256 L 284 253', 10)}</g><g class="br" data-cx="332" data-cy="255">${L('M 316 253 L 348 256', 10)}</g>`,
        P('M 226 230 C 220 130, 380 130, 374 230 Z', MUSTARD), P('M 216 202 L 384 202 C 392 202, 392 244, 384 244 L 216 244 C 208 244, 208 202, 216 202 Z', MUSTARD),
        L([...Array(11)].map((_, i) => `M ${232 + i * 14} 210 L ${232 + i * 14} 236`).join(' '), 3.5, '#B97F22'),
      ].join(''),
      anchors: { armL: [250, 580, 30], rest: [410, 770, 36], chin: [326, 418, -34], cheer: [458, 286, 40], wave: [476, 330, 36] },
    },
    b: {
      name: '콧수염 아저씨', head: [300, 300], neck: [300, 420], fx: [26, 26], lid: 0.46,
      eyes: [[267, 291], [333, 291]], mouth: [300, 378], mouthKind: 'ink', mug: { band: COBALT },
      shoulder: { L: [200, 474], R: [400, 474] },
      arm: { skin: false, sleeve: GREEN, cuff: GREEN2, w: [88, 70] },
      body: [
        P('M 196 1046 L 282 1046 L 278 1262 L 206 1262 Z', SKIN), P('M 318 1046 L 404 1046 L 394 1262 L 322 1262 Z', SKIN),
        [[222, 1120], [236, 1150], [222, 1180], [344, 1120], [358, 1150], [344, 1180]].map(([x, y]) => L(`M ${x} ${y} l 9 -5`, 3.5)).join(''),
        P('M 204 1250 L 280 1250 L 282 1400 L 202 1400 Z', WHITE, 8), P('M 320 1250 L 396 1250 L 398 1400 L 318 1400 Z', WHITE, 8), // socks run into the shoes
        L('M 206 1274 L 280 1274 M 206 1292 L 280 1292 M 320 1274 L 396 1274 M 320 1292 L 396 1292', 7, COBALT),
        sneaker(242, -1), sneaker(358, 1),
        P('M 172 896 L 428 896 L 436 1052 L 314 1052 L 300 992 L 286 1052 L 164 1052 Z', INK),
        P('M 198 420 C 150 450, 130 560, 134 700 C 136 800, 160 890, 168 912 L 432 912 C 440 890, 464 800, 466 700 C 470 560, 450 450, 402 420 C 360 404, 240 404, 198 420 Z', GREEN),
        L('M 170 890 L 430 890', 5), P('M 214 724 L 386 724 L 408 842 L 192 842 Z', GREEN, 6),
        P('M 226 420 C 240 456, 360 456, 374 420 C 350 398, 250 398, 226 420 Z', GREEN2, 7),
        L('M 280 446 L 276 528 M 320 446 L 324 528', 5), `<circle cx="276" cy="532" r="6" fill="${WHITE}" ${o(4)}/><circle cx="324" cy="532" r="6" fill="${WHITE}" ${o(4)}/>`,
      ].join(''),
      headBack: '',
      headArt: (face) => [
        `<circle cx="202" cy="312" r="22" fill="${SKIN}" ${o(8)}/><circle cx="398" cy="312" r="22" fill="${SKIN}" ${o(8)}/>`,
        `<circle cx="300" cy="300" r="100" fill="${SKIN}" ${o()}/>`, L('M 262 394 C 280 406, 320 406, 338 394', 5),
        P('M 204 292 C 192 156, 408 156, 396 292 C 380 254, 340 244, 300 244 C 260 244, 220 254, 204 292 Z', HAIR),
        `<g class="bl" data-cx="266" data-cy="262">${L('M 248 266 C 258 257, 272 257, 284 263', 11)}</g><g class="br" data-cx="334" data-cy="262">${L('M 316 263 C 328 257, 342 257, 352 266', 11)}</g>`,
        face.eyes,
        face.mouths,
        P('M 244 352 C 248 328, 280 328, 300 340 C 320 328, 352 328, 356 352 C 342 364, 322 362, 300 354 C 278 362, 258 364, 244 352 Z', HAIR, 8),
        `<circle cx="300" cy="318" r="26" fill="${SKIN}" ${o(8)}/>`,
      ].join(''),
      anchors: { armL: [262, 590, 26], rest: [428, 780, 40], chin: [330, 432, -34], cheer: [478, 300, 40], wave: [492, 344, 36] },
    },
    c: {
      name: '긴 생머리', head: [300, 300], neck: [300, 430], fx: [6, 16], lid: 0.08,
      eyes: [[272, 296], [328, 296]], mouth: [300, 358], mouthKind: 'ink', mug: { iced: true },
      shoulder: { L: [206, 498], R: [394, 498] },
      arm: { skin: false, sleeve: COBALT, cuff: '#1F45AE', w: [78, 60] },
      body: [
        sneaker(246, -1, CREAM, WHITE), sneaker(354, 1, CREAM, WHITE), L('M 196 1396 L 214 1426 M 404 1396 L 386 1426', 7, COBALT),
        P('M 198 890 L 302 890 L 298 1392 L 186 1392 Z', CREAM), P('M 298 890 L 402 890 L 414 1392 L 302 1392 Z', CREAM),
        L('M 246 920 L 240 1360 M 356 920 L 362 1360', 3.5, '#C9BC9E'),
        P('M 278 380 L 278 446 L 322 446 L 322 380 Z', SKIN, 8),
        P('M 198 458 C 238 438, 362 438, 402 458 C 420 560, 422 700, 414 902 L 186 902 C 178 700, 180 560, 198 458 Z', COBALT),
        P('M 188 866 L 412 866 L 414 902 L 186 902 Z', COBALT, 7),
        L([...Array(13)].map((_, i) => `M ${206 + i * 16} 872 L ${206 + i * 16} 896`).join(' '), 3.5, '#1F45AE'),
        L('M 258 448 C 272 476, 328 476, 342 448', 7),
      ].join(''),
      headBack: P('M 216 296 C 206 186, 394 186, 384 296 L 394 482 C 360 498, 240 498, 206 482 Z', HAIR),
      headArt: (face) => [
        P('M 236 262 C 236 210, 364 210, 364 262 L 362 320 C 360 362, 332 386, 300 386 C 268 386, 240 362, 238 320 Z', SKIN),
        face.eyes,
        `<g class="bl" data-cx="272" data-cy="276"></g><g class="br" data-cx="328" data-cy="276"></g>`,
        L('M 302 294 L 306 332 C 300 338, 292 336, 290 332', 6),
        face.mouths,
        P('M 232 270 C 224 194, 376 194, 368 270 Z', HAIR), L('M 236 270 L 234 300 M 364 270 L 366 300', 7, HAIR),
        `<circle cx="238" cy="338" r="9" fill="none" stroke="${MUSTARD}" stroke-width="5"/>`,
      ].join(''),
      anchors: { armL: [250, 600, 30], rest: [414, 790, 34], chin: [328, 420, -34], cheer: [462, 300, 40], wave: [480, 346, 36], hookL: [-60, 12] },
    },
  };

  function tube(S, H, bend) {
    const dx = H[0] - S[0], dy = H[1] - S[1], Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln;
    const c1 = [S[0] + dx * 0.33 + nx * bend, S[1] + dy * 0.33 + ny * bend];
    const c2 = [S[0] + dx * 0.7 + nx * bend, S[1] + dy * 0.7 + ny * bend];
    return { d: `M ${S[0]} ${S[1]} C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${H[0]} ${H[1]}`, pts: [S, c1, c2, H], c2, L: Ln };
  }
  // the part of a cubic between t0 and t1 (de Casteljau)
  function seg([P0, P1, P2, P3], t0, t1) {
    const lp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const split = (Q0, Q1, Q2, Q3, t) => {
      const a = lp(Q0, Q1, t), b = lp(Q1, Q2, t), c = lp(Q2, Q3, t), d = lp(a, b, t), e = lp(b, c, t), f = lp(d, e, t);
      return [[Q0, a, d, f], [f, e, c, Q3]];
    };
    let right = split(P0, P1, P2, P3, t0)[1];
    const u = t0 >= 1 ? 1 : (t1 - t0) / (1 - t0);
    const left = split(...right, Math.min(1, Math.max(0, u)))[0];
    return `M ${left[0][0]} ${left[0][1]} C ${left[1][0]} ${left[1][1]} ${left[2][0]} ${left[2][1]} ${left[3][0]} ${left[3][1]}`;
  }

  function markup(K) {
    const C = CAST[K], [mx, my] = C.mouth, uid = 'a' + Math.random().toString(36).slice(2, 7);
    // dot eyes: a dot under a skin lid (sleepy or not), and a closed happy arc for smiles / the wink
    const eyes = C.eyes.map(([x, y], i) => `
      <g class="eye" data-x="${x}" data-y="${y}"><clipPath id="${uid}e${i}"><circle cx="${x}" cy="${y}" r="11"/></clipPath>
        <g class="eo"><g clip-path="url(#${uid}e${i})"><circle class="pupil" cx="${x}" cy="${y}" r="6.5" fill="${INK}"/>
          <rect class="lidfill" x="${x - 13}" y="${y - 13}" width="26" height="0" fill="${SKIN}"/></g>
          <path class="lidline" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/></g>
        <path class="arc" visibility="hidden" d="M ${x - 12} ${y + 3} Q ${x} ${y - 10} ${x + 12} ${y + 3}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      </g>`).join('');
    const beard = C.mouthKind === 'beard';
    const open = beard ? `fill="${MOUTH}" ${o(5)}` : `fill="${INK}"`;
    const mouths = `<g class="mouths">
        <g class="m-hmm">${beard ? `<ellipse cx="${mx}" cy="${my}" rx="12" ry="5" fill="${LIP}" ${o(5)}/>` : L(`M ${mx - 11} ${my + 1} L ${mx + 11} ${my}`, 6)}</g>
        <g class="m-smile">${beard ? P(`M ${mx - 16} ${my - 4} Q ${mx} ${my + 14} ${mx + 16} ${my - 4} Q ${mx} ${my + 2} ${mx - 16} ${my - 4} Z`, LIP, 5) : L(`M ${mx - 12} ${my - 2} C ${mx - 6} ${my + 5}, ${mx + 6} ${my + 5}, ${mx + 12} ${my - 2}`, 6)}</g>
        <g class="m-talk"><ellipse cx="${mx}" cy="${my + 2}" rx="11" ry="10" ${open}/></g>
        <g class="m-grin"><path d="M ${mx - 19} ${my - 5} Q ${mx} ${my} ${mx + 19} ${my - 5} Q ${mx + 17} ${my + 20} ${mx} ${my + 21} Q ${mx - 17} ${my + 20} ${mx - 19} ${my - 5} Z" ${open}/>
          <path d="M ${mx - 14} ${my - 2} Q ${mx} ${my + 2} ${mx + 14} ${my - 2} L ${mx + 13} ${my + 4} Q ${mx} ${my + 7} ${mx - 13} ${my + 4} Z" fill="${WHITE}"/></g>
        <g class="m-o"><ellipse cx="${mx}" cy="${my + 3}" rx="8" ry="10" ${open}/></g>
      </g>`;
    const face = { eyes: `<g class="eyes">${eyes}</g>`, mouths };
    const A = C.arm;
    const arms = (side) => A.skin
      ? `<path class="a-out ${side}" stroke="${INK}" stroke-width="${A.w[0]}"/><path class="a-fill ${side}" stroke="${SKIN}" stroke-width="${A.w[1]}"/>
         <path class="s-out ${side}" stroke="${INK}" stroke-width="${A.sw[0]}"/><path class="s-fill ${side}" stroke="${A.sleeve}" stroke-width="${A.sw[1]}"/>`
      : `<path class="a-out ${side}" stroke="${INK}" stroke-width="${A.w[0]}"/><path class="a-fill ${side}" stroke="${A.sleeve}" stroke-width="${A.w[1]}"/>
         <path class="a-cuff ${side}" stroke="${A.cuff}" stroke-width="${A.w[1]}"/>`;
    // hands: a fist with knuckle lines, local +y along the arm; the pointing variant puts the index finger out
    const hand = (id) => `<g id="${id}"><g class="point" visibility="hidden">${P('M -9 16 L -9 70 C -9 82, 9 82, 9 70 L 9 16 Z', SKIN, 8)}</g>
        ${P('M -23 -14 C -24 -30, 24 -30, 23 -14 L 24 14 C 24 34, -24 34, -24 14 Z', SKIN, 8)}${L('M -18 6 L 4 6 M -18 16 L 4 16 M -16 25 L 2 25', 4.5)}</g>`;
    const mug = (cls) => C.mug.iced ? `
        <g class="${cls}" visibility="hidden"><g class="mug-flip">
          ${P('M -37 -54 L 37 -54 L 29 70 L -29 70 Z', '#F6EEE2', 8)}${P('M -33 -2 L 33 -2 L 29 70 L -29 70 Z', '#C89B72', 6)}
          ${P('M -24 -32 L -4 -36 L -2 -16 L -22 -12 Z', WHITE, 4)}${P('M 2 -28 L 22 -28 L 20 -8 L 0 -10 Z', WHITE, 4)}
          ${L('M 10 -70 L 28 -136', 18)}${L('M 10 -70 L 28 -136', 10, MUSTARD)}
          ${P('M -45 -52 C -41 -80, 41 -80, 45 -52 Z', WHITE, 8)}
          <g class="steam"></g>
        </g></g>` : `
        <g class="${cls}" visibility="hidden"><g class="mug-flip">
          ${L('M -32 -18 C -64 -18, -64 26, -30 24', 9)}
          ${P('M -36 -40 L 34 -40 L 30 34 C 28 46, -30 46, -32 34 Z', WHITE, 8)}
          ${P('M -35 -18 L 33 -18 L 32 -2 L -34 -2 Z', C.mug.band, 5)}
          <g class="steam" visibility="hidden">${L('M -14 -58 C -24 -76, -4 -88, -14 -106 M 12 -56 C 2 -74, 22 -86, 12 -104', 5)}</g>
        </g></g>`;
    const [fx, fy] = C.fx;
    return `
      <g id="ch-headback">${C.headBack}</g>
      <g id="ch-body">${C.body}</g>
      <g id="ch-arms" fill="none" stroke-linecap="round">${arms('L')}${arms('R')}</g>
      <g id="ch-head">${C.headArt(face)}</g>
      <g id="ch-hands">${mug('mugL')}${hand('pawL')}${mug('mugR')}${hand('pawR')}</g>
      <g id="ch-pop" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" visibility="hidden" transform="translate(${fx} ${fy})">
        <path d="M 404 178 L 432 150"/><path d="M 424 206 L 462 200"/><path d="M 386 156 L 396 120"/>
      </g>
      <g id="ch-fx" font-family="'Pretendard Variable', Pretendard, sans-serif" font-weight="900" stroke="${INK}" stroke-width="8" stroke-linejoin="round" paint-order="stroke">
        <g transform="translate(${fx} ${fy})">
          <g class="fx-q" visibility="hidden"><text x="404" y="196" font-size="104" fill="${YELLOW}" transform="rotate(12 436 160)">?</text>
            <text x="468" y="250" font-size="72" fill="${WHITE}" transform="rotate(24 486 226)">?</text></g>
          <g class="fx-sweat" visibility="hidden"><path d="M 392 222 C 402 238, 410 250, 410 260 C 410 272, 402 278, 392 278 C 382 278, 374 272, 374 260 C 374 250, 382 238, 392 222 Z" fill="#A8CBFF" stroke-width="5"/></g>
        </g>
      </g>`;
  }

  window.CharacterAdult = function (svg, opts = {}) {
    const K = CAST[opts.cast] ? opts.cast : 'a', C = CAST[K];
    svg.setAttribute('viewBox', '-100 0 800 1600');
    svg.innerHTML = markup(K);
    const q = (s) => svg.querySelector(s), qa = (s) => [...svg.querySelectorAll(s)];
    const head = q('#ch-head'), headBack = q('#ch-headback'), body = q('#ch-body'), arms = q('#ch-arms'), hands = q('#ch-hands'), pop = q('#ch-pop');
    const fx = q('#ch-fx'), fxQ = q('.fx-q'), fxSweat = q('.fx-sweat'), eyes = qa('.eye');
    const mouths = Object.fromEntries(['smile', 'hmm', 'talk', 'grin', 'o'].map((m) => [m, q('.m-' + m)]));
    const bl = q('.bl'), br = q('.br');
    const SH = C.shoulder;
    const part = (side) => ({ arm: qa(`#ch-arms .a-out.${side}, #ch-arms .a-fill.${side}`), sleeve: qa(`#ch-arms .s-out.${side}, #ch-arms .s-fill.${side}`),
      cuff: q(`#ch-arms .a-cuff.${side}`), paw: q('#paw' + side), mug: q('.mug' + side) });
    const parts = { L: part('L'), R: part('R') };
    const REST = { L: [SH.L[0] - 20, 770, 30], R: C.anchors.rest };

    function arm(side, spec, mug, steam) {
      const [x, y, bend] = spec || REST[side];
      const Pp = parts[side], S = SH[side];
      const tb = tube(S, [x, y], side === 'L' ? bend : -bend);
      Pp.arm.forEach((s) => s.setAttribute('d', tb.d));
      if (Pp.sleeve.length) { const d = seg(tb.pts, 0, Math.min(0.9, C.arm.sleeveLen * 300 / Math.max(tb.L, 120))); Pp.sleeve.forEach((s) => s.setAttribute('d', d)); }
      if (Pp.cuff) Pp.cuff.setAttribute('d', seg(tb.pts, Math.max(0.5, 1 - 34 / Math.max(tb.L, 1)), 1));
      const ang = Math.atan2(y - tb.c2[1], x - tb.c2[0]) * 180 / Math.PI - 90;
      Pp.paw.setAttribute('transform', `translate(${x} ${y}) rotate(${ang})`);
      if (mug) {
        const dir = side === 'L' ? 1 : -1;
        Pp.mug.setAttribute('transform', `translate(${x + dir * 44} ${y - 26})`);
        Pp.mug.firstElementChild.setAttribute('transform', `scale(${dir} 1)`);
        const st = Pp.mug.querySelector('.steam'); if (st) st.setAttribute('visibility', steam ? 'visible' : 'hidden');
      }
      Pp.mug.setAttribute('visibility', mug ? 'visible' : 'hidden');
    }

    function pose(p = {}) {
      const by = p.bodyY || 0, lean = `rotate(${p.lean || 0} 300 1000)`;
      for (const g of [body, arms, hands]) g.setAttribute('transform', `translate(0 ${by}) ${lean}`);
      const sq = p.squash || 1, hy = by + (p.headY || 0), [nx, ny] = C.neck;
      const ht = `translate(0 ${hy}) ${lean} rotate(${p.headTilt || 0} ${nx} ${ny}) translate(${nx} ${ny}) scale(${1 / Math.sqrt(sq)} ${sq}) translate(${-nx} ${-ny})`;
      head.setAttribute('transform', ht); headBack.setAttribute('transform', ht);
      // eyes: dots under a lid (each cast has its own resting lid; lidAdd droops it), happy arcs, or a wink (right eye arcs)
      const happy = p.eyes === 'happy', wink = !happy && p.wink, wide = p.wide || 0;
      const blink = Math.max(0.1, 1 - (p.blink || 0)), frac = Math.min(0.75, Math.max(0, C.lid + (p.lidAdd || 0))) * (1 - wide);
      eyes.forEach((g, i) => {
        const x = +g.dataset.x, y = +g.dataset.y, arc = happy || (wink && i === 1);
        g.querySelector('.eo').setAttribute('visibility', arc ? 'hidden' : 'visible');
        g.querySelector('.arc').setAttribute('visibility', arc ? 'visible' : 'hidden');
        const pu = g.querySelector('.pupil'), r = 6.5 + 1.8 * wide;
        pu.setAttribute('r', r); pu.setAttribute('cx', x + (p.look || 0) * 4); pu.setAttribute('cy', y + (p.lookY || 0) * 3);
        g.querySelector('.eo').setAttribute('transform', `translate(${x} ${y}) scale(1 ${blink}) translate(${-x} ${-y})`);
        const ly = y - 11 + 22 * frac;
        g.querySelector('.lidfill').setAttribute('height', Math.max(0, ly - (y - 13)));
        const ll = g.querySelector('.lidline');
        ll.setAttribute('d', `M ${x - 13} ${ly} L ${x + 13} ${ly}`);
        ll.setAttribute('visibility', frac > 0.05 ? 'visible' : 'hidden');
      });
      const b = p.brows || 0, qk = p.quirk || 0;
      bl.setAttribute('transform', `translate(0 ${-5 * b - 8 * wide}) rotate(${-10 * b} ${bl.dataset.cx} ${bl.dataset.cy})`);
      br.setAttribute('transform', `translate(0 ${-5 * b - 8 * wide - 10 * qk}) rotate(${10 * b - 10 * qk} ${br.dataset.cx} ${br.dataset.cy})`);
      const m = p.mouth || 'hmm';
      for (const k in mouths) mouths[k].setAttribute('visibility', k === m ? 'visible' : 'hidden');
      arm('L', p.armL, p.mugL, p.steam);
      arm('R', p.armR, p.mugR, p.steam);
      for (const side of ['L', 'R']) parts[side].paw.querySelector('.point').setAttribute('visibility', p['point' + side] ? 'visible' : 'hidden');
      // comic marks beside the head: ? (puzzled), a sweat drop, and short pop lines when something clicks
      fx.setAttribute('transform', `translate(0 ${hy})`);
      const k1 = p.qm || 0;
      fxQ.setAttribute('visibility', k1 > 0.01 ? 'visible' : 'hidden');
      fxQ.setAttribute('opacity', Math.min(1, k1 * 2.5));
      const s = p.sweat || 0;
      fxSweat.setAttribute('visibility', s > 0.01 ? 'visible' : 'hidden');
      fxSweat.setAttribute('opacity', Math.min(1, s * 3));
      fxSweat.setAttribute('transform', `translate(0 ${-14 * (1 - s)})`);
      const k = p.pop || 0;
      pop.setAttribute('visibility', k > 0.01 ? 'visible' : 'hidden');
      pop.setAttribute('opacity', Math.min(1, k * 2));
      pop.setAttribute('transform', `translate(${C.fx[0]} ${C.fx[1] + hy})`);
    }
    pose({});
    // where this figure sits in the reel: framings are [head centre x, stage y of viewBox y 80, scale]
    const H = C.head[1], frame = (cx, headStageY, s) => [cx, headStageY - (H - 80) * s, s];
    const anchors = Object.assign({
      headY: H, shoulderR: SH.R, hop: 0.5, adult: true,
      BIG: frame(540, 830, 1.8), SMALL: frame(215, 905, 1.1), FULL: [215, 1476 - (1440 - 80) * 0.6, 0.6],
    }, C.anchors);
    return { pose, shoulder: SH, anchors, cast: Object.keys(CAST) };
  };
  window.CharacterAdult.CAST = CAST;
})();

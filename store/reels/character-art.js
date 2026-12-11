// "하루" illustrated cast: the three grown-ups of character-adult.js redrawn as illustrations with Codex image generation
// (one picture per pose, cut out by scripts/art-cutout.py). The reel picks a pose per beat and adds the motion itself:
// a squash-and-stretch pop on every swap, hops, a lean, and a slide so a pointing fingertip lands on its target.
// The comic marks (? · sweat drop · pop lines) stay drawn in code, beside each pose's head.
// Usage: const c = CharacterArt(svgEl, { cast: 'a' }); c.ready.then(...); c.pose({ art: 'think', ... })
// Poses: neutral · think · surprise · happy · poke (finger up, presses the button) · aim (short point, at the CTA) · cheer · wave,
// plus two in-betweens shown for a few frames so a big arm swap reads as motion: lower (chin hand on its way down) · pump (fist at the shoulder)
// (assets/characters/<cast>-<pose>.webp + meta.js)
// Coordinates: viewBox -100 0 800 1600 like the other characters; soles on y 1440, legs centred on x 300.
(function () {
  const INK = '#1B1714', YELLOW = '#F3C33C', WHITE = '#FFFFFF';
  const POSES = ['neutral', 'think', 'surprise', 'happy', 'poke', 'aim', 'cheer', 'wave', 'lower', 'pump'];
  const DIR = 'assets/characters/';

  window.CharacterArt = function (svg, opts = {}) {
    const META = window.CharacterArtMeta, K = META[opts.cast] ? opts.cast : 'a', M = META[K];
    svg.setAttribute('viewBox', '-100 0 800 1600');
    const imgs = POSES.map((n) => {
      const m = M.poses[n];
      return `<image class="pose" data-n="${n}" href="${DIR}${K}-${n}.webp" x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" visibility="hidden"/>`;
    }).join('');
    // the marks are laid out for a head centred on (300, 290) with radius 100, then moved and scaled onto the pose's head
    svg.innerHTML = `
      <g id="art-body">${imgs}</g>
      <g id="art-marks">
        <g id="ch-pop" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" visibility="hidden">
          <path d="M 404 178 L 432 150"/><path d="M 424 206 L 462 200"/><path d="M 386 156 L 396 120"/>
        </g>
        <g id="ch-fx" font-family="'Pretendard Variable', Pretendard, sans-serif" font-weight="900" stroke="${INK}" stroke-width="8" stroke-linejoin="round" paint-order="stroke">
          <g class="fx-q" visibility="hidden"><text x="404" y="196" font-size="104" fill="${YELLOW}" transform="rotate(12 436 160)">?</text>
            <text x="468" y="250" font-size="72" fill="${WHITE}" transform="rotate(24 486 226)">?</text></g>
          <g class="fx-sweat" visibility="hidden"><path d="M 392 222 C 402 238, 410 250, 410 260 C 410 272, 402 278, 392 278 C 382 278, 374 272, 374 260 C 374 250, 382 238, 392 222 Z" fill="#A8CBFF" stroke-width="5"/></g>
        </g>
      </g>`;
    const q = (s) => svg.querySelector(s);
    const body = q('#art-body'), marks = q('#art-marks'), pop = q('#ch-pop'), fxQ = q('.fx-q'), fxSweat = q('.fx-sweat');
    const pics = Object.fromEntries([...svg.querySelectorAll('.pose')].map((el) => [el.dataset.n, el]));
    // decode every pose before the first frame is captured
    const ready = Promise.all(POSES.map((n) => { const im = new Image(); im.src = DIR + K + '-' + n + '.webp'; return im.decode().catch(() => {}); }));

    function pose(p = {}) {
      const n = M.poses[p.art] ? p.art : 'neutral';
      for (const k in pics) pics[k].setAttribute('visibility', k === n ? 'visible' : 'hidden');
      // stretch (sq > 1) / squash (sq < 1) about the soles, lean about the soles, hop and slide
      const by = p.bodyY || 0, sq = p.squash || 1, lean = p.lean || 0, [sx, sy] = p.shift || [0, 0];
      const T = `translate(${sx} ${by + sy}) rotate(${lean} 300 1440) translate(300 1440) scale(${1 / Math.sqrt(sq)} ${sq}) translate(-300 -1440)`;
      body.setAttribute('transform', T);
      const [hx, hy, hr] = M.poses[n].head, k = hr / 100;
      // marks follow the head without the squash, so the ? and the drop never smear
      marks.setAttribute('transform', `translate(${sx} ${by + sy}) rotate(${lean} 300 1440) translate(${hx} ${hy}) scale(${k}) translate(-300 -290)`);
      const k1 = p.qm || 0;
      fxQ.setAttribute('visibility', k1 > 0.01 ? 'visible' : 'hidden');
      fxQ.setAttribute('opacity', Math.min(1, k1 * 2.5));
      const s = p.sweat || 0;
      fxSweat.setAttribute('visibility', s > 0.01 ? 'visible' : 'hidden');
      fxSweat.setAttribute('opacity', Math.min(1, s * 3));
      fxSweat.setAttribute('transform', `translate(0 ${-14 * (1 - s)})`);
      const kp = p.pop || 0;
      pop.setAttribute('visibility', kp > 0.01 ? 'visible' : 'hidden');
      pop.setAttribute('opacity', Math.min(1, kp * 2));
    }
    pose({});
    // framings are [head centre x, stage y of viewBox y 80, scale]; headY is the neutral eye line.
    // A bigger head (B) is framed a little smaller so all three read the same size. Beside the phone the figure has to fit
    // between the frame edge and the zoomed card (stage x 24–372): from its widest left edge (B's mug) to its head's right side.
    const H = M.headY, frame = (cx, headStageY, s) => [cx, headStageY - (H - 80) * s, s];
    const [hx, , hr] = M.poses.neutral.head, fit = Math.min(1, 100 / hr), left = Math.min(...Object.values(M.poses).map((m) => m.box[0]));
    const sSmall = Math.min(1.05 * fit, 348 / (hx + hr - left)), cxSmall = Math.max(215, 24 + (300 - left) * sSmall);
    const anchors = {
      headY: H, hop: 0.5, art: true, left,
      // how far the startle leans back: B stands closest to the zoomed card, so he recoils further and his pop lines clear it
      startle: K === 'b' ? -4 : -2.5,
      BIG: frame(540, 860, 1.75 * fit), SMALL: frame(cxSmall, 930, sSmall), FULL: [215, 1476 - (1440 - 80) * 0.6, 0.6],
    };
    return { pose, anchors, ready, cast: Object.keys(META), poses: M.poses };
  };
})();

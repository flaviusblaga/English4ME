// english4Me · logo animat pe ecranul de intrare (portat din Motion Design/english4me/anim/anim.js).
// Rulează o singură dată și rămâne pe logo. Fundal transparent, fără motion blur (ușor pe telefon).
// prefers-reduced-motion → arată direct cadrul final.
(function () {
  const cv = document.getElementById('login-logo-anim'); if (!cv || !window.GEO) return;
  const B = {
    nose: [0.00, 0.70], bar: [0.70, 1.05], ring: [0.95, 2.00], earL: [2.00, 2.45], earR: [2.12, 2.57],
    tuft: [2.25, 2.80], eyes: [2.45, 2.70], lookL: [2.85, 3.05], lookB: [3.15, 3.40], morph: [3.20, 4.50],
    eng: [4.30, 5.00], me: [4.55, 5.25], four: [4.85, 5.55], bandB: [5.40, 5.95], bandF: [5.70, 6.25],
    lblB: [5.80, 6.40], lblF: [6.05, 6.65], wink: [6.95, 7.35], END: 8.0,
  };
  const COL = { teal: '#0D2629', sea: '#9DB2A9', apr: '#F7934C', burnt: '#D2622A', white: '#FFFFFF' };
  const W = 600, H = 340;
  const clamp01 = v => Math.max(0, Math.min(1, v)), lerp = (a, b, k) => a + (b - a) * k, prog = (t, r) => clamp01((t - r[0]) / (r[1] - r[0]));
  const outCubic = k => 1 - Math.pow(1 - clamp01(k), 3);
  const inOutCubic = k => { k = clamp01(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  const outBack = (k, s = 1.5) => { k = clamp01(k); const c = s + 1; return 1 + c * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
  const fastSlow = k => 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(clamp01(k), 0.65));
  const M = GEO.mark, PT = M.pts, LK = GEO.lockup, P = {};
  for (const k of ['body', 'earL', 'earR', 'inL', 'inR', 'tuft', 'eyeL', 'eyeR', 'nose']) P[k] = new Path2D(M[k]);
  for (const k of ['english', 'four', 'me', 'business', 'family']) P[k] = new Path2D(LK[k]);
  const MK = { x: 26, y: 22, s: 0.82, dy: -14 };
  const m2l = (x, y) => [MK.x + MK.s * x, MK.y + MK.s * (y + MK.dy)];
  const Mc = m2l(131, 131), FIN = { F: [280, 150], k: 1.0 }, K0 = 0.8 * H / 182;
  const scaleAbout = (c, x, y, sx, sy) => { c.translate(x, y); c.scale(sx, sy); c.translate(-x, -y); };
  const rrect = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); return p; };
  function word(c, path, k, color, rise, px) {
    if (k <= 0) return; c.save(); c.globalAlpha = k; const b = (1 - k) * 9 * px; if (b > 0.05) c.filter = `blur(${b}px)`;
    c.translate(0, (1 - k) * rise); c.fillStyle = color; c.fill(path); c.restore();
  }
  function mark(c, t) {
    c.save(); c.translate(MK.x, MK.y); c.scale(MK.s, MK.s); c.translate(0, MK.dy);
    for (const [s, r] of [['L', B.earL], ['R', B.earR]]) {
      const k = outBack(prog(t, r), 1.8); if (k <= 0) continue; const p = PT['ear' + s];
      c.save(); scaleAbout(c, p[0], p[1], k, k); c.fillStyle = COL.teal; c.fill(P['ear' + s], 'evenodd'); c.fillStyle = COL.apr; c.fill(P['in' + s]); c.restore();
    }
    const kt = outBack(prog(t, B.tuft), 1.6);
    if (kt > 0) { c.save(); scaleAbout(c, PT.tuftRoot[0], PT.tuftRoot[1] + 10, 0.6 + 0.4 * kt, kt); c.fillStyle = COL.teal; c.fill(P.tuft); c.restore(); }
    const kb = inOutCubic(prog(t, B.bar)), kr = inOutCubic(prog(t, B.ring)); c.fillStyle = COL.teal;
    if (kb >= 1 && kr >= 1) c.fill(P.body, 'evenodd');
    else {
      if (kb > 0) { c.save(); const p = new Path2D(); p.rect(PT.barL - 6, PT.barY[0] - 4, (PT.barR - PT.barL + 12) * kb, PT.barY[1] - PT.barY[0] + 8); c.clip(p); c.fill(P.body, 'evenodd'); c.restore(); }
      if (kr > 0) { c.save(); const p = new Path2D(); p.moveTo(PT.c[0], PT.c[1]); p.arc(PT.c[0], PT.c[1], 140, 0, -kr * 2 * Math.PI, true); p.closePath(); c.clip(p); c.fill(P.body, 'evenodd'); c.restore(); }
    }
    const ke = outCubic(prog(t, B.eyes));
    if (ke > 0) {
      const look = -5 * (inOutCubic(prog(t, B.lookL)) - inOutCubic(prog(t, B.lookB)));
      const wink = 1 - 0.9 * Math.sin(Math.PI * prog(t, B.wink));
      for (const s of ['L', 'R']) { const p = PT['eye' + s]; c.save(); c.translate(look, 0); scaleAbout(c, p[0], p[1], 1, Math.max(0.06, ke) * (s === 'R' ? wink : 1)); c.fillStyle = COL.teal; c.fill(P['eye' + s], 'evenodd'); c.restore(); }
    }
    const kn = outBack(prog(t, B.nose), 1.7);
    if (kn > 0) { c.save(); scaleAbout(c, PT.nose[0], PT.nose[1], kn, kn); c.fillStyle = COL.burnt; c.fill(P.nose); c.restore(); }
    c.restore();
  }
  const ctx = cv.getContext('2d');
  function size() { const d = Math.min(window.devicePixelRatio || 1, 3); cv.width = W * d; cv.height = H * d; return d; }
  let DPR = size();
  function frame(t) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.filter = 'none';
    const cam = 1 + 0.035 * outCubic(t / B.END), u = fastSlow(prog(t, B.morph));
    const F = [lerp(Mc[0], FIN.F[0], u), lerp(Mc[1], FIN.F[1], u)], k = lerp(K0, FIN.k, u);
    ctx.translate(W / 2, H / 2); ctx.scale(cam * k, cam * k); ctx.translate(-F[0], -F[1]);
    const px = DPR * cam * k, ka = outCubic(prog(t, B.morph));
    if (ka > 0) {
      const bx = lerp(40, 0, u), by = lerp(10, 0, u), bw = lerp(182, 560, u), bh = lerp(206, 300, u), r = lerp(26, 30, u), box = rrect(bx, by, bw, bh, r);
      ctx.save(); ctx.globalAlpha = clamp01(ka / 0.18); ctx.fillStyle = COL.white; ctx.fill(box);
      ctx.save(); ctx.clip(box);
      const wB = 280 * inOutCubic(prog(t, B.bandB)), wF = 280 * inOutCubic(prog(t, B.bandF));
      if (wB > 0) { ctx.fillStyle = COL.teal; ctx.fillRect(0, 256, wB, 44); }
      if (wF > 0) { ctx.fillStyle = COL.sea; ctx.fillRect(280, 256, wF, 44); }
      ctx.restore(); ctx.lineWidth = 6; ctx.strokeStyle = COL.teal; ctx.stroke(rrect(bx + 3, by + 3, bw - 6, bh - 6, r - 3)); ctx.restore();
      word(ctx, P.business, outCubic(prog(t, B.lblB)), COL.white, 6, px);
      word(ctx, P.family, outCubic(prog(t, B.lblF)), COL.teal, 6, px);
    }
    mark(ctx, t);
    word(ctx, P.english, outCubic(prog(t, B.eng)), COL.teal, 14, px);
    word(ctx, P.me, outCubic(prog(t, B.me)), COL.teal, 14, px);
    word(ctx, P.four, outCubic(prog(t, B.four)), COL.burnt, 14, px);
  }
  let t0 = null, done = false;
  function tick(n) { if (t0 === null) t0 = n; const t = Math.min(B.END, (n - t0) / 1000); frame(t); if (t < B.END) requestAnimationFrame(tick); else done = true; }
  window.addEventListener('resize', () => { DPR = size(); if (done) frame(B.END); });
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { done = true; frame(B.END); } else requestAnimationFrame(tick);
  window.replayLogoAnim = () => { t0 = null; done = false; requestAnimationFrame(tick); };
})();

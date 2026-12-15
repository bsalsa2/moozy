/* Moozy side pages: a quiet band of dots, the same language as the home page.
   path: dots drift left to right along a soft curve, from software to campus.
   rings: slow rings, one turning each way, for the campus.
   field: scattered dots, each breathing on its own rhythm.
   With reduced motion the band is drawn once and stays still. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('canvas.pp-dots').forEach((cv) => {
    const ctx = cv.getContext('2d');
    const motif = cv.dataset.motif || 'field';
    const css = getComputedStyle(document.documentElement);
    const fg = (css.getPropertyValue('--fg').trim() || '#1d1a16').replace('#', '');
    const n = parseInt(fg.length === 6 ? fg : '1d1a16', 16);
    const C = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let W = 0, H = 0, P = [], vis = true;
    // the dots make way for the pointer, then drift back
    const ptr = { x: -9999, y: -9999, sx: -9999, sy: -9999 };
    if (!RM && matchMedia('(hover: hover)').matches) {
      addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; }, { passive: true });
      document.addEventListener('pointerleave', () => { ptr.x = ptr.y = -9999; });
    }
    const build = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 11; P = [];
      const N = motif === 'rings' ? (W < 600 ? 180 : 320) : (W < 600 ? 120 : 260);
      for (let i = 0; i < N; i++) P.push({ a: rnd(), b: rnd(), c: rnd(), r: 1.2 + rnd() * 1.6, ph: rnd() * 6.283, w: 0.5 + rnd() });
    };
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      if (ptr.x < -999) { ptr.sx = ptr.sy = -9999; } else if (ptr.sx < -999) { ptr.sx = ptr.x; ptr.sy = ptr.y; } else { ptr.sx += (ptr.x - ptr.sx) * 0.12; ptr.sy += (ptr.y - ptr.sy) * 0.12; }
      const PR = 120;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        let x, y, a = 0.75;
        const br = Math.sin(t * p.w * 1.4 + p.ph);
        if (motif === 'path') {
          const u = (p.a + t * 0.018 * (0.6 + p.w * 0.4)) % 1;
          x = u * W;
          y = H * 0.5 + Math.sin(u * Math.PI * 2 + 0.6) * H * 0.18 + (p.b - 0.5) * H * 0.34 * (0.35 + u);
          a = 0.25 + 0.65 * Math.sin(u * Math.PI);
        } else if (motif === 'rings') {
          const ring = i % 5, R = Math.min(W * 0.42, H * 0.46) * (0.35 + ring * 0.16);
          const ang = (Math.floor(i / 5) / Math.ceil(P.length / 5)) * 6.283 + ring * 0.5 + t * (0.04 + ring * 0.01) * (ring % 2 ? -1 : 1);
          x = W / 2 + Math.cos(ang) * R * 1.6; y = H / 2 + Math.sin(ang) * R * 0.55;
          a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(ang));
        } else {
          x = p.a * W + Math.sin(t * 0.3 * p.w + p.ph) * 4;
          y = p.b * H + Math.cos(t * 0.27 * p.w + p.ph) * 4;
          a = 0.35 + 0.45 * (0.5 + 0.5 * br);
        }
        const dx = x - ptr.sx, dy = y - ptr.sy, d = Math.hypot(dx, dy);
        if (d < PR && d > 0.01) { const f = (1 - d / PR) ** 2 * 34; x += dx / d * f; y += dy / d * f; a = Math.min(1, a + (1 - d / PR) * 0.3); }
        ctx.fillStyle = `rgba(${C[0]},${C[1]},${C[2]},${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, p.r * (1 + 0.22 * br), 0, 6.283); ctx.fill();
      }
    };
    build();
    addEventListener('resize', () => { build(); if (RM) draw(0); });
    if (RM) { draw(0); return; }
    new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(cv);
    const t0 = performance.now();
    const loop = (now) => { if (vis) draw((now - t0) / 1000); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
})();

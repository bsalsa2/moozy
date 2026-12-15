/* Moozy · public site
   No framework, no dependencies. One block per part of the page:
   nav, phone menu, reveal, galleries, dot plot, signals preview (Moozy's real
   baseline rules), environment instruments, species guide, waitlist.
   Everything responds on press, animates only transform and opacity, and
   steps back to plain fades when the visitor asks for reduced motion. */
(() => {
  'use strict';
  window.__moozy = true;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const MINUS = '−';
  const NS = 'http://www.w3.org/2000/svg';
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => RM.matches;
  const fmtPct = (p) => (p === 0 ? '0%' : (p > 0 ? '+' : MINUS) + Math.abs(p) + '%');
  const fmtNum = (v, d = 0) => v.toFixed(d).replace('-', MINUS);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svgEl = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };

  /* ---------- Nav: hairline once scrolled, current section marked ---------- */
  function initNav() {
    const nav = $('#nav');
    if (!nav) return;
    const links = $$('.nav-links a[href^="#"]');
    const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    let raf = 0, scrolled = null, active = -2;
    const update = () => {
      raf = 0;
      const s = scrollY > 4;
      if (s !== scrolled) { scrolled = s; nav.classList.toggle('is-scrolled', s); }
      const line = nav.offsetHeight + 24;
      let idx = -1;
      targets.forEach((t, i) => { if (t && t.offsetParent !== null && t.getBoundingClientRect().top <= line) idx = i; });
      if (idx !== active) {
        active = idx;
        links.forEach((l, i) => (i === idx ? l.setAttribute('aria-current', 'location') : l.removeAttribute('aria-current')));
      }
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* ---------- Phone menu: grows down out of the bar, folds back into it ---------- */
  function initMenu() {
    const btn = $('#menu-btn'), menu = $('#menu'), scrim = $('#menu-scrim');
    if (!btn || !menu) return;
    $$('.menu-li', menu).forEach((li, i) => li.style.setProperty('--i', i));
    let last = null;
    const isOpen = () => menu.classList.contains('on');
    const open = (byKey) => {
      last = document.activeElement;
      menu.classList.add('on'); scrim.classList.add('on');
      menu.removeAttribute('inert');
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-label', 'Close menu');
      document.documentElement.style.overflow = 'hidden';
      const first = $('a', menu);
      if (byKey && first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    };
    const close = (refocus) => {
      menu.classList.remove('on'); scrim.classList.remove('on');
      menu.setAttribute('inert', '');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Open menu');
      document.documentElement.style.overflow = '';
      if (refocus !== false && last) last.focus({ preventScroll: true });
    };
    menu.setAttribute('inert', '');
    // Respond on press, not release: the menu starts moving under the finger.
    btn.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.preventDefault(); isOpen() ? close() : open(); } });
    btn.addEventListener('click', (e) => { if (e.detail === 0) { isOpen() ? close() : open(true); } }); // keyboard
    scrim.addEventListener('click', () => close());
    $$('a', menu).forEach((a) => a.addEventListener('click', () => close(false)));
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const f = [btn, ...$$('a', menu)], first = f[0], end = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
        else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
      }
    });
    matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches && isOpen()) close(false); });
  }

  /* ---------- Reveal: each block settles in once ---------- */
  function initReveal() {
    const els = $$('.rv, .dotplot');
    $$('.rv').forEach((el) => {
      const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('rv'));
      const i = sibs.indexOf(el);
      if (i > 0) el.style.setProperty('--d', Math.min(i, 5) * 0.07 + 's');
    });
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    els.forEach((e) => io.observe(e));
  }

  /* ---------- Galleries: previous / next buttons over native scroll-snap ----------
     The browser's own scrolling gives momentum, snapping and the soft edge. */
  function initGalleries() {
    $$('[data-gallery]').forEach((g) => {
      const ctl = document.querySelector(`[data-gallery-ctl="${g.id}"]`);
      if (!ctl) return;
      const prev = $('[data-dir="-1"]', ctl), next = $('[data-dir="1"]', ctl);
      const step = () => { const c = g.firstElementChild; return c ? c.getBoundingClientRect().width + 12 : g.clientWidth * 0.8; };
      const sync = () => {
        const max = g.scrollWidth - g.clientWidth - 2;
        prev.disabled = g.scrollLeft <= 2;
        next.disabled = g.scrollLeft >= max;
        ctl.hidden = max <= 0;
      };
      [prev, next].forEach((b) => b.addEventListener('click', () => {
        g.scrollBy({ left: Number(b.dataset.dir) * step(), behavior: reduced() ? 'auto' : 'smooth' });
      }));
      g.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
      addEventListener('resize', sync);
      sync();
    });
  }

  /* ---------- Today's app: the dot plot ---------- */
  function initDotplot() {
    const svg = $('#dotplot svg');
    if (!svg) return;
    const X0 = 40, STEP = 32;
    const col = (v) => Math.round(v / 8);
    const cx = (c) => X0 + c * STEP;
    const xv = (v) => X0 + (v / 8) * STEP;
    const POP_Y = 252, HER_Y = 386, GAP = 13;
    const small = matchMedia('(max-width: 640px)').matches, LH = small ? 24 : 16;
    // population (illustrative): normal, mean 56 min, sd 22
    for (let c = 0; c <= 20; c++) {
      const v = c * 8, n = Math.round(11 * Math.exp(-((v - 56) ** 2) / (2 * 22 * 22)));
      for (let k = 0; k < n; k++) {
        svgEl('circle', { class: 'dp-pop dp-a', cx: cx(c), cy: POP_Y - k * GAP, r: (4.7 * (1 - 0.5 * (k / 10))).toFixed(2), style: `--d:${(c * 0.03 + k * 0.025).toFixed(3)}s` }, svg);
      }
    }
    svgEl('line', { class: 'dp-axis', x1: X0 - 12, x2: cx(20) + 12, y1: POP_Y + 12, y2: POP_Y + 12 }, svg);
    // her 13 entries in the 14-day window (MZY-0002 sample record)
    const HER = [110, 95, 120, 92, 68, 94, 105, 100, 115, 98, 108, 96, 104];
    const stack = {};
    HER.forEach((v, i) => {
      const c = col(v), k = (stack[c] = (stack[c] || 0) + 1) - 1;
      svgEl('circle', { class: 'dp-her dp-a', cx: cx(c), cy: HER_Y - k * GAP, r: 4.7, style: `--d:${(1 + i * 0.05).toFixed(2)}s` }, svg);
    });
    svgEl('line', { class: 'dp-axis', x1: X0 - 12, x2: cx(20) + 12, y1: HER_Y + 12, y2: HER_Y + 12 }, svg);
    [0, 40, 80, 120, 160].forEach((v) => {
      svgEl('line', { class: 'dp-axis', x1: xv(v), x2: xv(v), y1: HER_Y + 12, y2: HER_Y + 17 }, svg);
      const tx = svgEl('text', { class: 'dp-tick', x: xv(v), y: HER_Y + (small ? 40 : 32), 'text-anchor': 'middle' }, svg);
      tx.textContent = v + (v === 160 ? ' min' : '');
    });
    const mean = HER.reduce((a, b) => a + b, 0) / HER.length;
    const late = svgEl('g', { class: 'dp-late' }, svg);
    svgEl('line', { class: 'dp-mean', x1: xv(mean), x2: xv(mean), y1: 300, y2: HER_Y + 12 }, late);
    const ml = svgEl('text', { class: 'dp-lab dp-lab-strong', x: xv(mean) + 8, y: 306 }, late); ml.textContent = 'Her μ ' + Math.round(mean) + ' min';
    const lab = (x, y, s, cls = 'dp-lab') => { const e = svgEl('text', { class: cls, x, y }, svg); e.textContent = s; return e; };
    lab(X0 - 12, 26, 'Illustrative breed spread', 'dp-lab dp-lab-strong');
    lab(X0 - 12, 26 + LH, 'Activity, min / day');
    lab(X0 - 12, HER_Y + (small ? 72 : 60), 'MZY-0002 · her 14-day window, 13 entries');
    // today: 48 min. Typical for the breed, far below her own normal.
    const T = 48, tx = xv(T);
    const pct = Math.round(((T - mean) / mean) * 100);
    svgEl('line', { class: 'dp-guide', x1: tx, x2: tx, y1: HER_Y - 10, y2: 82 }, late);
    const tl = svgEl('text', { class: 'dp-lab dp-lab-strong', x: tx + 10, y: 78 }, late); tl.textContent = 'Today · 48 min';
    const tl2 = svgEl('text', { class: 'dp-lab', x: tx + 10, y: 78 + LH }, late); tl2.textContent = 'Typical for the breed';
    svgEl('circle', { class: 'dp-flag dp-a', cx: tx, cy: HER_Y, r: 5.2, style: '--d:1.8s' }, svg);
    svgEl('circle', { class: 'dp-ring', cx: tx, cy: HER_Y, r: 10 }, late);
    const big = svgEl('text', { class: 'dp-flag dp-big', x: tx + 18, y: HER_Y - (small ? 10 : 4) }, late); big.textContent = fmtPct(pct);
    const big2 = svgEl('text', { class: 'dp-lab', x: tx + 18, y: HER_Y + (small ? 14 : 12) }, late); big2.textContent = 'for her';
  }

  /* ---------- Signals: Moozy's baseline rules, live on MZY-0002's record ----------
     Same thresholds, rounding and wording as assets/js/baseline.js. */
  function initDemo() {
    const root = $('#demo');
    if (!root) return;
    const CONFIG = { flagDrop: 30, watchDrop: 20 };
    const RANK = { nominal: 0, watch: 1, flag: 2 };
    // [daysAgo, energy, activity]: the 13 entries in the 14 days before today
    const HIST = [[14, 5, 110], [13, 4, 95], [12, 5, 120], [11, 4, 92], [10, 3, 68], [9, 4, 94], [8, 5, 105], [7, 4, 100], [6, 5, 115], [5, 4, 98], [4, 5, 108], [3, 4, 96], [2, 5, 104]];
    const summarize = (vals) => {
      const n = vals.length, mean = vals.reduce((a, b) => a + b, 0) / n;
      const sd = Math.sqrt(vals.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1));
      return { n, mean, sd };
    };
    const base = { n: HIST.length, energy: summarize(HIST.map((h) => h[1])), activity: summarize(HIST.map((h) => h[2])) };
    const levelForPct = (p) => (p <= -CONFIG.flagDrop ? 'flag' : p <= -CONFIG.watchDrop ? 'watch' : 'nominal');
    function evaluate(e) {
      const notes = [];
      if (e.intake === 'low') notes.push({ level: 'flag', text: 'Barely ate' });
      else if (e.intake === 'partial') notes.push({ level: 'watch', text: 'Ate only some of the food' });
      const WORDS = {
        activity: { flag: 'Much less active than usual', watch: 'Less active than usual' },
        energy: { flag: 'Much lower energy than usual', watch: 'Lower energy than usual' },
      };
      for (const key of ['activity', 'energy']) {
        const mean = base[key].mean;
        const pct = Math.round(((e[key] - mean) / mean) * 100);
        const level = levelForPct(pct);
        if (level !== 'nominal') notes.push({ level, text: `${WORDS[key][level]} · ${fmtPct(pct)}` });
      }
      notes.sort((a, b) => RANK[b.level] - RANK[a.level]);
      return { level: notes.length ? notes[0].level : 'nominal', notes };
    }

    const svg = $('#demo-chart'), act = $('#in-act'), out = $('#out-act');
    const badge = $('#demo-badge'), notesEl = $('#demo-notes'), vs = $('#demo-vs');
    const words = $$('.words span');
    const PX0 = 46, PX1 = 600, PY0 = 18, PY1 = 246, MAX = 160;
    const sx = (i) => PX0 + (i / 13) * (PX1 - PX0);
    const sy = (v) => PY1 - (clamp(v, 0, MAX) / MAX) * (PY1 - PY0);
    const A = base.activity;
    const narrow = matchMedia('(max-width: 640px)').matches;
    const cssVar = (n, d) => (getComputedStyle(document.documentElement).getPropertyValue(n) || '').trim() || d;
    const COL = { get nominal() { return cssVar('--nominal', '#30d158'); }, get watch() { return cssVar('--watch', '#ff9f0a'); }, get flag() { return cssVar('--flag', '#ff453a'); } };
    [0, 40, 80, 120, 160].forEach((v) => {
      svgEl('line', { class: 'dc-grid', x1: PX0, x2: PX1, y1: sy(v), y2: sy(v) }, svg);
      const tx = svgEl('text', { class: 'dc-tick', x: PX0 - 10, y: sy(v) + 4, 'text-anchor': 'end' }, svg); tx.textContent = v;
    });
    const mt = svgEl('text', { class: 'dc-tick', x: PX0 - 10, y: PY0 - (narrow ? 22 : 8), 'text-anchor': 'end' }, svg); mt.textContent = 'min';
    svgEl('rect', { class: 'dc-band', x: PX0, width: PX1 - PX0, y: sy(A.mean + A.sd), height: sy(A.mean - A.sd) - sy(A.mean + A.sd), rx: 4 }, svg);
    svgEl('line', { class: 'dc-mean', x1: PX0, x2: PX1, y1: sy(A.mean), y2: sy(A.mean) }, svg);
    svgEl('line', { class: 'dc-watch', x1: PX0, x2: PX1, y1: sy(A.mean * 0.8), y2: sy(A.mean * 0.8) }, svg);
    svgEl('line', { class: 'dc-flag', x1: PX0, x2: PX1, y1: sy(A.mean * 0.7), y2: sy(A.mean * 0.7) }, svg);
    const rl = (y, s, fill) => { const e = svgEl('text', { class: 'dc-lab', x: PX1 + 8, y: y + 4, fill }, svg); e.textContent = s; };
    if (!narrow) { // on phones these labels would collide with today's value
      rl(sy(A.mean), 'μ', 'currentColor');
      rl(sy(A.mean * 0.8), MINUS + '20', COL.watch);
      rl(sy(A.mean * 0.7), MINUS + '30', COL.flag);
    }
    HIST.forEach((h, i) => {
      if (narrow ? i % 4 === 0 && i < 12 : i % 2 === 0) { const e = svgEl('text', { class: 'dc-tick', x: sx(i), y: PY1 + 24, 'text-anchor': 'middle' }, svg); e.textContent = 'D' + MINUS + h[0]; }
    });
    const tlab = svgEl('text', { class: 'dc-tick', x: sx(13), y: PY1 + 24, 'text-anchor': 'middle', fill: 'currentColor' }, svg); tlab.textContent = 'Today';
    svgEl('polyline', { class: 'dc-line', points: HIST.map((h, i) => `${sx(i)},${sy(h[2])}`).join(' ') }, svg);
    HIST.forEach((h, i) => svgEl('circle', { class: 'dc-pt', cx: sx(i), cy: sy(h[2]), r: 3.4 }, svg));
    const live = svgEl('g', {}, svg);
    const conn = svgEl('line', { class: 'dc-today-line', x1: sx(12), y1: sy(HIST[12][2]), x2: sx(13) }, live);
    const halo = svgEl('circle', { class: 'dc-halo', cx: sx(13), r: 18 }, live);
    const dot = svgEl('circle', { class: 'dc-today', cx: sx(13), r: 7 }, live);
    const vl = svgEl('text', { class: 'dc-lab', x: sx(13) - 16, 'text-anchor': 'end' }, live);

    const ENERGY = ['', 'very low', 'low', 'moderate', 'good', 'high'];
    const dur = (m) => { const r = Math.round(m / 5) * 5, h = Math.floor(r / 60), mm = r % 60; return h ? `${h} h${mm ? ` ${mm} min` : ''}` : `${mm} min`; };
    vs.textContent = `Her usual: ${ENERGY[Math.round(base.energy.mean)]} energy, about ${dur(A.mean)} active · from ${base.n} check-ins`;
    const lw = $('#lw-energy');

    const state = { activity: 48, energy: 4, intake: 'full' };
    let lastLevel = '';
    function update() {
      const ev = evaluate(state);
      const y = sy(state.activity), c = COL[ev.level];
      [halo, dot].forEach((e) => e.setAttribute('cy', y));
      dot.setAttribute('stroke', c); halo.setAttribute('fill', c);
      conn.setAttribute('y2', y); conn.setAttribute('stroke', c);
      vl.setAttribute('y', narrow ? y - 16 : y + 4); vl.setAttribute('fill', c);
      const pct = Math.round(((state.activity - A.mean) / A.mean) * 100);
      vl.textContent = `${state.activity} min · ${fmtPct(pct)}`;
      act.value = state.activity;
      act.style.setProperty('--p', (state.activity / MAX) * 100 + '%');
      out.textContent = state.activity + ' min';
      if (lw) lw.textContent = ENERGY[state.energy].replace(/^./, (ch) => ch.toUpperCase());
      if (ev.level !== lastLevel) {
        lastLevel = ev.level;
        badge.dataset.level = ev.level;
        badge.textContent = ev.level === 'nominal' ? 'Normal' : ev.level === 'watch' ? 'Watch' : 'Flag';
        words.forEach((w) => w.classList.toggle('on', w.dataset.level === ev.level));
      }
      notesEl.innerHTML = ev.notes.length
        ? ev.notes.map((n) => `<li data-level="${n.level}">${esc(n.text)}</li>`).join('')
        : '<li data-level="nominal">Her usual self</li>';
    }

    let intro = null;
    const cancelIntro = () => { if (intro) { cancelAnimationFrame(intro); intro = null; } };
    act.addEventListener('input', () => { cancelIntro(); state.activity = Number(act.value); update(); });
    $$('input[name="energy"]', root).forEach((r) => r.addEventListener('change', () => { cancelIntro(); state.energy = Number(r.value); update(); }));
    $$('input[name="intake"]', root).forEach((r) => r.addEventListener('change', () => { cancelIntro(); state.intake = r.value; update(); }));
    // Drag today's point: it stays under the finger, 1:1, from wherever it was grabbed.
    let drag = null;
    const toSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    svg.addEventListener('pointerdown', (e) => {
      const q = toSvg(e);
      if (q.x < sx(12) + 10) return;
      if (e.pointerType === 'touch' && e.target !== halo && e.target !== dot) return;
      cancelIntro();
      const onPoint = e.target === halo || e.target === dot;
      drag = { offset: onPoint ? q.y - sy(state.activity) : 0 };
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      if (!onPoint) { state.activity = Math.round(clamp(((PY1 - q.y) / (PY1 - PY0)) * MAX, 0, MAX)); update(); }
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const q = toSvg(e);
      state.activity = Math.round(clamp(((PY1 - (q.y - drag.offset)) / (PY1 - PY0)) * MAX, 0, MAX));
      update();
    });
    const end = () => { drag = null; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);

    if (reduced() || !('IntersectionObserver' in window)) { update(); return; }
    // Intro: a normal day slides into a flagged one. Any touch takes over at once.
    state.activity = 104; update();
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now() + 500, from = 104, to = 48, len = 2600;
      const tick = (now) => {
        const p = clamp((now - t0) / len, 0, 1), k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        state.activity = Math.round(lerp(from, to, k)); update();
        intro = p < 1 ? requestAnimationFrame(tick) : null;
      };
      intro = requestAnimationFrame(tick);
    }, { threshold: 0.45 });
    io.observe(root);
  }

  /* ---------- Environment: shared-space resolver and THI ---------- */
  const PRESETS = {
    cattle: { label: 'Cattle', min: -5, max: 25 }, horse: { label: 'Horse', min: 5, max: 25 },
    sheep: { label: 'Sheep', min: 5, max: 25 }, goat: { label: 'Goat', min: 10, max: 27 },
    pig: { label: 'Pig', min: 16, max: 22 }, chicken: { label: 'Chicken', min: 16, max: 27 },
    dog: { label: 'Dog', min: 18, max: 29 }, cat: { label: 'Cat', min: 18, max: 29 },
    rabbit: { label: 'Rabbit', min: 16, max: 22 }, chick: { label: 'Chicks, week 1', min: 32, max: 35, plural: true },
  };
  const deg = (v) => fmtNum(v) + ' °C';
  const range = (a, b) => `${fmtNum(a)}–${b} °C`;

  function initResolver() {
    const root = $('#resolver');
    if (!root) return;
    const inputs = $$('input', root), svg = $('#res-chart'), out = $('#res-out');
    const title = svg.querySelector('title');
    const X0 = 96, X1 = 540, T0 = -10, T1 = 40;
    const x = (t) => X0 + ((t - T0) / (T1 - T0)) * (X1 - X0);
    const names = (list) => {
      const n = list.map((p) => p.label);
      return n.length < 3 ? n.join(' and ') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
    };
    function draw() {
      const sel = inputs.filter((i) => i.checked).map((i) => PRESETS[i.value]);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      if (title) svg.appendChild(title);
      svg.insertAdjacentHTML('beforeend', '<defs><pattern id="hatch-flag" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(255,95,79,.1)"/><line x1="0" y1="0" x2="0" y2="6" stroke="#ff5f4f" stroke-width="1.2"/></pattern></defs>');
      const n = Math.max(1, sel.length);
      const AX = 14 + n * 26 + 30;
      svg.setAttribute('viewBox', `0 0 560 ${AX + 26}`);
      for (let t = T0; t <= T1; t += 10) {
        svgEl('line', { class: 'rc-grid', x1: x(t), x2: x(t), y1: 6, y2: AX }, svg);
        const e = svgEl('text', { class: 'rc-tick', x: x(t), y: AX + 18, 'text-anchor': 'middle' }, svg); e.textContent = fmtNum(t) + (t === T1 ? ' °C' : '');
      }
      svgEl('line', { class: 'rc-axis', x1: X0, x2: X1, y1: AX, y2: AX }, svg);
      if (!sel.length) { out.textContent = 'Pick at least one resident.'; return; }
      const hi = Math.max(...sel.map((p) => p.min)), lo = Math.min(...sel.map((p) => p.max));
      const top = 14, rowH = 26, ok = hi <= lo;
      const bandTop = top - 4, bandH = sel.length * rowH + 4;
      if (ok) svgEl('rect', { class: 'rc-ok', x: x(hi), width: Math.max(1, x(lo) - x(hi)), y: bandTop, height: bandH, rx: 4 }, svg);
      else svgEl('rect', { class: 'rc-bad', x: x(lo), width: x(hi) - x(lo), y: bandTop, height: bandH }, svg);
      sel.forEach((p, i) => {
        const y = top + i * rowH, bh = 8;
        const bind = p.min === hi || p.max === lo;
        svgEl('rect', { class: bind ? 'rc-bar rc-bar-bind' : 'rc-bar', x: x(p.min), width: x(p.max) - x(p.min), y: y + rowH / 2 - bh / 2, height: bh, rx: 4 }, svg);
        const t = svgEl('text', { class: 'rc-name', x: X0 - 12, y: y + rowH / 2 + 4, 'text-anchor': 'end' }, svg); t.textContent = p.label;
      });
      const minBy = sel.filter((p) => p.min === hi), maxBy = sel.filter((p) => p.max === lo);
      if (ok) {
        const l = svgEl('text', { class: 'rc-ok-lab', x: (x(hi) + x(lo)) / 2, y: bandTop + bandH + 14, 'text-anchor': 'middle' }, svg);
        l.textContent = range(hi, lo);
        out.innerHTML = sel.length === 1
          ? `Allowed <b>${range(hi, lo)}</b>, straight from the ${esc(sel[0].label)} preset.`
          : `Allowed <b>${range(hi, lo)}</b>. The minimum is set by ${esc(names(minBy))}, the maximum by ${esc(names(maxBy))}.`;
      } else {
        const verb = (list, s, p) => (list.length > 1 || list[0].plural ? p : s);
        out.innerHTML = `<b class="bad">Conflict.</b> ${esc(names(minBy))} ${verb(minBy, 'needs', 'need')} at least ${deg(hi)}; ${esc(names(maxBy))} ${verb(maxBy, 'tolerates', 'tolerate')} at most ${deg(lo)}. No range works, so Moozy says so instead of guessing.`;
      }
    }
    inputs.forEach((i) => i.addEventListener('change', draw));
    draw();
  }

  function initTHI() {
    const tIn = $('#in-t'), rhIn = $('#in-rh');
    if (!tIn) return;
    const num = $('#thi-num'), badge = $('#thi-badge'), f = $('#thi-f'), needle = $('#thi-needle');
    const outT = $('#out-t'), outRH = $('#out-rh');
    const thi = (tC, rh) => { const tF = (tC * 9) / 5 + 32; return Math.round((tF - (0.55 - 0.0055 * rh) * (tF - 58)) * 10) / 10; };
    function update() {
      const t = Number(tIn.value), rh = Number(rhIn.value), v = thi(t, rh);
      const lvl = v >= 72 ? 'flag' : v >= 68 ? 'watch' : 'nominal';
      num.textContent = fmtNum(v, 1);
      badge.dataset.level = lvl; badge.textContent = lvl === 'flag' ? 'Flag' : lvl === 'watch' ? 'Watch' : 'Normal';
      f.textContent = `${fmtNum((t * 9) / 5 + 32, 1)} °F · ${rh} % RH`;
      needle.style.setProperty('--x', clamp((v - 50) / 40, 0, 1) * 100 + '%');
      outT.textContent = fmtNum(t, 1) + ' °C'; outRH.textContent = rh + ' %';
      tIn.style.setProperty('--p', (t / 40) * 100 + '%'); rhIn.style.setProperty('--p', rh + '%');
    }
    tIn.addEventListener('input', update); rhIn.addEventListener('input', update);
    update();
  }

  /* ---------- Species guide: rows open in place ---------- */
  function initSpecies() {
    const sp = $('#sp');
    if (!sp) return;
    const toggle = (item, open) => {
      const o = open == null ? !item.classList.contains('open') : open;
      item.classList.toggle('open', o);
      $('.sp-row', item).setAttribute('aria-expanded', String(o));
    };
    $$('.sp-item', sp).forEach((it) => $('.sp-row', it).addEventListener('click', () => toggle(it)));
    const fromHash = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); if (t && t.classList.contains('sp-item')) toggle(t, true); };
    addEventListener('hashchange', fromHash); fromHash();
  }

  /* ---------- Waitlist ----------
     Posts straight to the email provider (no server of ours). The endpoint
     lives in data-endpoint on the form. fetch keeps the visitor on the page;
     without JS the form still posts into a hidden frame. */
  function initWaitlist() {
    const form = $('#wl-form');
    if (!form) return;
    const email = $('#wl-email', form), status = $('#wl-status', form), btn = $('.wl-btn', form);
    const endpoint = (form.dataset.endpoint || '').trim();
    if (endpoint) form.action = endpoint;
    const RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const reset = $('#wl-reset', form);
    const KEY = 'herd-waitlist';
    const say = (state, msg) => { form.dataset.state = state; status.textContent = msg; };
    const mask = (v) => { const [u, d] = v.split('@'); return u.slice(0, 1) + '•••@' + d; };
    const remember = (v) => { try { localStorage.setItem(KEY, JSON.stringify({ who: mask(v), at: Date.now() })); } catch (_) {} };
    const recall = () => {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        if (raw === '1') return { who: '' };
        const o = JSON.parse(raw);
        return o && typeof o === 'object' ? o : null;
      } catch (_) { return null; }
    };
    const joined = (on) => {
      document.documentElement.classList.toggle('wl-joined', on);
      if (reset) reset.hidden = !on;
    };
    const showJoined = (who) => {
      say('done', who
        ? 'You’re on the waitlist as ' + who + '. We’ll email you when a spot opens.'
        : 'You’re on the waitlist. We’ll email you when a spot opens.');
      joined(true);
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = email.value.trim();
      if (form.elements.website && form.elements.website.value) return; // bot
      if (!RE.test(v)) { say('error', 'That email doesn’t look right. Check it and try again.'); email.focus(); return; }
      if (!endpoint) { say('error', 'The waitlist isn’t open yet. Check back soon.'); return; }
      btn.disabled = true; say('busy', 'Adding you…');
      try {
        const body = new FormData(form);
        body.delete('website');
        await fetch(endpoint, { method: 'POST', body, mode: 'no-cors' });
        remember(v);
        say('done', 'Almost there. Open the email from Moozy and tap the confirm link to keep your spot.');
        joined(true);
      } catch (_) {
        say('error', 'Couldn’t reach the waitlist. Check your connection and try again.');
      } finally { btn.disabled = false; }
    });
    email.addEventListener('input', () => { if (form.dataset.state === 'error') say('', ''); });
    if (reset) reset.addEventListener('click', () => {
      try { localStorage.removeItem(KEY); } catch (_) {}
      joined(false); say('', ''); email.value = ''; email.focus();
    });
    const saved = recall();
    if (saved) showJoined(saved.who || '');
  }

  initNav();
  initMenu();
  initReveal();
  initGalleries();
  initDotplot();
  initDemo();
  initResolver();
  initTHI();
  initSpecies();
  initWaitlist();
})();

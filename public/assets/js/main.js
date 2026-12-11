/* Riccardo Gatta · Makeup Artist — regia del sito (R11 "Trucco a strati") */
document.documentElement.classList.remove('no-js');
(() => {
  'use strict';
  const M = window.Motion;
  if (!M) return;
  const reduce = M.reduce;
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  if (!reduce) root.classList.add('js-intro');
  M.fitUnit({ W: 1440, H: 900 });

  /* ---------- Nav ---------- */
  const nav = $('.nav');
  const onScrollNav = () => nav.classList.toggle('is-solid', scrollY > innerHeight * 0.6);
  addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();

  const burger = $('.nav__burger'), menu = $('#menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
    menu.hidden = !open; document.body.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* ---------- Titolo che riempie il riquadro ---------- */
  const fitAll = () => Promise.all($$('.fitword').map((svg) => M.fitWord(svg, svg.dataset.word, { family: '"Bodoni Moda"', weight: 500 })));

  /* ---------- Intro (timeline unica) ---------- */
  const lines = $$('.hero__line > svg');
  const ui = $$('[data-intro="ui"]');
  const face = $('.hero__face');
  const startIntro = () => {
    const ezT = 'cubic-bezier(.16,.84,.24,1)', ez = 'cubic-bezier(.2,.8,.2,1)';
    const tracks = [
      { el: lines[0], from: 0, to: 1.1, kf: [{ transform: 'translateY(102%)' }, { transform: 'translateY(0)' }], easing: ezT },
      { el: lines[1], from: 0.14, to: 1.24, kf: [{ transform: 'translateY(102%)' }, { transform: 'translateY(0)' }], easing: ezT },
      { el: face, from: 0.1, to: 1.4, kf: [{ opacity: 0, transform: 'translate(-50%, 6%)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], easing: ez },
      ...ui.map((el, i) => ({ el, from: 0.6 + i * 0.025, to: 1.25 + i * 0.025, kf: [{ opacity: 0 }, { opacity: 1 }], easing: ez })),
    ];
    const tl = M.timeline(1.6, tracks);
    tl.play(() => {
      root.classList.remove('js-intro');
      tl.anims.forEach((a) => { try { a.commitStyles(); } catch (e) { /* elementi non renderizzati */ } a.cancel(); });
      face.style.transform = ''; face.style.opacity = '';
      lines.forEach((l) => { l.style.transform = ''; });
      ui.forEach((el) => { el.style.opacity = ''; });
    });
  };
  M.whenReady([], 3500).then(() => fitAll().catch(() => {}).then(startIntro));
  // Paracadute: se qualcosa va storto, dopo 5 s tutto è comunque visibile
  setTimeout(() => root.classList.remove('js-intro'), 5000);

  /* ---------- Hero: il trucco si compone allo scroll ---------- */
  const hero = $('.hero');
  const svgFace = $('.face');
  const titleBox = $('.hero__title');
  const foundR = $('.found-r');
  const layers = $$('.face .lyr').map((el) => ({
    el,
    from: +el.dataset.from, to: +el.dataset.to,
    sx: +el.dataset.sx, sy: +el.dataset.sy,
    ease: el.dataset.back ? M.backOut(+el.dataset.back) : M.easeOutCubic,
  }));
  const STEPS = [
    [0.06, 'Incarnato luminoso'], [0.18, 'Contouring'], [0.28, 'Sopracciglia'], [0.36, 'Ombretto'],
    [0.46, 'Eyeliner e ciglia'], [0.58, 'Labbra rubino'], [0.70, 'Punti luce'],
  ];
  const numEl = $('[data-step-num]'), labEl = $('[data-step-label]'), bar = $('.hero__barfill');
  let curStep = 0, curDone = false;
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let dustBoost = 0;

  const setStep = (idx, done) => {
    if (idx === curStep && done === curDone) return;
    const dir = idx > curStep || (done && !curDone) ? 1 : -1;
    curStep = idx; curDone = done;
    M.maskSwap(numEl, done ? '✦' : String(idx + 1).padStart(2, '0'), dir);
    M.maskSwap(labEl, done ? 'Look completo' : STEPS[idx][1], dir);
  };
  // testo iniziale dentro uno span, per le maschere
  [numEl, labEl].forEach((el) => { const t = el.textContent; el.textContent = ''; const s = document.createElement('span'); s.style.display = 'block'; s.textContent = t; el.appendChild(s); });

  const render = (p) => {
    const k = M.easeOutCubic(M.seg(p, 0.06, 0.22));
    foundR.setAttribute('r', (k * 600).toFixed(1));
    layers.forEach((l) => M.assemble(l.el, p, l));
    const c = easeIO(M.seg(p, 0.04, 0.86));
    const mob = root.classList.contains('is-mob');
    svgFace.style.transform = `translateY(${(c * (mob ? -9 : 7)).toFixed(3)}%) scale(${(1 + (mob ? 0.22 : 0.32) * c).toFixed(4)})`;
    titleBox.style.transform = `translate(-50%, ${(-c * 6).toFixed(3)}%)`;
    titleBox.style.opacity = (1 - 0.45 * c).toFixed(3);
    bar.style.transform = `scaleX(${M.seg(p, 0.04, 0.86).toFixed(4)})`;
    let idx = 0;
    STEPS.forEach((s, i) => { if (p >= s[0]) idx = i; });
    setStep(idx, p >= 0.86);
    dustBoost = M.seg(p, 0.68, 0.8) * (1 - M.seg(p, 0.92, 1));
  };
  if (reduce) render(1);
  else M.scrollStory(hero, (sp) => render(sp));

  /* ---------- Polvere dorata ---------- */
  const canvas = $('.hero__dust');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const mob = root.classList.contains('is-mob');
    const N = mob ? 36 : 70;
    let W = 0, H = 0, dpr = 1, visible = true;
    const parts = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 1.8, v: 14 + Math.random() * 20, ph: Math.random() * 6.28, tw: 0.6 + Math.random() * 1.6 }));
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size, { passive: true });
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(canvas);
    let last = performance.now();
    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000, extra = 1 + dustBoost * 0.8;
      parts.forEach((q, i) => {
        if (i > N / (1.8) && dustBoost < 0.05 && i % 2) return; // meno particelle fuori dalla fase "punti luce"
        if (!reduce) { q.y += (q.v * dt) / H * extra; if (q.y > 1.02) { q.y = -0.02; q.x = Math.random(); } }
        const x = q.x * W + Math.sin(t * 0.6 + q.ph) * 12, y = q.y * H;
        const a = (0.35 + 0.65 * Math.abs(Math.sin(t * q.tw + q.ph))) * (0.55 + 0.45 * extra / 1.8);
        const r = q.s * (1 + dustBoost * 0.6);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
        g.addColorStop(0, `rgba(255,236,200,${a})`); g.addColorStop(0.35, `rgba(226,192,141,${a * 0.55})`); g.addColorStop(1, 'rgba(201,162,107,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, 6.2832); ctx.fill();
      });
      if (!reduce) requestAnimationFrame(loop);
    };
    const loop = (now) => { if (visible) draw(now); else { last = now; requestAnimationFrame(loop); } };
    if (reduce) draw(performance.now()); else requestAnimationFrame(loop);
  }

  /* ---------- Rivelazioni allo scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach((el, i) => {
    if (reduce) { el.classList.add('is-visible'); return; }
    el.style.transitionDelay = `${(i % 3) * 80}ms`;
    io.observe(el);
  });

  /* ---------- Manifesto: le parole si accendono scorrendo ---------- */
  const mt = $('[data-words]');
  if (mt) {
    const txt = mt.textContent.trim();
    mt.setAttribute('aria-label', txt); mt.textContent = '';
    const words = txt.split(/\s+/).map((w) => {
      const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); s.textContent = w;
      mt.appendChild(s); mt.appendChild(document.createTextNode(' ')); return s;
    });
    if (reduce) words.forEach((w) => w.classList.add('on'));
    else {
      const upd = () => {
        const r = mt.getBoundingClientRect();
        const p = M.clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35));
        const n = Math.round(p * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < n));
      };
      addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); upd();
    }
  }

  /* ---------- Portfolio: filtri con indicatore che scivola ---------- */
  const tabs = $$('.tab'), ind = $('.tabs__ind'), items = $$('.g');
  const moveInd = (t) => { ind.style.width = `${t.offsetWidth}px`; ind.style.transform = `translateX(${t.offsetLeft}px)`; ind.style.top = `${t.offsetTop}px`; };
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((x) => { x.classList.toggle('is-active', x === t); x.setAttribute('aria-pressed', String(x === t)); });
    moveInd(t);
    const f = t.dataset.filter;
    items.forEach((it) => {
      const show = f === 'tutti' || it.dataset.cat === f;
      it.classList.toggle('is-hidden', !show);
      if (show && !reduce) it.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }));
  const act = () => moveInd($('.tab.is-active'));
  act(); addEventListener('resize', act, { passive: true });
  if (document.fonts) document.fonts.ready.then(act);

  /* ---------- Foglio a schermo intero ---------- */
  const sheet = $('.sheet'), sImg = $('.sheet__img'), sClose = $('.sheet__close');
  let opener = null, openRect = null;
  const openSheet = (btn) => {
    opener = btn; const img = $('img', btn);
    openRect = img.getBoundingClientRect();
    sImg.src = btn.dataset.full; sImg.alt = img.alt;
    sheet.hidden = false; document.body.classList.add('menu-open');
    M.growFromRect(sheet, openRect, { ms: 900 });
    sClose.focus({ preventScroll: true });
  };
  const closeSheet = () => {
    if (sheet.hidden) return;
    const r = opener ? $('img', opener).getBoundingClientRect() : openRect;
    const a = M.growFromRect(sheet, r, { ms: 700, reverse: true });
    const done = () => { sheet.hidden = true; document.body.classList.remove('menu-open'); if (opener) opener.focus({ preventScroll: true }); };
    if (a && !reduce) a.addEventListener('finish', done, { once: true }); else done();
  };
  $$('.g__btn').forEach((b) => b.addEventListener('click', () => openSheet(b)));
  sClose.addEventListener('click', closeSheet);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
})();

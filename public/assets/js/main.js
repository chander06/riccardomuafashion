/* Riccardo Gatta · Makeup Artist — interazioni (JS puro, nessuna libreria) */
document.documentElement.classList.remove('no-js');

(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var range = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* Apertura */
  window.addEventListener('load', function () {
    requestAnimationFrame(function () { document.documentElement.classList.add('is-loaded'); });
  });
  // rete lenta: mostra comunque il titolo dopo 1,6 s
  setTimeout(function () { document.documentElement.classList.add('is-loaded'); }, 1600);

  /* Anno nel footer */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Nav */
  var nav = document.querySelector('[data-nav]');
  function onNav() { if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 40); }

  /* Reveal */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }) : null;
  document.querySelectorAll('[data-reveal]').forEach(function (el) { (reduce || !io) ? el.classList.add('is-visible') : io.observe(el); });

  /* WhatsApp: in bozza il numero non c'è ancora → apre il DM Instagram */
  document.querySelectorAll('[data-placeholder="whatsapp"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      window.open('https://ig.me/m/riccardomua_fashion', '_blank', 'noopener');
    });
  });

  /* ---------- 1. ZOOM MACRO ---------- */
  var macro = document.querySelector('[data-macro]');
  var portrait = macro && macro.querySelector('[data-portrait]');
  var pImg = macro && macro.querySelector('[data-portrait-img]');
  var title = macro && macro.querySelector('[data-title]');
  var hint = macro && macro.querySelector('.macro__hint');
  var shots = macro ? Array.prototype.slice.call(macro.querySelectorAll('[data-shot]')) : [];
  var ticks = macro ? macro.querySelectorAll('.macro__ticks li') : [];
  var EYE = { x: 0.44, y: 0.31 };          // posizione dell'occhio nella foto (frazioni)
  var WIN = [[0.25, 0.48], [0.48, 0.71], [0.71, 1.01]];
  var mobile = false;

  function setOrigin() {
    if (!portrait || !pImg) return;
    mobile = window.innerWidth <= 700;
    var W = portrait.clientWidth, H = portrait.clientHeight;
    var iw = pImg.naturalWidth || 1296, ih = pImg.naturalHeight || 1680;
    var s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s;
    var ox = (W - w) * 0.5 + EYE.x * w, oy = (H - h) * 0.28 + EYE.y * h;
    portrait.style.setProperty('--ox', ox.toFixed(1) + 'px');
    portrait.style.setProperty('--oy', oy.toFixed(1) + 'px');
  }

  function renderMacro(p) {
    // ritratto: la camera entra verso l'occhio
    var z = easeInOut(range(p, 0, 0.3));
    portrait.style.transform = 'scale(' + (1 + z * 3.4).toFixed(4) + ')';
    portrait.style.filter = 'blur(' + (range(p, 0.13, 0.3) * 12).toFixed(2) + 'px)';
    portrait.style.opacity = (1 - range(p, 0.24, 0.33)).toFixed(3);
    // titolo: si dissolve
    var t = range(p, 0, 0.12);
    title.style.opacity = (1 - t).toFixed(3);
    title.style.transform = 'translate3d(0,' + (-t * 70).toFixed(1) + 'px,0)';
    title.style.filter = t > 0.01 ? 'blur(' + (t * 12).toFixed(1) + 'px)' : '';
    title.style.visibility = t >= 1 ? 'hidden' : '';
    if (hint) hint.style.opacity = (1 - range(p, 0, 0.04)).toFixed(2);
    // dettagli macro
    shots.forEach(function (sh, i) {
      var a = WIN[i][0], b = WIN[i][1], last = i === shots.length - 1;
      var inT = range(p, a - 0.03, a + 0.06);
      var outT = last ? 0 : range(p, b - 0.04, b + 0.02);
      var op = inT * (1 - outT);
      sh.style.opacity = op.toFixed(3);
      sh.style.visibility = op <= 0.001 ? 'hidden' : '';
      var local = range(p, a - 0.03, b);
      var frame = sh.firstElementChild, img = frame.firstElementChild, cap = sh.lastElementChild;
      var e = easeOut(inT);
      var ins = (1 - e) * (mobile ? 8 : 14);
      var rad = mobile ? 0 : 28;
      frame.style.clipPath = 'inset(' + ins.toFixed(2) + '% ' + (ins * 0.8).toFixed(2) + '% round ' + rad + 'px)';
      var endScale = last ? 1 - range(p, 0.9, 1) * 0.08 : 1;
      frame.style.transform = 'scale(' + endScale.toFixed(4) + ')';
      img.style.transform = 'scale(' + (1.28 - local * 0.28).toFixed(4) + ')';
      var c = easeOut(range(p, a + 0.02, a + 0.1)) * (1 - outT);
      cap.style.opacity = c.toFixed(3);
      cap.style.filter = c < 0.99 ? 'blur(' + ((1 - c) * 10).toFixed(1) + 'px)' : '';
      cap.style.translate = '0 ' + ((1 - c) * 30).toFixed(1) + 'px';
    });
    var step = p < WIN[0][0] ? 0 : p < WIN[1][0] ? 1 : p < WIN[2][0] ? 2 : 3;
    for (var k = 0; k < ticks.length; k++) ticks[k].classList.toggle('is-on', k === step);
  }

  var target = 0, current = 0, raf = 0;
  function macroProgress() {
    var r = macro.getBoundingClientRect();
    return clamp(-r.top / (r.height - window.innerHeight), 0, 1);
  }
  function loop() {
    current += (target - current) * (mobile ? 0.22 : 0.12);
    if (Math.abs(target - current) < 0.0005) current = target;
    renderMacro(current);
    raf = current !== target ? requestAnimationFrame(loop) : 0;
  }

  /* ---------- 2. MANIFESTO: parole che si accendono ---------- */
  var words = [];
  var wSec = document.querySelector('[data-words]');
  var wText = wSec && wSec.querySelector('[data-words-text]');
  if (wText && !reduce) {
    var gold = ['rivela.', 'farla', 'vedere.'];
    var txt = wText.textContent.trim();
    wText.setAttribute('aria-label', txt);
    wText.textContent = '';
    txt.split(/\s+/).forEach(function (w, i, arr) {
      var s = document.createElement('span');
      s.className = 'w' + (gold.indexOf(w) > -1 ? ' is-gold' : '');
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      wText.appendChild(s);
      if (i < arr.length - 1) wText.appendChild(document.createTextNode(' '));
      words.push(s);
    });
  }
  function renderWords() {
    if (!words.length) return;
    var r = wText.getBoundingClientRect(), vh = window.innerHeight;
    var p = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.38), 0, 1);
    var n = Math.round(p * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle('is-lit', i < n);
  }

  /* ---------- 3. LOOKS: scorrimento orizzontale su desktop ---------- */
  var hSec = document.querySelector('[data-hscroll]');
  var track = hSec && hSec.querySelector('[data-track]');
  var hOn = false;
  function setupH() {
    if (!hSec || !track) return;
    hOn = !reduce && window.innerWidth >= 900;
    hSec.classList.toggle('is-h', hOn);
    if (!hOn) { hSec.style.removeProperty('--hh'); return; }
    var dist = Math.max(0, track.scrollWidth - window.innerWidth + Math.max(20, (window.innerWidth - 1240) / 2) + 40);
    hSec.style.setProperty('--hx', dist + 'px');
    hSec.style.setProperty('--hh', (window.innerHeight + dist) + 'px');
  }
  function renderH() {
    if (!hOn) return;
    var r = hSec.getBoundingClientRect();
    var p = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
    hSec.style.setProperty('--hp', p.toFixed(4));
  }

  /* ---------- 4. SERVIZI: foto che segue il cursore (solo desktop) ---------- */
  var fl = document.querySelector('[data-svc-float]');
  if (fl && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    document.querySelectorAll('.svc__row').forEach(function (row) {
      row.addEventListener('mouseenter', function () { if (fl.getAttribute('src') !== row.dataset.img) fl.src = row.dataset.img; fl.classList.add('is-on'); });
      row.addEventListener('mouseleave', function () { fl.classList.remove('is-on'); });
    });
    window.addEventListener('mousemove', function (e) {
      fl.style.setProperty('--mx', e.clientX + 'px');
      fl.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });
  }

  /* ---------- Scroll unico ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      onNav();
      if (macro && !reduce) { target = macroProgress(); if (!raf) raf = requestAnimationFrame(loop); }
      renderWords();
      renderH();
    });
  }
  function onResize() { setOrigin(); setupH(); onScroll(); }

  if (macro && !reduce) {
    setOrigin();
    if (pImg && !pImg.complete) pImg.addEventListener('load', setOrigin);
    target = current = macroProgress();
    renderMacro(current);
  } else if (macro) {
    shots.forEach(function (sh) { sh.style.display = 'none'; });
  }
  setupH();
  onNav(); renderWords(); renderH();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
})();

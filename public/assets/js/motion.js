/* motion.js — kit di movimento "MotionSites" per i siti SBL.
   Nessuna dipendenza, compatibile con la CSP (file esterno, solo CSSOM e Web Animations).
   Uso: copia in public/assets/js/motion.js e caricalo PRIMA di main.js con <script src defer>. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOutQuad = (k) => 1 - (1 - k) * (1 - k);

  /* 1. Unità di design: tutto si disegna su una tela fissa (es. 1440×900) e si scala con --u. */
  function fitUnit({ el = document.documentElement, W = 1440, H = 900, mW = 640, mH = 620, mPad = 200, bp = 820 } = {}) {
    const set = () => {
      const vw = innerWidth, vh = innerHeight;
      const mob = vw <= bp || vh > vw;
      const u = mob ? Math.min(vw / mW, (vh - mPad) / mH) : Math.min(vw / W, vh / H);
      el.style.setProperty('--u', `${u}px`);
      el.style.setProperty('--n', `${clamp(Math.min(vw / W, vh / H), 0.5, 1.3)}px`);
      el.classList.toggle('is-mob', mob);
    };
    set();
    addEventListener('resize', set, { passive: true });
    return set;
  }

  /* 2. Aspetta immagini/video/font prima dell'intro, con paracadute. */
  function whenReady(els = [], failsafeMs = 5000) {
    return new Promise((res) => {
      let done = false;
      const go = () => { if (!done) { done = true; res(); } };
      setTimeout(go, failsafeMs);
      const waits = els.filter(Boolean).map((el) => {
        if (el.tagName === 'VIDEO') {
          return el.readyState >= 4 ? 0 : new Promise((r) => el.addEventListener('canplaythrough', r, { once: true }));
        }
        return el.decode ? el.decode().catch(() => 0) : 0;
      });
      if (document.fonts) waits.push(document.fonts.ready);
      Promise.all(waits).then(() => setTimeout(go, 120));
    });
  }

  /* 3. Timeline master: tante animazioni, un solo orologio (come un montaggio video).
     tracks: [{ el, from, to, kf: [{...},{...}], easing }]  (from/to in secondi) */
  function timeline(total, tracks) {
    const anims = tracks.filter((t) => t.el).map((t) => {
      const a = t.el.animate(t.kf, {
        duration: Math.max(1, (t.to - t.from) * 1000), delay: t.from * 1000,
        fill: 'both', easing: t.easing || 'linear',
      });
      a.pause();
      return a;
    });
    return {
      anims,
      play(onDone) {
        if (reduce) { anims.forEach((a) => a.finish()); onDone && onDone(); return; }
        const t0 = performance.now(), end = total * 1000;
        const tick = (now) => {
          const ms = Math.min(now - t0, end);
          anims.forEach((a) => { a.currentTime = ms; });
          if (ms < end) requestAnimationFrame(tick);
          else { anims.forEach((a) => a.finish()); onDone && onDone(); }
        };
        requestAnimationFrame(tick);
      },
    };
  }

  /* 4. Curve misurate: punti [t, valore] uniti con smoothstep. */
  function curve(points) {
    return (t) => {
      if (t <= points[0][0]) return points[0][1];
      for (let i = 1; i < points.length; i++) {
        const [t1, c1] = points[i], [t0, c0] = points[i - 1];
        if (t <= t1) { const k = (t - t0) / (t1 - t0); return c0 + (c1 - c0) * k * k * (3 - 2 * k); }
      }
      return points[points.length - 1][1];
    };
  }
  /* Ritmo "lento, scatto, assestamento morbido" del pannello che copre la slide. */
  const WIPE = [[0, 0], [.031, .006], [.134, .012], [.206, .023], [.278, .047], [.34, .07], [.412, .105], [.485, .158],
    [.546, .246], [.583, .55], [.62, .825], [.69, .9], [.79, .94], [.85, .956], [.93, .975], [1, 1]];

  /* 5. Slider a tendina con parallasse. Ogni slide contiene layer con data-depth="0.4" ecc.
     Più alto il depth, più il layer viaggia (frutta/oggetti > titolo > prodotto). */
  function wipeSlider(slides, { duration = 970, points = WIPE, drift = 0.14, onChange } = {}) {
    const cov = curve(points);
    const layers = (s) => [...s.querySelectorAll('[data-depth]')];
    let cur = 0, busy = false;
    slides.forEach((s, i) => { s.style.zIndex = i ? 0 : 2; s.hidden = i !== 0; });
    function go(to, dir) {
      if (busy || to === cur) return;
      const A = slides[cur], B = slides[to];
      onChange && onChange(to, dir);
      if (reduce) { A.hidden = true; A.style.zIndex = 0; B.hidden = false; B.style.zIndex = 2; cur = to; return; }
      busy = true; B.hidden = false; B.style.zIndex = 1; A.style.zIndex = 2;
      const W = A.clientWidth, la = layers(A), lb = layers(B), t0 = performance.now();
      const step = (now) => {
        const t = (now - t0) / duration, c = cov(clamp(t));
        A.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
        la.forEach((l) => { l.style.translate = `${-dir * c * drift * W}px 0`; });
        const k = easeOutQuad(clamp((t - 0.5) / 0.42));
        lb.forEach((l) => { l.style.translate = `${dir * (1 - k) * (+l.dataset.depth || 0) * W}px 0`; });
        if (t < 1 || k < 1) { requestAnimationFrame(step); return; }
        A.hidden = true; A.style.clipPath = ''; A.style.zIndex = 0; B.style.zIndex = 2;
        la.concat(lb).forEach((l) => { l.style.translate = ''; });
        cur = to; busy = false;
      };
      requestAnimationFrame(step);
    }
    const n = slides.length;
    return {
      next: () => go((cur + 1) % n, 1),
      prev: () => go((cur - 1 + n) % n, -1),
      go: (i) => go(i, i > cur ? 1 : -1),
      get index() { return cur; },
    };
  }

  /* Controlli: autoplay che si ferma dopo un'interazione, frecce tastiera, swipe. */
  function sliderControls(slider, stage, { every = 2600, pauseMs = 6000 } = {}) {
    let last = -Infinity, sx = 0, sy = 0;
    const touch = () => { last = performance.now(); };
    setInterval(() => {
      if (document.visibilityState === 'visible' && performance.now() - last > pauseMs) slider.next();
    }, every);
    addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { touch(); slider.next(); }
      if (e.key === 'ArrowLeft') { touch(); slider.prev(); }
    });
    stage.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    addEventListener('pointerup', (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { touch(); dx < 0 ? slider.next() : slider.prev(); }
    });
    return touch; // chiamalo anche dai click su tab e frecce
  }

  /* 6. Video "scrubbato" dallo scroll: il video non parte mai, è lo scroll a muovere il tempo.
     track = contenitore alto (es. 400vh) con dentro .scene sticky. map = funzione 0→1. */
  function knee(k, a) { return (p) => (p < k ? (p / k) * a : a + ((p - k) / (1 - k)) * (1 - a)); }
  function scrubVideo(video, track, map = (p) => p) {
    if (reduce || !video || !track) return;
    let cur = 0, target = 0;
    const dur = () => Math.max(0, (video.duration || 0) - 1 / 48);
    const read = () => {
      const r = track.getBoundingClientRect(), end = r.height - innerHeight;
      target = map(clamp(end > 0 ? -r.top / end : 0)) * dur();
    };
    const loop = () => {
      cur += (target - cur) * 0.22;
      if (dur() && !video.seeking && Math.abs(video.currentTime - cur) > 1 / 60) video.currentTime = cur;
      requestAnimationFrame(loop);
    };
    // iOS: un play/pause al primo tocco "sblocca" il seek.
    addEventListener('touchstart', () => { video.play().then(() => video.pause()).catch(() => {}); }, { once: true, passive: true });
    addEventListener('scroll', read, { passive: true });
    addEventListener('resize', read, { passive: true });
    video.addEventListener('loadedmetadata', read);
    video.pause(); read(); requestAnimationFrame(loop);
  }

  /* 7. Loop video senza stacco: due copie dello stesso clip in dissolvenza incrociata.
     useSeconds = parte del clip da usare (taglia la coda se i colori "derivano"). */
  function seamlessLoop(a, b, useSeconds, fade = 0.7) {
    if (reduce || !a || !b) return;
    let act = a, idle = b;
    [a, b].forEach((v) => { v.muted = true; v.playsInline = true; v.style.transition = `opacity ${fade}s linear`; v.style.opacity = 0; });
    const start = (v) => { v.currentTime = 0; v.play().catch(() => {}); v.style.opacity = 1; };
    start(act);
    const check = (v) => {
      if (v !== act || v.currentTime < useSeconds - fade - 0.05) return;
      const old = act; start(idle); old.style.opacity = 0;
      setTimeout(() => old.pause(), (fade + 0.1) * 1000);
      act = idle; idle = old;
    };
    a.addEventListener('timeupdate', () => check(a));
    b.addEventListener('timeupdate', () => check(b));
  }

  /* 8. Titolo lettera per lettera, accessibile. Ritorna gli span da animare. */
  function splitLetters(el) {
    const txt = el.textContent.trim();
    el.setAttribute('aria-label', txt);
    el.textContent = '';
    return [...txt].map((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch;
      s.setAttribute('aria-hidden', 'true');
      s.style.display = 'inline-block';
      s.style.setProperty('--i', i);
      el.appendChild(s);
      return s;
    });
  }

  /* 9. Ritaglio da "foglio" di scontorni (sprite): un PNG trasparente con più oggetti.
     box = [x, y, w, h] in pixel del foglio; W = larghezza voluta; size = lato del foglio. */
  function spriteCrop(el, url, box, W, size = 2048) {
    const [bx, by, bw, bh] = box, s = W / bw;
    Object.assign(el.style, {
      width: `${W}px`, height: `${bh * s}px`, backgroundImage: `url("${url}")`,
      backgroundSize: `${size * s}px ${size * s}px`, backgroundPosition: `${-bx * s}px ${-by * s}px`,
      backgroundRepeat: 'no-repeat',
    });
  }

  /* 10. Aiuti per le scene guidate dallo scroll (stile Mossline): un solo progresso 0→1,
     ogni elemento entra/esce in una sua finestra seg(p, da, a). */
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const damp = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt)); // molla esponenziale
  function scrollStory(section, onFrame) {
    let sp = 0, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(64, now - last); last = now;
      const r = section.getBoundingClientRect();
      const p = clamp(-r.top / (section.offsetHeight - innerHeight));
      sp = reduce ? p : sp + (p - sp) * (1 - Math.pow(0.86, dt / 16.7));
      if (Math.abs(p - sp) < 0.0002) sp = p;
      onFrame(sp, dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* 11. Testo che cambia scorrendo dentro una maschera (didascalie, titoli di slide).
     mask = elemento con overflow:hidden; dir = +1 entra dal basso, -1 dall'alto. */
  function maskSwap(mask, text, dir = 1, ms = 650) {
    const s = document.createElement('span');
    s.textContent = text;
    s.style.display = 'block';
    if (mask.children.length) { s.style.position = 'absolute'; s.style.inset = '0'; }
    mask.style.position = mask.style.position || 'relative';
    const old = [...mask.children].filter((c) => !c.dataset.leaving);
    mask.appendChild(s);
    if (reduce) { old.forEach((o) => o.remove()); s.style.position = ''; return; }
    const opt = { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' };
    s.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], opt);
    old.forEach((o) => {
      o.dataset.leaving = '1';
      o.animate([{ transform: getComputedStyle(o).transform === 'none' ? 'none' : getComputedStyle(o).transform },
        { transform: `translateY(${-dir * 105}%)` }], opt).onfinish = () => { o.remove(); s.style.position = ''; };
    });
  }

  /* 12. Un foglio a schermo intero che "nasce" da una card (rect = card.getBoundingClientRect()). */
  function growFromRect(sheet, rect, { ms = 1050, rotate = 0, reverse = false } = {}) {
    const W = innerWidth, H = innerHeight;
    const small = { clipPath: `inset(${rect.top}px ${W - rect.right}px ${H - rect.bottom}px ${rect.left}px round 6px)`, transform: `rotate(${rotate}deg)` };
    const full = { clipPath: 'inset(0 0 0 0 round 0)', transform: 'none' };
    sheet.style.visibility = 'visible';
    sheet.style.transformOrigin = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;
    const a = sheet.animate(reverse ? [full, small] : [small, full],
      { duration: reduce ? 1 : ms, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' });
    if (reverse) a.onfinish = () => { sheet.style.visibility = 'hidden'; a.cancel(); };
    return a;
  }

  /* 13. Contatori che salgono quando entrano nello schermo: <span data-count="1240" data-dec="0">0</span> */
  function countUp(root = document, ms = 1600) {
    const fmt = (v, d) => v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, d = +(el.dataset.dec || 0);
      if (reduce) { el.textContent = fmt(to, d); return; }
      const t0 = performance.now();
      const tick = (now) => { const k = clamp((now - t0) / ms); el.textContent = fmt(to * ease(k), d); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: 0.4 });
    root.querySelectorAll('[data-count]').forEach((el) => io.observe(el));
  }

  /* 14. La pagina cambia tema (es. diventa scura) mentre una sezione [data-theme="dark"] è al centro. */
  function themeOnScroll() {
    const secs = [...document.querySelectorAll('[data-theme]')];
    if (!secs.length) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) document.documentElement.dataset.pageTheme = e.target.dataset.theme;
      else if (document.documentElement.dataset.pageTheme === e.target.dataset.theme) delete document.documentElement.dataset.pageTheme;
    }), { rootMargin: '-45% 0px -45% 0px' });
    secs.forEach((s) => io.observe(s));
  }

  /* 15. "Vestizione" (stile Oda Nobunaga): un pezzo appare e cresce dal suo punto d'ancoraggio
     dentro la sua finestra di scroll. Chiamalo a ogni frame da scrollStory: assemble(el, sp, {...}).
     anchorOrigin() imposta il transform-origin partendo dal punto nel disegno originale. */
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const backOut = (s = 1.25) => (t) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  function anchorOrigin(el, [ax, ay], size, [left, top, w, h]) { // left/top/w/h in % del palco, ax/ay in px del disegno
    el.style.transformOrigin = `${((ax / size * 100 - left) / w) * 100}% ${((ay / size * 100 - top) / h) * 100}%`;
  }
  function assemble(el, p, { from, to, sx = 0.5, sy = 0.5, ease: e = easeOutCubic }) {
    const k = seg(reduce ? 1 : p, from, to);
    if (k <= 0) { el.style.opacity = 0; el.style.transform = `scale(${sx}, ${sy})`; return; }
    const t = e(k);
    el.style.opacity = clamp(k / 0.07);
    el.style.transform = `scale(${sx + (1 - sx) * t}, ${sy + (1 - sy) * t})`;
  }

  /* 16. Video su green screen reso trasparente in un <canvas> (petali, fumo, scintille, farina…).
     Il video deve stare nella repo (stessa origine). Se WebGL manca, il canvas si nasconde. */
  function chromaKey(video, canvas, { lo = 0.08, hi = 0.3, keep = false } = {}) {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: keep });
    if (!gl) { canvas.hidden = true; return null; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 uv;uniform sampler2D t;uniform vec2 k;' +
      'void main(){vec4 c=texture2D(t,uv);float m=max(c.r,c.b);float a=1.-smoothstep(k.x,k.y,c.g-m);' +
      'gl_FragColor=vec4(vec3(c.r,min(c.g,m),c.b)*a,a);}'));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(prog, 'k'), lo, hi);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const draw = () => {
      if (video.readyState >= 2) {
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!reduce) requestAnimationFrame(draw);
    };
    video.muted = true; video.playsInline = true; video.loop = true;
    if (reduce) video.addEventListener('loadeddata', draw, { once: true });
    else { video.play().catch(() => {}); requestAnimationFrame(draw); }
    return { draw };
  }

  /* 17. Parola che riempie ESATTAMENTE un riquadro (titoli tipo "NOBUNAGA" da bordo a bordo).
     <svg viewBox="0 0 1120 266" role="img" aria-label="NOBUNAGA"></svg> → fitWord(svg, 'NOBUNAGA', {family:'Anton'}) */
  async function fitWord(svg, text, { family = 'sans-serif', weight = 400 } = {}) {
    if (document.fonts) await document.fonts.ready;
    const vb = svg.viewBox.baseVal, W = vb.width, H = vb.height;
    const c = document.createElement('canvas').getContext('2d');
    c.font = `${weight} 100px ${family}`;
    const cap = (c.measureText('H').actualBoundingBoxAscent || 72) / 100;
    const t = svg.querySelector('text') || svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'text'));
    t.textContent = text;
    const at = { x: 0, y: H, textLength: W, lengthAdjust: 'spacingAndGlyphs', 'font-size': H / cap,
      'font-family': family, 'font-weight': weight, fill: 'currentColor' };
    Object.entries(at).forEach(([k, v]) => t.setAttribute(k, v));
    return t;
  }

  window.Motion = { reduce, clamp, seg, ease, damp, fitUnit, whenReady, timeline, curve, WIPE, wipeSlider, sliderControls,
    knee, scrubVideo, scrollStory, seamlessLoop, splitLetters, spriteCrop, maskSwap, growFromRect, countUp, themeOnScroll,
    easeOutCubic, backOut, anchorOrigin, assemble, chromaKey, fitWord };
})();

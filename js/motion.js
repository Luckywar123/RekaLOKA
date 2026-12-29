/* RekaLOKA v3 — motion engine (tanpa dependensi)
   parallax multi-layer · scroll story · reveal · micro-interactions · ambient particles */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer:fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var vh = innerHeight, sy = scrollY, ticking = false;

  /* ---------- parallax layers ---------- */
  var layers = [];
  function measure() {
    vh = innerHeight;
    layers = $$('[data-speed]').map(function (el) {
      el.style.setProperty('--py', '0px');
      var r = el.getBoundingClientRect();
      return { el: el, speed: parseFloat(el.dataset.speed) || 0, mid: r.top + scrollY + r.height / 2, h: r.height };
    });
  }

  /* ---------- scroll story (X-COMM) ---------- */
  var story = $('#xc-story'), steps = $$('.xc-step'), screens = $$('.xc-screen'), dots = $$('.xc-dots i'), stageIn = $('.xc-stage-in'), cur = -1;
  function setStep(i) {
    if (i === cur) return; cur = i;
    steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    screens.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    dots.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
  }
  function storyTick() {
    if (!story || innerWidth <= 980) return;
    var r = story.getBoundingClientRect(), total = r.height - vh;
    if (r.top > vh || r.bottom < 0) return;
    var p = clamp(-r.top / total, 0, 0.9999), n = steps.length, f = p * n, i = Math.floor(f);
    setStep(i);
    if (stageIn && !reduce) stageIn.style.transform = 'perspective(1400px) rotateY(' + ((f - i - .5) * -7) + 'deg) rotateX(' + ((f - i - .5) * 2.5) + 'deg)';
  }

  /* ---------- scroll loop ---------- */
  var ring, wide = $('.xc-wide-img');
  var bar, hero = $('#hero'), heroIn = $('#hero .hero-inner'), links = $$('.nav-links a[href^="#"]'), secs = [];
  function frame() {
    ticking = false; sy = scrollY;
    if (bar) { var m = document.documentElement.scrollHeight - vh; bar.style.transform = 'scaleX(' + (m > 0 ? sy / m : 0) + ')'; }
    if (!reduce) {
      for (var i = 0; i < layers.length; i++) {
        var L = layers[i]; if (Math.abs(L.mid - (sy + vh / 2)) > vh + L.h) continue;
        L.el.style.setProperty('--py', ((sy + vh / 2 - L.mid) * L.speed).toFixed(1) + 'px');
      }
      if (heroIn && sy < vh * 1.2) { var p = clamp(sy / (vh * .85), 0, 1); heroIn.style.opacity = (1 - p * 1.05).toFixed(3); heroIn.style.translate = '0 ' + (p * 70).toFixed(1) + 'px'; }
    }
    storyTick();
    if (ring) { var mx = document.documentElement.scrollHeight - vh; ring.style.strokeDashoffset = 1 - (mx > 0 ? clamp(sy / mx, 0, 1) : 0); }
    if (wide && !reduce) { var wr = wide.getBoundingClientRect(); if (wr.top < vh && wr.bottom > 0) wide.style.scale = (0.9 + 0.1 * clamp((vh - wr.top) / (vh * .9), 0, 1)).toFixed(3); }
    var y = sy + vh * .35, act = null;
    secs.forEach(function (s) { if (y >= s.top) act = s.id; });
    links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + act); });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function mapSections() {
    secs = links.map(function (a) { var s = $(a.getAttribute('href')); return s ? { id: s.id, top: s.getBoundingClientRect().top + scrollY } : null; }).filter(Boolean).sort(function (a, b) { return a.top - b.top; });
  }

  /* ---------- reveal ---------- */
  function setupReveal() {
    var sel = '.xc-copy>*,.xc-film,.xc-wide-img,.xc-head,.xc-how-card,.xc-num,.xc-spec,.xc-tier,.xc-final>*,.xc-left>.xc-kicker,.xc-left>.xc-h2';
    $$(sel).forEach(function (el, i) { el.classList.add('rv'); var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0; el.style.setProperty('--d', Math.min(sib, 6) * 90 + 'ms'); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
    $$('.rv,[data-letters]').forEach(function (el) { io.observe(el); });
  }
  function splitLetters() {
    $$('[data-letters]').forEach(function (el) {
      var txt = el.textContent.trim(); el.setAttribute('aria-label', txt); el.textContent = ''; var k = 0;
      txt.split(' ').forEach(function (w, wi, arr) {
        var ws = document.createElement('span'); ws.style.cssText = 'display:inline-block;white-space:nowrap'; ws.setAttribute('aria-hidden', 'true');
        w.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'ltr'; s.style.setProperty('--i', k++); s.textContent = c; ws.appendChild(s); });
        el.appendChild(ws); if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
  }

  /* ---------- counters ---------- */
  function setupCounters() {
    var els = $$('.stats-strip .n,[data-count]');
    if (reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var el = e.target, m = el.textContent.match(/\d+/); if (!m) return;
        var end = +m[0], pre = el.textContent.slice(0, m.index), suf = el.textContent.slice(m.index + m[0].length), t0 = performance.now(), dur = 1400;
        (function step(t) { var p = clamp((t - t0) / dur, 0, 1); el.textContent = pre + Math.round(end * (1 - Math.pow(1 - p, 4))) + suf; if (p < 1) requestAnimationFrame(step); })(t0);
      });
    }, { threshold: .6 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- micro-interactions ---------- */
  function setupMicro() {
    // spotlight + tilt
    $$('.plate,.why-cell,.aud-cell,.case-card,.del-cell,.proc-step,.feature-item,.xc-how-card,.xc-tier,.row-item').forEach(function (c) {
      c.classList.add('rk-card'); var s = document.createElement('span'); s.className = 'rk-spot'; s.setAttribute('aria-hidden', 'true'); c.insertBefore(s, c.firstChild);
      if (!fine || reduce) return;
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
        if (!c.classList.contains('plate')) c.style.transform = 'perspective(1000px) rotateX(' + ((y / r.height - .5) * -4) + 'deg) rotateY(' + ((x / r.width - .5) * 5) + 'deg) translateY(-4px)';
      });
      c.addEventListener('mouseleave', function () { c.style.transform = ''; });
    });
    // magnetic + ripple
    $$('.btn-primary,.btn-ghost,.nav-cta').forEach(function (b) {
      b.addEventListener('pointerdown', function (e) {
        var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement('span');
        s.className = 'rk-ripple'; s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
        b.appendChild(s); setTimeout(function () { s.remove(); }, 700);
      });
      if (!fine || reduce) return;
      b.addEventListener('mousemove', function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * .16) + 'px ' + ((e.clientY - r.top - r.height / 2) * .24) + 'px'; });
      b.addEventListener('mouseleave', function () { b.style.translate = ''; });
    });
    // cursor glow
    if (fine && !reduce) {
      var g = document.createElement('div'); g.id = 'rk-glow'; document.body.appendChild(g);
      addEventListener('mousemove', function (e) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; document.body.classList.add('has-glow'); }, { passive: true });
    }
    // prefill form dari tombol produk
    $$('[data-prefill]').forEach(function (a) {
      a.addEventListener('click', function () {
        var ta = $('#km-ket'); if (!ta || ta.value.trim()) return;
        var txt = a.getAttribute('data-prefill'); ta.value = (window.RK_I18N ? RK_I18N.t(txt) : txt);
      });
    });
  }

  /* ---------- video (hanya main saat terlihat) ---------- */
  function setupVideo() {
    $$('.xc-film video').forEach(function (v) {
      if (reduce) return;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
      }, { threshold: .35 });
      io.observe(v);
    });
  }

  /* ---------- ambient particles ---------- */
  function particles(cv) {
    if (reduce) { cv.style.display = 'none'; return; }
    var ctx = cv.getContext('2d'), gold = !!cv.dataset.gold, P = [], W, H, dpr = Math.min(devicePixelRatio || 1, 2), run = false, mx = -999, my = -999;
    function size() {
      var r = cv.parentElement.getBoundingClientRect(); W = cv.width = r.width * dpr; H = cv.height = r.height * dpr;
      var n = clamp(Math.round(r.width * r.height / 22000), 14, 70); P = [];
      for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.6 + .5) * dpr, vx: (Math.random() - .5) * .18 * dpr, vy: -(Math.random() * .3 + .08) * dpr, a: Math.random() * Math.PI * 2 });
    }
    function draw() {
      if (!run) return; ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.x += p.vx; p.y += p.vy; p.a += .02;
        var dx = p.x - mx * dpr, dy = p.y - my * dpr, d = dx * dx + dy * dy;
        if (d < 14000 * dpr * dpr) { var f = 1 - d / (14000 * dpr * dpr); p.x += dx * .02 * f; p.y += dy * .02 * f; }
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; } if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        var al = (.25 + Math.sin(p.a) * .2) * (gold ? .9 : .75);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = gold ? 'rgba(232,194,106,' + al + ')' : 'rgba(150,225,190,' + al + ')'; ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    size(); addEventListener('resize', size);
    cv.parentElement.addEventListener('mousemove', function (e) { var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    new IntersectionObserver(function (es) { run = es[0].isIntersecting; if (run) requestAnimationFrame(draw); }).observe(cv.parentElement);
  }

  /* ---------- ring back-to-top + ikon "digambar" ---------- */
  function setupExtras() {
    var bt = $('#backTop');
    if (bt) {
      bt.insertAdjacentHTML('beforeend', '<svg class="rk-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20"/><circle cx="22" cy="22" r="20" pathLength="1"/></svg>');
      ring = $('.rk-ring circle + circle', bt);
    }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('drawn'); io.unobserve(e.target); } }); }, { threshold: .3 });
    $$('.row-item').forEach(function (r) { $$('.icon *', r).forEach(function (n) { n.setAttribute('pathLength', '1'); }); io.observe(r); });
  }

  /* ---------- init ---------- */
  function init() {
    bar = document.getElementById('rk-progress');
    if (!bar) { bar = document.createElement('div'); bar.id = 'rk-progress'; document.body.appendChild(bar); }
    splitLetters(); setupExtras(); setupReveal(); setupCounters(); setupMicro(); setupVideo();
    $$('canvas.rk-particles').forEach(particles);
    steps.length && setStep(0);
    var settle = function () { measure(); mapSections(); frame(); };
    settle(); addEventListener('load', settle); addEventListener('resize', function () { clearTimeout(init.t); init.t = setTimeout(settle, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
    addEventListener('scroll', onScroll, { passive: true });
    // gambar lazy yang baru dimuat bisa menggeser layout -> ukur ulang
    document.addEventListener('load', function (e) { if (e.target.tagName === 'IMG') { clearTimeout(init.t); init.t = setTimeout(settle, 150); } }, true);
    document.addEventListener('rk:lang', function () { setTimeout(settle, 60); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = (navigator.maxTouchPoints || 0) === 0;

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  var toTop = document.getElementById('toTop');

  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function onScroll() {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 24);
    if (toTop) toTop.classList.toggle('show', window.scrollY > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  var sections = document.querySelectorAll('main section[id]');
  var navAnchors = links ? links.querySelectorAll('a') : [];
  if ('IntersectionObserver' in window && navAnchors.length) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          navAnchors.forEach(function (a) {
            a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id);
          });
        }
      });
    }, { threshold: 0.3 });
    sections.forEach(function (s) { navIO.observe(s); });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- counters ---------- */
  var counters = document.querySelectorAll('.stat-num[data-count]');
  function setCount(el) { el.textContent = el.getAttribute('data-count'); }
  if (reduce || !('IntersectionObserver' in window)) {
    counters.forEach(setCount);
  } else {
    var cIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cIO.unobserve(en.target);
        var el = en.target;
        var target = parseInt(el.getAttribute('data-count'), 10);
        var dur = 1100, t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased);
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cIO.observe(c); });
  }

  /* ---------- hero pointer parallax ---------- */
  var hero = document.getElementById('hero');
  if (hero && finePointer && !reduce) {
    var mx = 0, my = 0, queued = false;
    var apply = function () {
      queued = false;
      hero.style.setProperty('--mx', mx.toFixed(3));
      hero.style.setProperty('--my', my.toFixed(3));
    };
    window.addEventListener('pointermove', function (e) {
      var w = window.innerWidth || 1, h = window.innerHeight || 1;
      mx = (e.clientX / w - 0.5) * 2;
      my = (e.clientY / h - 0.5) * 2;
      if (!queued) { queued = true; requestAnimationFrame(apply); }
    }, { passive: true });
    window.addEventListener('pointerleave', function () {
      mx = 0; my = 0;
      if (!queued) { queued = true; requestAnimationFrame(apply); }
    });
  }

  /* ---------- 3D card tilt ---------- */
  var tilts = document.querySelectorAll('[data-tilt]');
  if (finePointer && !reduce) {
    tilts.forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (px * 9).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-py * 7).toFixed(2) + 'deg');
        el.style.setProperty('--gx', ((px + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', ((py + 0.5) * 100).toFixed(1) + '%');
        el.classList.add('tilting');
      });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--rx', '0deg');
        el.classList.remove('tilting');
      });
    });
  }

  /* ---------- hero data terrain (canvas, 2D projection) ---------- */
  var canvas = document.getElementById('terrain');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var COLS = 58, ROWS = 24;
  var HORIZON = 0.13;   /* fraction of canvas height where the floor vanishes */
  var K = 3.6;          /* depth compression */
  var BAR_SCALE = 0.30; /* bar height as a fraction of canvas height at the nearest row */
  var SPREAD = 1.18;    /* near row spans slightly wider than the canvas */
  var raf = null, visible = true, t0 = 0;

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(r.width, 1);
    H = Math.max(r.height, 1);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function heightAt(X, Z, t) {
    var a = Math.sin(X * 1.1 + t * 0.5);
    var b = Math.cos(Z * 0.62 - t * 0.34);
    var c = Math.sin((X * 0.75 + Z * 0.9) + t * 0.24);
    var v = (a * 0.5 + 0.5) * (b * 0.5 + 0.5) * 0.8 + (c * 0.5 + 0.5) * 0.2;
    return 0.04 + v * 0.96;
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);

    var cx = W * 0.5;
    var yNear = H * 1.02;
    var yFar = H * HORIZON;
    var i, c, ti, s, y;

    /* faint floor guide lines running into the distance */
    ctx.lineWidth = 1;
    for (i = 0; i <= 8; i++) {
      var fx = (i / 8 - 0.5);
      var xN = cx + fx * W * SPREAD;
      var xF = cx + fx * W * SPREAD * (1 / (1 + K));
      var yF = yNear - (yNear - yFar) * (1 - 1 / (1 + K));
      var g = ctx.createLinearGradient(xN, yNear, xF, yF);
      g.addColorStop(0, 'rgba(243,234,219,0.07)');
      g.addColorStop(1, 'rgba(243,234,219,0)');
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(xN, yNear);
      ctx.lineTo(xF, yF);
      ctx.stroke();
    }

    /* bars, far rows first */
    for (var r = ROWS - 1; r >= 0; r--) {
      ti = r / (ROWS - 1);
      s = 1 / (1 + ti * K);
      y = yNear - (yNear - yFar) * (1 - s);
      var alpha = 0.035 + Math.pow(1 - ti, 1.6) * 0.62;
      var spacing = (W * SPREAD / (COLS - 1)) * s;
      var w = Math.max(0.6, spacing * 0.42);

      /* floor line for this row */
      ctx.strokeStyle = 'rgba(243,234,219,' + (0.055 * Math.pow(1 - ti, 1.2)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(cx - (W * SPREAD / 2) * s, y);
      ctx.lineTo(cx + (W * SPREAD / 2) * s, y);
      ctx.stroke();

      for (c = 0; c < COLS; c++) {
        var X = (c / (COLS - 1) - 0.5) * 2;
        var Z = ti * 3.4 + 0.35;
        var h = heightAt(X * 2.1, Z * 2.4, t);
        var barH = Math.max(0.8, h * H * BAR_SCALE * s);
        var x = cx + X * (W * SPREAD / 2) * s;
        var head = 0.32 + h * 0.95;
        var grad = ctx.createLinearGradient(0, y - barH, 0, y);
        grad.addColorStop(0, 'rgba(247,226,182,' + (alpha * head).toFixed(3) + ')');
        grad.addColorStop(0.55, 'rgba(217,161,75,' + (alpha * head * 0.6).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(104,74,28,' + (alpha * 0.16).toFixed(3) + ')');
        ctx.fillStyle = grad;
        ctx.fillRect(x - w / 2, y - barH, w, barH);
        if (h > 0.78) {
          ctx.fillStyle = 'rgba(127,179,166,' + (alpha * 0.45).toFixed(3) + ')';
          ctx.fillRect(x - w / 2, y - barH, w, Math.max(1, 1.2 * s * 2));
        }
      }
    }
  }

  function loop(ts) {
    if (!t0) t0 = ts;
    var t = reduce ? 0 : (ts - t0) / 1000;
    draw(t);
    raf = visible ? requestAnimationFrame(loop) : null;
  }

  resize();
  if (reduce || !finePointer || window.innerWidth < 760) {
    draw(0);
  } else {
    raf = requestAnimationFrame(loop);
  }

  if ('IntersectionObserver' in window) {
    var hIO = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !reduce && finePointer && !raf && window.innerWidth >= 760) {
        t0 = 0;
        raf = requestAnimationFrame(loop);
      } else if (!visible && raf) {
        cancelAnimationFrame(raf);
        raf = null;
      }
    }, { threshold: 0 });
    hIO.observe(hero || canvas);
  }

  var rt = null;
  window.addEventListener('resize', function () {
    if (rt) clearTimeout(rt);
    rt = setTimeout(function () {
      resize();
      if (!raf) draw(0);
    }, 150);
  });
})();

(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = (navigator.maxTouchPoints || 0) > 0;
  var smallScreen = window.innerWidth < 760;
  /* the full scene runs everywhere; phones get lighter drawing budgets */
  var lite = touch || smallScreen;
  var scene = !reduce;
  if (lite && !reduce) document.documentElement.classList.add('lite-scene');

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

  function onScrollNav() {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 24);
    if (toTop) toTop.classList.toggle('show', window.scrollY > 600);
  }
  window.addEventListener('scroll', onScrollNav, { passive: true });
  if (lite) window.addEventListener('scroll', function () { startLoop(); }, { passive: true });
  onScrollNav();
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  var sections = [].slice.call(document.querySelectorAll('main section[id]'));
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

  /* ---------- reveal ---------- */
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
  if (reduce || !('IntersectionObserver' in window)) {
    counters.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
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
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cIO.observe(c); });
  }

  /* ---------- pointer state shared by the whole scene ---------- */
  var pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };

  if (scene) {
    window.addEventListener('pointermove', function (e) {
      pointer.tx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
      pointer.ty = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
      pointer.active = true;
    }, { passive: true });
  }

  /* ---------- cursor light (pointer devices only) ---------- */
  if (scene && !lite) {
    var light = document.createElement('div');
    light.className = 'cursor-light';
    light.setAttribute('aria-hidden', 'true');
    document.body.appendChild(light);
    document.body.classList.add('has-cursor');
  }

  /* ---------- magnetic buttons ---------- */
  if (scene) {
    var magnetics = document.querySelectorAll('.btn');
    magnetics.forEach(function (el) {
      el.classList.add('magnetic');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        var mx = Math.max(-1, Math.min(1, dx / (r.width / 2)));
        var my = Math.max(-1, Math.min(1, dy / (r.height / 2)));
        el.style.setProperty('--mgx', (mx * 7).toFixed(1) + 'px');
        el.style.setProperty('--mgy', (my * 5).toFixed(1) + 'px');
      });
      var relax = function () {
        el.style.setProperty('--mgx', '0px');
        el.style.setProperty('--mgy', '0px');
      };
      el.addEventListener('pointerleave', relax);
      el.addEventListener('pointerup', relax);
      el.addEventListener('pointercancel', relax);
    });
  }

  /* ---------- card tilt with inner parallax ---------- */
  var tilts = document.querySelectorAll('[data-tilt]');
  if (scene) {
    tilts.forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (px * 10).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-py * 8).toFixed(2) + 'deg');
        el.style.setProperty('--gx', ((px + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', ((py + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--ipx', (-px * 18).toFixed(1) + 'px');
        el.style.setProperty('--ipy', (-py * 14).toFixed(1) + 'px');
        el.style.setProperty('--tbx', (px * 10).toFixed(1) + 'px');
        el.classList.add('tilting');
      });
      var settle = function () {
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ipx', '0px');
        el.style.setProperty('--ipy', '0px');
        el.style.setProperty('--tbx', '0px');
        el.classList.remove('tilting');
      };
      el.addEventListener('pointerleave', settle);
      el.addEventListener('pointerup', settle);
      el.addEventListener('pointercancel', settle);
    });
  }

  /* ---------- scroll depth engine ---------- */
  var measured = [];
  function measureSections() {
    measured = sections.map(function (s) {
      var r = s.getBoundingClientRect();
      return { el: s, top: r.top + window.scrollY, h: r.height };
    });
  }
  function updateDepth() {
    if (!scene) return;
    var vh = window.innerHeight;
    var mid = window.scrollY + vh / 2;
    for (var i = 0; i < measured.length; i++) {
      var m = measured[i];
      var center = m.top + m.h / 2;
      var p = (mid - center) / (vh * 0.85);
      if (p > 1.6) p = 1.6;
      if (p < -1.6) p = -1.6;
      var a = Math.min(Math.abs(p), 1);
      var near = 1 - a;                       /* 1 when the section is centred */
      if (lite) {
        m.el.style.setProperty('--stz', Math.round((1 - near) * -28) + 'px');
        m.el.style.setProperty('--sfade', (0.45 + 0.55 * near).toFixed(3));
        continue;
      }
      var tz = Math.round(-120 + 120 * near);
      var sc = (0.93 + 0.07 * near).toFixed(4);
      var rx = (-p * 5).toFixed(2);
      m.el.style.setProperty('--tz', tz + 'px');
      m.el.style.setProperty('--ssc', sc);
      m.el.style.setProperty('--srx', rx + 'deg');
      m.el.style.setProperty('--sfade', (0.35 + 0.65 * near).toFixed(3));
    }
  }

  /* ---------- hero canvases: data terrain + geometric sculpture ---------- */
  var terrain = document.getElementById('terrain');
  var hero = document.getElementById('hero');
  var shapes = null;
  if (scene && hero) {
    shapes = document.createElement('canvas');
    shapes.className = 'shapes';
    shapes.setAttribute('aria-hidden', 'true');
    hero.insertBefore(shapes, hero.firstChild);
  }

  var W = 0, H = 0, dpr = 1;
  var COLS = lite ? 22 : 44, ROWS = lite ? 9 : 18;
  var HORIZON = 0.13, K = 3.6, BAR_SCALE = 0.30, SPREAD = 1.18;
  var tctx = terrain && terrain.getContext ? terrain.getContext('2d') : null;
  var sctx = shapes ? shapes.getContext('2d') : null;
  var tW = 0, tH = 0, sW = 0, sH = 0;
  var scrollPhase = 0;
  var raf = null, t0 = 0, lastScroll = 0;

  function sizeCanvas(c, ctx) {
    var r = c.getBoundingClientRect();
    var w = Math.max(r.width, 1), h = Math.max(r.height, 1);
    var d = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { w: w, h: h };
  }

  var cardCy = 0;
  function measureCard() {
    cardCy = 0;
    if (!shapes) return;
    var card = document.querySelector('.hero-card');
    if (!card) return;
    var cr = card.getBoundingClientRect(), hr = shapes.getBoundingClientRect();
    cardCy = cr.top - hr.top + cr.height / 2;
  }
  function resizeCanvases() {
    if (tctx && terrain) { var a = sizeCanvas(terrain, tctx); tW = a.w; tH = a.h; }
    if (sctx && shapes) { var b = sizeCanvas(shapes, sctx); sW = b.w; sH = b.h; }
    measureCard();
  }

  function heightAt(X, Z, t) {
    var a = Math.sin(X * 1.1 + t * 0.5);
    var b = Math.cos(Z * 0.62 - t * 0.34);
    var c = Math.sin((X * 0.75 + Z * 0.9) + t * 0.24);
    var v = (a * 0.5 + 0.5) * (b * 0.5 + 0.5) * 0.8 + (c * 0.5 + 0.5) * 0.2;
    return 0.04 + v * 0.96;
  }

  var rowGradCache = null;
  function rowFill(alpha, head) {
    var key = alpha.toFixed(2) + ':' + head.toFixed(2);
    if (!rowGradCache) rowGradCache = {};
    if (rowGradCache[key]) return rowGradCache[key];
    var g = tctx.createLinearGradient(0, 0, 0, 260);
    g.addColorStop(0, 'rgba(247,226,182,' + (alpha * head).toFixed(3) + ')');
    g.addColorStop(0.55, 'rgba(217,161,75,' + (alpha * head * 0.6).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(104,74,28,' + (alpha * 0.16).toFixed(3) + ')');
    rowGradCache[key] = g;
    return g;
  }

  function drawTerrain(t) {
    if (!tctx) return;
    var ctx = tctx, Wc = tW, Hc = tH;
    ctx.clearRect(0, 0, Wc, Hc);
    var cx = Wc * 0.5;
    var yNear = Hc * 1.02;
    var yFar = Hc * HORIZON;
    var i, c, ti, s, y;

    ctx.lineWidth = 1;
    for (i = 0; i <= 8; i++) {
      var fx = (i / 8 - 0.5);
      var xN = cx + fx * Wc * SPREAD;
      var xF = cx + fx * Wc * SPREAD * (1 / (1 + K));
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

    for (var r = ROWS - 1; r >= 0; r--) {
      ti = r / (ROWS - 1);
      s = 1 / (1 + ti * K);
      y = yNear - (yNear - yFar) * (1 - s);
      var alpha = 0.035 + Math.pow(1 - ti, 1.6) * 0.62;
      var spacing = (Wc * SPREAD / (COLS - 1)) * s;
      var w = Math.max(0.6, spacing * 0.42);

      ctx.strokeStyle = 'rgba(243,234,219,' + (0.055 * Math.pow(1 - ti, 1.2)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(cx - (Wc * SPREAD / 2) * s, y);
      ctx.lineTo(cx + (Wc * SPREAD / 2) * s, y);
      ctx.stroke();

      for (c = 0; c < COLS; c++) {
        var X = (c / (COLS - 1) - 0.5) * 2;
        var Z = ti * 3.4 + 0.35;
        var h = heightAt(X * 2.1, Z * 2.4, t);
        var barH = Math.max(0.8, h * Hc * BAR_SCALE * s);
        var x = cx + X * (Wc * SPREAD / 2) * s;
        var head = 0.32 + h * 0.95;
        ctx.fillStyle = rowFill(alpha, head);
        ctx.fillRect(x - w / 2, y - barH, w, barH);
        if (h > 0.78) {
          ctx.fillStyle = 'rgba(127,179,166,' + (alpha * 0.45).toFixed(3) + ')';
          ctx.fillRect(x - w / 2, y - barH, w, Math.max(1, 1.2 * s * 2));
        }
      }
    }
  }

  /* --- geometric sculpture: wireframe solids, a ring and drifting points --- */
  var OCTA_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  var OCTA_E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]];
  var CUBE_V = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]];
  var CUBE_E = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  var OCTA_F = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
  var CUBE_F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  var dots = [];
  for (var di = 0; di < (lite ? 12 : 54); di++) {
    dots.push({
      x: (Math.random() - 0.5) * 5.4,
      y: (Math.random() - 0.5) * 2.6,
      z: 0.6 + Math.random() * 3.6,
      r: 0.6 + Math.random() * 1.4,
      ph: Math.random() * 6.28
    });
  }

  function rotY(p, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }
  function rotX(p, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  }
  function projectPt(p, focal, cx, cy, ox, oy, oz) {
    var z = p[2] + oz;
    if (z < 0.2) z = 0.2;
    var s = focal / z;
    return [cx + (p[0] + ox) * s, cy - (p[1] + oy) * s, z];
  }

  function drawShapes(t) {
    if (!sctx) return;
    var ctx = sctx, Wc = sW, Hc = sH;
    ctx.clearRect(0, 0, Wc, Hc);
    var focal = (lite ? Math.min(Wc, Hc) : Math.max(Wc, Hc)) * 0.62;
    var cx = Wc * (lite ? 0.50 : 0.63);
    var cy = lite ? (cardCy || Hc * 0.66) : Hc * 0.44;
    var yaw = t * 0.16 + scrollPhase * 1.5 + pointer.x * 0.35;
    var pitch = 0.42 + pointer.y * 0.18;

    function solid(verts, edges, faces, scale, ox, oy, oz, spin, hue) {
      var pts = verts.map(function (v) {
        var p = [v[0] * scale, v[1] * scale, v[2] * scale];
        p = rotY(p, yaw * spin);
        p = rotX(p, pitch);
        return projectPt(p, focal, cx, cy, ox, oy, oz);
      });
      /* translucent faces, painted far to near, so the solid reads as a volume */
      if (faces) {
        var order = faces.map(function (f) {
          var z = 0, i;
          for (i = 0; i < f.length; i++) z += pts[f[i]][2];
          return { f: f, z: z / f.length };
        }).sort(function (a, b) { return b.z - a.z; });
        for (var oi = 0; oi < order.length; oi++) {
          var fc = order[oi].f;
          var fd = 1 - Math.min(1, (order[oi].z - 0.4) / 4.2);
          ctx.beginPath();
          ctx.moveTo(pts[fc[0]][0], pts[fc[0]][1]);
          for (var fi = 1; fi < fc.length; fi++) ctx.lineTo(pts[fc[fi]][0], pts[fc[fi]][1]);
          ctx.closePath();
          ctx.fillStyle = hue + (0.025 + fd * 0.075).toFixed(3) + ')';
          ctx.fill();
        }
      }
      for (var e = 0; e < edges.length; e++) {
        var a = pts[edges[e][0]], b = pts[edges[e][1]];
        var depth = 1 - Math.min(1, ((a[2] + b[2]) / 2 - 0.4) / 4.2);
        ctx.strokeStyle = hue + (0.14 + depth * 0.48).toFixed(3) + ')';
        ctx.lineWidth = 0.6 + depth * 1.2;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      for (var i = 0; i < pts.length; i++) {
        var d2 = 1 - Math.min(1, (pts[i][2] - 0.4) / 4.2);
        ctx.fillStyle = hue + (0.2 + d2 * 0.6).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], 0.9 + d2 * 1.6, 0, 6.2832);
        ctx.fill();
      }
    }

    /* solids hug the portrait card's corners, never the text column */
    var pulse = 1 + Math.sin(t * 0.5) * 0.05;
    if (lite) {
      solid(OCTA_V, OCTA_E, OCTA_F, 0.40 * pulse, -1.45, 0.10, 2.5, 1.0, 'rgba(217,161,75,');
      solid(CUBE_V, CUBE_E, CUBE_F, 0.26 * pulse, 1.00, -0.78, 2.7, -1.5, 'rgba(127,179,166,');
      solid(CUBE_V, CUBE_E, CUBE_F, 0.18, -1.12, 1.00, 3.0, 1.8, 'rgba(217,161,75,');
    } else {
      solid(OCTA_V, OCTA_E, OCTA_F, 0.34 * pulse, -0.20, -0.42, 2.55, 1.0, 'rgba(217,161,75,');
      solid(CUBE_V, CUBE_E, CUBE_F, 0.24 * pulse, 0.98, -1.02, 2.7, -1.5, 'rgba(127,179,166,');
      solid(CUBE_V, CUBE_E, CUBE_F, 0.16, 1.02, -0.55, 3.0, 1.8, 'rgba(217,161,75,');
    }

    /* orbit rings around the portrait card */
    function ring(ringR, squash, tilt, spin, alpha, ox, oy, oz) {
      var N = 64, k;
      ctx.beginPath();
      for (k = 0; k <= N; k++) {
        var ang = (k / N) * Math.PI * 2;
        var p = [Math.cos(ang) * ringR, Math.sin(ang) * ringR * squash, Math.sin(ang) * ringR * tilt];
        p = rotY(p, yaw * spin);
        p = rotX(p, pitch * 0.55);
        var q = projectPt(p, focal, cx, cy, ox, oy, oz);
        if (k === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
      }
      ctx.strokeStyle = 'rgba(243,234,219,' + alpha + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (lite) {
      ring(2.05, 0.34, 0.55, 0.55, 0.20, 0, 0, 2.6);
      ring(1.62, 0.18, 0.85, -0.8, 0.15, 0, 0, 2.6);
    } else {
      ring(0.92, 0.30, 0.55, 0.55, 0.18, 0.40, 0.27, 2.6);
      ring(0.72, 0.16, 0.85, -0.8, 0.13, 0.40, 0.27, 2.6);
    }

    /* drifting points */
    for (var di2 = 0; di2 < dots.length; di2++) {
      var dp = dots[di2];
      var pp = [dp.x + Math.sin(t * 0.3 + dp.ph) * 0.18, dp.y + Math.cos(t * 0.24 + dp.ph) * 0.14, dp.z];
      pp = rotY(pp, yaw * 0.25);
      var pr = projectPt(pp, focal, cx, cy, 0, 0, 0.4);
      var fade = 1 - Math.min(1, (pr[2] - 0.4) / 4.6);
      ctx.fillStyle = 'rgba(247,226,182,' + (0.06 + fade * 0.35).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(pr[0], pr[1], dp.r * (0.6 + fade * 0.9), 0, 6.2832);
      ctx.fill();
    }
  }

  var heroVisible = true;
  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
    }, { threshold: 0 }).observe(hero);
  }
  var lastDepthY = -1, lastPaint = 0, lightTick = 0;

  function startLoop() {
    if (scene && !raf) raf = requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  function frame(ts) {
    if (!t0) t0 = ts;
    var t = (ts - t0) / 1000;
    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;

    if (scene) {
      var sy = window.scrollY;
      scrollPhase = sy / 1400;
      if (heroVisible && ts - lastPaint > (lite ? 55 : 30)) {
        lastPaint = ts;
        drawTerrain(t + scrollPhase * 2.2);
        drawShapes(t);
      }
      if (sy !== lastDepthY) { updateDepth(); lastDepthY = sy; }

      var light = document.querySelector('.cursor-light');
      lightTick++;
      if (light && (!lite || lightTick % 5 === 0)) {
        light.style.setProperty('--cx', ((pointer.x * 0.5 + 0.5) * 100).toFixed(2) + '%');
        light.style.setProperty('--cy', ((pointer.y * 0.5 + 0.5) * 100).toFixed(2) + '%');
      }
      if (hero) {
        hero.style.setProperty('--mx', pointer.x.toFixed(3));
        hero.style.setProperty('--my', pointer.y.toFixed(3));
      }
      lastScroll = sy;
      if (lite && !heroVisible) { raf = null; return; }
    }
    raf = requestAnimationFrame(frame);
  }

  resizeCanvases();
  if (scene) {
    measureSections();
    raf = requestAnimationFrame(frame);
  } else {
    drawTerrain(0);
    drawShapes(0);
  }

  var rt = null;
  window.addEventListener('resize', function () {
    if (rt) clearTimeout(rt);
    rt = setTimeout(function () {
      resizeCanvases();
      measureSections();
      if (!scene) { drawTerrain(0); drawShapes(0); }
    }, 160);
  });
  window.addEventListener('load', function () { measureSections(); });
})();

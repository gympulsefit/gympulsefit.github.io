// GymPulse — интерактив главной: счётчики, прогрессия, ранги, карта мышц, восстановление, каталог, галерея
(function () {
  var lang = function () { return window.gpLang ? window.gpLang() : 'ru'; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var hooks = [];
  var prevLang = window.onLang;
  window.onLang = function (l) { if (prevLang) prevLang(l); hooks.forEach(function (f) { f(); }); };
  function onView(el, fn, th) {
    if (!el) return;
    if (reduce || !('IntersectionObserver' in window)) { fn(); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: th || 0.3 });
    o.observe(el);
  }

  // заполняющиеся полосы (.grow, .eq-list, .ready) — по появлению
  [].forEach.call(document.querySelectorAll('.grow, #eqc, #ready'), function (el) { onView(el, function () { el.classList.add('in'); }); });

  // 1. Счётчики
  [].forEach.call(document.querySelectorAll('[data-count]'), function (el) {
    var n = +el.getAttribute('data-count');
    if (reduce) return;
    el.textContent = '0';
    onView(el, function () {
      var t0 = null, dur = 1200;
      function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(n * e); if (p < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    }, 0.6);
  });

  // 2. Умная прогрессия: пример с диапазоном 8–12 и весом 60 lb
  (function () {
    var box = $('reps'); if (!box) return;
    var steps = [].slice.call($('steps').children), timers = [], r = 8;
    var hist = [50, 50, 55, 55, 55, 60, 60];
    function sug() {
      var en = lang() === 'en';
      if (r >= 12) return { w: 65, s: '65\u00a0lb × 8', why: en ? '+5\u00a0lb: you reached the top of the range' : '+5\u00a0lb: верхняя граница диапазона достигнута' };
      return { w: 60, s: '60\u00a0lb × ' + (r + 1), why: en ? '+1 rep: build reps before adding weight' : '+1 повторение: сначала добираем повторы' };
    }
    function chart() {
      var svg = $('pchart'), s = sug(), pts = hist.concat([s.w]), W = 320, Hh = 170, pad = 22, min = 45, max = 70;
      var x = function (i) { return pad + i * (W - pad * 2) / (pts.length - 1); }, y = function (v) { return Hh - pad - (v - min) / (max - min) * (Hh - pad * 2); };
      var line = hist.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
      var last = hist.length - 1;
      var grid = [50, 55, 60, 65].map(function (v) { return '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="gl"/><text x="2" y="' + (y(v) + 4) + '" class="gt">' + v + '</text>'; }).join('');
      svg.innerHTML = grid + '<path class="pl" d="' + line + '" pathLength="1"/>' +
        '<path class="pn" d="M' + x(last) + ' ' + y(hist[last]) + ' L' + x(pts.length - 1) + ' ' + y(s.w) + '"/>' +
        hist.map(function (v, i) { return '<circle class="pd" cx="' + x(i) + '" cy="' + y(v) + '" r="3"/>'; }).join('') +
        '<circle class="px" cx="' + x(pts.length - 1) + '" cy="' + y(s.w) + '" r="6"/>';
    }
    function out() { var s = sug(); $('dsug').textContent = s.s; $('dwhy').textContent = s.why; chart(); }
    function play() {
      timers.forEach(clearTimeout); timers = [];
      steps.forEach(function (li) { li.classList.remove('on'); });
      steps.forEach(function (li, i) { timers.push(setTimeout(function () { li.classList.add('on'); }, reduce ? 0 : 260 * (i + 1))); });
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; r = +b.getAttribute('data-r');
      [].forEach.call(box.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      out(); play();
    });
    hooks.push(out); out();
    onView($('demo'), function () { $('pchart').classList.add('in'); play(); }, 0.4);
  })();

  // 3. Ранги силы: ступени
  (function () {
    var T = [
      { n: ['Бронза', 'Bronze'], d: ['старт', 'start'], c: ['#D9A27A', '#9A5B33'] },
      { n: ['Серебро', 'Silver'], d: ['начинающий', 'beginner'], c: ['#E6E6EA', '#9A9AA2'] },
      { n: ['Золото', 'Gold'], d: ['новичок', 'novice'], c: ['#FFD36B', '#E8A41C'] },
      { n: ['Платина', 'Platinum'], d: ['средний', 'intermediate'], c: ['#7FF0E0', '#22B8A6'] },
      { n: ['Алмаз', 'Diamond'], d: ['продвинутый', 'advanced'], c: ['#8DC2FF', '#3B7BFF'] },
      { n: ['Элита', 'Elite'], d: ['элита', 'elite'], c: ['#D7A6FF', '#8E4BFF'] }
    ];
    var box = $('tiers'); if (!box) return;
    var btns = [].slice.call(box.querySelectorAll('.step')), cur = 2;
    function paint(el, i) { el.style.setProperty('--g1', T[i].c[0]); el.style.setProperty('--g2', T[i].c[1]); }
    btns.forEach(function (b, i) { paint(b, i); });
    function show(i, focus) {
      cur = i; var k = lang() === 'en' ? 1 : 0;
      btns.forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; b.classList.toggle('past', j < i); });
      paint($('tgem'), i); $('tname').textContent = T[i].n[k]; $('tdesc').textContent = T[i].d[k];
      $('tfill').style.width = ((i + 1) / 6 * 100) + '%';
      if (focus) btns[i].focus();
    }
    box.addEventListener('click', function (e) { var b = e.target.closest('.step'); if (b) show(+b.getAttribute('data-t')); });
    box.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault(); show((cur + d + 6) % 6, true);
    });
    hooks.push(function () { show(cur); }); show(2);
    onView(box, function () { box.classList.add('in'); }, 0.4);
  })();

  // 4. Карта мышц: проекции, нагрузка, выбор группы
  (function () {
    var list = $('mlist'); if (!list) return;
    var HEAT = ['#2FD27A', '#A6E03A', '#FFD233', '#FF8A1F', '#FF3B30'], OFF = '#3A3634';
    function hx(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
    function mix(a, b, t) { var x = hx(a), y = hx(b); return '#' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0'); }).join(''); }
    function heat(t) { if (t <= 0) return OFF; var f = Math.min(1, t) * (HEAT.length - 1), i = Math.min(HEAT.length - 2, Math.floor(f)); return mix(HEAT[i], HEAT[i + 1], f - i); }
    var NAMES = { ru: ['Грудь', 'Спина', 'Ноги', 'Плечи', 'Руки', 'Кор'], en: ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'] };
    var MUSC = {
      ru: ['Большая и малая грудные мышцы', 'Широчайшие, трапеции, разгибатели спины', 'Квадрицепсы, бицепс бедра, ягодицы, икры', 'Дельтовидные мышцы', 'Бицепс, трицепс, предплечья', 'Пресс и косые мышцы живота'],
      en: ['Pectoralis major and minor', 'Lats, traps, spinal erectors', 'Quads, hamstrings, glutes, calves', 'Deltoids', 'Biceps, triceps, forearms', 'Abs and obliques']
    };
    var W = { push: [42, 0, 0, 26, 22, 10], pull: [0, 56, 0, 14, 30, 0], legs: [0, 6, 82, 0, 0, 12], full: [20, 22, 32, 10, 8, 8] };
    var parts = [].map.call(document.querySelectorAll('#bodymap i'), function (el) { return [+el.getAttribute('data-g'), el]; });
    var cur = 'push', sel = null;
    function render() {
      var v = W[cur], mx = Math.max.apply(null, v), k = lang() === 'en' ? 'en' : 'ru';
      parts.forEach(function (p) {
        var t = v[p[0]] / mx, dim = sel !== null && p[0] !== sel;
        p[1].style.backgroundColor = t > 0 ? heat(t) : 'transparent';
        p[1].style.opacity = t > 0 ? (dim ? '0.16' : '0.86') : '0';
      });
      var order = [0, 1, 2, 3, 4, 5].sort(function (a, b) { return v[b] - v[a]; });
      if (!list.children.length) order.forEach(function () {
        var r = document.createElement('button'); r.type = 'button'; r.innerHTML = '<span></span><span class="t"><i></i></span><em></em>'; list.appendChild(r);
      });
      order.forEach(function (g, i) {
        var r = list.children[i], c = v[g] ? heat(v[g] / mx) : OFF;
        r.className = 'mrow' + (v[g] ? '' : ' off') + (sel === g ? ' sel' : ''); r.setAttribute('data-g', g); r.setAttribute('aria-pressed', sel === g ? 'true' : 'false');
        r.children[0].textContent = NAMES[k][g];
        r.children[1].firstChild.style.width = (v[g] ? Math.max(4, v[g] / mx * 100) : 0) + '%';
        r.children[1].firstChild.style.background = c;
        r.children[2].textContent = v[g] + '%'; r.children[2].style.color = v[g] ? c : 'var(--mut)';
      });
      var n = $('mi-n'), m = $('mi-m'), s = $('mi-s');
      if (sel === null) { n.textContent = k === 'en' ? 'Pick a muscle group' : 'Выбери группу мышц'; m.textContent = k === 'en' ? 'Tap a bar to highlight it on the body.' : 'Нажми на полосу, чтобы выделить группу на теле.'; s.textContent = ''; return; }
      n.textContent = NAMES[k][sel]; m.textContent = MUSC[k][sel];
      s.textContent = (k === 'en' ? 'Share of this workout: ' : 'Доля в этой тренировке: ') + v[sel] + '%';
    }
    $('wtabs').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; cur = b.getAttribute('data-w');
      [].forEach.call($('wtabs').children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render();
    });
    list.addEventListener('click', function (e) { var r = e.target.closest('.mrow'); if (!r) return; var g = +r.getAttribute('data-g'); sel = sel === g ? null : g; render(); });
    $('vtog').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call($('vtog').children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $('bodymap').setAttribute('data-view', b.getAttribute('data-v'));
    });
    hooks.push(render); render();
  })();

  // 5. Иллюстрации упражнений: если картинка не загрузилась, показываем нейтральную заглушку
  [].forEach.call(document.querySelectorAll('img[data-fallback]'), function (img) {
    function fail() { var box = img.parentNode; box.classList.add('noimg'); img.remove(); }
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) { if (img.currentSrc) fail(); }
    img.addEventListener('error', fail);
  });

  // 6. Галерея экранов
  (function () {
    var track = $('rail'), dots = $('gdots'); if (!track) return;
    var items = [].slice.call(track.querySelectorAll('.g-item')), cur = 0;
    function go(i) {
      i = Math.max(0, Math.min(items.length - 1, i));
      var it = items[i], left = it.offsetLeft - (track.clientWidth - it.clientWidth) / 2;
      track.scrollTo({ left: left, behavior: reduce ? 'auto' : 'smooth' });
    }
    function mark(i) {
      cur = i;
      items.forEach(function (it, j) { it.classList.toggle('on', j === i); });
      [].forEach.call(dots.children, function (d, j) { if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) mark(+e.target.getAttribute('data-i')); });
      }, { root: track, rootMargin: '0px -45% 0px -45%', threshold: 0 });
      items.forEach(function (it) { io.observe(it); });
    }
    $('prev').addEventListener('click', function () { go(cur - 1); });
    $('next').addEventListener('click', function () { go(cur + 1); });
    dots.addEventListener('click', function (e) { var d = e.target.closest('button'); if (d) go(+d.getAttribute('data-i')); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
    mark(0);
  })();
  // 7. Главная сцена: экраны в телефоне, карточки, наклон, свет и глубина
  (function () {
    var hp = $('hp'), rig = $('rig'), main = $('mainph'); if (!hp || !rig || !main) return;
    var scr = [].slice.call(main.querySelectorAll('.scr')), cards = [].slice.call(hp.querySelectorAll('.gcard'));
    var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    function hydrate(all) {
      var l = lang();
      scr.forEach(function (sc) {
        [].forEach.call(sc.querySelectorAll('picture'), function (pic) {
          if (!all && pic.getAttribute('data-l') !== l) return;
          var so = pic.querySelector('source[data-srcset]'), im = pic.querySelector('img[data-src]');
          if (so) { so.srcset = so.getAttribute('data-srcset'); so.removeAttribute('data-srcset'); }
          if (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); }
        });
      });
    }
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); };
    addEventListener('load', function () { idle(function () { hydrate(false); }); });
    hooks.push(function () { hydrate(false); });
    var cur = 0, auto = !reduce, timer = null, inView = true;
    function show(i) {
      cur = i; scr.forEach(function (s, j) { s.classList.toggle('on', j === i); });
      var key = scr[i].getAttribute('data-scr');
      cards.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-scr') === key ? 'true' : 'false'); });
    }
    function tick() { if (auto && inView && !document.hidden) show((cur + 1) % scr.length); }
    function start() { if (!timer && auto) timer = setInterval(tick, 4200); }
    cards.forEach(function (c) {
      c.addEventListener('click', function () {
        hydrate(false); auto = false; clearInterval(timer); timer = null;
        var key = c.getAttribute('data-scr'), i = scr.findIndex(function (s) { return s.getAttribute('data-scr') === key; });
        show(c.getAttribute('aria-pressed') === 'true' ? 0 : i);
      });
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(hp);
    setTimeout(function () { hydrate(false); start(); }, 2600);

    // наклон и блик за курсором (только мышь)
    var glare = main.querySelector('.ph-glare'), raf = 0, px = 0, py = 0;
    if (fine && !reduce) {
      hp.addEventListener('pointermove', function (e) {
        var r = hp.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0;
          rig.style.setProperty('--ry', (px * 14).toFixed(2) + 'deg'); rig.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
          if (glare) { glare.style.setProperty('--gx', (50 + px * 90).toFixed(1) + '%'); glare.style.setProperty('--gy', (py * 60).toFixed(1) + '%'); }
          hp.style.setProperty('--lx', (px * 40).toFixed(1) + 'px'); hp.style.setProperty('--ly', (py * 30).toFixed(1) + 'px');
        });
      });
      hp.addEventListener('pointerleave', function () { ['--ry', '--rx'].forEach(function (k) { rig.style.setProperty(k, '0deg'); }); hp.style.setProperty('--lx', '0px'); hp.style.setProperty('--ly', '0px'); });
    }
    // глубина при прокрутке
    if (!reduce) {
      var t2 = false;
      addEventListener('scroll', function () {
        if (t2) return; t2 = true;
        requestAnimationFrame(function () {
          t2 = false; var y = Math.min(scrollY, innerHeight); if (scrollY > innerHeight * 1.2) return;
          rig.style.setProperty('--sy', (y * .18).toFixed(1) + 'px'); rig.style.setProperty('--sr', (y / innerHeight * 8).toFixed(2) + 'deg');
        });
      }, { passive: true });
    }
  })();

  // 8. Наклон телефонов витрины и свет курсора на карточках (только мышь)
  (function () {
    if (reduce || !(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches)) return;
    var raf = 0, ev = null;
    document.addEventListener('pointermove', function (e) {
      ev = e; if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; var t = ev.target; if (!t.closest) return;
        var lit = t.closest('.lit');
        if (lit) { var r = lit.getBoundingClientRect(); lit.style.setProperty('--mx', (ev.clientX - r.left) + 'px'); lit.style.setProperty('--my', (ev.clientY - r.top) + 'px'); }
        var tl = t.closest('[data-tilt]');
        if (tl) { var q = tl.getBoundingClientRect(), dx = (ev.clientX - q.left) / q.width - .5, dy = (ev.clientY - q.top) / q.height - .5, a = Math.min(1, Math.hypot(dx, dy) * 2) * 8; tl.style.setProperty('--tr', (-dy).toFixed(3) + ' ' + dx.toFixed(3) + ' 0 ' + a.toFixed(2) + 'deg'); }
      });
    }, { passive: true });
    document.addEventListener('pointerout', function (e) { var tl = e.target.closest && e.target.closest('[data-tilt]'); if (tl && !tl.contains(e.relatedTarget)) tl.style.removeProperty('--tr'); });
  })();

  // 9. Свет фона меняется при прокрутке
  (function () {
    var amb = [].slice.call(document.querySelectorAll('.amb')); if (!amb.length || reduce) return;
    var t = false;
    function run() { t = false; var sp = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight); amb.forEach(function (a) { a.style.setProperty('--sp', sp.toFixed(4)); }); }
    addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(run); } }, { passive: true }); run();
  })();
})();

// GymPulse — общий скрипт сайта: язык RU/EN, мобильное меню, активный раздел, появление блоков, копирование почты
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // язык: ?lang= → localStorage → язык браузера
  function getLang() {
    var l = null;
    try { var q = new URLSearchParams(location.search).get('lang'); if (q === 'ru' || q === 'en') l = q; } catch (e) {}
    if (!l) { try { l = localStorage.getItem('gp_lang'); } catch (e) {} }
    if (l !== 'ru' && l !== 'en') l = /^(ru|uk|be|kk)/i.test(navigator.language || '') ? 'ru' : 'en';
    return l;
  }
  function setLang(l, save) {
    root.lang = l;
    if (save) { try { localStorage.setItem('gp_lang', l); } catch (e) {} }
    document.querySelectorAll('.lang button').forEach(function (b) { var on = b.getAttribute('data-set') === l; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var t = document.querySelector('meta[name="gp:title-' + l + '"]'); if (t) document.title = t.content;
    if (typeof window.onLang === 'function') window.onLang(l);
  }
  window.gpLang = function () { return root.lang === 'en' ? 'en' : 'ru'; };
  var fromUrl = false; try { var uq = new URLSearchParams(location.search).get('lang'); fromUrl = (uq === 'ru' || uq === 'en'); } catch (e) {}
  setLang(getLang(), fromUrl);

  // мобильное меню
  var burger = document.querySelector('.burger'), sheet = document.getElementById('sheet');
  function menu(open) {
    if (!burger || !sheet) return;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('menu-open', open);
    if (open) { sheet.hidden = false; requestAnimationFrame(function () { sheet.classList.add('open'); }); var f = sheet.querySelector('a'); if (f) f.focus({ preventScroll: true }); }
    else { sheet.classList.remove('open'); setTimeout(function () { if (burger.getAttribute('aria-expanded') !== 'true') sheet.hidden = true; }, reduce ? 0 : 250); }
  }
  if (burger) burger.addEventListener('click', function () { menu(burger.getAttribute('aria-expanded') !== 'true'); });
  if (sheet) sheet.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && burger && burger.getAttribute('aria-expanded') === 'true') { menu(false); burger.focus(); } });
  addEventListener('resize', function () { if (innerWidth > 1080 && burger && burger.getAttribute('aria-expanded') === 'true') menu(false); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lang button');
    if (b) {
      var language = b.getAttribute('data-set');
      setLang(language, true);
      var url = new URL(location.href);
      url.searchParams.set('lang', language);
      history.replaceState(history.state, '', url);
    }
    var c = e.target.closest && e.target.closest('[data-copy]');
    if (c) {
      var src = document.getElementById(c.getAttribute('data-copy')), txt = src ? src.textContent.trim() : '';
      var done = function () { c.classList.add('ok'); setTimeout(function () { c.classList.remove('ok'); }, 1800); };
      var pick = function () { if (!src) return; var r = document.createRange(); r.selectNodeContents(src); var s = getSelection(); s.removeAllRanges(); s.addRange(r); };
      try { navigator.clipboard.writeText(txt).then(done, pick); } catch (err) { pick(); }
    }
  });

  root.classList.add('js');
  if ('IntersectionObserver' in window) {
    // появление блоков
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.remove('pre'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.rv').forEach(function (el) { var p = el.parentNode, k = 0; [].some.call(p.children, function (c) { if (c === el) return true; if (c.classList.contains('rv')) k++; }); if (k) el.style.setProperty('--i', Math.min(k, 6)); });
    document.querySelectorAll('.rv').forEach(function (el) { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('pre'); io.observe(el); } });

    // бесконечные анимации только для видимых блоков
    var vio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('inview', e.isIntersecting); }); });
    document.querySelectorAll('.hero, .home section').forEach(function (el) { vio.observe(el); });

    // активный раздел в меню
    var links = [].slice.call(document.querySelectorAll('nav.top ul a[href^="#"]'));
    var map = {}; links.forEach(function (a) { var s = document.getElementById(a.getAttribute('href').slice(1)); if (s) map[s.id] = a; });
    var secs = Object.keys(map).map(function (id) { return document.getElementById(id); });
    if (secs.length) {
      var vis = {};
      var spy = new IntersectionObserver(function (es) {
        es.forEach(function (e) { vis[e.target.id] = e.isIntersecting; });
        var cur = null; secs.forEach(function (s) { if (vis[s.id] && !cur) cur = s.id; });
        links.forEach(function (a) { if (map[cur] === a) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      secs.forEach(function (s) { spy.observe(s); });
    }

    // липкая кнопка на телефоне: после первого экрана и до финального блока
    var bar = document.getElementById('stickycta'), hero = document.querySelector('[data-hero]'), end = document.getElementById('download');
    if (bar && hero) {
      var sections = [hero, end, document.getElementById('plans')].filter(Boolean);
      var visible = new Set([hero]);
      var links = bar.querySelectorAll('a');
      function updateBar() {
        var show = visible.size === 0;
        bar.classList.toggle('show', show);
        bar.setAttribute('aria-hidden', show ? 'false' : 'true');
        links.forEach(function (link) { link.tabIndex = show ? 0 : -1; });
      }
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        });
        updateBar();
      });
      sections.forEach(function (section) { observer.observe(section); });
      updateBar();
    }
  }

  // мягкий параллакс (data-par), выключен при prefers-reduced-motion
  (function () {
    var els = [].slice.call(document.querySelectorAll('[data-par]'));
    if (!els.length || reduce) return;
    var tick = false;
    function run() {
      tick = false; var vh = innerHeight;
      els.forEach(function (el) {
        var r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        var y = (r.top + r.height / 2 - vh / 2) * parseFloat(el.getAttribute('data-par'));
        el.style.translate = '0 ' + Math.max(-60, Math.min(60, y)).toFixed(1) + 'px';
      });
    }
    function on() { if (!tick) { tick = true; requestAnimationFrame(run); } }
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); run();
  })();
})();

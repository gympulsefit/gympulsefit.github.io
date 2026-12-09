// GymPulse — секция «Возможности»: ранги, прогрессия нагрузки, карта мышц, экраны
(function () {
  var lang = function () { return window.gpLang ? window.gpLang() : 'ru'; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var hooks = [];
  var prevLang = window.onLang;
  window.onLang = function (l) { if (prevLang) prevLang(l); hooks.forEach(function (f) { f(); }); };

  // анимации появления: линии рисуются, полосы заполняются
  [].forEach.call(document.querySelectorAll('.draw path'), function (p) { p.setAttribute('pathLength', '1'); });
  var targets = [].slice.call(document.querySelectorAll('.draw, .grow'));
  if (reduce || !('IntersectionObserver' in window)) targets.forEach(function (t) { t.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .35 });
    targets.forEach(function (t) { io.observe(t); });
  }

  // 1. Ранги силы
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
    var btns = [].slice.call(box.querySelectorAll('.tier')), cur = 2;
    function paint(el, i) { el.style.setProperty('--g1', T[i].c[0]); el.style.setProperty('--g2', T[i].c[1]); }
    btns.forEach(function (b, i) { paint(b.querySelector('.gem'), i); });
    function show(i, focus) {
      cur = i; var k = lang() === 'en' ? 1 : 0;
      btns.forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
      paint($('tgem'), i); $('tname').textContent = T[i].n[k]; $('tdesc').textContent = T[i].d[k];
      $('tfill').style.width = ((i + 1) / 6 * 100) + '%';
      if (focus) btns[i].focus();
    }
    box.addEventListener('click', function (e) { var b = e.target.closest('.tier'); if (b) show(+b.getAttribute('data-t')); });
    box.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault(); show((cur + d + 6) % 6, true);
    });
    hooks.push(function () { show(cur); }); show(2);
  })();

  // 2. Прогрессия нагрузки (пример: диапазон 8–12, вес 60 lb)
  (function () {
    var box = $('reps'); if (!box) return;
    var steps = [].slice.call($('steps').children), timer = [], r = 8;
    var past = [{ w: 50, r: 12 }, { w: 55, r: 12 }];
    function suggestion() {
      var en = lang() === 'en';
      if (r >= 12) return { s: '65 lb × 8', w: en ? '+5 lb: you reached the top of the range' : '+5 lb: вы дошли до верхней границы диапазона' };
      return { s: '60 lb × ' + (r + 1), w: en ? '+1 rep: build reps before adding weight' : '+1 повторение: сначала добираем повторы' };
    }
    function hist() {
      var rows = past.concat([{ w: 60, r: r }]), lab = lang() === 'en' ? ['earlier', 'last time', 'today'] : ['ранее', 'прошлая', 'сегодня'];
      $('hist').innerHTML = rows.map(function (x, i) {
        return '<div class="hb' + (i === 2 ? ' now' : '') + '"><i style="height:' + Math.round(x.r / 12 * 100) + '%"></i><b>' + x.w + '×' + x.r + '</b><span>' + lab[i] + '</span></div>';
      }).join('');
    }
    function out() { var s = suggestion(); $('dsug').textContent = s.s; $('dwhy').textContent = s.w; hist(); }
    function play() {
      timer.forEach(clearTimeout); timer = [];
      steps.forEach(function (li) { li.classList.remove('on'); });
      steps.forEach(function (li, i) { timer.push(setTimeout(function () { li.classList.add('on'); }, reduce ? 0 : 280 * (i + 1))); });
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; r = +b.getAttribute('data-r');
      [].forEach.call(box.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      out(); play();
    });
    hooks.push(out); out();
    var seen = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es, o) { if (!seen && es[0].isIntersecting) { seen = true; play(); o.disconnect(); } }, { threshold: .4 }).observe($('demo'));
    else play();
  })();

  // 3. Карта мышц: проекции, нагрузка, выбор группы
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
      info(v, k);
    }
    function info(v, k) {
      var n = $('mi-n'), m = $('mi-m'), s = $('mi-s');
      if (sel === null) { n.textContent = k === 'en' ? 'Pick a muscle group' : 'Выберите группу мышц'; m.textContent = k === 'en' ? 'Tap a bar to highlight it on the body.' : 'Нажмите на полосу, чтобы выделить группу на теле.'; s.textContent = ''; return; }
      n.textContent = NAMES[k][sel]; m.textContent = MUSC[k][sel];
      s.textContent = (k === 'en' ? 'Share of this example workout: ' : 'Доля в этой тренировке-примере: ') + v[sel] + '%';
    }
    $('wtabs').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; cur = b.getAttribute('data-w');
      [].forEach.call($('wtabs').children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render();
    });
    list.addEventListener('click', function (e) {
      var r = e.target.closest('.mrow'); if (!r) return; var g = +r.getAttribute('data-g');
      sel = sel === g ? null : g; render();
    });
    $('vtog').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call($('vtog').children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $('bodymap').setAttribute('data-view', b.getAttribute('data-v'));
    });
    hooks.push(render); render();
  })();

  // 4. Лента экранов
  var rail = $('rail');
  if (rail && $('prev')) {
    $('prev').addEventListener('click', function () { rail.scrollBy({ left: -252, behavior: reduce ? 'auto' : 'smooth' }); });
    $('next').addEventListener('click', function () { rail.scrollBy({ left: 252, behavior: reduce ? 'auto' : 'smooth' }); });
  }
})();

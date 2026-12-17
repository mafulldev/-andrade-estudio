/* RISCO Barbearia — conteúdo dinâmico do site (funciona com ou sem as bibliotecas de movimento) */
(function () {
  'use strict';
  var R = window.Risco;
  var root = document.documentElement;

  /* ---------- imagens ---------- */
  var SERVICE_IMG = {
    corte: { img: 'maos', cap: 'Degradê na tesoura', tall: true },
    barba: { img: 'barba', cap: 'Toalha quente e navalha', tall: true },
    combo: { img: 'hero', cap: 'O ritual completo', tall: false },
    pigmentacao: { img: 'navalha', cap: 'Acabamento de precisão', tall: false },
    sobrancelha: { img: 'ambiente', cap: 'Detalhe discreto', tall: false }
  };
  var BARBER_IMG = { davi: 'davi', rafa: 'rafael', leo: 'leo' };
  function srcset(name, tall) {
    return tall ? 'img/' + name + '-sm.webp 640w, img/' + name + '.webp 1100w' : 'img/' + name + '-sm.webp 1000w, img/' + name + '.webp 2000w';
  }

  /* ---------- serviços ---------- */
  var list = document.querySelector('[data-services]');
  list.innerHTML = R.SERVICES.map(function (s, i) {
    var m = SERVICE_IMG[s.id];
    return '<li class="service-row" data-service-row="' + s.id + '">' +
      '<button type="button" data-book data-service="' + s.id + '" data-cursor="Marcar" aria-label="Marcar ' + s.name + ', ' + s.dur + ' minutos, ' + R.money(s.price) + '">' +
      '<span class="service-row__n" aria-hidden="true">0' + (i + 1) + '</span>' +
      '<span class="service-row__thumb" aria-hidden="true"><img src="img/' + m.img + '-sm.webp" alt="" loading="lazy"></span>' +
      '<span class="service-row__name">' + s.name + '</span>' +
      '<span class="service-row__price">' + R.money(s.price) + '</span>' +
      '<span class="service-row__desc">' + s.desc + '</span>' +
      '<span class="service-row__meta">' + s.dur + ' min</span>' +
      '</button></li>';
  }).join('');

  var frame = document.querySelector('[data-service-frame]');
  var caption = document.querySelector('[data-service-caption]');
  frame.innerHTML = R.SERVICES.map(function (s) {
    var m = SERVICE_IMG[s.id];
    return '<figure data-frame="' + s.id + '"><img src="img/' + m.img + (m.tall ? '' : '-sm') + '.webp" srcset="' + srcset(m.img, m.tall) + '" sizes="(max-width: 900px) 1px, 40vw" alt="" decoding="async"></figure>';
  }).join('');

  var current = null;
  function activate(id) {
    if (id === current) return;
    var prev = current;
    current = id;
    frame.querySelectorAll('figure').forEach(function (f) {
      var fid = f.getAttribute('data-frame');
      f.classList.toggle('was-active', fid === prev);
      f.classList.toggle('is-active', fid === id);
    });
    list.querySelectorAll('[data-service-row]').forEach(function (r) { r.classList.toggle('is-active', r.getAttribute('data-service-row') === id); });
    var s = R.service(id);
    caption.textContent = '0' + (R.SERVICES.indexOf(s) + 1) + ' · ' + SERVICE_IMG[id].cap;
  }
  activate(R.SERVICES[0].id);
  list.classList.add('is-live');
  list.addEventListener('mouseover', function (e) {
    var r = e.target.closest('[data-service-row]');
    if (r) activate(r.getAttribute('data-service-row'));
  });
  list.addEventListener('focusin', function (e) {
    var r = e.target.closest('[data-service-row]');
    if (r) activate(r.getAttribute('data-service-row'));
  });
  if ('IntersectionObserver' in window) {
    var rowIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) activate(e.target.getAttribute('data-service-row')); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    list.querySelectorAll('[data-service-row]').forEach(function (r) { rowIO.observe(r); });
  }

  /* ---------- equipe ---------- */
  function daysText(days) {
    var names = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    var sorted = days.slice().sort();
    var contiguous = sorted.every(function (d, i) { return i === 0 || d === sorted[i - 1] + 1; });
    if (contiguous && sorted.length > 2) return names[sorted[0]] + ' a ' + names[sorted[sorted.length - 1]];
    return sorted.map(function (d) { return names[d]; }).join(', ');
  }
  var team = document.querySelector('[data-team]');
  team.innerHTML = R.BARBERS.map(function (b) {
    var img = BARBER_IMG[b.id];
    return '<li class="barber" data-barber-card>' +
      '<figure class="barber__fig" data-clip-reveal><img src="img/' + img + '.webp" srcset="img/' + img + '-sm.webp 640w, img/' + img + '.webp 1100w" sizes="(max-width: 900px) 92vw, 31vw" alt="Retrato de ' + b.name + ', barbeiro da RISCO." loading="lazy"></figure>' +
      '<div class="barber__body">' +
      '<p class="barber__role">' + b.role + '</p>' +
      '<h3>' + b.name + '</h3>' +
      '<p class="barber__days">Atende ' + daysText(b.days) + '</p>' +
      '<button type="button" class="barber__book" data-book data-barber="' + b.id + '" data-hover>Marcar com ' + b.short + ' <i aria-hidden="true">→</i></button>' +
      '</div></li>';
  }).join('');

  /* ---------- próximo horário livre (prova de que o sistema é real) ---------- */
  var nextEls = document.querySelectorAll('[data-next-slot]');
  function renderNext() {
    var n = R.nextFree(R.load(), 40);
    var html = n ? 'Próximo horário livre: <b>' + R.dateLabel(n.date) + ' às ' + R.minToTime(n.start) + '</b> com ' + R.barber(n.barberId).short : 'Agenda cheia nos próximos dias.';
    nextEls.forEach(function (el) { el.innerHTML = html; });
  }
  renderNext();
  setInterval(renderNext, 60000);
  window.addEventListener('storage', function (e) { if (e.key === R.STORAGE_KEY) renderNext(); });
  document.addEventListener('risco:changed', renderNext);

  /* ---------- texto dividido em linhas e palavras (para as animações) ---------- */
  document.querySelectorAll('[data-split-lines]').forEach(function (el) {
    var parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(function (p) { return '<span class="line"><span class="line__in">' + p.trim() + '</span></span>'; }).join('');
  });
  document.querySelectorAll('[data-words]').forEach(function (el) {
    el.setAttribute('aria-label', el.textContent);
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w" aria-hidden="true">' + w + ' </span>'; }).join('');
  });

  /* ---------- entrada ---------- */
  var hasIntro = root.classList.contains('has-intro');
  function ready() {
    root.classList.add('is-ready');
    document.dispatchEvent(new CustomEvent('risco:ready'));
  }
  function whenFonts(cb) {
    var done = false;
    function go() { if (!done) { done = true; cb(); } }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 1200);
  }
  whenFonts(function () { setTimeout(ready, hasIntro ? 1250 : 0); });
  if (hasIntro) { try { sessionStorage.setItem('risco:intro', '1'); } catch (e) { } }

  /* ---------- aparição genérica (substituída pelo GSAP quando ele carrega) ---------- */
  window.RiscoReveal = function () {
    var items = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    items.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
  };
})();

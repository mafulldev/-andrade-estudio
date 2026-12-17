/* BIELA — site: serviços, equipe, pátio ao vivo, desenho técnico, abertura */
(function () {
  'use strict';
  var B = window.Biela;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };

  var SERVICES = [
    { img: 'freio', name: 'Freios', sym: 'freio-barulho', zone: 'rodas', time: 'mesmo dia', text: 'Pastilha, disco, fluido e sangria. A peça velha volta para você ver.' },
    { img: 'elevador', name: 'Suspensão e alinhamento', sym: 'suspensao', zone: 'suspensao', time: '1 dia', text: 'Barulho em buraco, volante puxando, pneu gastando torto.' },
    { img: 'scanner', name: 'Injeção e elétrica', sym: 'luz-injecao', zone: 'painel', time: 'mesmo dia', text: 'Leitura por scanner, sensores, bateria e alternador.' },
    { img: 'correia', name: 'Ar-condicionado', sym: 'ar', zone: 'ar', time: 'mesmo dia', text: 'Carga de gás, filtro de cabine, compressor e correia.' },
    { img: 'motor', name: 'Arrefecimento e motor', sym: 'esquenta', zone: 'motor', time: '1 a 3 dias', text: 'Temperatura subindo, falha, perda de força, vazamento.' },
    { img: 'oleo', name: 'Revisão e troca de óleo', sym: 'revisao', zone: 'motor', time: '2 horas', text: 'Óleo, filtros e checagem de 40 itens com relatório.' }
  ];

  /* ---------- serviços ---------- */
  function renderServices() {
    $('[data-services]').innerHTML = SERVICES.map(function (s, i) {
      var sy = B.symptom(s.sym);
      return '<li class="svc__item" data-reveal style="--d:' + (i % 3) * 80 + 'ms">' +
        '<figure class="svc__media"><img src="img/' + s.img + '-sm.webp" alt="" loading="lazy"><span class="svc__n mono">0' + (i + 1) + '</span></figure>' +
        '<div class="svc__body"><h3>' + s.name + '</h3><p>' + s.text + '</p>' +
        '<dl class="svc__meta mono"><div><dt>a partir de</dt><dd>' + B.money(sy.range[0]) + '</dd></div><div><dt>prazo</dt><dd>' + s.time + '</dd></div></dl>' +
        '<button type="button" class="svc__cta" data-quote data-quote-zone="' + s.zone + '" data-quote-sym="' + s.sym + '">Orçar ' + s.name.split(' ')[0].toLowerCase() + ' <span aria-hidden="true">→</span></button></div></li>';
    }).join('');
  }
  /* ---------- equipe ---------- */
  function renderTeam() {
    $('[data-team]').innerHTML = B.TEAM.map(function (t, i) {
      return '<li class="crew__item" data-reveal style="--d:' + i * 90 + 'ms"><figure><img src="img/' + t.img + '-sm.webp" srcset="img/' + t.img + '-sm.webp 450w, img/' + t.img + '.webp 900w" sizes="(max-width: 900px) 80vw, 30vw" alt="Retrato de ' + t.name + '" loading="lazy"><span class="crew__tag mono">0' + (i + 1) + ' / ' + t.role.split(' · ')[0] + '</span></figure>' +
        '<h3>' + t.name + '</h3><p class="crew__role mono">' + t.role + '</p><p>' + t.bio + '</p></li>';
    }).join('');
  }

  /* ---------- dados ao vivo ---------- */
  function renderLive() {
    var st = B.load(), act = st.orders.filter(function (o) { return o.stage !== 'entregue'; });
    var yard = act.filter(function (o) { return ['recebido', 'diagnostico', 'aprovacao', 'servico', 'teste'].indexOf(o.stage) >= 0; });
    var ns = B.nextSlot();
    $('[data-hud-yard]').textContent = yard.length;
    $('[data-hud-slot]').textContent = ns ? B.dayLabel(ns.date) + ', ' + ns.time : 'sem horário';
    $('[data-hud-open]').innerHTML = B.openNow() ? '<span class="led"></span> Aberta' : '<span class="led led--off"></span> Fechada';
    var fs = $('[data-final-slot]'); if (fs) fs.textContent = ns ? 'Próximo horário para deixar o carro: ' + B.dayLabel(ns.date, true).toLowerCase() + ', às ' + ns.time + '.' : 'Agenda cheia nos próximos dias. Fale com a gente no WhatsApp.';
    var on = $('[data-open-now]');
    if (on) on.innerHTML = B.openNow() ? '<span class="led"></span> Aberta agora' : '<span class="led led--off"></span> Fechada agora · ' + (ns ? 'próximo horário ' + B.dayLabel(ns.date).toLowerCase() + ' ' + ns.time : '');

    var cols = ['agendado', 'diagnostico', 'aprovacao', 'servico', 'pronto'];
    var counts = cols.map(function (c) { return act.filter(function (o) { return o.stage === c || (c === 'diagnostico' && o.stage === 'recebido') || (c === 'servico' && o.stage === 'teste'); }).length; });
    var recent = st.orders.slice().sort(function (a, b) { return last(b) - last(a); }).slice(0, 4);
    $('[data-yard]').innerHTML = '<div class="yard__stages">' + cols.map(function (c, i) {
      return '<div class="ys' + (counts[i] ? ' is-on' : '') + '"><span class="mono">' + ['Agendados', 'Diagnóstico', 'Esperando cliente', 'Em serviço', 'Prontos'][i] + '</span><b>' + counts[i] + '</b><i style="--n:' + counts[i] + '"></i></div>';
    }).join('') + '</div>' +
      '<div class="yard__bays">' + B.BAYS.map(function (b) {
        var o = st.orders.filter(function (x) { return x.bay === b.id && ['pronto', 'entregue'].indexOf(x.stage) < 0; })[0];
        return '<div class="yb' + (o ? ' is-busy' : '') + '"><span class="mono">' + b.name + '</span><b>' + (o ? o.car.model : 'Livre') + '</b><small>' + (o ? B.stage(o.stage).short : b.kind) + '</small></div>';
      }).join('') + '</div>' +
      '<ol class="yard__feed">' + recent.map(function (o) {
        return '<li><span class="mono">' + B.ago(last(o)) + '</span><span>' + o.car.model + (o.car.year ? ' ' + o.car.year : '') + '</span><span class="tag ' + (o.stage === 'pronto' ? 'tag--ok' : o.stage === 'aprovacao' ? 'tag--warn' : 'tag--signal') + '">' + B.stage(o.stage).short + '</span></li>';
      }).join('') + '</ol>';
  }
  function last(o) { return o.log.length ? o.log[o.log.length - 1].at : o.createdAt; }

  /* ---------- desenho técnico ---------- */
  function setupBlueprint() {
    var read = $('[data-blue-read]');
    var spots = document.querySelectorAll('.spot');
    function show(z) {
      var zo = B.zone(z), syms = B.SYMPTOMS.filter(function (s) { return s.zone === z; });
      var min = Math.min.apply(null, syms.map(function (s) { return s.range[0]; }));
      read.innerHTML = '<b>' + zo.name + '</b><span>' + syms.map(function (s) { return s.name; }).slice(0, 2).join(' · ') + '</span><span class="blue__price">a partir de ' + B.money(min) + ' · toque para orçar →</span>';
      spots.forEach(function (s) { s.classList.toggle('is-hot', s.getAttribute('data-zone') === z); });
    }
    spots.forEach(function (s) {
      var z = s.getAttribute('data-zone');
      s.addEventListener('mouseenter', function () { show(z); });
      s.addEventListener('focus', function () { show(z); });
      s.addEventListener('click', function () { if (window.BielaQuote) window.BielaQuote(z); });
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (window.BielaQuote) window.BielaQuote(z); } });
    });
  }

  /* ---------- celular de exemplo ---------- */
  function setupPhone() {
    var list = $('[data-phone]'), sum = $('[data-phone-sum]');
    function total() { var t = 0; list.querySelectorAll('li').forEach(function (li) { if (li.querySelector('button').getAttribute('aria-pressed') === 'true') t += +li.getAttribute('data-v'); }); sum.textContent = B.money(t); sum.classList.remove('is-bump'); void sum.offsetWidth; sum.classList.add('is-bump'); }
    list.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      b.closest('li').classList.toggle('is-off', b.getAttribute('aria-pressed') !== 'true');
      total();
    });
    list.querySelectorAll('li').forEach(function (li) { li.classList.toggle('is-off', li.querySelector('button').getAttribute('aria-pressed') !== 'true'); });
  }

  /* ---------- topo, revelações, abertura ---------- */
  var topbar = $('[data-topbar]');
  function onScroll() { topbar.classList.toggle('is-scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });

  function setupReveal() {
    var els = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduce) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  var toastEl = $('[data-toast]'), tt;
  window.BielaToast = function (msg) { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3800); };

  var hasIntro = root.classList.contains('has-intro'), done = false;
  function ready() {
    if (done) return; done = true;
    if (hasIntro && !reduce) {
      var n = $('[data-intro-n]'), t0 = performance.now();
      (function tick(t) { var p = Math.min(1, (t - t0) / 1100); n.textContent = String(Math.round(p * 100)).padStart(3, '0'); if (p < 1) requestAnimationFrame(tick); })(t0);
    }
    setTimeout(function () {
      root.classList.add('is-ready');
      try { sessionStorage.setItem('biela:intro', '1'); } catch (e) { /* */ }
      window.dispatchEvent(new CustomEvent('biela:ready'));
    }, hasIntro ? 1700 : 60);
  }

  renderServices(); renderTeam(); renderLive(); setupBlueprint(); setupPhone(); setupReveal(); onScroll();
  window.addEventListener('storage', function (e) { if (e.key === B.KEY || e.key === null) renderLive(); });
  window.addEventListener('biela:change', renderLive);
  setInterval(renderLive, 60000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready);
  setTimeout(ready, 900);
})();

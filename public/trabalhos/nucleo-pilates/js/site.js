/* NÚCLEO Pilates — conteúdo dinâmico, grade ao vivo, planos e revelações */
(function () {
  'use strict';
  var N = window.Nucleo;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- modalidades ---------- */
  document.querySelector('[data-mods-track]').innerHTML = N.MODS.map(function (m, i) {
    return '<article class="mod">' +
      '<div class="mod__arch"><img src="img/' + m.img + '-sm.webp" srcset="img/' + m.img + '-sm.webp 700w, img/' + m.img + '.webp 1400w" sizes="(max-width: 900px) 74vw, 28vw" alt="Aula de ' + m.name.toLowerCase() + '" loading="lazy">' +
      '<span class="mod__cap">' + (m.cap === 1 ? 'Individual' : 'Até ' + m.cap + ' alunos') + ' · 55 min</span></div>' +
      '<span class="mod__n">' + N.pad(i + 1) + ' / ' + N.pad(N.MODS.length) + '</span>' +
      '<h3>' + m.name + '</h3><p>' + m.note + '</p>' +
      (m.trial ? '<button type="button" class="link-btn" data-trial="' + m.id + '">Experimentar ' + m.name.toLowerCase() + ' →</button>' : '<a class="link-btn" href="#planos" data-plan-pick="particular">Ver plano particular →</a>') +
      '</article>';
  }).join('');

  /* ---------- equipe ---------- */
  document.querySelector('[data-team]').innerHTML = N.TEACHERS.map(function (t) {
    var mods = {};
    [1, 2, 6].forEach(function (wd) { N.WEEK[wd].forEach(function (r) { if (r[2] === t.id) mods[r[1]] = true; }); });
    return '<li class="doc"><div class="doc__photo"><img src="img/' + t.img + '-sm.webp" srcset="img/' + t.img + '-sm.webp 450w, img/' + t.img + '.webp 900w" sizes="(max-width: 900px) 45vw, 30vw" alt="Retrato de ' + t.name + '" loading="lazy"></div>' +
      '<h3 class="doc__name">' + t.name + '</h3><p class="doc__role">' + t.role + '</p><p class="doc__bio">' + t.bio + '</p>' +
      '<p class="doc__cro">' + t.reg + ' · dá ' + Object.keys(mods).map(function (m) { return N.mod(m).name.toLowerCase(); }).join(', ') + '</p></li>';
  }).join('');

  /* ---------- depoimentos (ilustrativos) ---------- */
  var VOICES = [
    { img: 'v1', text: 'Entrei por causa da lombar. Três meses depois, voltei a carregar meu neto no colo sem pensar duas vezes.', who: 'Sônia R.', what: 'aparelhos, desde 2023' },
    { img: 'v2', text: 'Achei que pilates não era para homem de setenta anos. A Helena discordou, e ainda bem.', who: 'Antônio F.', what: 'reformer, desde 2024' },
    { img: 'v3', text: 'Reservo pelo celular, cancelo quando preciso e a aula volta como crédito. Parece bobo, mas é por isso que não desisti.', who: 'Juliana M.', what: 'solo e reformer, desde 2025' }
  ];
  var stage = document.querySelector('[data-voices]');
  stage.innerHTML = VOICES.map(function (v, i) {
    return '<figure class="voice' + (i === 0 ? ' is-on' : '') + '" aria-hidden="' + (i !== 0) + '"><img src="img/' + v.img + '-sm.webp" alt="" loading="lazy"><div><blockquote>' + v.text + '</blockquote><figcaption><b>' + v.who + '</b> · ' + v.what + '</figcaption></div></figure>';
  }).join('');
  var vi = 0, vt = null;
  function showVoice(n) {
    var items = stage.querySelectorAll('.voice');
    vi = (n + items.length) % items.length;
    items.forEach(function (el, i) { el.classList.toggle('is-on', i === vi); el.setAttribute('aria-hidden', String(i !== vi)); });
  }
  function autoVoice() { clearInterval(vt); if (!reduce) vt = setInterval(function () { showVoice(vi + 1); }, 7000); }
  document.querySelectorAll('[data-voice]').forEach(function (b) { b.addEventListener('click', function () { showVoice(vi + +b.getAttribute('data-voice')); autoVoice(); }); });
  autoVoice();

  /* ---------- grade da semana (ao vivo) ---------- */
  var gDays = document.querySelector('[data-grade-days]');
  var gList = document.querySelector('[data-grade-list]');
  var gDay = null;
  var lastFree = {};
  function weekDays() { return N.days(7).filter(function (d) { return N.WEEK[N.parse(d).getDay()].length; }); }
  function renderGrade(flash) {
    var ds = weekDays();
    if (!gDay || ds.indexOf(gDay) < 0) gDay = ds[0];
    /* hoje sem turmas futuras: começa em amanhã */
    if (gDay === N.today() && !N.classesOn(gDay).some(function (c) { return !c.past; }) && ds[1] && !renderGrade.touched) gDay = ds[1];
    gDays.innerHTML = ds.map(function (d) {
      var dt = N.parse(d);
      return '<button type="button" class="gday" role="tab" aria-selected="' + (d === gDay) + '" data-gday="' + d + '"><small>' + (d === N.today() ? 'hoje' : N.WDS[dt.getDay()]) + '</small><b>' + dt.getDate() + '</b></button>';
    }).join('');
    var cls = N.classesOn(gDay);
    var myTrial = N.trial();
    var myKey = myTrial && myTrial.status === 'ok' ? myTrial.key : null;
    gList.innerHTML = cls.length ? cls.map(function (c) {
      var m = N.mod(c.mod), t = N.teacher(c.teacher);
      var dots = ''; for (var i = 0; i < c.cap; i++) dots += '<i class="dot' + (i < c.taken ? ' dot--on' : '') + '"></i>';
      var label = c.past ? 'encerrada' : c.free <= 0 ? 'lotada · fila de espera' : c.free === 1 ? 'última vaga' : c.free + ' vagas';
      var changed = flash && lastFree[c.key] != null && lastFree[c.key] !== c.free;
      lastFree[c.key] = c.free;
      return '<li class="gclass' + (c.past ? ' is-past' : '') + (changed ? ' is-flash' : '') + '">' +
        '<span class="gclass__time">' + c.label + '</span>' +
        '<span class="gclass__mod"><b>' + m.name + '</b><small>' + m.short + '</small></span>' +
        '<span class="gclass__who"><img src="img/' + t.img + '-sm.webp" alt="" loading="lazy"><span>' + t.name + '<br><small>' + t.role.split(' · ')[1] + '</small></span></span>' +
        '<span class="gclass__spots"><span class="dots" aria-hidden="true">' + dots + '</span><small class="' + (c.free <= 0 ? 'is-full' : c.free === 1 ? 'is-low' : '') + '">' + label + '</small></span>' +
        (c.key === myKey ? '<button type="button" class="btn btn--dark btn--sm" data-open-mine>Sua aula ✓</button>' : c.past ? '<span></span>' : c.free > 0 ? '<button type="button" class="btn btn--line btn--sm" data-trial-key="' + c.key + '">Experimentar</button>' : '<a class="btn btn--line btn--sm" href="aluno.html">Fila (alunos)</a>') +
        '</li>';
    }).join('') : '<li class="grade__empty">Sem turmas neste dia.</li>';
  }
  gDays.addEventListener('click', function (e) {
    var b = e.target.closest('[data-gday]'); if (!b) return;
    gDay = b.getAttribute('data-gday'); renderGrade.touched = true; renderGrade();
  });
  renderGrade();

  /* ---------- próxima turma com vaga ---------- */
  function renderNext() {
    var n = N.nextFree();
    var txt = n ? N.dayLabel(n.date).replace(/^(\w)/, function (x) { return x; }) + ', ' + n.label + ' · ' + N.mod(n.mod).name + ' · ' + (n.free === 1 ? '1 vaga' : n.free + ' vagas') : 'Agenda cheia esta semana';
    document.querySelector('[data-next-label]').textContent = txt;
    var card = document.querySelector('[data-next-card]');
    if (n) card.setAttribute('data-trial-key', n.key);
    document.querySelector('[data-next-2]').innerHTML = n ? 'Próxima turma com vaga: <b>' + txt + '</b>' : '';
    var d = new Date(), h = N.HOURS[d.getDay()], m = N.nowMin();
    var open = h && m >= h[0] && m < h[1];
    var el = document.querySelector('[data-open-now]');
    el.textContent = open ? 'Aberto agora · até ' + N.hm(h[1]).replace(':00', 'h') : 'Fechado agora · ' + (function () {
      for (var i = 0; i < 8; i++) { var dd = N.addDays(d, i), hh = N.HOURS[dd.getDay()]; if (hh && (i > 0 || m < hh[0])) return 'abre ' + (i === 0 ? 'hoje' : i === 1 ? 'amanhã' : N.WD[dd.getDay()]) + ' às ' + N.hm(hh[0]); }
      return '';
    })();
    el.classList.toggle('is-closed', !open);
  }
  renderNext();
  function refresh(flash) { renderGrade(flash); renderNext(); }
  window.addEventListener('storage', function (e) { if (e.key === N.KEY) refresh(true); });
  window.addEventListener('nucleo:change', function () { refresh(true); });
  setInterval(function () { refresh(false); }, 60000);

  /* ---------- planos ---------- */
  var plan = { type: 'studio', freq: 2, term: 'trimestral' };
  var priceBox = document.querySelector('.price');
  var shown = null;
  function countTo(el, to) {
    if (reduce || shown == null) { el.textContent = N.money(to); shown = to; return; }
    var from = shown, t0 = performance.now(), dur = 600;
    shown = to;
    (function step(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = N.money(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function renderPlan(bump) {
    var p = N.planPrice(plan.type, plan.freq, plan.term), P = N.PLANS[plan.type], T = N.TERMS[plan.term];
    document.querySelectorAll('[data-plan-type] button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === plan.type)); });
    document.querySelectorAll('[data-plan-freq] button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-v') === plan.freq)); });
    document.querySelectorAll('[data-plan-term] button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === plan.term)); });
    document.querySelector('[data-plan-freq]').style.setProperty('--i', plan.freq - 1);
    document.querySelector('[data-plan-freq-out]').textContent = plan.freq + 'x';
    document.querySelector('[data-plan-name]').textContent = P.name + ' · ' + plan.freq + 'x por semana · ' + T.name.toLowerCase();
    countTo(document.querySelector('[data-plan-month]'), p.month);
    document.querySelector('[data-plan-class]').textContent = N.money2(p.perClass);
    document.querySelector('[data-plan-count]').textContent = plan.freq * 4;
    document.querySelector('[data-plan-total]').textContent = N.money(p.total);
    document.querySelector('[data-plan-save]').textContent = p.save > 0 ? N.money(p.save) : '—';
    var msg = 'Olá! Vi o site do NÚCLEO e quero o plano ' + P.name + ', ' + plan.freq + 'x por semana, ' + T.name.toLowerCase() + ' (' + N.money(p.month) + '/mês). Como faço a matrícula?';
    document.querySelector('[data-plan-wa]').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
    if (bump) { priceBox.classList.remove('is-bump'); void priceBox.offsetWidth; priceBox.classList.add('is-bump'); }
  }
  document.querySelector('[data-plan]').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-v]'); if (!b) return;
    var g = b.parentNode;
    if (g.hasAttribute('data-plan-type')) plan.type = b.getAttribute('data-v');
    else if (g.hasAttribute('data-plan-freq')) plan.freq = +b.getAttribute('data-v');
    else if (g.hasAttribute('data-plan-term')) plan.term = b.getAttribute('data-v');
    renderPlan(true);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-plan-pick]'); if (a) { plan.type = a.getAttribute('data-plan-pick'); renderPlan(true); }
  });
  renderPlan(false);

  /* ---------- topo ---------- */
  var bar = document.querySelector('[data-topbar]');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    bar.classList.toggle('is-scrolled', y > 40);
    if (y > window.innerHeight && y > lastY + 4) bar.classList.add('is-hidden');
    else if (y < lastY - 4 || y < window.innerHeight) bar.classList.remove('is-hidden');
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- revelações ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -12% 0px' }) : null;
  function observe(el) { if (io && !reduce) io.observe(el); else el.classList.add('is-in'); }
  document.querySelectorAll('[data-lines]:not(.hero__title), [data-reveal], .doc').forEach(observe);

  /* ---------- pronto: abre o topo ---------- */
  var hasIntro = root.classList.contains('has-intro');
  var done = false;
  function ready() {
    if (done) return; done = true;
    setTimeout(function () {
      root.classList.add('is-ready');
      document.querySelector('.hero__title').classList.add('is-in');
      try { sessionStorage.setItem('nucleo:intro', '1'); } catch (e) { /* */ }
    }, hasIntro ? 2600 : 80);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready);
  setTimeout(ready, 1200);
  window.NucleoEsc = esc;
})();

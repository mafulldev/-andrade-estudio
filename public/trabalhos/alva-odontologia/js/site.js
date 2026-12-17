/* ALVA Odontologia — conteúdo dinâmico e revelações (funciona sem as bibliotecas de movimento) */
(function () {
  'use strict';
  var A = window.Alva;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- tratamentos ---------- */
  var list = document.querySelector('[data-treat-list]');
  list.innerHTML = A.TREATMENTS.map(function (t, i) {
    return '<li><button type="button" class="treat-row" data-book="' + t.id + '" data-img="img/' + t.img + '-sm.webp" aria-label="Agendar ' + t.name + '">' +
      '<span class="treat-row__n">' + A.pad(i + 1) + '</span>' +
      '<img class="treat-row__thumb" src="img/' + t.img + '-sm.webp" alt="" loading="lazy">' +
      '<span class="treat-row__name">' + t.name + '</span>' +
      '<span class="treat-row__note">' + t.note + '</span>' +
      '<span class="treat-row__meta"><b>' + t.dur + ' min</b><span>' + t.priceLabel + '</span></span>' +
      '<span class="treat-row__go" aria-hidden="true">→</span></button></li>';
  }).join('');

  /* imagem que acompanha o mouse */
  var float = document.querySelector('[data-treat-float]');
  if (fine && !reduce) {
    var fimg = float.querySelector('img');
    var x = 0, y = 0, cx = 0, cy = 0, raf = null;
    function loop() { cx += (x - cx) * .14; cy += (y - cy) * .14; float.style.left = cx + 'px'; float.style.top = cy + 'px'; raf = Math.abs(x - cx) + Math.abs(y - cy) > .5 ? requestAnimationFrame(loop) : null; }
    list.addEventListener('mousemove', function (e) { x = e.clientX + 170; y = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
    list.addEventListener('mouseover', function (e) {
      var r = e.target.closest('[data-img]'); if (!r) return;
      if (fimg.getAttribute('src') !== r.getAttribute('data-img')) fimg.src = r.getAttribute('data-img');
      if (!float.classList.contains('is-on')) { cx = e.clientX + 170; cy = e.clientY; }
      float.classList.add('is-on');
    });
    list.addEventListener('mouseleave', function () { float.classList.remove('is-on'); });
  }

  /* ---------- equipe ---------- */
  document.querySelector('[data-team]').innerHTML = A.DENTISTS.map(function (d) {
    var first = A.TREATMENTS.filter(function (t) { return t.who.indexOf(d.id) >= 0 && t.id !== 'avaliacao' && t.id !== 'urgencia'; })[0] || A.TREATMENTS[0];
    return '<li class="doc"><div class="doc__photo"><img src="img/' + d.img + '-sm.webp" srcset="img/' + d.img + '-sm.webp 450w, img/' + d.img + '.webp 900w" sizes="(max-width: 900px) 45vw, 30vw" alt="Retrato de ' + d.name + '" loading="lazy"></div>' +
      '<h3 class="doc__name">' + d.name + '</h3><p class="doc__role">' + d.role + '</p><p class="doc__bio">' + d.bio + '</p><p class="doc__cro">' + d.cro + ' · atende ' + d.days.map(function (x) { return A.WDS[x]; }).join(', ') + '</p>' +
      '<button type="button" class="link-btn doc__book" data-book="' + first.id + '">Agendar ' + first.short.toLowerCase() + ' →</button></li>';
  }).join('');

  /* ---------- depoimentos (ilustrativos) ---------- */
  var VOICES = [
    { img: 'sorriso2', text: 'Saí da primeira consulta com um papel explicando tudo, prazo e valor. Nunca tinha visto isso em dentista.', who: 'Carolina M.', what: 'alinhadores, 2025' },
    { img: 'paciente', text: 'Tenho pavor de agulha. Combinaram pausas comigo antes de começar e cumpriram. Voltei sem medo.', who: 'Henrique S.', what: 'implante, 2024' },
    { img: 'sorriso3', text: 'Preenchi a ficha no ônibus, cheguei e já sabiam da minha alergia. Atendimento sem repetir minha história três vezes.', who: 'Larissa P.', what: 'limpeza, 2025' }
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

  /* ---------- próximo horário e "aberto agora" ---------- */
  function renderNext() {
    var n = A.nextFree('avaliacao', 'any');
    var txt = n ? 'Próxima avaliação livre: <b>' + A.dayLabel(n.date, true).toLowerCase() + ', ' + n.slot.label + '</b>' : '';
    document.querySelectorAll('[data-next-free], [data-next-free-2]').forEach(function (el) { el.innerHTML = txt; });
    var d = new Date(), h = A.HOURS[d.getDay()], m = A.nowMin();
    var open = h && m >= h[0] && m < h[1];
    var el = document.querySelector('[data-open-now]');
    el.textContent = open ? 'Aberto agora · até ' + A.hm(h[1]) : 'Fechado agora · ' + (function () {
      for (var i = 0; i < 8; i++) { var dd = A.addDays(d, i), hh = A.HOURS[dd.getDay()]; if (hh && (i > 0 || m < hh[0])) return 'abre ' + (i === 0 ? 'hoje' : i === 1 ? 'amanhã' : A.WD[dd.getDay()]) + ' às ' + A.hm(hh[0]); }
      return '';
    })();
    el.classList.toggle('is-closed', !open);
  }
  renderNext();
  document.addEventListener('alva:data', renderNext);
  window.addEventListener('storage', function (e) { if (e.key === A.KEY) renderNext(); });

  /* ---------- manifesto palavra por palavra ---------- */
  document.querySelectorAll('[data-words]').forEach(function (p) {
    function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { var s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    }
    wrap(p);
  });

  /* ---------- topo ---------- */
  var bar = document.querySelector('[data-topbar]');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY, h = window.innerHeight * .7;
    bar.classList.toggle('is-scrolled', y > h);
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

  /* só liga o manifesto aceso quando o motion.js controlar; sem ele, tudo visível */
  if (reduce) root.classList.add('no-scrub');

  /* ---------- pronto: abre o hero ---------- */
  var hasIntro = root.classList.contains('has-intro');
  var done = false;
  function ready() {
    if (done) return; done = true;
    setTimeout(function () {
      root.classList.add('is-ready');
      document.querySelector('.hero__title').classList.add('is-in');
    }, hasIntro ? 2450 : 80);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready);
  setTimeout(ready, 1200);
  window.AlvaReveal = observe;
})();

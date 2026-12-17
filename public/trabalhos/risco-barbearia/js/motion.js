/* RISCO Barbearia — movimento: rolagem suave, revelações, galeria horizontal, cursor e botões magnéticos.
   Tudo aqui é enfeite: se as bibliotecas não carregarem ou a pessoa preferir menos movimento,
   o site continua completo e legível. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lenis = null;

  /* ---------- diálogos abertos: trava a rolagem suave e esconde o cursor ---------- */
  function watchDialogs() {
    document.querySelectorAll('dialog').forEach(function (d) {
      new MutationObserver(function () {
        var anyOpen = !!document.querySelector('dialog[open]');
        root.classList.toggle('dialog-open', anyOpen);
        if (lenis) { if (anyOpen) lenis.stop(); else lenis.start(); }
      }).observe(d, { attributes: true, attributeFilter: ['open'] });
    });
  }
  watchDialogs();

  /* ---------- topo: some ao descer, volta ao subir ---------- */
  var topbar = document.querySelector('[data-topbar]');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    topbar.classList.toggle('is-scrolled', y > 40);
    if (!root.classList.contains('dialog-open')) {
      if (y > 600 && y > lastY + 4) topbar.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 600) topbar.classList.remove('is-hidden');
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- cursor próprio (só com mouse) ---------- */
  if (finePointer && !reduce) {
    root.classList.add('has-cursor');
    var cur = document.querySelector('.cursor');
    var dot = cur.querySelector('.cursor__dot');
    var ring = cur.querySelector('.cursor__ring');
    var label = cur.querySelector('[data-cursor-label]');
    var mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; cur.classList.remove('is-hidden'); }, { passive: true });
    document.addEventListener('mouseleave', function () { cur.classList.add('is-hidden'); });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseover', function (e) {
      var labeled = e.target.closest('[data-cursor]');
      var hover = e.target.closest('a, button, [data-hover]');
      if (labeled) { label.textContent = labeled.getAttribute('data-cursor'); cur.classList.add('has-label'); cur.classList.remove('is-hover'); }
      else { cur.classList.remove('has-label'); cur.classList.toggle('is-hover', !!hover); }
    });
  }

  /* ---------- botões magnéticos ---------- */
  if (finePointer && !reduce) {
    document.querySelectorAll('[data-magnetic]').forEach(function (el) {
      var strength = el.classList.contains('final__btn') ? 0.35 : 0.22;
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * strength;
        var y = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transition = 'transform .25s cubic-bezier(.16,1,.3,1)';
        el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      el.addEventListener('mouseleave', function () {
        el.style.transition = 'transform .8s cubic-bezier(.16,1,.3,1)';
        el.style.transform = '';
      });
    });
  }

  /* revelações simples sempre ativas */
  if (window.RiscoReveal) window.RiscoReveal();

  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  if (reduce || !gsap || !ST) return;
  gsap.registerPlugin(ST);

  /* ---------- rolagem suave ---------- */
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
    window.RiscoLenis = lenis;
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      if (id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.6, easing: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; } });
      if (id === '#conteudo') target.setAttribute('tabindex', '-1'), target.focus({ preventScroll: true });
    });
  }

  /* ---------- abertura: a foto desce mais devagar que o texto ---------- */
  gsap.to('[data-hero-media]', { yPercent: 22, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__word', { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__shade', { opacity: 1.0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center center', end: 'bottom top', scrub: true } });

  /* ---------- títulos sobem linha por linha ---------- */
  document.querySelectorAll('[data-split-lines]').forEach(function (el) {
    if (el.closest('.hero')) return;
    gsap.from(el.querySelectorAll('.line__in'), {
      yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });

  /* ---------- manifesto: as palavras acendem conforme a leitura ---------- */
  document.querySelectorAll('[data-words]').forEach(function (el) {
    gsap.fromTo(el.querySelectorAll('.w'), { opacity: 0.14 }, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 48%', scrub: 0.6 }
    });
  });
  gsap.from('.manifesto__meta p', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.manifesto__meta', start: 'top 88%' } });

  /* ---------- serviços entram em sequência ---------- */
  gsap.from('.service-row', { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.service-list', start: 'top 85%' } });
  gsap.from('.services__frame', { clipPath: 'inset(12% 12% 12% 12% round 6px)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.services', start: 'top 70%' } });

  /* ---------- equipe: retratos abrem de baixo para cima ---------- */
  document.querySelectorAll('[data-clip-reveal]').forEach(function (fig, i) {
    gsap.fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', delay: (i % 3) * 0.08,
      scrollTrigger: { trigger: fig, start: 'top 88%' }
    });
  });
  gsap.from('.barber__body', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.team-list', start: 'top 70%' } });

  /* ---------- visita: fachada em paralaxe ---------- */
  gsap.fromTo('[data-parallax]', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- chamada final: frases correm em sentidos opostos ---------- */
  document.querySelectorAll('[data-drift]').forEach(function (row) {
    var dir = Number(row.getAttribute('data-drift'));
    gsap.fromTo(row, { xPercent: dir > 0 ? -34 : 4 }, { xPercent: dir > 0 ? 4 : -34, ease: 'none', scrollTrigger: { trigger: '.final', start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- o espaço: galeria horizontal presa à rolagem (só telas largas) ---------- */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', function () {
    var pin = document.querySelector('[data-space-pin]');
    var movers = [pin.querySelector('.space__intro'), pin.querySelector('[data-space-track]')];
    function distance() { return Math.max(0, pin.scrollWidth - window.innerWidth); }
    var tween = gsap.to(movers, {
      x: function () { return -distance(); }, ease: 'none',
      scrollTrigger: { trigger: pin, start: 'top top', end: function () { return '+=' + distance(); }, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    pin.querySelectorAll('.shot__img img').forEach(function (img) {
      gsap.fromTo(img, { xPercent: -7 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentNode, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    });
  });

  window.addEventListener('load', function () { ST.refresh(); });
})();

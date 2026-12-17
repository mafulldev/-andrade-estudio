/* ESQUINA Mercadinho — movimento. Enfeite opcional: sem as bibliotecas, tudo continua funcionando. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lenis = null;

  /* diálogos abertos pausam a rolagem suave */
  document.querySelectorAll('dialog').forEach(function (d) {
    new MutationObserver(function () {
      var any = !!document.querySelector('dialog[open]');
      root.classList.toggle('dialog-open', any);
      if (lenis) { if (any) lenis.stop(); else lenis.start(); }
    }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });

  /* topo: fundo ao rolar, some ao descer, volta ao subir */
  var bar = document.querySelector('[data-topbar]');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    bar.classList.toggle('is-scrolled', y > 30);
    if (y > 700 && y > lastY + 4) bar.classList.add('is-hidden');
    else if (y < lastY - 4 || y < 700) bar.classList.remove('is-hidden');
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (reduce) return;

  /* botões magnéticos e cartões que inclinam */
  if (fine) {
    document.querySelectorAll('[data-magnetic]').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transition = 'transform .2s ease-out';
        el.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * 0.25 + 'px,' + (e.clientY - r.top - r.height / 2) * 0.3 + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transition = 'transform .7s cubic-bezier(.34,1.56,.64,1)'; el.style.transform = ''; });
    });
    document.addEventListener('mousemove', function (e) {
      var card = e.target.closest && e.target.closest('[data-tilt]');
      document.querySelectorAll('[data-tilt].is-tilting').forEach(function (c) { if (c !== card) { c.classList.remove('is-tilting'); c.style.transform = ''; } });
      if (!card) return;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add('is-tilting');
      card.style.transform = 'perspective(900px) rotateX(' + (-y * 7) + 'deg) rotateY(' + (x * 9) + 'deg) translateY(-4px)';
    }, { passive: true });
  }

  var gsap = window.gsap, ST = window.ScrollTrigger;
  if (!gsap || !ST) return;
  gsap.registerPlugin(ST);

  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
    window.EsquinaLenis = lenis;
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href') === '#') return;
      var target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -70, duration: 1.4 });
    });
  }

  /* títulos sobem linha por linha */
  document.querySelectorAll('[data-split]').forEach(function (el) {
    gsap.from(el.querySelectorAll('.line__in'), { yPercent: 110, rotate: 3, duration: 1.1, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  /* fotos com profundidade */
  document.querySelectorAll('[data-parallax]').forEach(function (img) {
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* figurinhas do título se mexem com a rolagem */
  gsap.to('.pill-img--a img', { rotate: -8, scale: 1.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.pill-img--c img', { rotate: 10, scale: 1.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.sticker', { y: -80, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* faixa corrida acelera com a rolagem */
  var track = document.querySelector('.marquee__track');
  if (track && track.getAnimations) {
    var anim = track.getAnimations()[0];
    if (anim) ST.create({ onUpdate: function (self) { anim.playbackRate = 1 + Math.min(Math.abs(self.getVelocity()) / 600, 4); } });
  }

  /* produtos entram em sequência */
  ST.batch('.grid .card', { start: 'top 92%', once: true, onEnter: function (els) { gsap.from(els, { y: 40, opacity: 0, duration: .8, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' }); } });

  /* chamada final cresce */
  gsap.from('.final__title', { scale: .86, ease: 'none', scrollTrigger: { trigger: '.final', start: 'top bottom', end: 'center center', scrub: true } });

  window.addEventListener('load', function () { ST.refresh(); });
})();

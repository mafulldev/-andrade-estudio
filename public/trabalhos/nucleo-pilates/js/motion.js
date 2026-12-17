/* NÚCLEO Pilates — movimento ligado à rolagem (opcional: sem GSAP/Lenis o site fica completo) */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;

  document.querySelectorAll('dialog').forEach(function (d) {
    new MutationObserver(function () {
      var any = !!document.querySelector('dialog[open]');
      if (lenis) { if (any) lenis.stop(); else lenis.start(); }
    }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });

  var gsap = window.gsap, ST = window.ScrollTrigger;
  if (reduce || !gsap || !ST) return;
  gsap.registerPlugin(ST);
  root.classList.add('scrub-on');

  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    window.NucleoLenis = lenis;
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href') === '#') return;
      var target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: a.getAttribute('href') === '#topo' ? 0 : -10, duration: 1.6 });
    });
  }

  /* topo: arco sobe devagar, anel gira */
  gsap.to('.hero__arch img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__ring', { rotate: 40, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__text', { yPercent: -12, opacity: .3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center center', end: 'bottom top', scrub: true } });

  /* respiração: o círculo enche e esvazia com a rolagem */
  var pin = document.querySelector('[data-breath]');
  if (pin) {
    var words = pin.querySelectorAll('[data-bw]');
    var tl = gsap.timeline({ scrollTrigger: { trigger: pin, start: 'top top', end: '+=160%', scrub: true, pin: true, anticipatePin: 1,
      onUpdate: function (self) {
        var i = self.progress < .34 ? 0 : self.progress < .67 ? 1 : 2;
        words.forEach(function (w, n) { w.classList.toggle('is-on', n === i); });
      } } });
    tl.fromTo('[data-breath-circle]', { scale: .45 }, { scale: 1.25, ease: 'sine.inOut', duration: 1 })
      .to('[data-breath-circle]', { scale: 1.25, duration: .6 })
      .to('[data-breath-circle]', { scale: .7, ease: 'sine.inOut', duration: 1 })
      .fromTo('.breath__text', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .4 }, 1.9);
  }

  /* modalidades: trilho lateral preso no desktop */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', function () {
    var track = document.querySelector('[data-mods-track]');
    var pinEl = document.querySelector('[data-mods-pin]');
    if (!track || !pinEl) return;
    function dist() { return Math.max(0, track.scrollWidth - track.clientWidth + 40); }
    var tw = gsap.to(track, { x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: pinEl, start: 'top top', end: function () { return '+=' + dist(); }, scrub: true, pin: true, anticipatePin: 1, invalidateOnRefresh: true } });
    gsap.utils.toArray('.mod__arch img').forEach(function (img) {
      gsap.fromTo(img, { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: img, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
    });
    return function () { gsap.set(track, { x: 0 }); };
  });

  /* linha da aula experimental */
  var line = document.querySelector('[data-steps-line]');
  if (line) ST.create({ trigger: line, start: 'top 70%', end: 'bottom 60%', scrub: true, onUpdate: function (self) { line.style.setProperty('--p', self.progress.toFixed(3)); } });

  document.querySelectorAll('[data-parallax]').forEach(function (img) {
    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.fromTo('.final__bg img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.final', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  window.addEventListener('load', function () { ST.refresh(); });
})();

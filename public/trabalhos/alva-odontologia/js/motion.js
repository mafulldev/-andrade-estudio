/* ALVA Odontologia — movimento ligado à rolagem (opcional: sem GSAP/Lenis o site fica completo) */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;

  /* diálogos abertos pausam a rolagem suave */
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
    window.AlvaLenis = lenis;
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href') === '#') return;
      var target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: a.getAttribute('href') === '#topo' ? 0 : -20, duration: 1.6 });
    });
  }

  /* hero: foto afunda e escurece ao sair */
  gsap.to('.hero__media', { yPercent: 18, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__inner', { yPercent: -14, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center center', end: 'bottom top', scrub: true } });

  /* manifesto: palavras acendem com a leitura */
  document.querySelectorAll('[data-words]').forEach(function (p) {
    var words = p.querySelectorAll('.w');
    ST.create({
      trigger: p, start: 'top 78%', end: 'bottom 48%', scrub: true,
      onUpdate: function (self) {
        var n = Math.round(self.progress * words.length);
        for (var i = 0; i < words.length; i++) words[i].classList.toggle('is-lit', i < n);
      }
    });
  });

  /* consultório: moldura abre até a tela cheia */
  var pin = document.querySelector('[data-space-pin]');
  if (pin) {
    var tl = gsap.timeline({ scrollTrigger: { trigger: pin, start: 'top top', end: '+=110%', scrub: true, pin: true, anticipatePin: 1 } });
    tl.fromTo('[data-space-frame]', { clipPath: 'inset(16% 20% 16% 20% round 22px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' }, 0)
      .fromTo('[data-space-frame] img', { scale: 1.25 }, { scale: 1, ease: 'none' }, 0)
      .fromTo('.space__caption', { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'none' }, .45);
  }
  document.querySelectorAll('[data-speed]').forEach(function (el) {
    var s = parseFloat(el.getAttribute('data-speed')) || 0;
    gsap.fromTo(el, { yPercent: s }, { yPercent: -s, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* linha da primeira consulta */
  var line = document.querySelector('[data-steps-line]');
  if (line) ST.create({ trigger: line, start: 'top 70%', end: 'bottom 60%', scrub: true, onUpdate: function (self) { line.style.setProperty('--p', self.progress.toFixed(3)); } });

  /* paralaxe e chamada final */
  document.querySelectorAll('[data-parallax]').forEach(function (img) {
    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.fromTo('.final__bg img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.final', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  window.addEventListener('load', function () { ST.refresh(); });
})();

/* BIELA — movimento: rolagem suave, desenho técnico preso, paralaxe. Opcional: sem GSAP o site funciona igual. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  var gsap = window.gsap, ST = window.ScrollTrigger, root = document.documentElement;
  gsap.registerPlugin(ST);

  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.BielaLenis = lenis;
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a) return;
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var el = document.querySelector(id); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: -60 });
    });
    /* pausa a rolagem suave com a gaveta aberta */
    var dlg = document.getElementById('orcamento');
    if (dlg) new MutationObserver(function () { if (dlg.open) lenis.stop(); else lenis.start(); }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  }

  root.classList.add('scrub-on');

  /* hero: foto desce mais devagar */
  gsap.to('[data-hero-img]', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* desenho técnico: preso enquanto o carro se desenha */
  var blue = document.querySelector('[data-blue]');
  var lines = blue ? blue.querySelectorAll('.blue__lines path, .blue__lines circle') : [];
  var mm = gsap.matchMedia();
  mm.add('(min-width: 1101px)', function () {
    var tl = gsap.timeline({ scrollTrigger: { trigger: '[data-diag-pin]', start: 'top top', end: '+=110%', scrub: .6, pin: true, anticipatePin: 1 } });
    tl.fromTo(lines, { '--draw': 1 }, { '--draw': 0, stagger: .06, duration: 1, ease: 'none' })
      .fromTo(blue, { '--spots': 0 }, { '--spots': 1, duration: .3 }, '>-0.15')
      .fromTo('.diag__head', { opacity: .35 }, { opacity: 1, duration: .4 }, 0);
    return function () { gsap.set(lines, { clearProps: '--draw' }); gsap.set(blue, { clearProps: '--spots' }); };
  });
  mm.add('(max-width: 1100px)', function () {
    gsap.fromTo(lines, { '--draw': 1 }, { '--draw': 0, stagger: .05, ease: 'none', scrollTrigger: { trigger: blue, start: 'top 85%', end: 'center 45%', scrub: .5 } });
    gsap.fromTo(blue, { '--spots': 0 }, { '--spots': 1, scrollTrigger: { trigger: blue, start: 'center 60%', end: 'center 45%', scrub: true } });
    return function () { gsap.set(lines, { clearProps: '--draw' }); gsap.set(blue, { clearProps: '--spots' }); };
  });

  /* paralaxe simples */
  gsap.utils.toArray('[data-parallax]').forEach(function (img) {
    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.fromTo('.final__bg img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.final', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* passos do "como funciona" acendem em sequência */
  gsap.utils.toArray('.how__steps li').forEach(function (li) {
    gsap.fromTo(li, { opacity: .25 }, { opacity: 1, scrollTrigger: { trigger: li, start: 'top 80%', end: 'top 55%', scrub: true } });
  });

  /* 90 conta até 90 */
  var n = document.querySelector('[data-count]');
  if (n) { var o = { v: 0 }; gsap.to(o, { v: +n.getAttribute('data-count'), duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 80%', once: true }, onUpdate: function () { n.textContent = Math.round(o.v); } }); }

  window.addEventListener('biela:ready', function () { ST.refresh(); });
  window.addEventListener('load', function () { ST.refresh(); });
})();

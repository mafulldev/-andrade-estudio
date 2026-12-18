/* CERNE: site público em 3 idiomas (produtos, ficha, pedido de amostra) */
(function () {
  'use strict';
  var C = window.CERNE, I = window.CERNE_I18N, DES = window.CERNE_DESENHO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function idiomas() { document.querySelectorAll('[data-l]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === I.lang)); }); }
  function produtos() {
    var l = I.lang;
    $('[data-prods]').innerHTML = C.PRODUTOS.map(function (p) {
      var linhas = C.ficha(p.id, l), pend = linhas.some(function (x) { return x.pend; });
      return '<article class="prod"><div class="prod__vis">' + DES(p.desenho) + '</div><div class="prod__txt"><p class="mono">' + p.cod + '</p><h3>' + esc(p.nome[l]) + '</h3><p class="dica">' + esc(p.uso[l]) + '</p>' +
        '<dl class="specs">' + linhas.map(function (x) { return '<div' + (x.pend ? ' class="pend"' : '') + '><dt>' + esc(x.rotulo || '·') + '</dt><dd>' + esc(x.valor) + (x.pend ? ' <abbr title="' + esc(I.t('prod.pend')) + '">*</abbr>' : '') + '</dd></div>'; }).join('') + '</dl>' +
        (pend ? '<p class="nota-pend">* ' + esc(I.t('prod.pend')) + '</p>' : '') +
        '<div class="prod__acoes"><a class="btn btn--sm" href="ficha.html?p=' + p.id + '&amp;l=' + l + '" data-ficha="' + p.id + '">' + esc(I.t('prod.ficha')) + ' (' + l.toUpperCase() + ')</a><a class="btn btn--sec btn--sm" href="#amostra" data-pedir="' + p.id + '">' + esc(I.t('prod.amostra')) + '</a></div></div></article>';
    }).join('');
  }
  function selects() {
    var l = I.lang, sp = $('[data-sel-pais]'), v = sp.value, pr = $('[data-sel-prod]'), vp = pr.value;
    var ps = Object.keys(C.PAISES).sort(function (a, b) { return C.PAISES[a][l].localeCompare(C.PAISES[b][l], l); });
    sp.innerHTML = '<option value="">' + esc(I.t('am.paisEsc')) + '</option>' + ps.map(function (k) { return '<option value="' + k + '">' + esc(C.PAISES[k][l]) + '</option>'; }).join('');
    sp.value = v;
    pr.innerHTML = C.PRODUTOS.map(function (p) { return '<option value="' + p.id + '">' + p.cod + ' · ' + esc(p.nome[l]) + '</option>'; }).join('');
    if (vp) pr.value = vp;
  }
  function tudo() { I.aplicar(); idiomas(); produtos(); selects(); }

  var form = $('[data-form]');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = form.elements, err = '', bad = null;
    form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.empresa.value.trim().length < 2) { err = 'erro.empresa'; bad = el.empresa; }
    else if (el.contato.value.trim().length < 2) { err = 'erro.contato'; bad = el.contato; }
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.email.value.trim())) { err = 'erro.email'; bad = el.email; }
    else if (!el.pais.value) { err = 'erro.pais'; bad = el.pais; }
    else if (!(+el.qtd.value >= 1 && +el.qtd.value <= 20)) { err = 'erro.qtd'; bad = el.qtd; }
    else if (!el.aceite.checked) { err = 'erro.consent'; bad = el.aceite; }
    var box = $('[data-form-erro]'); box.hidden = !err; box.setAttribute('data-t', err || ''); box.textContent = err ? I.t(err) : '';
    if (bad) { bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var a = C.pedirAmostra({ empresa: el.empresa.value.trim(), contato: el.contato.value.trim(), email: el.email.value.trim().toLowerCase(), pais: el.pais.value, lang: I.lang, p: el.p.value, qtd: +el.qtd.value, uso: el.uso.value.trim() });
    var t = C.territorio(a.pais);
    var ok = $('[data-form-ok]');
    ok.innerHTML = '<p class="mono">' + a.id + '</p><h3>' + esc(I.t('am.ok')) + '</h3><p>' + esc(I.t('am.okTxt', { rep: a.rep, terr: t ? t.nome[I.lang] : '', email: a.email })) + '</p><button type="button" class="btn btn--sec" data-outro>' + esc(I.t('am.outro')) + '</button>';
    $('[data-form-corpo]').hidden = true; ok.hidden = false; ok.focus();
  });

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-l]'))) { I.mudar(b.getAttribute('data-l')); return; }
    if ((b = e.target.closest('[data-ficha]'))) { C.registrarDownload(b.getAttribute('data-ficha'), I.lang); return; }
    if ((b = e.target.closest('[data-pedir]'))) { $('[data-sel-prod]').value = b.getAttribute('data-pedir'); return; }
    if (e.target.closest('[data-outro]')) { form.reset(); $('[data-form-ok]').hidden = true; $('[data-form-corpo]').hidden = false; form.elements.empresa.focus(); }
  });
  document.addEventListener('idioma', function () { idiomas(); produtos(); selects(); var er = $('[data-form-erro]'); if (!er.hidden && er.getAttribute('data-t')) er.textContent = I.t(er.getAttribute('data-t')); });
  C.aoMudar(produtos);

  $('[data-hero-vis]').innerHTML = '<div class="hero__cartao">' + DES('borboleta') + '</div><div class="hero__cartao hero__cartao--b">' + DES('esfera') + '</div>';
  tudo();
})();

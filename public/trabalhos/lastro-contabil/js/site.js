/* LASTRO: página do escritório e acesso ao portal */
(function () {
  'use strict';
  var L = window.LASTRO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var d = L.db();

  $('[data-demo-empresas]').innerHTML = d.empresas.map(function (e) {
    return '<button type="button" class="emp" data-codigo="' + e.codigo + '"><b>' + esc(e.nome) + '</b><small>' + L.REGIMES[e.regime] + ' · código ' + e.codigo + '</small></button>';
  }).join('');
  $('[data-regimes]').innerHTML = Object.keys(L.DOCS).map(function (r) {
    return '<div class="regime"><h3>' + L.REGIMES[r] + '</h3><ul>' + L.DOCS[r].map(function (doc) { return '<li><b>' + doc.nome + '</b><small>' + doc.dica + '</small></li>'; }).join('') + '</ul></div>';
  }).join('');

  function entrar(cod) {
    var e = L.empresaPorCodigo(cod);
    var form = $('[data-acesso]');
    $('[data-erro]').hidden = !!e;
    form.elements.codigo.setAttribute('aria-invalid', e ? 'false' : 'true');
    if (!e) { form.elements.codigo.focus(); return; }
    try { sessionStorage.setItem('lastro-sessao', e.codigo); } catch (x) {}
    location.href = 'portal.html#' + encodeURIComponent(e.codigo);
  }
  $('[data-acesso]').addEventListener('submit', function (ev) { ev.preventDefault(); entrar(ev.target.elements.codigo.value); });
  $('[data-demo-empresas]').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-codigo]'); if (!b) return;
    $('[data-acesso]').elements.codigo.value = b.getAttribute('data-codigo');
    entrar(b.getAttribute('data-codigo'));
  });
})();

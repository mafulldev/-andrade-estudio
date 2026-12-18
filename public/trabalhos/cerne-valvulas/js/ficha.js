/* CERNE: ficha técnica para imprimir, no idioma escolhido */
(function () {
  'use strict';
  var C = window.CERNE, I = window.CERNE_I18N, DES = window.CERNE_DESENHO;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var pid = (location.search.match(/[?&]p=(\w+)/) || [])[1], p = C.produto(pid) || C.PRODUTOS[0];
  function render() {
    var l = I.lang, linhas = C.ficha(p.id, l), pend = linhas.some(function (x) { return x.pend; });
    document.title = I.t('ficha.titulo') + ' ' + p.cod + ' · CERNE';
    document.querySelectorAll('[data-l]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === l)); });
    document.querySelector('[data-folha]').innerHTML =
      '<header class="folha__topo"><div class="folha__marca"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="#1F2933" stroke-width="4"/><rect x="4" y="13.5" width="24" height="5" rx="2.5" fill="#E4572E"/></svg><b>CERNE</b></div>' +
      '<p class="mono">' + esc(I.t('ficha.titulo')) + ' · ' + esc(I.t('ficha.codigo')) + ' ' + p.cod + ' · ' + l.toUpperCase() + '</p></header>' +
      '<h1>' + esc(p.nome[l]) + '</h1><p class="lead">' + esc(p.uso[l]) + '</p>' +
      '<div class="folha__corpo"><div class="folha__des">' + DES(p.desenho) + '</div><table class="folha__tab"><tbody>' + linhas.map(function (x) {
        return '<tr' + (x.pend ? ' class="pend"' : '') + '><th scope="row">' + esc(x.rotulo || '·') + '</th><td>' + esc(x.valor) + (x.pend ? ' *' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (pend ? '<p class="nota-pend">* ' + esc(I.t('ficha.pend')) + '</p>' : '') +
      '<footer class="folha__pe"><p>' + esc(I.t('ficha.nota')) + '</p><p class="mono">' + esc(I.t('ficha.emitida')) + ' ' + new Date().toLocaleDateString(l === 'en' ? 'en-US' : l === 'es' ? 'es' : 'pt-BR') + ' · export@cerne.example</p></footer>';
  }
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-l]'))) { var l = b.getAttribute('data-l'); I.mudar(l); history.replaceState(null, '', '?p=' + p.id + '&l=' + l); return; }
    if (e.target.closest('[data-imprimir]')) window.print();
  });
  document.addEventListener('idioma', render);
  I.aplicar(); render();
})();

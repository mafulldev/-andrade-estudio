/* SERPENTINA: cartão de vaga e chips de certificação */
(function () {
  'use strict';
  var S = window.SERPENTINA;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function chips(certs, tem) {
    return '<ul class="chips">' + certs.map(function (c) { var f = tem && tem.indexOf(c) < 0; return '<li class="chip' + (f ? ' chip--falta' : '') + '">' + esc(S.CERTS[c]) + (f ? ' <span class="sr">(falta)</span>' : '') + '</li>'; }).join('') + '</ul>';
  }
  function faixa(v) { return S.brl(v.min) + (v.max > v.min ? ' a ' + S.brl(v.max) : ''); }
  function vaga(v, opts) {
    opts = opts || {};
    var dias = S.diasRestantes(v);
    return '<article class="vaga' + (v.destaque ? ' vaga--destaque' : '') + '" data-vaga="' + v.id + '">' +
      '<div class="vaga__topo">' + (v.destaque ? '<span class="patrocinio">Destaque pago</span>' : '') + '<span class="vaga__dias' + (dias <= 5 ? ' vaga__dias--fim' : '') + '">' + (dias ? 'expira em ' + dias + (dias === 1 ? ' dia' : ' dias') : 'expira hoje') + '</span></div>' +
      '<h3>' + esc(v.titulo) + '</h3><p class="vaga__emp">' + esc(v.empresa) + ' · ' + esc(v.bairro) + ', Campinas</p>' +
      '<p class="vaga__sal"><b>' + faixa(v) + '</b> · ' + esc(v.turno) + '</p>' + chips(v.certs, opts.tem) + (opts.acao || '') + '</article>';
  }
  window.SERPENTINA_UI = { esc: esc, chips: chips, vaga: vaga, faixa: faixa };
})();

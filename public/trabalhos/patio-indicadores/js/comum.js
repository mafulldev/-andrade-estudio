/* PÁTIO: barras de tempo parado, usadas no site e no painel */
(function () {
  'use strict';
  var P = window.PATIO;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function barras(pn, opts) {
    opts = opts || {};
    var max = Math.max.apply(null, pn.linhas.map(function (l) { return l.diag + l.peca + l.mo + l.exec; }));
    return '<div class="barras">' + pn.linhas.map(function (l) {
      var t = l.diag + l.peca + l.mo + l.exec, w = function (v) { return (v / max * 100).toFixed(1) + '%'; };
      return '<div class="br' + (l.base ? '' : ' br--fora') + (l.alerta ? ' br--alerta' : '') + '"><p class="br__nome"><b>' + esc(l.u.nome) + '</b><span>' + l.n + ' OS' + (l.base ? '' : ' · fora da comparação') + '</span></p>' +
        '<div class="br__trilho" role="img" aria-label="' + esc(l.u.nome) + ': diagnóstico ' + P.h1(l.diag) + ' h, espera por peça ' + P.h1(l.peca) + ' h, espera por mão de obra ' + P.h1(l.mo) + ' h, execução ' + P.h1(l.exec) + ' h">' +
        '<span class="s-diag" style="width:' + w(l.diag) + '"></span><span class="s-peca" style="width:' + w(l.peca) + '"></span><span class="s-mo" style="width:' + w(l.mo) + '"></span><span class="s-exec" style="width:' + w(l.exec) + '"></span></div>' +
        '<p class="br__tot">' + P.h1(t) + ' h' + (l.alerta ? ' <em>+' + Math.round(l.desvio * 100) + '%</em>' : '') + '</p></div>';
    }).join('') + '</div>' + (opts.legenda === false ? '' : '<ul class="legenda"><li><i class="s-diag"></i>Diagnóstico</li><li><i class="s-peca"></i>Espera por peça</li><li><i class="s-mo"></i>Espera por mão de obra</li><li><i class="s-exec"></i>Execução</li></ul>');
  }
  window.PATIO_UI = { barras: barras, esc: esc };
})();

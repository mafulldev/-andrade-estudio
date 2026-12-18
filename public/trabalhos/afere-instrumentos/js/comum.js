/* AFERE: cartão de resultado da busca */
(function () {
  'use strict';
  var A = window.AFERE;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function resultado(x, opts) {
    opts = opts || {};
    var barr = x.motivo === 'ocupada' ? 'Ocupada nessas datas' : x.motivo === 'calibracao' ? 'Certificado vence em ' + A.dataCurta(x.u.calib) + ', antes da devolução' : '';
    return '<article class="res' + (x.motivo ? ' res--barrada' : '') + '"><div class="res__topo"><b>' + esc(x.loc.nome) + '</b><span>' + esc(x.loc.bairro) + ', ' + esc(A.REGIOES[x.loc.regiao]) + (x.vizinha ? ' · região vizinha' : '') + '</span></div>' +
      '<p class="res__cert"><span class="selo' + (x.motivo === 'calibracao' ? ' selo--vence' : '') + '">' + esc(x.u.cert) + '</span> válido até ' + A.dataLonga(x.u.calib) + ' · série ' + esc(x.u.serie) + '</p>' +
      (x.motivo ? '<p class="res__barra">' + barr + '</p>' : '<p class="res__preco"><b>' + A.brl(x.total) + '</b> por ' + x.dias + (x.dias === 1 ? ' dia' : ' dias') + ' <small>(' + A.brl(x.u.preco) + ' por dia)</small></p>' + (opts.acao ? opts.acao(x) : '')) + '</article>';
  }
  window.AFERE_UI = { esc: esc, resultado: resultado };
})();

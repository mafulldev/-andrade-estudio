/* ISOTERMA: cartão do pedido, usado no site e no painel */
(function () {
  'use strict';
  var I = window.ISOTERMA;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var FAIXA = { alta: 'Intenção alta', revisar: 'Revisar', baixa: 'Intenção baixa' };
  function cartao(p, opts) {
    opts = opts || {};
    var n = I.nota(p), dup = opts.dup;
    return '<div class="pedido">' +
      '<div class="pedido__topo"><span class="mono">' + p.id + '</span><span class="faixa faixa--' + n.faixa + '">' + FAIXA[n.faixa] + ' · ' + n.pts + ' pts</span></div>' +
      '<p class="pedido__tit">' + esc(I.TIPOS[p.tipo]) + ' · ' + p.area + ' m²</p>' +
      '<p class="pedido__sub">' + esc(p.empresa || p.nome) + ' · ' + esc(p.cidade) + ' · ' + esc(I.SITUACOES[p.situacao]) + '</p>' +
      '<ul class="pedido__checks">' +
        '<li class="' + (p.verif.email ? 'ok' : 'nao') + '">' + (p.verif.email ? 'E-mail confirmado com código' : 'E-mail ainda não confirmado') + '</li>' +
        '<li class="ok">Autorização ' + esc(p.autorizacao.versao) + ' registrada em ' + I.horaBr(p.autorizacao.ts) + '</li>' +
        '<li class="' + (dup ? 'nao' : 'ok') + '">' + (dup ? 'Mesmo contato de ' + dup : 'Sem pedido repetido em 90 dias') + '</li>' +
        '<li class="' + (p.prazo === 'pesq' ? 'nao' : 'ok') + '">Prazo: ' + esc(I.PRAZOS[p.prazo].toLowerCase()) + '</li>' +
      '</ul></div>';
  }
  window.ISOTERMA_UI = { cartao: cartao, esc: esc, FAIXA: FAIXA };
})();

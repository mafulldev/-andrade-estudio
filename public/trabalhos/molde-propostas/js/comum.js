/* MOLDE: a folha da proposta, usada no site e no painel */
(function () {
  'use strict';
  var M = window.MOLDE;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }
  function folha(p, lic, opts) {
    opts = opts || {};
    var m = M.modelo(p.modelo), inc = p.itens.filter(function (x) { return x.incluido; });
    return '<article class="folha" aria-label="Proposta ' + esc(p.id || 'em montagem') + '">' +
      '<header class="folha__topo"><div><p class="folha__marca">' + esc(lic.titular) + '</p><p class="folha__sub">' + esc(M.OFICIOS[m.oficio]) + ' · ' + esc(lic.cidade) + '</p></div><div class="folha__num"><b>' + esc(p.id || 'Rascunho') + '</b><span>' + M.dataBr(p.criada || Date.now()) + '</span></div></header>' +
      '<p class="folha__titulo">' + esc(m.nome) + '</p>' +
      '<p class="folha__cli"><span>Para</span> <b>' + esc(p.cliente || 'Nome do cliente') + '</b>' + (p.bairro ? ' · ' + esc(p.bairro) : '') + '</p>' +
      '<table class="folha__itens"><thead><tr><th>Item</th><th>Qtd.</th><th>Valor</th></tr></thead><tbody>' +
      inc.slice(0, opts.max || 99).map(function (x) { return '<tr><td>' + esc(x.desc) + '</td><td class="n">' + num(x.qtd) + ' ' + esc(x.un) + '</td><td class="n">' + M.brl(x.qtd * x.preco) + '</td></tr>'; }).join('') +
      (opts.max && inc.length > opts.max ? '<tr><td colspan="3" class="folha__mais">mais ' + (inc.length - opts.max) + ' itens</td></tr>' : '') +
      '</tbody><tfoot><tr><td colspan="2">Total</td><td class="n">' + M.brl(M.valor(p)) + '</td></tr></tfoot></table>' +
      (opts.semCond ? '' : '<dl class="folha__cond"><div><dt>Prazo</dt><dd>' + esc(p.cond.prazo) + '</dd></div><div><dt>Garantia</dt><dd>' + esc(p.cond.garantia) + '</dd></div><div><dt>Pagamento</dt><dd>' + esc(p.cond.pagamento) + '</dd></div></dl>') +
      '<footer class="folha__marca-dagua">Modelo MOLDE rev. ' + esc(p.rev) + ' · licenciado para ' + esc(lic.titular) + ' · ' + esc(lic.id) + '</footer></article>';
  }
  window.MOLDE_UI = { folha: folha, esc: esc };
})();

/* TRAMA: peças de tela usadas no site e no radar */
(function () {
  'use strict';
  var T = window.TRAMA;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* trecho do edital com o que foi extraído marcado */
  function marcar(txt, achados) {
    var a = (achados || []).slice().sort(function (x, y) { return x[0] - y[0]; }), out = '', i = 0;
    a.forEach(function (r) { if (r[0] < i) return; out += esc(txt.slice(i, r[0])) + '<mark>' + esc(txt.slice(r[0], r[1])) + '</mark>'; i = r[1]; });
    return out + esc(txt.slice(i));
  }
  function prazoSessao(ts) { var n = T.dias(ts); return n <= 0 ? 'sessão hoje' : n === 1 ? 'sessão amanhã' : 'sessão em ' + n + ' dias'; }
  function cartao(l, comAcoes) {
    var a = T.aderencia(l), x = l.ext;
    return '<div class="lote lote--' + a.nivel + '"><div class="lote__topo"><span class="selo selo--' + a.nivel + '">' + ({ aderente: 'Serve', parcial: 'Quase', fora: 'Não serve' })[a.nivel] + '</span><span class="mono">' + esc(l.edital) + ' · ' + l.uf + '</span></div>' +
      '<h3>' + esc(l.item) + ' · ' + l.pecas.toLocaleString('pt-BR') + ' peças</h3><p class="lote__org">' + esc(l.orgao) + '</p>' +
      '<dl class="lote__dados"><div><dt>Tecido</dt><dd>' + (x.tecido ? T.TECIDOS[x.tecido].nome : '–') + '</dd></div><div><dt>Gramatura</dt><dd>' + (x.gram ? x.gram + ' g/m²' : 'não informada') + '</dd></div><div><dt>Entrega</dt><dd>' + l.prazo + ' dias</dd></div><div><dt>Valor estimado</dt><dd>' + T.brl(l.valor) + '</dd></div></dl>' +
      '<p class="lote__trecho">' + marcar(l.trecho, x.achados) + '</p>' +
      (a.motivos.length ? '<p class="lote__motivo">' + esc(a.motivos.join(' · ')) + '</p>' : '') +
      '<p class="lote__sessao">' + prazoSessao(l.sessao) + ' · ' + T.dataBr(l.sessao) + '</p>' +
      (comAcoes ? '<div class="lote__acoes"><span>Este alerta serviu?</span><button type="button" data-aval="' + l.id + '|sim" aria-pressed="' + (l.aval === 'sim') + '">Serviu</button><button type="button" data-aval="' + l.id + '|nao" aria-pressed="' + (l.aval === 'nao') + '">Não serviu</button></div>' : '') + '</div>';
  }
  window.TRAMA_UI = { esc: esc, marcar: marcar, cartao: cartao, prazoSessao: prazoSessao };
})();

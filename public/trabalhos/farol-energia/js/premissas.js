/* FAROL: folha de premissas da última simulação, pronta para imprimir ou salvar em PDF */
(function () {
  'use strict';
  var F = window.FAROL, d = F.db(), e = d.ultima;
  document.querySelector('[data-imprimir]').addEventListener('click', function () { window.print(); });
  if (!e) return;
  var t = d.tarifa, r = F.calcular(e, t), cs = F.cenarios(e, t), q = F.qualificar(e, r);
  function faixa(a, b, f) { return f(a) === f(b) ? f(a) : f(a) + ' a ' + f(b); }
  function pct(n) { return Math.round(n * 100) + '%'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var hoje = new Date();
  document.querySelector('[data-folha]').innerHTML =
    '<header class="folha__topo"><div><p class="folha__marca">FAROL Energia Solar</p><h1>Premissas da simulação</h1></div><p class="mono">Emitida em ' + hoje.toLocaleDateString('pt-BR') + '<br>Tarifa de referência: ' + F.dataBr(t.ref) + '</p></header>' +
    '<section><h2>Dados informados</h2><dl class="folha__dl">' +
      '<div><dt>' + (e.modo === 'conta' ? 'Valor médio da conta' : 'Consumo médio') + '</dt><dd>' + (e.modo === 'conta' ? 'R$ ' + F.num(e.conta) : F.num(e.consumo) + ' kWh/mês') + '</dd></div>' +
      '<div><dt>Área livre do telhado</dt><dd>' + F.num(e.area) + ' m²</dd></div><div><dt>Telhado</dt><dd>' + F.TELHADOS[e.telhado].nome + '</dd></div><div><dt>Cidade</dt><dd>' + esc(e.cidade) + '</dd></div></dl></section>' +
    '<section><h2>Resultado estimado</h2><dl class="folha__dl">' +
      '<div><dt>Potência</dt><dd>' + F.dec(r.kwp) + ' kWp (' + r.paineis + ' painéis)</dd></div><div><dt>Geração</dt><dd>' + faixa(r.gerMin, r.gerMax, F.num) + ' kWh/mês</dd></div>' +
      '<div><dt>Consumo coberto</dt><dd>' + faixa(r.cobreMin, r.cobreMax, pct) + '</dd></div><div><dt>Economia</dt><dd>' + faixa(r.ecoMin, r.ecoMax, F.brl) + ' por mês</dd></div>' +
      '<div><dt>Investimento</dt><dd>' + faixa(r.invMin, r.invMax, F.brl) + '</dd></div><div><dt>Retorno</dt><dd>' + faixa(r.pbMin, r.pbMax, F.dec) + ' anos</dd></div></dl>' +
      (q.elegivel ? '' : '<p class="folha__nota"><b>Observações:</b> ' + q.motivos.map(esc).join(' ') + '</p>') + '</section>' +
    '<section><h2>Cenários</h2><table><thead><tr><th>Cobertura</th><th>Potência</th><th>Economia/mês</th><th>Investimento</th><th>Retorno</th></tr></thead><tbody>' +
      cs.map(function (c) { var x = c.r; return '<tr><td>' + pct(c.cobertura) + '</td><td>' + F.dec(x.kwp) + ' kWp</td><td>' + faixa(x.ecoMin, x.ecoMax, F.brl) + '</td><td>' + faixa(x.invMin, x.invMax, F.brl) + '</td><td>' + faixa(x.pbMin, x.pbMax, F.dec) + ' anos</td></tr>'; }).join('') + '</tbody></table></section>' +
    '<section><h2>Memória de cálculo</h2><ol class="folha__mem">' + r.memoria.map(function (m) { return '<li><b>' + m[0] + '.</b> ' + esc(m[1]) + '</li>'; }).join('') + '</ol></section>' +
    '<section><h2>Premissas</h2><ul class="folha__lista">' +
      '<li>Tarifa de R$ ' + t.valor.toFixed(2).replace('.', ',') + '/kWh com impostos, referência de ' + F.dataBr(t.ref) + '.</li>' +
      '<li>' + String(F.P.hsp).replace('.', ',') + ' horas de sol pleno por dia (média anual da região de Campinas).</li>' +
      '<li>Desempenho do sistema de ' + pct(F.P.prMin) + ' a ' + pct(F.P.prMax) + '; perda de ' + String(F.P.degradacao * 100).replace('.', ',') + '% de geração por ano não incluída no retorno.</li>' +
      '<li>Painéis de ' + F.P.painelWp + ' Wp com ' + String(F.P.painelM2).replace('.', ',') + ' m²; ' + pct(F.P.aproveitamento) + ' da área informada é considerada útil.</li>' +
      '<li>' + F.P.minimoKwh + ' kWh/mês de custo mínimo (trifásico) seguem na conta; de ' + pct(F.P.fioBMin) + ' a ' + pct(F.P.fioBMax) + ' da energia compensada paga uso da rede.</li>' +
      '<li>Investimento de R$ ' + F.num(F.P.custoKwpMin) + ' a ' + F.num(F.P.custoKwpMax) + ' por kWp' + (F.TELHADOS[e.telhado].extra ? ', mais ' + pct(F.TELHADOS[e.telhado].extra) + ' de estrutura para ' + F.TELHADOS[e.telhado].nome.toLowerCase() : '') + '.</li></ul></section>' +
    '<p class="folha__aviso">Esta folha é uma estimativa e não garante economia. O valor final depende de sombra, inclinação, estrutura e do histórico real de consumo, conferidos na visita técnica. Empresa fictícia: demonstração criada pela ANDRADE, Estúdio digital.</p>';
})();

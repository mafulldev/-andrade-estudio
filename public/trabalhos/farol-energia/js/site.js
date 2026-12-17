/* FAROL: calculadora pública, cenários, memória de cálculo e pedido de visita */
(function () {
  'use strict';
  var F = window.FAROL;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var form = $('[data-calc]'), atual = null;

  form.elements.telhado.innerHTML = Object.keys(F.TELHADOS).map(function (k) { return '<option value="' + k + '">' + F.TELHADOS[k].nome + '</option>'; }).join('');
  form.elements.cidade.innerHTML = F.CIDADES.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '<option value="Outra">Outra cidade</option>';

  function tarifaInfo() {
    var t = F.db().tarifa;
    $('[data-tarifa-info]').textContent = 'Tarifa usada: R$ ' + t.valor.toFixed(2).replace('.', ',') + '/kWh com impostos, referência de ' + F.dataBr(t.ref) + '.';
    $('[data-premissas-lista]').innerHTML = [
      ['Tarifa', 'R$ ' + t.valor.toFixed(2).replace('.', ',') + '/kWh, referência de ' + F.dataBr(t.ref)],
      ['Sol na região', F.P.hsp.toString().replace('.', ',') + ' horas de sol pleno por dia, média anual'],
      ['Desempenho do sistema', 'de ' + Math.round(F.P.prMin * 100) + '% a ' + Math.round(F.P.prMax * 100) + '% (calor, cabos, inversor, sujeira)'],
      ['Painel', F.P.painelWp + ' Wp, ' + F.P.painelM2.toString().replace('.', ',') + ' m² cada; ' + Math.round(F.P.aproveitamento * 100) + '% do telhado é útil'],
      ['Custo mínimo da conta', F.P.minimoKwh + ' kWh/mês (ligação trifásica) continuam sendo pagos'],
      ['Uso da rede', 'de ' + Math.round(F.P.fioBMin * 100) + '% a ' + Math.round(F.P.fioBMax * 100) + '% da energia compensada ainda paga a distribuidora'],
      ['Investimento', 'R$ ' + F.num(F.P.custoKwpMin) + ' a ' + F.num(F.P.custoKwpMax) + ' por kWp instalado, mais estrutura conforme o telhado']
    ].map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('');
  }

  function entrada() {
    var el = form.elements, modo = el.modo.value;
    return { modo: modo, consumo: +el.consumo.value, conta: +el.conta.value, area: +el.area.value, telhado: el.telhado.value, cidade: el.cidade.value, cobertura: 1 };
  }
  function validar(e) {
    var campo = e.modo === 'conta' ? 'conta' : 'consumo', v = e[campo];
    form.elements.consumo.removeAttribute('aria-invalid'); form.elements.conta.removeAttribute('aria-invalid'); form.elements.area.removeAttribute('aria-invalid');
    if (!(v >= 100)) { form.elements[campo].setAttribute('aria-invalid', 'true'); return campo === 'conta' ? 'Informe o valor médio da conta (a partir de R$ 100).' : 'Informe o consumo médio (a partir de 100 kWh).'; }
    if (!(e.area >= 20)) { form.elements.area.setAttribute('aria-invalid', 'true'); return 'Informe a área do telhado em m² (a partir de 20).'; }
    return '';
  }
  function faixa(a, b, f) { return f(a) === f(b) ? f(a) : f(a) + ' a ' + f(b); }
  function pct(n) { return Math.round(n * 100) + '%'; }
  function anos(n) { return F.dec(n) + ' anos'; }

  function desenhaTelhado(r) {
    /* telhado em planta: cada quadradinho é um painel; cinza é o que sobra */
    var tot = Math.max(r.cabePaineis, 1), cols = Math.min(24, Math.ceil(Math.sqrt(tot * 2.2))), rows = Math.ceil(tot / cols);
    var w = 12, h = 7, s = '<svg viewBox="0 0 ' + (cols * (w + 2) + 8) + ' ' + (rows * (h + 2) + 8) + '" role="img" aria-label="' + r.paineis + ' de ' + r.cabePaineis + ' painéis que cabem no telhado">';
    s += '<rect x="0" y="0" width="' + (cols * (w + 2) + 8) + '" height="' + (rows * (h + 2) + 8) + '" rx="4" fill="#DDE3EA"/>';
    for (var i = 0; i < tot; i++) s += '<rect x="' + (4 + (i % cols) * (w + 2)) + '" y="' + (4 + Math.floor(i / cols) * (h + 2)) + '" width="' + w + '" height="' + h + '" rx="1" fill="' + (i < r.paineis ? '#12263A' : '#F4F6F8') + '"/>';
    return s + '</svg>';
  }

  function mostrar(e) {
    var t = F.db().tarifa, r = F.calcular(e, t), cs = F.cenarios(e, t);
    atual = { e: e, r: r };
    F.salvarSimulacao(e);
    $('[data-res-vazio]').hidden = true; $('[data-res-conteudo]').hidden = false;
    $('[data-r-kwp]').textContent = F.dec(r.kwp);
    $('[data-r-painel]').innerHTML = desenhaTelhado(r);
    $('[data-r-paineis]').textContent = r.paineis + (r.limitadoArea ? ' (o ideal seria ' + r.paineisIdeal + ')' : '');
    $('[data-r-area]').textContent = F.num(r.areaUsada) + ' de ' + F.num(e.area) + ' m²';
    $('[data-r-ger]').textContent = faixa(r.gerMin, r.gerMax, F.num) + ' kWh';
    $('[data-r-cobre]').textContent = faixa(r.cobreMin, r.cobreMax, pct);
    var alerta = $('[data-r-alerta]');
    alerta.hidden = !r.limitadoArea && e.telhado !== 'fibro';
    alerta.textContent = (r.limitadoArea ? 'O telhado limita o sistema: cabem ' + r.cabePaineis + ' painéis e cobrem só ' + faixa(r.cobreMin, r.cobreMax, pct) + ' do consumo. ' : '') + (e.telhado === 'fibro' ? F.TELHADOS.fibro.nota : '');
    $('[data-r-eco]').textContent = faixa(r.ecoMin, r.ecoMax, F.brl);
    $('[data-r-inv]').textContent = faixa(r.invMin, r.invMax, F.brl);
    $('[data-r-pb]').textContent = faixa(r.pbMin, r.pbMax, F.dec) + ' anos';
    $('[data-r-cen]').innerHTML = '<caption>Dois cenários de cobertura</caption><thead><tr><th scope="col">Cenário</th><th scope="col">Potência</th><th scope="col">Economia/mês</th><th scope="col">Investimento</th><th scope="col">Retorno</th></tr></thead><tbody>' +
      cs.map(function (c) { var x = c.r; return '<tr><th scope="row">Cobrir ' + pct(c.cobertura) + '</th><td>' + F.dec(x.kwp) + ' kWp</td><td>' + faixa(x.ecoMin, x.ecoMax, F.brl) + '</td><td>' + faixa(x.invMin, x.invMax, F.brl) + '</td><td>' + faixa(x.pbMin, x.pbMax, F.dec) + ' anos</td></tr>'; }).join('') + '</tbody>';
    $('[data-r-mem]').innerHTML = r.memoria.map(function (m) { return '<li><b>' + m[0] + '.</b> ' + esc(m[1]) + '</li>'; }).join('');
    $('[data-lead]').hidden = false; $('[data-lead-feito]').hidden = true;
  }

  function alternaModo() {
    var conta = form.elements.modo.value === 'conta';
    $('[data-campo-conta]').hidden = !conta; $('[data-campo-consumo]').hidden = conta;
  }
  form.addEventListener('change', function (e) { if (e.target.name === 'modo') alternaModo(); });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var e = entrada(), erro = validar(e), el = $('[data-calc-erro]');
    el.hidden = !erro; el.textContent = erro;
    if (erro) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    mostrar(e);
    if (innerWidth < 1000) $('[data-res]').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* WhatsApp com máscara */
  var lead = $('[data-lead]');
  lead.elements.whats.addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 11);
    e.target.value = d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d;
  });
  lead.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var el = lead.elements, erro = '';
    ['nome', 'empresa', 'email', 'whats'].forEach(function (n) { el[n].removeAttribute('aria-invalid'); });
    if (el.nome.value.trim().length < 2) { erro = 'Escreva o seu nome.'; el.nome.setAttribute('aria-invalid', 'true'); }
    else if (el.empresa.value.trim().length < 2) { erro = 'Escreva o nome da empresa.'; el.empresa.setAttribute('aria-invalid', 'true'); }
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.email.value.trim())) { erro = 'Confira o e-mail.'; el.email.setAttribute('aria-invalid', 'true'); }
    else if (el.whats.value.replace(/\D/g, '').length < 10) { erro = 'Confira o WhatsApp com DDD.'; el.whats.setAttribute('aria-invalid', 'true'); }
    else if (!el.aceite.checked) erro = 'Marque o aceite para enviarmos a resposta.';
    var box = $('[data-lead-erro]'); box.hidden = !erro; box.textContent = erro;
    if (erro) { (lead.querySelector('[aria-invalid="true"]') || el.aceite).focus(); return; }
    var l = F.criarLead({ nome: el.nome.value.trim(), empresa: el.empresa.value.trim(), email: el.email.value.trim(), whats: 'final ' + el.whats.value.replace(/\D/g, '').slice(-4) }, atual.e);
    lead.reset(); lead.hidden = true;
    var f = $('[data-lead-feito]');
    f.hidden = false;
    f.innerHTML = l.elegivel
      ? '<p class="mono">' + l.id + '</p><h3>Recebido. A equipe liga para marcar a visita.</h3><p>O seu galpão está na faixa que a FAROL atende. A visita técnica é grátis e leva cerca de 1 hora.</p>'
      : '<p class="mono">' + l.id + '</p><h3>Recebido, com uma ressalva.</h3><ul>' + l.motivos.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul><p>Mesmo assim a equipe responde com a melhor saída: outro arranjo, um parceiro local ou o que vale a pena fazer antes.</p>';
    f.focus();
  });

  alternaModo(); tarifaInfo();
  F.aoMudar(tarifaInfo);
})();

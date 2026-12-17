/* DOBRA Embalagens: cálculo do lote ao vivo (site do cliente) */
(function () {
  'use strict';
  var D = window.DOBRA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  D.db();

  var form = $('[data-calc]');
  var spec = { tipo: 'cartucho', c: 60, l: 40, a: 140, peso: 0.2, material: 'duplex', impressao: '4cores', acabamentos: [], temFaca: false };
  var lote = 2000;
  var ultimo = null;

  var ICONES = {
    cartucho: '<path d="M10 6h12v22H10z M10 6l3-3h6l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    correio: '<path d="M4 11l12-5 12 5v13l-12 5-12-5z M4 11l12 5 12-5 M16 16v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    maleta: '<path d="M5 12h22v15H5z M12 12V7h8v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    tampa: '<path d="M4 10h24v5H4z M6 15h20v12H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
  };
  $('[data-tipos]').innerHTML = D.TIPOS.map(function (t) {
    return '<label class="tipo"><input type="radio" name="tipo" value="' + t.id + '"' + (t.id === spec.tipo ? ' checked' : '') + '><span><svg viewBox="0 0 32 32" aria-hidden="true">' + ICONES[t.id] + '</svg><b>' + t.nome + '</b><small>' + t.desc + '</small></span></label>';
  }).join('');
  $('[data-impressoes]').innerHTML = D.IMPRESSOES.map(function (i) {
    return '<label class="chip"><input type="radio" name="impressao" value="' + i.id + '"' + (i.id === spec.impressao ? ' checked' : '') + '><span>' + i.nome + '</span></label>';
  }).join('');

  function montarMateriais() {
    var t = D.byId(D.TIPOS, spec.tipo), tab = D.db().tabela;
    if (t.materiais.indexOf(spec.material) < 0) spec.material = t.materiais[0];
    $('[data-materiais]').innerHTML = t.materiais.map(function (m) {
      return '<label class="chip"><input type="radio" name="material" value="' + m + '"' + (m === spec.material ? ' checked' : '') + '><span>' + tab.materiais[m].nome + '</span></label>';
    }).join('');
    var ok = D.ACABAMENTOS.filter(function (a) { return a.so.indexOf(spec.tipo) >= 0; });
    spec.acabamentos = spec.acabamentos.filter(function (id) { return ok.some(function (a) { return a.id === id; }); });
    $('[data-acabamentos]').innerHTML = ok.map(function (a) {
      return '<label class="check"><input type="checkbox" name="acab" value="' + a.id + '"' + (spec.acabamentos.indexOf(a.id) >= 0 ? ' checked' : '') + '><span>' + a.nome + '</span></label>';
    }).join('');
  }

  function desenhar(svg, s) {
    var d = D.desenho(s), m = 16;
    svg.setAttribute('viewBox', (-m) + ' ' + (-m) + ' ' + (d.w + 2 * m) + ' ' + (d.h + 2 * m));
    svg.style.setProperty('--esc', Math.max(d.w, d.h) / 300);
    svg.innerHTML = d.svg;
  }

  function render() {
    desenhar($('[data-planta]'), spec);
    var plan = D.planificar(spec);
    $('[data-pl-tam]').textContent = plan.pecas.map(function (p) { return Math.round(p.w) + ' × ' + Math.round(p.h) + ' mm'; }).join(' + ') + ' aberta';
    var v = D.validar(spec), msgs = [];
    $$('.campo input', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
    v.erros.forEach(function (e) { var i = form.elements[e.campo]; if (i && i.setAttribute) i.setAttribute('aria-invalid', 'true'); msgs.push('<p class="msg msg--erro">' + e.txt + '</p>'); });
    var linhas = '', sel = null;
    if (!v.erros.length) {
      D.LOTES.forEach(function (q) {
        var r = D.calcular(spec, q);
        if (r.erro) { if (!sel) msgs.push('<p class="msg msg--erro">' + r.erro + '</p>'); sel = sel || r; return; }
        if (q === lote) sel = r;
        linhas += '<tr class="' + (q === lote ? 'sel' : '') + '"><td><button type="button" data-lote="' + q + '" aria-pressed="' + (q === lote) + '">' + q.toLocaleString('pt-BR') + '</button></td><td><b>' + D.brl(r.unit, 2) + '</b></td><td>' + D.brl(r.total) + '</td><td>' + r.prazo + ' dias úteis</td></tr>';
      });
      v.avisos.forEach(function (a) { msgs.push('<p class="msg">' + a + '</p>'); });
    }
    $('[data-msgs]').innerHTML = msgs.join('');
    $('[data-lotes] tbody').innerHTML = linhas || '<tr><td colspan="4" class="vazio">Corrija a medida para ver os preços.</td></tr>';
    ultimo = sel && !sel.erro ? sel : null;
    $('[data-pl-pf]').textContent = ultimo ? ultimo.porFolha.map(function (n) { return n + ' por folha'; }).join(' + ') : (sel && sel.grande ? 'não cabe na folha' : '');
    $('[data-itens]').innerHTML = ultimo ? ultimo.itens.map(function (i) { return '<li><span>' + i[0] + '</span><b>' + D.brl(i[1], 2) + '</b></li>'; }).join('') +
      '<li><span>Margem da gráfica (' + ultimo.margem + '%)</span><b>' + D.brl(ultimo.total - ultimo.custo, 2) + '</b></li><li class="total"><span>Total do lote de ' + lote.toLocaleString('pt-BR') + '</span><b>' + D.brl(ultimo.total) + '</b></li>' : '';
    $('[data-conta]').hidden = !ultimo;
    var pedir = $('[data-pedir]');
    pedir.disabled = !!v.erros.length;
    pedir.textContent = ultimo ? 'Pedir proposta: ' + lote.toLocaleString('pt-BR') + ' caixas por ' + D.brl(ultimo.total) : (sel && sel.grande ? 'Pedir avaliação do vendedor técnico' : 'Corrija a medida para continuar');
  }

  form.addEventListener('input', function (e) {
    var t = e.target;
    if (['c', 'l', 'a', 'peso'].indexOf(t.name) >= 0) { t.value = t.value.replace(t.name === 'peso' ? /[^\d,\.]/g : /\D/g, '').slice(0, 5); spec[t.name] = D.num(t.value); render(); }
  });
  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'tipo') { spec.tipo = t.value; montarMateriais(); }
    if (t.name === 'material') spec.material = t.value;
    if (t.name === 'impressao') spec.impressao = t.value;
    if (t.name === 'acab') spec.acabamentos = $$('input[name="acab"]:checked', form).map(function (i) { return i.value; });
    if (t.name === 'temFaca') spec.temFaca = t.checked;
    render();
  });
  $('[data-lotes]').addEventListener('click', function (e) { var b = e.target.closest('[data-lote]'); if (b) { lote = +b.getAttribute('data-lote'); render(); } });

  /* pedido de proposta */
  var contato = $('[data-contato]');
  $('[data-pedir]').addEventListener('click', function () { contato.hidden = false; contato.elements.empresa.focus(); });
  contato.addEventListener('input', function (e) {
    if (e.target.name === 'whats') {
      var d = e.target.value.replace(/\D/g, '').slice(0, 11);
      e.target.value = d.length <= 2 ? (d.length ? '(' + d : '') : d.length <= 7 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    }
  });
  contato.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = contato.elements;
    var ok = f.empresa.value.trim().length > 1 && f.nome.value.trim().length > 1 && f.whats.value.replace(/\D/g, '').length >= 10 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim());
    $('[data-erro-contato]').hidden = ok;
    if (!ok) return;
    var c = D.criarCotacao(JSON.parse(JSON.stringify(spec)), lote, { empresa: f.empresa.value.trim(), nome: f.nome.value.trim(), whats: f.whats.value, email: f.email.value.trim(), obs: f.obs.value.trim() });
    contato.hidden = true; $('[data-pedir]').hidden = true;
    var feito = $('[data-feito]'); feito.hidden = false;
    $('[data-feito-cod]').textContent = 'Cotação ' + c.id;
    $('[data-feito-txt]').textContent = c.revisao
      ? 'Essa medida precisa de avaliação. O vendedor técnico responde em até 1 dia útil com a solução e o preço.'
      : 'O vendedor técnico confere medida, material e arte, e manda a proposta em até 1 dia útil. Valor calculado: ' + D.brl(c.calculo.total) + '.';
    $('[data-feito-link]').href = 'painel.html#' + c.id;
    feito.focus();
  });
  $('[data-outra]').addEventListener('click', function () { $('[data-feito]').hidden = true; $('[data-pedir]').hidden = false; contato.reset(); document.getElementById('orcamento').scrollIntoView(); });

  /* vitrine do topo: um cartucho fixo, calculado com a tabela atual */
  function vitrine() {
    var s = { tipo: 'cartucho', c: 60, l: 40, a: 140, peso: 0.2, material: 'duplex', impressao: '4cores', acabamentos: [] };
    desenhar($('[data-vitrine]'), s);
    var r = D.calcular(s, 2000);
    if (!r.erro) { $('[data-vitrine-preco]').textContent = D.brl(r.unit, 2) + ' por caixa'; $('[data-vitrine-pf]').textContent = r.porFolha[0] + ' por folha'; }
  }
  D.aoMudar(function () { vitrine(); render(); });

  montarMateriais();
  vitrine();
  render();
})();

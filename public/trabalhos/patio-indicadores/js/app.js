/* PÁTIO: painel da rede */
(function () {
  'use strict';
  var P = window.PATIO, U = window.PATIO_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  var view = 'rede', mes = 5, previa = null;

  function toast(t) { var el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 3200); }

  function numeros() {
    var pn = P.painel(), r = P.recuperadas(), al = pn.linhas.filter(function (l) { return l.alerta; });
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Horas improdutivas recuperadas</p><b>' + P.int(r.horas) + ' h</b><small>nos 3 meses desde a adoção</small></div>' +
      '<div class="numero"><p>Mediana da rede no mês</p><b>' + P.h1(pn.rede.parado) + ' h</b><small>parado por OS, unidades comparáveis</small></div>' +
      '<div class="numero"><p>Unidades comparáveis</p><b>' + pn.comparaveis + ' de ' + pn.linhas.length + '</b><small>com ' + P.BASE_MIN + ' OS ou mais no mês</small></div>' +
      '<div class="numero' + (al.length ? ' numero--alerta' : '') + '"><p>Acima da rede</p><b>' + (al.length ? esc(al[0].u.nome) : 'nenhuma') + '</b><small>' + (al.length ? '+' + Math.round(al[0].desvio * 100) + '%, espera por ' + (al[0].causa === 'peca' ? 'peça' : 'mão de obra') : 'todas dentro de 15%') + '</small></div>';
  }

  function rede() {
    var sel = $('[data-mes]');
    if (!sel.options.length) sel.innerHTML = [0, 1, 2, 3, 4, 5].map(function (m) { return '<option value="' + m + '">' + P.mesNome(P.inicioMes(5 - m)) + (m < P.ADOCAO ? ' (antes do PÁTIO)' : '') + '</option>'; }).join('');
    sel.value = mes;
    var pn = P.painel(mes);
    $('[data-barras]').innerHTML = U.barras(pn);
    $('[data-cards]').innerHTML = pn.linhas.map(function (l) {
      var st = !l.base ? '<span class="sel sel--fora">Fora da comparação</span>' : l.alerta ? '<span class="sel sel--alerta">+' + Math.round(l.desvio * 100) + '% da rede</span>' : '<span class="sel sel--ok">Dentro da rede</span>';
      var dica = !l.base ? 'Só ' + l.n + ' OS no mês. Com menos de ' + P.BASE_MIN + ', uma OS longa distorce a média.' :
        l.alerta ? 'A espera por ' + (l.causa === 'peca' ? 'peça está ' + P.h1(l.peca - pn.rede.peca) + ' h acima da média da rede. Olhe compras e estoque.' : 'mão de obra está ' + P.h1(l.mo - pn.rede.mo) + ' h acima da média da rede. Olhe escala e turno.') : 'Mediana de ' + P.h1(l.parado) + ' h parado por OS.';
      return '<div class="card-un' + (l.alerta ? ' card-un--alerta' : '') + (l.base ? '' : ' card-un--fora') + '"><div class="card-un__topo"><b>' + esc(l.u.nome) + '</b>' + st + '</div>' +
        '<dl><dt>OS no mês</dt><dd>' + l.n + '</dd><dt>Espera por peça</dt><dd>' + P.h1(l.peca) + ' h</dd><dt>Espera por mão de obra</dt><dd>' + P.h1(l.mo) + ' h</dd><dt>Mediana parado</dt><dd>' + P.h1(l.parado) + ' h</dd></dl><p>' + dica + '</p></div>';
    }).join('');
  }

  function coortes() {
    var c = P.coortes();
    $('[data-coortes]').innerHTML = '<thead><tr><th>Unidade</th>' + c.meses.map(function (m, i) { return '<th class="' + (i === P.ADOCAO ? 'divisa' : '') + '" style="text-align:center">' + m + '</th>'; }).join('') + '</tr></thead><tbody>' +
      c.linhas.map(function (l) { return '<tr><td><b>' + esc(l.u.nome) + '</b></td>' + l.cel.map(function (x, i) { return '<td class="cel' + (x.base ? '' : ' cel--fora') + (i === P.ADOCAO ? ' divisa' : '') + '">' + P.h1(x.v) + ' h<small>' + x.n + ' OS</small></td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
  }

  function importar() {
    var box = $('[data-previa]');
    if (!previa) box.innerHTML = '';
    else {
      box.innerHTML = '<p><b>' + previa.ok + ' de ' + previa.linhas.length + '</b> linhas prontas para entrar.' + (previa.ok < previa.linhas.length ? ' As outras ficam de fora até a oficina corrigir.' : '') + '</p><ul class="prev">' + previa.linhas.map(function (l) {
        return '<li class="' + (l.reg ? '' : 'ruim') + '"><b>Linha ' + l.n + '</b> ' + esc(l.os || '(sem OS)') + ' <span>' + (l.reg ? 'ok · ' + esc(l.reg.veiculo) + (l.placa ? ' (placa ' + esc(l.placa) + ' não é guardada)' : '') : esc(l.erros.join('; '))) + '</span></li>';
      }).join('') + '</ul>' + (previa.ok ? '<div class="acoes"><button type="button" class="btn btn--sm" data-importar>Importar ' + previa.ok + ' OS</button></div>' : '');
    }
    var d = P.db();
    $('[data-importacoes]').innerHTML = d.importacoes.length ? '<thead><tr><th>Quando</th><th>Origem</th><th class="num">Entraram</th><th class="num">Ficaram de fora</th></tr></thead><tbody>' + d.importacoes.map(function (i) { return '<tr><td>' + new Date(i.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '</td><td>' + esc(i.origem) + '</td><td class="num">' + i.ok + '</td><td class="num">' + i.rejeitadas + '</td></tr>'; }).join('') + '</tbody>' : '<tbody><tr><td>Nenhuma planilha importada nesta demonstração. As OS de exemplo já estão na base.</td></tr></tbody>';
  }

  function relatorio() {
    var r = P.recuperadas(), max = Math.max.apply(null, r.por.map(function (x) { return x.antes; }));
    $('[data-rec]').innerHTML = r.por.map(function (x) {
      return '<div class="rec__lin"><span><b style="font-family:var(--fonte);font-size:15px;text-align:left">' + esc(x.u.nome) + '</b><br><small class="dica">' + (x.base ? P.h1(x.antes) + ' → ' + P.h1(x.depois) + ' h por OS' : 'sem base mínima, não conta') + '</small></span>' +
        '<div class="rec__barras" aria-hidden="true"><span class="antes" style="width:' + (x.antes / max * 100).toFixed(1) + '%"></span><span class="depois" style="width:' + (x.depois / max * 100).toFixed(1) + '%"></span></div><b>' + P.int(x.horas) + ' h</b></div>';
    }).join('') + '<p class="dica">Barra cinza: antes. Barra cor de ferrugem: depois. Total: <b>' + P.int(r.horas) + ' h</b>.</p>';
    $('[data-relatorio]').textContent = P.relatorio($('[data-anon]').checked);
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (s) { s.hidden = s.dataset.view !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ir === view)); });
    ({ rede: rede, coortes: coortes, importar: importar, relatorio: relatorio })[view]();
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.ir) { view = t.dataset.ir; render(); window.scrollTo({ top: 0, behavior: 'instant' }); }
    else if (t.hasAttribute('data-restaurar')) { previa = null; mes = 5; P.restaurar(); toast('Demonstração restaurada.'); }
    else if (t.hasAttribute('data-exemplo')) { $('[data-csv]').value = P.csvExemplo(); $('[data-csv-erro]').hidden = true; }
    else if (t.hasAttribute('data-conferir')) {
      var r = P.previaCsv($('[data-csv]').value), er = $('[data-csv-erro]');
      if (r.erro) { er.textContent = r.erro; er.hidden = false; previa = null; } else { er.hidden = true; previa = r; }
      importar();
    }
    else if (t.hasAttribute('data-importar')) { var n = P.importar(previa); previa = null; $('[data-csv]').value = ''; toast(n + ' OS importadas. O painel do mês já conta com elas.'); }
    else if (t.hasAttribute('data-copiar')) {
      var txt = $('[data-relatorio]').textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('Relatório copiado.'); }, function () { toast('Selecione o texto do relatório e copie.'); });
    }
  });
  $('[data-mes]').addEventListener('change', function (e) { mes = +e.target.value; rede(); });
  $('[data-anon]').addEventListener('change', relatorio);
  P.aoMudar(render);
  render();
})();

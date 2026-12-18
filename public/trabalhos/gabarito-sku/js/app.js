/* GABARITO: painel (validar catálogo, chaves e API, uso) */
(function () {
  'use strict';
  var G = window.GABARITO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(x) { return Number(x).toLocaleString('pt-BR'); }
  function pct(x) { return Math.round(x * 100) + '%'; }
  var view = 'lote', linhas = null, decisoes = {}, registrado = false, segredo = null;
  var ROT = { valida: 'Válida', corrigida: 'Corrigida', decidir: 'Pede decisão', invalida: 'Fora do lote' };

  function numeros() {
    var u = G.uso(), i = G.indicador();
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Linhas válidas depois da correção</p><b>' + pct(i.depois) + '</b><small>antes: ' + pct(i.antes) + ' · ' + n(i.linhas) + ' linhas em ' + i.lotes + ' lotes</small></div>' +
      '<div class="numero"><p>Linhas cobradas no mês</p><b>' + n(u.mes) + '</b><small>franquia de ' + n(u.franquia) + '</small></div>' +
      '<div class="numero"><p>Vindas do cache</p><b>' + pct(i.cache) + '</b><small>sem consumir crédito</small></div>' +
      '<div class="numero' + (u.excedente ? ' numero--alerta' : '') + '"><p>Excedente previsto</p><b>' + G.brl(u.custoExcedente) + '</b><small>R$ ' + G.EXCEDENTE + ' por mil linhas além da franquia</small></div>';
  }

  /* ---------- validar catálogo ---------- */
  function resultado() {
    var box = $('[data-resultado]');
    if (!linhas) { box.innerHTML = ''; return; }
    var r = G.validarLote(linhas, decisoes);
    var h = '<div class="resumo-lote"><div><b>' + r.validasAntes + '</b><span>válidas como vieram</span></div><div class="resumo-lote__seta" aria-hidden="true">→</div><div class="ok-n"><b>' + r.validasDepois + '</b><span>válidas depois</span></div><div class="dec-n"><b>' + r.decidir + '</b><span>pedem decisão</span></div><div class="inv-n"><b>' + r.invalidas + '</b><span>ficam fora</span></div><div><b>' + r.total + '</b><span>linhas</span></div></div>';
    h += '<ul class="linhas">' + r.linhas.map(function (x) {
      var o = x.orig, f = x.final || o;
      return '<li class="linha linha--' + x.depois + '"><div class="linha__topo"><span class="mono">' + x.n + '</span><b class="mono">' + esc(o.sku || '(sem SKU)') + '</b><span class="desc">' + esc(o.descricao) + '</span><span class="sel sel--' + x.depois + '">' + ROT[x.depois === 'valida' && x.nivel !== 'valida' ? 'corrigida' : x.depois] + '</span></div>' +
        (x.achados.length ? '<ul class="achados">' + x.achados.map(function (a, j) {
          var dec = decisoes[x.n] && j in decisoes[x.n] ? decisoes[x.n][j] : null;
          return '<li class="ach ach--' + a.nivel + '"><span>' + esc(a.txt) + '</span>' + (a.nivel === 'decidir' && x.nivel !== 'invalida' ? '<span class="ach__btns"><button type="button" data-dec="' + x.n + '|' + j + '|1" aria-pressed="' + (dec === true) + '">' + (a.fix.unidade ? 'Usar ' + a.fix.unidade + ' com ' + a.fix.fator : 'Enviar sem EAN') + '</button><button type="button" data-dec="' + x.n + '|' + j + '|0" aria-pressed="' + (dec === false) + '">Manter como veio</button></span>' : '') + '</li>';
        }).join('') + '</ul>' : '') +
        (x.final && x.depois !== 'invalida' ? '<p class="final mono">' + G.COLUNAS.map(function (k) { return esc(f[k] === undefined ? '' : f[k]); }).join(';') + (f.fator > 1 ? ';fator ' + f.fator : '') + '</p>' : '') + '</li>';
    }).join('') + '</ul>';
    h += '<div class="acoes"><button type="button" class="btn btn--sm" data-copiar-csv' + (r.decidir ? ' disabled' : '') + '>Copiar CSV corrigido (' + r.validasDepois + ' linhas)</button>' + (r.decidir ? '<span class="dica">Decida as ' + r.decidir + ' linhas marcadas para liberar o CSV.</span>' : '') + '</div>';
    box.innerHTML = h;
  }

  /* ---------- API ---------- */
  function chaves() {
    var d = G.db();
    $('[data-chaves]').innerHTML = '<ul class="chaves">' + d.chaves.map(function (k) {
      var p = k.cota ? Math.min(1, k.usoMes / k.cota) : 0;
      return '<li class="chave' + (k.ativa ? '' : ' chave--off') + '"><div class="chave__topo"><b>' + esc(k.nome) + '</b><span class="mono">' + k.prefixo + '••••</span></div>' +
        '<p class="dica">' + (k.ativa ? n(k.usoMes) + ' linhas no mês' + (k.cota ? ' de ' + n(k.cota) : ', sem cota') + (k.ultima ? ' · última chamada ' + G.dataBr(k.ultima) : '') : 'Revogada · chamadas recebem 401') + '</p>' +
        (k.cota && k.ativa ? '<span class="barra"><span style="width:' + Math.round(p * 100) + '%"' + (p > 0.8 ? ' class="quente"' : '') + '></span></span>' : '') +
        (k.ativa ? '<button type="button" class="link" data-revogar="' + k.id + '">Revogar</button>' : '') + '</li>';
    }).join('') + '</ul>';
    var s = $('[data-chave-sel]'), cur = s.value;
    s.innerHTML = d.chaves.map(function (k) { return '<option value="' + k.id + '">' + esc(k.nome) + (k.ativa ? '' : ' (revogada)') + '</option>'; }).join('');
    if (cur) s.value = cur; else s.value = 'k2';
    if (!$('[data-corpo]').value) corpoExemplo();
    var sg = $('[data-segredo]'); sg.hidden = !segredo;
    if (segredo) sg.innerHTML = '<p><b>Copie agora:</b> o segredo completo aparece só uma vez.</p><code>' + esc(segredo) + '</code>';
  }
  function corpoExemplo() {
    var ls = G.lerCsv(G.CSV_EXEMPLO).linhas.slice(0, 4);
    $('[data-corpo]').value = JSON.stringify({ fornecedor: 'Metalfix Fixadores', linhas: ls }, null, 2);
  }

  /* ---------- uso ---------- */
  function uso() {
    var u = G.uso(), i = G.indicador(), d = G.db(), p = Math.min(1, u.mes / u.franquia);
    $('[data-uso-sub]').textContent = n(u.mes) + ' de ' + n(u.franquia) + ' linhas da franquia. Linhas em cache não entram na conta.';
    $('[data-medidor]').innerHTML = '<span class="barra barra--grande"><span style="width:' + Math.round(p * 100) + '%"' + (p > 0.9 ? ' class="quente"' : '') + '></span></span><p class="dica">' + (u.excedente ? n(u.excedente) + ' linhas de excedente: ' + G.brl(u.custoExcedente) : 'Restam ' + n(u.franquia - u.mes) + ' linhas no mês') + '</p>';
    $('[data-uso-chaves]').innerHTML = d.chaves.filter(function (k) { return k.usoMes; }).map(function (k) { return '<li><span>' + esc(k.nome) + '</span><b>' + n(k.usoMes) + '</b></li>'; }).join('');
    $('[data-ind]').innerHTML = '<div class="ind"><span class="ind__rot">Antes</span><span class="barra barra--grande"><span class="cinza" style="width:' + pct(i.antes) + '"></span></span><b>' + pct(i.antes) + '</b></div><div class="ind"><span class="ind__rot">Depois</span><span class="barra barra--grande"><span style="width:' + pct(i.depois) + '"></span></span><b>' + pct(i.depois) + '</b></div><p class="dica">' + n(Math.round((i.depois - i.antes) * i.linhas)) + ' linhas que o ERP teria rejeitado entraram corrigidas.</p>';
    $('[data-lotes]').innerHTML = '<thead><tr><th>Lote</th><th>Data</th><th>Fornecedor</th><th>Origem</th><th>Linhas</th><th>Cobradas</th><th>Cache</th><th>Válidas antes</th><th>Depois</th></tr></thead><tbody>' + d.lotes.map(function (l) {
      return '<tr><td class="mono">' + l.id + '</td><td>' + G.dataBr(l.ts) + '</td><td>' + esc(l.fornecedor) + '</td><td>' + l.origem + '</td><td class="num">' + n(l.linhas) + '</td><td class="num">' + n(l.cobradas) + '</td><td class="num">' + n(l.cache) + '</td><td class="num">' + pct(l.validasAntes / l.linhas) + '</td><td class="num"><b>' + pct(l.validasDepois / l.linhas) + '</b></td></tr>';
    }).join('') + '</tbody>';
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ir') === view)); });
    if (view === 'lote') resultado();
    if (view === 'api') chaves();
    if (view === 'uso') uso();
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-ir]'))) { view = b.getAttribute('data-ir'); render(); return; }
    if (e.target.closest('[data-exemplo]')) { $('[data-csv]').value = G.CSV_EXEMPLO; $('[data-forn]').value = 'Metalfix Fixadores'; return; }
    if (e.target.closest('[data-validar]')) {
      var r = G.lerCsv($('[data-csv]').value), er = $('[data-csv-erro]');
      er.hidden = !r.erro; er.textContent = r.erro || '';
      if (r.erro) { linhas = null; $('[data-csv]').focus(); render(); return; }
      linhas = r.linhas; decisoes = {}; registrado = false;
      G.registrarLote($('[data-forn]').value.trim() || 'Fornecedor sem nome', G.validarLote(linhas)); registrado = true;
      aviso(linhas.length + ' linhas validadas e cobradas na franquia.'); return;
    }
    if ((b = e.target.closest('[data-dec]'))) { var p = b.getAttribute('data-dec').split('|'); decisoes[p[0]] = decisoes[p[0]] || {}; decisoes[p[0]][p[1]] = p[2] === '1'; render(); return; }
    if (e.target.closest('[data-copiar-csv]')) {
      var rr = G.validarLote(linhas, decisoes), txt = G.COLUNAS.concat('fator').join(';') + '\n' + rr.linhas.filter(function (x) { return x.depois === 'valida'; }).map(function (x) { return G.COLUNAS.map(function (k) { return x.final[k] === undefined ? '' : x.final[k]; }).concat(x.final.fator || 1).join(';'); }).join('\n');
      if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
      aviso('CSV corrigido copiado: ' + rr.validasDepois + ' linhas prontas para o ERP.'); return;
    }
    if ((b = e.target.closest('[data-revogar]'))) { G.revogar(b.getAttribute('data-revogar')); aviso('Chave revogada. As próximas chamadas com ela recebem 401.'); return; }
    if (e.target.closest('[data-corpo-ex]')) { corpoExemplo(); return; }
    if (e.target.closest('[data-enviar]')) {
      var out = $('[data-resposta]'), corpo;
      try { corpo = JSON.parse($('[data-corpo]').value); } catch (x) { out.textContent = '→ 400\n{ "erro": "json_invalido", "mensagem": "O corpo não é um JSON válido." }'; out.className = 'codigo codigo--resp codigo--erro'; return; }
      var res = G.chamar($('[data-chave-sel]').value, corpo);
      out.textContent = '→ ' + res.status + '\n' + JSON.stringify(res.corpo, null, 2);
      out.className = 'codigo codigo--resp' + (res.status === 200 ? '' : ' codigo--erro');
      return;
    }
    if (e.target.closest('[data-restaurar]')) { G.restaurar(); linhas = null; decisoes = {}; segredo = null; $('[data-csv]').value = ''; $('[data-corpo]').value = ''; view = 'lote'; aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.matches('[data-nova-chave]')) return; e.preventDefault();
    var nome = f.elements.nome.value.trim(), cota = +f.elements.cota.value, er = $('[data-erro-chave]');
    f.elements.nome.removeAttribute('aria-invalid');
    if (nome.length < 3) { er.hidden = false; er.textContent = 'Dê um nome que diga qual sistema usa a chave.'; f.elements.nome.setAttribute('aria-invalid', 'true'); f.elements.nome.focus(); return; }
    if (!(cota >= 0)) { er.hidden = false; er.textContent = 'Cota precisa ser zero ou mais.'; f.elements.cota.focus(); return; }
    er.hidden = true; var k = G.novaChave(nome, cota); segredo = k.segredo; f.elements.nome.value = ''; render(); aviso('Chave criada.');
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3500); }

  G.aoMudar(render);
  render();
})();

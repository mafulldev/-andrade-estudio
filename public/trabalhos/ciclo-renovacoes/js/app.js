/* CICLO: a fila de renovações (o produto) */
(function () {
  'use strict';
  var C = window.CICLO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hora(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }); }
  var view = 'fila', filtro = 'todos', sel = null, previa = null, quemResumo = 'rita';
  var GRUPOS = [['vencido', 'Vencidos sem decisão'], ['semana', 'Vencem nesta semana'], ['mes', 'Próximos 30 dias'], ['depois', 'De 31 a 60 dias']];
  function ativos() { return Object.keys(C.EQUIPE).filter(function (k) { return C.EQUIPE[k].ativo; }); }
  function nomeResp(c) { return C.semDono(c) ? (c.resp ? C.EQUIPE[c.resp].nome + ' (saiu)' : 'Sem responsável') : C.EQUIPE[c.resp].nome; }

  function numeros() {
    var ind = C.indicador(90), f = C.fila(), sem = C.fila('sem').length, venc30 = f.filter(function (c) { var n = C.dias(c.venc); return n >= 0 && n <= 30; }).length;
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Renovados antes do prazo</p><b>' + Math.round(ind.taxa * 100) + '%</b><small>' + ind.antes + ' de ' + ind.total + ' vencimentos em 90 dias · planilha: ' + Math.round(ind.base * 100) + '%</small></div>' +
      '<div class="numero"><p>Vencem em 30 dias</p><b>' + venc30 + '</b><small>' + C.brl(f.filter(function (c) { var n = C.dias(c.venc); return n >= 0 && n <= 30; }).reduce(function (a, c) { return a + c.valor; }, 0)) + '/mês em jogo</small></div>' +
      '<div class="numero' + (ind.pendentes ? ' numero--alerta' : '') + '"><p>Vencidos sem decisão</p><b>' + f.filter(function (c) { return C.dias(c.venc) < 0; }).length + '</b><small>ligue hoje</small></div>' +
      '<div class="numero' + (sem ? ' numero--alerta' : '') + '"><p>Sem responsável ativo</p><b>' + sem + '</b><small>' + (sem ? 'na fila dos próximos 60 dias' : 'toda a fila tem dono') + '</small></div>';
  }

  /* ---------- fila ---------- */
  function fila() {
    var todos = C.fila(), sem = C.fila('sem');
    $('[data-filtros]').innerHTML = [['todos', 'Todos', todos.length]].concat(ativos().map(function (k) { return [k, C.EQUIPE[k].nome.split(' ')[0], C.fila(k).length]; }), [['sem', 'Sem responsável', sem.length]]).map(function (f) {
      return '<button type="button" data-filtro="' + f[0] + '" aria-pressed="' + (filtro === f[0]) + '"' + (f[0] === 'sem' && f[2] ? ' class="f-alerta"' : '') + '>' + f[1] + ' <span>' + f[2] + '</span></button>';
    }).join('');
    var semTodos = C.db().contratos.filter(function (c) { return C.aberto(c) && C.semDono(c); }).length;
    var av = $('[data-aviso-sem]'); av.hidden = !semTodos;
    if (semTodos) av.innerHTML = '<p><b>' + semTodos + ' contratos abertos sem responsável ativo.</b> Paulo Sena saiu em novembro e a carteira dele ficou parada.</p><button type="button" class="btn btn--sm" data-redistribuir>Redistribuir pela equipe</button>';
    var lista = C.fila(filtro);
    $('[data-grupos]').innerHTML = lista.length ? GRUPOS.map(function (g) {
      var it = lista.filter(function (c) { return C.grupo(c) === g[0]; }); if (!it.length) return '';
      return '<h3 class="grupo grupo--' + g[0] + '">' + g[1] + ' <span>' + it.length + '</span></h3><ul class="itens">' + it.map(function (c) {
        return '<li><button type="button" class="item" data-sel="' + c.cod + '" aria-pressed="' + (sel === c.cod) + '"><span class="item__l1"><b>' + esc(c.cliente) + '</b><span class="st st--' + c.status + '">' + C.STATUS[c.status] + '</span></span>' +
          '<span class="item__l2"><span class="prazo prazo--' + g[0] + '">' + C.prazo(c.venc) + '</span> · ' + C.brl(c.valor) + '/mês · ' + c.equip + ' equipamentos</span>' +
          '<span class="item__l3' + (C.semDono(c) ? ' sem' : '') + '">' + esc(nomeResp(c)) + (c.prox ? ' · retorno ' + C.dataBr(c.prox) : '') + '</span></button></li>';
      }).join('') + '</ul>';
    }).join('') : '<p class="dica">Nada na fila deste filtro.</p>';
  }

  function detalhe() {
    var c = sel && C.contrato(sel), el = $('[data-det]');
    if (!c) { el.innerHTML = '<div class="det__vazio"><h2>Escolha um contrato</h2><p class="dica">Na fila ao lado, toque num contrato para registrar o contato, mandar a proposta ou fechar a renovação.</p></div>'; return; }
    var ab = C.aberto(c), hojeIso = new Date(C.hoje0() + 3 * C.DIA).toISOString().slice(0, 10);
    var h = '<div class="det__topo"><p class="mono">' + c.cod + ' · ' + esc(c.tipo) + '</p><h2>' + esc(c.cliente) + '</h2><p><span class="st st--' + c.status + '">' + C.STATUS[c.status] + '</span> ' + (ab ? '<span class="prazo prazo--' + C.grupo(c) + '">' + C.prazo(c.venc) + '</span>' : 'Próximo vencimento ' + C.dataBr(c.venc)) + '</p></div>' +
      '<dl class="dados"><div><dt>Valor</dt><dd>' + C.brl(c.valor) + '/mês</dd></div><div><dt>Vencimento</dt><dd>' + C.dataBr(c.venc) + '</dd></div><div><dt>Equipamentos</dt><dd>' + c.equip + '</dd></div><div><dt>Bairro</dt><dd>' + esc(c.bairro || '–') + '</dd></div></dl>';
    h += '<label class="campo"><span>Responsável</span><select data-resp' + (ab ? '' : ' disabled') + '>' + (C.semDono(c) ? '<option value="">' + esc(nomeResp(c)) + '</option>' : '') + ativos().map(function (k) { return '<option value="' + k + '"' + (c.resp === k ? ' selected' : '') + '>' + C.EQUIPE[k].nome + '</option>'; }).join('') + '</select></label>';
    if (ab) {
      h += '<form class="det__form" data-contato novalidate><h3>Registrar contato</h3><div class="grade2">' +
        '<label class="campo"><span>Canal</span><select name="canal">' + Object.keys(C.CANAIS).map(function (k) { return '<option value="' + k + '">' + C.CANAIS[k] + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Próximo passo em</span><input type="date" name="prox" value="' + hojeIso + '"></label></div>' +
        '<label class="campo"><span>O que ficou combinado</span><input name="nota" placeholder="Ex.: síndico decide na assembleia de quinta"></label><p class="erro" data-erro-contato hidden></p><button class="btn btn--sm">Salvar contato</button></form>';
      h += '<div class="det__fechar"><h3>Decisão</h3><div class="grade2">' +
        '<form data-proposta novalidate><label class="campo"><span>Nova mensalidade</span><input name="valor" type="number" min="1" inputmode="numeric" value="' + (c.proposta || Math.round(c.valor * 1.06 / 10) * 10) + '"></label><div class="acoes"><button class="btn btn--sm btn--sec" data-tipo="proposta">Enviar proposta</button><button class="btn btn--sm btn--ok" data-tipo="renovar">Renovou</button></div></form>' +
        '<form data-perda novalidate><label class="campo"><span>Motivo da perda</span><select name="motivo"><option value="">Escolha</option>' + C.MOTIVOS.map(function (m) { return '<option>' + m + '</option>'; }).join('') + '</select></label><button class="btn btn--sm btn--perda">Perdemos</button><p class="erro" data-erro-perda hidden></p></form></div></div>';
    }
    h += '<h3 class="h3">Histórico</h3><ul class="hist">' + c.hist.slice().reverse().map(function (x) { return '<li><span>' + hora(x.ts) + '</span>' + esc(x.txt) + (x.quem ? ' <small>· ' + esc(x.quem) + '</small>' : '') + '</li>'; }).join('') + '</ul>';
    el.innerHTML = h;
  }

  /* ---------- contratos ---------- */
  function contratos() {
    var sq = $('[data-st]');
    if (!sq.options.length) sq.innerHTML = '<option value="">Todas</option>' + Object.keys(C.STATUS).map(function (k) { return '<option value="' + k + '">' + C.STATUS[k] + '</option>'; }).join('');
    var q = $('[data-q]').value.trim().toLowerCase(), st = sq.value, all = C.db().contratos;
    var l = all.filter(function (c) { return (!st || c.status === st) && (!q || c.cliente.toLowerCase().indexOf(q) >= 0 || c.cod.toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return a.venc - b.venc; });
    $('[data-conta]').textContent = l.length + ' de ' + all.length + ' contratos · ' + C.brl(all.filter(function (c) { return c.status !== 'perdido'; }).reduce(function (a, c) { return a + c.valor; }, 0)) + '/mês na carteira ativa';
    $('[data-tabela]').innerHTML = '<thead><tr><th>Código</th><th>Cliente</th><th>Vencimento</th><th>Valor</th><th>Responsável</th><th>Situação</th></tr></thead><tbody>' + l.map(function (c) {
      return '<tr><td class="mono">' + c.cod + '</td><td><button type="button" class="link" data-abrir="' + c.cod + '">' + esc(c.cliente) + '</button></td><td>' + C.dataBr(c.venc) + '</td><td class="num">' + C.brl(c.valor) + '</td><td' + (C.semDono(c) && C.aberto(c) ? ' class="sem"' : '') + '>' + esc(nomeResp(c)) + '</td><td><span class="st st--' + c.status + '">' + C.STATUS[c.status] + '</span></td></tr>';
    }).join('') + '</tbody>';
  }

  /* ---------- importar ---------- */
  function mostrarPrevia() {
    var box = $('[data-previa]');
    if (!previa) { box.innerHTML = ''; return; }
    var ok = previa.filter(function (l) { return !l.erros.length; }), ruins = previa.length - ok.length;
    box.innerHTML = '<p class="previa__resumo"><b>' + ok.length + ' linhas prontas</b>' + (ruins ? ' · <span class="sem">' + ruins + ' com erro (ficam de fora)</span>' : '') + '</p>' +
      '<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Linha</th><th>Código</th><th>Cliente</th><th>Vencimento</th><th>Valor</th><th>Responsável</th><th>Conferência</th></tr></thead><tbody>' + previa.map(function (l) {
        return '<tr' + (l.erros.length ? ' class="tr-erro"' : '') + '><td>' + l.linha + '</td><td class="mono">' + esc(l.cod) + '</td><td>' + esc(l.cliente) + '</td><td>' + (isNaN(l.venc) ? '–' : C.dataBr(l.venc)) + '</td><td class="num">' + (l.valor > 0 ? C.brl(l.valor) : '–') + '</td>' +
          '<td>' + (l.resp ? esc(C.EQUIPE[l.resp].nome) + (C.EQUIPE[l.resp].ativo ? '' : ' (saiu)') : '<span class="sem">vazio</span>') + '</td><td>' + (l.erros.length ? esc(l.erros.join(', ')) : l.existe ? 'Atualiza contrato existente' : l.sem ? 'Novo, vai para "sem responsável"' : 'Novo') + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (ok.length ? '<button type="button" class="btn" data-importar>Importar ' + ok.length + ' linhas</button>' : '');
  }

  /* ---------- resultado ---------- */
  function resultado() {
    var ind = C.indicador(90), p = Math.round(ind.taxa * 100), b = Math.round(ind.base * 100);
    $('[data-compara]').innerHTML = '<div class="barra"><span>Planilha (12 meses antes)</span><span class="barra__trilho"><span class="barra__v barra__v--base" style="width:' + b + '%"></span></span><b>' + b + '%</b></div>' +
      '<div class="barra"><span>Com a CICLO (90 dias)</span><span class="barra__trilho"><span class="barra__v" style="width:' + p + '%"></span></span><b>' + p + '%</b></div>' +
      '<p class="compara__txt">' + (p >= b ? '<b>+' + (p - b) + ' pontos</b> sobre a planilha. ' : '<b>' + (p - b) + ' pontos</b> abaixo da planilha: confira se a fila está sendo usada. ') + C.brl(ind.salvo) + '/mês renovados antes do prazo.</p>';
    $('[data-quebra]').innerHTML = [['Antes do prazo', ind.antes], ['Depois do prazo', ind.depois], ['Perdidos', ind.perdidos], ['Vencidos sem decisão', ind.pendentes]].map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('');
    var mot = {}; C.db().contratos.forEach(function (c) { c.fechados.forEach(function (f) { if (f.res === 'perdido') mot[f.motivo] = (mot[f.motivo] || 0) + 1; }); });
    var ks = Object.keys(mot).sort(function (a, b) { return mot[b] - mot[a]; });
    $('[data-motivos]').innerHTML = ks.map(function (k) { return '<li><span>' + esc(k) + '</span><b>' + mot[k] + '</b></li>'; }).join('') || '<li class="dica">Nenhuma perda registrada.</li>';
    $('[data-resumo-quem]').innerHTML = ativos().map(function (k) { return '<button type="button" data-quem="' + k + '" aria-pressed="' + (quemResumo === k) + '">' + C.EQUIPE[k].nome.split(' ')[0] + '</button>'; }).join('');
    $('[data-resumo]').textContent = C.resumo(quemResumo);
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ir') === view)); });
    if (view === 'fila') { fila(); detalhe(); }
    if (view === 'contratos') contratos();
    if (view === 'importar') mostrarPrevia();
    if (view === 'resultado') resultado();
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-ir]'))) { view = b.getAttribute('data-ir'); render(); return; }
    if ((b = e.target.closest('[data-filtro]'))) { filtro = b.getAttribute('data-filtro'); render(); return; }
    if ((b = e.target.closest('[data-sel]'))) { sel = b.getAttribute('data-sel'); render(); if (innerWidth < 1000) $('[data-det]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-abrir]'))) { sel = b.getAttribute('data-abrir'); view = 'fila'; filtro = 'todos'; render(); $('[data-det]').scrollIntoView({ behavior: 'smooth' }); return; }
    if (e.target.closest('[data-redistribuir]')) { var n = C.redistribuir(); aviso(n + ' contratos redistribuídos entre ' + ativos().map(function (k) { return C.EQUIPE[k].nome.split(' ')[0]; }).join(', ') + '.'); return; }
    if ((b = e.target.closest('[data-quem]'))) { quemResumo = b.getAttribute('data-quem'); render(); return; }
    if (e.target.closest('[data-copiar]')) { var t = $('[data-resumo]').textContent; if (navigator.clipboard) navigator.clipboard.writeText(t).catch(function () {}); aviso('Resumo copiado. Na versão real ele sai por e-mail toda segunda.'); return; }
    if (e.target.closest('[data-exemplo]')) { $('[data-csv]').value = C.CSV_EXEMPLO; previa = null; $('[data-csv-erro]').hidden = true; render(); return; }
    if (e.target.closest('[data-conferir]')) {
      var r = C.lerCsv($('[data-csv]').value), er = $('[data-csv-erro]');
      er.hidden = !r.erro; er.textContent = r.erro || ''; previa = r.erro ? null : r.linhas; render(); return;
    }
    if (e.target.closest('[data-importar]')) { var im = C.importar(previa); previa = null; $('[data-csv]').value = ''; aviso(im.novos + (im.novos === 1 ? ' contrato novo e ' : ' contratos novos e ') + im.atual + (im.atual === 1 ? ' atualizado.' : ' atualizados.')); view = 'fila'; render(); return; }
    if (e.target.closest('[data-restaurar]')) { C.restaurar(); sel = null; filtro = 'todos'; previa = null; view = 'fila'; aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches('[data-resp]') && e.target.value) { C.atribuir(sel, e.target.value); aviso('Responsável: ' + C.EQUIPE[e.target.value].nome + '.'); }
    if (e.target.matches('[data-st]')) contratos();
  });
  document.addEventListener('input', function (e) { if (e.target.matches('[data-q]')) contratos(); });
  document.addEventListener('submit', function (e) {
    var f = e.target; e.preventDefault();
    if (f.matches('[data-contato]')) {
      var nota = f.elements.nota.value.trim(), er = f.querySelector('[data-erro-contato]');
      if (nota.length < 3) { er.hidden = false; er.textContent = 'Escreva o que ficou combinado.'; f.elements.nota.setAttribute('aria-invalid', 'true'); f.elements.nota.focus(); return; }
      var pv = f.elements.prox.value ? new Date(f.elements.prox.value + 'T12:00').getTime() : null;
      C.registrarContato(sel, f.elements.canal.value, nota, pv); aviso('Contato registrado.'); return;
    }
    if (f.matches('[data-proposta]')) {
      var v = +f.elements.valor.value, tipo = (e.submitter && e.submitter.getAttribute('data-tipo')) || 'proposta';
      if (!(v > 0)) { f.elements.valor.setAttribute('aria-invalid', 'true'); f.elements.valor.focus(); return; }
      if (tipo === 'renovar') { var c = C.renovar(sel, v); var ult = c.fechados[c.fechados.length - 1]; aviso('Renovado ' + (ult.antes ? 'antes do vencimento' : 'depois do vencimento') + '. Próximo em ' + C.dataBr(c.venc) + '.'); }
      else { C.enviarProposta(sel, v); aviso('Proposta de ' + C.brl(v) + '/mês registrada.'); }
      return;
    }
    if (f.matches('[data-perda]')) {
      var m = f.elements.motivo.value, ep = f.querySelector('[data-erro-perda]');
      if (!m) { ep.hidden = false; ep.textContent = 'Escolha o motivo: é ele que mostra onde a empresa perde contratos.'; f.elements.motivo.focus(); return; }
      C.perder(sel, m); aviso('Perda registrada: ' + m.toLowerCase() + '.');
    }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3500); }

  C.aoMudar(render);
  render();
})();

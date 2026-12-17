/* ALÍSIO Climatização: painel de pedidos da empresa */
(function () {
  'use strict';
  var A = window.ALISIO;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var filtro = { busca: '', equipe: '' };
  var aberto = null;
  var vistos = {};

  function equipeNome(p) { var a = A.byId(A.AREAS, p.area); return a ? a.equipe : 'Fora da área'; }
  function servicoNome(id) { return A.byId(A.SERVICOS, id).nome; }

  function filtrados(db) {
    var b = filtro.busca.toLowerCase();
    return db.pedidos.filter(function (p) {
      if (filtro.equipe === 'fora' && p.area) return false;
      if (filtro.equipe && filtro.equipe !== 'fora' && p.area !== filtro.equipe) return false;
      if (b && (p.id + ' ' + p.empresa + ' ' + p.bairro + ' ' + p.nome).toLowerCase().indexOf(b) < 0) return false;
      return true;
    });
  }

  /* ---------- números ---------- */
  function numeros(db) {
    var lim = Date.now() - 30 * 864e5;
    var ps = db.pedidos.filter(function (p) { return p.criado >= lim; });
    var comVisita = ps.filter(function (p) { return ['visita', 'proposta', 'fechado'].indexOf(p.status) >= 0 || (p.status === 'perdido' && p.historico.some(function (h) { return /Visita feita/.test(h.txt); })); }).length;
    var fechados = ps.filter(function (p) { return p.status === 'fechado'; });
    var valor = fechados.reduce(function (s, p) { return s + (p.valor || 0); }, 0);
    var decididos = ps.filter(function (p) { return p.status === 'fechado' || p.status === 'perdido'; }).length;
    var fora = ps.filter(function (p) { return !p.area || p.fora; }).length;
    var porVinte = ps.length ? Math.round(comVisita / ps.length * 20) : 0;
    $('[data-numeros]').innerHTML = [
      ['Pedidos', ps.length, 'nos últimos 30 dias'],
      ['Visitas a cada 20 pedidos', porVinte, 'a métrica que o sistema melhora'],
      ['Fechados', A.brl(valor), fechados.length + ' serviços · ' + (decididos ? Math.round(fechados.length / decididos * 100) : 0) + '% dos decididos'],
      ['Fora da área', fora, 'nenhum se perde: vão para revisão']
    ].map(function (n) { return '<div class="numero"><p>' + n[0] + '</p><b>' + n[1] + '</b><small>' + n[2] + '</small></div>'; }).join('');
  }

  /* ---------- agenda ---------- */
  function agenda(db) {
    var dias = A.diasUteis(5);
    var html = '<table><thead><tr><th scope="col">Equipe e turno</th>' + dias.map(function (d) { return '<th scope="col">' + A.rotuloDia(d) + '</th>'; }).join('') + '</tr></thead><tbody>';
    A.AREAS.forEach(function (a) {
      A.TURNOS.forEach(function (t) {
        html += '<tr><th scope="row">' + a.equipe + '<small>' + t.nome + '</small></th>';
        dias.forEach(function (d) {
          var ps = db.pedidos.filter(function (p) { return p.area === a.id && p.janela && p.janela.dia === d && p.janela.turno === t.id && (p.status === 'novo' || p.status === 'visita'); });
          html += '<td>' + ps.map(function (p) { return '<button type="button" class="ag-item ag-item--' + p.status + '" data-abrir="' + p.id + '">' + esc(p.empresa) + '</button>'; }).join('') +
            (ps.length < A.CAP_TURNO ? '<span class="ag-livre">' + (A.CAP_TURNO - ps.length) + ' livre' + (A.CAP_TURNO - ps.length > 1 ? 's' : '') + '</span>' : '') + '</td>';
        });
        html += '</tr>';
      });
    });
    $('[data-agenda]').innerHTML = html + '</tbody></table>';
  }

  /* ---------- quadro ---------- */
  function cartao(p) {
    var novo = p.status === 'novo' && Date.now() - p.criado < 6 * 3600e3;
    return '<li><button type="button" class="cartao' + (vistos[p.id] === false ? ' cartao--chegou' : '') + '" data-abrir="' + p.id + '">' +
      '<span class="cartao__topo"><span class="mono">' + p.id + '</span><span>' + A.haQuanto(p.criado) + '</span></span>' +
      '<b>' + esc(p.empresa) + '</b>' +
      '<span class="cartao__linha">' + servicoNome(p.servico) + ' · ' + p.qtd + (p.qtd === 1 ? ' aparelho' : ' aparelhos') + '</span>' +
      '<span class="cartao__linha">' + esc(p.bairro) + ' · ' + equipeNome(p) + '</span>' +
      (p.janela && (p.status === 'novo' || p.status === 'visita') ? '<span class="cartao__janela">' + A.rotuloJanela(p.janela) + '</span>' : '') +
      (p.valor && (p.status === 'proposta' || p.status === 'fechado') ? '<span class="cartao__valor">' + A.brl(p.valor) + '</span>' : '') +
      (p.status === 'perdido' && p.motivo ? '<span class="cartao__motivo">' + esc(p.motivo) + '</span>' : '') +
      (p.urgencia === 'parado' && (p.status === 'novo' || p.status === 'revisao') ? '<span class="etq etq--urg">parado agora</span>' : '') +
      (novo ? '<span class="etq">novo</span>' : '') +
      '</button></li>';
  }
  function quadro(db) {
    var ps = filtrados(db);
    $('[data-quadro]').innerHTML = A.STATUS.map(function (s) {
      var col = ps.filter(function (p) { return p.status === s.id; });
      return '<section class="coluna coluna--' + s.id + '" aria-label="' + s.nome + '"><h3>' + s.nome + ' <span>' + col.length + '</span></h3><ul>' +
        (col.length ? col.map(cartao).join('') : '<li class="vazio">Nenhum pedido</li>') + '</ul></section>';
    }).join('');
  }

  /* ---------- origem ---------- */
  function origem(db) {
    var max = 1, linhas = A.ORIGENS.map(function (o) {
      var ps = db.pedidos.filter(function (p) { return p.origem === o; });
      var f = ps.filter(function (p) { return p.status === 'fechado'; }).length;
      max = Math.max(max, ps.length);
      return { o: o, n: ps.length, f: f };
    });
    $('[data-origem]').innerHTML = '<ul class="barras">' + linhas.map(function (l) {
      return '<li><span class="barras__rot">' + l.o + '</span><span class="barras__trilho"><i style="width:' + (l.n / max * 100) + '%"></i><i class="f" style="width:' + (l.f / max * 100) + '%"></i></span><span class="barras__n">' + l.n + ' pedidos · ' + l.f + ' fechados</span></li>';
    }).join('') + '</ul>';
  }

  function tudo() { var db = A.db(); numeros(db); agenda(db); quadro(db); origem(db); if (aberto) ficha(aberto, true); }

  /* ---------- ficha do pedido ---------- */
  var dlg = $('#ficha');
  function opcoesJanela(p) {
    var a = A.byId(A.AREAS, p.area); if (!a) return '';
    var dias = A.diasUteis(10), ops = '';
    dias.forEach(function (d) { A.TURNOS.forEach(function (t) {
      var v = A.vagas(a.id, d, t.id, p.id);
      if (v > 0) ops += '<option value="' + d + '|' + t.id + '"' + (p.janela && p.janela.dia === d && p.janela.turno === t.id ? ' selected' : '') + '>' + A.rotuloJanela({ dia: d, turno: t.id }) + '</option>';
    }); });
    return ops;
  }
  function ficha(id, silencioso) {
    var p = A.db().pedidos.filter(function (x) { return x.id === id; })[0];
    if (!p) { fechar(); return; }
    aberto = id; vistos[id] = true;
    var st = A.byId(A.STATUS, p.status), cap = A.byId(A.CAPACIDADES, p.capacidade), urg = A.byId(A.URGENCIAS, p.urgencia);
    $('[data-ficha-topo]').innerHTML = '<p class="mono">' + p.id + ' · ' + st.curto + '</p><h2 id="ficha-titulo">' + esc(p.empresa) + '</h2><p>' + esc(p.nome) + ' · WhatsApp ' + esc(p.whats) + '</p>';
    var areaSel = p.area ? '' : '<label class="campo"><span>Atender mesmo assim com</span><select data-f-area>' + A.AREAS.map(function (a) { return '<option value="' + a.id + '">' + a.equipe + '</option>'; }).join('') + '</select></label>';
    $('[data-ficha-corpo]').innerHTML =
      '<dl class="ficha__dados">' +
      '<dt>Serviço</dt><dd>' + servicoNome(p.servico) + ', ' + p.qtd + (p.qtd === 1 ? ' aparelho' : ' aparelhos') + ' de ' + cap.nome.toLowerCase() + '</dd>' +
      '<dt>Local</dt><dd>' + esc(p.local) + ' · ' + esc(p.bairro) + ', CEP ' + p.cep + '</dd>' +
      '<dt>Equipe</dt><dd>' + equipeNome(p) + '</dd>' +
      '<dt>Urgência</dt><dd>' + urg.nome + '</dd>' +
      '<dt>Visita</dt><dd>' + (p.janela ? A.rotuloJanela(p.janela) : 'sem data') + '</dd>' +
      '<dt>Faixa do site</dt><dd>' + A.brl(p.faixa.min) + ' a ' + A.brl(p.faixa.max) + '</dd>' +
      (p.valor ? '<dt>' + (p.status === 'fechado' ? 'Valor fechado' : 'Proposta') + '</dt><dd>' + A.brl(p.valor) + '</dd>' : '') +
      (p.motivo ? '<dt>Motivo da perda</dt><dd>' + esc(p.motivo) + '</dd>' : '') +
      '<dt>Origem</dt><dd>' + esc(p.origem) + '</dd></dl>' +
      (p.status === 'revisao' ? '<div class="aviso">CEP fora da rota. Confirme o endereço antes de mandar a equipe.</div>' + areaSel : '') +
      ((p.status === 'novo' || p.status === 'revisao' || p.status === 'visita') ? '<label class="campo"><span>Dia e turno da visita</span><select data-f-janela>' + (p.area ? opcoesJanela(p) : opcoesJanela(Object.assign({}, p, { area: 'norte' }))) + '</select></label>' : '') +
      (p.status === 'visita' ? '<label class="campo"><span>Valor da proposta (R$)</span><input data-f-valor inputmode="numeric" value="' + Math.round((p.faixa.min + p.faixa.max) / 2) + '"></label>' : '') +
      (p.status === 'proposta' ? '<label class="campo"><span>Valor fechado (R$)</span><input data-f-valor inputmode="numeric" value="' + (p.valor || '') + '"></label>' : '') +
      ((p.status !== 'fechado' && p.status !== 'perdido') ? '<label class="campo"><span>Se perder, o motivo</span><select data-f-motivo>' + A.MOTIVOS.map(function (m) { return '<option>' + m + '</option>'; }).join('') + '</select></label>' : '') +
      '<label class="campo"><span>Anotações da equipe</span><textarea data-f-notas rows="2" placeholder="Ex.: acesso pelos fundos, falar com o gerente">' + esc(p.notas) + '</textarea></label>' +
      '<h3 class="ficha__sub">Histórico</h3><ol class="historico">' + p.historico.slice().reverse().map(function (h) { return '<li><span>' + A.haQuanto(h.ts) + '</span>' + esc(h.txt) + '</li>'; }).join('') + '</ol>';

    var acoes = {
      novo: [['confirmar', 'Confirmar visita'], ['perder', 'Marcar como perdido', 'ghost']],
      revisao: [['aceitar', 'Atender com esta equipe'], ['recusar', 'Recusar: fora da área', 'ghost']],
      visita: [['proposta', 'Registrar proposta enviada'], ['remarcar', 'Remarcar', 'ghost'], ['perder', 'Perdido', 'ghost']],
      proposta: [['fechar', 'Marcar como fechado'], ['perder', 'Perdido', 'ghost']],
      fechado: [['reabrir', 'Reabrir', 'ghost']],
      perdido: [['reabrir', 'Reabrir', 'ghost']]
    }[p.status];
    $('[data-ficha-acoes]').innerHTML = acoes.map(function (a) { return '<button type="button" class="btn' + (a[2] ? ' btn--ghost' : '') + '" data-acao="' + a[0] + '">' + a[1] + '</button>'; }).join('');
    if (!silencioso && !dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  function fechar() { aberto = null; if (dlg.open) dlg.close(); if (location.hash) history.replaceState(null, '', location.pathname); }

  function lerJanela() { var s = $('[data-f-janela]'); if (!s || !s.value) return null; var v = s.value.split('|'); return { dia: v[0], turno: v[1] }; }
  function lerValor() { var i = $('[data-f-valor]'); var n = i ? parseInt(A.soDigitos(i.value), 10) : 0; return n > 0 ? n : null; }

  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('[data-fechar]')) { fechar(); return; }
    var b = e.target.closest('[data-acao]'); if (!b || !aberto) return;
    var id = aberto, acao = b.getAttribute('data-acao'), j = lerJanela(), m = $('[data-f-motivo]');
    var p = A.db().pedidos.filter(function (x) { return x.id === id; })[0];
    if (acao === 'confirmar' || acao === 'remarcar') {
      if (!j) { aviso('Não há turno livre nos próximos 10 dias úteis.'); return; }
      A.atualizar(id, { status: 'visita', janela: j }, (acao === 'confirmar' ? 'Visita confirmada: ' : 'Visita remarcada: ') + A.rotuloJanela(j));
    } else if (acao === 'aceitar') {
      var area = $('[data-f-area]').value;
      var jj = j && A.vagas(area, j.dia, j.turno, id) > 0 ? j : null;
      if (!jj) { aviso('Esse turno não tem vaga para a equipe escolhida.'); return; }
      A.atualizar(id, { status: 'visita', area: area, janela: jj }, 'Aceito fora da área pela ' + A.byId(A.AREAS, area).equipe + ': ' + A.rotuloJanela(jj));
    } else if (acao === 'recusar') {
      A.atualizar(id, { status: 'perdido', motivo: 'Fora da área', janela: null }, 'Recusado: fora da área, cliente avisado');
    } else if (acao === 'proposta') {
      var v = lerValor(); if (!v) { aviso('Digite o valor da proposta.'); return; }
      A.atualizar(id, { status: 'proposta', valor: v }, 'Visita feita e proposta enviada: ' + A.brl(v));
    } else if (acao === 'fechar') {
      var vf = lerValor(); if (!vf) { aviso('Digite o valor fechado.'); return; }
      A.atualizar(id, { status: 'fechado', valor: vf }, 'Serviço fechado: ' + A.brl(vf));
    } else if (acao === 'perder') {
      A.atualizar(id, { status: 'perdido', motivo: m ? m.value : 'Sem resposta' }, 'Marcado como perdido: ' + (m ? m.value : ''));
    } else if (acao === 'reabrir') {
      A.atualizar(id, { status: p.area ? 'novo' : 'revisao', motivo: null, valor: null, janela: null }, 'Pedido reaberto');
    }
    aviso('Pedido ' + id + ' atualizado.');
  });
  dlg.addEventListener('change', function (e) { if (e.target.matches('[data-f-notas]') && aberto) A.atualizar(aberto, { notas: e.target.value }); });
  dlg.addEventListener('close', function () { aberto = null; });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-abrir]');
    if (b && !dlg.contains(b)) ficha(b.getAttribute('data-abrir'));
  });
  $('[data-busca]').addEventListener('input', function (e) { filtro.busca = e.target.value; quadro(A.db()); });
  $('[data-equipe]').addEventListener('change', function (e) { filtro.equipe = e.target.value; quadro(A.db()); });
  $('[data-restaurar]').addEventListener('click', function () { fechar(); A.restaurar(); aviso('Demonstração restaurada.'); });
  $('[data-exportar]').addEventListener('click', function () {
    var linhas = [['codigo', 'criado', 'empresa', 'servico', 'aparelhos', 'bairro', 'cep', 'equipe', 'status', 'origem', 'faixa_min', 'faixa_max', 'valor', 'motivo']];
    A.db().pedidos.forEach(function (p) {
      linhas.push([p.id, new Date(p.criado).toLocaleDateString('pt-BR'), p.empresa, servicoNome(p.servico), p.qtd, p.bairro, p.cep, equipeNome(p), A.byId(A.STATUS, p.status).curto, p.origem, p.faixa.min, p.faixa.max, p.valor || '', p.motivo || '']);
    });
    var csv = linhas.map(function (l) { return l.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n');
    var url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = 'pedidos-alisio.csv'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });

  /* novos pedidos vindos do site em outra aba */
  var conhecidos = A.db().pedidos.map(function (p) { return p.id; });
  A.aoMudar(function (db) {
    db.pedidos.forEach(function (p) { if (conhecidos.indexOf(p.id) < 0) { conhecidos.push(p.id); vistos[p.id] = false; aviso('Novo pedido do site: ' + p.empresa + ' (' + p.id + ')'); } });
    tudo();
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3800); }

  tudo();
  var alvo = location.hash.slice(1);
  if (alvo && A.db().pedidos.some(function (p) { return p.id === alvo; })) ficha(alvo);
})();

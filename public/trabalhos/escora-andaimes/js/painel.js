/* ESCORA: painel do dono do diretório */
(function () {
  'use strict';
  var E = window.ESCORA;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hora(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '–'; }
  var dias = 30, filtro = 'aberto', sel = null;
  var PER = [[30, '30 dias'], [60, '60 dias']];
  var PROX = { enviado: [['visto', 'Locadora abriu']], visto: [['cotado', 'Registrar cotação'], ['recusado', 'Registrar recusa']] };

  function aberto(p) { return p.envios.some(function (e) { return e.status === 'enviado' || e.status === 'visto'; }); }
  function noPeriodo(p) { return p.ts >= Date.now() - dias * E.DIA; }

  function numeros(d) {
    var ac = E.aceitos(dias), rec = 0, ace = 0, fe = 0;
    ac.forEach(function (a) { rec += a.recebidos; ace += a.aceitos; fe += a.fechados; });
    var ps = d.pedidos.filter(noPeriodo), fo = E.fontes(dias), top = fo.por[0];
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Pedidos aceitos pelos anunciantes</p><b>' + pct(ace, rec) + '</b><small>' + ace + ' de ' + rec + ' envios em ' + dias + ' dias</small></div>' +
      '<div class="numero"><p>Obras que pediram cotação</p><b>' + ps.length + '</b><small>' + fe + ' fecharam com uma locadora</small></div>' +
      '<div class="numero"><p>Receita dos patrocínios</p><b>' + E.brl(E.receita()) + '</b><small>por mês, ' + d.locadoras.filter(function (l) { return l.ativa && l.patrocinio; }).length + ' patrocinadores</small></div>' +
      '<div class="numero' + (top && top.pct >= 50 ? ' numero--alerta' : '') + '"><p>Maior fonte de obras</p><b>' + (top ? top.pct + '%' : '–') + '</b><small>' + (top ? esc(top.nome) : '') + '</small></div>';
  }
  function aceitosTab() {
    var ac = E.aceitos(dias).sort(function (a, b) { return (b.recebidos ? b.aceitos / b.recebidos : -1) - (a.recebidos ? a.aceitos / a.recebidos : -1); });
    $('[data-aceitos]').innerHTML = '<thead><tr><th>Anunciante</th><th>Plano</th><th>Recebidos</th><th>Aceitos</th><th>Fechados</th><th>Sem resposta</th><th>Responde em</th><th><span class="sr">Situação</span></th></tr></thead><tbody>' + ac.map(function (a) {
      var t = a.recebidos ? a.aceitos / a.recebidos : 0, r = E.respostaMedia(a.loc.id), ruim = a.recebidos >= 3 && t < 0.4;
      return '<tr' + (ruim ? ' class="tr-alerta"' : '') + '><td><b>' + esc(a.loc.nome) + '</b></td><td>' + (a.loc.patrocinio ? '<span class="selo">Patrocinador</span>' : 'Básico') + '</td><td class="num">' + a.recebidos + '</td>' +
        '<td class="num"><span class="mini"><span style="width:' + Math.round(t * 100) + '%"></span></span>' + a.aceitos + ' · ' + pct(a.aceitos, a.recebidos) + '</td><td class="num">' + a.fechados + '</td><td class="num">' + a.semResposta + '</td><td class="num">' + (r == null ? '–' : r + ' h') + '</td>' +
        '<td>' + (ruim ? 'Ligar: deixa obra sem resposta' : '') + '</td></tr>';
    }).join('') + '</tbody>';
  }
  function fontes() {
    var fo = E.fontes(dias), top = fo.por[0];
    $('[data-fontes]').innerHTML = fo.por.map(function (f) {
      return '<li><span class="barras__rot">' + esc(f.nome) + '</span><span class="barras__trilho" role="img" aria-label="' + esc(f.nome) + ': ' + f.n + ' obras, ' + f.pct + '%"><span class="barras__bar' + (f === top && f.pct >= 50 ? ' barras__bar--alerta' : '') + '" style="width:' + f.pct + '%"></span></span><b>' + f.pct + '%</b></li>';
    }).join('');
    $('[data-fontes-alerta]').innerHTML = top && top.pct >= 50 ? '<span class="alerta">Risco: ' + top.pct + '% das obras vêm de ' + esc(top.nome) + '. Se a busca mudar, o diretório perde a maior parte dos pedidos. Peça a cada obra que feche uma indicação.</span>' : 'Nenhuma fonte passa de metade das obras.';
  }
  function contratos(d) {
    $('[data-contratos]').innerHTML = d.locadoras.map(function (l) {
      var ok = l.contrato === 'direto' && l.transferivel;
      return '<li class="' + (ok ? 'ct-ok' : '') + '"><div><b>' + esc(l.nome) + '</b><small>' + (l.contrato === 'direto' ? 'Contrato direto assinado' : 'Só o aceite do site') + (l.patrocinio ? ' · patrocinador' : '') + '</small></div>' +
        '<label class="chk"><input type="checkbox" data-contrato="' + l.id + '"' + (l.contrato === 'direto' ? ' checked' : '') + '> Contrato direto</label>' +
        '<label class="chk"><input type="checkbox" data-transf="' + l.id + '"' + (l.transferivel ? ' checked' : '') + (l.contrato !== 'direto' ? ' disabled' : '') + '> Transferível</label></li>';
    }).join('');
  }
  function lista(d) {
    var c = { aberto: 0, todos: 0, fechado: 0 };
    d.pedidos.forEach(function (p) { c.todos++; if (aberto(p)) c.aberto++; if (p.envios.some(function (e) { return e.status === 'fechado'; })) c.fechado++; });
    $('[data-filtro]').innerHTML = [['aberto', 'Esperando locadora'], ['fechado', 'Fechados'], ['todos', 'Todos']].map(function (a) {
      return '<button type="button" data-f="' + a[0] + '" aria-pressed="' + (filtro === a[0]) + '">' + a[1] + ' <span>' + c[a[0]] + '</span></button>';
    }).join('');
    var ps = d.pedidos.filter(function (p) { return filtro === 'todos' || (filtro === 'aberto' ? aberto(p) : p.envios.some(function (e) { return e.status === 'fechado'; })); });
    $('[data-pedidos]').innerHTML = ps.map(function (p) {
      var t = E.TIPOS[p.obra.tipo];
      return '<li><button type="button" class="ped" data-ped="' + p.id + '" aria-pressed="' + (sel === p.id) + '"><span class="ped__l1"><b>' + p.id + ' · ' + esc(p.obra.cidade) + '</b><span class="mono">' + E.dataBr(p.ts) + '</span></span>' +
        '<span class="ped__l2">' + t.nome + ' · ' + p.obra.qtd + ' ' + t.un + '</span><span class="ped__l3">' + p.envios.map(function (e) { return '<span class="st st--' + e.status + '">' + esc(E.loc(e.loc).nome.split(' ')[0]) + ': ' + E.ST[e.status] + '</span>'; }).join(' ') + '</span></button></li>';
    }).join('') || '<li class="dica">Nenhum pedido neste filtro.</li>';
  }
  function detalhe() {
    var p = sel && E.buscar(sel);
    if (!p) { $('[data-det-tit]').textContent = 'Pedido'; $('[data-det-sub]').textContent = ''; $('[data-det]').innerHTML = '<p class="dica">Escolha um pedido na lista para ver o que cada locadora fez.</p>'; return; }
    var t = E.TIPOS[p.obra.tipo];
    $('[data-det-tit]').textContent = p.id + ' · ' + p.contato.nome;
    $('[data-det-sub]').textContent = 'Veio por ' + E.FONTES[p.fonte];
    $('[data-det]').innerHTML = '<dl class="dados"><div><dt>Obra</dt><dd>' + esc(p.obra.bairro) + ', ' + esc(p.obra.cidade) + '</dd></div><div><dt>Equipamento</dt><dd>' + t.nome + '</dd></div><div><dt>Quantidade</dt><dd>' + p.obra.qtd + ' ' + t.un + '</dd></div>' +
      '<div><dt>Prazo</dt><dd>' + p.obra.dias + ' dias</dd></div><div><dt>Começa</dt><dd>' + E.dataBr(p.obra.inicio) + '</dd></div><div><dt>WhatsApp</dt><dd>' + esc(p.contato.whats) + '</dd></div></dl>' +
      '<h3 class="det-h3">Rastreio por locadora</h3><ul class="resps">' + p.envios.map(function (e) {
        var l = E.loc(e.loc), nx = PROX[e.status] || [];
        return '<li class="resp resp--' + e.status + '"><div><b>' + esc(l.nome) + '</b><span class="st st--' + e.status + '">' + E.ST[e.status] + '</span></div>' +
          (e.valor && (e.status === 'cotado' || e.status === 'fechado') ? '<p class="resp__valor">' + E.brl(e.valor) + '</p>' : '') + (e.motivo ? '<p class="dica">' + esc(e.motivo) + '</p>' : '') +
          (e.resp ? '<p class="dica">Respondeu em ' + Math.max(1, Math.round((e.resp - p.ts) / 36e5)) + ' h</p>' : '<p class="dica">Sem resposta há ' + Math.max(1, Math.round((Date.now() - p.ts) / 36e5)) + ' h</p>') +
          (nx.length ? '<div class="acoes">' + nx.map(function (x, i) { return '<button type="button" class="btn btn--sm' + (i ? ' btn--sec' : '') + '" data-mover="' + e.loc + '|' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + '</li>';
      }).join('') + '</ul><p class="dica">Na versão real a locadora responde pelo próprio painel e cada abertura e resposta entra aqui sozinha.</p>';
  }
  function relatorio(d) {
    var ac = E.aceitos(60), rec = 0, ace = 0, fe = 0; ac.forEach(function (a) { rec += a.recebidos; ace += a.aceitos; fe += a.fechados; });
    var fo = E.fontes(60), top = fo.por[0], transf = d.locadoras.filter(function (l) { return l.contrato === 'direto' && l.transferivel; });
    var recTransf = transf.filter(function (l) { return l.patrocinio; }).length * E.PLANO;
    $('[data-relatorio]').innerHTML = '<dl class="rel"><div><dt>Obras em 60 dias</dt><dd>' + fo.total + '</dd></div><div><dt>Pedidos aceitos</dt><dd>' + pct(ace, rec) + '</dd></div><div><dt>Obras fechadas</dt><dd>' + fe + '</dd></div>' +
      '<div><dt>Receita mensal</dt><dd>' + E.brl(E.receita()) + '</dd></div><div><dt>Receita com contrato transferível</dt><dd>' + E.brl(recTransf) + '</dd></div><div><dt>Maior fonte</dt><dd>' + (top ? esc(top.nome) + ', ' + top.pct + '%' : '–') + '</dd></div></dl>' +
      '<p class="dica">' + transf.length + ' de ' + d.locadoras.length + ' anunciantes passam junto numa venda. ' + (top && top.pct >= 50 ? 'O comprador vai descontar a dependência de ' + esc(top.nome) + '.' : '') + '</p>';
  }
  function render() {
    var d = E.db();
    $('[data-periodo]').innerHTML = PER.map(function (p) { return '<button type="button" data-dias="' + p[0] + '" aria-pressed="' + (dias === p[0]) + '">' + p[1] + '</button>'; }).join('');
    numeros(d); aceitosTab(); fontes(); contratos(d); lista(d); detalhe(); relatorio(d);
    $('[data-log]').innerHTML = d.log.slice(0, 6).map(function (l) { return '<li><span>' + hora(l.ts) + '</span>' + esc(l.txt) + '</li>'; }).join('') || '<li class="dica">Nada ainda.</li>';
  }

  document.addEventListener('change', function (e) {
    var id;
    if ((id = e.target.getAttribute('data-contrato'))) { E.alternarContrato(id); aviso(E.loc(id).nome + ': contrato atualizado.'); }
    else if ((id = e.target.getAttribute('data-transf'))) { E.alternarTransferivel(id); aviso(E.loc(id).nome + ': cláusula de transferência atualizada.'); }
  });
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-dias]'))) { dias = +b.getAttribute('data-dias'); render(); return; }
    if ((b = e.target.closest('[data-f]'))) { filtro = b.getAttribute('data-f'); render(); return; }
    if ((b = e.target.closest('[data-ped]'))) { sel = b.getAttribute('data-ped'); render(); if (innerWidth < 1000) $('[data-det-tit]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-mover]'))) {
      var m = b.getAttribute('data-mover').split('|'), extra;
      if (m[1] === 'cotado') { var p = E.buscar(sel); extra = Math.round(p.obra.qtd * ({ fachadeiro: 9, tubular: 180, escora: 3.2, plataforma: 95 })[p.obra.tipo] * p.obra.dias / 30); }
      if (m[1] === 'recusado') extra = 'Sem material para essa data';
      E.responder(sel, m[0], m[1], extra); aviso(E.loc(m[0]).nome + ': ' + E.ST[m[1]].toLowerCase() + '.'); return;
    }
    if (e.target.closest('[data-imprimir]')) { window.print(); return; }
    if (e.target.closest('[data-restaurar]')) { E.restaurar(); sel = null; filtro = 'aberto'; dias = 30; aviso('Demonstração restaurada.'); }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3500); }

  E.aoMudar(render);
  render();
})();

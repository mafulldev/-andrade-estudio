/* AFERE: painel da locadora e conciliação */
(function () {
  'use strict';
  var A = window.AFERE, esc = window.AFERE_UI.esc;
  var $ = function (s) { return document.querySelector(s); };
  var view = 'agenda', DIAS = 14;
  function pct(x) { return Math.round(x * 100) + '%'; }
  function toast(t) { var el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 3400); }
  function nomeU(u) { return A.TIPOS[u.tipo] + ' · ' + u.serie; }
  function periodo(p) { return A.dataCurta(p.ini) + ' a ' + A.dataCurta(p.fim); }

  function numeros() {
    var i = A.indicador(), ped = A.pedidosDaLocadora(), agu = ped.filter(function (p) { return p.status === 'aguardando'; }).length, so = A.semOferta().length;
    var vence = A.minhas().filter(function (u) { return u.calib < A.dia(30); }).length;
    $('[data-cont-ped]').textContent = agu || ''; $('[data-cont-conc]').textContent = so || '';
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Atendidos no prazo</p><b>' + pct(i.taxa) + '</b><small>' + i.noPrazo + ' de ' + i.total + ' pedidos, 60 dias</small></div>' +
      '<div class="numero' + (agu ? ' numero--alerta' : '') + '"><p>Aguardando você</p><b>' + agu + '</b><small>' + (agu === 1 ? 'pedido para confirmar' : 'pedidos para confirmar') + '</small></div>' +
      '<div class="numero"><p>Sem oferta na região</p><b>' + so + '</b><small>na conciliação manual</small></div>' +
      '<div class="numero' + (vence ? ' numero--alerta' : '') + '"><p>Certificados vencendo</p><b>' + vence + '</b><small>nos próximos 30 dias</small></div>';
  }

  function agenda() {
    var ag = A.agenda(DIAS), h = '<thead><tr><th>Instrumento</th>';
    for (var k = 0; k < DIAS; k++) { var t = A.dia(k); h += '<th class="dia"><span>' + A.semana(t) + '</span>' + new Date(t).getDate() + '</th>'; }
    h += '</tr></thead><tbody>' + ag.map(function (a) {
      var u = a.u, vence = u.calib < A.dia(30);
      return '<tr><th scope="row"><b>' + esc(A.TIPOS[u.tipo]) + '</b><small>' + esc(u.serie) + ' · ' + A.brl(u.preco) + '/dia</small><small class="' + (vence ? 'vence' : '') + '">Certificado até ' + A.dataCurta(u.calib) + '</small></th>' + a.cel.map(function (c) {
        var cls = c.p ? (c.p.status === 'aguardando' ? 'c-esp' : 'c-res') : c.b ? 'c-blo' : c.vencido ? 'c-ven' : '';
        var tit = c.p ? c.p.lab + ' (' + c.p.status + ')' : c.b ? c.b.motivo : c.vencido ? 'Certificado vencido' : 'Livre';
        return '<td class="' + cls + '" title="' + esc(tit) + '"><span class="sr">' + esc(tit) + '</span></td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody>';
    $('[data-agenda]').innerHTML = h;
    var sel = $('[data-bloquear]').elements.unidade, v = sel.value;
    sel.innerHTML = '<option value="">Escolha</option>' + A.minhas().map(function (u) { return '<option value="' + u.id + '">' + esc(nomeU(u)) + '</option>'; }).join('');
    sel.value = v;
  }

  function cardPedido(p, acoes) {
    var u = p.unidade ? A.db().unidades.filter(function (x) { return x.id === p.unidade; })[0] : null;
    return '<article class="ped ped--' + p.status.replace(' ', '-') + '"><div class="ped__topo"><b>' + p.id + ' · ' + esc(p.lab) + '</b><span class="st">' + esc(p.status) + '</span></div>' +
      '<p>' + esc(A.TIPOS[p.tipo]) + (u ? ' · ' + esc(u.serie) : '') + ' · ' + periodo(p) + ' · retirada em ' + esc(A.REGIOES[p.regiao]) + (p.conciliado ? ' · via conciliação' + (p.frete ? ', frete ' + A.brl(p.frete) : '') : '') + '</p>' + (acoes || '') + '</article>';
  }
  function pedidos() {
    var ps = A.pedidosDaLocadora().filter(function (p) { return ['aguardando', 'confirmado', 'em uso'].indexOf(p.status) >= 0; }).sort(function (a, b) { return a.ini - b.ini; });
    var ordem = { aguardando: 0, 'em uso': 1, confirmado: 2 };
    ps.sort(function (a, b) { return ordem[a.status] - ordem[b.status] || a.ini - b.ini; });
    $('[data-pedidos]').innerHTML = ps.length ? ps.map(function (p) {
      var ac = '';
      if (p.status === 'aguardando') ac = '<div class="ped__acoes"><button type="button" class="btn btn--sm" data-st="confirmado" data-p="' + p.id + '">Confirmar</button><label class="campo campo--in"><span class="sr">Motivo da recusa</span><select data-motivo="' + p.id + '"><option value="">Motivo da recusa</option>' + A.MOTIVOS.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select></label><button type="button" class="btn btn--sm btn--sec" data-st="recusado" data-p="' + p.id + '">Recusar</button></div><p class="erro" data-erro-p="' + p.id + '" hidden></p>';
      else if (p.status === 'confirmado') ac = '<div class="ped__acoes"><button type="button" class="btn btn--sm" data-st="em uso" data-p="' + p.id + '">Registrar entrega</button><span class="dica">Retirada em ' + A.dataLonga(p.ini) + '</span></div>';
      else ac = '<div class="ped__acoes"><button type="button" class="btn btn--sm btn--sec" data-st="devolvido" data-p="' + p.id + '">Registrar devolução</button><span class="dica">Devolução prevista em ' + A.dataLonga(p.fim) + '</span></div>';
      return cardPedido(p, ac);
    }).join('') : '<p class="vazio">Nenhum pedido em aberto.</p>';
  }
  function conciliar() {
    var ps = A.semOferta();
    $('[data-conc]').innerHTML = ps.length ? ps.map(function (p) {
      var cs = A.candidatas(p.id), livres = cs.filter(function (c) { return !c.motivo; });
      var ac = '<div class="cands">' + cs.map(function (c) {
        return '<div class="cand' + (c.motivo ? ' cand--nao' : '') + '"><span><b>' + esc(c.loc.nome) + '</b> · ' + esc(c.regiao) + (c.mesma ? '' : ' (outra região)') + '<small>' + esc(c.u.serie) + ' · ' + A.brl(c.u.preco) + '/dia · ' + (c.motivo ? esc(c.motivo) : 'certificado até ' + A.dataCurta(c.u.calib)) + '</small></span>' +
          (c.motivo ? '' : (c.mesma ? '' : '<label class="campo campo--in"><span class="sr">Frete</span><input type="number" min="0" inputmode="numeric" placeholder="Frete R$" data-frete="' + p.id + '-' + c.u.id + '"></label>') + '<button type="button" class="btn btn--sm" data-conciliar="' + p.id + '" data-u="' + c.u.id + '">Oferecer</button>') + '</div>';
      }).join('') + (livres.length ? '' : '<p class="dica">Nenhuma unidade serve. Registre como perdido para entrar no indicador da região.</p>') + '</div>' +
        '<div class="ped__acoes"><button type="button" class="link" data-perder="' + p.id + '">Registrar como perdido</button></div><p class="erro" data-erro-c="' + p.id + '" hidden></p>';
      return cardPedido(p, ac);
    }).join('') : '<p class="vazio">Nenhum pedido sem oferta. Toda região respondeu.</p>';
  }
  function prazo() {
    var i = A.indicador();
    $('[data-regioes]').innerHTML = '<thead><tr><th>Região</th><th class="num">Instrumentos</th><th class="num">Pedidos</th><th class="num">Perdidos</th><th>No prazo</th></tr></thead><tbody>' + i.porRegiao.map(function (r) {
      return '<tr><td>' + esc(r.nome) + '</td><td class="num">' + r.oferta + '</td><td class="num">' + r.pedidos + '</td><td class="num">' + r.perdidos + '</td><td>' + (r.pedidos ? '<span class="taxa"><span class="barra"><span style="width:' + Math.round(r.taxa * 100) + '%"></span></span><b>' + pct(r.taxa) + '</b></span>' : '—') + '</td></tr>';
    }).join('') + '</tbody><tfoot><tr><td><b>Total</b></td><td></td><td class="num">' + i.total + '</td><td></td><td><b>' + pct(i.taxa) + '</b></td></tr></tfoot>';
    var fr = i.porRegiao.filter(function (r) { return r.perdidos || r.semOferta; }).sort(function (a, b) { return b.perdidos - a.perdidos; });
    $('[data-falta]').innerHTML = fr.length ? '<ul class="falta">' + fr.map(function (r) { return '<li><b>' + esc(r.nome) + '</b><span>' + r.perdidos + (r.perdidos === 1 ? ' pedido perdido' : ' pedidos perdidos') + ', ' + r.oferta + (r.oferta === 1 ? ' instrumento' : ' instrumentos') + ' cadastrados' + (r.semOferta ? ', ' + r.semOferta + ' esperando agora' : '') + '</span></li>'; }).join('') + '</ul>' : '<p class="vazio">Nenhuma região com falta.</p>';
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (s) { s.hidden = s.dataset.view !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ir === view)); });
    ({ agenda: agenda, pedidos: pedidos, conciliar: conciliar, prazo: prazo })[view]();
  }
  function erro(sel, msg) { var b = $(sel); if (b) { b.textContent = msg; b.hidden = false; } }

  var fb = $('[data-bloquear]');
  fb.elements.ini.min = A.iso(A.dia(0)); fb.elements.fim.min = A.iso(A.dia(0));
  fb.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = fb.elements, r = A.bloquear(el.unidade.value, el.ini.value, el.fim.value, el.motivo.value);
    if (r.erro) return erro('[data-erro-blo]', r.erro);
    $('[data-erro-blo]').hidden = true; fb.reset();
    toast('Datas bloqueadas. A unidade some da busca nesse período.');
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var ds = t.dataset;
    if (ds.ir) { view = ds.ir; render(); window.scrollTo({ top: 0, behavior: 'instant' }); }
    else if (t.hasAttribute('data-restaurar')) { A.restaurar(); toast('Demonstração restaurada.'); }
    else if (ds.st) {
      var mot = ds.st === 'recusado' ? document.querySelector('[data-motivo="' + ds.p + '"]').value : null, r = A.mudar(ds.p, ds.st, { motivo: mot });
      if (r.erro) return erro('[data-erro-p="' + ds.p + '"]', r.erro);
      toast({ confirmado: 'Pedido confirmado. O cliente recebe a data de retirada.', recusado: 'Pedido recusado. Ele voltou para a conciliação da região.', 'em uso': r.p.noPrazo ? 'Entrega registrada no prazo.' : 'Entrega registrada fora do prazo.', devolvido: 'Devolução registrada. A unidade está livre.' }[ds.st]);
    }
    else if (ds.conciliar) {
      var f = document.querySelector('[data-frete="' + ds.conciliar + '-' + ds.u + '"]'), r2 = A.conciliar(ds.conciliar, ds.u, f ? f.value : 0);
      if (r2.erro) return erro('[data-erro-c="' + ds.conciliar + '"]', r2.erro);
      toast('Oferecido a ' + r2.loc.nome + '. O pedido aguarda a confirmação dela.');
    }
    else if (ds.perder) { var p = A.perder(ds.perder); toast(p.id + ' registrado como perdido. Conta no indicador de ' + A.REGIOES[p.regiao] + '.'); }
  });
  A.aoMudar(render);
  render();
})();
